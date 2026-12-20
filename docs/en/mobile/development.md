---
title: Development & Extensions
---

# Development & Extensions

## Declarative Workbench Menu Registry

Both the Workbench pinned grid (up to 7+1 tiles) and the secondary All Apps page (grouped cards, live search, and custom pinning) are driven by `WORKBENCH_MENU_GROUPS` in `src/config/menus.ts`.

To add a new business entry, register the page in `src/pages.json` and append an item to `WORKBENCH_MENU_GROUPS` — no workbench template edits required:

```ts
// src/config/menus.ts
{
  id: 'biz',
  name: '业务管理',
  items: [
    {
      key: 'orders',
      label: '工单处理',
      icon: 'file-text',
      bg: '#ebf3ff',
      darkBg: 'rgba(22, 119, 255, 0.18)',
      color: '#1677ff',
      permission: 'order:list',       // Single permission string or any-of array; omit for all logged-in users
      routeType: 'page',              // 'page' | 'tab' | 'opsTab'
      target: '/pages/orders/index',
      defaultPinned: false,           // Whether pinned to Workbench by default
      pinPriority: 120,               // Lower value sorts earlier in default pins
      keywords: ['工单', '审批', 'order']
    }
  ]
}
```

- Up to 7 pinned tiles appear on Workbench alongside the 8th dashed "All Apps" tile to form a symmetric 4×2 grid; accounts with fewer permissions automatically adapt to a 2- or 3-column grid.
- Custom pin orders edited in All Apps are persisted per username in local storage and automatically drop entries whose permissions have been revoked.

## Permissions & Dynamic TabBar

Permission helpers live in `src/utils/permission.ts` and align with ELADMIN's backend RBAC model:

| Helper | Purpose |
| --- | --- |
| `isSuperAdmin()` | Checks whether the account holds `super_admin` (automatically passes all permission checks) |
| `hasPermission(code \| codes)` | Returns `true` if any specified permission matches (never hardcode `'admin'`) |
| `hasAllPermissions(codes)` | Requires all permissions to match (e.g., publishing announcements requires both `notice:add` and `notice:publish`) |
| `hasAnyOpsPermission()` | Checks whether the account holds any operations monitoring permission |

When an account lacks all operations permissions, `appStore.syncOpsTabVisibility()` invokes `safeSetTabBarItemVisible(1, false)` in `src/utils/tabbar.ts` to hide the bottom Operations tab and collapse the Workbench runtime overview card, leaving a clean 3-tab bar (Workbench / Messages / Profile).

## Requests & Pagination Adaptation

`src/utils/request.ts` wraps `uni.request` and `uni.uploadFile`:

- **Auth header & 401 guard**: automatically attaches `Authorization`; uses a re-entrancy lock on HTTP 401 to prevent duplicate alerts before clearing the session and redirecting to login.
- **Dual-backend pagination**: pages always pass **1-based** `page: 1`; `adaptPageParams` converts to `page: 0` automatically when `VITE_APP_BACKEND_MODE=jpa`.
- **Multipart uploads**: `uploadFile` keeps the platform's default multipart boundary without overriding `Content-Type`.

## Real-Time Push (WebSocket)

`src/utils/websocket.ts` and `src/stores/notice.ts` handle live notifications:

1. Requests a short-lived ticket via `POST /auth/websocket-ticket?channel=notice` so the long-lived JWT is never exposed in the WebSocket URL.
2. Opens `/webSocket/notice?ticket=...` via `uni.connectSocket` with 25-second heartbeats and exponential-backoff reconnection.
3. Refreshes unread counts, updates the Messages TabBar badge, and refreshes active message lists on `NOTICE_CREATED`, `NOTICE_READ`, and `NOTICE_READ_ALL` events.

## Vector Icons & Light/Dark Theme

- **Cross-platform SVG icons**: `src/utils/icons.ts` and `src/components/AppIcon.vue` render inline Data-URI SVGs with zero external font files, ensuring crisp icons with dynamic coloring across H5, App, and Mini Program.
- **Theme variables**: all colors are centralized in CSS custom properties in `src/styles/theme.scss`. Toggling Dark Mode in Profile persists the setting, toggles `.theme-dark`, and syncs native TabBar styling.
- **Bottom sheet convention**: reuse `.sheet-mask` (`z-index: 999`, covering `uni-tabbar` without blocking `uni.showToast`), `.sheet-panel`, `.sheet-head` / `.sheet-close`, and `.sheet-scroll`, with `@touchmove.stop.prevent` on the backdrop to prevent scroll bleed.

[Quick Start](/en/pages/050101/) · [Structure & Config](/en/pages/050102/) · [Build & Deployment](/en/pages/050104/)
