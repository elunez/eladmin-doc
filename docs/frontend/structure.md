---
title: 结构与配置
---

# 结构与配置

## 目录结构

`eladmin-web` 基于 **Vue 3 + Element Plus + Pinia + Vue Router 4 + Vite + Axios**（纯 JS）构建，核心目录结构如下：

```text
eladmin-web/
├── .env.development          # 本地开发环境变量（默认指向 http://localhost:8000）
├── .env.production           # 生产构建环境变量（支持直连域名或 Nginx 代理 '/'）
├── index.html                # Vite 入口 HTML
├── vite.config.js            # Vite 路径别名、SVG 精灵图虚拟模块、开发代理与 Gzip 预压缩配置
├── eslint.config.mjs         # ESLint 9 Flat Config 校验配置
└── src/
    ├── api/                  # 后端接口定义（data.js 提供通用分页查询与导出）
    ├── assets/
    │   ├── icons/svg/        # SVG 图标源目录（由内置插件自动注册给 <svg-icon> 与图标选择器）
    │   └── styles/           # 全局样式（eladmin.scss / element-ui.scss / element-variables.scss / sidebar.scss）
    ├── components/
    │   ├── Crud/             # 核心通用 CRUD 框架与配套 UI 组件（路径别名 @crud）
    │   ├── Dict/             # 全局数据字典插件（dicts 选项自动批量加载）
    │   ├── Permission/       # 权限与角色指令 v-permission / v-role
    │   └── ...               # AvatarCropper、CountTo、DateRangePicker、IconSelect、ThemePicker、WangEditor 等
    ├── layout/               # 整体布局框架（侧边栏、顶部导航、标签栏 TagsView、右侧设置面板）
    ├── mixins/               # 轻量列表混入（crud.js，适用于无需完整 CU 体系的简单列表页）
    ├── router/               # 静态路由 routers.js 与动态路由鉴权守卫 index.js（Vue Router 4）
    ├── store/                # Pinia 状态管理（api、app、permission、settings、tagsView、user）
    ├── utils/                # Axios 封装、Token、RSA 加密、树形数据、路径解析与校验工具
    ├── views/                # 业务页面（按模块划分：system / monitor / tools / generator / components）
    ├── settings.js           # 全局默认布局与系统参数配置
    └── main.js               # 入口文件（挂载 Pinia、Router、Element Plus 与图标、字典插件、权限指令）
```

### 路径别名

`vite.config.js` 中预置了两个常用别名，编写业务代码时可直接引用：

| 别名 | 映射目录 | 示例 |
| --- | --- | --- |
| `@` | `src/` | `import request from '@/utils/request'` |
| `@crud` | `src/components/Crud/` | `import CRUD, { presenter } from '@crud/crud'` |

## 环境变量与接口代理

### 本地开发（`.env.development`）

```bash
ENV = 'development'

# 后端接口地址（本地开发时由 vite.config.js server.proxy 代理转发；独立推送域名可另行指定 VUE_APP_WS_API）
# vite.config.js 已配置 envPrefix: ['VITE_', 'VUE_APP_']，同时兼容既有 VUE_APP_* 变量名
VUE_APP_BASE_API = 'http://localhost:8000'
```

本地启动（`npm run dev`，默认端口 `8013`）时，`src/utils/request.js` 将 `baseURL` 设为 `'/'`，通过 `vite.config.js` 中的代理规则将 `/api`、`/auth`、`/avatar`、`/file` 与 `/webSocket` 请求转发至 `VUE_APP_BASE_API`，避免开发期跨域问题；WebSocket 默认根据 `VUE_APP_BASE_API` 与当前站点地址自动推导 `ws://` / `wss://`：

```js
// vite.config.js（节选）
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

### 生产构建（`.env.production`）

```bash
ENV = 'production'

# 同域部署时由 Nginx 转发后端接口，配置示例见部署文档
# 后端使用独立域名时，填写浏览器可访问的完整接口地址
VUE_APP_BASE_API = '/'
# 默认按接口协议自动选择 ws 或 wss
# 独立的 WebSocket 地址可通过 VUE_APP_WS_API 显式配置，默认跟随接口地址
```

::: tip 关于 Gzip 预压缩
执行 `npm run build:prod` 时，`vite.config.js` 中的 `vite-plugin-compression2` 会自动为超过 10KB 的 `.js` / `.css` / `.html` / `.svg` 生成对应的 `.gz` 静态文件，Nginx 开启 `gzip_static on;` 后即可直接下发预压缩资源；本地 `npm run dev` 不会触发压缩，不影响热更新速度。
:::

## 全局配置（`src/settings.js`）

系统的默认标题、布局外观、Token 键名与请求超时均集中定义在 `src/settings.js`：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `title` | `'ELADMIN'` | 浏览器页签标题前缀 |
| `tagsView` | `true` | 是否显示顶部多页签栏（TagsView） |
| `tagsIcon` | `true` | 顶部多页签是否显示菜单图标 |
| `fixedHeader` | `true` | 滚动内容区时是否固定顶部导航栏 |
| `sideTheme` | `'theme-dark'` | 侧边栏默认风格：`theme-dark`（深色）或 `theme-light`（浅色） |
| `sidebarLogo` | `true` | 侧边栏顶部是否显示系统 Logo 与名称 |
| `uniqueOpened` | `true` | 侧边栏是否只保持一个子菜单展开（手风琴模式） |
| `TokenKey` | `'ELADMIN-TOEKN'` | Token 在 Cookie 中存储的键名（如需修改请保持前后端或清理旧缓存一致） |
| `tokenCookieExpires` | `1` | 登录勾选「记住我」时 Token Cookie 保留天数 |
| `passCookieExpires` | `1` | 登录勾选「记住我」时密码 Cookie 保留天数 |
| `timeout` | `1200000` | Axios 请求超时时间（毫秒，默认 20 分钟，方便大文件导出/上传） |
| `showFooter` | `true` | 页面底部是否显示版权与备案信息 |
| `footerTxt` | `'© 2018-2026 ...'` | 底部版权文案（支持 HTML） |
| `caseNumber` | `''` | 备案号，填写后会自动附在底部版权文字后 |

## 动态主题与 CSS 变量

前端通过 `src/components/ThemePicker` 与 `src/store/modules/settings.js` 实现了**无刷新动态换肤与布局配置持久化**：

- 用户在右上角「界面风格设置」面板中修改主题色、侧边栏深浅色、页签显隐等配置后，会自动持久化到 `localStorage`（键名 `eladmin-layout-settings`），并支持一键恢复默认设置（`useSettingsStore().resetSettings()`）；
- `applyThemeCssVars(theme)` 会根据主色动态计算并向 `:root` 同步注入 Element Plus 变量（`--el-color-primary` 及其 light/dark 色阶）与一组自定义 CSS 变量，业务组件可以直接复用这些变量，自动跟随全局换肤：

| CSS 变量 | 用途 |
| --- | --- |
| `--theme-color` | 当前主题主色（默认 `#1677ff`） |
| `--theme-color-hover` | 主色悬停高亮色 |
| `--theme-color-active` | 主色按压加深色 |
| `--theme-color-light` | 浅色高亮背景（如选中态、徽标底色） |
| `--theme-color-border` | 浅色主题边框 |
| `--theme-color-focus` | 输入框/按钮聚焦描边阴影色 |
| `--theme-color-dark-bg` / `--theme-color-dark-border` / `--theme-color-dark-text` | 深色侧边栏中的主题高亮背景、边框与文字色 |

```scss
// 在业务页面中直接复用主题变量
.custom-badge {
  color: var(--theme-color);
  background: var(--theme-color-light);
  border: 1px solid var(--theme-color-border);
}
```
