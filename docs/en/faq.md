---
title: FAQ
outline: [2, 3]
pageClass: faq-page
prev: false
next: false
---

# FAQ

<p class="faq-hero-desc">Common ELADMIN troubleshooting topics grouped by workflow stage. Use the sidebar to jump to a section, or press <code>Ctrl / ⌘ + F</code> to search for an error message.</p>

## Environment & Startup {#environment-startup}

### Node.js version and `npm install` issues

- **Current version (Vue 3 + Vite)**: Requires **Node.js 20+ (22 LTS recommended) and npm 10+**. Works natively with modern Node versions without `--openssl-legacy-provider`.
- **Install failures**: Verify `node -v` and `npm -v`, then switch to a mirror registry if needed:
  ```bash
  npm config set registry https://registry.npmmirror.com/
  ```
- **Legacy versions (JPA `< v2.8` / MP `< v1.2`)**: Older frontends require Node 12.x–16.x. On newer Node versions, switch with `nvm` or prefix the command with `NODE_OPTIONS=--openssl-legacy-provider`.

### Missing Mapper bean on startup (JPA edition)

<div class="faq-tags"><span class="faq-tag is-info">JPA Only</span></div>

The JPA edition uses `MapStruct`. When importing the project for the first time, generated implementations may not exist yet, causing:

```text
Description:

Field userMapper in vip.eladmin.system.service.impl.UserServiceImpl required a bean of type 'vip.eladmin.system.convert.UserMapper' that could not be found.
```

Run `mvn compile` inside `eladmin/` to generate the MapStruct implementations, or enable Annotation Processing in your IDE. Generated classes live under `target/generated-sources/annotations/vip/eladmin/<module>/convert/` in each module (for JPA v2.9 and earlier: `eladmin-system/target/generated-sources/annotations/vip/eladmin/modules/<module>/service/mapstruct/`):

```text
eladmin-system/target/generated-sources/annotations/vip/eladmin/system/convert/
├── DeptMapperImpl.java
├── DictMapperImpl.java
├── RoleMapperImpl.java
└── UserMapperImpl.java
```

### Login failure or deserialization error after renaming base package

If you change the base package away from `vip.eladmin.`, add the new package prefix to the Jackson 3 polymorphic allowlist in `vip.eladmin.common.config.RedisConfiguration#createJsonRedisSerializer()` (`BasicPolymorphicTypeValidator` via `.allowIfBaseType(...)` and `.allowIfSubType(...)`), then flush cached entries written under the old package name from Redis.

::: details JDK 8 (jdk8-vue3)
Update the Fastjson2 auto-type whitelist `WHITELIST_STR` in `vip.eladmin.common.config.RedisConfiguration` with the new package prefix, then flush old Redis entries.
:::

### 404 when calling a newly created module {#new-module-404}

Check whether the new module lives under `vip.eladmin`. If you use a custom package, register it on `EladminApplication` in `eladmin-server` (for JPA v2.9 / MP v1.3 and earlier: `AppRun` in `eladmin-system`):

```java
// JPA edition: replace com.xxxxxxx with your package
@ComponentScan(basePackages = {"vip.eladmin", "com.xxxxxxx"})
@EnableJpaRepositories({"vip.eladmin.**.repository", "com.xxxxxxx.**.repository"})
@EntityScan({"vip.eladmin.*", "com.xxxxxxx.*"})

// MyBatis-Plus edition: add @ComponentScan and @MapperScan
@ComponentScan(basePackages = {"vip.eladmin", "com.xxxxxxx"})
@MapperScan({"vip.eladmin.**.mapper", "com.xxxxxxx.**.mapper"})
```

## Permissions & Login {#permissions-login}

### Menu is assigned, but opening the page shows "No permission"

<div class="faq-tags"><span class="faq-tag is-warn">Common</span></div>

If a regular role sees a menu item in the sidebar but gets redirected to `/401` on open, an API call usually returned `403 Forbidden`. Check these four items:

1. **Menu permission code**: Confirm the menu (and its buttons) in Menu Management has the exact permission string checked by `@PreAuthorize("@el.check('...')")` (for example `generator:manage`, `email:manage`, `alipay:manage`), and is not left blank.
2. **Empty `@el.check()`**: No-arg `@PreAuthorize("@el.check()")` **only allows the built-in `super_admin` role** in the new permission model, even if a menu is checked for other roles. Always pass an explicit permission code on custom endpoints.
3. **Run incremental SQL and restart**: When upgrading an existing database (especially for logs, online users, generator, email, and Alipay pages), execute `sql/upgrade/20261211_补齐日志监控与工具菜单权限标识.sql` and restart the updated backend.
4. **Clear Redis auth caches**: Logging out or restarting alone does not evict cached entries. Delete the login cache (JPA `user-login-cache:*`, MP `user_login_cache:*`) plus `role::auth:*` and `menu::user:*` and sign in again — or open **System → Roles** as super admin and click **Edit → Confirm** on the target role to refresh affected users automatically.

### Newly created department data is missing

Check the **data scope** of the user's assigned role (see [Data Permissions](/en/pages/010207/)):

- `CUSTOM` only includes explicitly checked departments; you must check the newly added child department in the role dialog.
- Use `DEPT_AND_CHILD` or `ALL` if newly added child departments should be included automatically.

### 404 after switching accounts on logout

<div class="faq-tags"><span class="faq-tag is-muted">Legacy</span></div>

In older versions (JPA `< v2.8` / MP `< v1.2`), signing out of account A and signing into account B (without access to A's last page) could redirect to 404. This was fixed in JPA `v2.8` and MP `v1.2`.

### How to allow anonymous access to an endpoint

See [Access Control → Anonymous Access](/en/pages/010202/#anonymous-access). Use `@AnonymousAccess` or shortcut annotations like `@AnonymousGetMapping`.

### How to get the current logged-in user

Use `vip.eladmin.common.utils.SecurityUtils` to retrieve the current user object, user ID, username, and data scope.

### Issuing a token for third-party clients (e.g. WeChat Mini Program)

In JPA `v2.8+` / MP `v1.2+`, JWTs are bound to server-side online sessions. Pass `JwtUserDto` when creating a token and store the online session (following `AuthController.login`):

```java
JwtUserDto jwtUser = userDetailsService.loadUserByUsername(username);
Authentication authentication = new UsernamePasswordAuthenticationToken(jwtUser, null, jwtUser.getAuthorities());
SecurityContextHolder.getContext().setAuthentication(authentication);
String token = tokenProvider.createToken(jwtUser);
// Must save the online session, otherwise subsequent requests are rejected as unauthenticated
onlineUserService.save(jwtUser, token, request);
```

Related discussion: [Issue #585](https://github.com/elunez/eladmin/issues/585)

## Development & APIs {#development-apis}

### New database field is not returned by list API

Usually caused by one of three things:

1. The corresponding `DTO` (or response model) does not include the new field yet.
2. On JPA, the `MapStruct` implementation has not been recompiled.
3. The query hit a stale Redis cache entry.

Fix order: run `mvn compile` to regenerate MapStruct classes (JPA), then clear the related Redis cache.

### Swagger / Knife4j UI returns 404

1. ELADMIN bundles Knife4j at `/doc.html` (`swaggerApi: baseUrl + '/doc.html'` in frontend `src/store/modules/api.js`).
2. `application-prod.yml` disables API docs by default (`swagger.enabled: false`). Set it to `true` and restart if needed in production.

### How to use MyBatis-Plus

A dedicated MyBatis-Plus edition is maintained in parallel — see [Source Code](/en/pages/010101/#source-code). JPA and MyBatis can also coexist in the same project if required.

## Upgrade & Deployment {#upgrade-deployment}

### Permission errors or missing buttons after upgrading to v3.0 / v2.0

<div class="faq-tags"><span class="faq-tag is-warn">v3.0 / v2.0 Upgrade</span></div>

When upgrading from JPA `<= v2.9` or MP `<= v1.3` to JPA `v3.0` / MP `v2.0`, verify:

1. **Incremental SQL**: Confirm you ran `sql/upgrade/20261208_角色新增编码并移除用户超管字段.sql` to migrate original super-admin accounts onto the role with `code = 'super_admin'` (do not drop `is_admin` without binding the role).
2. **Clear Redis caches**: Remove stale login caches (`user-login-cache:*` / `user_login_cache:*`) and `role::*`, `menu::*`, `user::*`, restart the backend, and sign in again.
3. **Sync frontend and backend**: Update `eladmin-web` to the matching `v3.0` / `v2.0` release so permission and role checks align.

### Why was the Operations (Maint) module removed in v3.0 / v2.0?

<div class="faq-tags"><span class="faq-tag is-warn">v3.0 / v2.0 Change</span></div>

Starting with JPA `v3.0` / MP `v2.0`, the built-in `eladmin-maint` module (remote SSH servers, app deployment, backups, online SQL execution) was removed for these reasons:

1. **Security & unmaintained dependencies**: Exposing remote SSH execution and arbitrary SQL execution inside an admin API creates a wide attack surface, and `ganymed-ssh2` / `jsch` are long unmaintained. Use Docker, 1Panel, GitHub Actions, Jenkins, or DBeaver for production operations.
2. **Generic WebSocket retained**: The decoupled real-time push endpoint moved to `eladmin-common` (`vip.eladmin.common.websocket.WebSocketServer`). See [API Docs & Push](/en/pages/010217/).
3. **Legacy reference**: Inspect [JPA v2.9](https://github.com/elunez/eladmin/tree/v2.9) / [MP v1.3](https://github.com/elunez/eladmin-mp/tree/v1.3) if you still rely on it. When upgrading, back up the 6 `mnt_*` tables first, then run `sql/upgrade/20261210_移除运维管理菜单与数据表.sql`.

### Slow initial page load in production

On low-bandwidth servers, enable Gzip compression in Nginx (typically cuts JS/CSS transfer size by 60%–75%):

```nginx
http {
    gzip on;
    gzip_min_length 1k;
    gzip_comp_level 5;
    gzip_vary on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
}
```

Apply with `nginx -t && nginx -s reload`.

### How to deploy with HTTPS

Configure TLS certificates on port `443` in Nginx, redirect port `80` to HTTPS, and forward `X-Forwarded-Proto` to the backend:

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

## Feedback

<div class="faq-feedback">
  <div class="faq-feedback-title">Didn't find your answer?</div>
  <p class="faq-feedback-desc">Open an issue in the corresponding GitHub repository with reproduction steps and key logs so maintainers and the community can help investigate.</p>
  <div class="faq-feedback-actions">
    <a class="faq-feedback-btn" href="https://github.com/elunez/eladmin/issues" target="_blank" rel="noopener noreferrer">Open JPA Issue →</a>
    <a class="faq-feedback-btn" href="https://github.com/elunez/eladmin-mp/issues" target="_blank" rel="noopener noreferrer">Open MP Issue →</a>
  </div>
</div>
