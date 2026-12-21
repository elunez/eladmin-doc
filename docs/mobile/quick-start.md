---
title: 快速上手
---

# 快速上手

`eladmin-app` 是 ELADMIN 的官方移动端跨平台控制台，基于 **uni-app（Vue 3 + TypeScript + Vite + Pinia）** 构建，一套源码覆盖 **H5、iOS & Android App 与微信小程序**。默认对接 `eladmin-mp`（1-based 分页），并可通过环境变量切换兼容 `eladmin-jpa`（0-based 分页）。

- 源码仓库：[GitHub · elunez/eladmin-app](https://github.com/elunez/eladmin-app) · [Gitee · elunez/eladmin-app](https://gitee.com/elunez/eladmin-app)（默认主分支 `master`）
- 正式版：`v1.0.0` · [GitHub 正式版](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee 正式版](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0)
- 在线演示：[移动控制台体验](https://eladmin.vip/app-demo)（测试账号 `admin / 123456` 或 `test / 123456`）

## 界面预览

<div class="el-mobile-gallery">
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-login.png" alt="移动端登录界面" loading="lazy" />
    <figcaption>登录界面</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-workbench.png" alt="移动端工作台首页" loading="lazy" />
    <figcaption>工作台</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-apps.png" alt="移动端全部应用与自定义常用" loading="lazy" />
    <figcaption>全部应用</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-monitor.png" alt="移动端服务监控与实时趋势图" loading="lazy" />
    <figcaption>服务监控</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-users.png" alt="移动端用户管理" loading="lazy" />
    <figcaption>用户管理</figcaption>
  </figure>
  <figure class="el-mobile-shot">
    <img src="/images/2026/app-profile.png" alt="移动端个人中心" loading="lazy" />
    <figcaption>个人中心</figcaption>
  </figure>
</div>

## 核心功能模块

移动端围绕高频巡检、审批通知与应急账号处置场景设计，避免把 PC 端复杂表单与代码生成器照搬到小屏：

| 模块 | 主要功能 |
| --- | --- |
| **登录鉴权** | 跨端 RSA 密码加密、动态图形验证码开关、记住账号与会话准入守卫 |
| **工作台** | 运维权限账号展示实时运行概览（CPU / 内存 / Redis / 在线人数）；7+1 常用应用网格、分组搜索与自定义置顶，底部展示最新消息 |
| **运维监控** | 服务监控（环形仪表盘与实时趋势图）、Redis 缓存监控、在线用户强退、异常与登录日志、账号解锁及定时任务启停/执行 |
| **用户管理** | 部门筛选、成员搜索、快捷拨号与邮箱复制、可分配角色白名单授权、账号启停与一次性随机重置密码 |
| **消息中心** | 站内信与系统公告分级浏览、WebSocket 实时推送、底栏未读角标同步、一键全部已读及管理员快速发布全员公告 |
| **个人中心** | 头像上传、基本资料编辑、修改密码、换绑邮箱、个人操作日志与登录记录搜索、浅色 / 深色主题切换 |

## 环境要求

| 工具 | 说明 |
| --- | --- |
| Node.js `>= 18.18.0` | 建议使用 Node.js 20 / 22 LTS |
| ELADMIN 后端服务 | 先启动 `eladmin-mp` 或 `eladmin-jpa`（默认端口 `8000`） |
| 微信开发者工具（可选） | 调试与上传微信小程序产物时使用 |
| HBuilderX（可选） | 进行 iOS / Android 真机调试或云打包时使用 |

## 拉取与启动

```bash
# 克隆移动端仓库（国内也可替换为 Gitee：https://gitee.com/elunez/eladmin-app.git）
git clone https://github.com/elunez/eladmin-app.git
cd eladmin-app

# 安装依赖（若官方源较慢，可临时指定 npmmirror）
npm install

# 启动 H5 本地开发（默认访问 http://localhost:8015）
npm run dev:h5
```

多端开发与校验命令：

```bash
# 微信小程序开发编译（输出至 dist/dev/mp-weixin，用微信开发者工具导入）
npm run dev:mp-weixin

# App 开发编译（输出至 dist/dev/app，导入 HBuilderX 运行）
npm run dev:app

# TypeScript 类型检查
npm run type-check
```

## 对接 JPA / MP 双后端

默认按 `eladmin-mp`（1-based 分页）运行。若后端为 `eladmin-jpa`（0-based 分页），只需修改 `.env.development`（或 `.env.production`）中的分页模式变量：

```bash
# mp（1-based，默认） | jpa（0-based）
VITE_APP_BACKEND_MODE=jpa
```

`src/utils/request.ts` 会根据该变量自动转换分页参数，无需改动业务页面代码。

::: tip 依赖版本提示
`@dcloudio/vite-plugin-uni` 的 `peerDependencies` 精确锁定了 `vite@5.2.8`。依赖安全扫描工具提示升级 Vite 6 时，请勿单独修改 `vite` 版本，等待 DCloud 官方适配新版后连同 `@dcloudio/*` 套件一并升级。
:::

[结构与配置](/pages/050102/) · [开发与扩展](/pages/050103/) · [打包与部署](/pages/050104/)
