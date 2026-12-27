---
title: 更新日志
outline: false
pageClass: changelog-page
prev: false
next: false
---

# 更新日志

## JPA v4.0.0 / MP v3.0.0（JDK 17+）

<div class="cl-meta">
  <span class="cl-badge is-latest">最新版本</span>
  <span class="cl-badge is-sync">JDK 17+ / Vue 3</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v4.0.0" target="_blank" rel="noopener noreferrer">JPA v4.0.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v4.0.0" target="_blank" rel="noopener noreferrer">JPA v4.0.0 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v3.0.0" target="_blank" rel="noopener noreferrer">MP v3.0.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v3.0.0" target="_blank" rel="noopener noreferrer">MP v3.0.0 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.2.2...v4.0.0" target="_blank" rel="noopener noreferrer">JPA 完整对比</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.2.2...v3.0.0" target="_blank" rel="noopener noreferrer">MP 完整对比</a>
</div>

- 后端升级至 Spring Boot 4.1.4，编译和运行均需 JDK 17+。同步迁移到 Jakarta、Jackson 3 和 OpenAPI 3，前端继续使用 Vue 3。
- MP 升级至 MyBatis-Plus 3.5.19。JPA 默认使用 MySQL 8.0+ 方言，使用 MariaDB 10.6+ 时需显式指定方言。
- 菜单外链开关统一读写 `iFrame`。在线会话键移除 `v2:`，升级后用户需重新登录。
- 从 JPA v3.2.2 或 MP v2.2.2 升级无需新增 SQL。切换前请核对 [Redis 和数据库配置](/pages/010103/)。

## JPA v3.2.2 / MP v2.2.2（JDK 8）

<div class="cl-meta">
  <span class="cl-badge is-sync">JDK 8 / Vue 3</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.2.2" target="_blank" rel="noopener noreferrer">JPA v3.2.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.2.2" target="_blank" rel="noopener noreferrer">JPA v3.2.2 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.2.2" target="_blank" rel="noopener noreferrer">MP v2.2.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.2" target="_blank" rel="noopener noreferrer">MP v2.2.2 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.2.1...v3.2.2" target="_blank" rel="noopener noreferrer">JPA 完整对比</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.2.1...v2.2.2" target="_blank" rel="noopener noreferrer">MP 完整对比</a>
</div>

- 统一登录、缓存和账号锁定时的用户名匹配规则，修复并发改密后旧登录凭据和会话可能继续生效的问题。
- 切换账号后，无权访问原页面时回到首页，有权限时保留查询参数和锚点。
- 修复确认弹窗权限判断、文本框行数类型、上传控件对齐以及字典和本地文件的删除路径。
- 从 JPA v3.2.1 或 MP v2.2.1 升级无需新增 SQL，更新后端并重新构建前端即可。

## JPA v3.2.1 / MP v2.2.1 / App v1.0.0

<div class="cl-meta">
  <span class="cl-badge is-sync">三版同步</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.2.1" target="_blank" rel="noopener noreferrer">JPA v3.2.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.2.1" target="_blank" rel="noopener noreferrer">JPA v3.2.1 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1" target="_blank" rel="noopener noreferrer">MP v2.2.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.1" target="_blank" rel="noopener noreferrer">MP v2.2.1 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-app/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">App v1.0.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">App v1.0.0 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.2...v3.2.1" target="_blank" rel="noopener noreferrer">JPA 完整对比</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.2...v2.2.1" target="_blank" rel="noopener noreferrer">MP 完整对比</a>
</div>

#### 移动端首个正式版

- **官方移动端跨平台控制台 `eladmin-app v1.0.0` 发布**：基于 **uni-app（Vue 3 + TypeScript + Vite + Pinia）** 构建，一套代码覆盖 **H5、iOS & Android App 与微信小程序**，涵盖登录与动态权限、工作台与应用中心、运维监控（服务/Redis/在线用户/异常与登录日志/定时任务）、用户管理、消息中心（WebSocket 实时推送）与个人中心（浅色/深色主题）；默认对接 `eladmin-mp`（1-based），可通过 `VITE_APP_BACKEND_MODE=jpa` 兼容 `eladmin-jpa`（0-based），并已消除构建期 Sass 弃用警告及补齐双语文档与预览截图。 [移动端文档](/pages/050101/) · [移动端演示](https://eladmin.vip/app-demo) · [初始化](https://github.com/elunez/eladmin-app/commit/97a7d64) · [构建清理](https://github.com/elunez/eladmin-app/commit/f00f4b3)

#### 安全加固与修复

- **登录验证码、来源频控与用户名枚举防护**：默认图形验证码升级为 4 位纯字母 `spec`（算术回退升级为两位数加减与 `SecureRandom`）；新增单来源 IP 验证码与登录失败限流（`login.rate-limit.*`），登录失败锁定改为按来源隔离并统一错误提示以消除用户名枚举风险，配套增量脚本 `sql/upgrade/20261219_升级登录验证码默认类型.sql`。 [JPA 安全加固](https://github.com/elunez/eladmin/commit/62e43219) · [JPA 纯字母](https://github.com/elunez/eladmin/commit/647c2fc3) · [MP 安全加固](https://github.com/elunez/eladmin-mp/commit/b652019) · [MP 纯字母](https://github.com/elunez/eladmin-mp/commit/1e87926)
- **后端基础工具边界修复**：修复 `PageUtil` 内存分页越界与整数溢出问题，兼容 `StringUtils.getIp` 对 IPv6 本机回环地址（`::1` / `0:0:0:0:0:0:0:1`）的解析与空值兜底，并补充单元测试。 [JPA PageUtil](https://github.com/elunez/eladmin/commit/60665a24) · [MP PageUtil](https://github.com/elunez/eladmin-mp/commit/2af83c5) · [IPv6 兼容](https://github.com/elunez/eladmin-mp/commit/4de199a)

#### 体验优化与文档

- **三档全局界面密度与导航交互**：重构前端紧凑 / 标准 / 宽松三档全局界面密度样式并默认启用标准尺寸；修复组件尺寸下拉交互死区并优化导航右侧栏防误选与文案。 [界面密度](https://github.com/elunez/eladmin-mp/commit/775701e) · [尺寸下拉修复](https://github.com/elunez/eladmin-mp/commit/8230360)
- **表格横向滚动条吸底与列宽优化**：为后台宽表格新增横向滚动条吸底体验，调整角色管理与登录日志表格列宽分配。 [滚动条吸底](https://github.com/elunez/eladmin-mp/commit/1b648a3) · [登录日志列宽](https://github.com/elunez/eladmin-mp/commit/5dc461f)
- **中英双语 README 与版本元数据**：补齐项目根及前后端中英文 README 与切换导航（JPA 含 PR #952），补充移动端仓库与演示入口；同步正式版元数据至 JPA `3.2.1`、MP `2.2.1`。 [JPA 双语文档](https://github.com/elunez/eladmin/commit/37d4382f) · [MP 双语文档](https://github.com/elunez/eladmin-mp/commit/1bf00b9) · [JPA 元数据](https://github.com/elunez/eladmin/commit/3930839e) · [MP 元数据](https://github.com/elunez/eladmin-mp/commit/a18a9e2)

<div class="cl-upgrade">
<div class="cl-upgrade-title">存量升级说明（v3.2 / v2.2 → v3.2.1 / v2.2.1）</div>

执行增量脚本 `sql/upgrade/20261219_升级登录验证码默认类型.sql` 并清理 Redis 中的 `config::*` 缓存；若部署在 Nginx 等反向代理之后，请核对可信来源 IP 转发与边缘防伪造配置后再重启后端并重新构建前端产物（无新增前端依赖）。从更早版本升级请按顺序执行对应增量脚本。 [存量库增量升级](/pages/010103/#存量库增量升级) · [登录安全与锁定](/pages/010216/)

</div>

## JPA v3.2 / MP v2.2

<div class="cl-meta">
  <span class="cl-badge is-sync">双版同步</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.2" target="_blank" rel="noopener noreferrer">JPA v3.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.2" target="_blank" rel="noopener noreferrer">JPA v3.2 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.2" target="_blank" rel="noopener noreferrer">MP v2.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2" target="_blank" rel="noopener noreferrer">MP v2.2 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.1...v3.2" target="_blank" rel="noopener noreferrer">JPA 完整对比</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.1...v2.2" target="_blank" rel="noopener noreferrer">MP 完整对比</a>
</div>

#### 架构升级

- **前端全面升级至 Vue 3 技术栈**：前端迁移至 **Vue 3.5 + Element Plus 2.9 + Pinia 3 + Vue Router 4.5 + Vite 6**（纯 JavaScript），完整保留并重构公共 CRUD 组件、权限/角色指令与业务页面，并同步更新 `eladmin-gen` 前端代码生成模板；旧版 **JDK 8 + Vue 2** 代码冻结归档至各仓库 `jdk8-vue2` 分支（仅接收必要安全修复）。 [JPA](https://github.com/elunez/eladmin/commit/5fba33c1) · [MP](https://github.com/elunez/eladmin-mp/commit/6c4fef5) · [分支说明](https://github.com/elunez/eladmin-mp/commit/6732887)
- **Vite 产物优化与 SVG 虚拟模块**：优化构建分包策略、合并异步零散样式并改用虚拟模块按需打包 SVG 图标，缩减首屏加载体积与请求数。 [JPA](https://github.com/elunez/eladmin/commit/4d7f6af9) · [MP](https://github.com/elunez/eladmin-mp/commit/417e0ae) · [样式合并](https://github.com/elunez/eladmin-mp/commit/ff44df1)

#### 交互与体验优化

- **切页流畅度与缓存优化**：开启首页 `Dashboard` 常驻缓存、瘦身页签快照并移除切页过渡 `will-change`；初始化侧边栏默认展开当前激活父级菜单消除刷新展开卡顿；新增左侧菜单悬停（50ms 防抖）/ `mousedown` 路由分包预加载；收口切页与面包屑过渡为 `0.42s ease`，并在主内容区预留滚动条槽位（`scrollbar-gutter: stable`）消除切页入场横向抖动。 [侧边栏与行内弹层](https://github.com/elunez/eladmin-mp/commit/64c3fd6) · [默认展开](https://github.com/elunez/eladmin-mp/commit/353a8ab) · [首页缓存](https://github.com/elunez/eladmin-mp/commit/2a9a7fb) · [预加载与过渡](https://github.com/elunez/eladmin-mp/commit/a2d7900) · [滚动条槽位](https://github.com/elunez/eladmin-mp/commit/1a9f818)
- **表格行高、按钮态与提示收口**：统一后台普通表格数据行高为 `41px` 并收口表内控件尺寸；默认初始化搜索栏展开态、修复导出按钮加载态闪烁与默认 loading 延迟，并简化全局通知提示为紧凑单行样式。 [表格行高](https://github.com/elunez/eladmin-mp/commit/319bb3f) · [紧凑通知](https://github.com/elunez/eladmin-mp/commit/a7c7b02)
- **在线会话标识优化**：在线用户会话编号改为仅展示随机标识并缩短用户哈希前缀，减少冗余信息暴露。 [会话标识](https://github.com/elunez/eladmin-mp/commit/7377db5) · [前缀优化](https://github.com/elunez/eladmin-mp/commit/e230208)

#### 安全加固与依赖升级

- **用户管理与文件删除漏洞修复**：修复新增用户接口通过请求体批量赋值覆盖已有账号，以及修改/删除头像时旧头像路径可控导致的任意文件删除漏洞（同步回填 `jdk8-vue2`）。 [JPA](https://github.com/elunez/eladmin/commit/af499c9b) · [MP](https://github.com/elunez/eladmin-mp/commit/1cd99d9)
- **令牌绑定与会话吊销加固**：修复管理员修改用户名后未吊销原用户在线会话的问题，在令牌校验链路补充 JWT `userId` 与在线会话归属绑定校验，并新增 `SECURITY.md` 安全漏洞私密披露策略（同步回填 `jdk8-vue2`）。 [JPA](https://github.com/elunez/eladmin/commit/a4acd7d3) · [MP](https://github.com/elunez/eladmin-mp/commit/b7f3f73)
- **前端依赖安全升级**：升级 `echarts` 至 `6.x`、`md-editor-v3` 至 `7.x` 修复 Dependabot 安全告警；正式版元数据切换至 JPA `3.2` / `3.2.0`、MP `2.2` / `2.2.0`。 [JPA](https://github.com/elunez/eladmin/commit/00a378a7) · [MP](https://github.com/elunez/eladmin-mp/commit/bbe44be)

<div class="cl-upgrade">
<div class="cl-upgrade-title">存量升级说明（v3.1 / v2.1 → v3.2 / v2.2）</div>

从 JPA v3.1 / MP v2.1 升级至 v3.2 / v2.2 **无新增数据库表结构变更**，无需执行增量 SQL。升级时请使用 **Node.js 20+（推荐 22 LTS）与 npm 10+** 删除旧 `eladmin-web/node_modules` 后重新执行 `npm install` 并构建前端；后端替换新版重启后，旧令牌因新增 `userId` 绑定校验会平滑要求受影响会话重新登录（或直接清理 Redis 在线令牌缓存）。从更早版本升级请先按顺序执行对应增量脚本。 [存量库增量升级](/pages/010103/#存量库增量升级)

</div>

## JPA v3.1 / MP v2.1

<div class="cl-meta">
  <span class="cl-badge is-sync">双版同步</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.1" target="_blank" rel="noopener noreferrer">JPA v3.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.1" target="_blank" rel="noopener noreferrer">JPA v3.1 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.1" target="_blank" rel="noopener noreferrer">MP v2.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.1" target="_blank" rel="noopener noreferrer">MP v2.1 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.0...v3.1" target="_blank" rel="noopener noreferrer">JPA 完整对比</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.0...v2.1" target="_blank" rel="noopener noreferrer">MP 完整对比</a>
</div>

#### 新增

- **系统参数配置**：新增 `sys_config` 参数配置模块，支持查询、维护和排序系统参数，并内置密码复杂度、登录锁定阈值、验证码、单点登录、站点页脚及上传大小限制等参数动态生效。 [JPA](https://github.com/elunez/eladmin/commit/f68f4df2) · [MP](https://github.com/elunez/eladmin-mp/commit/1eea839)
- **登录安全锁定与独立登录日志**：登录失败累计达到阈值自动锁定账号并支持后台解锁（与管理员手动解锁计数统一）；将登录成功/失败记录拆入独立 `sys_login_log` 表与「登录日志」页面。 [JPA](https://github.com/elunez/eladmin/commit/f37413d5) · [MP](https://github.com/elunez/eladmin-mp/commit/b552383)
- **通知公告与站内信**：新增通知公告发布、草稿/保存并发布工作流、已读明细反查及站内信消息中心；支持 WebSocket 同域实时推送并按发布轮次隔离接收与已读记录。 [JPA](https://github.com/elunez/eladmin/commit/366de4b7) · [MP](https://github.com/elunez/eladmin-mp/commit/6f623dc) · [发布轮次隔离](https://github.com/elunez/eladmin-mp/commit/c7e143e)
- **角色关联用户反查与批量授权**：支持在角色管理弹窗反查已绑定用户列表，并支持批量分配或取消用户授权及同步清理授权缓存。 [JPA](https://github.com/elunez/eladmin/commit/d746a22e) · [MP](https://github.com/elunez/eladmin-mp/commit/9d83759)

#### 修改

- **代码生成模块重构**：接口语义化拆分为 `/meta`、`/preview`、`/download`、`/generate`；预览工作台支持 Java/XML/JS/Vue/SQL 多语言高亮与一键复制；配置页支持扫描后端模块、表头全选、路径预览与 `menu.sql.ftl` 菜单权限脚本模板。 [JPA](https://github.com/elunez/eladmin/commit/f8381cf8) · [MP](https://github.com/elunez/eladmin-mp/commit/240c4f6)
- **工具与存储重构**：优化 `tool_local_storage` 与 `tool_s3_storage` 表结构、统一文件名/改名并补齐本地存储下载；升级邮件与支付宝工具配置，拆分密钥属性 `SMTP_CREDENTIAL_KEY` / `ALIPAY_CREDENTIAL_KEY` 加密存储。 [存储优化](https://github.com/elunez/eladmin-mp/commit/971153b) · [邮件与支付宝](https://github.com/elunez/eladmin-mp/commit/c16fece) · [密钥配置](https://github.com/elunez/eladmin-mp/commit/e8f0793)
- **个人中心、部门与权限收口**：个人中心改版并展示最近登录时间/IP 与密码修改时间；部门管理改为全量树展示并保持刷新展开态；补齐监控与工具菜单权限标识并清理前端冗余 `admin` 权限码。 [个人中心](https://github.com/elunez/eladmin-mp/commit/c7783a6) · [部门全量树](https://github.com/elunez/eladmin-mp/commit/dda7358) · [权限补齐](https://github.com/elunez/eladmin-mp/commit/c170c62)
- **前端体验与底层依赖**：统一全局通知样式与无标题错误提示，前端开发服务热更新改用原生 WebSocket，升级 Redisson 并移除旧版 `wangeditor` 与 `commons-configuration` 依赖；版本号切换至 JPA `3.1` / MP `2.1`。 [通知样式](https://github.com/elunez/eladmin-mp/commit/4e2746c) · [依赖升级](https://github.com/elunez/eladmin-mp/commit/b496147)

#### 修复

- **账号锁定与缓存一致性**：统一登录锁定计数逻辑并修复角色批量取消授权后的用户权限缓存刷新。 [JPA](https://github.com/elunez/eladmin/commit/bc522bf3) · [MP](https://github.com/elunez/eladmin-mp/commit/086fd4e)
- **代码生成模板与边界兜底**：修复前端模板 `DateRangePicker` 漏导入与参数校验，修复 MP `Mapper-xml.ftl` 区间 `size() >= 2` 与空串过滤、JPA `ServiceImpl.ftl` 任意位置唯一键编译错误、以及 `GenUtil` 空键与 `FileUtil` GET 下载默认编码兜底。
- **前端细节修复**：清洗站点页脚渲染并同步登录验证码开关状态，优化通知公告弹窗标题对齐与自适应宽度。 [页脚与验证码](https://github.com/elunez/eladmin-mp/commit/0a510b2) · [通知弹窗](https://github.com/elunez/eladmin-mp/commit/f223f38)

<div class="cl-upgrade">
<div class="cl-upgrade-title">存量升级说明（v3.0 / v2.0 → v3.1 / v2.1）</div>

从 JPA v3.0 / MP v2.0 升级时，先备份数据库并按顺序执行 `20261211_*` 与 `20261212_*` 共 8 份增量脚本，清理 Redis 缓存（`user_login_cache:*` / `user-login-cache:*`、`role::*`、`menu::*`、`user::*`、`config::*`），如使用邮件或支付宝工具需按需配置 `SMTP_CREDENTIAL_KEY` / `ALIPAY_CREDENTIAL_KEY` 后重启。 [存量库增量升级](/pages/010103/#存量库增量升级)

</div>

## JPA v3.0 / MP v2.0

<div class="cl-meta">
  <span class="cl-badge is-sync">双版同步</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.0" target="_blank" rel="noopener noreferrer">JPA v3.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.0" target="_blank" rel="noopener noreferrer">JPA v3.0 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.0" target="_blank" rel="noopener noreferrer">MP v2.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.0" target="_blank" rel="noopener noreferrer">MP v2.0 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v2.9...v3.0" target="_blank" rel="noopener noreferrer">JPA 完整对比</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v1.3...v2.0" target="_blank" rel="noopener noreferrer">MP 完整对比</a>
</div>

#### 架构与模块

- **四层模块化单体架构重构**：后端拆分为 `eladmin-common`、`eladmin-system`、`eladmin-modules`（含 `eladmin-gen`、`eladmin-quartz`、`eladmin-tools`）与 `eladmin-server`（启动入口调整为 `vip.eladmin.EladminApplication`），移除独立 `eladmin-logging` 模块改为 Spring 事件驱动采集日志；统一按 `controller / service / model/{entity,query,req,resp}` 分包，并通过 `vip.eladmin.common.api.*` SPI 接口解耦跨模块依赖。
- **移除内置运维管理模块（`eladmin-maint`）**：下线远程服务器、应用部署与在线数据库脚本执行等内置运维功能（移除 `ganymed-ssh2`、`jsch` 过时 SSH 依赖及 `mnt_*` 表与菜单），同时将无业务耦合的通用 WebSocket 推送能力（`WebSocketServer`、`SocketMsg`、`MsgType`）迁入 `eladmin-common`（`vip.eladmin.common.websocket.*`）。

#### 权限与安全

- **角色编码与超管重构**：`sys_role` 新增唯一编码 `code` 与内置 `super_admin` 角色，移除 `sys_user.is_admin` 字段。后端 `@el` 新增 `hasRole`、`hasAnyRole` 和 `isSuperAdmin`，前端新增 `v-role` 指令与 `checkRole` 方法。内置超管角色的菜单权限只读，菜单写操作仅限超级管理员。 [JPA 前端权限](https://github.com/elunez/eladmin/commit/14c5e9a1) · [MP 前端权限](https://github.com/elunez/eladmin-mp/commit/7fa1da2)
- **部门数据权限与跨级编辑加固**：修复部门新增与修改的数据权限越权及跨级编辑校验（禁止将部门挂载到自身或子部门下，无权限用户禁止创建顶级部门），并补充对应权限单元测试。

#### 功能与性能优化

- **菜单与角色**：菜单管理改为全量树，支持类型筛选、一键展开或折叠和行内新增下级，并加强层级校验。角色列表返回菜单数量，编辑时按需加载详情，权限树支持父子联动和全选。
- **用户与字典**：用户列表移除密码与头像物理路径，改用批量关联查询，并修复部门子节点数为空时的异常。字典列表显示可点击的字典项数量，精简全量字典查询。调整字典项抽屉宽度，并收紧多处表单的标签宽度。 [JPA 表单布局](https://github.com/elunez/eladmin/commit/a26e6877) · [MP 表单布局](https://github.com/elunez/eladmin-mp/commit/dfe7d75)
- **部门与表单校验**：部门列表支持行内新增下级并预填上级部门。修复公共 CRUD 弹窗从编辑切换到新增时残留的异步校验。两版统一后端异常和参数校验提示为中文，JPA 同步调整代码生成模板的相关提示。
- **首页、图表与侧边栏**：新增自适应图表组件 `BaseChart` 和统一配色，重做图表库示例页与中文工作台并清理旧看板组件。调整深色侧边栏配色、选中项的圆角指示条及菜单切换动画。
- **版本与启动说明**：JPA 前端更新为 `3.0.0`，MP 前端更新为 `2.0.0`。两版同步 Swagger、启动横幅及 README 中的启动与配置路径。 [JPA 发版元数据](https://github.com/elunez/eladmin/commit/8d5466db) · [MP 发版元数据](https://github.com/elunez/eladmin-mp/commit/d9fb1fc)

<div class="cl-upgrade">
<div class="cl-upgrade-title">存量升级说明（v2.9 / v1.3 → v3.0 / v2.0）</div>

从 JPA v2.9 / MP v1.3 升级时，先备份数据库，再按顺序应用角色编码迁移和运维模块清理脚本。清理脚本会删除六张 `mnt_*` 表。按脚本注释清理相关 Redis 缓存，重启后端并重新登录。自定义模块需适配新的模块结构和包名。 [存量库增量升级](/pages/010103/#存量库增量升级)

</div>

## JPA v2.9

<div class="cl-meta">
  <span class="cl-badge is-jpa">JPA 版</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v2.9" target="_blank" rel="noopener noreferrer">GitHub 正式版与源码下载</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v2.9" target="_blank" rel="noopener noreferrer">Gitee 正式版与源码下载</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v2.8...v2.9" target="_blank" rel="noopener noreferrer">v2.8 → v2.9 完整变更</a>
</div>

#### 新增

- **用户批量导入**：支持下载 Excel 模板并批量导入用户。导入受部门数据范围和可分配角色校验约束，超级管理员与当前登录账号受到覆盖保护。 [批量导入](https://github.com/elunez/eladmin/commit/4d34932b) · [账号保护](https://github.com/elunez/eladmin/commit/9992e39e)
- **缓存监控**：从服务监控中独立出来。服务与缓存监控默认脱敏，可通过 `MONITOR_MASK_SENSITIVE` 配置。 [监控改版](https://github.com/elunez/eladmin/commit/34df457b)

#### 修改

- **角色与数据权限**：移除角色级别，改用可分配角色白名单。数据范围支持全部、本部门及子部门、本部门、自定义部门和仅本人，JPA 查询支持声明式数据权限过滤。分配角色与重置密码使用独立权限。 [角色与数据权限](https://github.com/elunez/eladmin/commit/1525714b)
- **包名与 Excel 组件**：后端 Java 基础包名和 Maven `groupId` 迁移至 `vip.eladmin`。Excel 导入导出统一使用 Apache Fesod。 [包名迁移](https://github.com/elunez/eladmin/commit/9b9b89f0) · [Excel 组件](https://github.com/elunez/eladmin/commit/4d34932b)
- **后台界面**：更新登录页和 401、404 页面，登录失败后清空并聚焦验证码。字典采用全宽列表和抽屉，支持字典项启停与标签样式。平铺分页列表和生成页面新增跨页连续序号，任务调度支持通过多选下拉框选择子任务。 [登录页](https://github.com/elunez/eladmin/commit/99167bd0) · [错误页](https://github.com/elunez/eladmin/commit/82a35d9f) · [字典管理](https://github.com/elunez/eladmin/commit/6b356008) · [跨页序号](https://github.com/elunez/eladmin/commit/1121c6e0) · [任务调度](https://github.com/elunez/eladmin/commit/9fd08597)
- **运行配置**：恢复 Redisson 独立配置，支持 Redis 单机、哨兵、集群和 TLS。调整日志、定时任务和缓存的异步执行及线程池管理。 [Redisson 配置](https://github.com/elunez/eladmin/commit/2cc1d1e9) · [异步任务](https://github.com/elunez/eladmin/commit/11e611d1)

#### 修复

- **权限与配置保护**：补齐部署连接鉴权、业务权限校验与敏感配置保护，修复支付宝配置从缓存读取时丢失私钥的问题。 [安全加固](https://github.com/elunez/eladmin/commit/96b1a692) · [支付宝配置缓存](https://github.com/elunez/eladmin/commit/98302e8a)
- **交互与稳定性**：修复面包屑首页跳转、Windows 侧边栏文字裁切，以及前后端多处资源释放和边界处理问题。 [面包屑](https://github.com/elunez/eladmin/commit/f0d14b15) · [侧边栏](https://github.com/elunez/eladmin/commit/20d38ff9) · [后端修复](https://github.com/elunez/eladmin/commit/280ba19f) · [前端修复](https://github.com/elunez/eladmin/commit/966d565b)

<div class="cl-upgrade">
<div class="cl-upgrade-title">从 v2.8 升级</div>

1. 备份数据库，按当前库结构执行 `sql/upgrade/` 下尚未应用的岗位编码、字典结构、缓存监控菜单、角色与数据权限脚本。字典脚本新增唯一索引并要求 `dict_id` 非空，执行前处理重复字典编码、同一字典下的重复值和空 `dict_id`。新安装使用 `sql/eladmin.sql`。 [增量脚本](https://github.com/elunez/eladmin/tree/v2.9/sql/upgrade)
2. 角色脚本会转换历史数据范围、移除 `sys_role.level` 并新增 `assignable_role_ids`。升级后复核业务角色的可分配角色以及分配角色、重置密码和缓存监控权限。按脚本注释清理相关 Redis 缓存，重启后端并重新登录。
3. 自定义模块需更新 Java 导入、Maven 依赖坐标，以及配置中引用旧包名的扫描路径或类名。生产环境如启用 RSA 密码加密，确认 `RSA_PRIVATE_KEY` 与前端使用的公钥配对。

</div>

## MP v1.3

<div class="cl-meta">
  <span class="cl-badge is-mp">MP 版</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v1.3" target="_blank" rel="noopener noreferrer">GitHub 正式版与源码下载</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v1.3" target="_blank" rel="noopener noreferrer">Gitee 正式版与源码下载</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v1.2...v1.3" target="_blank" rel="noopener noreferrer">v1.2 → v1.3 完整变更</a>
</div>

#### 新增

- **用户批量导入**：支持下载 Excel 模板并批量导入用户。导入受部门数据范围和可分配角色校验约束，超级管理员与当前登录账号受到覆盖保护。 [批量导入](https://github.com/elunez/eladmin-mp/commit/5cf89f5) · [账号保护](https://github.com/elunez/eladmin-mp/commit/8654735)
- **缓存监控**：从服务监控中独立出来。服务与缓存监控默认脱敏，可通过 `MONITOR_MASK_SENSITIVE` 配置。 [监控改版](https://github.com/elunez/eladmin-mp/commit/c4eb07c)

#### 修改

- **角色与数据权限**：移除角色级别，改用可分配角色白名单。数据范围支持全部、本部门及子部门、本部门、自定义部门和仅本人，MyBatis-Plus 通过拦截器应用声明式数据权限。分配角色与重置密码使用独立权限。 [角色与数据权限](https://github.com/elunez/eladmin-mp/commit/35b23cf)
- **包名与 Excel 组件**：后端 Java 基础包名和 Maven `groupId` 迁移至 `vip.eladmin`。Excel 导入导出统一使用 Apache Fesod。 [包名迁移](https://github.com/elunez/eladmin-mp/commit/afed1c6) · [Excel 组件](https://github.com/elunez/eladmin-mp/commit/5cf89f5)
- **后台界面**：更新登录页和 401、404 页面，登录失败后清空并聚焦验证码。字典采用全宽列表和抽屉，支持字典项启停与标签样式。平铺分页列表和生成页面新增跨页连续序号，任务调度支持通过多选下拉框选择子任务。 [登录页](https://github.com/elunez/eladmin-mp/commit/f9d7320) · [错误页](https://github.com/elunez/eladmin-mp/commit/95a003f) · [字典管理](https://github.com/elunez/eladmin-mp/commit/4675fb9) · [跨页序号](https://github.com/elunez/eladmin-mp/commit/b35b5b7) · [任务调度](https://github.com/elunez/eladmin-mp/commit/872fd07)
- **运行配置**：恢复 Redisson 独立配置，支持 Redis 单机、哨兵、集群和 TLS。调整日志、定时任务和缓存的异步执行及线程池管理。 [Redisson 配置](https://github.com/elunez/eladmin-mp/commit/dd5e439) · [异步任务](https://github.com/elunez/eladmin-mp/commit/9d80ccd)

#### 修复

- **权限与配置保护**：补齐部署连接鉴权、业务权限校验与敏感配置保护，修复支付宝配置从缓存读取时丢失私钥的问题。 [安全加固](https://github.com/elunez/eladmin-mp/commit/4c09a7d) · [支付宝配置缓存](https://github.com/elunez/eladmin-mp/commit/602025a)
- **交互与稳定性**：修复面包屑首页跳转、Windows 侧边栏文字裁切，以及前后端多处资源释放和边界处理问题。补齐演示定时任务的 Bean 注册。 [面包屑](https://github.com/elunez/eladmin-mp/commit/f2fceb9) · [侧边栏](https://github.com/elunez/eladmin-mp/commit/d68063a) · [后端修复](https://github.com/elunez/eladmin-mp/commit/9489b06) · [前端修复](https://github.com/elunez/eladmin-mp/commit/7f0c576) · [演示定时任务](https://github.com/elunez/eladmin-mp/commit/ec14526)

<div class="cl-upgrade">
<div class="cl-upgrade-title">从 v1.2 升级</div>

1. 备份数据库，按当前库结构执行 `sql/upgrade/` 下尚未应用的岗位编码、字典结构、缓存监控菜单、角色与数据权限脚本。字典脚本新增唯一索引并要求 `dict_id` 非空，执行前处理重复字典编码、同一字典下的重复值和空 `dict_id`。存量库如保留默认且暂停的任务告警示例，可应用演示任务 Bean 修正脚本。新安装使用 `sql/eladmin.sql`。 [增量脚本](https://github.com/elunez/eladmin-mp/tree/v1.3/sql/upgrade)
2. 角色脚本会转换历史数据范围、移除 `sys_role.level` 并新增 `assignable_role_ids`。升级后复核业务角色的可分配角色以及分配角色、重置密码和缓存监控权限。按脚本注释清理相关 Redis 缓存，重启后端并重新登录。
3. 自定义模块需更新 Java 导入、Maven 依赖坐标，以及配置中引用旧包名的扫描路径、Mapper XML 命名空间和类名。生产环境如启用 RSA 密码加密，确认 `RSA_PRIVATE_KEY` 与前端使用的公钥配对。

</div>

## JPA v2.8

<div class="cl-meta">
  <span class="cl-badge is-jpa">JPA 版</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v2.8" target="_blank" rel="noopener noreferrer">GitHub 正式版与源码下载</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v2.7...v2.8" target="_blank" rel="noopener noreferrer">v2.7 → v2.8 完整变更</a>
</div>

#### 新增

- **代码生成器**：可直接预览或下载新建数据表的前后端代码，无需先保存生成配置。支持跨页选中多张表，再一次性下载生成结果。 [Issue #856](https://github.com/elunez/eladmin/issues/856) · [免保存预览](https://github.com/elunez/eladmin/commit/2574df2d) · [批量下载](https://github.com/elunez/eladmin/commit/53621f9f)
- **文件存储**：新增 S3 兼容对象存储，提供配置、上传和文件管理，替代七牛云集成。 [存储变更](https://github.com/elunez/eladmin/commit/2af6d064)
- **定时任务**：支持 Quartz 集群部署，默认按单机模式运行。 [Quartz 集群](https://github.com/elunez/eladmin/commit/0494f6ad)
- **岗位管理**：新增岗位编码，并同步更新岗位列表、查询和数据库初始化脚本。 [岗位编码](https://github.com/elunez/eladmin/commit/94db1e5e)

#### 修改

- **项目结构与依赖**：将 Vue 前端合入 JPA 主仓库，前端要求 Node.js 22+ 和 npm 10+，后端升级至 Spring Boot 2.7.18 和 MySQL Connector/J 9.2.0。 [前端合仓](https://github.com/elunez/eladmin/commit/0d2a928c) · [Node.js 适配](https://github.com/elunez/eladmin/commit/1857cfc3) · [Spring Boot 升级](https://github.com/elunez/eladmin/commit/0edf43c7) · [MySQL 驱动升级](https://github.com/elunez/eladmin/commit/429f375f)
- **界面与交互**：更新动态主题、表单和监控列表布局，统一操作列的按钮间距与删除确认气泡，调整存储列表列宽和支付宝 APPID 配置提示。 [界面更新](https://github.com/elunez/eladmin/commit/ba356101) · [操作列与表格](https://github.com/elunez/eladmin/commit/2d16403b)
- **账户与会话**：将 JWT 与服务端在线会话绑定，生产环境需显式设置 `JWT_BASE64_SECRET`。管理员重置用户密码时，由系统生成随机密码。 [PR #920](https://github.com/elunez/eladmin/pull/920) · [密码重置](https://github.com/elunez/eladmin/commit/94ab7e87)
- **运维与调度**：细分 SQL 脚本执行权限，限制数据库运维的连接目标，Quartz 仅执行显式注册的任务。 [SQL 执行权限](https://github.com/elunez/eladmin/commit/5e7fa955) · [连接范围](https://github.com/elunez/eladmin/commit/d6cb81a5) · [任务注册](https://github.com/elunez/eladmin/commit/1f8fa6dd)

#### 修复

- **登录与导航**：修复受限角色首次登录跳转异常、菜单加载阻塞跳转，以及标签页右键菜单位置偏移。 [首次登录](https://github.com/elunez/eladmin/commit/d0cdc0e5) · [菜单加载](https://github.com/elunez/eladmin/commit/2c1793e3) · [标签页菜单](https://github.com/elunez/eladmin/commit/87ce33f3)
- **应用部署**：修复启动参数读取和回滚时的文件还原，运维接口响应移除数据库及 SSH 密码字段。 [部署启动](https://github.com/elunez/eladmin/commit/3d1e7c32) · [部署回滚](https://github.com/elunez/eladmin/commit/cb99fb9d) · [响应字段](https://github.com/elunez/eladmin/commit/cb5377c4)
- **代码生成与本地存储**：修正生成代码 ZIP 的目录结构，并限制代码生成和本地上传的输出目录。 [生成目录](https://github.com/elunez/eladmin/commit/3f10d8ee) · [上传目录](https://github.com/elunez/eladmin/commit/b189f552)
- **用户管理**：补齐编辑用户和导出数据时的权限检查。 [用户与导出权限](https://github.com/elunez/eladmin/commit/6b1950bf)

## MP v1.2

<div class="cl-meta">
  <span class="cl-badge is-mp">MP 版</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v1.2" target="_blank" rel="noopener noreferrer">GitHub 正式版与源码下载</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/48a6bbcd8fc1d1006673812a7a890ef28153cbe7...v1.2" target="_blank" rel="noopener noreferrer">v1.1 → v1.2 完整变更</a>
</div>

#### 新增

- **代码生成器**：可直接预览或下载新建数据表的前后端代码，无需先保存生成配置。支持跨页选中多张表，再一次性下载生成结果。 [上游 Issue #856](https://github.com/elunez/eladmin/issues/856) · [免保存预览](https://github.com/elunez/eladmin-mp/commit/595e90e0) · [批量下载](https://github.com/elunez/eladmin-mp/commit/a3b0eb26)
- **文件存储**：新增 S3 兼容对象存储，提供配置、上传和文件管理，替代七牛云集成。 [存储变更](https://github.com/elunez/eladmin-mp/commit/7f1c1a79)
- **定时任务与岗位管理**：支持 Quartz 集群部署，默认按单机模式运行。岗位管理新增岗位编码，并同步更新初始化 SQL。 [Quartz 集群](https://github.com/elunez/eladmin-mp/commit/df9ed692) · [岗位编码](https://github.com/elunez/eladmin-mp/commit/524a3810) · [初始化脚本](https://github.com/elunez/eladmin-mp/commit/1289978c)

#### 修改

- **界面与交互**：更新动态主题、表单和监控列表布局，统一操作列的按钮间距与删除确认气泡，调整存储列表列宽和支付宝 APPID 配置提示。 [界面更新](https://github.com/elunez/eladmin-mp/commit/4f88f85b) · [操作列与表格](https://github.com/elunez/eladmin-mp/commit/1c2d6ea)
- **运行环境与依赖**：前端要求 Node.js 22+ 和 npm 10+，后端升级至 Spring Boot 2.7.18 和 MySQL Connector/J 9.2.0。 [Node.js 适配](https://github.com/elunez/eladmin-mp/commit/a393b439) · [Spring Boot 升级](https://github.com/elunez/eladmin-mp/commit/dd5a118e) · [MySQL 驱动升级](https://github.com/elunez/eladmin-mp/commit/c0c84cea)
- **账户与会话**：加强服务端在线会话和令牌校验，生产环境需显式设置 `JWT_BASE64_SECRET`。管理员重置用户密码时，由系统生成随机密码。 [会话校验](https://github.com/elunez/eladmin-mp/commit/c1d9b0fd) · [密码重置](https://github.com/elunez/eladmin-mp/commit/2d065358)
- **运维管理**：更新应用部署、服务器和数据库管理，细分 SQL 脚本执行权限，并限制数据库运维的连接目标。 [运维管理](https://github.com/elunez/eladmin-mp/commit/80cbd417) · [SQL 执行权限](https://github.com/elunez/eladmin-mp/commit/8c65d0f6) · [连接范围](https://github.com/elunez/eladmin-mp/commit/5206c2b)

#### 修复

- **用户列表**：修复分页后倒序失效和在线用户分页不正确的问题。 [PR #40](https://github.com/elunez/eladmin-mp/pull/40) · [在线用户分页](https://github.com/elunez/eladmin-mp/commit/41ae5833)
- **登录与个人中心**：修复受限角色首次登录跳转到 404、菜单加载阻塞跳转，以及个人中心修改密码失败的问题。 [首次登录](https://github.com/elunez/eladmin-mp/commit/9e9e0365) · [菜单加载](https://github.com/elunez/eladmin-mp/commit/f53b17a1) · [修改密码](https://github.com/elunez/eladmin-mp/commit/a61a26cc)
- **应用部署**：修复启动参数读取和回滚时的文件还原，运维接口响应移除数据库及 SSH 密码字段。 [部署启动](https://github.com/elunez/eladmin-mp/commit/8dda606) · [部署回滚](https://github.com/elunez/eladmin-mp/commit/f976f93c) · [响应字段](https://github.com/elunez/eladmin-mp/commit/facb0b5)
- **代码生成器**：修复切换数据表后缓存未正确更新的问题，修正生成代码 ZIP 的目录结构并限制输出路径。 [切表缓存](https://github.com/elunez/eladmin-mp/commit/e613c83) · [生成目录](https://github.com/elunez/eladmin-mp/commit/a9a7854)

## 早期历史版本

以下较早期版本默认折叠收纳，点击对应版本条即可展开查看完整记录。

<details class="cl-legacy">
<summary class="cl-legacy-summary"><span class="cl-legacy-left"><span class="cl-badge is-jpa">JPA 版</span><span class="cl-legacy-ver">ELADMIN V2.7</span></span><span class="cl-legacy-note">前后端优化修复 · Knife4j / WangEditor 5</span></summary>
<div class="cl-legacy-body">

时隔多日，eladmin 后台管理系统终于是迎来了新的版本，本次更新主要是对前端的优化，后端的优化和修复，以及一些新功能的添加。

#### 后端变化

1. 用户登录、踢出性能优化，在线用户查询性能优化 by [#802](https://github.com/elunez/eladmin/issues/802)
2. @Query 注解新增 FIND_IN_SET 查询方式 by [aborn](https://github.com/aborn)，[#745](https://github.com/elunez/eladmin/pull/745)
3. 增加分页实体 APage，使 Swagger 可显示接口的响应示例 by [JoverZhang](https://github.com/JoverZhang)，[#800](https://github.com/elunez/eladmin/pull/800)
4. Spring Boot 启用 Gzip 内容压缩，自定义线程池优化 by [#21b30](https://github.com/elunez/eladmin/commit/21b30b1bb856f7021f280ad741ed49a5dd91ca1e)
5. 增加对文件上传的验证：过滤掉文件名中的非法字符 by [#19dea](https://github.com/elunez/eladmin/commit/19dea052371d4b3fe90650fa3f49d7bf0cff31a8)
6. 优化tomcat配置relaxedQueryChars方式 by [bearBoy80](https://github.com/bearBoy80)，[#764](https://github.com/elunez/eladmin/pull/764)
7. 优化接口数据验证异常，错误信息的处理 by [jiandan217](https://github.com/jiandan217)，[#771](https://github.com/elunez/eladmin/pull/771)
8. 优化部分badsmell:包括空指针风险以及多次使用变量的提取 by [kdjj2006](https://github.com/kdjj2006)，[#772](https://github.com/elunez/eladmin/pull/772)
9. 修改HashMap初始化容量，减少不必要的扩容，提高性能 by [kdjj2006](https://github.com/kdjj2006)，[#760](https://github.com/elunez/eladmin/pull/760)
10. 获取验证码逻辑，不涉及线程安全问题，移除加锁代码，提高效率 by [kdjj2006](https://github.com/kdjj2006)，[#755](https://github.com/elunez/eladmin/pull/755)
11. 升级spring boot版本到2.6.4、升级部分依赖包版本 by [luoqiz](https://github.com/luoqiz)，[#735](https://github.com/elunez/eladmin/pull/735)
12. 映射名称为JPA中保留字的实体字段 by [aborn](https://github.com/aborn)，[#743](https://github.com/elunez/eladmin/pull/743)
13. 枚举值调整为统一大写，枚举的find方法优化 by [YJRY](https://github.com/YJRY)，[#730](https://github.com/elunez/eladmin/pull/730)
14. 代码优化，修改Controller中方法，避免名称重复 [#c75b5](https://github.com/elunez/eladmin/commit/c75b52e15bd1f7e3c989ed79ab6520d0ecbacb8c)
15. assert 断言可能的问题, 以及 argList 调用方法优化 by [Yoimbi](https://github.com/chong-chonga)，[#705](https://github.com/elunez/eladmin/pull/705)
16. 使用 mica-ip2region 解析IP地址信息 [#7b91c](https://github.com/elunez/eladmin/commit/7b91c4405c4de9f680521d0e2db31521bddff852)
17. Menu代码优化，防止isQuery为空时自动拆箱出现NullPointerException by [yuyu1025](https://github.com/yuyu1025)，[#656](https://github.com/elunez/eladmin/pull/656)
18. 更换 UserAgent 识别库，提高识别准确性 by [tsln1998](https://github.com/tsln1998)，[#629](https://github.com/elunez/eladmin/issues/629)
19. 升级依赖包，更换 swagger-ui 为 knife4j by luoqiangzheng，[#837f2](https://github.com/elunez/eladmin/commit/837f23080b0cb1d2f055229e040b355fab53e3e5)

#### 后端修复

1. 修复关联查询出现重复的Join的问题 [#655](https://github.com/elunez/eladmin/issues/655)
2. 修复用户存在多角色时部门数据权限Bug fix [#801](https://github.com/elunez/eladmin/issues/801)
3. 修复修改部门会影响数据权限的Bug by [xiaoyonghaoe](https://github.com/xiaoyonghaoe)，[#751](https://github.com/elunez/eladmin/pull/751)、[#635](https://github.com/elunez/eladmin/issues/635)
4. 解决生成前端代码字典数据重复Bug by [goldenzjy](https://github.com/goldenzjy)，[#7cef6](https://github.com/elunez/eladmin/commit/7cef6f8bf289f89e4e9dd2e52046085266c05727)
5. 修复定时任务管理存在SQL注入漏洞问题 [#2dc52](https://github.com/elunez/eladmin/commit/2dc528a103a1601511579e3b1b756a7aaa29665b)
6. 修复用户个人中心的用户日志查询问题 [#0e7c4](https://github.com/elunez/eladmin/commit/0e7c4fcbff403829e22a4b7e52f41bdb4ddbf207)
7. 修复手动清除子任务id后导致运行定时任务报错 by [Emil-Zhang](https://github.com/Emil-Zhang)，[#671](https://github.com/elunez/eladmin/pull/671)
8. 修复代码生成页面分页功能BUG [#3a10c](https://github.com/elunez/eladmin/commit/3a10c1166280c5e733318735c28916d6ba2a9d1c)
9. 修复代码生成，去掉前缀后，出现的变量名规范问题 by [hiddenlong](https://github.com/hiddenlong)，[#649](https://github.com/elunez/eladmin/issues/649)
10. 修复部分功能出现Found shared references to a collection的问题 [#612](https://github.com/elunez/eladmin/issues/612)
11. 修复任务调度子任务从有值修改到无值，出现子任务时""转long类型出错问题 [#620](https://github.com/elunez/eladmin/issues/620)
12. 修复部门递归问题 [#643](https://github.com/elunez/eladmin/issues/643)
13. 修复 JNA Apple M1不可用的问题，更新 JNA 版本，适配 Apple M1 芯片 [#631](https://github.com/elunez/eladmin/pull/631)

#### 前端变化

1. 升级wangeditor 版本到 5，支持v-model 绑定 by [rikugun](https://github.com/rikugun)，[#127](https://github.com/elunez/eladmin-web/pull/127)
2. 修改swagger访问地址，knife4j swagger访问地址纠正为 `/doc.html` by [2hxst](https://github.com/2hxst)，[#122](https://github.com/elunez/eladmin-web/pull/122)
3. 全局添加回到顶部功能 [#98a80](https://github.com/elunez/eladmin-web/commit/98a8001a245a780b5802f22c727e165d51a94c23)
4. 编辑前将字典明细临时清空，避免日志入库数据过长 [#612](https://github.com/elunez/eladmin/issues/612)
5. 修改角色时将角色的菜单临时清空，避免日志入库数据过长 [#609](https://github.com/elunez/eladmin/issues/609)

#### 前端修复

1. 修复运维管理服务器查询参数错误的问题 [#63007](https://github.com/elunez/eladmin-web/commit/63007a02147970ed04a4c15b58f91d30efa311b6)
2. 修复树形表格取消父级选择时，删除按钮还能删除子节点问题 by [Mr9eng](https://github.com/Mr9eng)，[#110](https://github.com/elunez/eladmin-web/pull/110)
3. 修复角色自定义数据范围，部门分配越级问题 [#625](https://github.com/elunez/eladmin/issues/625)
4. 修复日期控件点击往前一天后出现往前两天的问题 [#836b6](https://github.com/elunez/eladmin-web/commit/836b65dd6accbbbfd302d7f08a3f5047138070da)
5. 修复手机号码匹配，运营商新增号段如166、191 等开头号码无法通过验证问题 by [iyuangang](https://github.com/iyuangang)，[#112](https://github.com/elunez/eladmin-web/pull/112)
6. 修复 menu.js 可能出现非数组直接上传的Bug by [yuyu1025](https://github.com/yuyu1025)，[#111](https://github.com/elunez/eladmin-web/pull/111)

</div>
</details>

<details class="cl-legacy">
<summary class="cl-legacy-summary"><span class="cl-legacy-left"><span class="cl-badge is-mp">MP 版</span><span class="cl-legacy-ver">ELADMIN-MP V1.1</span></span><span class="cl-legacy-note">优化修复 · 新增重置密码与 Hutool UA</span></summary>
<div class="cl-legacy-body">

本次更新以优化修复为主，具体更新内容如下：

#### 功能变化

1. 移除 yauaa 获取UA信息，采用hutoolUA工具类-UserAgentUtil 获取浏览器信息 [#5](https://github.com/elunez/eladmin-mp/issues/5)
2. 用户管理界面，新增重置用户密码功能，重置后默认密码为：123456
3. 代码优化，避免【菜单、部门】移动节点时出现PID数据环形问题 [#803](https://github.com/elunez/eladmin/issues/803)
4. common 模块中的 SwaggerConfig 的配置优化 [#12](https://github.com/elunez/eladmin-mp/issues/12)

#### Bug修复

1. 修复七牛配置保存主键冲突问题 [#7bd3d](https://github.com/elunez/eladmin-mp/commit/7bd3d774b5ea86f1d33462f7efb17808b5fe6dbb)
2. 修复编辑字典详情编辑报错问题 [#9437a](https://github.com/elunez/eladmin-mp/commit/9437a9e18622d81a9efd39b4ab45c40d44622c84)
3. 修复角色管理清空所有菜单保存报错问题 [#13](https://github.com/elunez/eladmin-mp/issues/13)
4. 修复系统日志导出报错问题 [#8](https://github.com/elunez/eladmin-mp/issues/8)
5. 修复 mixins/crud.js 的分页问题 [#9](https://github.com/elunez/eladmin-mp/issues/9)

</div>
</details>

<details class="cl-legacy">
<summary class="cl-legacy-summary"><span class="cl-legacy-left"><span class="cl-badge is-mp">MP 版</span><span class="cl-legacy-ver">ELADMIN-MP V1.0</span></span><span class="cl-legacy-note">首个 MyBatis-Plus 正式版本</span></summary>
<div class="cl-legacy-body">

eladmin 后台管理系统终于迎来了第一个 mybatis-plus 版本，本次同步 eladmin v2.7 版本内容，更换 ORM 框架为 mybatis-plus，同时修复了一些 bug，具体内容如下：

#### 后端变化

1. 完全移除JPA，移除Mapstruct，代码优化
2. 支持Mybatis代码生成，项目结构不变，数据库结构不变
3. 用户登录、踢出性能优化，在线用户查询性能优化 by [#802](https://github.com/elunez/eladmin/issues/802)
4. 增加分页实体 APage，使 Swagger 可显示接口的响应示例 by [JoverZhang](https://github.com/JoverZhang)，[#800](https://github.com/elunez/eladmin/pull/800)
5. Spring Boot 启用 Gzip 内容压缩，自定义线程池优化 by [#21b30](https://github.com/elunez/eladmin/commit/21b30b1bb856f7021f280ad741ed49a5dd91ca1e)
6. 增加对文件上传的验证：过滤掉文件名中的非法字符 by [#19dea](https://github.com/elunez/eladmin/commit/19dea052371d4b3fe90650fa3f49d7bf0cff31a8)
7. 优化tomcat配置relaxedQueryChars方式 by [bearBoy80](https://github.com/bearBoy80)，[#764](https://github.com/elunez/eladmin/pull/764)
8. 优化接口数据验证异常，错误信息的处理 by [jiandan217](https://github.com/jiandan217)，[#771](https://github.com/elunez/eladmin/pull/771)
9. 优化部分badsmell:包括空指针风险以及多次使用变量的提取 by [kdjj2006](https://github.com/kdjj2006)，[#772](https://github.com/elunez/eladmin/pull/772)
10. 修改HashMap初始化容量，减少不必要的扩容，提高性能 by [kdjj2006](https://github.com/kdjj2006)，[#760](https://github.com/elunez/eladmin/pull/760)
11. 获取验证码逻辑，不涉及线程安全问题，移除加锁代码，提高效率 by [kdjj2006](https://github.com/kdjj2006)，[#755](https://github.com/elunez/eladmin/pull/755)
12. 升级spring boot版本到2.6.4、升级部分依赖包版本 by [luoqiz](https://github.com/luoqiz)，[#735](https://github.com/elunez/eladmin/pull/735)
13. 映射名称为JPA中保留字的实体字段 by [aborn](https://github.com/aborn)，[#743](https://github.com/elunez/eladmin/pull/743)
14. 枚举值调整为统一大写，枚举的find方法优化 by [YJRY](https://github.com/YJRY)，[#730](https://github.com/elunez/eladmin/pull/730)
15. 代码优化，修改Controller中方法，避免名称重复 [#c75b5](https://github.com/elunez/eladmin/commit/c75b52e15bd1f7e3c989ed79ab6520d0ecbacb8c)
16. assert 断言可能的问题, 以及 argList 调用方法优化 by [Yoimbi](https://github.com/chong-chonga)，[#705](https://github.com/elunez/eladmin/pull/705)
17. 使用 mica-ip2region 解析IP地址信息 [#7b91c](https://github.com/elunez/eladmin/commit/7b91c4405c4de9f680521d0e2db31521bddff852)
18. Menu代码优化，防止isQuery为空时自动拆箱出现NullPointerException by [yuyu1025](https://github.com/yuyu1025)，[#656](https://github.com/elunez/eladmin/pull/656)
19. 更换 UserAgent 识别库，提高识别准确性 by [tsln1998](https://github.com/tsln1998)，[#629](https://github.com/elunez/eladmin/issues/629)
20. 升级依赖包，更换 swagger-ui 为 knife4j by luoqiangzheng，[#837f2](https://github.com/elunez/eladmin/commit/837f23080b0cb1d2f055229e040b355fab53e3e5)

#### 后端修复

1. 修复关联查询出现重复的Join的问题 [#655](https://github.com/elunez/eladmin/issues/655)
2. 修复用户存在多角色时部门数据权限Bug fix [#801](https://github.com/elunez/eladmin/issues/801)
3. 修复修改部门会影响数据权限的Bug by [xiaoyonghaoe](https://github.com/xiaoyonghaoe)，[#751](https://github.com/elunez/eladmin/pull/751)、[#635](https://github.com/elunez/eladmin/issues/635)
4. 解决生成前端代码字典数据重复Bug by [goldenzjy](https://github.com/goldenzjy)，[#7cef6](https://github.com/elunez/eladmin/commit/7cef6f8bf289f89e4e9dd2e52046085266c05727)
5. 修复定时任务管理存在SQL注入漏洞问题 [#2dc52](https://github.com/elunez/eladmin/commit/2dc528a103a1601511579e3b1b756a7aaa29665b)
6. 修复用户个人中心的用户日志查询问题 [#0e7c4](https://github.com/elunez/eladmin/commit/0e7c4fcbff403829e22a4b7e52f41bdb4ddbf207)
7. 修复手动清除子任务id后导致运行定时任务报错 by [Emil-Zhang](https://github.com/Emil-Zhang)，[#671](https://github.com/elunez/eladmin/pull/671)
8. 修复代码生成页面分页功能BUG [#3a10c](https://github.com/elunez/eladmin/commit/3a10c1166280c5e733318735c28916d6ba2a9d1c)
9. 修复代码生成，去掉前缀后，出现的变量名规范问题 by [hiddenlong](https://github.com/hiddenlong)，[#649](https://github.com/elunez/eladmin/issues/649)
10. 修复部分功能出现Found shared references to a collection的问题 [#612](https://github.com/elunez/eladmin/issues/612)
11. 修复任务调度子任务从有值修改到无值，出现子任务时""转long类型出错问题 [#620](https://github.com/elunez/eladmin/issues/620)
12. 修复部门递归问题 [#643](https://github.com/elunez/eladmin/issues/643)
13. 修复 JNA Apple M1不可用的问题，更新 JNA 版本，适配 Apple M1 芯片 [#631](https://github.com/elunez/eladmin/pull/631)

#### 前端变化

1. 升级wangeditor 版本到 5，支持v-model 绑定 by [rikugun](https://github.com/rikugun)，[#127](https://github.com/elunez/eladmin-web/pull/127)
2. 修改swagger访问地址，knife4j swagger访问地址纠正为 `/doc.html` by [2hxst](https://github.com/2hxst)，[#122](https://github.com/elunez/eladmin-web/pull/122)
3. 全局添加回到顶部功能 [#98a80](https://github.com/elunez/eladmin-web/commit/98a8001a245a780b5802f22c727e165d51a94c23)
4. 编辑前将字典明细临时清空，避免日志入库数据过长 [#612](https://github.com/elunez/eladmin/issues/612)
5. 修改角色时将角色的菜单临时清空，避免日志入库数据过长 [#609](https://github.com/elunez/eladmin/issues/609)

#### 前端修复

1. 修复运维管理服务器查询参数错误的问题 [#63007](https://github.com/elunez/eladmin-web/commit/63007a02147970ed04a4c15b58f91d30efa311b6)
2. 修复树形表格取消父级选择时，删除按钮还能删除子节点问题 by [Mr9eng](https://github.com/Mr9eng)，[#110](https://github.com/elunez/eladmin-web/pull/110)
3. 修复角色自定义数据范围，部门分配越级问题 [#625](https://github.com/elunez/eladmin/issues/625)
4. 修复日期控件点击往前一天后出现往前两天的问题 [#836b6](https://github.com/elunez/eladmin-web/commit/836b65dd6accbbbfd302d7f08a3f5047138070da)
5. 修复手机号码匹配，运营商新增号段如166、191 等开头号码无法通过验证问题 by [iyuangang](https://github.com/iyuangang)，[#112](https://github.com/elunez/eladmin-web/pull/112)
6. 修复 menu.js 可能出现非数组直接上传的Bug by [yuyu1025](https://github.com/yuyu1025)，[#111](https://github.com/elunez/eladmin-web/pull/111)

</div>
</details>
