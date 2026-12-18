---
title: CRUD Components
---

# CRUD Components

## Overview of the Four Built-In Components

Alongside the core `crud.js` module, `src/components/Crud/` provides four ready-to-use UI components. Each mixes in `crud()` or `pagination()` internally, so dropping it anywhere inside a CRUD page binds it automatically to the parent `crud` instance:

| Component | Import Path | Placement | Core Capability |
| --- | --- | --- | --- |
| `rrOperation` | `@crud/RR.operation` | End of search bar | **Search** and **Reset** buttons |
| `crudOperation` | `@crud/CRUD.operation` | Toolbar above table | Left: **Add / Edit / Delete / Export** + custom slots; Right: **Toggle Search / Refresh / Column Visibility** |
| `udOperation` | `@crud/UD.operation` | Table **Actions** column | Inline **Edit** and **Delete** (with mutually exclusive confirmation popover) |
| `pagination` | `@crud/Pagination` | Below table | Syncs current page, page size, and total count |

## 1. `CRUD.operation` (Top Toolbar)

Located at `src/components/Crud/CRUD.operation.vue`. The left side handles create/batch actions; the right side provides search collapse, manual refresh, and dynamic column visibility.

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `permission` | `Object` | `{ add: [], edit: [], del: [] }` | Permission arrays per button, applied via `v-permission` internally. |
| `hiddenColumns` | `Array` | `[]` | Column `prop` (or `label`) names **hidden by default** on init; users can still re-enable them in the column picker. |
| `ignoreColumns` | `Array` | `[]` | Column names **excluded** from the column visibility picker (e.g., pinned or special columns). |

### Slots

| Slot | Position | Common Use Cases |
| --- | --- | --- |
| `left` | **Before** the built-in **Add** button | High-priority custom primary buttons (e.g., **Sync**, **Upload**) |
| `beforeDownload` | **Between** **Delete** and **Export** | Auxiliary buttons such as **Import** or batch operations |
| `right` | **After** the built-in **Export** button | Feature extensions (e.g., **Logs** in Scheduled Jobs, **Reset Password** in User Management) |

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
    >Logs</el-button>
  </template>
</crudOperation>
```

### Built-In Behavior

- **Edit button**: enabled only when `crud.selections.length === 1`; calls `crud.toEdit(crud.selections[0])`.
- **Delete button**: enabled when `crud.selections.length > 0`; confirms via `this.$confirm` before calling `crud.doDelete(crud.selections)`.
- **Export button**: calls `crud.doExport()` and shows `crud.downloadLoading` while running.
- **Button toggles**: configured via `CRUD({ optShow: { add, edit, del, download, reset } })`; set any key to `false` to hide it.
- **Dynamic column visibility**: watches `crud.props.table`, discovers all standard columns with `prop`, syncs **Select All / Indeterminate** state (including when `hiddenColumns` is provided), and keeps at least 1 column visible at all times.

::: tip Column Visibility Not Working?
1. Verify `<el-table>` has `ref="table"`.
2. Verify each toggleable `<el-table-column>` defines both `prop` and `label`.
3. If the table is wrapped in `v-if`, call `this.crud.attchTable()` once it renders so the toolbar captures the table instance.
:::

## 2. `RR.operation` (Search & Reset)

Located at `src/components/Crud/RR.operation.vue`. Place it right after the last filter control:

```html
<div v-if="crud.props.searchToggle">
  <el-input v-model="query.blurry" clearable size="small" placeholder="Search keywords" style="width: 200px;" class="filter-item" @keyup.enter="crud.toQuery" />
  <date-range-picker v-model="query.createTime" class="date-item" />
  <rrOperation />
</div>
```

- **Search button**: calls `crud.toQuery()` (resets to page 1 and fetches).
- **Reset button**: rendered only when `crud.optShow.reset` is `true`; calls `crud.resetQuery()` (restores `defaultQuery`, clears `params`, and re-queries).

## 3. `UD.operation` (Inline Edit & Delete)

Located at `src/components/Crud/UD.operation.vue`. Place inside the `#default="scope"` slot of the right-hand **Actions** column.

### Props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `data` | `Object` | Yes | — | Current row object (`scope.row`) |
| `permission` | `Object` | Yes | — | Permission config object (reads `permission.edit` and `permission.del`) |
| `disabledEdit` | `Boolean` | No | `false` | Disables the row's **Edit** button (e.g., for the built-in super admin) |
| `disabledDle` | `Boolean` | No | `false` | Disables the row's **Delete** button (**note kebab-case spelling: `:disabled-dle`**) |
| `msg` | `String` | No | `'确定删除本条数据吗？'` | Prompt text inside the delete confirmation popover |

::: warning Prop Spelling Note
In the source code, the prop to disable the delete button is spelled `disabledDle` (`:disabled-dle` in templates), **not `disabled-del`**.
:::

```html
<!-- Since v3.0 / v2.0, super_admin passes automatically so 'admin' can be omitted (kept compatible with older versions) -->
<el-table-column
  v-if="checkPer(['dept:edit', 'dept:del'])"
  label="Actions"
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
      msg="Are you sure you want to delete this item and any child nodes? This cannot be undone."
    />
  </template>
</el-table-column>
```

### Interaction Details

- **Single active popover**: opening the delete confirmation popover on one row automatically closes any open popover on other rows; clicking outside dismisses it as well.
- **Row-level loading**: after confirming deletion, the button binds to `crud.dataStatus[crud.getDataId(data)].delete === 2` to prevent duplicate clicks.

## 4. `Pagination`

Located at `src/components/Crud/Pagination.vue`. Place directly beneath `<el-table>` with no props required:

```html
<pagination />
```

Internally equivalent to:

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

- Changing the page size resets the current page to `1` and reloads automatically.
- On pages with multiple CRUD instances, all four components accept `crud-tag="xxx"` to target a specific instance:

```html
<crudOperation crud-tag="order" :permission="orderPerm" />
<udOperation crud-tag="order" :data="scope.row" :permission="orderPerm" />
<pagination crud-tag="order" />
```
