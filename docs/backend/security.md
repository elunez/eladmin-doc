---
title: 权限控制
---

# 权限控制

## RBAC 权限模型

ELADMIN 采用标准的 **RBAC（基于角色的访问控制）** 授权模型：一个用户可绑定多个角色，每个角色拥有全局唯一的**角色编码 `code`** 并关联若干菜单与按钮权限节点，从而形成「用户 ↔ 角色 ↔ 菜单/按钮」的多对多权限体系；系统内置超级管理员角色编码固定为 `super_admin`（替代旧版用户表 `is_admin` 字段），默认放行所有菜单权限与角色校验，且自动拥有全部数据范围与角色分配权限：

![RBAC 与数据权限核心表关系](/images/2026/rbac-model.svg)

安全框架基于 **Spring Security + JWT + Redis 在线会话** 构建。客户端访问受保护接口时，需在请求头携带登录颁发的令牌：

```http
Authorization: Bearer eyJhbGciOiJIUzUxMiJ9...
```

## 认证与在线会话机制

![JWT 与服务端在线会话认证流程](/images/2026/auth-flow.svg)

相比无状态纯 JWT，ELADMIN 把令牌生命周期托管在 Redis 在线会话中（核心类：`TokenProvider`、`TokenFilter`、`OnlineUserService`），具备以下生产特性：

1. **服务端随时踢人下线**：退出登录或管理员在「系统监控 → 在线用户」执行强退时，直接删除 Redis 会话键，旧 Token 立即失效；
2. **活跃自动续期**：每次通过 `TokenFilter` 验签后，系统检查 Redis 会话剩余 TTL，若小于 `jwt.detect`（默认 30 分钟），自动顺延 `jwt.renew`（默认 1 小时），活跃用户不会频繁掉线；
3. **单用户登录互斥**：在 `application-dev.yml` / `application-prod.yml` 中开启 `login.single-login: true` 后，同一账号在新终端登录时会自动清理之前的在线会话；
4. **登录缓存**。登录时先核对缓存中的用户名和授权版本，命中后用缓存的密码哈希验密。用户名忽略首尾空白和大小写，拒绝仅靠数据库排序规则匹配的重音或全角别名。未命中时先查账号 ID、读取授权版本，再加载用户详情和权限。回填缓存和保存会话时都会复核版本。
5. **改密后下线**。自助改密和管理员重置密码在事务提交后推进已有授权版本，清理用户缓存并按用户名踢出在线会话。角色分配仍只刷新权限，不强制下线。

如果改密接口返回 HTTP 503 并提示“密码已更新”，说明数据库已提交，但 Redis 清理未全部成功。系统会继续处理其余清理步骤和同批账号。管理员应检查日志，确认旧缓存和会话已清除。批量重置若未收到新密码，待 Redis 恢复后需重新重置。

## 接口权限注解

Spring Security 支持通过 `@PreAuthorize` 配合 Spring EL 表达式实现方法级权限校验：

| 表达式 | 说明 |
| --- | --- |
| `@el.check('perm1', 'perm2')` | **推荐**。校验菜单/按钮权限标识，拥有任一指定权限即放行；内置超级管理员（`super_admin`）默认放行；未传参数时仅放行超级管理员（不接受 `ROLE_` 前缀） |
| `@el.hasRole('roleCode')` | **推荐**。校验当前用户是否拥有指定角色编码（如 `'finance'`，自动补齐 `ROLE_` 前缀），超级管理员默认放行 |
| `@el.hasAnyRole('r1', 'r2')` | 拥有多个角色编码中的任意一个即放行，超级管理员默认放行 |
| `@el.isSuperAdmin()` | 严格校验当前用户是否拥有内置 `super_admin` 角色（常用于角色维护、菜单结构维护等高危写操作） |

权限加载时，角色编码以 `ROLE_<code>` 形式、菜单权限以原始标识形式写入 Spring Security `GrantedAuthority`；因此菜单权限标识禁止使用 `admin`、`super_admin` 或 `ROLE_` 前缀，防止与角色编码冲突。

如果 Controller 方法不加 `@PreAuthorize`，表示所有已登录用户只要携带有效 Token 即可访问；加上 `@PreAuthorize("@el.check(...)")` 后仅拥有对应按钮权限或超级管理员（`super_admin`）可调用：

```java
@Log("修改菜单")
@PutMapping(value = "/menus")
@PreAuthorize("@el.check('menu:edit')")
public ResponseEntity<Object> update(@Validated(Menu.Update.class) @RequestBody Menu resources) {
    // 略
}
```

### 自定义校验 Bean（`@el`）源码

位于 `eladmin-common` 模块的 `vip.eladmin.common.config.AuthorityConfig`：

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
        // 超级管理员直接放行，否则按 ROLE_<code> 匹配
    }
}
```

多权限「或」逻辑与角色编码标注写法：

```java
@PreAuthorize("@el.check('user:list', 'user:add')")
@PreAuthorize("@el.hasRole('finance_auditor')")
@PreAuthorize("@el.hasAnyRole('finance', 'auditor')")
@PreAuthorize("@el.isSuperAdmin()")
```

::: tip 版本差异（JPA v3.0 / MP v2.0 与旧版）
- 角色编码 `sys_role.code`、内置 `super_admin` 角色，以及 `@el.hasRole` / `@el.hasAnyRole` / `@el.isSuperAdmin` 均自 **JPA v3.0 / MP v2.0** 引入；
- **JPA v2.9 / MP v1.3 及之前版本**通过 `sys_user.is_admin` 赋予 `'admin'` 权限标识，且仅提供 `@el.check(...)` 表达式。
:::

如需进一步按部门或本人维度控制业务数据可见范围，请参阅 [数据权限](/pages/010207/)。

## 接口放行

部分接口（如验证码、登录、第三方回调）无需登录即可访问，提供两种配置方式：

### 1. 注解方式（推荐）

在 Controller 方法上标注 `@AnonymousAccess`，或直接使用封装好的快捷映射注解（位于 `vip.eladmin.common.annotation.rest`）：

```java
// 放行当前映射方法
@AnonymousAccess
@GetMapping("/public/info")
public ResponseEntity<Object> publicInfo() { ... }

// 或直接使用快捷注解：
// @AnonymousGetMapping / @AnonymousPostMapping / @AnonymousPutMapping / @AnonymousDeleteMapping / @AnonymousPatchMapping
@AnonymousGetMapping(value = "/code")
public ResponseEntity<Object> getCode() { ... }
```

### 2. 安全配置类放行

位于 `eladmin-system` 模块的 `vip.eladmin.system.auth.config.SpringSecurityConfig`（通过 `SecurityFilterChain` Bean 声明）：

::: tip `permitAll()` 与 `anonymous()` 的区别
- `permitAll()`：所有人均可访问，无论是否携带有效 Token；
- `anonymous()`：仅未登录的匿名请求可访问，**携带有效 Token 访问反而会返回 403**。一般对外开放或回调接口请优先使用 `permitAll()` 或 `@AnonymousAccess`。
:::

::: code-group

```java [JDK 17+ (master)]
@Bean
protected SecurityFilterChain filterChain(HttpSecurity httpSecurity) throws Exception {
    return httpSecurity
            .authorizeHttpRequests(auth -> auth
                    // 放行指定接口
                    .requestMatchers("/api/aliPay/return").permitAll()
                    // 所有其他请求都需要认证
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
            // 放行指定接口
            .antMatchers("/api/aliPay/return").permitAll()
            // 所有其他请求都需要认证
            .anyRequest().authenticated()
            .and().apply(securityConfigurerAdapter())
            .and().build();
}
```

:::

## 角色关联用户反查与批量授权

角色管理页面与 `RoleController` 提供双向关联视图（不新增表结构，复用 `sys_users_roles` 关联表与 `AuthorizationService` 授权决策体系）：

- `GET /api/roles/{roleId}/users`：分页反查已关联该角色的用户（合并操作人 `user:list` 与 `user:assignRole` 数据范围并脱敏展示，逐行标示是否允许取消授权与禁用原因）；
- `GET /api/roles/{roleId}/unallocated-users`：分页查询未关联该角色、可供添加的候选用户（受 `user:assignRole` 数据范围与可分配角色白名单双重约束）；
- `POST /api/roles/{roleId}/users` / `DELETE /api/roles/{roleId}/users`：批量为角色关联或取消用户授权。

所有批量写操作均逐人复用 `AuthorizationService.checkUserAssignRoles` 校验（禁止修改本人角色、非超管禁止操作超管账号及越权部门/超白名单角色），并在取消 `super_admin` 授权时额外执行批量原子检查，确保系统至少保留一个启用状态的超级管理员账号，成功后同步清理 `role::id:`、`menu::user:`、`role::auth:`、`role::user:`、`user::id:` 与用户登录缓存。
