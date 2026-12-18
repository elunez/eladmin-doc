---
title: 通用查询
---

# 通用查询

ELADMIN 提供 **Spring Data JPA** 与 **MyBatis-Plus** 两个后端版本：JPA 版内置了 `@Query` + `QueryHelp` 注解式动态查询封装；MyBatis-Plus 版直接使用原生的 `LambdaQueryWrapper` / Mapper XML 编写条件。本文分别给出两版的标准写法。

## 一、JPA 版：注解式动态查询（`@Query` + `QueryHelp`）

源码位于 `eladmin-common` 的 `vip.eladmin.common.annotation.Query` 与 `vip.eladmin.common.utils.QueryHelp`，无需手写繁琐的 `Specification` 拼接，只需在查询条件类（`*QueryCriteria`）字段上标注 `@Query` 即可：

- **简单查询**：`EQUAL`（默认）、`NOT_EQUAL`、`GREATER_THAN`（大于等于）、`LESS_THAN`（小于等于）、`LESS_THAN_NQ`（小于）、`INNER_LIKE`（全模糊）、`LEFT_LIKE`（左模糊）、`RIGHT_LIKE`（右模糊）、`blurry`（多字段模糊）、`BETWEEN`、`NOT_NULL`、`IS_NULL`、`FIND_IN_SET`；
- **集合与关联查询**：`IN`、`NOT_IN`，以及 `LEFT` / `RIGHT` / `INNER` 多表关联（支持 `a>b` 多级关联）。

### `@Query` 注解参数说明

| 字段名称 | 说明 | 默认值 |
| --- | --- | --- |
| `propName` | 对应实体类的属性名，与查询字段名相同时可省略 | `""` |
| `type` | 查询方式（见 `Query.Type` 枚举） | `Query.Type.EQUAL` |
| `blurry` | 多字段模糊查询，填写实体属性名并用英文逗号分隔（仅支持字符串字段） | `""` |
| `joinName` | 关联实体的属性名，支持 `>` 符号多级关联（如 `"dept>company"`） | `""` |
| `join` | 连接查询方式：`LEFT`、`RIGHT` 或 `INNER` | `Query.Join.LEFT` |

### 1. 定义查询条件类 `QueryCriteria`

```java
@Data
public class DemoQueryCriteria {

    // 等于（默认 EQUAL）
    @Query
    private String status;

    // 不等于
    @Query(type = Query.Type.NOT_EQUAL)
    private String excludeCode;

    // 全模糊（%keyword%）
    @Query(type = Query.Type.INNER_LIKE)
    private String name;

    // 左模糊 / 右模糊
    @Query(type = Query.Type.LEFT_LIKE)
    private String suffix;
    @Query(type = Query.Type.RIGHT_LIKE)
    private String prefix;

    // 多字段模糊查询（OR 连接，对应 name / code / remark）
    @Query(blurry = "name,code,remark")
    private String blurry;

    // 大于等于 / 小于等于
    @Query(type = Query.Type.GREATER_THAN, propName = "createTime")
    private Timestamp startTime;
    @Query(type = Query.Type.LESS_THAN, propName = "createTime")
    private Timestamp endTime;

    // 区间查询（前端 DateRangePicker 传入长度为 2 的起止时间列表）
    @Query(type = Query.Type.BETWEEN)
    private List<Timestamp> createTime;

    // IN / NOT_IN 集合查询
    @Query(type = Query.Type.IN)
    private Set<Long> deptIds;
    @Query(type = Query.Type.NOT_IN)
    private Set<Long> excludeIds;

    // 非空判断（为 true 时拼 IS NOT NULL）
    @Query(type = Query.Type.NOT_NULL)
    private Boolean hasEmail;

    // MySQL FIND_IN_SET(?, tags)
    @Query(type = Query.Type.FIND_IN_SET)
    private String tags;

    // 左关联查询：关联实体属性名 dept -> 关联实体字段 name
    @Query(joinName = "dept", propName = "name")
    private String deptName;

    // 多级关联查询：user.dept.parent.id
    @Query(joinName = "dept>parent", propName = "id", join = Query.Join.LEFT)
    private Long parentDeptId;
}
```

以系统内 `DictDetailQueryCriteria` 为例，关联查询父字典表的 `name`：

```java
@Data
public class DictDetailQueryCriteria {
    // joinName 对应 DictDetail 中的 private Dict dict;
    // propName 对应 Dict 中的 private String name;
    @Query(propName = "name", joinName = "dict")
    private String dictName;
}
```

### 2. Controller 与 Service 结合分页返回

```java
// Controller：配合 @AllowedSortFields 限制允许排序的字段
@GetMapping
@PreAuthorize("@el.check('demo:list')")
public ResponseEntity<PageResult<DemoDto>> query(
        DemoQueryCriteria criteria,
        @AllowedSortFields({"id", "createTime", "name"}) Pageable pageable) {
    return new ResponseEntity<>(demoService.queryAll(criteria, pageable), HttpStatus.OK);
}

// ServiceImpl：使用 QueryHelp 构建动态 Predicate，并经 PageUtil.toPage 返回标准 PageResult
@Override
public PageResult<DemoDto> queryAll(DemoQueryCriteria criteria, Pageable pageable) {
    Page<Demo> page = demoRepository.findAll(
            (root, criteriaQuery, cb) -> QueryHelp.getPredicate(root, criteria, cb),
            pageable
    );
    return PageUtil.toPage(page.map(demoMapper::toDto));
}
```

::: tip `QueryHelp` 使用注意
1. **自动忽略空值**：查询字段值为 `null`、空字符串 `""` 或空集合时，`QueryHelp` 会自动跳过该条件，无需手写判空；
2. **避免直接返回 `Page<T>`**：统一用 `PageUtil.toPage(...)` 转换为 `PageResult<T>`，既匹配前端 `@crud/crud` 结构，也防止 Redis 缓存反序列化报错；
3. **一对多关联去重**：若通过 `joinName` 关联 `@OneToMany` / `@ManyToMany` 集合并出现重复行，请在 `Specification` 中按需设置 `criteriaQuery.distinct(true)` 或改用子查询/自定义 JPQL。
:::

## 二、MyBatis-Plus 版：Wrapper 与 Mapper XML 对照

MyBatis-Plus 版不依赖 `QueryHelp`，简单单表条件推荐使用 `LambdaQueryWrapper`（编译期字段校验，避免硬编码列名），复杂多表关联则写在 Mapper XML 中，并统一由 `PageUtil.toPage(IPage<T>)` 返回 `PageResult<T>`：

```java
// 1. 简单单表条件（LambdaQueryWrapper + MyBatis-Plus Page）
@Override
public PageResult<Demo> queryAll(DemoQueryCriteria criteria, Page<Demo> page) {
    LambdaQueryWrapper<Demo> wrapper = Wrappers.<Demo>lambdaQuery()
            .like(StringUtils.isNotBlank(criteria.getName()), Demo::getName, criteria.getName())
            .eq(criteria.getEnabled() != null, Demo::getEnabled, criteria.getEnabled())
            .between(criteria.getCreateTime() != null && criteria.getCreateTime().size() >= 2,
                    Demo::getCreateTime,
                    criteria.getCreateTime() != null ? criteria.getCreateTime().get(0) : null,
                    criteria.getCreateTime() != null ? criteria.getCreateTime().get(1) : null)
            .orderByDesc(Demo::getId);
    return PageUtil.toPage(page(page, wrapper));
}

// 2. 复杂关联查询（Mapper XML + Page<Object>，如 JobServiceImpl）
@Override
public PageResult<Job> queryAll(JobQueryCriteria criteria, Page<Object> page) {
    return PageUtil.toPage(jobMapper.findAll(criteria, page));
}
```
