---
title: 数据权限
---

# 数据权限

## 数据权限模型

ELADMIN（JPA 与 MyBatis-Plus 两版）均采用基于**操作权限码 + 角色数据范围**的声明式数据权限模型：

- 每个角色配置一种数据范围，当一个用户拥有多个角色时，系统会**只聚合具备当前操作权限码（如 `user:list`、`order:list`）的角色**来计算可见范围，不同角色之间互不串权。
- 角色管理采用一站式配置（基础信息、唯一角色编码 `code`、数据范围、自定义部门、可分配角色白名单、菜单权限同弹窗维护），取代旧版的「角色级别 `level`」；内置超级管理员角色（`super_admin`）自动拥有 `ALL` 全部数据范围与全部角色分配权限，无需额外配置白名单；用户角色分配独立为 `user:assignRole`（`PUT /api/users/{id}/roles`）。

### 五种标准数据范围

定义位于 `vip.eladmin.common.enums.DataScopeEnum`：

| 范围编码 | 名称 | 说明 |
| --- | --- | --- |
| `ALL` | 全部 | 可访问全部业务数据，不受部门和本人限制 |
| `DEPT_AND_CHILD` | 本部门及以下 | 可访问当前用户所属部门及所有下级子部门的数据 |
| `DEPT` | 仅本部门 | 仅可访问当前用户所属部门的数据 |
| `CUSTOM` | 自定义部门 | 仅对明确勾选的部门生效（新增下级子部门不会自动扩大范围） |
| `SELF` | 仅本人 | 仅可访问与当前登录用户直接关联的数据（按用户 ID 或用户名匹配） |

![角色数据权限配置](/images/2026/role-datascope.png)

在用户管理中，角色的分配与编辑用户基本信息解耦，通过独立的「分配角色」入口按操作者角色白名单受控分配：

![独立分配用户角色](/images/2026/user-assign-role.png)

## JPA 版：声明式 `@DataScope`

在 JPA 版本中，`vip.eladmin.common.annotation.DataScope` 标注在 `QueryCriteria` 查询条件类上，由 `vip.eladmin.common.utils.QueryHelp` 自动追加数据权限过滤条件。

### 注解属性

| 属性 | 默认值 | 说明 |
| --- | --- | --- |
| `permission` | 必填 | 当前查询对应的操作权限码，如 `"user:list"`、`"order:list"` |
| `deptJoin` | `""` | 实体中关联部门的属性路径（支持 `"a>b"` 嵌套路径）；实体直接存 `deptId` 时留空 |
| `deptField` | `"deptId"` | 部门 ID 属性名（配合 `deptJoin` 时为关联实体字段如 `"id"`） |
| `userJoin` | `""` | `SELF` 匹配时的关联属性路径，主实体字段留空 |
| `userField` | `""` | `SELF` 匹配的属性名（如 `"id"`、`"userId"`、`"createBy"`），留空则不支持仅本人匹配 |
| `selfMatch` | `USER_ID` | `SELF` 匹配值类型：`USER_ID`（当前用户 ID）或 `USERNAME`（当前用户名，适配 `BaseEntity.createBy`） |

### 使用示例

```java
// 1. 关联部门实体（系统内置参考：UserQueryCriteria）
@Data
@DataScope(
        permission = DataScopePermissions.USER_LIST,
        deptJoin = "dept",
        deptField = "id",
        userField = "id",
        selfMatch = DataScope.SelfMatchType.USER_ID
)
public class UserQueryCriteria implements Serializable {
    // 查询字段略
}

// 2. 普通业务表（直接存 deptId 和 BaseEntity.createBy）
@Data
@DataScope(
        permission = "order:list",
        deptField = "deptId",
        userField = "createBy",
        selfMatch = DataScope.SelfMatchType.USERNAME
)
public class OrderQueryCriteria implements Serializable {
    // 查询字段略
}
```

## MyBatis-Plus 版：声明式 `@DataScope` 拦截器

在 MyBatis-Plus 版本中，`vip.eladmin.common.annotation.DataScope` 标注在 Mapper 接口或方法上，由 `vip.eladmin.common.config.mybatis.AnnotationDataPermissionInterceptor` 在 SQL 执行前自动注入数据范围条件。

::: tip 性能说明
拦截器内置 `DataScopeMetadataCache` 白名单判断：**未标注 `@DataScope` 的 SQL 会直接跳过，不触发 JSqlParser 解析**，对普通查询零额外解析开销。
:::

### 注解属性

| 属性 | 默认值 | 说明 |
| --- | --- | --- |
| `permission` | 必填 | 当前查询对应的操作权限码，如 `"user:list"`、`"order:list"` |
| `tableName` | `""` | 目标表名（多表联查或派生子查询时建议指定，如 `"sys_user"`） |
| `deptAlias` | `""` | 部门字段所属表别名（单表无别名留空，联表填如 `"u"`） |
| `deptColumn` | `"dept_id"` | 部门 ID 列名（留空表示不拼接部门过滤） |
| `userAlias` | `""` | 本人归属字段所属表别名（留空时自动复用 `deptAlias`） |
| `userColumn` | `"create_by"` | 本人归属字段列名（用户表等可改为 `"user_id"`；留空不支持 `SELF`） |
| `selfMatch` | `USERNAME` | `SELF` 匹配方式：`USERNAME`（适配 `create_by`）或 `USER_ID`（适配 `user_id` / `owner_id`） |

### 使用示例

```java
// 1. 系统内置参考：UserMapper（多表联查 + USER_ID 匹配）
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

// 2. 普通业务单表（默认 dept_id + create_by + USERNAME）
@DataScope(permission = "order:list")
List<Order> selectOrderList(@Param("criteria") OrderQueryCriteria criteria);
```

## 临时跳过数据权限

定时任务、登录初始化或系统内部统计等场景需要跳过当前线程的 `@DataScope` 过滤时，可使用 `vip.eladmin.common.model.DataScopeContextHolder`（支持嵌套调用，自动清理 `ThreadLocal`）：

```java
List<User> allUsers = DataScopeContextHolder.runIgnore(() -> userService.queryAll(criteria));
```

MyBatis-Plus 版的 Mapper 方法也可直接使用原生 `@InterceptorIgnore(dataPermission = "true")` 跳过拦截。

## 源码参考

- 权限解析服务：`eladmin-system` 模块 `vip.eladmin.system.service.AuthorizationService` / `AuthorizationServiceImpl`（权限码常量见 `DataScopePermissions`）
- 公共数据权限定义：`eladmin-common` 模块 `vip.eladmin.common.api.DataScopeProvider`、`vip.eladmin.common.model.ActionDataScope`、`vip.eladmin.common.model.DataScopeContextHolder`
- JPA 生效位置：`vip.eladmin.common.utils.QueryHelp`、`UserQueryCriteria`、`DeptServiceImpl`
- MP 生效位置：`vip.eladmin.common.config.mybatis.AnnotationDataPermissionInterceptor`、`UserMapper`、`DeptServiceImpl`
