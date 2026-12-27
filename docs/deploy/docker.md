---
title: 容器部署
---

# 容器部署

本文提供 **Docker Compose 一键编排（推荐）** 与 **`docker run` 分步部署** 两种容器化方案。两种方式共用同一套目录结构、构建产物、镜像配置与自定义内网 `eladmin-net`：

- 仅 Nginx 对外暴露 `80` / `443` 端口，MariaDB、Redis 与后端 `8000` 端口仅在容器内网互通，避免直接暴露公网；
- 默认开启 Spring Boot `forward-headers-strategy: native` 并配置边缘 Nginx 防伪造转发头，确保登录限流、来源级锁定与 `@Limit(LimitType.IP)` 拿到真实客户端 IP；
- 锁定各基础镜像主版本，补齐首次建库初始化 SQL、Redis 密码持久化、Nginx `100m` 上传上限与验证码字体支持。

## 安装 Docker 与 Compose

在 Linux 服务器安装 Docker Engine 与 Docker Compose 插件（国内服务器可附加 `--mirror Aliyun` 参数，如脚本受网络影响请参考 Docker 官方软件源安装）：

```bash
curl -fsSL https://get.docker.com | bash -s docker --mirror Aliyun
systemctl enable --now docker
docker compose version
```

如果拉取镜像较慢，可在 `/etc/docker/daemon.json` 中配置可用的镜像加速地址，修改后重载 Docker：

```json
{
  "registry-mirrors": [
    "https://你的镜像加速地址"
  ]
}
```

```bash
systemctl daemon-reload && systemctl restart docker
```

## 准备目录、产物与配置

以下示例统一使用 `/home/eladmin` 作为宿主机部署根目录：

```text
/home/eladmin/
├── docker-compose.yml       # Docker Compose 编排文件（方式一）
├── .env                     # Compose 统一环境变量（chmod 600）
├── eladmin.env              # Java 容器独立环境变量（方式二，chmod 600）
├── app/
│   ├── Dockerfile           # 后端镜像构建文件
│   └── eladmin-server.jar   # 后端打包产物
├── data/                    # 上传文件与头像持久化目录（挂载到容器 /home/eladmin）
├── mysql/
│   ├── data/                # MariaDB 数据目录
│   └── init/
│       └── eladmin.sql      # 首次初始化 SQL（仓库 sql/eladmin.sql）
├── redis/
│   └── data/                # Redis AOF 持久化目录
└── nginx/
    ├── nginx.conf           # Nginx 主配置
    ├── conf.d/
    │   └── eladmin.conf     # 站点与反向代理配置
    ├── html/
    │   └── dist/            # 前端构建产物（eladmin-web/dist 内容）
    ├── cert/                # HTTPS 证书目录
    └── logs/                # Nginx 日志目录
```

先在服务器一次性创建所需目录：

```bash
mkdir -p /home/eladmin/{app,data,mysql/data,mysql/init,redis/data,nginx/conf.d,nginx/html/dist,nginx/cert,nginx/logs}
```

### 打包后端、前端与准备 SQL

1. **后端打包**：从所选仓库（JPA 或 MP）根目录执行打包命令，将 `eladmin/eladmin-server/target/` 下生成的可执行 JAR 上传到 `/home/eladmin/app/eladmin-server.jar`（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin/eladmin-system/target/`）。 [后端打包与生产密钥](/pages/010401/#后端部署)

```bash
mvn -f eladmin/pom.xml -DskipTests package
```

2. **初始化 SQL**：将仓库根目录的 `sql/eladmin.sql` 上传到 `/home/eladmin/mysql/init/eladmin.sql`。如需启用 Quartz 集群，再将 `sql/quartz.sql` 一并放入该目录。

::: tip 关于初始化目录
MariaDB 容器仅在 `/home/eladmin/mysql/data` 为空时的**首次启动**自动执行 `/docker-entrypoint-initdb.d/` 下的 SQL。若迁移存量数据库，请跳过自动初始化并按 [存量库增量升级](/pages/010103/#存量库增量升级) 执行对应升级脚本。
:::

3. **前端打包**：前端要求 **Node.js 20+（推荐 22 LTS）与 npm 10+**。同域反代部署时，确认 `eladmin-web/.env.production` 中 `VUE_APP_BASE_API = '/'`（WebSocket 地址默认跟随接口协议与同源域名，无需额外填写 `VUE_APP_WS_API`），打包后将 `eladmin-web/dist/` 目录内全部文件上传至 `/home/eladmin/nginx/html/dist/`：

```bash
cd eladmin-web
npm install
npm run build:prod
```

### 编写后端 Dockerfile

创建 `/home/eladmin/app/Dockerfile`，预装时区数据与图形验证码所需基础字体支持，按所用分支选择对应基础镜像： [Eclipse Temurin 官方镜像](https://hub.docker.com/_/eclipse-temurin)

::: code-group

```dockerfile [JDK 17+ (master)]
FROM eclipse-temurin:21-jre-noble

# 安装时区数据与 EasyCaptcha 图形验证码所需基础字体（若启用中文验证码，可追加 fonts-wqy-zenhei）
RUN apt-get update \
    && apt-get install -y --no-install-recommends tzdata fontconfig fonts-dejavu-core \
    && ln -snf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && rm -rf /var/lib/apt/lists/*

ENV TZ=Asia/Shanghai \
    JAVA_OPTS="-Xms256m -Xmx512m -Duser.timezone=Asia/Shanghai -Djava.security.egd=file:/dev/./urandom"

WORKDIR /app
COPY eladmin-server.jar /app/app.jar

EXPOSE 8000
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
```

```dockerfile [JDK 8 (jdk8-vue3)]
FROM eclipse-temurin:8-jre-noble

# 安装时区数据与 EasyCaptcha 图形验证码所需基础字体（若启用中文验证码，可追加 fonts-wqy-zenhei）
RUN apt-get update \
    && apt-get install -y --no-install-recommends tzdata fontconfig fonts-dejavu-core \
    && ln -snf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && rm -rf /var/lib/apt/lists/*

ENV TZ=Asia/Shanghai \
    JAVA_OPTS="-Xms256m -Xmx512m -Duser.timezone=Asia/Shanghai -Djava.security.egd=file:/dev/./urandom"

WORKDIR /app
COPY eladmin-server.jar /app/app.jar

EXPOSE 8000
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
```

:::

### 准备环境变量与生产密钥

先在宿主机生成高强度随机密钥（生成后妥善保存，同部署所有实例与后续重启需保持一致）： [生产环境 JWT 密钥](/pages/010401/#生产环境-jwt-密钥) · [SMTP 凭据密钥](/pages/010401/#smtp-凭据密钥)

```bash
# 生成 JWT 密钥（Base64 解码后 64 字节）
openssl rand -base64 64 | tr -d '\n'; echo

# 启用邮件或支付宝工具时，生成 16 字节 Base64 凭据加密密钥
openssl rand -base64 16
```

创建 `/home/eladmin/.env` 并收紧权限（密码中尽量避免包含 `$`，否则在 Compose 替换时需写成 `$$`）：

```text
# 数据库配置（JPA 默认库名 eladmin，MP 可按需设为 eladmin-mp）
MARIADB_ROOT_PASSWORD=替换为高强度Root密码
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=替换为高强度数据库密码
# 仅 JPA 版配合下方 MariaDB 11.4 容器时取消注释（MP 版无需设置）
# SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect

# Redis 配置（JPA 默认 REDIS_DB=0，MP 默认 REDIS_DB=1）
REDIS_DB=0
REDIS_PWD=替换为高强度Redis密码

# JWT 签名密钥（必填，Base64 解码后至少 64 字节）
JWT_BASE64_SECRET=替换为上面生成的JWT密钥

# 服务监控敏感信息脱敏（建议保持 true）
MONITOR_MASK_SENSITIVE=true

# 以下为按需开启项：未使用时保持注释状态，切勿留空值注入覆盖默认回退配置
# SMTP_CREDENTIAL_KEY=替换为16字节Base64密钥
# ALIPAY_CREDENTIAL_KEY=替换为16字节Base64密钥（未配置时自动复用 SMTP_CREDENTIAL_KEY）
# RSA_PRIVATE_KEY=生产环境建议替换为独立生成的2048位RSA私钥，并同步更新前端 rsaEncrypt.js 公钥
```

```bash
chmod 600 /home/eladmin/.env
```

### 编写 Nginx 配置

创建主配置文件 `/home/eladmin/nginx/nginx.conf`（必须在启动 Nginx 容器前创建，否则 Docker 会将其挂载成空目录导致启动失败）：

```nginx
user  nginx;
worker_processes  auto;

error_log  /var/log/nginx/error.log warn;
pid        /var/run/nginx.pid;

events {
    worker_connections  1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile        on;
    keepalive_timeout  65;
    # 对齐后端 file.maxSize 默认 100M 上限，避免上传头像或文件报 413
    client_max_body_size 100m;

    gzip on;
    gzip_min_length 1k;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;

    include /etc/nginx/conf.d/*.conf;
}
```

创建站点配置 `/home/eladmin/nginx/conf.d/eladmin.conf`，上游直接指向自定义内网服务名 `eladmin:8000`：

```nginx
server {
    listen 80;
    server_name 域名/外网IP;
    index index.html;
    root /usr/share/nginx/html/dist;

    # History 模式路由回退，避免刷新页面 404
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 后端业务接口、认证接口、头像与本地文件
    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://eladmin:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        # 未挂 CDN 时用 $remote_addr 覆写防伪造；若前面挂了 CDN，改为 $proxy_add_x_forwarded_for 并配合 set_real_ip_from
        proxy_set_header X-Forwarded-For $remote_addr;
    }

    # WebSocket（实时消息推送）
    location ^~ /webSocket {
        proxy_pass http://eladmin:8000/webSocket;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_connect_timeout 60s;
        proxy_read_timeout 86400s;
        proxy_send_timeout 60s;
    }
}
```

::: warning 反向代理下的真实来源 IP
后端的登录限流、来源级登录锁定与 `@Limit(limitType = LimitType.IP)` 默认基于 `request.getRemoteAddr()`。容器化部署中 Nginx 与后端位于同一内网 `eladmin-net`（私网 IP 默认受 Tomcat 信任），下方 Compose 与 `docker run` 均已为后端注入 `SERVER_FORWARD_HEADERS_STRATEGY=native`。若在容器 Nginx 之外还套了一层 CDN 或外部负载均衡，请按 [锁与安全防护](/pages/010216/) 补充 `set_real_ip_from` 或可信代理配置。
:::

## 方式一：Docker Compose 一键编排（推荐）

在 `/home/eladmin/docker-compose.yml` 中写入以下编排配置（各服务通过 `.env` 按最小权限注入各自所需变量，数据库与 Redis 健康检查就绪后再启动后端）：

```yaml
services:
  mariadb:
    image: mariadb:11.4
    restart: always
    command:
      - --character-set-server=utf8mb4
      - --collation-server=utf8mb4_general_ci
    environment:
      TZ: Asia/Shanghai
      MARIADB_ROOT_PASSWORD: ${MARIADB_ROOT_PASSWORD}
      MARIADB_DATABASE: ${DB_NAME}
      MARIADB_USER: ${DB_USER}
      MARIADB_PASSWORD: ${DB_PWD}
    volumes:
      - ./mysql/data:/var/lib/mysql
      - ./mysql/init:/docker-entrypoint-initdb.d:ro
    # 如需本机工具直连维护，可按需取消注释（仅绑定回环地址，不暴露公网）
    # ports:
    #   - "127.0.0.1:3306:3306"
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 30s
    networks:
      - eladmin-net

  redis:
    image: redis:7-alpine
    restart: always
    command: ["redis-server", "--appendonly", "yes", "--requirepass", "${REDIS_PWD}"]
    environment:
      TZ: Asia/Shanghai
      REDIS_PWD: ${REDIS_PWD}
    volumes:
      - ./redis/data:/data
    healthcheck:
      test: ["CMD-SHELL", "REDISCLI_AUTH=\"$$REDIS_PWD\" redis-cli ping | grep -q PONG"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - eladmin-net

  eladmin:
    build:
      context: ./app
      dockerfile: Dockerfile
    image: eladmin:latest
    restart: always
    depends_on:
      mariadb:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      TZ: Asia/Shanghai
      SPRING_PROFILES_ACTIVE: prod
      SERVER_FORWARD_HEADERS_STRATEGY: native
      DB_HOST: mariadb
      DB_PORT: 3306
      DB_NAME: ${DB_NAME}
      DB_USER: ${DB_USER}
      DB_PWD: ${DB_PWD}
      # 仅 JPA 版使用 MariaDB 10.6+ 时，先在 .env 中取消注释对应变量，再取消下方注释
      # SPRING_JPA_DATABASE_PLATFORM: ${SPRING_JPA_DATABASE_PLATFORM}
      REDIS_HOST: redis
      REDIS_PORT: 6379
      REDIS_DB: ${REDIS_DB:-0}
      REDIS_PWD: ${REDIS_PWD}
      JWT_BASE64_SECRET: ${JWT_BASE64_SECRET}
      MONITOR_MASK_SENSITIVE: ${MONITOR_MASK_SENSITIVE:-true}
      # 启用邮件、支付宝或自定义 RSA 私钥时，先在 .env 中取消注释对应变量，再取消下方注释
      # SMTP_CREDENTIAL_KEY: ${SMTP_CREDENTIAL_KEY}
      # ALIPAY_CREDENTIAL_KEY: ${ALIPAY_CREDENTIAL_KEY}
      # RSA_PRIVATE_KEY: ${RSA_PRIVATE_KEY}
    volumes:
      - ./data:/home/eladmin
    networks:
      - eladmin-net

  nginx:
    image: nginx:1.27-alpine
    restart: always
    depends_on:
      - eladmin
    environment:
      TZ: Asia/Shanghai
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./nginx/html/dist:/usr/share/nginx/html/dist:ro
      - ./nginx/cert:/etc/nginx/cert:ro
      - ./nginx/logs:/var/log/nginx
    networks:
      - eladmin-net

networks:
  eladmin-net:
    driver: bridge
```

### 一键启动与验证

```bash
cd /home/eladmin
docker compose up -d --build
```

查看各容器状态与后端启动日志，并校验 Nginx 配置：

```bash
docker compose ps
docker compose logs -f eladmin
docker compose exec nginx nginx -t
```

### 日常更新与维护

```bash
# 1. 升级后端：替换 /home/eladmin/app/eladmin-server.jar 后仅重建并重启后端容器
cd /home/eladmin
docker compose up -d --build --no-deps eladmin

# 2. 升级前端：直接覆盖 /home/eladmin/nginx/html/dist/ 内容，无需重启容器

# 3. 修改 Nginx 配置后检验并热重载
docker compose exec nginx nginx -t && docker compose exec nginx nginx -s reload

# 4. 停止并移除容器（挂载数据目录会完整保留）
docker compose down
```

## 方式二：docker run 分步部署

如果不使用 Compose，或习惯按组件独立维护，可直接复用上面已准备好的 `/home/eladmin/` 目录、构建产物、`Dockerfile` 与 Nginx 配置，通过以下分步命令完成部署。

### 1. 创建自定义容器网络

```bash
docker network create eladmin-net
```

### 2. 启动 MariaDB 与 Redis

启动 MariaDB（首次启动会自动创建 `eladmin` 库与业务账号，并执行 `/home/eladmin/mysql/init/eladmin.sql`）：

```bash
docker run -d \
  --name mariadb \
  --network eladmin-net \
  --restart always \
  -e TZ=Asia/Shanghai \
  -e MARIADB_ROOT_PASSWORD='替换为高强度Root密码' \
  -e MARIADB_DATABASE=eladmin \
  -e MARIADB_USER=eladmin \
  -e MARIADB_PASSWORD='替换为高强度数据库密码' \
  -v /home/eladmin/mysql/data:/var/lib/mysql \
  -v /home/eladmin/mysql/init:/docker-entrypoint-initdb.d:ro \
  mariadb:11.4 \
  --character-set-server=utf8mb4 --collation-server=utf8mb4_general_ci
```

启动带密码与 AOF 持久化的 Redis：

```bash
docker run -d \
  --name redis \
  --network eladmin-net \
  --restart always \
  -e TZ=Asia/Shanghai \
  -v /home/eladmin/redis/data:/data \
  redis:7-alpine \
  redis-server --appendonly yes --requirepass '替换为高强度Redis密码'
```

::: tip 仅需本地维护数据库或 Redis 时
默认不对外映射 `3306` / `6379` 端口以杜绝公网直连风险；若需在宿主机本机通过 SSH 隧道连接，可按需添加 `-p 127.0.0.1:3306:3306` 或 `-p 127.0.0.1:6379:6379`。
:::

### 3. 构建并启动 Java 容器

为 Java 容器创建独立的环境文件 `/home/eladmin/eladmin.env`（不含数据库 Root 密码），并设置 `600` 权限：

```text
SPRING_PROFILES_ACTIVE=prod
SERVER_FORWARD_HEADERS_STRATEGY=native
DB_HOST=mariadb
DB_PORT=3306
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=替换为高强度数据库密码
# 仅 JPA 版使用 MariaDB 10.6+ 时取消注释
# SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_PWD=替换为高强度Redis密码
JWT_BASE64_SECRET=替换为上面生成的JWT密钥
MONITOR_MASK_SENSITIVE=true
# 按需取消注释启用，切勿留空值注入
# SMTP_CREDENTIAL_KEY=替换为16字节Base64密钥
# ALIPAY_CREDENTIAL_KEY=替换为16字节Base64密钥
# RSA_PRIVATE_KEY=替换为独立生成的2048位RSA私钥
```

```bash
chmod 600 /home/eladmin/eladmin.env
```

等待 MariaDB 初始化完成后（可用 `docker logs mariadb` 确认已进入 ready 状态），构建镜像并启动后端容器：

```bash
docker build -t eladmin:latest /home/eladmin/app

docker run -d \
  --name eladmin \
  --network eladmin-net \
  --restart always \
  --env-file /home/eladmin/eladmin.env \
  -v /home/eladmin/data:/home/eladmin \
  eladmin:latest
```

### 4. 启动 Nginx 容器并校验

```bash
docker run -d \
  --name nginx \
  --network eladmin-net \
  --restart always \
  -p 80:80 -p 443:443 \
  -e TZ=Asia/Shanghai \
  -v /home/eladmin/nginx/nginx.conf:/etc/nginx/nginx.conf:ro \
  -v /home/eladmin/nginx/conf.d:/etc/nginx/conf.d:ro \
  -v /home/eladmin/nginx/html/dist:/usr/share/nginx/html/dist:ro \
  -v /home/eladmin/nginx/cert:/etc/nginx/cert:ro \
  -v /home/eladmin/nginx/logs:/var/log/nginx \
  nginx:1.27-alpine
```

检查配置、查看日志或后续重载 Nginx：

```bash
docker logs -f eladmin
docker exec nginx nginx -t && docker exec nginx nginx -s reload
```

## HTTPS 与移动端部署

- **启用 HTTPS**：将证书（如 `fullchain.pem`、`privkey.pem`）上传到 `/home/eladmin/nginx/cert/`，在 `eladmin.conf` 中新增 `listen 443 ssl;` 站点配置并指向 `/etc/nginx/cert/` 对应证书文件，然后执行 `nginx -t` 与 `nginx -s reload` 即可。
- **移动端部署**：如需同时部署 `eladmin-app`（H5 子路径反代、微信小程序与 App 打包），详见 [移动端打包与部署](/pages/050104/)；非容器部署请参考 [常规部署](/pages/010401/)。
