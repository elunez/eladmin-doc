---
title: CRUD 生命周期
---

# CRUD 生命周期

## 状态机 `CRUD.STATUS` 与 `crud.status`

CRUD 框架内置了一套三态状态机，统一管理弹窗显隐、按钮禁用与提交加载态：

```js
CRUD.STATUS = {
  NORMAL: 0,     // 正常 / 关闭状态
  PREPARED: 1,   // 准备就绪（如弹窗已打开、待用户确认提交）
  PROCESSING: 2  // 请求处理中（如正在提交接口，按钮显示 loading）
}
```

### 页面级弹窗状态（`crud.status`）

| 属性 | 说明 | 模板典型用法 |
| --- | --- | --- |
| `crud.status.add` | 新增状态（`0 / 1 / 2`） | 判断当前是否为新增模式：`crud.status.add > 0` |
| `crud.status.edit` | 编辑状态（`0 / 1 / 2`） | 仅编辑时禁用主键/用户名输入框：`:disabled="crud.status.edit > 0"` |
| `crud.status.cu` | 计算属性：若 `add > 0` 或 `edit > 0` 返回较大值，否则返回 `0` | 弹窗显隐 `:model-value="crud.status.cu > 0"`；提交按钮加载 `:loading="crud.status.cu === 2"` |
| `crud.status.title` | 计算属性：自动返回 `新增<title>` 或 `编辑<title>` | 弹窗标题 `:title="crud.status.title"` |

### 行级操作状态（`crud.dataStatus`）

每次列表加载完成后，框架会按 `idField` 为每一行（包含递归子节点）初始化 `crud.dataStatus[id] = { edit: 0, delete: 0 }`，供 `UD.operation` 控制单行编辑与删除确认气泡的加载态。

## 22 个 `CRUD.HOOK` 生命周期钩子全览

在**任意已注册到当前 `crud` 实例的组件**（`presenter`、`header`、`form` 或 `crud` 子组件）的 `methods` 中，使用计算属性名 `[CRUD.HOOK.<钩子名>]` 即可监听对应生命周期。若多个组件都监听了同一个钩子，框架会去重并依次执行；对支持拦截的 `before*` / `afterValidateCU` 钩子，只要**任一组件显式 `return false`** 即可中断后续流程。

### 1. 查询刷新钩子

| 钩子名 | 触发时机 | 回调参数 | 返回 `false` 可中断 | 常见用途 |
| --- | --- | --- | --- | --- |
| `beforeRefresh` | `refresh()` 发起列表请求前 | `(crud)` | 是 | 动态补齐/转换 `crud.query` 或 `crud.params`、前置条件校验 |
| `afterRefresh` | 列表数据赋值且 `loading` 关闭后 | `(crud)` | 否 | 刷新关联统计信息、默认选中首行 |

### 2. 打开新增 / 编辑弹窗钩子

| 钩子名 | 触发时机 | 回调参数 | 返回 `false` 可中断 | 常见用途 |
| --- | --- | --- | --- | --- |
| `beforeToAdd` | `toAdd()` 重置表单后、打开弹窗前 | `(crud, form)` | 是 | 补充动态默认值、校验是否允许新增 |
| `afterToAdd` | `status.add` 置为 `PREPARED` 后 | `(crud, form)` | 否 | 新增模式下的表单聚焦或辅助状态初始化 |
| `beforeToEdit` | `toEdit(row)` 深拷贝行数据到 `form` 后、打开前 | `(crud, form)` | 是 | 将行数据字段拆解/格式化为表单绑定模型 |
| `afterToEdit` | `status.edit` 置为 `PREPARED` 后 | `(crud, form)` | 否 | 编辑模式下异步拉取该记录关联详情 |
| `beforeToCU` | 紧随 `beforeToAdd` / `beforeToEdit` 之后（新增编辑共用） | `(crud, form)` | 是 | 拉取弹窗所需的下拉选项、部门树、角色列表等 |
| `afterToCU` | 紧随 `afterToAdd` / `afterToEdit` 之后（新增编辑共用） | `(crud, form)` | 否 | 对齐表单字段类型（如布尔转字符串以匹配字典）、设置辅助回显变量 |

::: tip 钩子执行顺序提示
点击「新增」时触发顺序：`resetForm()` → `beforeToAdd` → `beforeToCU` → 弹窗打开 → `afterToAdd` → `afterToCU`（注意若 `beforeToAdd` 返回 `false`，`beforeToCU` 也不会执行）。点击「编辑」同理。
:::

### 3. 表单校验与提交钩子

| 钩子名 | 触发时机 | 回调参数 | 返回 `false` 可中断 | 常见用途 |
| --- | --- | --- | --- | --- |
| `beforeValidateCU` | `submitCU()` 执行 Element Plus `validate()` 之前 | `(crud)` | 是 | 在校验前同步富文本/复合控件值到 `crud.form` |
| `afterValidateCU` | Element Plus 表单校验通过后、进入 `doAdd`/`doEdit` 前 | `(crud)` | 是 | **跨字段业务校验**（不满足时弹 `$message` 并 `return false`）、组装提交对象 |
| `beforeSubmit` | `doAdd()` / `doEdit()` 调用 `crudMethod` 之前 | `(crud)` | 是 | 序列化提交字段（如多选数组 `join(',')`）、过滤临时字段 |
| `afterSubmit` | 新增/编辑接口成功并弹出成功通知后、刷新列表前 | `(crud)` | 否 | 通知父组件同步刷新、清理外部缓存 |
| `afterAddError` | `crudMethod.add` 失败进入 `catch` 后 | `(crud)` | 否 | 恢复前端临时转换过的字段形态 |
| `afterEditError` | `crudMethod.edit` 失败进入 `catch` 后 | `(crud)` | 否 | 恢复前端临时转换过的字段形态 |

### 4. 取消弹窗钩子

| 钩子名 | 触发时机 | 回调参数 | 返回 `false` 可中断 | 常见用途 |
| --- | --- | --- | --- | --- |
| `beforeAddCancel` | 新增弹窗点击取消/关闭前 | `(crud, form)` | 是 | 未保存提醒拦截 |
| `afterAddCancel` | 新增弹窗关闭并 `resetForm()` 后 | `(crud, form)` | 否 | 重置组件内部辅助变量 |
| `beforeEditCancel` | 编辑弹窗点击取消/关闭前 | `(crud, form)` | 是 | 未保存提醒拦截 |
| `afterEditCancel` | 编辑弹窗关闭并 `resetForm()` 后 | `(crud, form)` | 否 | 重置组件内部辅助变量 |

### 5. 删除与取消删除钩子

| 钩子名 | 触发时机 | 回调参数 | 返回 `false` 可中断 | 常见用途 |
| --- | --- | --- | --- | --- |
| `beforeDelete` | `doDelete(data)` 调用 `crudMethod.del(ids)` 前 | `(crud, data)` | 是 | 校验是否包含受保护记录，不满足时拦截删除 |
| `afterDelete` | 删除成功、通知弹出后、刷新列表前 | `(crud, data)` | 否 | 联动刷新关联子表或左侧树节点 |
| `beforeDeleteCancel` | 点击删除确认气泡「取消」前 | `(crud, data)` | 是 | 自定义取消拦截 |
| `afterDeleteCancel` | 关闭删除确认气泡后 | `(crud, data)` | 否 | 清理行级临时态 |

::: tip 调试钩子执行顺序
如果不确定页面上某个钩子有没有触发、按什么顺序触发，在 `CRUD({ ..., debug: true })` 中打开调试开关，控制台会自动打印每一次 `callVmHook` 日志。
:::

## 进阶实战场景

### 场景 1：复杂表单回显、跨字段校验与提交前转换

例如「任务调度」中的子任务多选：后端存储的是逗号分隔字符串 `subTask`（如 `"2,5"`），前端使用多选下拉框绑定数组 `subTaskIds`，并在提交前转换回字符串：

```js
methods: {
  // 打开新增/编辑弹窗前：初始化多选数组并加载可选任务
  [CRUD.HOOK.beforeToCU](crud, form) {
    this.subTaskIds = form.subTask
      ? form.subTask.split(',').filter(id => id && id !== String(form.id))
      : []
    this.loadSubTaskOptions()
  },
  // 校验通过后：补充自定义业务校验
  [CRUD.HOOK.afterValidateCU](crud) {
    if (crud.form.isTop === '0' && !crud.form.pid) {
      this.$message.warning('请选择上级节点')
      return false
    }
    return true
  },
  // 调用接口前：把前端数组序列化为后端字段
  [CRUD.HOOK.beforeSubmit](crud) {
    crud.form.subTask = this.subTaskIds.length > 0 ? this.subTaskIds.join(',') : null
  }
}
```

### 场景 2：抽屉 / 子表延迟加载与动态 `defaultForm`

如「字典管理」右侧的字典项抽屉（`src/views/system/dict/dictDetail.vue`）：页面初始时不应该查子表，只有用户点开某条字典的抽屉时才带上父表 `dictName` 查询，并在新增字典项时把当前 `dict.id` 注入表单：

```js
export default {
  cruds() {
    return CRUD({
      title: '字典项',
      url: 'api/dictDetail',
      query: { dictName: '', label: '' },
      sort: ['dictSort,asc', 'id,asc'],
      crudMethod: { ...crudDictDetail },
      // 关键配置：创建时不自动发请求
      queryOnPresenterCreated: false
    })
  },
  // defaultForm 可以写成函数，动态读取当前组件上的属性
  mixins: [
    presenter(),
    header(),
    form(function() {
      return { id: null, label: '', value: '', dict: { id: this.dictId } }
    })
  ],
  data() {
    return { drawerVisible: false, dictId: null }
  },
  methods: {
    // 由父组件调用，打开抽屉并拉取对应字典项
    open(dictRow) {
      this.dictId = dictRow.id
      this.query.dictName = dictRow.name
      this.drawerVisible = true
      this.crud.toQuery()
    }
  }
}
```

### 场景 3：同一页面放置多个 CRUD 实例（`crud-tag`）

如果一个页面里有左右两张或上下两张独立的管理表格，可以让 `cruds()` 返回 **CRUD 实例数组**，通过 `tag` 区分；子组件标签上加 `crud-tag="xxx"` 绑定对应实例，钩子名支持追加 `$<tag>` 精准监听某一个实例：

```vue
<template>
  <div>
    <!-- 实例 A：主表 -->
    <crudOperation crud-tag="master" :permission="masterPerm" />
    <el-table :data="$crud.master.data">...</el-table>
    <pagination crud-tag="master" />

    <!-- 实例 B：明细表 -->
    <crudOperation crud-tag="detail" :permission="detailPerm" />
    <el-table :data="$crud.detail.data">...</el-table>
    <pagination crud-tag="detail" />
  </div>
</template>

<script>
export default {
  cruds() {
    return [
      CRUD({ tag: 'master', title: '订单', url: 'api/orders', crudMethod: { ...orderApi } }),
      CRUD({ tag: 'detail', title: '订单明细', url: 'api/orderDetails', queryOnPresenterCreated: false, crudMethod: { ...detailApi } })
    ]
  },
  mixins: [presenter()],
  methods: {
    // 通过 钩子名$tag 仅监听 detail 实例的提交成功事件
    [CRUD.HOOK.afterSubmit + '$detail']() {
      this.$crud.master.refresh()
    }
  }
}
</script>
```

::: tip 关于多实例挂载属性
`presenter()` 会把 `cruds()` 返回的所有实例按 `tag` 注册到 `this.$crud` 对象上（`this.$crud.master`、`this.$crud.detail`），同时将第一个实例作为默认 `this.crud`。
:::

### 场景 4：树形表格（懒加载与全量树）

1. **懒加载树表（如部门管理 `src/views/system/dept/index.vue`）**：结合 Element Plus 的 `lazy`、`:load` 与 CRUD 内置级联多选方法：

```html
<el-table
  ref="table"
  v-loading="crud.loading"
  lazy
  :load="getChildDatas"
  :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
  :data="crud.data"
  row-key="id"
  @expand-change="crud.expandChangeHandler"
  @select="crud.selectChange"
  @select-all="crud.selectAllChange"
  @selection-change="crud.selectionChangeHandler"
>
  ...
</el-table>
```

框架在 `refresh()` 时会自动清理 `lazyTreeNodeMap` 与 `treeData`（`Crud/crud.js` 仅对启用了 `lazy` 的表格读取并清理 `lazyTreeNodeMap`），并通过 `@expand-change="crud.expandChangeHandler"` 自动为展开的子节点补齐 `crud.dataStatus`，避免子节点删除按钮缺少状态对象。

2. **全量树表（如菜单管理 `src/views/system/menu/index.vue`）**：当接口一次返回完整嵌套树（而非懒加载）且节点数据自带 `hasChildren: true` 字段时，非懒加载 `<el-table>` 默认会因 `hasChildren` 跳过渲染 `children`，须显式将 `hasChildren` 映射为不存在的字段名：

```html
<el-table
  ref="table"
  v-loading="crud.loading"
  :data="crud.data"
  :tree-props="{ children: 'children', hasChildren: '_hasChildren' }"
  row-key="id"
>
  ...
</el-table>
```

## 高频踩坑与避坑清单

1. **表单 `ref` 名称必须为 `form`**：`crud.submitCU()` 内部固定查找 `crud.findVM('form').$refs['form'].validate(...)`，改名会导致点击确认无反应或报空指针。
2. **表格 `ref` 名称必须为 `table`**：`CRUD.operation` 的动态列显隐和树表懒加载清理都依赖 `this.$refs.table`；如果 `<el-table>` 放在 `v-if` 条件块里，显示后须调用 `this.crud.attchTable()` 重新绑定。
3. **`resetForm()` 只覆盖 `defaultForm` 中已声明的键**：凡是需要重置的表单字段都要写进 `defaultForm`；另外 `resetForm()` 会自动剔除 `createTime`、`updateTime`、`createBy`、`updateBy` 四个审计字段，防止编辑提交时把旧时间戳传回后端。
4. **`resetQuery()` 会同步清空 `crud.params`**：如果有页面级固定条件（例如抽屉里固定的 `dictName`），应写在 `CRUD({ query: { ... } })` 中或自定义重置方法，避免被默认重置清掉。
5. **切换非 `id` 主键别忘同步三处**：`CRUD({ idField: 'xxxId', sort: ['xxxId,desc'] })` + 树表 `row-key="xxxId"`。

## 进阶对比：何时使用轻量 `src/mixins/crud.js`

项目里除了完整的 `@crud/crud` 外，还保留了一个轻量的 `src/mixins/crud.js`（直接 `import crud from '@/mixins/crud'`）。两者对比如下：

| 对比维度 | `@crud/crud`（推荐主力） | `src/mixins/crud.js`（轻量混入） |
| --- | --- | --- |
| 定位 | 完整的页面级 CRUD 状态中心 + 22 个钩子 + 配套组件 | 单文件简单的分页查询、导出、基础删改逻辑 |
| 跨组件共享 | 原生支持拆分 `header.vue` / `form.vue` 与多实例 `crud-tag` | 仅限当前单个组件内使用（`this.data` / `this.page` / `this.init()`） |
| 典型页面 | 用户、角色、菜单、部门、岗位、字典、定时任务、代码生成产出的所有页面 | 个人中心操作日志、定时任务执行日志弹窗、代码生成表列表 |
| 跨页行序号 | `:index="crud.getRowIndex"` | `:index="getRowIndex"` |

日常开发新的业务管理页，**统一优先使用 `@crud/crud`**；仅在纯展示日志弹窗或无需标准工具栏的轻量列表里，按需考虑 `src/mixins/crud.js`。
