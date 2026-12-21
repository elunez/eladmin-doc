---
title: Quick Start
---

# Quick Start

`eladmin-app` is the official cross-platform mobile console for ELADMIN, built with **uni-app (Vue 3 + TypeScript + Vite + Pinia)**. One codebase targets **H5, iOS & Android App, and WeChat Mini Program**. It connects to `eladmin-mp` (1-based pagination) by default and can switch to `eladmin-jpa` (0-based pagination) via environment variables.

- Repository: [GitHub · elunez/eladmin-app](https://github.com/elunez/eladmin-app) · [Gitee · elunez/eladmin-app](https://gitee.com/elunez/eladmin-app) (default branch `master`)
- Latest Release: `v1.0.0` · [GitHub Release](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee Release](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0)
- Live Demo: [Mobile Console Demo](https://eladmin.vip/app-demo) (demo accounts: `admin / 123456` or `test / 123456`)

## Screenshots

<div class="el-mobile-gallery">
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-login.png" alt="Mobile login screen" loading="lazy" />
    <figcaption>Login</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-workbench.png" alt="Mobile workbench home" loading="lazy" />
    <figcaption>Workbench</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-apps.png" alt="Mobile all apps and pinned shortcuts" loading="lazy" />
    <figcaption>All Apps</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-monitor.png" alt="Mobile server monitor and trend chart" loading="lazy" />
    <figcaption>Server Monitor</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-users.png" alt="Mobile user management" loading="lazy" />
    <figcaption>User Management</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-profile.png" alt="Mobile profile center" loading="lazy" />
    <figcaption>Profile</figcaption>
  </figure>
</div>

## Core Modules

The mobile app focuses on high-frequency monitoring, real-time alerts, and on-the-go user administration rather than cramming complex desktop forms onto small screens:

| Module | Features |
| --- | --- |
| **Auth & Login** | Cross-platform RSA password encryption, dynamic captcha toggle, remembered username, and session guard |
| **Workbench** | Live runtime overview (CPU / Memory / Redis / Online) for ops accounts, customizable 7+1 pinned shortcuts with grouped All Apps search, and latest notices |
| **Operations** | Server metrics & live trend charts, Redis cache monitor, online session kick-out, exception & login logs, account unlock, and scheduled job control |
| **Users** | Department filter, member search, quick call & email copy, allowlist-based role assignment, enable/disable toggle, and one-time password reset |
| **Messages** | Categorized announcements & inbox notices, WebSocket push with TabBar badge sync, mark-all-read, and quick broadcast publishing for admins |
| **Profile** | Avatar upload, profile editing, password change, email rebinding, searchable personal operation & login logs, and light / dark theme toggle |

## Prerequisites

| Tool | Notes |
| --- | --- |
| Node.js `>= 18.18.0` | Node.js 20 / 22 LTS recommended |
| ELADMIN Backend | Run `eladmin-mp` or `eladmin-jpa` first (default port `8000`) |
| WeChat DevTools (optional) | Required for debugging and uploading the WeChat Mini Program |
| HBuilderX (optional) | Required for iOS / Android device debugging or cloud builds |

## Clone & Run

```bash
# Clone the mobile repository (Gitee mirror: https://gitee.com/elunez/eladmin-app.git)
git clone https://github.com/elunez/eladmin-app.git
cd eladmin-app

# Install dependencies
npm install

# Start the H5 dev server (default: http://localhost:8015)
npm run dev:h5
```

Other target commands:

```bash
# Compile WeChat Mini Program in dev mode (open dist/dev/mp-weixin in WeChat DevTools)
npm run dev:mp-weixin

# Compile App in dev mode (open dist/dev/app in HBuilderX)
npm run dev:app

# TypeScript type check
npm run type-check
```

## Switching Between MP and JPA Backends

By default `eladmin-app` targets `eladmin-mp` (1-based pagination). To connect to `eladmin-jpa` (0-based pagination), change `VITE_APP_BACKEND_MODE` in `.env.development` (or `.env.production`):

```bash
# mp (1-based, default) | jpa (0-based)
VITE_APP_BACKEND_MODE=jpa
```

`src/utils/request.ts` adapts page numbers automatically without touching page code.

::: tip Dependency Version Note
`@dcloudio/vite-plugin-uni` strictly pins `vite@5.2.8` in its `peerDependencies`. Do not bump `vite` independently to Vite 6+; upgrade it together with the full `@dcloudio/*` suite once DCloud ships Vite 6 support.
:::

[Structure & Config](/en/pages/050102/) · [Development & Extensions](/en/pages/050103/) · [Build & Deployment](/en/pages/050104/)
