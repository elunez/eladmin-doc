---
title: 开发规范
---

# 开发规范

在 ELADMIN 中新增业务接口时，遵循统一的**基类继承、参数分组校验、分页封装与 Excel 导出规范**，就能与前端通用 CRUD 框架（`@crud/crud`）无缝对接。本文同时给出 **JPA 版** 与 **MyBatis-Plus 版** 的对应写法。

## 1. 公共基类与审计字段自动填充

公共基类位于 `eladmin-common` 的 `vip.eladmin.common.base` 包下：

- **`BaseEntity`**：内置 4 个标准审计字段 `createBy`、`updateBy`、`createTime`、`updateTime`，以及用于分组校验的内部标记接口 `BaseEntity.Create` 与 `BaseEntity.Update`；
- **`BaseDTO`**（JPA 版）：与 `BaseEntity` 对应的 DTO 基类；
- **`BaseMapper<D, E>`**（JPA 版）：基于 MapStruct 的 Entity ↔ DTO 双向映射基类（提供 `toEntity`、`toDto` 及其 List 重载）。

### 审计字段自动填充机制对比

| 版本 | 实现方式 | 说明 |
| --- | --- | --- |
| **JPA 版** | `@EntityListeners(AuditingEntityListener.class)` + `vip.eladmin.common.config.AuditorConfig` + `@CreationTimestamp` / `@UpdateTimestamp` | 启动类开启 `@EnableJpaAuditing(auditorAwareRef = "auditorAware")`，新增/修改实体时自动写入当前登录用户名（无登录态时回退为 `System`）与时间戳。 |
| **MyBatis-Plus 版** | `vip.eladmin.common.config.mybatis.MyMetaObjectHandler` 实现 `MetaObjectHandler` + 字段 `@TableField(fill = FieldFill.INSERT / INSERT_UPDATE)` | 通过 `strictInsertFill` / `strictUpdateFill` 自动填充 4 个审计字段，无登录态时同样回退为 `System`。 |

```java
// 业务实体继承 BaseEntity（以 JPA 版为例）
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

    @NotBlank(message = "订单编号不能为空")
    private String orderNo;
}
```

## 2. 参数校验与分组校验

Controller 统一使用 Spring `@Validated` 配合 JSR-303 注解（`@NotNull`、`@NotBlank`、`@Size`、`@Pattern` 等），校验失败会由 `GlobalExceptionHandler` 自动拦截并返回 400 错误提示。

推荐利用 `BaseEntity.Update` 区分新增与修改校验（例如更新时必须携带主键 `id`，而新增时禁止前端传入 `id`）：

```java
@Log("新增岗位")
@Operation(summary = "新增岗位")
@PostMapping
@PreAuthorize("@el.check('job:add')")
public ResponseEntity<Object> createJob(@Validated @RequestBody Job resources) {
    if (resources.getId() != null) {
        throw new BadRequestException("新增岗位不能包含 ID");
    }
    jobService.create(resources);
    return new ResponseEntity<>(HttpStatus.CREATED);
}

@Log("修改岗位")
@Operation(summary = "修改岗位")
@PutMapping
@PreAuthorize("@el.check('job:edit')")
public ResponseEntity<Object> updateJob(@Validated(Job.Update.class) @RequestBody Job resources) {
    jobService.update(resources);
    return new ResponseEntity<>(HttpStatus.NO_CONTENT);
}
```

::: tip Service 层常用状态校验
- 唯一键冲突抛出 `EntityExistException` 或捕获 `DuplicateKeyException` 转 `BadRequestException`；
- 记录不存在时抛出 `BadRequestException` 或（JPA 版）调用 `ValidationUtil.isNull(entity.getId(), "岗位", "id", id)`；
- 删除接口统一接收 `@RequestBody Set<Long> ids`，兼容前端单删与多选批量删除。
:::

## 3. 统一分页返回（`PageResult<T>`）

前端 `@crud/crud` 固定读取响应体中的 `content`（当前页列表）和 `totalElements`（总条数），后端统一使用 `vip.eladmin.common.model.PageResult<T>` 与 `vip.eladmin.common.utils.PageUtil.toPage(...)` 封装，**不要直接返回 Spring `Page` 或 MyBatis-Plus `IPage` 对象**（也可避免 Redis 缓存反序列化异常）。

### JPA 版写法（页码从 `0` 开始）

```java
// Controller：配合 @AllowedSortFields 限制可排序字段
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

### MyBatis-Plus 版写法（页码从 `1` 开始）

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

对于已查出的内存列表需要手动分页时，可调用 `PageUtil.paging(page, size, list)` 再配合 `PageUtil.toPage(subList, list.size())` 返回。

## 4. 通用 Excel 导出与导入（`ExcelUtil` / Apache Fesod）

项目全局基于 **Apache Fesod（原 FastExcel，`org.apache.fesod:fesod-sheet`）** 封装了 `ExcelUtil`。前端工具栏「导出」按钮默认请求 `GET <url>/download` 并携带当前查询条件，后端按约定定义带 `@ExcelProperty` 注解的导出视图对象（`*ExportVo`，代码生成器生成的 DTO/实体已自带注解），转换后交给 `ExcelUtil.exportExcel(...)` 流式写出即可：

```java
// 1. 定义导出视图对象（统一放在各业务模块的 model.resp 包下）
@Data
@ExcelIgnoreUnannotated
public class JobExportVo {

    @ExcelProperty("岗位名称")
    private String name;

    @ExcelProperty("岗位编码")
    private String jobCode;

    @ExcelProperty("岗位状态")
    private String enabled;

    @ExcelProperty("创建日期")
    @DateTimeFormat("yyyy-MM-dd HH:mm:ss")
    private Timestamp createTime;
}

// 2. Controller
@Operation(summary = "导出岗位数据")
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
        vo.setEnabled(Boolean.TRUE.equals(jobDTO.getEnabled()) ? "启用" : "停用");
        vo.setCreateTime(jobDTO.getCreateTime());
        list.add(vo);
    }
    ExcelUtil.exportExcel(list, JobExportVo.class, response);
}
```

如需业务导入 Excel，可直接复用 `ExcelUtil.readExcel(...)`：
- 中小体量导入：`List<JobImportVo> rows = ExcelUtil.readExcel(multipartFile, JobImportVo.class);`
- 大文件流式分批导入：`ExcelUtil.readExcel(multipartFile, JobImportVo.class, batch -> saveBatch(batch), 200);`

::: tip 内置安全与性能特性
- `ExcelUtil` 基于 Apache Fesod（原 FastExcel）流式直写 `HttpServletResponse`，不再落盘临时文件，内存占用更低且无临时文件清理隐患；
- 全局注册了 `Timestamp` / `Date` 文本双向转换器（支持 `@DateTimeFormat`，统一按 `yyyy-MM-dd HH:mm:ss` 输出并避免 `####` 溢出）、清爽浅灰表头与斑马纹表格样式、首行表头冻结、中英文留白自适应列宽，以及单元格公式注入防护处理器（自动对以 `=`、`+`、`-`、`@`、`\t`、`\r` 开头的字符串执行 `FileUtil.sanitizeCellValue(...)` 转义，OWASP CWE-1236）；
- 原 `FileUtil.downloadExcel(List<Map<String, Object>>, HttpServletResponse)` 仍保留为 `@Deprecated` 兼容桥接（底层已委托给 `ExcelUtil.exportDynamicExcel`），新开发请统一使用 `ExcelUtil.exportExcel` 与强类型模型。
:::
