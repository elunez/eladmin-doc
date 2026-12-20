---
title: Structure & Config
---

# Structure & Config

## Directory Structure

`eladmin-app` uses the standard `uni-app` Vue 3 + TypeScript + Vite layout:

```text
eladmin-app/
├── .env.development          # Dev env vars (API URL, H5 proxy target, mp/jpa pagination mode)
├── .env.production           # Prod env vars (replace with your production backend domain)
├── index.html                # H5 HTML entry (viewport-fit=cover and status bar meta)
├── tsconfig.json             # TypeScript config (checks both src/ and vite.config.ts)
├── vite.config.ts            # Vite config (@ alias, default port 8015, H5 dev proxy)
└── src/
    ├── api/                  # Backend API wrappers (auth / monitor / online / log / job / user / notice)
    ├── components/           # Shared components (AppIcon, RingGauge, TrendChart, StatusBadge, EmptyState)
    ├── config/
    │   ├── settings.ts       # Global settings, storage keys, and default RSA public key
    │   └── menus.ts          # Unified menu registry for Workbench & All Apps
    ├── pages/
    │   ├── login/            # Minimalist login page
    │   ├── workbench/        # Workbench home (index.vue) & All Apps page (apps.vue)
    │   ├── ops/              # Operations monitor (server/cache/online/logs/jobs), error detail, job logs
    │   ├── users/            # User management & role assignment
    │   ├── messages/         # Message center, notice detail, and broadcast publisher
    │   └── profile/          # Profile, edit info, account security, and personal audit logs
    ├── static/               # App logo and 4 pairs of transparent TabBar icons (81×81px PNG)
    ├── stores/               # Pinia stores (app, user, notice)
    ├── styles/theme.scss     # Light/dark CSS variables, cards, buttons, and bottom sheets
    ├── types/                # TypeScript definitions for API contracts and settings
    ├── utils/                # Request wrapper, zero-DOM RSA encrypt, WebSocket, permission, TabBar, SVG icons
    ├── manifest.json         # Multi-platform manifest (H5 rpx limits, WeChat & App settings)
    ├── pages.json            # Page routes, navigation bars, and native TabBar config
    ├── App.vue               # App lifecycle (site config, session restore, push startup)
    └── main.ts               # Vue 3 + Pinia bootstrap
```

## Environment Variables & H5 Proxy

### Development (`.env.development`)

```bash
# Backend API root URL (H5 dev uses Vite proxy below; App/Mini Program require a reachable URL)
VITE_APP_BASE_API=http://127.0.0.1:8000
# H5 dev server proxy target
VITE_DEV_PROXY_TARGET=http://127.0.0.1:8000
# Backend pagination mode: mp (1-based, default) | jpa (0-based)
VITE_APP_BACKEND_MODE=mp
```

### Production (`.env.production`)

```bash
# Production backend URL (use your domain when hosted separately or behind the same Nginx origin)
VITE_APP_BASE_API=https://api.eladmin.vip
# Backend pagination mode: mp (1-based, default) | jpa (0-based)
VITE_APP_BACKEND_MODE=mp
```

### H5 Dev Proxy

`vite.config.ts` listens on port `8015` by default (avoiding Vite's `5173` and `eladmin-web`'s `8013`) and proxies `/api`, `/auth`, `/avatar`, `/file`, and `/webSocket` (`ws: true`) to `VITE_DEV_PROXY_TARGET` so local H5 development needs no extra CORS setup:

```ts
server: {
  host: '0.0.0.0',
  port: 8015,
  proxy: {
    '/api': { target: proxyTarget, changeOrigin: true },
    '/auth': { target: proxyTarget, changeOrigin: true },
    '/avatar': { target: proxyTarget, changeOrigin: true },
    '/file': { target: proxyTarget, changeOrigin: true },
    '/webSocket': { target: proxyTarget, changeOrigin: true, ws: true }
  }
}
```

::: warning LAN & Real-Device Debugging
- `host: '0.0.0.0'` allows phones on the same Wi-Fi network to preview H5 at `http://<LAN-IP>:8015`. On public or untrusted networks, restrict it to `host: '127.0.0.1'`.
- When debugging WeChat Mini Program or App on a real phone, `127.0.0.1` points to the phone itself — set `VITE_APP_BASE_API` to your machine's LAN IP or a tunnel domain.
:::

## Multi-Platform Manifest & Screen Scaling

`src/manifest.json` caps H5 `rpx` scaling so components stay well proportioned on large phones and desktop browsers:

```json
"h5": {
  "title": "ELADMIN 移动控制台",
  "router": {
    "mode": "hash"
  },
  "rpxCalcMaxDeviceWidth": 480,
  "rpxCalcBaseDeviceWidth": 375,
  "rpxCalcIncludeWidth": 750
}
```

## RSA Public Key

Login, password change, and email rebinding encrypt passwords using `src/utils/rsaEncrypt.ts` — a zero-DOM TypeScript RSA-PKCS1-v1_5 implementation that works identically on H5, App, and WeChat Mini Program.

The default key lives in `RSA_PUBLIC_KEY` inside `src/config/settings.ts`. If you replace `rsa.private_key` on the backend, update `RSA_PUBLIC_KEY` to match.

[Quick Start](/en/pages/050101/) · [Development & Extensions](/en/pages/050103/) · [Build & Deployment](/en/pages/050104/)
