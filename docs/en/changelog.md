---
title: Changelog
outline: false
pageClass: changelog-page
prev: false
next: false
---

# Changelog

## JPA v4.0.0 / MP v3.0.0 (JDK 17+)

<div class="cl-meta">
  <span class="cl-badge is-latest">Latest</span>
  <span class="cl-badge is-sync">JDK 17+ / Vue 3</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v4.0.0" target="_blank" rel="noopener noreferrer">JPA v4.0.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v4.0.0" target="_blank" rel="noopener noreferrer">JPA v4.0.0 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v3.0.0" target="_blank" rel="noopener noreferrer">MP v3.0.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v3.0.0" target="_blank" rel="noopener noreferrer">MP v3.0.0 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.2.2...v4.0.0" target="_blank" rel="noopener noreferrer">JPA Full Diff</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.2.2...v3.0.0" target="_blank" rel="noopener noreferrer">MP Full Diff</a>
</div>

- The backend now requires JDK 17+ and uses Spring Boot 4.1.4, Jakarta, Jackson 3 and OpenAPI 3. The frontend stays on Vue 3.
- MP uses MyBatis-Plus 3.5.19. JPA defaults to MySQL 8.0+ and supports MariaDB 10.6+ with an explicit dialect.
- Menu links now use `iFrame` consistently. Session keys no longer include `v2:`. Users must sign in again.
- No additional SQL is needed from JPA v3.2.2 or MP v2.2.2. [Review the Redis and database settings](/en/pages/010103/) before upgrading.

## JPA v3.2.2 / MP v2.2.2 (JDK 8)

<div class="cl-meta">
  <span class="cl-badge is-sync">JDK 8 / Vue 3</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.2.2" target="_blank" rel="noopener noreferrer">JPA v3.2.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.2.2" target="_blank" rel="noopener noreferrer">JPA v3.2.2 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.2.2" target="_blank" rel="noopener noreferrer">MP v2.2.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.2" target="_blank" rel="noopener noreferrer">MP v2.2.2 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.2.1...v3.2.2" target="_blank" rel="noopener noreferrer">JPA Full Diff</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.2.1...v2.2.2" target="_blank" rel="noopener noreferrer">MP Full Diff</a>
</div>

- Login, caching and account locking now use consistent username matching. Concurrent password changes invalidate stale login data and sessions.
- After switching accounts, users return to the dashboard if they cannot open the previous page. Authorized redirects preserve query parameters and fragments.
- Fixed permission checks on confirmation popovers, textarea row types, upload alignment and delete URLs for dictionaries and local files.
- Upgrading from JPA v3.2.1 or MP v2.2.1 requires no additional SQL. Update the backend and rebuild the web client.

## JPA v3.2.1 / MP v2.2.1 / App v1.0.0

<div class="cl-meta">
  <span class="cl-badge is-sync">Synced</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.2.1" target="_blank" rel="noopener noreferrer">JPA v3.2.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.2.1" target="_blank" rel="noopener noreferrer">JPA v3.2.1 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1" target="_blank" rel="noopener noreferrer">MP v2.2.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.1" target="_blank" rel="noopener noreferrer">MP v2.2.1 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-app/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">App v1.0.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">App v1.0.0 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.2...v3.2.1" target="_blank" rel="noopener noreferrer">JPA Full Diff</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.2...v2.2.1" target="_blank" rel="noopener noreferrer">MP Full Diff</a>
</div>

#### Mobile Console First Release

- **Official cross-platform mobile console `eladmin-app v1.0.0`**: Built with **uni-app (Vue 3 + TypeScript + Vite + Pinia)** targeting **H5, iOS & Android App, and WeChat Mini Program** from one codebase, covering dynamic RBAC login, workbench & pinned apps, ops monitoring (server/Redis/sessions/logs/jobs), user management, WebSocket inbox & notices, and light/dark profile center. Connects to `eladmin-mp` (1-based) by default and switches to `eladmin-jpa` (0-based) via `VITE_APP_BACKEND_MODE=jpa`, with Sass deprecation warnings cleaned up and bilingual docs/screenshots included. [Mobile Docs](/en/pages/050101/) · [Mobile Demo](https://eladmin.vip/app-demo) · [Init](https://github.com/elunez/eladmin-app/commit/97a7d64) · [Sass cleanup](https://github.com/elunez/eladmin-app/commit/f00f4b3)

#### Security & Fixes

- **Login captcha, IP rate limiting & username enumeration protection**: Upgraded default captcha to 4-letter `spec` (hardened arithmetic fallback to two-digit ops with `SecureRandom`), added per-IP captcha and login-failure rate limits (`login.rate-limit.*`), isolated login lockouts by source IP, and unified error messages to prevent username enumeration, accompanied by `sql/upgrade/20261219_升级登录验证码默认类型.sql`. [JPA Security](https://github.com/elunez/eladmin/commit/62e43219) · [JPA Letters](https://github.com/elunez/eladmin/commit/647c2fc3) · [MP Security](https://github.com/elunez/eladmin-mp/commit/b652019) · [MP Letters](https://github.com/elunez/eladmin-mp/commit/1e87926)
- **Backend utility edge-case fixes**: Fixed integer overflow and out-of-bounds slicing in `PageUtil` in-memory pagination, and added IPv6 loopback (`::1` / `0:0:0:0:0:0:0:1`) and null-safe handling in `StringUtils.getIp` with unit tests. [JPA PageUtil](https://github.com/elunez/eladmin/commit/60665a24) · [MP PageUtil](https://github.com/elunez/eladmin-mp/commit/2af83c5) · [IPv6 Loopback](https://github.com/elunez/eladmin-mp/commit/4de199a)

#### UX & Documentation

- **Three-tier UI density & navbar controls**: Refactored compact / default / comfortable density themes with standard size enabled by default; fixed size-selector dropdown dead zone and refined navbar interaction and labels. [UI Density](https://github.com/elunez/eladmin-mp/commit/775701e) · [Dropdown Fix](https://github.com/elunez/eladmin-mp/commit/8230360)
- **Sticky horizontal table scrollbar & column widths**: Added sticky bottom horizontal scrollbars for wide tables and tuned column widths on Role and Login Log views. [Sticky Scrollbar](https://github.com/elunez/eladmin-mp/commit/1b648a3) · [Login Log Widths](https://github.com/elunez/eladmin-mp/commit/5dc461f)
- **Bilingual READMEs & release metadata**: Added root/backend/frontend English READMEs and language switchers (including JPA PR #952), added mobile repo/demo links, and bumped release metadata to JPA `3.2.1` and MP `2.2.1`. [JPA Docs](https://github.com/elunez/eladmin/commit/37d4382f) · [MP Docs](https://github.com/elunez/eladmin-mp/commit/1bf00b9) · [JPA Metadata](https://github.com/elunez/eladmin/commit/3930839e) · [MP Metadata](https://github.com/elunez/eladmin-mp/commit/a18a9e2)

<div class="cl-upgrade">
<div class="cl-upgrade-title">Upgrade Notes (v3.2 / v2.2 → v3.2.1 / v2.2.1)</div>

Run `sql/upgrade/20261219_升级登录验证码默认类型.sql` and clear Redis `config::*` caches. If running behind Nginx or another reverse proxy, verify trusted source-IP forwarding and edge header sanitization before restarting the backend and rebuilding `eladmin-web` (no new frontend dependencies). From earlier versions, apply prior incremental scripts in order first. [Incremental upgrades](/en/pages/010103/#incremental-upgrades) · [Login Security & Lockout](/en/pages/010216/)

</div>

## JPA v3.2 / MP v2.2

<div class="cl-meta">
  <span class="cl-badge is-sync">Synced</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.2" target="_blank" rel="noopener noreferrer">JPA v3.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.2" target="_blank" rel="noopener noreferrer">JPA v3.2 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.2" target="_blank" rel="noopener noreferrer">MP v2.2 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2" target="_blank" rel="noopener noreferrer">MP v2.2 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.1...v3.2" target="_blank" rel="noopener noreferrer">JPA Full Diff</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.1...v2.2" target="_blank" rel="noopener noreferrer">MP Full Diff</a>
</div>

#### Architecture Upgrade

- **Frontend migrated to Vue 3**: Upgraded to **Vue 3.5 + Element Plus 2.9 + Pinia 3 + Vue Router 4.5 + Vite 6** (plain JavaScript), preserving and refactoring shared CRUD components, permission/role directives, business pages, and `eladmin-gen` frontend templates. Legacy **JDK 8 + Vue 2** code is frozen on the `jdk8-vue2` branch (essential security fixes only). [JPA](https://github.com/elunez/eladmin/commit/5fba33c1) · [MP](https://github.com/elunez/eladmin-mp/commit/6c4fef5) · [Branch](https://github.com/elunez/eladmin-mp/commit/6732887)
- **Vite bundle optimization & virtual SVG module**: Improved chunk splitting, merged fragmented async CSS, and switched SVG icons to an on-demand virtual module to reduce initial load size and request count. [JPA](https://github.com/elunez/eladmin/commit/4d7f6af9) · [MP](https://github.com/elunez/eladmin-mp/commit/417e0ae) · [CSS merge](https://github.com/elunez/eladmin-mp/commit/ff44df1)

#### UX & Performance

- **Smoother route transitions & caching**: Kept `Dashboard` cached, trimmed tab snapshots, removed transition `will-change`, initialized the active parent sidebar group expanded, added hover (50 ms debounce) / `mousedown` chunk prefetching, tuned transitions to `0.42s ease`, and added `scrollbar-gutter: stable` to prevent horizontal layout shift. [Sidebar](https://github.com/elunez/eladmin-mp/commit/64c3fd6) · [Expand](https://github.com/elunez/eladmin-mp/commit/353a8ab) · [Cache](https://github.com/elunez/eladmin-mp/commit/2a9a7fb) · [Prefetch](https://github.com/elunez/eladmin-mp/commit/a2d7900) · [Gutter](https://github.com/elunez/eladmin-mp/commit/1a9f818)
- **Table density, button states & notifications**: Standardized data row height to `41px`, expanded search bars by default, fixed export loading-state flicker, and simplified global notifications into compact single-line toasts. [Row height](https://github.com/elunez/eladmin-mp/commit/319bb3f) · [Toast](https://github.com/elunez/eladmin-mp/commit/a7c7b02)
- **Online session identifiers**: Displayed only random session IDs and shortened user hash prefixes to reduce exposed metadata. [Session ID](https://github.com/elunez/eladmin-mp/commit/7377db5) · [Prefix](https://github.com/elunez/eladmin-mp/commit/e230208)

#### Security & Dependencies

- **User creation & avatar deletion fixes**: Fixed mass-assignment overwrite when creating users and arbitrary file deletion via controlled old avatar paths when updating/deleting avatars (backported to `jdk8-vue2`). [JPA](https://github.com/elunez/eladmin/commit/af499c9b) · [MP](https://github.com/elunez/eladmin-mp/commit/1cd99d9)
- **Token binding & session revocation**: Revoked existing online sessions when an admin renames a user, bound JWT `userId` to online session ownership during token verification, and added `SECURITY.md` (backported to `jdk8-vue2`). [JPA](https://github.com/elunez/eladmin/commit/a4acd7d3) · [MP](https://github.com/elunez/eladmin-mp/commit/b7f3f73)
- **Frontend dependency upgrades**: Upgraded `echarts` to `6.x` and `md-editor-v3` to `7.x` to resolve Dependabot alerts; bumped release metadata to JPA `3.2` / `3.2.0` and MP `2.2` / `2.2.0`. [JPA](https://github.com/elunez/eladmin/commit/00a378a7) · [MP](https://github.com/elunez/eladmin-mp/commit/bbe44be)

<div class="cl-upgrade">
<div class="cl-upgrade-title">Upgrade Notes (v3.1 / v2.1 → v3.2 / v2.2)</div>

No schema changes or incremental SQL are required. Use **Node.js 20+ (22 LTS recommended) and npm 10+**, remove old `eladmin-web/node_modules`, run `npm install`, and rebuild the frontend. After restarting the backend, older tokens will prompt users to re-login due to the new `userId` binding check (or clear Redis online token caches directly). From earlier versions, apply incremental scripts in order first. [Incremental upgrades](/en/pages/010103/#incremental-upgrades)

</div>

## JPA v3.1 / MP v2.1

<div class="cl-meta">
  <span class="cl-badge is-sync">Synced</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.1" target="_blank" rel="noopener noreferrer">JPA v3.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.1" target="_blank" rel="noopener noreferrer">JPA v3.1 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.1" target="_blank" rel="noopener noreferrer">MP v2.1 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.1" target="_blank" rel="noopener noreferrer">MP v2.1 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v3.0...v3.1" target="_blank" rel="noopener noreferrer">JPA Full Diff</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v2.0...v2.1" target="_blank" rel="noopener noreferrer">MP Full Diff</a>
</div>

#### Added

- **System parameters (`sys_config`)**: Dynamic configuration for password complexity, login lockout threshold, captcha, SSO, site footer, and upload size limits. [JPA](https://github.com/elunez/eladmin/commit/f68f4df2) · [MP](https://github.com/elunez/eladmin-mp/commit/1eea839)
- **Login lockout & login logs**: Automatic lockout after repeated failed attempts with admin unlock, plus dedicated `sys_login_log` table and page. [JPA](https://github.com/elunez/eladmin/commit/f37413d5) · [MP](https://github.com/elunez/eladmin-mp/commit/b552383)
- **Notices & inbox**: Draft/publish workflow, read receipts, inbox center, WebSocket real-time push, and publish-round isolation. [JPA](https://github.com/elunez/eladmin/commit/366de4b7) · [MP](https://github.com/elunez/eladmin-mp/commit/6f623dc) · [Round isolation](https://github.com/elunez/eladmin-mp/commit/c7e143e)
- **Role-user lookup & batch assignment**: Inspect assigned users from the role dialog and batch-grant/revoke with automatic auth cache eviction. [JPA](https://github.com/elunez/eladmin/commit/d746a22e) · [MP](https://github.com/elunez/eladmin-mp/commit/9d83759)

#### Changed

- **Code generator refactor**: Split endpoints into `/meta`, `/preview`, `/download`, `/generate`; added multi-language syntax highlighting with copy button, backend module scanning, column select-all, path preview, and `menu.sql.ftl`. [JPA](https://github.com/elunez/eladmin/commit/f8381cf8) · [MP](https://github.com/elunez/eladmin-mp/commit/240c4f6)
- **Storage & tools refactor**: Refined `tool_local_storage` and `tool_s3_storage` with unified naming/rename/download; encrypted SMTP and Alipay secrets via `SMTP_CREDENTIAL_KEY` / `ALIPAY_CREDENTIAL_KEY`. [Storage](https://github.com/elunez/eladmin-mp/commit/971153b) · [Email & Alipay](https://github.com/elunez/eladmin-mp/commit/c16fece) · [Keys](https://github.com/elunez/eladmin-mp/commit/e8f0793)
- **Profile, departments & permissions**: Redesigned user profile showing last login time/IP and password change time; full-tree department view; completed missing monitor/tool permission codes and dropped legacy `admin` codes. [Profile](https://github.com/elunez/eladmin-mp/commit/c7783a6) · [Dept tree](https://github.com/elunez/eladmin-mp/commit/dda7358) · [Permissions](https://github.com/elunez/eladmin-mp/commit/c170c62)
- **Frontend polish & dependencies**: Unified notifications, upgraded Redisson, removed `wangeditor` and `commons-configuration`, bumped to JPA `3.1` / MP `2.1`. [Notifications](https://github.com/elunez/eladmin-mp/commit/4e2746c) · [Deps](https://github.com/elunez/eladmin-mp/commit/b496147)

#### Fixed

- **Lockout & cache consistency**: Unified lockout counters and fixed permission cache refresh after batch role revocation. [JPA](https://github.com/elunez/eladmin/commit/bc522bf3) · [MP](https://github.com/elunez/eladmin-mp/commit/086fd4e)
- **Generator templates & edge cases**: Fixed missing `DateRangePicker` import, MP `Mapper-xml.ftl` range filtering, JPA `ServiceImpl.ftl` unique-key compilation, and `GenUtil`/`FileUtil` edge cases.
- **UI fixes**: Sanitized footer rendering, synced captcha toggle state, and refined notice dialog alignment. [Footer](https://github.com/elunez/eladmin-mp/commit/0a510b2) · [Notice dialog](https://github.com/elunez/eladmin-mp/commit/f223f38)

<div class="cl-upgrade">
<div class="cl-upgrade-title">Upgrade Notes (v3.0 / v2.0 → v3.1 / v2.1)</div>

Back up the database, run the 8 `20261211_*` and `20261212_*` scripts in order, clear Redis caches (`user_login_cache:*` / `user-login-cache:*`, `role::*`, `menu::*`, `user::*`, `config::*`), configure `SMTP_CREDENTIAL_KEY` / `ALIPAY_CREDENTIAL_KEY` if using email or Alipay, and restart. [Incremental upgrades](/en/pages/010103/#incremental-upgrades)

</div>

## JPA v3.0 / MP v2.0

<div class="cl-meta">
  <span class="cl-badge is-sync">Synced</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v3.0" target="_blank" rel="noopener noreferrer">JPA v3.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v3.0" target="_blank" rel="noopener noreferrer">JPA v3.0 Gitee</a>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v2.0" target="_blank" rel="noopener noreferrer">MP v2.0 GitHub</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v2.0" target="_blank" rel="noopener noreferrer">MP v2.0 Gitee</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v2.9...v3.0" target="_blank" rel="noopener noreferrer">JPA Full Diff</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v1.3...v2.0" target="_blank" rel="noopener noreferrer">MP Full Diff</a>
</div>

#### Architecture & Modules

- **4-layer modular monolith**: Split backend into `eladmin-common`, `eladmin-system`, `eladmin-modules` (`eladmin-gen`, `eladmin-quartz`, `eladmin-tools`), and `eladmin-server` (`vip.eladmin.EladminApplication`). Replaced standalone `eladmin-logging` with Spring event-driven logging, unified `controller / service / model/{entity,query,req,resp}`, and decoupled modules via `vip.eladmin.common.api.*` SPI interfaces.
- **Removed built-in `eladmin-maint` module**: Dropped remote SSH, app deployment, and online SQL execution (along with `ganymed-ssh2`, `jsch`, and `mnt_*` tables/menus). Moved decoupled WebSocket push (`WebSocketServer`, `SocketMsg`, `MsgType`) into `eladmin-common`.

#### Permissions & Security

- **Role codes & super admin**: Added unique `sys_role.code` with built-in `super_admin` and removed `sys_user.is_admin`. Added `@el.hasRole`, `@el.hasAnyRole`, `@el.isSuperAdmin`, plus frontend `v-role` and `checkRole`. Menu mutations are restricted to super admins. [JPA](https://github.com/elunez/eladmin/commit/14c5e9a1) · [MP](https://github.com/elunez/eladmin-mp/commit/7fa1da2)
- **Department data-scope hardening**: Prevented cross-scope edits and cyclic parent mounts, with unit tests added.

#### Features & Polish

- **Menus & roles**: Full-tree menu view with type filter, expand/collapse all, and inline child creation. Roles display menu counts, load details on demand, and support parent-child linked selection.
- **Users & dictionaries**: Removed password and physical avatar paths from user list responses, batched lookups, showed clickable dictionary item counts, and tightened form label widths. [JPA](https://github.com/elunez/eladmin/commit/a26e6877) · [MP](https://github.com/elunez/eladmin-mp/commit/dfe7d75)
- **Departments, charts & sidebar**: Inline child department creation, adaptive `BaseChart` component, refreshed dashboard and dark sidebar styling.

<div class="cl-upgrade">
<div class="cl-upgrade-title">Upgrade Notes (v2.9 / v1.3 → v3.0 / v2.0)</div>

Back up the database, run the role-code migration and maint-module cleanup scripts in order (the cleanup drops 6 `mnt_*` tables), clear Redis caches, restart, and re-login. Update custom modules to match the new 4-layer structure and package names. [Incremental upgrades](/en/pages/010103/#incremental-upgrades)

</div>

## JPA v2.9

<div class="cl-meta">
  <span class="cl-badge is-jpa">JPA</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v2.9" target="_blank" rel="noopener noreferrer">GitHub Release</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin/releases/tag/v2.9" target="_blank" rel="noopener noreferrer">Gitee Release</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v2.8...v2.9" target="_blank" rel="noopener noreferrer">v2.8 → v2.9 Diff</a>
</div>

#### Highlights

- **Added**: Excel bulk user import (constrained by data scope and assignable roles, protecting super admins and current user) and standalone Cache Monitor (sensitive fields masked by default via `MONITOR_MASK_SENSITIVE`).
- **Changed**: Replaced role `level` with assignable-role whitelist; standardized 5 data scopes (`ALL`, `DEPT_AND_CHILD`, `DEPT`, `CUSTOM`, `SELF`); migrated base package and Maven `groupId` to `vip.eladmin`; standardized Excel I/O on Apache Fesod; refreshed login/error pages, dictionary drawer, continuous row numbers, and Quartz subtask selector; restored standalone Redisson config.
- **Fixed**: Deployment WebSocket auth, Alipay private-key cache loss, breadcrumb navigation, Windows sidebar clipping, and resource cleanup.

## MP v1.3

<div class="cl-meta">
  <span class="cl-badge is-mp">MP</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v1.3" target="_blank" rel="noopener noreferrer">GitHub Release</a>
  <a class="cl-link" href="https://gitee.com/elunez/eladmin-mp/releases/tag/v1.3" target="_blank" rel="noopener noreferrer">Gitee Release</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/v1.2...v1.3" target="_blank" rel="noopener noreferrer">v1.2 → v1.3 Diff</a>
</div>

#### Highlights

- Synced all JPA v2.9 improvements: Excel bulk user import, standalone Cache Monitor, assignable-role whitelist, declarative MyBatis-Plus data-scope interceptor, `vip.eladmin` package migration, Apache Fesod Excel I/O, UI refreshes, Redisson config, security hardening, and demo scheduled job bean registration fix.

## JPA v2.8

<div class="cl-meta">
  <span class="cl-badge is-jpa">JPA</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin/releases/tag/v2.8" target="_blank" rel="noopener noreferrer">GitHub Release</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin/compare/v2.7...v2.8" target="_blank" rel="noopener noreferrer">v2.7 → v2.8 Diff</a>
</div>

#### Highlights

- **Added**: Preview/download generated code without saving config first, cross-page batch download, S3-compatible object storage (replacing Qiniu), Quartz clustering support, and job codes.
- **Changed**: Merged frontend into the main repository (Node.js 22+ / npm 10+); upgraded to Spring Boot 2.7.18 and MySQL Connector/J 9.2.0; bound JWT to server-side online sessions (requiring `JWT_BASE64_SECRET` in production); generated random passwords on admin reset; restricted Quartz to explicitly registered tasks.
- **Fixed**: First-login redirect for restricted roles, deployment rollback, generator ZIP layout and output path constraints, and missing user edit/export permission checks.

## MP v1.2

<div class="cl-meta">
  <span class="cl-badge is-mp">MP</span>
  <a class="cl-link" href="https://github.com/elunez/eladmin-mp/releases/tag/v1.2" target="_blank" rel="noopener noreferrer">GitHub Release</a>
  <a class="cl-link is-ghost" href="https://github.com/elunez/eladmin-mp/compare/48a6bbcd8fc1d1006673812a7a890ef28153cbe7...v1.2" target="_blank" rel="noopener noreferrer">v1.1 → v1.2 Diff</a>
</div>

#### Highlights

- Synced all JPA v2.8 features and fixes: unsaved code preview & batch download, S3-compatible storage, Quartz clustering, job codes, Spring Boot 2.7.18, JWT online-session binding, plus fixes for user list descending pagination, online user pagination, password update, and generator table-switch cache refresh.

## Earlier Releases

Legacy releases are collapsed below for reference.

<details class="cl-legacy">
<summary class="cl-legacy-summary"><span class="cl-legacy-left"><span class="cl-badge is-jpa">JPA</span><span class="cl-legacy-ver">ELADMIN V2.7</span></span><span class="cl-legacy-note">Optimizations &amp; fixes · Knife4j / WangEditor 5</span></summary>
<div class="cl-legacy-body">

- **Backend**: Faster login/logout and online-user queries; `FIND_IN_SET` in `@Query`; `APage` for Swagger responses; Gzip compression; filename sanitization on upload; upgraded to Spring Boot 2.6.4; replaced Swagger UI with Knife4j; switched to `mica-ip2region` for IP lookup; updated JNA for Apple M1.
- **Backend fixes**: Duplicate JOINs, multi-role data scope, Quartz SQL injection, empty subtask ID conversion, and department recursion.
- **Frontend**: Upgraded to WangEditor 5; corrected Swagger path to `/doc.html`; added back-to-top; fixed tree-table selection delete, date picker offset, and mobile number regex.

</div>
</details>

<details class="cl-legacy">
<summary class="cl-legacy-summary"><span class="cl-legacy-left"><span class="cl-badge is-mp">MP</span><span class="cl-legacy-ver">ELADMIN-MP V1.1</span></span><span class="cl-legacy-note">Fixes · Password reset &amp; Hutool UA</span></summary>
<div class="cl-legacy-body">

- Switched User-Agent parsing to Hutool `UserAgentUtil`; added user password reset (default `123456`); prevented cyclic parent IDs on menu/department moves; optimized `SwaggerConfig`.
- Fixed Qiniu config primary-key conflict, dict detail editing, clearing all role menus, log export, and `mixins/crud.js` pagination.

</div>
</details>

<details class="cl-legacy">
<summary class="cl-legacy-summary"><span class="cl-legacy-left"><span class="cl-badge is-mp">MP</span><span class="cl-legacy-ver">ELADMIN-MP V1.0</span></span><span class="cl-legacy-note">Initial MyBatis-Plus release</span></summary>
<div class="cl-legacy-body">

- First official MyBatis-Plus release synchronized with ELADMIN v2.7: replaced JPA and MapStruct with MyBatis-Plus while keeping the same project layout and database schema, and added MyBatis code generation templates.

</div>
</details>
