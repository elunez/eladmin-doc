---
title: Access Control
---

# Access Control

## RBAC Permission Model

ELADMIN implements a standard **RBAC (Role-Based Access Control)** model: a user can be assigned multiple roles, each role has a globally unique **role code `code`** and links to a set of menu and button permission nodes, forming a many-to-many **User ↔ Role ↔ Menu/Button** hierarchy. The built-in super administrator role has the fixed code `super_admin` (replacing the legacy `is_admin` column on the user table); it bypasses all menu permission and role checks by default and automatically receives full data scope and full role-assignment privileges:

![Core RBAC and data permission table relationships](/images/2026/rbac-model-en.svg)

Security is built on **Spring Security + JWT + Redis online sessions**. Clients must attach the login token in the request header when calling protected endpoints:

```http
Authorization: Bearer eyJhbGciOiJIUzUxMiJ9...
```

## Authentication and Online Sessions

![JWT and server-side online session authentication flow](/images/2026/auth-flow-en.svg)

Unlike purely stateless JWTs, ELADMIN manages token lifetimes through Redis online sessions (core classes: `TokenProvider`, `TokenFilter`, `OnlineUserService`), providing the following production features:

1. **Instant server-side logout**: On logout or when an admin forces a user offline in **System Monitor → Online Users**, the Redis session key is deleted directly and the old token becomes invalid immediately.
2. **Sliding auto-renewal**: After `TokenFilter` verifies the token signature, it checks the remaining Redis session TTL. If it is below `jwt.detect` (default 30 minutes), the session is extended by `jwt.renew` (default 1 hour) so active users are not logged out abruptly.
3. **Single-session enforcement**: Enabling `login.single-login: true` in `application-dev.yml` / `application-prod.yml` automatically invalidates prior online sessions when the same account signs in from a new device.
4. **Login cache**. Sign-in verifies the password against the cached hash when the username and authorization revision match. The username check ignores surrounding whitespace and case and rejects accent or width variants that match only under the database collation. On a cache miss, the server reads the account ID and revision before loading the profile and permissions. It checks the revision before caching and again after saving the session.
5. **Password changes**. After a password change or reset commits, the server advances the authorization revision, clears user caches and signs out active sessions for that username. Role assignments refresh permissions without forcing a sign-out.

If a password change returns HTTP 503 with a message that the password was updated, the database commit succeeded but Redis cleanup was incomplete. The server still attempts the remaining steps for all affected accounts. Check the logs and verify that the old cache entries and sessions are gone. If a bulk reset did not return the new passwords, repeat the reset once Redis has recovered.

## Endpoint Permission Annotations

Spring Security supports method-level authorization using `@PreAuthorize` with Spring EL expressions:

| Expression | Description |
| --- | --- |
| `@el.check('perm1', 'perm2')` | **Recommended.** Checks menu/button permission codes and allows access if the user holds any listed permission. The built-in `super_admin` role is always allowed. Passing no arguments allows only `super_admin` (rejects `ROLE_` prefixes). |
| `@el.hasRole('roleCode')` | **Recommended.** Checks whether the user holds the specified role code (e.g., `'finance'`; the `ROLE_` prefix is prepended automatically). `super_admin` is always allowed. |
| `@el.hasAnyRole('r1', 'r2')` | Allows access if the user holds any of the listed role codes. `super_admin` is always allowed. |
| `@el.isSuperAdmin()` | Strictly checks whether the user holds the built-in `super_admin` role (commonly used for sensitive write operations such as role or menu management). |

When authorities are loaded into Spring Security `GrantedAuthority`, role codes are stored as `ROLE_<code>` while menu permissions are stored verbatim. Therefore, menu permission codes must not use `admin`, `super_admin`, or the `ROLE_` prefix to avoid collisions with role codes.

A controller method without `@PreAuthorize` is accessible to any authenticated user with a valid token. Adding `@PreAuthorize("@el.check(...)")` restricts it to users holding the matching permission code or `super_admin`:

```java
@Log("Update menu")
@PutMapping(value = "/menus")
@PreAuthorize("@el.check('menu:edit')")
public ResponseEntity<Object> update(@Validated(Menu.Update.class) @RequestBody Menu resources) {
    // ...
}
```

### Custom Check Bean (`@el`) Source

Located in `eladmin-common` at `vip.eladmin.common.config.AuthorityConfig`:

```java
@Service(value = "el")
public class AuthorityConfig {

    public Boolean check(String... permissions) {
        Set<String> authorities = getCurrentAuthorities();
        if (authorities.contains(ElConstant.SUPER_ADMIN_AUTHORITY)) {
            return true;
        }
        if (permissions == null || permissions.length == 0) {
            return false;
        }
        for (String permission : permissions) {
            if (StringUtils.isNotBlank(permission)) {
                String trimmed = permission.trim();
                if (!trimmed.startsWith(ElConstant.ROLE_PREFIX) && authorities.contains(trimmed)) {
                    return true;
                }
            }
        }
        return false;
    }

    public Boolean isSuperAdmin() {
        return getCurrentAuthorities().contains(ElConstant.SUPER_ADMIN_AUTHORITY);
    }

    public Boolean hasRole(String role) {
        return hasAnyRole(role);
    }

    public Boolean hasAnyRole(String... roles) {
        // Super admin is always allowed; otherwise match ROLE_<code>
    }
}
```

Examples of multi-permission OR checks and role-code annotations:

```java
@PreAuthorize("@el.check('user:list', 'user:add')")
@PreAuthorize("@el.hasRole('finance_auditor')")
@PreAuthorize("@el.hasAnyRole('finance', 'auditor')")
@PreAuthorize("@el.isSuperAdmin()")
```

::: tip Version Differences (JPA v3.0 / MP v2.0 vs. Earlier)
- The role code `sys_role.code`, built-in `super_admin` role, and `@el.hasRole` / `@el.hasAnyRole` / `@el.isSuperAdmin` were introduced in **JPA v3.0 / MP v2.0**.
- **JPA v2.9 / MP v1.3 and earlier** granted the `'admin'` authority via `sys_user.is_admin` and only provided `@el.check(...)`.
:::

To further restrict row-level business data visibility by department or owner, see [Data Permissions](/en/pages/010207/).

## Anonymous Access {#anonymous-access}

Some endpoints (such as captcha, login, and third-party callbacks) must be accessible without signing in. Two configuration approaches are supported:

### 1. Annotation-Based (Recommended)

Annotate the controller method with `@AnonymousAccess`, or use the shorthand mapping annotations in `vip.eladmin.common.annotation.rest`:

```java
// Allow anonymous access to this endpoint
@AnonymousAccess
@GetMapping("/public/info")
public ResponseEntity<Object> publicInfo() { ... }

// Or use the shorthand annotations:
// @AnonymousGetMapping / @AnonymousPostMapping / @AnonymousPutMapping / @AnonymousDeleteMapping / @AnonymousPatchMapping
@AnonymousGetMapping(value = "/code")
public ResponseEntity<Object> getCode() { ... }
```

### 2. Security Configuration Class

Configure paths in `vip.eladmin.system.auth.config.SpringSecurityConfig` inside `eladmin-system` (declared via a `SecurityFilterChain` bean):

::: tip Difference Between `permitAll()` and `anonymous()`
- `permitAll()`: Accessible to everyone, whether or not a valid token is sent.
- `anonymous()`: Accessible **only** to unauthenticated requests; **requests carrying a valid token receive 403**. Prefer `permitAll()` or `@AnonymousAccess` for public endpoints and webhooks.
:::

::: code-group

```java [JDK 17+ (master)]
@Bean
protected SecurityFilterChain filterChain(HttpSecurity httpSecurity) throws Exception {
    return httpSecurity
            .authorizeHttpRequests(auth -> auth
                    // Allow specific endpoint
                    .requestMatchers("/api/aliPay/return").permitAll()
                    // All other requests require authentication
                    .anyRequest().authenticated()
            )
            .with(securityConfigurerAdapter(), Customizer.withDefaults())
            .build();
}
```

```java [JDK 8 (jdk8-vue3)]
@Bean
protected SecurityFilterChain filterChain(HttpSecurity httpSecurity) throws Exception {
    return httpSecurity
            .authorizeRequests()
            // Allow specific endpoint
            .antMatchers("/api/aliPay/return").permitAll()
            // All other requests require authentication
            .anyRequest().authenticated()
            .and().apply(securityConfigurerAdapter())
            .and().build();
}
```

:::

## Reverse Role-User Lookup and Batch Assignment

The Role Management page and `RoleController` provide a bidirectional assignment view without adding new tables, reusing `sys_users_roles` and the `AuthorizationService` authorization engine:

- `GET /api/roles/{roleId}/users`: Paginated lookup of users already assigned to the role (merges the operator's `user:list` and `user:assignRole` data scopes, masks sensitive fields, and marks per row whether revocation is allowed along with any disabled reason).
- `GET /api/roles/{roleId}/unallocated-users`: Paginated lookup of candidate users not yet assigned to the role (constrained by both the `user:assignRole` data scope and the assignable-role whitelist).
- `POST /api/roles/{roleId}/users` / `DELETE /api/roles/{roleId}/users`: Batch-assign or revoke the role for multiple users.

Every batch write validates each user via `AuthorizationService.checkUserAssignRoles` (blocking self-modification, preventing non-super-admins from modifying super-admin accounts, and blocking out-of-scope departments or roles outside the whitelist). When revoking `super_admin`, an additional atomic batch check ensures at least one enabled super-admin account remains. On success, `role::id:`, `menu::user:`, `role::auth:`, `role::user:`, `user::id:`, and user login caches are evicted automatically.
