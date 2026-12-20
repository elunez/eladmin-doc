---
title: 打包与部署
---

# 打包与部署

`eladmin-app` 一套源码可分别打包为 **H5 静态站点**、**微信小程序** 以及 **iOS / Android App**。部署前请确保 ELADMIN 后端（`eladmin-mp` 或 `eladmin-jpa`）已正常运行，可参考 [常规部署](/pages/010401/) 或 [容器部署](/pages/010402/)。

## 一、H5 部署（含子路径 `/app-demo` 示例）

### 1. 配置生产环境变量

打开 `.env.production`，按实际部署架构填写后端接口地址与分页模式：

```bash
# 同域部署且由 Nginx 统一转发 /api /auth /avatar /file /webSocket 时，可填当前站点域名
VITE_APP_BASE_API=https://eladmin.vip
# 若后端独立部署在接口域名，则填写完整后端域名（后端需放行对应 CORS 源）
# VITE_APP_BASE_API=https://api.eladmin.vip

# 后端分页模式：mp（1-based） | jpa（0-based）
VITE_APP_BACKEND_MODE=mp
```

::: tip 二级目录部署路径
`src/manifest.json` 中 H5 默认使用 `hash` 路由模式，非常适合挂载在二级目录（例如 `https://eladmin.vip/app-demo`）。构建部署到二级目录时，建议在 `vite.config.ts` 中显式设置 `base: './'`（或通过 CLI 指定 `npx uni build --base /app-demo/`），确保静态资源与 `static/tabbar/` 图标按相对路径正确加载。
:::

### 2. 构建 H5 生产产物

```bash
npm run type-check
npm run build:h5
```

构建完成后，静态产物生成在 `dist/build/h5/` 目录。

### 3. Nginx 配置示例

#### 方式 A：子路径挂载（例如 `https://eladmin.vip/app-demo`）

将 `dist/build/h5/` 中的文件上传至服务器 `/home/wwwroot/eladmin-app/`，并在对应 HTTPS `server` 块中追加以下 `location`（与 Web 管理端、后端 API 共用同一域名，无跨域问题）：

```nginx
server {
    listen 443 ssl http2;
    server_name eladmin.vip;

    # 省略 SSL 证书配置 ...

    # 移动端 H5 入口（/app-demo 与 /app-demo/ 均正常访问）
    location = /app-demo {
        return 301 /app-demo/;
    }

    location ^~ /app-demo/ {
        alias /home/wwwroot/eladmin-app/;
        index index.html;
        try_files $uri $uri/ /app-demo/index.html;
    }

    # 后端 API、认证、头像、本地文件与 WebSocket 转发
    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
    }

    location /webSocket/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 3600s;
    }
}
```

#### 方式 B：独立域名根目录部署（例如 `https://m.eladmin.vip`）

```nginx
server {
    listen 443 ssl http2;
    server_name m.eladmin.vip;

    root /home/wwwroot/eladmin-app;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
    }

    location /webSocket/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 3600s;
    }
}
```

重载 Nginx 生效：

```bash
nginx -t && systemctl reload nginx
```

## 二、微信小程序打包与发布

1. **填写小程序 AppID**：在 `src/manifest.json` 的 `mp-weixin.appid` 中填入已注册的小程序 AppID。
2. **配置 HTTPS 生产接口**：在 `.env.production` 将 `VITE_APP_BASE_API` 设为已备案且启用 HTTPS 的后端域名（小程序正式版不支持 HTTP 或裸 IP）。
3. **执行构建**：

   ```bash
   npm run build:mp-weixin
   ```

4. **配置服务器合法域名**：登录微信公众平台，在「开发管理 → 开发设置 → 服务器域名」中将后端域名分别加入 `request`、`uploadFile` 与 `socket`（`wss://`）合法域名列表。
5. **上传提审**：使用微信开发者工具打开 `dist/build/mp-weixin/`，预览验证无误后点击「上传」提交审核。

## 三、iOS / Android App 打包

1. **配置应用信息**：在 `src/manifest.json` 中按需补充应用名称、版本号（`versionName` / `versionCode`）、DCloud AppID、启动图与桌面图标，并确认 `.env.production` 中的 `VITE_APP_BASE_API` 为公网可达的 HTTPS 地址。
2. **方式 A：CLI 构建资源包**

   ```bash
   npm run build:app
   ```

   产物输出至 `dist/build/app/`，可用于离线原生工程打包。

3. **方式 B：HBuilderX 云打包（推荐）**
   - 在 HBuilderX 中导入 `eladmin-app` 项目目录。
   - 通过「发行 → 原生 App-云打包」选择 Android（APK / AAB）或 iOS（IPA），填写自有签名证书后等待构建完成下载安装包。

::: warning 生产部署核查清单
1. **后端公钥同步**：若后端修改了 `rsa.private_key`，构建前务必同步更新 `src/config/settings.ts` 中的 `RSA_PUBLIC_KEY`。
2. **WebSocket 协议升级**：生产站点启用 HTTPS 后，客户端会自动使用 `wss://`，请确保 Nginx `/webSocket/` 路由已配置 `Upgrade` 与 `Connection "upgrade"` 头，否则消息中心无法实时推送。
3. **来源 IP 透传**：后端经 Nginx 代理时，按 [常规部署](/pages/010401/#后端部署) 要求开启 `server.forward-headers-strategy: native`，避免登录限流与登录日志误记为 `127.0.0.1`。
:::

[快速上手](/pages/050101/) · [结构与配置](/pages/050102/) · [开发与扩展](/pages/050103/)
