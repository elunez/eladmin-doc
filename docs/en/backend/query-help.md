---
title: Generic Query
---

# Generic Query

ELADMIN ships two backend editions: **Spring Data JPA** and **MyBatis-Plus**. The JPA edition provides annotation-driven dynamic queries via `@Query` and `QueryHelp`, while the MyBatis-Plus edition uses native `LambdaQueryWrapper` or Mapper XML. Both approaches are covered below.

## 1. JPA Edition: Annotation-Driven Queries (`@Query` + `QueryHelp`)

Implemented in `eladmin-common` (`vip.eladmin.common.annotation.Query` and `vip.eladmin.common.utils.QueryHelp`). Instead of manually assembling verbose `Specification` predicates, annotate fields on your query criteria class (`*QueryCriteria`) with `@Query`:

- **Simple predicates**: `EQUAL` (default), `NOT_EQUAL`, `GREATER_THAN` (`>=`), `LESS_THAN` (`<=`), `LESS_THAN_NQ` (`<`), `INNER_LIKE` (`%val%`), `LEFT_LIKE` (`%val`), `RIGHT_LIKE` (`val%`), `blurry` (multi-field `LIKE` with `OR`), `BETWEEN`, `NOT_NULL`, `IS_NULL`, `FIND_IN_SET`.
- **Collection and join predicates**: `IN`, `NOT_IN`, and `LEFT` / `RIGHT` / `INNER` joins (including nested `a>b` paths).

### `@Query` Annotation Attributes

| Attribute | Description | Default |
| --- | --- | --- |
| `propName` | Target property name on the entity; omit when it matches the criteria field name | `""` |
| `type` | Query operator (see `Query.Type` enum) | `Query.Type.EQUAL` |
| `blurry` | Multi-field fuzzy search; comma-separated entity property names (string fields only) | `""` |
| `joinName` | Associated entity property name; supports `>` for multi-level joins (e.g. `"dept>company"`) | `""` |
| `join` | Join type: `LEFT`, `RIGHT`, or `INNER` | `Query.Join.LEFT` |

### 1. Define a `QueryCriteria` Class

```java
@Data
public class DemoQueryCriteria {

    // Equals (default EQUAL)
    @Query
    private String status;

    // Not equals
    @Query(type = Query.Type.NOT_EQUAL)
    private String excludeCode;

    // Contains (%keyword%)
    @Query(type = Query.Type.INNER_LIKE)
    private String name;

    // Left like / Right like
    @Query(type = Query.Type.LEFT_LIKE)
    private String suffix;
    @Query(type = Query.Type.RIGHT_LIKE)
    private String prefix;

    // Multi-field fuzzy search (joined with OR across name / code / remark)
    @Query(blurry = "name,code,remark")
    private String blurry;

    // Greater than or equal / Less than or equal
    @Query(type = Query.Type.GREATER_THAN, propName = "createTime")
    private Timestamp startTime;
    @Query(type = Query.Type.LESS_THAN, propName = "createTime")
    private Timestamp endTime;

    // Range query (frontend DateRangePicker passes a 2-element start/end timestamp list)
    @Query(type = Query.Type.BETWEEN)
    private List<Timestamp> createTime;

    // IN / NOT_IN collection queries
    @Query(type = Query.Type.IN)
    private Set<Long> deptIds;
    @Query(type = Query.Type.NOT_IN)
    private Set<Long> excludeIds;

    // Not-null check (adds IS NOT NULL when true)
    @Query(type = Query.Type.NOT_NULL)
    private Boolean hasEmail;

    // MySQL FIND_IN_SET(?, tags)
    @Query(type = Query.Type.FIND_IN_SET)
    private String tags;

    // Left join: entity property dept -> joined entity field name
    @Query(joinName = "dept", propName = "name")
    private String deptName;

    // Multi-level join: user.dept.parent.id
    @Query(joinName = "dept>parent", propName = "id", join = Query.Join.LEFT)
    private Long parentDeptId;
}
```

For example, the built-in `DictDetailQueryCriteria` joins the parent dictionary table by `name`:

```java
@Data
public class DictDetailQueryCriteria {
    // joinName matches private Dict dict in DictDetail
    // propName matches private String name in Dict
    @Query(propName = "name", joinName = "dict")
    private String dictName;
}
```

### 2. Returning Paginated Results from Controller and Service

```java
// Controller: restrict sortable fields with @AllowedSortFields
@GetMapping
@PreAuthorize("@el.check('demo:list')")
public ResponseEntity<PageResult<DemoDto>> query(
        DemoQueryCriteria criteria,
        @AllowedSortFields({"id", "createTime", "name"}) Pageable pageable) {
    return new ResponseEntity<>(demoService.queryAll(criteria, pageable), HttpStatus.OK);
}

// ServiceImpl: build dynamic Predicate via QueryHelp and wrap with PageUtil.toPage
@Override
public PageResult<DemoDto> queryAll(DemoQueryCriteria criteria, Pageable pageable) {
    Page<Demo> page = demoRepository.findAll(
            (root, criteriaQuery, cb) -> QueryHelp.getPredicate(root, criteria, cb),
            pageable
    );
    return PageUtil.toPage(page.map(demoMapper::toDto));
}
```

::: tip `QueryHelp` Usage Notes
1. **Empty values ignored automatically**: When a criteria field is `null`, an empty string `""`, or an empty collection, `QueryHelp` skips it automatically — no manual null checks required.
2. **Avoid returning `Page<T>` directly**: Always convert with `PageUtil.toPage(...)` into `PageResult<T>` so it matches the frontend `@crud/crud` contract and avoids Redis cache deserialization failures.
3. **Deduplicating one-to-many joins**: If joining a `@OneToMany` or `@ManyToMany` collection via `joinName` produces duplicate rows, call `criteriaQuery.distinct(true)` inside the `Specification`, or switch to a subquery / custom JPQL.
:::

## 2. MyBatis-Plus Edition: Wrapper and Mapper XML

The MyBatis-Plus edition does not rely on `QueryHelp`. Use `LambdaQueryWrapper` for simple single-table queries (compile-time property checks, no hardcoded column names) and Mapper XML for complex multi-table joins. Always wrap `IPage<T>` with `PageUtil.toPage(IPage<T>)` to return `PageResult<T>`:

```java
// 1. Simple single-table query (LambdaQueryWrapper + MyBatis-Plus Page)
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

// 2. Complex join query (Mapper XML + Page<Object>, e.g. JobServiceImpl)
@Override
public PageResult<Job> queryAll(JobQueryCriteria criteria, Page<Object> page) {
    return PageUtil.toPage(jobMapper.findAll(criteria, page));
}
```
