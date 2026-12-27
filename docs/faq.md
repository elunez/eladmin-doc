---
title: 常见问题
outline: [2, 3]
pageClass: faq-page
prev: false
next: false
---

# 常见问题

<p class="faq-hero-desc">按使用阶段整理的 ELADMIN 高频排查指南，可从左侧分类快速跳转，或使用 <code>Ctrl / ⌘ + F</code> 直接搜索报错关键词。</p>

## 环境与启动

### Node.js 版本与前端 npm install 问题

- **当前版本（Vue 3 + Vite 版）**：前端要求 **Node.js 20+（推荐 22 LTS）与 npm 10+**，原生兼容高版本 Node，无需设置 `--openssl-legacy-provider`。
- **安装依赖失败**：先用 `node -v` / `npm -v` 核对版本，再切换国内镜像源重试：
  ```bash
  npm config set registry https://registry.npmmirror.com/
  ```
- **历史旧版本（JPA `< v2.8` / MP `< v1.2`）**：旧版前端依赖较低版本的 Node（12.x–16.x），若在高版本 Node 下启动报错，可通过 `nvm` 切换版本或在启动命令前加上 `NODE_OPTIONS=--openssl-legacy-provider`。

### 启动报 Mapper 找不到（JPA 版）

<div class="faq-tags"><span class="faq-tag is-info">JPA 专属</span></div>

JPA 版本使用了 `MapStruct`，首次导入项目时可能还未生成实现类，启动时会报如下错误：

```text
Description:

Field userMapper in vip.eladmin.system.service.impl.UserServiceImpl required a bean of type 'vip.eladmin.system.convert.UserMapper' that could not be found.
```

在 `eladmin/` 目录执行 `mvn compile` 生成 MapStruct 实现类，或在 IDE 中开启 Annotation Processing 即可。生成后的实现类位于各自模块的生成目录下（以 `eladmin-system` 为例，扩展模块如 `eladmin-tools` 位于各自模块的 `target/generated-sources/annotations/vip/eladmin/<模块>/convert/`；JPA v2.9 及之前版本位于 `eladmin-system/target/generated-sources/annotations/vip/eladmin/modules/<模块>/service/mapstruct/`）：

```text
eladmin-system/target/generated-sources/annotations/vip/eladmin/system/convert/
├── DeptMapperImpl.java
├── DictMapperImpl.java
├── RoleMapperImpl.java
└── UserMapperImpl.java
```

### 修改包名后出现登录失败或反序列化异常

修改项目基础包名（不再以 `vip.eladmin.` 开头）后，需要在 `eladmin-common` 模块的 `vip.eladmin.common.config.RedisConfiguration` 中同步更新 Jackson 3 多态反序列化白名单（`createJsonRedisSerializer()` 里的 `BasicPolymorphicTypeValidator`，追加 `.allowIfBaseType("你的包名.")` 与 `.allowIfSubType("你的包名.")`），并清理 Redis 中旧包名写入的缓存数据。

::: details JDK 8（jdk8-vue3）写法
在 `vip.eladmin.common.config.RedisConfiguration` 中更新 Fastjson2 反序列化白名单 `WHITELIST_STR`，加入新包名前缀后清理旧缓存即可。
:::

### 新建模块后访问接口 404

请先检查新模块的包名是否在 `vip.eladmin` 下。如果使用了自定义包名，需要在 `eladmin-server` 模块的 `EladminApplication` 启动类中显式补充扫描路径（JPA v2.9 / MP v1.3 及之前版本为 `eladmin-system` 模块的 `AppRun`）：

```java
// JPA 版：将 com.xxxxxxx 替换为你的自定义包名
@ComponentScan(basePackages = {"vip.eladmin", "com.xxxxxxx"})
@EnableJpaRepositories({"vip.eladmin.**.repository", "com.xxxxxxx.**.repository"})
@EntityScan({"vip.eladmin.*", "com.xxxxxxx.*"})

// MyBatis-Plus 版：补充 @ComponentScan 和 @MapperScan
@ComponentScan(basePackages = {"vip.eladmin", "com.xxxxxxx"})
@MapperScan({"vip.eladmin.**.mapper", "com.xxxxxxx.**.mapper"})
```

## 权限与登录

### 角色已分配菜单，但打开页面提示「当前账号无权访问此页面」

<div class="faq-tags"><span class="faq-tag is-warn">高频排查</span></div>

给普通角色分配菜单后能够看到左侧菜单，但打开页面后跳转到 `/401`（提示「当前账号无权访问此页面」），通常是某条接口返回了 `403 Forbidden`，按以下四步排查：

1. **核对菜单权限标识**：确认「菜单管理」中该菜单（以及对应按钮）已配置与后端控制器 `@PreAuthorize("@el.check('...')")` 一致的权限标识（例如代码生成 `generator:manage`、邮件工具 `email:manage`、支付宝工具 `alipay:manage`），不能留空。
2. **排查是否使用了空参 `@el.check()`**：空参 `@PreAuthorize("@el.check()")` 在新版权限体系中**仅放行内置超级管理员（`super_admin`）**，即使为普通角色勾选了菜单也会固定返回 403；自定义页面或接口需显式传入权限标识。
3. **执行增量脚本并重启新版后端**：若为存量库升级（尤其是操作日志、异常日志、在线用户、代码生成、邮件工具、支付宝工具等页面），先执行 `sql/upgrade/20261211_补齐日志监控与工具菜单权限标识.sql` 补全菜单权限标识与按钮节点，并确认已重启新版后端。
4. **清理 Redis 权限与登录缓存**：仅退出重登或仅重启后端都不会自动淘汰已写入的 Redis 缓存。权限变更后可清理登录缓存（JPA `user-login-cache:*`、MP `user_login_cache:*`）以及 `role::auth:*`、`menu::user:*` 后重新登录；也可以用超级管理员进入「系统管理 → 角色管理」，对目标角色点一次「编辑 → 确认」，系统会自动刷新受影响用户的权限与登录缓存。

### 新增部门后数据不显示

请检查当前登录用户所属角色的**数据范围**配置（详见 [数据权限](/pages/010207/)）：

- 如果角色配置的是 `CUSTOM`（自定义部门），系统**只对明确勾选的部门生效**，新增下级部门后需要回到角色编辑弹窗中勾选新部门。
- 如果希望自动涵盖本部门及后续新增的所有子部门，请将数据范围设置为 `DEPT_AND_CHILD`（本部门及以下）或 `ALL`（全部）。

### 退出登录后换账号登录 404

<div class="faq-tags"><span class="faq-tag is-muted">历史版本</span></div>

若使用旧版本（JPA `< v2.8` / MP `< v1.2`），账号 A 退出登录后切换到没有 A 退出前页面权限的账号 B 时，可能会因登录重定向到原地址而跳到 404。JPA `v2.8` 和 MP `v1.2` 已修复受限角色首次登录跳转异常，升级至最新版本即可。

### 如何放行部分接口

请参考 [权限控制 → 接口放行](/pages/010202/#接口放行)，推荐使用 `@AnonymousAccess` 或 `@AnonymousGetMapping` 等快捷注解。

### 如何获取当前登录用户

使用工具类 `vip.eladmin.common.utils.SecurityUtils` 即可获取当前登录用户对象、用户 ID、用户名及数据权限等信息。

### 第三方系统（微信小程序）获取 Token 的方式

当前版本（JPA `v2.8+` / MP `v1.2+`）将 JWT 与服务端在线会话绑定，签发 Token 时需传入 `JwtUserDto` 并写入在线会话（参考 `AuthController.login`）：

```java
JwtUserDto jwtUser = userDetailsService.loadUserByUsername(username);
Authentication authentication = new UsernamePasswordAuthenticationToken(jwtUser, null, jwtUser.getAuthorities());
SecurityContextHolder.getContext().setAuthentication(authentication);
String token = tokenProvider.createToken(jwtUser);
// 必须保存在线会话，否则后续携带该 Token 请求会被视为未登录
onlineUserService.save(jwtUser, token, request);
```

历史讨论参考：[Issue #585](https://github.com/elunez/eladmin/issues/585)

## 开发与接口

### 新增字段后列表接口未返回

新增实体字段后如果出现「数据库中有数据，但列表接口未返回」的情况，常见原因有三点：

1. 接口返回使用了 `DTO`，但对应的 `DTO` 类中尚未添加该字段。
2. `DTO` 已添加字段，但 JPA 版的 `MapStruct` 实现类尚未重新编译生成。
3. 查询结果命中了旧的 Redis 缓存。

排查顺序：先执行 `mvn compile` 更新 MapStruct 实现类（JPA 版），再清理对应的 Redis 缓存即可。

### Swagger 接口文档打开 404

1. 项目集成了 Knife4j，默认文档路径为 `/doc.html`（前端 `src/store/modules/api.js` 中 `swaggerApi: baseUrl + '/doc.html'`）。
2. 生产环境配置文件 `application-prod.yml` 默认关闭了文档（`swagger.enabled: false`），如需在生产环境启用请将其改为 `true` 并重启服务。

### 项目如何使用 MyBatis-Plus

已提供独立的 MyBatis-Plus 版本，详见 [项目源码](/pages/010101/#项目源码)。JPA 与 MyBatis 也可以在同一项目中共存，按需引入即可。

## 升级与部署

### 升级 v3.0 / v2.0 后登录后权限异常或按钮不显示

<div class="faq-tags"><span class="faq-tag is-warn">v3.0 / v2.0 升级</span></div>

若从 JPA ≤ v2.9 或 MP ≤ v1.3 升级至 JPA v3.0 / MP v2.0 后出现超级管理员无法访问菜单、角色或按钮，请按以下三步排查：

1. **核对增量 SQL**：确认已执行 `sql/upgrade/20261208_角色新增编码并移除用户超管字段.sql`，将原超管账号迁移绑定至 `code = 'super_admin'` 的角色（不能仅删除 `is_admin` 字段而不绑定角色）。
2. **清理 Redis 旧缓存并重新登录**：旧版登录缓存（JPA `user-login-cache:*`、MP `user_login_cache:*`）以及 `role::*`、`menu::*`、`user::*` 数据与新版权限结构不一致，执行完升级脚本后务必清理相关 Redis 缓存，重启后端并退出重新登录。
3. **前后端版本同步**：确认 `eladmin-web` 已同步更新至对应 `v3.0` / `v2.0` 及以上版本（Vue 3 版由 `useUserStore()` 的 `permissions` 与 `roles` 共同控制权限与角色鉴权），避免新后端配旧前端。

### 为什么 v3.0 / v2.0 移除了「运维管理」模块？

<div class="faq-tags"><span class="faq-tag is-warn">v3.0 / v2.0 变更</span></div>

从 JPA `v3.0` / MP `v2.0` 起，系统移除了内置的「运维管理（`eladmin-maint`）」模块（含远程服务器、应用部署、部署备份与在线数据库脚本执行），主要出于以下考量：

1. **安全风险与依赖老化**：将 SSH 远程命令执行和任意数据库脚本执行直接暴露在业务后台接口中安全攻击面过大，且底层 `ganymed-ssh2`、`jsch` 依赖早已停止维护，难以适配现代 OpenSSH 服务端；生产部署与数据库维护更推荐使用 Docker、1Panel / 宝塔、GitHub Actions / Jenkins、DBeaver / Navicat 等专业工具。
2. **通用 WebSocket 能力已保留**：原运维模块中无业务耦合的实时推送端点已迁至 `eladmin-common`（`vip.eladmin.common.websocket.WebSocketServer`），详见 [接口文档与推送](/pages/010217/)。
3. **老版本参考与存量升级**：仍在使用旧版运维功能的用户可参考对应历史版本源码与说明（[JPA v2.9](https://github.com/elunez/eladmin/tree/v2.9) / [MP v1.3](https://github.com/elunez/eladmin-mp/tree/v1.3)）；从旧版本升级至 v3.0 / v2.0 时，如需保留历史运维配置请先备份 `mnt_*` 6 张表，再执行 `sql/upgrade/20261210_移除运维管理菜单与数据表.sql` 清理失效菜单与数据表。

### 部署到线上，首次打开页面缓慢

服务器带宽较小时，前端打包后的 JS/CSS 体积会拖慢首屏加载，建议在 Nginx 中开启 Gzip 压缩（通常可减少 60%–75% 的传输体积）：

```nginx
http {
    gzip on;
    gzip_min_length 1k;
    gzip_comp_level 5;
    gzip_vary on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
}
```

修改后执行 `nginx -t && nginx -s reload` 生效。

### 如何使用 HTTPS 部署

在 Nginx 反向代理中为 `443` 端口挂载 SSL 证书，并将 `80` 端口统一重定向至 HTTPS（代理后端接口时建议透传 `X-Forwarded-Proto`）：

```nginx
server {
    listen 80;
    server_name example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name example.com;

    ssl_certificate     /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    location / {
        root /var/www/eladmin-web/dist;
        try_files $uri $uri/ /index.html;
    }

    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 问题反馈

<div class="faq-feedback">
  <div class="faq-feedback-title">没有找到你的问题？</div>
  <p class="faq-feedback-desc">欢迎在对应版本的 GitHub 仓库提交 Issue（附上复现步骤与关键日志），也可以加入 QQ 交流群 <code>891137268</code>、<code>947578238</code>、<code>659622532</code> 一起排查。</p>
  <div class="faq-feedback-actions">
    <a class="faq-feedback-btn" href="https://github.com/elunez/eladmin/issues" target="_blank" rel="noopener noreferrer">提交 JPA 版 Issue →</a>
    <a class="faq-feedback-btn" href="https://github.com/elunez/eladmin-mp/issues" target="_blank" rel="noopener noreferrer">提交 MP 版 Issue →</a>
  </div>
</div>
