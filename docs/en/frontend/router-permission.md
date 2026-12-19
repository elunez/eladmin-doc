---
title: Routing & Permissions
---

# Routing & Permissions

## Dynamic Route Loading

ELADMIN's sidebar menus and page routes are issued dynamically by the backend according to the signed-in user's roles. The entry point is the global navigation guard `router.beforeEach` in `src/router/index.js`:

1. When the user is signed in (a token exists) but `userStore.roles` is empty, it calls `await userStore.GetInfo()` to populate role codes in `userStore.roles` and menu permission codes in `userStore.permissions`.
2. Next, it calls `await loadMenus(to)`, fetching the menu tree from `GET /api/menus/build`.
3. `filterAsyncRouter` converts backend component path strings (such as `system/user/index`) into lazily loaded Vue components via `import.meta.glob`, then registers each route with `router.addRoute(...)`.
4. If loading fails, the user is signed out and the page reloads to reset the router instance.

```js
// src/router/index.js (excerpt)
if (userStore.roles.length === 0) {
  try {
    await userStore.GetInfo()
    return await loadMenus(to)
  } catch (e) {
    try {
      await userStore.LogOut()
    } catch (err) {
      // Ignore logout errors
    }
    location.reload() // Re-instantiate vue-router to avoid stale routes
    return false
  }
}
```

## Route Configuration Options

Common options when declaring static routes (such as login, dashboard, user center, 401/404) in `src/router/routers.js`:

```js
// Hide from the sidebar when true (e.g., 401, login, detail subpages)
hidden: true // default: false

// Disables clicking this item in the breadcrumb when set to 'noredirect'
redirect: 'noredirect'

// With >1 child, routes collapse into a nested menu; with 1 child, it is hoisted to root by default.
// Set alwaysShow: true to bypass hoisting and always show the parent directory.
alwaysShow: true

// Route name; required for <keep-alive> caching and must match the Vue component's name option
name: 'Job'
meta: {
  title: 'Job Management', // Title shown in sidebar, breadcrumb, and TagsView
  icon: 'Steve-Jobs',      // SVG icon filename under src/assets/icons/svg
  noCache: false,          // Disable page caching when true (default: false)
  breadcrumb: true,        // Hide from breadcrumb when false
  affix: false             // Pin tab in TagsView so it cannot be closed (e.g., Home)
}
```

::: warning About Page Caching (keep-alive)
When **Menu Cache** is enabled in Menu Management, the configured **Component Name** must **exactly match** (case-sensitive) the exported `name` option of the target `.vue` file; otherwise `<keep-alive>` cannot match and cache the page.
:::

## Adding Custom SVG Icons

If the built-in icons are not enough, download `.svg` files from [iconfont.cn](https://www.iconfont.cn/) or any other SVG library and drop them into `src/assets/icons/svg/`. The built-in SVG sprite plugin in `vite.config.js` scans and bundles them automatically, and the icon picker in Menu Management discovers them via `import.meta.glob`.

![Download SVG icons from iconfont](/images/2022/5c9c93ce6a575.gif)

Render them anywhere in Vue templates using `<svg-icon>`, setting `icon-class` to the filename without the `.svg` extension:

```html
<svg-icon icon-class="password" />
```

## Adding Static Route Menus

Not every page belongs in the database. Public authenticated pages accessible to all users—such as the user profile center—can be declared directly in `src/router/routers.js`:

```js
{
  path: '/user',
  component: Layout,
  hidden: true,
  redirect: 'noredirect',
  children: [
    {
      path: 'center',
      component: () => import('@/views/system/user/center.vue'),
      name: 'User Center',
      meta: { title: 'User Center', icon: 'user' }
    }
  ]
}
```

## Configuring Dynamic Menus

Under **System → Menu Management**, you can manage three node types—**Directory**, **Menu**, and **Button**—with up to **4 levels** of nesting, external links, and custom icons. The list loads the full tree (`GET /api/menus` / `GET /api/menus/tree`), supporting type filtering, expand/collapse all, and inline **Add Child** with built-in depth/hierarchy validation (buttons cannot have child nodes). Only the super administrator (`super_admin`) can create, edit, or delete menus. Button permission codes must not be `admin` or `super_admin`, nor start with `ROLE_`.

### Adding an External Link Menu

The route path must start with `https://` or `http://`, with **External Link** set to **Yes**:

![Add external link menu](/images/2026/menu-link.png)

### Adding an Internal Menu

- **External Link**: Select **No**
- **Menu Cache**: Select **Yes** to preserve component state across tab switches (requires setting **Component Name** to match the component's `name`)
- **Visible**: Select **No** to keep the route accessible while hiding it from the sidebar (useful for hidden subpages opened from a list)
- **Route Path**: URL path segment (prefix top-level directories with `/`; omit `/` for child menus)
- **Component Name**: Exported `name` of the page component (required when caching is enabled)
- **Component Path**: Path relative to `src/views/`, e.g. `system/job/index` (omit the `.vue` suffix)

![Edit internal menu](/images/2026/menu-internal.png)

### Assigning Menu Permissions

After creating menus and button permission nodes, open **System → Role Management**, edit the target role, switch to the **Menu Permissions** tab, check the required nodes, and save. Changes take effect once the user signs in again. The dialog supports search, expand/collapse all, select all, and **parent-child linkage** toggling. The role table displays only the menu count and fetches details on demand when editing. The built-in `super_admin` role holds all permissions by default with a read-only menu tree:

![Assign role menu permissions](/images/2026/role-menu.png)

## Button, Column, and Role-Code Access Control

`src/main.js` globally registers the menu permission directive `v-permission`, the role-code directive `v-role` (source: `src/components/Permission/`), and the helper methods `checkPer()` / `checkRole()` (source: `src/utils/permission.js`, attached to `app.config.globalProperties`). No per-page import is needed.

Matching rule: pass an array of permission codes or role codes. **Access is granted if the current user matches any entry in the array**, and the built-in `super_admin` always passes automatically. In new code, pass `['user:add']` directly to `v-permission` / `checkPer()` without hardcoding `'admin'` (legacy arrays containing `'admin'` remain compatible):

::: tip Version Differences (JPA v3.0 / MP v2.0 vs. Earlier)
- `v-role`, `checkRole()`, the separated `userStore.permissions`, and automatic `super_admin` bypass without `'admin'` were introduced in **JPA v3.0 / MP v2.0**.
- **JPA v2.9 / MP v1.3 and earlier** only provide `v-permission` and `checkPer()`, and require keeping `'admin'` in the array (e.g. `['admin', 'user:add']`) to allow super admins.
:::

### 1. Using `v-permission` (Buttons & Blocks)

When unauthorized, the directive removes the DOM node from its parent (checked against `userStore.permissions`):

```html
<el-button
  v-permission="['user:add']"
  class="filter-item"
  size="small"
  type="primary"
  plain
  icon="Plus"
  @click="crud.toAdd"
>Add</el-button>
```

### 2. Using `checkPer()` (Table Columns & Dynamic Logic)

Because `<el-table-column>` is an abstract component, a DOM directive cannot cleanly unmount the entire column. Use `v-if="checkPer(...)"` instead, or call `this.checkPer([...])` in JavaScript:

```html
<el-table-column
  v-if="checkPer(['user:edit', 'user:del'])"
  label="Actions"
  width="134"
  align="center"
  fixed="right"
>
  <template #default="scope">
    <udOperation :data="scope.row" :permission="permission" />
  </template>
</el-table-column>
```

### 3. Using `v-role` and `checkRole()` (By Role Code)

When visibility depends on role codes rather than menu/button permissions, use `v-role` or `checkRole()` (checked against `userStore.roles`; `super_admin` passes by default):

```html
<!-- Directive: visible only to users with finance or auditor role (and super_admin) -->
<el-button v-role="['finance', 'auditor']" size="small" type="primary">Finance Review</el-button>

<!-- Method: check role codes on a table column or in JS -->
<el-table-column
  v-if="checkRole(['super_admin'])"
  label="Actions"
  width="136"
  align="center"
  fixed="right"
>
  ...
</el-table-column>
```
