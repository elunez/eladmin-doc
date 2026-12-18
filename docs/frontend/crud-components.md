---
title: CRUD 内置组件
---

# CRUD 内置组件

## 四个内置组件总览

`src/components/Crud/` 目录下除了核心状态模块 `crud.js` 外，还提供了 4 个开箱即用的标准 UI 组件。它们内部均已混入 `crud()` 或 `pagination()`，放到页面任意位置即可自动关联父级 `crud` 实例：

| 组件 | 引入路径 | 放置区域 | 核心能力 |
| --- | --- | --- | --- |
| `rrOperation` | `@crud/RR.operation` | 搜索栏末尾 | 「搜索」「重置」按钮组 |
| `crudOperation` | `@crud/CRUD.operation` | 表格上方工具栏 | 左侧「新增 / 修改 / 删除 / 导出」+ 自定义插槽；右侧「显隐搜索 / 刷新 / 动态列显隐」 |
| `udOperation` | `@crud/UD.operation` | 表格「操作」列 | 行内「修改」「删除（带互斥确认气泡）」按钮 |
| `pagination` | `@crud/Pagination` | 表格底部 | 自动同步页码、每页条数与总数 |

## 1. `CRUD.operation`（顶部工具栏）

源码位于 `src/components/Crud/CRUD.operation.vue`，左侧负责批量/新增操作，右侧提供搜索区折叠、手动刷新与动态列显隐控制。

### Props 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `permission` | `Object` | `{ add: [], edit: [], del: [] }` | 各按钮的权限标识数组，内部自动应用 `v-permission` 控制显隐。 |
| `hiddenColumns` | `Array` | `[]` | 初始化时**默认隐藏**的表格列 `prop`（或 `label`）名称列表，用户仍可在右侧列设置中手动勾选显示。 |
| `ignoreColumns` | `Array` | `[]` | **不纳入**右侧动态列显隐面板的列名称列表（如固定展示列或特殊列）。 |

### 插槽（Slots）

| 插槽名 | 渲染位置 | 常见用途 |
| --- | --- | --- |
| `left` | 内置「新增」按钮**之前** | 放置高优先级自定义主按钮（如「同步」「上传」） |
| `beforeDownload` | 内置「删除」与「导出」按钮**之间** | 放置「导入」「批量操作」等辅助按钮 |
| `right` | 内置「导出」按钮**之后** | 放置业务扩展按钮（如任务调度的「执行日志」、用户管理的「重置密码」） |

```html
<crudOperation
  :permission="permission"
  :hidden-columns="['createBy', 'updateTime']"
  :ignore-columns="['name']"
>
  <template #right>
    <el-button
      class="filter-item"
      size="small"
      type="info"
      plain
      icon="Tickets"
      @click="doLog"
    >日志</el-button>
  </template>
</crudOperation>
```

### 内置行为说明

- **修改按钮**：仅在 `crud.selections.length === 1` 时可点击，点击后自动触发 `crud.toEdit(crud.selections[0])`；
- **删除按钮**：当 `crud.selections.length > 0` 时可点击，弹出 `this.$confirm` 二次确认后调用 `crud.doDelete(crud.selections)`；
- **导出按钮**：点击触发 `crud.doExport()`，导出期间自动展示 `crud.downloadLoading` 加载态；
- **按钮显隐开关**：通过 `CRUD({ optShow: { add, edit, del, download, reset } })` 控制，设为 `false` 可隐藏对应按钮；
- **动态列显隐**：组件监听 `crud.props.table`，自动读取 `<el-table>` 下所有带 `prop` 的常规列生成勾选菜单，支持「全选 / 半选」联动（初始化存在 `hiddenColumns` 时自动同步半选态），并保证至少保留 1 列可见（避免把整张表勾选为空）。

::: tip 动态列显隐不生效怎么办？
1. 确认 `<el-table>` 上已经添加了 `ref="table"`；
2. 确认需要参与显隐控制的 `<el-table-column>` 同时设置了 `prop` 和 `label`；
3. 如果表格被包在 `v-if` 条件渲染块里，显示后需手动调用 `this.crud.attchTable()`，让工具栏重新捕获表格实例。
:::

## 2. `RR.operation`（搜索与重置按钮组）

源码位于 `src/components/Crud/RR.operation.vue`，非常轻量，通常紧跟在最后一个筛选控件后面：

```html
<div v-if="crud.props.searchToggle">
  <el-input v-model="query.blurry" clearable size="small" placeholder="输入关键字搜索" style="width: 200px;" class="filter-item" @keyup.enter="crud.toQuery" />
  <date-range-picker v-model="query.createTime" class="date-item" />
  <rrOperation />
</div>
```

- **搜索按钮**：调用 `crud.toQuery()`（回到第 1 页并发起查询）；
- **重置按钮**：仅在 `crud.optShow.reset` 为 `true` 时渲染，点击调用 `crud.resetQuery()`（将 `query` 恢复为 `defaultQuery`、清空 `params` 并自动重新查询）。

## 3. `UD.operation`（行内编辑与删除按钮组）

源码位于 `src/components/Crud/UD.operation.vue`，放在表格右侧「操作」列的 `#default="scope"` 插槽中。

### Props 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `data` | `Object` | 是 | — | 当前行数据 `scope.row` |
| `permission` | `Object` | 是 | — | 权限配置对象（读取 `permission.edit` 与 `permission.del`） |
| `disabledEdit` | `Boolean` | 否 | `false` | 禁用当前行的「编辑」按钮（例如禁用编辑内置超级管理员） |
| `disabledDle` | `Boolean` | 否 | `false` | 禁用当前行的「删除」按钮（**注意模板属性拼写为 `:disabled-dle`**） |
| `msg` | `String` | 否 | `'确定删除本条数据吗？'` | 删除确认气泡中的提示文案 |

::: warning 属性名拼写提示
源码中禁用删除按钮的 prop 名称为 `disabledDle`（短横线写法为 `:disabled-dle`），**不是 `disabled-del`**，绑定条件禁用时请留意拼写。
:::

```html
<!-- v3.0 / v2.0 超管默认放行，新页面可省略 'admin'；保留 'admin' 亦兼容旧版 -->
<el-table-column
  v-if="checkPer(['dept:edit', 'dept:del'])"
  label="操作"
  width="134"
  align="center"
  fixed="right"
>
  <template #default="scope">
    <udOperation
      :data="scope.row"
      :permission="permission"
      :disabled-edit="scope.row.locked"
      :disabled-dle="scope.row.id === 1"
      msg="确定删除吗？若存在下级节点将一并删除，此操作不可撤销！"
    />
  </template>
</el-table-column>
```

### 交互特性

- **单气泡互斥**：点击某行删除按钮弹出确认气泡时，会自动关闭列表中其他行已打开的删除气泡，点击页面空白处也会自动收起；
- **行级 Loading**：确认删除后会绑定 `crud.dataStatus[crud.getDataId(data)].delete === 2`，自动给该行删除按钮显示加载态，防止重复点击。

## 4. `Pagination`（分页组件）

源码位于 `src/components/Crud/Pagination.vue`，直接放在 `<el-table>` 下方即可，无需传入任何 prop：

```html
<pagination />
```

内部等价配置如下：

```html
<el-pagination
  v-model:page-size="page.size"
  v-model:current-page="page.page"
  background
  :total="page.total"
  layout="total, sizes, prev, pager, next, jumper"
  @size-change="crud.sizeChangeHandler($event)"
  @current-change="crud.pageChangeHandler"
/>
```

- 切换每页条数时，框架会自动将页码重置为第 `1` 页并刷新；
- 当单页存在多个 CRUD 实例时，以上 4 个组件均支持通过 `crud-tag="xxx"` 绑定到指定实例：

```html
<crudOperation crud-tag="order" :permission="orderPerm" />
<udOperation crud-tag="order" :data="scope.row" :permission="orderPerm" />
<pagination crud-tag="order" />
```
