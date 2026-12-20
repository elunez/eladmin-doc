---
title: 开发与扩展
---

# 开发与扩展

## 声明式扩展工作台菜单

工作台首页的「常用应用（最多 7+1 格）」与二级页「全部应用（分组白卡 + 实时搜索 + 自定义置顶）」统一由 `src/config/menus.ts` 中的 `WORKBENCH_MENU_GROUPS` 驱动。

新增业务页面时，先在 `src/pages.json` 注册路由，再向 `WORKBENCH_MENU_GROUPS` 追加配置即可自动生效（无需手改工作台首页模板）：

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
      permission: 'order:list',       // 支持单权限字符串或任一命中数组；省略表示登录可见
      routeType: 'page',              // 'page' | 'tab' | 'opsTab'
      target: '/pages/orders/index',
      defaultPinned: false,           // 是否默认置顶到工作台首页
      pinPriority: 120,               // 默认置顶权重（越小越靠前）
      keywords: ['工单', '审批', 'order']
    }
  ]
}
```

- 首页默认最多置顶 7 个应用，第 8 格自动补充虚线「全部应用」入口，组成对称的 4×2 网格；权限较少的账号会自动调整为 2/3 列对称展示。
- 用户在「全部应用 → 管理常用」中自定义的常用顺序，会按当前登录用户名隔离持久化在本地存储中，重新登录后自动过滤已失效的权限项。

## 权限控制与动态底栏

权限校验集中在 `src/utils/permission.ts`，与后端 RBAC 约定保持一致：

| 方法 | 说明 |
| --- | --- |
| `isSuperAdmin()` | 判断当前账号是否持有 `super_admin` 角色（超级管理员自动全放行） |
| `hasPermission(code \| codes)` | 任一权限码命中返回 `true`（禁止硬编码 `'admin'`） |
| `hasAllPermissions(codes)` | 要求全部权限码同时命中（例如快速发布公告需同时具备 `notice:add` 与 `notice:publish`） |
| `hasAnyOpsPermission()` | 判断是否具备任一运维监控权限（服务 / 缓存 / 在线 / 异常日志 / 登录日志 / 定时任务） |

当登录账号不具备任何运维权限时，`appStore.syncOpsTabVisibility()` 会调用 `src/utils/tabbar.ts` 中的 `safeSetTabBarItemVisible(1, false)`，自动隐藏底部「运维」标签并收起工作台「运行概览」卡片，将底栏收拢为「工作台 / 消息 / 我的」三栏。

## 网络请求与分页适配

`src/utils/request.ts` 基于 `uni.request` 与 `uni.uploadFile` 封装统一请求层：

- **Token 自动注入与 401 锁**：自动携带 `Authorization` 请求头；登录态过期（HTTP 401）时通过防重入锁避免并发弹窗，清空会话后跳转登录页。
- **双后端分页适配**：调用 `adaptPageParams` 按 `VITE_APP_BACKEND_MODE` 统一处理页码，业务页面始终按 **1-based** 传递 `page: 1`，在 `jpa` 模式下自动转为 `page: 0`。
- **上传处理**：头像上传等场景走 `uploadFile`，直接复用框架默认 `multipart/form-data` 边界，不手动覆盖 `Content-Type`。

## 实时通知推送（WebSocket）

消息中心与工作台未读角标通过 `src/utils/websocket.ts` 与 `src/stores/notice.ts` 协同实现：

1. 建立连接前先调用 `POST /auth/websocket-ticket?channel=notice` 申请一次性短期票据，避免在 WebSocket URL 中暴露长期 JWT。
2. 通过 `uni.connectSocket` 连接 `/webSocket/notice?ticket=...`，内置 25 秒心跳保活与指数退避自动重连。
3. 收到服务端 `NOTICE_CREATED` / `NOTICE_READ` / `NOTICE_READ_ALL` 等推送事件后，自动刷新未读总数、同步底部「消息」Tab 红点角标并触发当前列表静默更新。

## 矢量图标与深浅双主题

- **跨端矢量图标**：`src/utils/icons.ts` 与 `src/components/AppIcon.vue` 采用内联 Data-URI SVG 方案，不依赖外部图标字体文件，在 H5、App 与微信小程序下均可清晰渲染且支持动态改色。新增图标只需向 `ICON_PATHS` 追加 SVG 路径。
- **双主题切换**：所有颜色均收敛在 `src/styles/theme.scss` 的 CSS 变量（`--el-bg-canvas`、`--el-bg-surface`、`--el-text-main` 等）中。在「我的 → 深色模式」切换后，`appStore.setThemeMode()` 会持久化主题并同步切换页面根类 `.theme-dark` 与原生 TabBar 配色。
- **底部弹窗规范**：复用全局 `.sheet-mask`（`z-index: 999`，完整覆盖 `uni-tabbar` 且不遮挡 Toast）、`.sheet-panel`、`.sheet-head` / `.sheet-close` 与 `.sheet-scroll` 独立滚动区，并在遮罩层添加 `@touchmove.stop.prevent` 防止底层页面滑动穿透。

[快速上手](/pages/050101/) · [结构与配置](/pages/050102/) · [打包与部署](/pages/050104/)
