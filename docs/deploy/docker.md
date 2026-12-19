---
title: 容器部署
---

# 容器部署

对于熟悉 Docker 的开发者来说，使用 Docker 部署管理更加的简单高效

我一般习惯将 home 目录作为工作目录，因此 Docker 挂载的文件也都会存放在 home 目录中

## 安装 Docker

```bash
curl -fsSL https://get.docker.com | bash -s docker --mirror Aliyun && systemctl start docker && systemctl enable docker
```
如果拉取官方镜像较慢，可在 `/etc/docker/daemon.json` 中配置可用的镜像加速地址，修改后重载 Docker 服务：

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

## 安装 MySQL 与 Redis

这里使用的是 mariadb 镜像，并且将 mariadb 数据库文件挂载到宿主机的 `/home/mysql/` 目录下：

```bash
docker run -v /home/mysql/:/var/lib/mysql \
-p 3306:3306 -e MYSQL_ROOT_PASSWORD=123456 \
--privileged=true --restart=always --name mariadb -d mariadb
```

安装 Redis：

```bash
docker run -itd --name redis --restart=always -p 6379:6379 redis
```

## 构建与启动 Java 容器

从所选仓库的根目录打包后端，再将 `eladmin/eladmin-server/target/` 生成的可执行 JAR 放到服务器的构建目录，并命名为 `eladmin-server.jar`（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin/eladmin-system/target/`，对应 `eladmin-system.jar`）。 [后端打包和生产密钥](/pages/010401/#后端部署)

### 构建镜像

在 JAR 所在目录创建 `Dockerfile`，使用 Java 8 运行时。 [Eclipse Temurin 官方镜像](https://hub.docker.com/_/eclipse-temurin)

```dockerfile
FROM eclipse-temurin:8-jre-noble
COPY eladmin-server.jar /app.jar
ENV TZ=Asia/Shanghai
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

```bash
docker build -t eladmin .
```

### 启动 Java 容器

在宿主机上将部署环境变量保存到 `/etc/eladmin/eladmin.env`，并限制文件的读取权限。下面是环境文件示例，数据库和 Redis 地址应从 Java 容器内可访问。数据库名以已初始化的数据库为准。

```text
SPRING_PROFILES_ACTIVE=prod
DB_HOST=172.17.0.1
DB_PORT=3306
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=填写数据库密码
REDIS_HOST=172.17.0.1
REDIS_PORT=6379
JWT_BASE64_SECRET=填写已保存的Base64密钥
# 启用邮件功能时配置
SMTP_CREDENTIAL_KEY=填写已保存的SMTP密钥
```

Redis 使用密码时，添加 `REDIS_PWD`。生产 JWT 密钥应保存在宿主机的部署配置中，通过运行参数传给容器。 [生产环境 JWT 密钥](/pages/010401/#生产环境-jwt-密钥)

启用邮件功能时，在同一环境文件中配置 `SMTP_CREDENTIAL_KEY`。升级后在邮件管理中重新保存密码或授权码。 [SMTP 凭据密钥](/pages/010401/#smtp-凭据密钥)

```bash
docker run -d \
  --name eladmin --restart always \
  -p 8000:8000 \
  --env-file /etc/eladmin/eladmin.env \
  -v /home/data/:/home/eladmin/ \
  eladmin
```

## 安装与配置 Nginx 容器

### 安装 Nginx

::: tip
- /home/nginx/conf.d 用于存放配置文件
- /home/nginx/cert 用于存放 https 证书
- /home/nginx/html 用于存放网页文件
- /home/nginx/logs 用于存放日志
:::

首先在 `/home/nginx` 目录创建 `nginx.conf` 文件，不然安装 Nginx 会报错：

```nginx
user  nginx;
worker_processes  1;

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

#    access_log  /var/log/nginx/access.log  main;

    sendfile        on;
    #tcp_nopush     on;

    keepalive_timeout  65;

    include /etc/nginx/conf.d/*.conf;
}
```

然后安装 Nginx：

```bash
docker run -d \
--name nginx --restart always \
-p 80:80 -p 443:443 \
-e "TZ=Asia/Shanghai" \
-v /home/nginx/nginx.conf:/etc/nginx/nginx.conf \
-v /home/nginx/conf.d:/etc/nginx/conf.d \
-v /home/nginx/logs:/var/log/nginx \
-v /home/nginx/cert:/etc/nginx/cert \
-v /home/nginx/html:/usr/share/nginx/html \
nginx:alpine
```

### 配置 Nginx

这里使用 Nginx 反向代理访问后端服务，由于容器内部通信，因此需要使用容器的 IP，也就是 172.17.0.1。

在 `/home/nginx/conf.d` 创建一个 `eladmin.conf` 配置文件，文件内容如下：

```nginx
server
    {
        listen 80;
        server_name 域名/外网IP;
        index index.html;
        root  /usr/share/nginx/html/eladmin/dist;  #dist上传的路径

        # 避免访问出现 404 错误
        location / {
          try_files $uri $uri/ @router;
          index  index.html;
        }

        location @router {
          rewrite ^.*$ /index.html last;
        }

        # 接口
        location /api {
          proxy_pass http://172.17.0.1:8000;
          proxy_set_header X-Forwarded-Proto $scheme;
          proxy_set_header X-Forwarded-Port $server_port;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_set_header Upgrade $http_upgrade;
          proxy_set_header Connection "upgrade";
        }

        # 授权接口
        location /auth {
          proxy_pass http://172.17.0.1:8000;
          proxy_set_header X-Forwarded-Proto $scheme;
          proxy_set_header X-Forwarded-Port $server_port;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_set_header Upgrade $http_upgrade;
          proxy_set_header Connection "upgrade";
        }

        # WebSocket 服务
        location /webSocket {
          proxy_redirect off;
          proxy_pass http://172.17.0.1:8000/webSocket;
          proxy_http_version 1.1;
          proxy_set_header Upgrade $http_upgrade;
          proxy_set_header Connection "upgrade";
          proxy_set_header Host $http_host;
          proxy_set_header X-Real-IP $remote_addr;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_connect_timeout 60s;
          proxy_read_timeout 86400s;
          proxy_send_timeout 60s;
        }

        # 头像
        location /avatar {
          proxy_pass http://172.17.0.1:8000;
        }

        # 文件
        location /file {
          proxy_pass http://172.17.0.1:8000;
        }
    }
```
注意：容器中 `/usr/share/nginx/html/eladmin/dist` 对应宿主机的 `/home/nginx/html/eladmin/dist` 目录，因此文件上传到宿主机的目录即可

## 打包并上传前端

Nginx 代理同域名下的 `/api`、`/auth` 等接口时，在 `eladmin-web/.env.production` 中设置 `VUE_APP_BASE_API` 为 `'/'`，然后从仓库根目录执行以下命令。

```bash
cd eladmin-web
npm install
npm run build:prod
```

将生成的 `eladmin-web/dist/` 上传到宿主机的 `/home/nginx/html/eladmin/dist/`。修改 Nginx 配置后，检查配置并重新加载。

```bash
docker exec nginx nginx -t
docker exec nginx nginx -s reload
```
