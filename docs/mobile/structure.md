---
title: 结构与配置
---

# 结构与配置

## 目录结构

`eladmin-app` 采用标准 `uni-app` Vue 3 + TypeScript + Vite 工程布局，核心目录如下：

```text
eladmin-app/
├── .env.development          # 开发环境变量（API 地址、H5 代理目标、mp/jpa 分页模式）
├── .env.production           # 生产环境变量（构建前替换为真实后端域名）
├── index.html                # H5 入口模板（含 viewport-fit=cover 与状态栏 meta）
├── tsconfig.json             # TypeScript 编译配置（同时校验 src/ 与 vite.config.ts）
├── vite.config.ts            # Vite 配置（别名 @、默认端口 8015 与 H5 开发代理）
└── src/
    ├── api/                  # 后端接口封装（auth / monitor / online / log / job / user / notice）
    ├── components/           # 跨端公共组件（AppIcon、RingGauge、TrendChart、StatusBadge、EmptyState）
    ├── config/
    │   ├── settings.ts       # 全局默认配置、存储键名与默认 RSA 公钥
    │   └── menus.ts          # 工作台与「全部应用」统一菜单注册表
    ├── pages/
    │   ├── login/            # 纯白极简登录页
    │   ├── workbench/        # 工作台首页（index.vue）与全部应用页（apps.vue）
    │   ├── ops/              # 运维监控（服务/缓存/在线/日志/任务）、异常详情与任务执行日志
    │   ├── users/            # 用户管理与角色授权
    │   ├── messages/         # 消息中心、详情与快速发布全员公告
    │   └── profile/          # 个人中心、基本资料、账号安全与个人审计日志
    ├── static/               # 应用图标与 4 套透明 TabBar 图标（81×81px PNG）
    ├── stores/               # Pinia 状态管理（app、user、notice）
    ├── styles/theme.scss     # 浅色 / 深色双主题 CSS 变量与通用卡片、弹窗样式
    ├── types/                # API 契约与全局配置 TypeScript 类型
    ├── utils/                # 跨端请求、纯 JS RSA 加密、WebSocket、权限、底栏与矢量图标库
    ├── manifest.json         # 多端应用清单（H5 rpx 适配、微信小程序与 App 权限配置）
    ├── pages.json            # 页面路由注册、导航栏与底部 TabBar 配置
    ├── App.vue               # 应用生命周期入口（站点配置、登录态恢复与推送初始化）
    └── main.ts               # Vue 3 + Pinia 启动入口
```

## 环境变量与 H5 代理

### 开发环境（`.env.development`）

```bash
# 后端接口根地址（H5 开发态走下方 Vite 代理；App / 小程序端需填写设备可达的完整地址）
VITE_APP_BASE_API=http://127.0.0.1:8000
# H5 开发服务器代理目标
VITE_DEV_PROXY_TARGET=http://127.0.0.1:8000
# 后端分页基准模式：mp（1-based，默认） | jpa（0-based）
VITE_APP_BACKEND_MODE=mp
```

### 生产环境（`.env.production`）

```bash
# 生产后端地址（若与 H5 同域部署且 Nginx 已代理 /api /auth /webSocket，可改为相对根或完整域名）
VITE_APP_BASE_API=https://api.eladmin.vip
# 后端分页基准模式：mp（1-based，默认） | jpa（0-based）
VITE_APP_BACKEND_MODE=mp
```

### H5 开发服务器代理

`vite.config.ts` 默认监听 `8015` 端口（避开 Vite 默认 `5173` 与 Web 端 `8013`），并将 `/api`、`/auth`、`/avatar`、`/file` 与 `/webSocket`（含 `ws: true`）自动转发到 `VITE_DEV_PROXY_TARGET`，开发期无需后端额外放开 CORS：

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

::: warning 局域网与真机调试提示
- 默认配置 `host: '0.0.0.0'` 便于同一局域网下的手机直接访问 `http://<本机局域网IP>:8015` 进行真机调试。若在公共或不可信网络开发，建议改为 `host: '127.0.0.1'`。
- 在手机端调试微信小程序或 App 时，`127.0.0.1` 指向手机自身，请将 `VITE_APP_BASE_API` 替换为宿主机局域网 IP 或内网穿透域名。
:::

## 多端清单与屏幕适配

`src/manifest.json` 中针对 H5 端设置了合理的 `rpx` 缩放上限，避免在宽屏手机或桌面浏览器中元素过度放大：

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

## RSA 公钥配置

登录密码、修改密码与换绑邮箱均使用 `src/utils/rsaEncrypt.ts`（纯 TypeScript 实现的 RSA-PKCS1-v1_5，无 DOM / `window` 依赖，H5 / App / 小程序通用）加密后提交。

默认公钥位于 `src/config/settings.ts` 的 `RSA_PUBLIC_KEY`，与 ELADMIN 后端默认私钥匹配。如果后端替换了 `rsa.private_key`，请同步更新 `RSA_PUBLIC_KEY`。

[快速上手](/pages/050101/) · [开发与扩展](/pages/050103/) · [打包与部署](/pages/050104/)
