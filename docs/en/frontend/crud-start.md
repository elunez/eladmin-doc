---
title: CRUD Quick Start
---

# CRUD Quick Start

## Design Philosophy & Architecture

Over 80% of admin pages share the same pattern: **filters + toolbar + data table + pagination + create/edit dialog**. To avoid repeating pagination state, dialog visibility, loading flags, delete-page rollback, and export logic on every page, ELADMIN ships a **decoupled CRUD framework** under `src/components/Crud/` (aliased as `@crud` in `vite.config.js`).

Its design rests on three ideas:

1. **Single state hub**: `CRUD(options)` creates a page-scoped reactive instance backed by Vue 3 `reactive()` (table and component references use `markRaw()` to avoid unnecessary deep proxying).
2. **Role-based mixin collaboration**: The main page, search bar, form dialog, pagination, and toolbar buttons each mix in their respective mixin. On creation, `lookupCrud()` walks up the parent component chain to locate and register with the shared `crud` instance—**no prop drilling or custom event chains**.
3. **Lifecycle hook extensions**: Custom logic (such as form hydration, cross-field validation, or pre-submit serialization) is attached via `CRUD.HOOK` keys inside `methods`, without modifying the framework source.

![ELADMIN frontend CRUD architecture and data flow](/images/2026/crud-architecture-en.svg)

## The Five Mixin Roles

Import the default `CRUD` factory and any of the five mixins from `@crud/crud`:

```js
import CRUD, { presenter, header, form, pagination, crud } from '@crud/crud'
```

| Mixin | Registered Role | Injected Reactive Data | Responsibility |
| --- | --- | --- | --- |
| `presenter()` | `presenter` | `crud` | Mounted on the **main list page**. Calls `cruds()` to instantiate `crud`; invokes `toQuery()` in `created` when `queryOnPresenterCreated` is `true`; binds `this.$refs.table` via `crud.attchTable()` in `mounted`. |
| `header()` | `header` | `crud`, `query` | Mounted on the **search bar** (either split into `module/header.vue` or mixed directly into the main page). Bind inputs directly with `v-model="query.xxx"`. |
| `form(defaultForm)` | `form` | `crud`, `form` | Mounted on the **create/edit dialog form** (either `module/form.vue` or the main page). `defaultForm` accepts a plain object or a factory function `function() { return { ... } }` when reading `this` properties dynamically. |
| `pagination()` | `pagination` | `crud`, `page` | Used by the built-in `Pagination.vue` to sync `page.page`, `page.size`, and `page.total`. |
| `crud(options)` | `custom` | `crud` | Used by `CRUD.operation`, `RR.operation`, `UD.operation`, and any custom child component to resolve the shared `crud` instance up the parent chain. |

::: tip Single-File or Multi-File?
- **Simple/medium pages** (e.g., Code Generator, Department Management): mix all needed mixins directly in `index.vue` via `mixins: [presenter(), header(), form(defaultForm), crud()]`.
- **Complex pages with many fields** (e.g., Job Management `src/views/system/job/`, User Management): keep only `presenter()` in `index.vue`, extract filters into `module/header.vue` (`header()`), and move the dialog form into `module/form.vue` (`form(defaultForm)`). Zero prop drilling required.
:::

## Backend API Contract (`src/api/`)

The CRUD framework divides endpoints into two categories:

1. **List query & Excel export (built-in)**: No per-page API code needed. The framework calls helpers in `src/api/data.js`:
   - `initData(crud.url, params)` → `GET <url>?...` (serializes array params via `qs.stringify(params, { indices: false })`); expects `{ content: [], totalElements: 0 }`.
   - `download(crud.url + '/download', params)` → `GET <url>/download?...` (`responseType: 'blob'`); saves the file as `<title>数据.xlsx`.
2. **Create, update, and delete (passed via `crudMethod`)**: Export `add`, `edit`, and `del` from `src/api/xxx.js`:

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

// Note: both single and batch deletes pass an array of primary keys (ids)
export function del(ids) {
  return request({
    url: 'api/job',
    method: 'delete',
    data: ids
  })
}

export default { add, edit, del }
```

## Quick Start: Two Standard Patterns

### Option 1: Single-File Template (Recommended for Beginners / Standard Pages)

A copy-paste-ready CRUD page including a search bar, toolbar, table, continuous cross-page row index, row action column, pagination, and create/edit dialog:

```vue
<template>
  <div class="app-container">
    <!-- Top search bar and toolbar -->
    <div class="head-container">
      <div v-if="crud.props.searchToggle">
        <el-input
          v-model="query.name"
          clearable
          size="small"
          placeholder="Search by name"
          style="width: 200px;"
          class="filter-item"
          @keyup.enter="crud.toQuery"
        />
        <date-range-picker v-model="query.createTime" class="date-item" />
        <rrOperation />
      </div>
      <crudOperation :permission="permission" />
    </div>

    <!-- Create / Edit form dialog -->
    <el-dialog
      append-to-body
      :close-on-click-modal="false"
      :before-close="crud.cancelCU"
      :model-value="crud.status.cu > 0"
      :title="crud.status.title"
      width="500px"
    >
      <!-- Note: el-form ref must be named "form" -->
      <el-form ref="form" :model="form" :rules="rules" size="small" label-width="80px">
        <el-form-item label="Name" prop="name">
          <el-input v-model.trim="form.name" />
        </el-form-item>
        <el-form-item label="Sort" prop="sort">
          <el-input-number v-model.number="form.sort" :min="0" :max="999" controls-position="right" style="width: 100%;" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button link @click="crud.cancelCU">Cancel</el-button>
          <el-button :loading="crud.status.cu === 2" type="primary" @click="crud.submitCU">Confirm</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- Data table: ref must be named "table" -->
    <el-table
      ref="table"
      v-loading="crud.loading"
      :data="crud.data"
      style="width: 100%;"
      @selection-change="crud.selectionChangeHandler"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column type="index" :index="crud.getRowIndex" label="#" width="72" />
      <el-table-column prop="name" label="Name" />
      <el-table-column prop="sort" label="Sort" width="90" />
      <el-table-column prop="createTime" label="Created At" width="165" />
      <el-table-column
        v-if="checkPer(['demo:edit', 'demo:del'])"
        label="Actions"
        width="130px"
        align="center"
        fixed="right"
      >
        <template #default="scope">
          <udOperation :data="scope.row" :permission="permission" />
        </template>
      </el-table-column>
    </el-table>

    <!-- Pagination -->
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
      title: 'Demo',
      url: 'api/demo',
      sort: ['sort,asc', 'id,desc'],
      crudMethod: { ...crudDemo }
    })
  },
  data() {
    return {
      // Since v3.0 / v2.0, super_admin passes automatically so 'admin' can be omitted (kept compatible with older versions)
      permission: {
        add: ['demo:add'],
        edit: ['demo:edit'],
        del: ['demo:del']
      },
      rules: {
        name: [{ required: true, message: 'Please enter a name', trigger: 'blur' }]
      }
    }
  }
}
</script>
```

### Option 2: Multi-File Modular Split (e.g., Job Management)

When filters or form fields grow large, organize the page like `src/views/system/job/`:

```text
src/views/system/job/
├── index.vue          # Mixes in presenter() only; owns the table and overall assembly
└── module/
    ├── header.vue     # Mixes in header() only; owns the search bar
    └── form.vue       # Mixes in form(defaultForm) only; owns the create/edit dialog
```

- **Main page `index.vue`**: initializes `crud` via `cruds()` and renders `<eHeader />`, `<crudOperation />`, `<el-table ref="table">`, `<pagination />`, and `<eForm />`.
- **Search bar `module/header.vue`**: mixes in `mixins: [header()]`, gaining direct access to `crud.props.searchToggle`, `query.name`, `crud.toQuery`, and `<rrOperation />`.
- **Form dialog `module/form.vue`**: mixes in `mixins: [form(defaultForm)]`, gaining direct access to `crud.status.cu`, `crud.status.title`, `form.name`, `crud.cancelCU`, and `crud.submitCU`.

## Complete `CRUD(options)` Reference

All options supported when calling `CRUD(options)` inside `cruds()`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `''` | Entity title used in dialog titles (`新增<title>` / `编辑<title>`) and export filenames (`<title>数据.xlsx`). |
| `url` | `String` | `''` | List endpoint path (e.g. `'api/job'`). Export defaults to `url + '/download'`. |
| `crudMethod` | `Object` | `{ add, edit, del }` | Object providing create, update, and delete API methods (typically `{ ...crudApi }`). |
| `idField` | `String` | `'id'` | Primary key field name. Must be set when the backend uses a non-`id` key (e.g. `pictureId`), along with `sort` and table `row-key`. |
| `sort` | `String \| Array` | `['id,desc']` | **JPA edition only.** Default sort rule (single string or array, e.g. `['jobSort,asc', 'id,desc']`). Must be whitelisted if the endpoint uses `@AllowedSortFields`. |
| `query` | `Object` | `{}` | Default search criteria. **Declare every resettable filter field here** so `resetQuery()` restores it properly. |
| `params` | `Object` | `{}` | Extra query parameters attached to list requests (not directly bound to inputs, but cleared by `resetQuery()`). |
| `optShow` | `Object` | `{ add: true, edit: true, del: true, download: true, reset: true }` | Toggles visibility of built-in buttons in `CRUD.operation` and `RR.operation`. |
| `queryOnPresenterCreated` | `Boolean` | `true` | Whether to call `toQuery()` automatically when `presenter` is created. Set to `false` for drawers/sub-tables and trigger manually on open. |
| `time` | `Number` | `0` (JPA) / `50` (MP) | Delay in ms before clearing `crud.loading` after a request finishes, reducing flicker. |
| `tag` | `String` | `'default'` | Instance identifier used when multiple CRUD instances coexist on one page (bind children with `crud-tag`). |
| `msg` | `Object` | `{ submit: '提交成功', add: '新增成功', edit: '编辑成功', del: '删除成功' }` | Success notification messages shown in the top-right corner; override as needed. |
| `debug` | `Boolean` | `false` | Logs every `callVmHook` invocation to the console—handy when debugging hook execution order. |

::: tip Pagination Differences: JPA vs. MyBatis-Plus
Both editions are pre-adapted in `src/components/Crud/crud.js`, so page code stays identical. Only two underlying query parameters differ:
- **JPA (`eladmin-jpa`)**: Spring Data JPA uses 0-based pages, so `getQueryParams()` sends `page: crud.page.page - 1` along with `sort`.
- **MyBatis-Plus (`eladmin-mp`)**: Uses 1-based pages, so `getQueryParams()` sends `page: crud.page.page` without a default `sort` parameter.
- In both editions, `crud.getRowIndex` generates continuous 1-based row numbers across pages:
  ```html
  <el-table-column type="index" :index="crud.getRowIndex" label="#" width="72" />
  ```
:::

## `crud` Instance Quick Reference

### Reactive State Properties

| Property | Description |
| --- | --- |
| `crud.data` | Current page rows (from `data.content`) |
| `crud.loading` | Table loading state; bind to `v-loading="crud.loading"` |
| `crud.selections` | Currently selected rows (pair with `@selection-change="crud.selectionChangeHandler"`) |
| `crud.page` | Pagination object `{ page, size, total }` |
| `crud.query` / `crud.params` | Search filters and additional query parameters |
| `crud.form` | Active create/edit form model |
| `crud.status` | Dialog state machine (`add`, `edit`, `cu`, `title`; see the next page) |
| `crud.dataStatus` | Per-row status keyed by primary key: `{ [id]: { edit, delete } }` |
| `crud.downloadLoading` / `crud.delAllLoading` | Loading states for export and batch-delete buttons |
| `crud.props` | Dynamic extension state container (built-in `searchToggle`, `table`, etc.) |

::: warning Share Custom State via `crud.updateProp`
When sharing custom state across components (instead of attaching ad-hoc fields directly onto `crud`), write via `crud.updateProp(name, value)` and read via `crud.props.name` to keep the instance clean and consistently reactive:
```js
this.crud.updateProp('extraVisible', true)
// Read directly in child templates: v-if="crud.props.extraVisible"
```
:::

### Core Methods

| Method | Description |
| --- | --- |
| `crud.toQuery()` | Resets page number to `1` and refreshes the list (call on Enter or filter change) |
| `crud.refresh()` | Reloads the current page (returns a `Promise`) |
| `crud.resetQuery(toQuery = true)` | Restores `query` to `defaultQuery`, clears `params`, and runs `toQuery()` by default |
| `crud.toAdd()` | Resets the form and opens the create dialog |
| `crud.toEdit(row)` | Deep-clones `row` into the form and opens the edit dialog |
| `crud.cancelCU()` | Closes the dialog, resets the form, and clears validation errors |
| `crud.submitCU()` | Validates `ref="form"` and dispatches `doAdd()` or `doEdit()` on success |
| `crud.doDelete(row \| rows)` | Deletes one or more rows and handles stepping back a page when removing the last item on the final page (`dleChangePage`) |
| `crud.doExport()` | Exports Excel using the active query parameters |
| `crud.resetForm(data?)` | Resets the form to `data` or `defaultForm`, strips `createTime`/`updateTime`/`createBy`/`updateBy`, and clears validation |
| `crud.getRowIndex(index)` | Returns a continuous 1-based row index across pages |
| `crud.getDataId(row)` | Reads a row's primary key using `idField` |
| `crud.getDataStatus(id)` | Returns the row-level `edit` / `delete` status object |
| `crud.notify(title, type)` | Shows a consistent top-right notification (`CRUD.NOTIFICATION_TYPE.SUCCESS / WARNING / INFO / ERROR`) |
| `crud.attchTable()` | Binds `$refs.table` to `crud.props.table` and attaches lazy tree expansion tracking |
| `crud.selectChange` / `crud.selectAllChange` | Cascading parent-child selection helpers for tree tables |
