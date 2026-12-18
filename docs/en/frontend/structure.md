---
title: Structure & Config
---

# Structure & Config

## Directory Structure

`eladmin-web` is built with **Vue 3 + Element Plus + Pinia + Vue Router 4 + Vite + Axios** (plain JavaScript). Its core directory layout is shown below:

```text
eladmin-web/
├── .env.development          # Local dev environment variables (defaults to http://localhost:8000)
├── .env.production           # Production build environment variables (direct domain or Nginx proxy '/')
├── index.html                # Vite HTML entry point
├── vite.config.js            # Vite aliases, virtual SVG sprite module, dev proxy, and Gzip pre-compression
├── eslint.config.mjs         # ESLint 9 flat config
└── src/
    ├── api/                  # Backend API modules (data.js provides generic paginated queries and export)
    ├── assets/
    │   ├── icons/svg/        # SVG icon sources (auto-registered for <svg-icon> and IconSelect)
    │   └── styles/           # Global styles (eladmin.scss / element-ui.scss / element-variables.scss / sidebar.scss)
    ├── components/
    │   ├── Crud/             # Core generic CRUD framework and companion UI components (alias @crud)
    │   ├── Dict/             # Global data dictionary plugin (batch-loads declared dicts)
    │   ├── Permission/       # Permission and role directives: v-permission / v-role
    │   └── ...               # AvatarCropper, CountTo, DateRangePicker, IconSelect, ThemePicker, WangEditor, etc.
    ├── layout/               # Overall layout shell (sidebar, navbar, TagsView, right-hand settings drawer)
    ├── mixins/               # Lightweight list mixin (crud.js, for simple tables without full CU flows)
    ├── router/               # Static routes (routers.js) and dynamic route auth guard (index.js, Vue Router 4)
    ├── store/                # Pinia stores (api, app, permission, settings, tagsView, user)
    ├── utils/                # Axios wrapper, token, RSA encryption, tree helpers, path parsing, validators
    ├── views/                # Business pages by module (system / monitor / tools / generator / components)
    ├── settings.js           # Global default layout and system settings
    └── main.js               # Entry file (mounts Pinia, Router, Element Plus, icons, dict plugin, directives)
```

### Path Aliases

Two path aliases are preconfigured in `vite.config.js`:

| Alias | Mapped Directory | Example |
| --- | --- | --- |
| `@` | `src/` | `import request from '@/utils/request'` |
| `@crud` | `src/components/Crud/` | `import CRUD, { presenter } from '@crud/crud'` |

## Environment Variables & API Proxy

### Local Development (`.env.development`)

```bash
ENV = 'development'

# Backend API base URL (proxied by vite.config.js server.proxy in dev; set VUE_APP_WS_API for a separate push host)
# vite.config.js sets envPrefix: ['VITE_', 'VUE_APP_'] to stay compatible with legacy VUE_APP_* variables
VUE_APP_BASE_API = 'http://localhost:8000'
```

During local development (`npm run dev`, default port `8013`), `src/utils/request.js` sets `baseURL` to `'/'`, and `vite.config.js` proxies `/api`, `/auth`, `/avatar`, `/file`, and `/webSocket` to `VUE_APP_BASE_API` to avoid CORS issues. WebSocket URLs automatically derive `ws://` or `wss://` from `VUE_APP_BASE_API` and the current site origin:

```js
// vite.config.js (excerpt)
server: {
  port: 8013,
  proxy: {
    '/api': { target: baseApi, changeOrigin: true },
    '/auth': { target: baseApi, changeOrigin: true },
    '/avatar': { target: baseApi, changeOrigin: true },
    '/file': { target: baseApi, changeOrigin: true },
    '/webSocket': { target: baseApi, changeOrigin: true, ws: true }
  }
}
```

### Production Build (`.env.production`)

```bash
ENV = 'production'

# For same-origin deployment, Nginx proxies backend routes (see the Deployment guide)
# If the backend uses a separate domain, set the full browser-accessible URL
VUE_APP_BASE_API = '/'
# Selects ws or wss automatically based on the API protocol by default
# Specify a standalone WebSocket endpoint via VUE_APP_WS_API if needed
```

::: tip About Gzip Pre-Compression
Running `npm run build:prod` invokes `vite-plugin-compression2` in `vite.config.js` to generate `.gz` files for `.js`, `.css`, `.html`, and `.svg` assets larger than 10 KB. Enable `gzip_static on;` in Nginx to serve them directly. `npm run dev` skips compression so HMR stays fast.
:::

## Global Settings (`src/settings.js`)

Default title, layout appearance, token cookie key, and request timeout are centralized in `src/settings.js`:

| Option | Default | Description |
| --- | --- | --- |
| `title` | `'ELADMIN'` | Browser tab title prefix |
| `tagsView` | `true` | Whether to display the top multi-tab bar (TagsView) |
| `tagsIcon` | `true` | Whether to show menu icons inside TagsView tabs |
| `fixedHeader` | `true` | Whether to keep the top navbar fixed while scrolling |
| `sideTheme` | `'theme-dark'` | Default sidebar theme: `theme-dark` or `theme-light` |
| `sidebarLogo` | `true` | Whether to show the logo and app name at the top of the sidebar |
| `uniqueOpened` | `true` | Whether only one sidebar submenu stays expanded at a time (accordion mode) |
| `TokenKey` | `'ELADMIN-TOEKN'` | Cookie key storing the auth token (keep frontend/backend aligned and clear old cookies if changed) |
| `tokenCookieExpires` | `1` | Token cookie lifetime in days when "Remember Me" is checked |
| `passCookieExpires` | `1` | Password cookie lifetime in days when "Remember Me" is checked |
| `timeout` | `1200000` | Axios request timeout in ms (defaults to 20 minutes to accommodate large exports/uploads) |
| `showFooter` | `true` | Whether to display footer copyright and filing info |
| `footerTxt` | `'© 2018-2026 ...'` | Footer copyright text (supports HTML) |
| `caseNumber` | `''` | ICP/filing number appended after the copyright text when set |

## Dynamic Theming & CSS Variables

`src/components/ThemePicker` and `src/store/modules/settings.js` provide **runtime theme switching and persisted layout preferences without a page reload**:

- Changes made in the top-right **Theme Style Settings** drawer (primary color, sidebar theme, tab visibility, etc.) are persisted to `localStorage` under `eladmin-layout-settings`, and can be reset via `useSettingsStore().resetSettings()`.
- `applyThemeCssVars(theme)` computes and injects Element Plus variables (`--el-color-primary` plus its light/dark shades) and a set of custom CSS variables onto `:root`. Reuse them in feature components so they follow theme changes automatically:

| CSS Variable | Purpose |
| --- | --- |
| `--theme-color` | Active primary theme color (default `#1677ff`) |
| `--theme-color-hover` | Hover highlight shade |
| `--theme-color-active` | Pressed/active darker shade |
| `--theme-color-light` | Soft highlight background (e.g., selected state, badge fill) |
| `--theme-color-border` | Light theme-tinted border |
| `--theme-color-focus` | Input/button focus ring shadow color |
| `--theme-color-dark-bg` / `--theme-color-dark-border` / `--theme-color-dark-text` | Highlight background, border, and text colors inside the dark sidebar |

```scss
// Reuse theme variables directly in feature pages
.custom-badge {
  color: var(--theme-color);
  background: var(--theme-color-light);
  border: 1px solid var(--theme-color-border);
}
```
