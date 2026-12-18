---
title: 代码生成
---

# 代码生成

## 简介

ELADMIN 内置了可视化代码生成器（位于 `eladmin-modules/eladmin-gen`，模块 `eladmin-gen`；JPA v2.9 / MP v1.3 及之前版本为独立模块 `eladmin-generator`），只需在数据库中设计好数据表，即可一键预览、直接写入工程目录或打包下载完整的前后端 CRUD 代码（含前端 `@crud/crud` 页面、API 模块及后端 Controller / Service / 持久层），可省去约 80% 的重复样板工作。

::: warning 生产环境务必关闭
代码生成支持直接向服务器目录写文件并读取数据库元信息，**生产环境（`application-prod.yml`）务必保持 `generator.enabled: false`**，仅在本地开发阶段启用。
:::

## 表结构设计建议

建表时遵循以下习惯，生成后的前后端代码几乎无需手工改写：

1. **主键清晰**：支持自增整型（`BIGINT`）或字符串主键，并添加明确的 `PRIMARY KEY`；
2. **字段约束完整**：合理设置 `NOT NULL`，生成器会自动为前端表单与后端实体生成必填校验规则；
3. **写好表注释与列注释**：前端表格列头、表单标签与后端 `@ApiModelProperty` 均直接取自字段注释；
4. **复用审计字段**：建议按 `BaseEntity` 约定保留 `create_by`、`update_by`、`create_time`、`update_time`。

进入「系统工具 → 代码生成」即可看到当前数据库的所有表。列表展示每张表的**配置状态**（`已配置`、`已配置(覆盖)` 或 `默认`），新建表可直接点「预览」或「下载」使用默认配置，需要定制查询条件、字典绑定或字段显隐时再点「配置」；当环境关闭 `generator.enabled` 时，「生成」按钮会自动禁用并提示使用预览或下载。

![代码生成列表与批量下载](/images/2026/gen-list.png)

## 配置与生成步骤

### 1. 配置字段信息

点击操作列的「配置」，在「字段配置」标签页可逐列定制，首次同步时会自动隐藏自增主键和常见审计字段（`create_by`、`update_by`、`create_time`、`update_time`）的表单展示，并按列类型默认推断输入框、文本域或日期组件：

![字段配置](/images/2026/gen-config-columns.png)

- **主键标识与批量勾选**：主键列自动展示 `PK` 标识，**必填 / 列表 / 表单**表头支持一键全选与反选；
- **列表**：勾选后在前端 `<el-table>` 中展示（前端模板已自动附带跨页连续递增的「序号」列与悬停省略提示）；
- **表单**：勾选后生成到新增/编辑弹窗表单中，可选择表单类型（文本框、文本域、单选、下拉、日期等）；
- **查询方式**：按需选择 `=`、`!=`、`>=`、`<=`、`Like`、`NotNull`、`BetWeen` 等生成对应查询条件（关联字典字段会自动生成下拉筛选，区间字段自动导入 `DateRangePicker`）；
- **日期注解**：可配置自动创建时间 / 更新时间（JPA 版特有）；
- **数据字典**：绑定系统字典编码，自动在前端生成 `dicts: [...]` 选项与列表标签回显。

### 2. 配置生成参数

在「生成配置」标签页中设置作者、模块名称（可下拉选择后台扫描到的 Maven 模块或手动输入，如 `eladmin-modules/eladmin-biz` 或 `eladmin-system`）、包路径（如 `vip.eladmin.biz`）、前端代码路径、接口名称以及是否覆盖已有文件，表单下方会实时展示**目标输出路径预览**：

![生成配置](/images/2026/gen-config-form.png)

### 3. 预览、生成与批量下载

- **预览**：在列表操作列或配置页顶部点击「预览」，可按文件标签页实时查看生成的前后端代码与菜单权限脚本（支持 Java / XML / JS / Vue / SQL 多语言语法高亮、目标路径展示及一键复制）；
- **保存并生成**：配置页点击「保存并生成」会先校验生成配置，再依次保存生成配置、保存字段配置并写入本地前后端工程目录（若开启覆盖模式会再次弹出确认）；
- **单表 / 批量下载**：操作列或配置页「下载」导出单表压缩包；列表勾选多张表（支持跨页保持勾选）后点击顶部「批量下载」即可一次性导出合并 ZIP。

![代码生成预览](/images/2026/gen-preview.png)

## 生成产物与自定义模板

代码生成器基于 **Freemarker** 模板驱动，模板存放在 `eladmin-modules/eladmin-gen/src/main/resources/template/` 下（旧版位于 `eladmin-generator/src/main/resources/template/`），二次开发团队可直接修改这些 `.ftl` 模板统一编码规范：

```text
eladmin-modules/eladmin-gen/src/main/resources/template/
├── admin/                        # 后端模板
│   ├── Controller.ftl            # REST 接口与权限注解
│   ├── Entity.ftl                # 实体类
│   ├── QueryCriteria.ftl         # 查询条件类
│   ├── Service.ftl               # Service 接口
│   ├── ServiceImpl.ftl           # Service 实现
│   ├── Repository.ftl / Dto.ftl / Mapper.ftl   # JPA 版特有（JPA Repository + MapStruct DTO）
│   └── Mapper.ftl / Mapper-xml.ftl             # MyBatis-Plus 版特有（Mapper 接口 + XML）
├── front/                        # 前端模板
│   ├── api.ftl                   # src/api/ 接口文件
│   └── index.ftl                 # 基于 @crud/crud 的完整管理页
└── sql/                          # 初始化脚本模板（仅出现在预览与下载 ZIP，不直接写入本地源码）
    └── menu.sql.ftl              # 菜单与 list/add/edit/del 按钮权限 SQL
```

## 生成后的收尾步骤

代码放入前后端工程后，只需在后台补充菜单即可使用：

1. **导入菜单与按钮权限**：可以直接复制预览中的 `menu.sql`（或解压下载包中的 `sql/<实体>_menu.sql`），将 `@parent_id` 替换为目标父级菜单 ID 后执行，或在「系统管理 → 菜单管理」手动新增菜单与 `list/add/edit/del` 按钮权限（对应后端预置的 `@PreAuthorize("@el.check('<实体>:list/add/edit/del')")`）；
2. **角色授权与刷新缓存**：在「系统管理 → 角色管理」中勾选新菜单与按钮权限并保存，重新登录即可生效。
