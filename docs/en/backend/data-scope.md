---
title: Data Permissions
---

# Data Permissions

## Data Permission Model

Both the JPA and MyBatis-Plus editions of ELADMIN use a declarative data permission model based on **action permission code + role data scope**:

- Each role is configured with a single data scope. When a user holds multiple roles, the system **aggregates only the roles that grant the current action permission code (such as `user:list` or `order:list`)** to compute the visible scope, preventing privilege leakage across unrelated roles.
- Role management provides all-in-one configuration in a single dialog (basic info, unique role code `code`, data scope, custom departments, assignable-role whitelist, and menu permissions), replacing the legacy role `level`. The built-in super administrator role (`super_admin`) automatically receives `ALL` data scope and full role-assignment privileges without requiring a whitelist. Assigning roles to users is separated under the `user:assignRole` permission (`PUT /api/users/{id}/roles`).

### Five Standard Data Scopes

Defined in `vip.eladmin.common.enums.DataScopeEnum`:

| Code | Name | Description |
| --- | --- | --- |
| `ALL` | All | Access to all business records with no department or owner restrictions |
| `DEPT_AND_CHILD` | Department & Sub-departments | Access to records belonging to the user's department and all descendant departments |
| `DEPT` | Department Only | Access only to records belonging to the user's own department |
| `CUSTOM` | Custom Departments | Access only to explicitly selected departments (newly added child departments are not automatically included) |
| `SELF` | Self Only | Access only to records directly associated with the current logged-in user (matched by user ID or username) |

![Role data permission configuration](/images/2026/role-datascope.png)

In User Management, assigning roles is decoupled from editing basic user details. Use the dedicated **Assign Roles** action to assign roles within the operator's assignable-role whitelist:

![Dedicated user role assignment](/images/2026/user-assign-role.png)

## JPA Edition: Declarative `@DataScope`

In the JPA edition, place `vip.eladmin.common.annotation.DataScope` on a `QueryCriteria` class. `vip.eladmin.common.utils.QueryHelp` automatically appends the corresponding data permission predicates.

### Annotation Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `permission` | Required | Action permission code for the query, e.g. `"user:list"` or `"order:list"` |
| `deptJoin` | `""` | Association property path to the department entity (supports nested `"a>b"` paths); leave empty if the entity stores `deptId` directly |
| `deptField` | `"deptId"` | Department ID property name (or the target field on the joined entity, such as `"id"`, when using `deptJoin`) |
| `userJoin` | `""` | Association property path for `SELF` matching; leave empty for fields directly on the root entity |
| `userField` | `""` | Property name for `SELF` matching (e.g. `"id"`, `"userId"`, `"createBy"`); leave empty if `SELF` matching is not supported |
| `selfMatch` | `USER_ID` | Value type for `SELF` matching: `USER_ID` (current user ID) or `USERNAME` (current username, matching `BaseEntity.createBy`) |

### Examples

```java
// 1. Joined department entity (built-in reference: UserQueryCriteria)
@Data
@DataScope(
        permission = DataScopePermissions.USER_LIST,
        deptJoin = "dept",
        deptField = "id",
        userField = "id",
        selfMatch = DataScope.SelfMatchType.USER_ID
)
public class UserQueryCriteria implements Serializable {
    // Query fields omitted
}

// 2. Standard business table (stores deptId and BaseEntity.createBy directly)
@Data
@DataScope(
        permission = "order:list",
        deptField = "deptId",
        userField = "createBy",
        selfMatch = DataScope.SelfMatchType.USERNAME
)
public class OrderQueryCriteria implements Serializable {
    // Query fields omitted
}
```

## MyBatis-Plus Edition: Declarative `@DataScope` Interceptor

In the MyBatis-Plus edition, place `vip.eladmin.common.annotation.DataScope` on a Mapper interface or method. `vip.eladmin.common.config.mybatis.AnnotationDataPermissionInterceptor` automatically injects the data scope predicates before SQL execution.

::: tip Performance Note
The interceptor includes a `DataScopeMetadataCache` whitelist: **SQL statements without `@DataScope` are skipped immediately without invoking JSqlParser**, adding zero parsing overhead to ordinary queries.
:::

### Annotation Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `permission` | Required | Action permission code for the query, e.g. `"user:list"` or `"order:list"` |
| `tableName` | `""` | Target table name (recommended for multi-table joins or derived subqueries, e.g. `"sys_user"`) |
| `deptAlias` | `""` | Table alias owning the department column (leave empty for single-table queries without an alias; e.g. `"u"` for joins) |
| `deptColumn` | `"dept_id"` | Department ID column name (leave empty to omit department filtering) |
| `userAlias` | `""` | Table alias owning the owner column (reuses `deptAlias` when left empty) |
| `userColumn` | `"create_by"` | Owner column name (e.g. `"user_id"` on the user table; leave empty to disable `SELF` matching) |
| `selfMatch` | `USERNAME` | `SELF` matching mode: `USERNAME` (matches `create_by`) or `USER_ID` (matches `user_id` / `owner_id`) |

### Examples

```java
// 1. Built-in reference: UserMapper (multi-table join + USER_ID matching)
@DataScope(
        permission = DataScopePermissions.USER_LIST,
        tableName = "sys_user",
        deptAlias = "u",
        deptColumn = "dept_id",
        userAlias = "u",
        userColumn = "user_id",
        selfMatch = DataScope.SelfMatchType.USER_ID
)
IPage<User> findAll(@Param("criteria") UserQueryCriteria criteria, Page<Object> page);

// 2. Single business table (defaults to dept_id + create_by + USERNAME)
@DataScope(permission = "order:list")
List<Order> selectOrderList(@Param("criteria") OrderQueryCriteria criteria);
```

## Temporarily Bypassing Data Permissions

When scheduled jobs, login initialization, or internal system statistics need to skip `@DataScope` filtering on the current thread, use `vip.eladmin.common.model.DataScopeContextHolder` (supports nesting and automatically clears the `ThreadLocal`):

```java
List<User> allUsers = DataScopeContextHolder.runIgnore(() -> userService.queryAll(criteria));
```

In the MyBatis-Plus edition, Mapper methods can also use MyBatis-Plus's native `@InterceptorIgnore(dataPermission = "true")` to skip interception.

## Source References

- Authorization service: `vip.eladmin.system.service.AuthorizationService` / `AuthorizationServiceImpl` in `eladmin-system` (permission constants in `DataScopePermissions`)
- Shared data permission contracts: `vip.eladmin.common.api.DataScopeProvider`, `vip.eladmin.common.model.ActionDataScope`, `vip.eladmin.common.model.DataScopeContextHolder` in `eladmin-common`
- JPA integration: `vip.eladmin.common.utils.QueryHelp`, `UserQueryCriteria`, `DeptServiceImpl`
- MyBatis-Plus integration: `vip.eladmin.common.config.mybatis.AnnotationDataPermissionInterceptor`, `UserMapper`, `DeptServiceImpl`
