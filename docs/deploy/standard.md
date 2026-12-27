---
title: 常规部署
---

# 常规部署

本文介绍在 Linux 服务器上直接部署后端 JAR、前端静态产物与 Nginx 的标准生产流程（容器化方案见 [容器部署](/pages/010402/)）。部署前请确保服务器已安装 **JDK 17+**（`jdk8-vue3` 维护分支使用 **JDK 8**）、**MySQL / MariaDB**（`utf8mb4` 编码）、**Redis** 与 **Nginx**，并已完成数据库初始化或增量升级。 [数据库初始化](/pages/010103/#启动后端) · [存量库增量升级](/pages/010103/#存量库增量升级)

## 后端部署

从所选仓库（JPA 或 MP）根目录打包后端。JPA 和 MP 的 JAR 版本号不同，使用本次构建生成的文件：

```bash
mvn -f eladmin/pom.xml -DskipTests package
```

可执行的 JAR 位于 `eladmin/eladmin-server/target/`（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin/eladmin-system/target/`，对应 `eladmin-system.jar`）。将它上传到服务器，例如统一存放并命名为 `/home/eladmin/eladmin-server.jar`。

::: tip 精简 Linux 系统验证码字体提示
图形验证码依赖 Java AWT 绘图。若最小化安装的 Linux 宿主机出现验证码字体报错或乱码，请安装 `fontconfig` 与基础字体包（Debian/Ubuntu：`apt install -y fontconfig fonts-dejavu-core`；CentOS/RHEL：`yum install -y fontconfig dejavu-sans-fonts`）。
:::

### 生产环境 JWT 密钥

两版在 `prod` 环境下都要求设置 `JWT_BASE64_SECRET`。生成并保存一份 Base64 密钥，解码后至少 64 字节。同一部署的所有实例和每次重启都必须使用同一份密钥，更换密钥后已登录用户需重新登录：

```bash
# 首次生成后，将该值保存到部署环境配置中
openssl rand -base64 64 | tr -d '\n'; echo
```

### SMTP 凭据密钥

JPA 和 MP 启用邮件功能时都需要 `SMTP_CREDENTIAL_KEY`（启用支付宝工具时可额外配置 `ALIPAY_CREDENTIAL_KEY`，未单独配置时自动复用 `SMTP_CREDENTIAL_KEY`）。首次配置可使用以下命令生成 Base64 密钥，解码后为 16 字节：

```bash
openssl rand -base64 16
```

将生成的值写入下方后端环境文件。公共配置 `application.yml` 会将其绑定到 `smtp.credential-key`。共用同一份邮件配置的后端实例与后续重启都应使用同一个值。

升级后启动后端，进入「工具管理 → 邮件管理」，重新填写并保存 SMTP 密码或授权码（旧 DES 凭据需要重新录入）。以后更换密钥时，也需要再次保存凭据。

### 配置环境变量与 systemd 托管

建议将数据库、Redis 与密钥等敏感配置集中保存在 `/etc/eladmin/eladmin.env` 中，并限制文件仅 root 可读：

```bash
mkdir -p /etc/eladmin /home/eladmin
```

创建 `/etc/eladmin/eladmin.env`：

```text
SPRING_PROFILES_ACTIVE=prod
# 经 Nginx 等内网反代部署时开启，使登录限流、来源锁定与 @Limit(LimitType.IP) 获取真实客户端 IP
SERVER_FORWARD_HEADERS_STRATEGY=native

# 数据库配置（JPA 默认库名 eladmin，MP 可按需设为 eladmin-mp）
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=替换为数据库密码

# 仅 JPA master 版使用 MariaDB 10.6+ 时取消下一行注释（jdk8-vue3 无需设置）
# SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect

# Redis 配置（JPA 默认 REDIS_DB=0，MP 默认 REDIS_DB=1）
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_DB=0
REDIS_PWD=替换为Redis密码

# JWT 签名密钥（必填，Base64 解码后至少 64 字节）
JWT_BASE64_SECRET=替换为上面生成的JWT密钥

# 服务监控敏感信息脱敏（生产建议保持 true）
MONITOR_MASK_SENSITIVE=true

# 以下为按需启用项：未使用时保持注释状态，切勿留空值注入覆盖默认回退配置
# SMTP_CREDENTIAL_KEY=替换为16字节Base64密钥
# ALIPAY_CREDENTIAL_KEY=替换为16字节Base64密钥
# RSA_PRIVATE_KEY=替换为独立生成的2048位RSA私钥（需同步替换前端 src/utils/rsaEncrypt.js 公钥）
# SWAGGER_ENABLED=true
```

```bash
chmod 600 /etc/eladmin/eladmin.env
```

创建 `systemd` 服务 `/etc/systemd/system/eladmin.service` 实现后台常驻与异常自动重启（按需调整 `-Xms` / `-Xmx` 堆内存与 Java 路径）：

```ini
[Unit]
Description=ELADMIN Backend Service
After=network.target mysqld.service redis.service

[Service]
Type=simple
WorkingDirectory=/home/eladmin
EnvironmentFile=/etc/eladmin/eladmin.env
ExecStart=/usr/bin/java -Xms256m -Xmx512m -Duser.timezone=Asia/Shanghai -Djava.security.egd=file:/dev/./urandom -jar /home/eladmin/eladmin-server.jar
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

启用服务并查看运行日志：

```bash
systemctl daemon-reload
systemctl enable --now eladmin
systemctl status eladmin
journalctl -u eladmin -f
```

如果仅做临时前台排错，也可直接加载环境文件后启动：

```bash
set -a && source /etc/eladmin/eladmin.env && set +a
java -jar /home/eladmin/eladmin-server.jar
```

::: tip 关于生产环境启用 Swagger
生产环境默认关闭接口文档（`swagger.enabled: false`）。如确需开放，可在 `/etc/eladmin/eladmin.env` 中取消 `SWAGGER_ENABLED=true` 注释后重启，或修改 `eladmin/eladmin-server/src/main/resources/config/application-prod.yml` 后重新打包，并建议仅对内网或鉴权网关放行。
:::

### 后端独立域名反代（可选）

仅当**前后端使用不同域名**时配置本节；如果前后端部署在**同一个域名下**，跳过本节，直接使用下方「同域前后端合并配置」即可，避免 `listen 80` 重复冲突：

```nginx
server {
    listen 80;
    server_name api.example.com;
    # 对齐后端 file.maxSize 默认 100M 上限，避免上传头像或文件报 413
    client_max_body_size 100m;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        # 未挂 CDN 时用 $remote_addr 覆写防伪造；若前面挂了 CDN，改为 $proxy_add_x_forwarded_for 并配合 set_real_ip_from
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
    }

    # WebSocket（实时消息推送）
    location ^~ /webSocket {
        proxy_pass http://127.0.0.1:8000/webSocket;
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

::: warning 反向代理下的真实来源 IP 配置
登录限流、来源级登录锁定与 `@Limit(limitType = LimitType.IP)` 默认基于 `request.getRemoteAddr()`，避免被客户端伪造 `X-Forwarded-For` 绕过。经由 Nginx 反代部署时，务必确保后端已启用 `SERVER_FORWARD_HEADERS_STRATEGY=native`（或在 `application-prod.yml` 配置 `server.forward-headers-strategy: native`）；若 Nginx 与后端不在同一内网（跨公网转发），还需配置 `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` 将 Nginx 出口 IP 加入可信代理列表，并在防火墙限制后端 `8000` 端口仅对 Nginx 放行（详见 [锁与安全防护](/pages/010216/)）。
:::

## 前端部署

前端构建要求 **Node.js 20+（推荐 22 LTS）与 npm 10+**。打包前先核对 `eladmin-web/.env.production` 中的 `VUE_APP_BASE_API`：

- **同域部署（推荐）**：设为 `'/'`，由 Nginx 在同一域名下转发 `/api`、`/auth`、`/avatar`、`/file` 与 `/webSocket`，无跨域问题，且 WebSocket 会自动跟随当前协议（`ws` / `wss`）与域名，无需额外配置 `VUE_APP_WS_API`。
- **独立后端域名**：填写浏览器可访问的完整后端地址（如 `https://api.example.com`）。

### History 模式

项目默认采用 History 模式（`src/router/routers.js` 中使用 `createWebHistory(import.meta.env.BASE_URL)`），配合下方 Nginx 的 `try_files` 配置即可直接部署，无需修改前端代码。

### Hash 模式

如果不想在 Nginx 中配置 History 回退规则，可切换为 Hash 模式：

1. 修改 `eladmin-web/src/router/routers.js`，将路由模式改为 `createWebHashHistory`：

```js
import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: constantRouterMap
})

export default router
```

2. 修改 `eladmin-web/vite.config.js`，将 `base` 切换为相对路径 `'./'`：

```js
return {
  // Hash 模式下可使用 './'
  base: './',
```

### 打包项目

从仓库根目录进入 `eladmin-web/` 安装依赖并打包：

```bash
cd eladmin-web
npm install
npm run build:prod
```

构建产物位于 `eladmin-web/dist/`（内含静态资源目录 `static/` 及 Vite 预生成的 `.gz` 压缩文件）。将 `dist/` 上传到服务器，供 Nginx 提供静态服务。

### Nginx 配置

在 `/etc/nginx/conf.d/eladmin.conf`（或 `nginx.conf`）中添加站点配置。

#### 同域前后端合并配置（History 模式，推荐）

前端 `.env.production` 设置 `VUE_APP_BASE_API = '/'` 时，静态资源与后端接口由同一域名统一提供，无需处理跨域：

```nginx
server {
    listen 80;
    server_name 域名/外网IP;
    index index.html;
    root /home/wwwroot/eladmin/dist; # dist 上传路径
    client_max_body_size 100m;

    # 启用 Gzip；如 Nginx 已编译 http_gzip_static_module，gzip_static 可直接下发 Vite 预生成的 .gz 文件
    gzip on;
    gzip_static on;
    gzip_min_length 1k;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;

    # 避免刷新路由出现 404
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 后端业务接口、认证接口、头像与本地文件
    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        # 未挂 CDN 时用 $remote_addr 覆写防伪造；挂了 CDN 改为 $proxy_add_x_forwarded_for 并配合 set_real_ip_from
        proxy_set_header X-Forwarded-For $remote_addr;
    }

    # WebSocket（实时消息推送）
    location ^~ /webSocket {
        proxy_pass http://127.0.0.1:8000/webSocket;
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

::: tip 关于 `gzip_static on;`
如果执行 `nginx -t` 提示 `unknown directive "gzip_static"`，说明当前 Nginx 未编译 `http_gzip_static_module`，删除 `gzip_static on;` 保留 `gzip on;` 即可。
:::

#### Hash 模式配置

以下极简静态配置适用于**后端使用独立域名**的场景；如果 Hash 模式下仍采用同域部署（`VUE_APP_BASE_API = '/'`），请同步在 `server` 块内保留上面的 `client_max_body_size 100m;`、`/api|/auth|/avatar|/file` 与 `/webSocket` 反向代理块：

```nginx
server {
    listen 80;
    server_name 域名/外网IP;
    root /home/wwwroot/eladmin/dist; # dist 上传路径
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

### 二级目录部署

如需将前端部署在二级目录（例如 `/admin/`），必须同时调整前端构建 `base` 与 Nginx 回退路径，否则会出现静态资源 404 白屏或刷新路由 404：

1. 修改 `eladmin-web/vite.config.js` 的 `base` 为 `'/admin/'`（History 模式下 `src/router/routers.js` 中的 `import.meta.env.BASE_URL` 会自动同步该前缀；若使用 Hash 模式则保持 `base: './'`），然后重新执行 `npm run build:prod`。
2. 将 `eladmin-web/dist/` 内文件上传到 `/home/wwwroot/eladmin/admin/`，目录结构如下：

```text
/home/wwwroot/eladmin/
└── admin/
    ├── index.html
    └── static/
```

3. 配置 Nginx（如前后端同域部署且 `VUE_APP_BASE_API = '/'`，同步在同一 `server` 块中保留上面的 `location ~ ^/(api|auth|avatar|file)/` 与 `location ^~ /webSocket`）：

```nginx
server {
    listen 80;
    server_name 域名/外网IP;
    client_max_body_size 100m;

    # 访问 /admin 时自动补齐尾部斜杠
    location = /admin {
        return 301 /admin/;
    }

    location ^~ /admin/ {
        root /home/wwwroot/eladmin;
        index index.html;
        try_files $uri $uri/ /admin/index.html;
    }

    # 同域部署（VUE_APP_BASE_API = '/'）时，在此补充上面的后端接口与 WebSocket 反向代理块
}
```

## 移动端部署

如需同时部署移动端控制台 `eladmin-app`（含 H5 子路径 `/app-demo` Nginx 配置、微信小程序发布与 App 打包说明），详见 [移动端打包与部署](/pages/050104/)。

## 校验与重载 Nginx

修改 Nginx 配置后，先校验语法再平滑重载，避免配置错误中断线上服务：

```bash
nginx -t && systemctl reload nginx
```

生产环境建议为站点配置 HTTPS 证书（`listen 443 ssl;` 并将 HTTP 重定向至 HTTPS）。配置生效后，访问你的域名或 IP 地址即可进入系统。
