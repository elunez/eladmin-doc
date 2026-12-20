---
title: Build & Deployment
---

# Build & Deployment

A single `eladmin-app` codebase builds into an **H5 static site**, a **WeChat Mini Program**, and **iOS / Android App** packages. Make sure your ELADMIN backend (`eladmin-mp` or `eladmin-jpa`) is already deployed — see [Standard Deployment](/en/pages/010401/) or [Container Deployment](/en/pages/010402/).

## 1. H5 Deployment (Including `/app-demo` Subdirectory Example)

### 1. Configure Production Environment Variables

Edit `.env.production` to match your backend topology and pagination mode:

```bash
# Same-origin deployment where Nginx proxies /api /auth /avatar /file /webSocket
VITE_APP_BASE_API=https://eladmin.vip
# Or a dedicated backend domain (ensure CORS allows the H5 origin)
# VITE_APP_BASE_API=https://api.eladmin.vip

# Backend pagination mode: mp (1-based) | jpa (0-based)
VITE_APP_BACKEND_MODE=mp
```

::: tip Subdirectory Deployment
H5 defaults to `hash` routing in `src/manifest.json`, which makes mounting under a subdirectory (such as `https://eladmin.vip/app-demo`) straightforward. Before building for a subdirectory, set `base: './'` in `vite.config.ts` (or run `npx uni build --base /app-demo/`) so static assets and `static/tabbar/` icons resolve cleanly.
:::

### 2. Build the H5 Bundle

```bash
npm run type-check
npm run build:h5
```

Static output is written to `dist/build/h5/`.

### 3. Nginx Configuration

#### Option A: Mount Under a Subdirectory (e.g. `https://eladmin.vip/app-demo`)

Upload the contents of `dist/build/h5/` to `/home/wwwroot/eladmin-app/` and add these locations inside your HTTPS `server` block (sharing the same origin as the backend API to avoid CORS):

```nginx
server {
    listen 443 ssl http2;
    server_name eladmin.vip;

    # SSL certificate configuration ...

    # Mobile H5 entry (handles both /app-demo and /app-demo/)
    location = /app-demo {
        return 301 /app-demo/;
    }

    location ^~ /app-demo/ {
        alias /home/wwwroot/eladmin-app/;
        index index.html;
        try_files $uri $uri/ /app-demo/index.html;
    }

    # Proxy backend API, auth, avatars, local files, and WebSocket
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

#### Option B: Dedicated Domain Root (e.g. `https://m.eladmin.vip`)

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

Validate and reload Nginx:

```bash
nginx -t && systemctl reload nginx
```

## 2. WeChat Mini Program Build & Release

1. **Set AppID**: fill in your registered Mini Program AppID under `mp-weixin.appid` in `src/manifest.json`.
2. **Use an HTTPS Backend**: set `VITE_APP_BASE_API` in `.env.production` to an ICP-registered HTTPS domain (production Mini Programs reject HTTP and raw IPs).
3. **Build**:

   ```bash
   npm run build:mp-weixin
   ```

4. **Whitelist Domains**: in the WeChat Mini Program console (**Development → Development Settings → Server Domains**), add your backend domain to `request`, `uploadFile`, and `socket` (`wss://`).
5. **Upload for Review**: open `dist/build/mp-weixin/` in WeChat DevTools, preview on a device, and upload for review.

## 3. iOS / Android App Packaging

1. **Configure App Metadata**: update app name, version (`versionName` / `versionCode`), DCloud AppID, splash screen, and icons in `src/manifest.json`, and point `VITE_APP_BASE_API` in `.env.production` to a public HTTPS URL.
2. **Option A — CLI Build**

   ```bash
   npm run build:app
   ```

   Outputs to `dist/build/app/` for native offline packaging.

3. **Option B — HBuilderX Cloud Build (Recommended)**
   - Import the `eladmin-app` folder into HBuilderX.
   - Choose **Publish → Native App - Cloud Packaging**, select Android (APK / AAB) or iOS (IPA), supply your signing certificate, and download the generated installer.

::: warning Production Deployment Checklist
1. **Sync RSA Public Key**: if the backend changed `rsa.private_key`, update `RSA_PUBLIC_KEY` in `src/config/settings.ts` before building.
2. **WebSocket Upgrade Headers**: under HTTPS, the client automatically connects via `wss://`. Ensure the Nginx `/webSocket/` block forwards `Upgrade` and `Connection "upgrade"`, otherwise live notice push will fail.
3. **Trusted Client IP Forwarding**: when running behind Nginx, enable `server.forward-headers-strategy: native` on the backend (see [Standard Deployment](/en/pages/010401/#backend-deployment)) so rate limits and login logs record real client IPs instead of `127.0.0.1`.
:::

[Quick Start](/en/pages/050101/) · [Structure & Config](/en/pages/050102/) · [Development & Extensions](/en/pages/050103/)
