---
title: Coding Conventions
---

# Coding Conventions

Following a unified set of **base classes, grouped parameter validation, pagination wrappers, and Excel export conventions** when adding endpoints ensures seamless integration with the frontend generic CRUD framework (`@crud/crud`). This page provides examples for both the **JPA edition** and the **MyBatis-Plus edition**.

## 1. Base Classes and Automatic Audit Fields

Shared base classes live in `eladmin-common` under `vip.eladmin.common.base`:

- **`BaseEntity`**: Provides four standard audit fields (`createBy`, `updateBy`, `createTime`, `updateTime`) along with marker interfaces `BaseEntity.Create` and `BaseEntity.Update` for grouped validation.
- **`BaseDTO`** (JPA edition): DTO base class corresponding to `BaseEntity`.
- **`BaseMapper<D, E>`** (JPA edition): MapStruct-based bidirectional Entity ↔ DTO mapper interface (providing `toEntity`, `toDto`, and their `List` overloads).

### Audit Field Auto-Fill Comparison

| Edition | Implementation | Details |
| --- | --- | --- |
| **JPA edition** | `@EntityListeners(AuditingEntityListener.class)` + `vip.eladmin.common.config.AuditorConfig` + `@CreationTimestamp` / `@UpdateTimestamp` | Enable `@EnableJpaAuditing(auditorAwareRef = "auditorAware")` on the startup class. Automatically populates the current username (falling back to `System` when unauthenticated) and timestamps on insert/update. |
| **MyBatis-Plus edition** | `vip.eladmin.common.config.mybatis.MyMetaObjectHandler` implementing `MetaObjectHandler` + `@TableField(fill = FieldFill.INSERT / INSERT_UPDATE)` | Automatically fills all four audit fields via `strictInsertFill` / `strictUpdateFill`, likewise falling back to `System` when unauthenticated. |

```java
// Business entity extending BaseEntity (JPA edition example)
@Entity
@Getter
@Setter
@Table(name = "biz_order")
public class Order extends BaseEntity implements Serializable {

    @Id
    @Column(name = "order_id")
    @NotNull(groups = Update.class)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Order number cannot be blank")
    private String orderNo;
}
```

## 2. Parameter Validation and Validation Groups

Controllers use Spring `@Validated` with JSR-303 annotations (`@NotNull`, `@NotBlank`, `@Size`, `@Pattern`, etc.). Validation failures are intercepted automatically by `GlobalExceptionHandler` and returned as HTTP 400 errors.

Use `BaseEntity.Update` to distinguish create and update validation (for instance, requiring `id` on update while rejecting client-supplied `id` on create):

```java
@Log("Create job")
@Operation(summary = "Create job")
@PostMapping
@PreAuthorize("@el.check('job:add')")
public ResponseEntity<Object> createJob(@Validated @RequestBody Job resources) {
    if (resources.getId() != null) {
        throw new BadRequestException("A new job cannot already have an ID");
    }
    jobService.create(resources);
    return new ResponseEntity<>(HttpStatus.CREATED);
}

@Log("Update job")
@Operation(summary = "Update job")
@PutMapping
@PreAuthorize("@el.check('job:edit')")
public ResponseEntity<Object> updateJob(@Validated(Job.Update.class) @RequestBody Job resources) {
    jobService.update(resources);
    return new ResponseEntity<>(HttpStatus.NO_CONTENT);
}
```

::: tip Common Service-Layer State Checks
- Throw `EntityExistException` on unique-key conflicts, or catch `DuplicateKeyException` and convert it to `BadRequestException`.
- Throw `BadRequestException` when a record does not exist, or (JPA edition) call `ValidationUtil.isNull(entity.getId(), "Job", "id", id)`.
- Delete endpoints accept `@RequestBody Set<Long> ids` uniformly to support both single-row and batch deletion from the frontend.
:::

## 3. Unified Pagination Response (`PageResult<T>`)

The frontend `@crud/crud` expects `content` (items on the current page) and `totalElements` (total count) in the response body. Always wrap paginated results with `vip.eladmin.common.model.PageResult<T>` and `vip.eladmin.common.utils.PageUtil.toPage(...)`. **Do not return Spring `Page` or MyBatis-Plus `IPage` directly** (this also avoids Redis cache deserialization errors).

### JPA Edition (0-based page index)

```java
// Controller: restrict sortable columns with @AllowedSortFields
@GetMapping
@PreAuthorize("@el.check('job:list')")
public ResponseEntity<PageResult<JobDto>> queryJob(
        JobQueryCriteria criteria,
        @AllowedSortFields({"id", "createTime", "updateTime", "name", "jobSort", "enabled"})
        Pageable pageable) {
    return new ResponseEntity<>(jobService.queryAll(criteria, pageable), HttpStatus.OK);
}

// ServiceImpl
@Override
public PageResult<JobDto> queryAll(JobQueryCriteria criteria, Pageable pageable) {
    Page<Job> page = jobRepository.findAll(
            (root, query, cb) -> QueryHelp.getPredicate(root, criteria, cb),
            pageable
    );
    return PageUtil.toPage(page.map(jobMapper::toDto));
}
```

### MyBatis-Plus Edition (1-based page index)

```java
// Controller
@GetMapping
@PreAuthorize("@el.check('job:list')")
public ResponseEntity<PageResult<Job>> queryJob(JobQueryCriteria criteria, Page<Object> page) {
    return new ResponseEntity<>(jobService.queryAll(criteria, page), HttpStatus.OK);
}

// ServiceImpl
@Override
public PageResult<Job> queryAll(JobQueryCriteria criteria, Page<Object> page) {
    return PageUtil.toPage(jobMapper.findAll(criteria, page));
}
```

When manually paginating an in-memory list, call `PageUtil.paging(page, size, list)` together with `PageUtil.toPage(subList, list.size())`.

## 4. Generic Excel Export and Import (`ExcelUtil` / Apache Fesod)

`ExcelUtil` wraps **Apache Fesod (formerly FastExcel, `org.apache.fesod:fesod-sheet`)** globally. The frontend toolbar **Export** button sends `GET <url>/download` with the current query parameters. Define an export view object annotated with `@ExcelProperty` (`*ExportVo`; DTOs/entities created by the code generator already include these annotations), convert your data, and stream it out with `ExcelUtil.exportExcel(...)`:

```java
// 1. Define the export view object (under each module's model.resp package)
@Data
@ExcelIgnoreUnannotated
public class JobExportVo {

    @ExcelProperty("Job Name")
    private String name;

    @ExcelProperty("Job Code")
    private String jobCode;

    @ExcelProperty("Status")
    private String enabled;

    @ExcelProperty("Created At")
    @DateTimeFormat("yyyy-MM-dd HH:mm:ss")
    private Timestamp createTime;
}

// 2. Controller
@Operation(summary = "Export job data")
@GetMapping(value = "/download")
@PreAuthorize("@el.check('job:list')")
public void exportJob(HttpServletResponse response, JobQueryCriteria criteria) throws IOException {
    jobService.download(jobService.queryAll(criteria), response);
}

// 3. ServiceImpl
@Override
public void download(List<JobDto> jobDtos, HttpServletResponse response) throws IOException {
    List<JobExportVo> list = new ArrayList<>();
    for (JobDto jobDTO : jobDtos) {
        JobExportVo vo = new JobExportVo();
        vo.setName(jobDTO.getName());
        vo.setJobCode(jobDTO.getJobCode());
        vo.setEnabled(Boolean.TRUE.equals(jobDTO.getEnabled()) ? "Enabled" : "Disabled");
        vo.setCreateTime(jobDTO.getCreateTime());
        list.add(vo);
    }
    ExcelUtil.exportExcel(list, JobExportVo.class, response);
}
```

For importing Excel files, reuse `ExcelUtil.readExcel(...)`:
- Small to medium files: `List<JobImportVo> rows = ExcelUtil.readExcel(multipartFile, JobImportVo.class);`
- Large files (streaming in batches): `ExcelUtil.readExcel(multipartFile, JobImportVo.class, batch -> saveBatch(batch), 200);`

::: tip Built-in Security & Performance Features
- `ExcelUtil` streams directly to `HttpServletResponse` via Apache Fesod (formerly FastExcel) without writing temporary files to disk, lowering memory overhead and eliminating temp-file cleanup risks.
- Globally registers bidirectional `Timestamp` / `Date` text converters (supporting `@DateTimeFormat`, outputting `yyyy-MM-dd HH:mm:ss` by default to prevent `####` overflow), clean light-gray headers with zebra striping, frozen header row, auto-sized column widths with CJK/Latin padding, and a formula-injection guard (automatically escaping strings starting with `=`, `+`, `-`, `@`, `\t`, or `\r` via `FileUtil.sanitizeCellValue(...)`, OWASP CWE-1236).
- The legacy `FileUtil.downloadExcel(List<Map<String, Object>>, HttpServletResponse)` remains as a `@Deprecated` compatibility bridge (delegating to `ExcelUtil.exportDynamicExcel`). Use `ExcelUtil.exportExcel` with strongly typed models for all new development.
:::
