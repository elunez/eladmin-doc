---
title: CRUD 快速上手
---

# CRUD 快速上手

## 设计理念与整体架构

管理后台 80% 以上的页面都是「查询条件 + 工具栏 + 数据表格 + 分页 + 新增/编辑弹窗」。为了避免每个页面重复写一套分页状态、弹窗开关、loading 控制、删除翻页修正与导出逻辑，ELADMIN 在 `src/components/Crud/` 中内置了一套**面向页面解耦的 CRUD 框架**（已在 `vite.config.js` 中配置路径别名 `@crud`）。

它的核心思想非常简单：

1. **单一状态中心**：由 `CRUD(options)` 创建一个基于 Vue 3 `reactive()` 的页面级响应式实例（表格与组件实例引用通过 `markRaw()` 避免不必要的深代理）；
2. **多角色 Mixin 协作**：主页面、搜索栏、弹窗表单、分页器和工具栏按钮分别混入对应的 Mixin，在创建时通过 `lookupCrud()` 沿父组件链自动找到并注册到同一个 `crud` 实例，彼此**无需层层传递 props 和自定义事件**；
3. **生命周期钩子扩展**：所有定制逻辑（如回显转换、跨字段校验、提交前序列化）统一通过 `CRUD.HOOK` 挂载在对应组件的 `methods` 上，无需修改框架源码。

![ELADMIN 前端 CRUD 核心架构与数据流](/images/2026/crud-architecture.svg)

## 五大 Mixin 角色分工

从 `@crud/crud` 中可以按需导入默认对象 `CRUD` 和 5 个 Mixin：

```js
import CRUD, { presenter, header, form, pagination, crud } from '@crud/crud'
```

| Mixin | 注册角色 | 注入的响应式数据 | 职责与说明 |
| --- | --- | --- | --- |
| `presenter()` | `presenter` | `crud` | 挂载在**主列表页面**。读取组件 `cruds()` 创建实例；`created` 时若 `queryOnPresenterCreated` 为 `true` 自动调用 `toQuery()`；`mounted` 时调用 `crud.attchTable()` 绑定 `this.$refs.table`。 |
| `header()` | `header` | `crud`、`query` | 挂载在**搜索栏**（可单独拆为 `module/header.vue`，也可直接混入主页面），模板中直接 `v-model="query.xxx"` 绑定查询条件。 |
| `form(defaultForm)` | `form` | `crud`、`form` | 挂载在**新增/编辑弹窗表单**（可拆为 `module/form.vue` 或混入主页面）。`defaultForm` 支持普通对象，也支持工厂函数 `function() { return { ... } }`（适合需要动态读取 `this` 属性的场景）。 |
| `pagination()` | `pagination` | `crud`、`page` | 供内置 `Pagination.vue` 使用，自动同步 `page.page`、`page.size`、`page.total`。 |
| `crud(options)` | `custom` | `crud` | 供 `CRUD.operation`、`RR.operation`、`UD.operation` 及任意自定义子组件使用，通过父链查找共享 `crud` 实例。 |

::: tip 单文件还是多文件？
- **简单/中等页面**（如代码生成、部门管理）：直接在 `index.vue` 中同时混入 `mixins: [presenter(), header(), form(defaultForm), crud()]`，一个文件搞定；
- **字段较多的复杂页面**（如岗位管理 `src/views/system/job/`、用户管理）：主页面只混入 `presenter()`，把搜索区拆到 `module/header.vue`（混入 `header()`），把弹窗表单拆到 `module/form.vue`（混入 `form(defaultForm)`），代码清晰且零 props 透传。
:::

## 后端接口契约（`src/api/`）

CRUD 框架将接口分为两类：

1. **列表查询与 Excel 导出（框架内置处理）**：无需手写 API 方法，框架直接调用 `src/api/data.js` 中的：
   - `initData(crud.url, params)` → `GET <url>?...`（使用 `qs.stringify(params, { indices: false })` 序列化数组查询参数），要求后端返回 `{ content: [], totalElements: 0 }`；
   - `download(crud.url + '/download', params)` → `GET <url>/download?...`（`responseType: 'blob'`），下载成功后自动保存为 `<title>数据.xlsx`。
2. **新增、修改、删除（通过 `crudMethod` 传入）**：在 `src/api/xxx.js` 中导出标准的 `add`、`edit`、`del` 三个方法：

```js
// src/api/system/job.js
import request from '@/utils/request'

export function add(data) {
  return request({
    url: 'api/job',
    method: 'post',
    data
  })
}

export function edit(data) {
  return request({
    url: 'api/job',
    method: 'put',
    data
  })
}

// 注意：单条删除与批量删除统一传入主键数组 ids
export function del(ids) {
  return request({
    url: 'api/job',
    method: 'delete',
    data: ids
  })
}

export default { add, edit, del }
```

## 快速上手：两种标准写法

### 方式一：单文件完整模板（推荐新手 / 常规业务页）

下面是一个可直接复制使用的完整单文件 CRUD 页面（包含搜索栏、工具栏、表格、跨页连续序号、行操作列、分页器与新增/编辑弹窗）：

```vue
<template>
  <div class="app-container">
    <!-- 顶部查询与操作工具栏 -->
    <div class="head-container">
      <div v-if="crud.props.searchToggle">
        <el-input
          v-model="query.name"
          clearable
          size="small"
          placeholder="输入名称搜索"
          style="width: 200px;"
          class="filter-item"
          @keyup.enter="crud.toQuery"
        />
        <date-range-picker v-model="query.createTime" class="date-item" />
        <rrOperation />
      </div>
      <crudOperation :permission="permission" />
    </div>

    <!-- 新增 / 编辑表单弹窗 -->
    <el-dialog
      append-to-body
      :close-on-click-modal="false"
      :before-close="crud.cancelCU"
      :model-value="crud.status.cu > 0"
      :title="crud.status.title"
      width="500px"
    >
      <!-- 注意：el-form 的 ref 必须命名为 form -->
      <el-form ref="form" :model="form" :rules="rules" size="small" label-width="80px">
        <el-form-item label="名称" prop="name">
          <el-input v-model.trim="form.name" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model.number="form.sort" :min="0" :max="999" controls-position="right" style="width: 100%;" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button link @click="crud.cancelCU">取消</el-button>
          <el-button :loading="crud.status.cu === 2" type="primary" @click="crud.submitCU">确认</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 数据表格：注意 ref 必须命名为 table -->
    <el-table
      ref="table"
      v-loading="crud.loading"
      :data="crud.data"
      style="width: 100%;"
      @selection-change="crud.selectionChangeHandler"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column type="index" :index="crud.getRowIndex" label="序号" width="72" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="sort" label="排序" width="90" />
      <el-table-column prop="createTime" label="创建日期" width="165" />
      <el-table-column
        v-if="checkPer(['demo:edit', 'demo:del'])"
        label="操作"
        width="130px"
        align="center"
        fixed="right"
      >
        <template #default="scope">
          <udOperation :data="scope.row" :permission="permission" />
        </template>
      </el-table-column>
    </el-table>

    <!-- 底部分页 -->
    <pagination />
  </div>
</template>

<script>
import crudDemo from '@/api/demo'
import CRUD, { presenter, header, form, crud } from '@crud/crud'
import rrOperation from '@crud/RR.operation'
import crudOperation from '@crud/CRUD.operation'
import udOperation from '@crud/UD.operation'
import pagination from '@crud/Pagination'
import DateRangePicker from '@/components/DateRangePicker'

const defaultForm = { id: null, name: '', sort: 999 }

export default {
  name: 'Demo',
  components: { pagination, crudOperation, rrOperation, udOperation, DateRangePicker },
  mixins: [presenter(), header(), form(defaultForm), crud()],
  cruds() {
    return CRUD({
      title: '示例',
      url: 'api/demo',
      sort: ['sort,asc', 'id,desc'],
      crudMethod: { ...crudDemo }
    })
  },
  data() {
    return {
      // v3.0 / v2.0 超管默认放行，新页面可省略 'admin'；保留 'admin' 亦兼容旧版
      permission: {
        add: ['demo:add'],
        edit: ['demo:edit'],
        del: ['demo:del']
      },
      rules: {
        name: [{ required: true, message: '请输入名称', trigger: 'blur' }]
      }
    }
  }
}
</script>
```

### 方式二：多文件模块化拆分（以岗位管理为例）

当查询条件或表单项较多时，可按 `src/views/system/job/` 的目录组织拆分：

```text
src/views/system/job/
├── index.vue          # 仅混入 presenter()，负责表格与整体装配
└── module/
    ├── header.vue     # 仅混入 header()，负责搜索栏
    └── form.vue       # 仅混入 form(defaultForm)，负责新增/编辑弹窗
```

- **主文件 `index.vue`**：通过 `cruds()` 初始化实例，直接放置 `<eHeader />`、`<crudOperation />`、`<el-table ref="table">`、`<pagination />`、`<eForm />`；
- **搜索栏 `module/header.vue`**：混入 `mixins: [header()]` 后，模板内即可直接使用 `crud.props.searchToggle`、`query.name`、`crud.toQuery` 与 `<rrOperation />`；
- **弹窗表单 `module/form.vue`**：混入 `mixins: [form(defaultForm)]` 后，模板内即可直接使用 `crud.status.cu`、`crud.status.title`、`form.name`、`crud.cancelCU`、`crud.submitCU`。

## `CRUD(options)` 完整配置项

在 `cruds()` 中调用 `CRUD(options)` 时支持以下所有配置项：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `''` | 业务实体标题，用于弹窗标题（`新增<title>`/`编辑<title>`）和导出文件名（`<title>数据.xlsx`）。 |
| `url` | `String` | `''` | 列表查询接口路径（如 `'api/job'`），导出接口默认拼接为 `url + '/download'`。 |
| `crudMethod` | `Object` | `{ add, edit, del }` | 增、改、删接口实现对象，通常直接 `{ ...crudApi }` 传入。 |
| `idField` | `String` | `'id'` | 数据主键字段名。若后端主键不是 `id`（如 `pictureId`），必须设置此项，并同步检查 `sort` 与表格 `row-key`。 |
| `sort` | `String \| Array` | `['id,desc']` | **JPA 版专用**默认排序规则，支持单字段或多字段数组（如 `['jobSort,asc', 'id,desc']`）。若接口启用 `@AllowedSortFields` 须位于白名单内。 |
| `query` | `Object` | `{}` | 查询区默认条件。**建议将所有需要支持重置的搜索字段都在此处声明初始值**，`resetQuery()` 会据此还原。 |
| `params` | `Object` | `{}` | 附带在查询请求中的额外参数（不会受表单输入框直接绑定，但会被 `resetQuery()` 清空）。 |
| `optShow` | `Object` | `{ add: true, edit: true, del: true, download: true, reset: true }` | 控制 `CRUD.operation` 和 `RR.operation` 内置按钮的显示与隐藏。 |
| `queryOnPresenterCreated` | `Boolean` | `true` | `presenter` 创建完成后是否自动执行一次 `toQuery()`。抽屉/子表场景通常设为 `false`，打开时手动触发查询。 |
| `time` | `Number` | `0`（JPA）/ `50`（MP） | 列表请求结束后延迟关闭 `crud.loading` 的毫秒数，减少闪烁。 |
| `tag` | `String` | `'default'` | 实例标识。同一页面存在多个 CRUD 实例时用于区分，子组件配合 `crud-tag` 属性绑定。 |
| `msg` | `Object` | `{ submit: '提交成功', add: '新增成功', edit: '编辑成功', del: '删除成功' }` | 操作成功后的右上角通知文案，可按业务覆写。 |
| `debug` | `Boolean` | `false` | 设为 `true` 时会在控制台打印每次触发的 `callVmHook` 日志，排查钩子执行顺序非常方便。 |

::: tip JPA 版与 MyBatis-Plus 版的分页差异
两个后端版本在前端 `src/components/Crud/crud.js` 中已各自做好适配，页面代码写法完全一致，仅在底层查询参数上有两处差异：
- **JPA 版（`eladmin-jpa`）**：后端 Spring Data JPA 分页从 `0` 开始，因此 `getQueryParams()` 发送 `page: crud.page.page - 1` 并附带 `sort` 参数；
- **MyBatis-Plus 版（`eladmin-mp`）**：后端分页从 `1` 开始，因此 `getQueryParams()` 直接发送 `page: crud.page.page`，不包含默认 `sort` 字段。
- 无论哪个版本，使用 `crud.getRowIndex` 计算跨页连续行序号时都会自动从 `1` 开始连续递增：
  ```html
  <el-table-column type="index" :index="crud.getRowIndex" label="序号" width="72" />
  ```
:::

## `crud` 实例常用属性与方法速查

### 响应式状态属性

| 属性 | 说明 |
| --- | --- |
| `crud.data` | 当前页表格数据数组（来自后端 `data.content`） |
| `crud.loading` | 表格加载状态，直接绑定 `v-loading="crud.loading"` |
| `crud.selections` | 当前勾选的行数组（配合 `@selection-change="crud.selectionChangeHandler"`） |
| `crud.page` | 分页对象 `{ page, size, total }` |
| `crud.query` / `crud.params` | 搜索条件与附加查询参数 |
| `crud.form` | 当前新增/编辑表单对象 |
| `crud.status` | 弹窗状态机（`add`、`edit`、`cu`、`title`，详见下一篇） |
| `crud.dataStatus` | 按主键映射的行级状态 `{ [id]: { edit, delete } }` |
| `crud.downloadLoading` / `crud.delAllLoading` | 导出按钮与批量删除按钮的加载状态 |
| `crud.props` | 动态扩展属性容器（内置 `searchToggle`、`table` 等） |

::: warning 推荐通过 `crud.updateProp` 共享自定义扩展状态
需要跨组件共享自定义状态（而非直接往 `crud` 根对象挂载零散字段）时，请统一使用 `crud.updateProp(name, value)` 写入，并通过 `crud.props.name` 读取，保持实例结构清晰且跨组件响应式一致：
```js
this.crud.updateProp('extraVisible', true)
// 在子组件模板中直接使用：v-if="crud.props.extraVisible"
```
:::

### 核心方法一览

| 方法 | 作用 |
| --- | --- |
| `crud.toQuery()` | 重置页码到第 `1` 页并刷新列表（搜索框回车、筛选变更时调用） |
| `crud.refresh()` | 保持当前页码重新拉取列表（返回 `Promise`） |
| `crud.resetQuery(toQuery = true)` | 将 `query` 恢复为 `defaultQuery`、清空 `params`，默认自动执行 `toQuery()` |
| `crud.toAdd()` | 重置表单并打开新增弹窗 |
| `crud.toEdit(row)` | 深拷贝 `row` 填入表单并打开编辑弹窗 |
| `crud.cancelCU()` | 关闭弹窗、重置表单并清除校验提示 |
| `crud.submitCU()` | 校验 `ref="form"` 表单，通过后自动分支调用 `doAdd()` 或 `doEdit()` |
| `crud.doDelete(row \| rows)` | 执行单条或批量删除，自动处理删除末页最后一条时的页码回退（`dleChangePage`） |
| `crud.doExport()` | 携带当前查询参数导出 Excel |
| `crud.resetForm(data?)` | 重置表单为 `data` 或 `defaultForm`，同时清理 `createTime`/`updateTime`/`createBy`/`updateBy` 并清除校验态 |
| `crud.getRowIndex(index)` | 计算跨页连续行序号（从 `1` 开始） |
| `crud.getDataId(row)` | 按 `idField` 读取行主键 |
| `crud.getDataStatus(id)` | 读取行级 `edit` / `delete` 状态 |
| `crud.notify(title, type)` | 弹出统一风格的右上角消息通知（`CRUD.NOTIFICATION_TYPE.SUCCESS / WARNING / INFO / ERROR`） |
| `crud.attchTable()` | 将 `$refs.table` 绑定到 `crud.props.table` 并挂载懒加载树表展开监听 |
| `crud.selectChange` / `crud.selectAllChange` | 树形表格父子节点级联勾选封装 |
