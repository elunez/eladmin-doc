---
title: 常规部署
---

# 常规部署

## 后端部署

从仓库根目录打包后端。JPA 和 MP 的 JAR 版本号不同，使用本次构建生成的文件。

```bash
mvn -f eladmin/pom.xml -DskipTests package
```

可执行的 JAR 位于 `eladmin/eladmin-server/target/`（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin/eladmin-system/target/`，对应 `eladmin-system.jar`）。将它上传到服务器，以下命令用 `eladmin-server.jar` 作为部署文件名。部署前请确认生产环境的 MySQL 和 Redis 配置。 [数据库初始化](/pages/010103/#启动后端) · [存量库增量升级](/pages/010103/#存量库增量升级)

### 生产环境 JWT 密钥

两版在 `prod` 环境下都要求设置 `JWT_BASE64_SECRET`。生成并保存一份 Base64 密钥，解码后至少 64 字节。同一部署的所有实例和每次重启都使用同一份密钥。更换密钥后，用户需重新登录。

```bash
# 首次生成后，将该值保存到部署环境配置中。
export JWT_BASE64_SECRET="$(openssl rand -base64 64 | tr -d '\n')"
```

加载已保存的密钥后，启动后端。

```bash
java -jar eladmin-server.jar --spring.profiles.active=prod
```

如需 Swagger，在 `eladmin/eladmin-server/src/main/resources/config/application-prod.yml`（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin/eladmin-system/src/main/resources/config/application-prod.yml`）中设置 `swagger.enabled: true`，再打包部署。

### SMTP 凭据密钥

JPA 和 MP 启用邮件功能时都需要 `SMTP_CREDENTIAL_KEY`。首次配置可使用以下命令生成 Base64 密钥，解码后为 16 字节。

```bash
openssl rand -base64 16
```

将生成的值保存到后端进程的环境变量 `SMTP_CREDENTIAL_KEY` 中。公共配置 `application.yml` 会读取该变量并绑定到 `smtp.credential-key`。共用同一份邮件配置的后端实例和后续重启都应使用同一个值。

升级后启动后端，进入「工具管理 → 邮件管理」，重新填写并保存 SMTP 密码或授权码。旧 DES 凭据需要重新录入。以后更换密钥时，也需要再次保存 SMTP 密码。

**配置 Nginx**：使用 `nginx` 代理 `java` 服务，添加配置：

```nginx
server {
    listen 80;
    server_name 域名/当前服务器外网IP;
    location / {
        proxy_pass http://127.0.0.1:8000; # 这里的端口记得改成项目对应的哦
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        # 未挂 CDN 时直接用 $remote_addr 覆写防伪造；若前面挂了 CDN，改为 $proxy_add_x_forwarded_for 并配合 set_real_ip_from
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

::: warning 反向代理下的真实来源 IP 配置
登录限流、来源级登录锁定与 `@Limit(limitType = LimitType.IP)` 默认基于 `request.getRemoteAddr()`，避免被客户端伪造 `X-Forwarded-For` 绕过。经由 Nginx 反代部署时，请在后端生产配置开启 `server.forward-headers-strategy: native`；若 Nginx 与后端不在同一内网（跨公网转发），还需在后端启动环境变量中配置 `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` 将 Nginx 出口 IP 加入可信代理列表，并限制后端 `8000` 端口仅对 Nginx 放行（详见 [锁与安全防护](/pages/010216/)）。
:::
## 前端部署
打包前，在 `eladmin-web/.env.production` 中设置 `VUE_APP_BASE_API`。后端使用独立域名时，填写浏览器可访问的后端地址。同域名部署且 Nginx 已代理后端接口时，可设为 `'/'`。

### History 模式

项目默认采用 History 模式（`src/router/routers.js` 中使用 `createWebHistory()`），配合下方 Nginx 的 `try_files` 配置即可直接部署，无需修改前端代码。

### Hash 模式

如果不想在 Nginx 中配置 History 回退规则，可切换为 Hash 模式：

1、修改 `eladmin-web/src/router/routers.js`，将路由模式改为 `createWebHashHistory()`：

```js
import { createRouter, createWebHashHistory } from 'vue-router'

export default createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: constantRouterMap
})
```

2、修改 `eladmin-web/vite.config.js`，将 `base` 切换为相对路径 `'./'`：

```js
return {
  // hash 模式下可使用 './'
  base: './',
```

### 打包项目

在 `eladmin-web/` 目录执行以下命令打包前端。

```bash
npm run build:prod
```
构建产物位于 `eladmin-web/dist/`。将该目录上传到服务器，供 Nginx 提供静态文件。

### Nginx 配置

在 `nginx/conf/nginx.conf`（或 `conf.d/eladmin.conf`）中添加站点配置。

#### 同域前后端合并配置（History 模式，推荐）

前端 `.env.production` 设置 `VUE_APP_BASE_API = '/'` 时，静态资源与后端接口由同一个域名转发，无需处理跨域：

```nginx
server {
    listen 80;
    server_name 域名/外网IP;
    index index.html;
    root /home/wwwroot/eladmin/dist; # dist 上传路径

    # 避免刷新路由出现 404
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 后端业务接口与认证接口
    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        # 未挂 CDN 时用 $remote_addr 覆写防伪造；挂了 CDN 改为 $proxy_add_x_forwarded_for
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
        proxy_read_timeout 86400s;
    }
}
```

#### Hash 模式配置
```nginx
server {
    listen 80;
    server_name 域名/外网IP;

    location / {
        root /home/wwwroot/eladmin/dist; # dist 上传路径
        index index.html;
    }
}
```
### 二级目录部署

如需将前端部署在二级目录（例如 `/dist`），保证服务器目录名与 Nginx `location` 一致即可：

```nginx
server {
    listen 80;
    server_name 域名/外网IP;

    location /dist {
        root /home/wwwroot/eladmin/test;
        index index.html;
    }
}
```

对应目录结构：

```text
/home/wwwroot/eladmin/test/
└── dist/
    ├── index.html
    └── static/
```

## 移动端部署

如需同时部署移动端控制台 `eladmin-app`（含 H5 子路径 `/app-demo` Nginx 配置、微信小程序发布与 App 打包说明），详见 [移动端打包与部署](/pages/050104/)。

## 重启 Nginx

```bash
systemctl restart nginx
```

重启 `nginx` 后，访问你的域名或者 IP 地址即可。
