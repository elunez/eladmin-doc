---
title: Quick Start
---

# Quick Start

Choose JPA or MyBatis-Plus based on your preferred persistence layer. Release archives include backend, frontend, and SQL initialization scripts. [Changelog](/en/pages/060101/)

- JPA v4.0.0: [GitHub Release](https://github.com/elunez/eladmin/releases/tag/v4.0.0) · [Gitee Release](https://gitee.com/elunez/eladmin/releases/tag/v4.0.0)
- MyBatis-Plus v3.0.0: [GitHub Release](https://github.com/elunez/eladmin-mp/releases/tag/v3.0.0) · [Gitee Release](https://gitee.com/elunez/eladmin-mp/releases/tag/v3.0.0)
- JDK 8 / Vue 3 · [JPA v3.2.2](https://github.com/elunez/eladmin/releases/tag/v3.2.2) · [MP v2.2.2](https://github.com/elunez/eladmin-mp/releases/tag/v2.2.2)
- Microservices (`eladmin-cloud`, 1.0.0 Preview): [GitHub](https://github.com/elunez/eladmin-cloud) · [Gitee](https://gitee.com/elunez/eladmin-cloud) · [Cloud Docs](/en/pages/070101/)
- Mobile v1.0.0: [GitHub Release](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee Release](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Mobile Docs](/en/pages/050101/)

## Prerequisites

| Tool | Purpose |
| --- | --- |
| JDK 17+ (21 LTS recommended; JDK 8 for `jdk8-vue3`) and Maven | Build and run the backend |
| MySQL & Redis | Initialize the database and run the cache/session store |
| Node.js 20+ (22 LTS recommended) & npm 10+ | Install frontend dependencies and start the Vite dev server |

Node.js 22 LTS is recommended. [JPA Frontend README](https://github.com/elunez/eladmin/tree/v4.0.0/eladmin-web) · [MP Frontend README](https://github.com/elunez/eladmin-mp/tree/v3.0.0/eladmin-web)

## Setup

Download and extract the ZIP or tar.gz archive from the release page, or clone the repository with Git. Run all subsequent commands from the repository root.

::: code-group

```bash [JDK 17+ (master)]
# JPA (v4.0.0)
git clone --branch v4.0.0 https://github.com/elunez/eladmin.git

# MyBatis-Plus (v3.0.0)
git clone --branch v3.0.0 https://github.com/elunez/eladmin-mp.git
```

```bash [JDK 8 (jdk8-vue3)]
# JPA (v3.2.2; use --branch jdk8-vue3 for the latest maintenance commits)
git clone --branch v3.2.2 https://github.com/elunez/eladmin.git

# MyBatis-Plus (v2.2.2; use --branch jdk8-vue3 for the latest maintenance commits)
git clone --branch v2.2.2 https://github.com/elunez/eladmin-mp.git
```

:::

::: tip Upgrading from JPA v3.2.2 or MP v2.2.2
- Use JDK 17+ on build and application servers. Update custom modules for Jakarta, Jackson 3 and OpenAPI 3. In development, open Knife4j at `/doc.html`.
- JPA defaults to MySQL 8.0+. For MariaDB 10.6+, check the JDBC URL and set `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect` before startup.
- Change `spring.redis.*` to `spring.data.redis.*` in configuration files and command-line options. JPA uses Redis DB 0 by default and MP uses DB 1.
- Switch all backend instances together to avoid sharing Redis between versions. Users must sign in again. Old sessions expire automatically.
:::

> For legacy Vue 2 projects, use the archived `--branch jdk8-vue2` branch (reference and essential security fixes only).

### Key Differences: `master` (JDK 17+) vs `jdk8-vue3` (JDK 8) {#jdk-edition-diff}

Both branches share the same Vue 3 frontend, database schema, RBAC permission model, and business features. This documentation targets `master` by default; when using the `jdk8-vue3` maintenance branch, keep the following backend differences in mind:

| Area | `master` (JPA v4.0+ / MP v3.0+) | `jdk8-vue3` (JPA v3.2.x / MP v2.2.x) |
| --- | --- | --- |
| Runtime & Docker image | JDK 17+ (21 LTS recommended) / `eclipse-temurin:21-jre-noble` | JDK 8 / `eclipse-temurin:8-jre-noble` |
| Framework & Security DSL | Spring Boot 4.1+, `jakarta.*`, Spring Security 7 Lambda DSL | Spring Boot 2.7, `javax.*`, `authorizeRequests().antMatchers()` |
| Redis property prefix | `spring.data.redis.*` | `spring.redis.*` |
| JSON & cache serialization | Jackson 3 (`BasicPolymorphicTypeValidator`, `JsonMapperBuilderCustomizer`) | Fastjson2 (`WHITELIST_STR`, Fastjson2 message converter) |
| API doc annotations | OpenAPI 3 / Knife4j 5 (`@Tag`, `@Operation`, `@Schema`) | Swagger 2 / Knife4j (`@Api`, `@ApiOperation`, `@ApiModelProperty`) |
| JPA + MariaDB dialect | MariaDB 10.6+ requires `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect` | Not required |

Open `eladmin/pom.xml` in IntelliJ IDEA (or import via **File → Import → Maven → Existing Maven Projects** in Eclipse). If your IDE does not recognize Lombok or fails to generate MapStruct implementations (JPA), enable Annotation Processing. [Lombok Guide](https://www.ydyno.com/archives/1147.html) · [MapStruct IDE Support](https://mapstruct.org/documentation/ide-support/)

## Running the Project

### Start the Backend

1. For a fresh install, create a MySQL database with `utf8mb4` encoding and import `sql/eladmin.sql`. If you enable Quartz clustering, also import `sql/quartz.sql`. For existing databases, follow [Incremental Database Upgrades](#incremental-upgrades).
2. Review the files under `eladmin/eladmin-server/src/main/resources/config/` (for JPA v2.9 / MP v1.3 and earlier: `eladmin/eladmin-system/src/main/resources/config/`). The default active profile is `dev`: configure MySQL in `application-dev.yml` and Redis in `application.yml`. Default database names are `eladmin` (JPA) and `eladmin-mp` (MP).
3. Run `vip.eladmin.EladminApplication` in `eladmin-server` (for older versions: `vip.eladmin.AppRun` in `eladmin-system`). The backend listens on port `8000` by default.

### Start the Frontend

Open `eladmin-web/` in your editor, or run from the repository root:

```bash
cd eladmin-web
npm install
npm run dev
```

The frontend runs on port `8013` by default. Once both services are up, visit [http://localhost:8013](http://localhost:8013).

### Common Frontend Startup Issues

- If `npm install` fails, verify your Node.js version matches the frontend README and check your npm registry with `npm config get registry`.
- If the page loads but API requests fail, ensure the backend is running and verify `VUE_APP_BASE_API` in `eladmin-web/.env.development` matches the backend host and port.

### Incremental Database Upgrades {#incremental-upgrades}

Upgrading from JPA v3.2.2 to v4.0.0 or MP v2.2.2 to v3.0.0 requires no additional SQL. Do not import `sql/eladmin.sql` into an existing database.

Upgrading from JPA v3.2.1 to v3.2.2 or MP v2.2.1 to v2.2.2 requires no new SQL scripts. Update the backend and rebuild the web client.

When upgrading from JPA v3.2 / MP v2.2 (or JPA v3.1 / MP v2.1) to JPA v3.2.1 / MP v2.2.1, run `20261219_升级登录验证码默认类型.sql` and clear Redis `config::*` caches. SQL scripts and cache cleanup only cover the data layer; you still need to replace and restart the new backend and rebuild and deploy `eladmin-web` (no new frontend dependencies when upgrading from v3.2 / v2.2; if upgrading from v3.1 / v2.1, reinstall frontend dependencies with Node.js 20+ first).

Before upgrading from JPA v2.8 / MP v1.2 or JPA v2.9 / MP v1.3 to JPA v3.2.1 / MP v2.2.1, back up your database and execute any unapplied scripts below in order. Legacy instances using Quartz JDBC storage should also follow [Upgrading an Existing JDBC Job Store](/en/pages/010208/#upgrading-jdbc-store).

When upgrading from JPA v3.0 / MP v2.0 to JPA v3.2.1 / MP v2.2.1, run the `20261211_*`, `20261212_*`, and `20261219_*` scripts in order. `sql/eladmin.sql` drops and recreates tables and is only for fresh installations. [JPA v3.2.1 Upgrade Scripts](https://github.com/elunez/eladmin/tree/v3.2.1/sql/upgrade) · [MP v2.2.1 Upgrade Scripts](https://github.com/elunez/eladmin-mp/tree/v2.2.1/sql/upgrade)

| Script | Changes & Conditions |
| --- | --- |
| `20261205_岗位新增编码.sql` | Adds job code column and unique index. Skip if already migrated. |
| `20261206_字典表结构优化.sql` | Adds tag style, enabled status, and unique indexes. Clean up duplicate `sys_dict.name`, duplicate values per dict, and null `sys_dict_detail.dict_id` before running. |
| `20261206_新增缓存监控菜单.sql` | Adds the standalone Cache Monitor menu and default role grants. |
| `20261206_角色与数据权限重构.sql` | Converts legacy data scopes, drops `sys_role.level`, adds `assignable_role_ids` whitelist, and adds assign-role / reset-password / SQL-exec permissions. |
| `20261206_修正演示定时任务Bean.sql` (MP only) | Fixes the paused default demo alert job bean reference. |
| `20261208_角色新增编码并移除用户超管字段.sql` (JPA v3.0 / MP v2.0) | Adds unique role `code`, binds former `is_admin = 1` users to `super_admin`, and drops `sys_user.is_admin`. Verify `role_id = 1` on customized DBs first, as it becomes `super_admin` with `ALL` data scope. |
| `20261210_移除运维管理菜单与数据表.sql` (JPA v3.0 / MP v2.0) | Removes the Maint menu, role grants, and six `mnt_*` tables. Back up historical maint records first if needed. |
| `20261211_新增系统参数配置.sql` (JPA v3.1 / MP v2.1) | Idempotently creates `sys_config`, seeds 10 built-in parameters (default password, captcha, SSO, site info, upload limit), and adds the System Config menu/buttons. |
| `20261211_登录安全锁定与登录日志.sql` (JPA v3.1 / MP v2.1) | Adds `config_sort` and login-lockout thresholds/durations, plus `sys_login_log` table, menu, and delete/unlock permissions. |
| `20261211_新增通知公告与站内信.sql` (JPA v3.1 / MP v2.1) | Creates `sys_notice` and `sys_notice_user`, seeds a welcome notice, and adds the Notices menu/buttons under System. |
| `20261211_补齐日志监控与工具菜单权限标识.sql` (JPA v3.1 / MP v2.1) | Fills in permission codes for logs, online users, code generator, email, and Alipay menus, plus clear-log, force-logout, and storage upload/edit buttons. |
| `20261212_区分站内信发布轮次.sql` (JPA v3.1 / MP v2.1) | Run after the notices script. Updates recipient/read indexes while preserving history. Stop old backend instances during execution. |
| `20261212_优化本地存储与S3存储表结构.sql` (JPA v3.1 / MP v2.1) | Refines `tool_local_storage` and `tool_s3_storage` (adds `bucket`, keeps domain info, unified filename/download/rename support). |
| `20261212_优化邮件配置表结构.sql` (JPA v3.1 / MP v2.1) | Updates `tool_email_config` comments and adds optional `auth_user` and `security_type`. |
| `20261212_优化支付宝配置表结构.sql` (JPA v3.1 / MP v2.1) | Updates `tool_alipay_config` comments, normalizes charset casing, and removes legacy hardcoded demo rows. |
| `20261219_升级登录验证码默认类型.sql` (JPA v3.2.1 / MP v2.2.1) | Idempotently upgrades `sys.account.captchaType` from legacy `arithmetic` default to `spec`, and updates login lockout parameter descriptions. |

Clear Redis caches as noted in the scripts: login caches (`user-login-cache:*` for JPA, `user_login_cache:*` for MP), plus `role::*`, `menu::*`, `user::*`, and `config::*`. Restart the new backend, rebuild and deploy `eladmin-web`, sign in again, and review data scopes, assignable roles, and newly added permissions.

If you have custom modules, migrate Java packages and Maven `groupId` from `me.zhengjie` to `vip.eladmin`, and align with the 4-layer layout: shared classes under `vip.eladmin.common.*`, core system under `vip.eladmin.system.*`, extensions under `eladmin-modules/`, and entry point/config under `eladmin-server` (`vip.eladmin.EladminApplication`). On MP, also update Mapper XML namespaces and class names.

[Standard Deployment](/en/pages/010401/) · [Container Deployment](/en/pages/010402/)
