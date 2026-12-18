---
title: CRUD Lifecycle
---

# CRUD Lifecycle

## State Machine: `CRUD.STATUS` & `crud.status`

The CRUD framework uses a three-state machine to coordinate dialog visibility, disabled buttons, and submission loading states:

```js
CRUD.STATUS = {
  NORMAL: 0,     // Idle / closed
  PREPARED: 1,   // Ready (e.g., dialog is open awaiting user confirmation)
  PROCESSING: 2  // In flight (e.g., submitting request; button shows loading)
}
```

### Page-Level Dialog State (`crud.status`)

| Property | Description | Typical Template Usage |
| --- | --- | --- |
| `crud.status.add` | Create state (`0 / 1 / 2`) | Check create mode: `crud.status.add > 0` |
| `crud.status.edit` | Edit state (`0 / 1 / 2`) | Disable primary key/username while editing: `:disabled="crud.status.edit > 0"` |
| `crud.status.cu` | Computed: returns the larger value when `add > 0` or `edit > 0`, otherwise `0` | Dialog visibility `:model-value="crud.status.cu > 0"`; submit loading `:loading="crud.status.cu === 2"` |
| `crud.status.title` | Computed: returns `新增<title>` or `编辑<title>` automatically | Dialog title `:title="crud.status.title"` |

### Row-Level Action State (`crud.dataStatus`)

After each list load, the framework initializes `crud.dataStatus[id] = { edit: 0, delete: 0 }` keyed by `idField` for every row (including nested children). `UD.operation` uses this to control per-row edit and delete popover loading states.

## All 22 `CRUD.HOOK` Lifecycle Hooks

In the `methods` of **any component registered with the `crud` instance** (`presenter`, `header`, `form`, or `crud` children), listen to a hook using a computed property name `[CRUD.HOOK.<HOOK_NAME>]`. If multiple components register the same hook, they are deduplicated and invoked sequentially. For cancellable `before*` / `afterValidateCU` hooks, **returning `false` explicitly from any component aborts the remaining flow**.

### 1. Query & Refresh Hooks

| Hook | When It Fires | Arguments | Cancel via `return false` | Common Use Cases |
| --- | --- | --- | --- | --- |
| `beforeRefresh` | Before `refresh()` sends the list request | `(crud)` | Yes | Dynamically populate/transform `crud.query` or `crud.params`; precondition checks |
| `afterRefresh` | After `crud.data` is assigned and `loading` clears | `(crud)` | No | Refresh related summary stats; select the first row by default |

### 2. Open Create / Edit Dialog Hooks

| Hook | When It Fires | Arguments | Cancel via `return false` | Common Use Cases |
| --- | --- | --- | --- | --- |
| `beforeToAdd` | After `toAdd()` resets the form, before opening the dialog | `(crud, form)` | Yes | Populate dynamic defaults; check whether creation is allowed |
| `afterToAdd` | After `status.add` becomes `PREPARED` | `(crud, form)` | No | Focus an input or initialize helper state in create mode |
| `beforeToEdit` | After `toEdit(row)` deep-clones the row into `form`, before opening | `(crud, form)` | Yes | Split/format row fields into form-bound values |
| `afterToEdit` | After `status.edit` becomes `PREPARED` | `(crud, form)` | No | Lazily fetch associated record details in edit mode |
| `beforeToCU` | Immediately after `beforeToAdd` / `beforeToEdit` (shared) | `(crud, form)` | Yes | Load dropdown options, department trees, role lists, etc. |
| `afterToCU` | Immediately after `afterToAdd` / `afterToEdit` (shared) | `(crud, form)` | No | Align field types (e.g., boolean to string for dicts); set helper display vars |

::: tip Hook Execution Order
Clicking **Add** triggers: `resetForm()` → `beforeToAdd` → `beforeToCU` → dialog opens → `afterToAdd` → `afterToCU` (if `beforeToAdd` returns `false`, `beforeToCU` is skipped). Clicking **Edit** follows the same pattern.
:::

### 3. Form Validation & Submission Hooks

| Hook | When It Fires | Arguments | Cancel via `return false` | Common Use Cases |
| --- | --- | --- | --- | --- |
| `beforeValidateCU` | Before `submitCU()` runs Element Plus `validate()` | `(crud)` | Yes | Sync rich-text or composite widget values into `crud.form` before validation |
| `afterValidateCU` | After Element Plus validation passes, before `doAdd`/`doEdit` | `(crud)` | Yes | **Cross-field business validation** (show `$message` and `return false` on failure); assemble payload |
| `beforeSubmit` | Before `doAdd()` / `doEdit()` invokes `crudMethod` | `(crud)` | Yes | Serialize fields (e.g., `join(',')` on multi-select arrays); strip temporary fields |
| `afterSubmit` | After create/edit succeeds and shows notification, before refreshing | `(crud)` | No | Notify parent component to refresh; invalidate external caches |
| `afterAddError` | In `catch` after `crudMethod.add` fails | `(crud)` | No | Restore temporarily mutated frontend field shapes |
| `afterEditError` | In `catch` after `crudMethod.edit` fails | `(crud)` | No | Restore temporarily mutated frontend field shapes |

### 4. Cancel Dialog Hooks

| Hook | When It Fires | Arguments | Cancel via `return false` | Common Use Cases |
| --- | --- | --- | --- | --- |
| `beforeAddCancel` | Before canceling/closing the create dialog | `(crud, form)` | Yes | Prompt on unsaved changes |
| `afterAddCancel` | After the create dialog closes and `resetForm()` runs | `(crud, form)` | No | Reset internal helper variables |
| `beforeEditCancel` | Before canceling/closing the edit dialog | `(crud, form)` | Yes | Prompt on unsaved changes |
| `afterEditCancel` | After the edit dialog closes and `resetForm()` runs | `(crud, form)` | No | Reset internal helper variables |

### 5. Delete & Cancel Delete Hooks

| Hook | When It Fires | Arguments | Cancel via `return false` | Common Use Cases |
| --- | --- | --- | --- | --- |
| `beforeDelete` | Before `doDelete(data)` calls `crudMethod.del(ids)` | `(crud, data)` | Yes | Check for protected records and block deletion if needed |
| `afterDelete` | After deletion succeeds and notifies, before refreshing | `(crud, data)` | No | Refresh a linked child table or sidebar tree |
| `beforeDeleteCancel` | Before clicking **Cancel** on the delete popover | `(crud, data)` | Yes | Custom cancellation interception |
| `afterDeleteCancel` | After closing the delete confirmation popover | `(crud, data)` | No | Clean up temporary row state |

::: tip Debugging Hook Order
If you are unsure whether a hook fires or in what order, pass `debug: true` to `CRUD({ ..., debug: true })` to print every `callVmHook` call in the browser console.
:::

## Practical Advanced Scenarios

### Scenario 1: Complex Hydration, Cross-Field Validation & Pre-Submit Serialization

For example, selecting child jobs in Scheduled Jobs: the backend stores a comma-separated string `subTask` (e.g. `"2,5"`), while the frontend binds a multi-select to an array `subTaskIds` and converts it back before submitting:

```js
methods: {
  // Before opening create/edit dialog: hydrate multi-select array and load options
  [CRUD.HOOK.beforeToCU](crud, form) {
    this.subTaskIds = form.subTask
      ? form.subTask.split(',').filter(id => id && id !== String(form.id))
      : []
    this.loadSubTaskOptions()
  },
  // After validation passes: run custom cross-field check
  [CRUD.HOOK.afterValidateCU](crud) {
    if (crud.form.isTop === '0' && !crud.form.pid) {
      this.$message.warning('Please select a parent node')
      return false
    }
    return true
  },
  // Before calling API: serialize array back to comma-separated string
  [CRUD.HOOK.beforeSubmit](crud) {
    crud.form.subTask = this.subTaskIds.length > 0 ? this.subTaskIds.join(',') : null
  }
}
```

### Scenario 2: Lazy-Loaded Drawer / Sub-Table & Dynamic `defaultForm`

Like the dictionary-item drawer in Data Dictionary (`src/views/system/dict/dictDetail.vue`): avoid fetching on initial mount; query only when the user opens a specific dictionary's drawer, and inject `dict.id` into new items:

```js
export default {
  cruds() {
    return CRUD({
      title: 'Dict Item',
      url: 'api/dictDetail',
      query: { dictName: '', label: '' },
      sort: ['dictSort,asc', 'id,asc'],
      crudMethod: { ...crudDictDetail },
      // Key option: skip automatic query on creation
      queryOnPresenterCreated: false
    })
  },
  // defaultForm can be a factory function reading live component properties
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
    // Called by the parent page to open the drawer and load items
    open(dictRow) {
      this.dictId = dictRow.id
      this.query.dictName = dictRow.name
      this.drawerVisible = true
      this.crud.toQuery()
    }
  }
}
```

### Scenario 3: Multiple CRUD Instances on One Page (`crud-tag`)

When a page contains two independent tables (side-by-side or master-detail), return an **array of CRUD instances** from `cruds()`, distinguish them with `tag`, pass `crud-tag="xxx"` to child components, and append `$<tag>` to hook names to target a specific instance:

```vue
<template>
  <div>
    <!-- Instance A: master table -->
    <crudOperation crud-tag="master" :permission="masterPerm" />
    <el-table :data="$crud.master.data">...</el-table>
    <pagination crud-tag="master" />

    <!-- Instance B: detail table -->
    <crudOperation crud-tag="detail" :permission="detailPerm" />
    <el-table :data="$crud.detail.data">...</el-table>
    <pagination crud-tag="detail" />
  </div>
</template>

<script>
export default {
  cruds() {
    return [
      CRUD({ tag: 'master', title: 'Order', url: 'api/orders', crudMethod: { ...orderApi } }),
      CRUD({ tag: 'detail', title: 'Order Detail', url: 'api/orderDetails', queryOnPresenterCreated: false, crudMethod: { ...detailApi } })
    ]
  },
  mixins: [presenter()],
  methods: {
    // Use hookName$tag to listen only to the detail instance's afterSubmit
    [CRUD.HOOK.afterSubmit + '$detail']() {
      this.$crud.master.refresh()
    }
  }
}
</script>
```

::: tip Multi-Instance Mounting
`presenter()` registers all instances returned by `cruds()` on `this.$crud` keyed by `tag` (`this.$crud.master`, `this.$crud.detail`), and exposes the first instance as the default `this.crud`.
:::

### Scenario 4: Tree Tables (Lazy vs. Full Tree)

1. **Lazy-loaded tree table (e.g., Department Management `src/views/system/dept/index.vue`)**: combine Element Plus `lazy` and `:load` with CRUD's built-in cascading selection helpers:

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

On `refresh()`, the framework automatically clears `lazyTreeNodeMap` and `treeData` (only reading and clearing `lazyTreeNodeMap` when `lazy` is enabled). `@expand-change="crud.expandChangeHandler"` populates `crud.dataStatus` for newly expanded child nodes so their delete buttons work without missing state objects.

2. **Full tree table (e.g., Menu Management `src/views/system/menu/index.vue`)**: when the API returns the complete nested tree upfront and nodes also include `hasChildren: true`, a non-lazy `<el-table>` skips rendering `children` by default. Map `hasChildren` to a nonexistent field name:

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

## Common Pitfalls

1. **Form `ref` must be `form`**: `crud.submitCU()` looks up `crud.findVM('form').$refs['form'].validate(...)`. Renaming it causes **Confirm** clicks to do nothing or throw a null-reference error.
2. **Table `ref` must be `table`**: Dynamic column visibility in `CRUD.operation` and lazy tree cache cleanup rely on `this.$refs.table`. If `<el-table>` is inside a `v-if`, call `this.crud.attchTable()` after it mounts.
3. **`resetForm()` only resets keys declared in `defaultForm`**: Include every resettable field in `defaultForm`. It also strips `createTime`, `updateTime`, `createBy`, and `updateBy` so stale audit timestamps are not sent back on edit.
4. **`resetQuery()` clears `crud.params`**: For fixed page-level conditions (like a drawer's `dictName`), declare them in `CRUD({ query: { ... } })` or implement a custom reset handler so default reset does not wipe them out.
5. **Non-`id` primary keys require updating three places**: `CRUD({ idField: 'xxxId', sort: ['xxxId,desc'] })` plus `row-key="xxxId"` on tree tables.

## When to Use Lightweight `src/mixins/crud.js`

Alongside the full `@crud/crud`, the project keeps a lightweight `src/mixins/crud.js` (`import crud from '@/mixins/crud'`). Comparison:

| Dimension | `@crud/crud` (Recommended Default) | `src/mixins/crud.js` (Lightweight Mixin) |
| --- | --- | --- |
| Scope | Full page-level CRUD state hub + 22 hooks + companion components | Simple single-file pagination, export, and basic delete/edit |
| Cross-component sharing | Built-in support for `header.vue` / `form.vue` splits and multi-instance `crud-tag` | Single component only (`this.data` / `this.page` / `this.init()`) |
| Typical pages | Users, roles, menus, depts, jobs, dicts, scheduled jobs, all generated pages | User center activity logs, job execution log dialog, codegen table list |
| Cross-page row index | `:index="crud.getRowIndex"` | `:index="getRowIndex"` |

For new management pages, **always prefer `@crud/crud`**. Use `src/mixins/crud.js` only for read-only log dialogs or lightweight lists without a standard toolbar.
