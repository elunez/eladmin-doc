---
title: 路由与权限
---

# 路由与权限

## 动态路由加载机制

ELADMIN 的侧边栏菜单与页面路由由后端根据当前登录用户的角色动态下发，核心入口位于 `src/router/index.js` 的全局前置守卫 `router.beforeEach`：

1. 用户已登录（存在 Token）但 `userStore.roles` 为空时，先调用 `await userStore.GetInfo()` 拉取用户信息，分别写入角色编码 `userStore.roles` 与菜单权限标识 `userStore.permissions`；
2. 紧接着执行 `await loadMenus(to)`，请求 `GET /api/menus/build` 获取菜单树；
3. 通过 `filterAsyncRouter` 将后端返回的组件路径字符串（如 `system/user/index`）基于 `import.meta.glob` 转换为按需异步加载的 Vue 组件，再经 `router.addRoute(...)` 逐条注册到路由表；
4. 拉取失败时自动登出并刷新页面，重置路由实例。

```js
// src/router/index.js（节选）
if (userStore.roles.length === 0) {
  try {
    await userStore.GetInfo()
    return await loadMenus(to)
  } catch (e) {
    try {
      await userStore.LogOut()
    } catch (err) {
      // 忽略登出异常
    }
    location.reload() // 重新实例化 vue-router，避免残留旧路由
    return false
  }
}
```

## 路由可配置项

在 `src/router/routers.js` 中定义静态路由（如登录页、首页、个人中心、401/404）时，常用配置项如下：

```js
// 设置为 true 时不会出现在左侧菜单栏，如 401、login、详情子页
hidden: true // 默认 false

// 设置为 'noredirect' 时在面包屑导航中不可点击
redirect: 'noredirect'

// 当路由下 children 超过 1 个时会自动折叠为嵌套菜单；仅 1 个时默认提升为根菜单。
// 设置 alwaysShow: true 可忽略此规则，强制显示父级目录。
alwaysShow: true

// 路由名称，开启 <keep-alive> 缓存时必须填写，且要与对应 Vue 组件的 name 一致
name: 'Job'
meta: {
  title: '岗位管理',   // 侧边栏、面包屑与标签栏显示的标题
  icon: 'Steve-Jobs', // src/assets/icons/svg 下的 SVG 图标名
  noCache: false,     // 为 true 时不缓存页面（默认 false）
  breadcrumb: true,   // 为 false 时不显示在面包屑中
  affix: false        // 为 true 时固定在顶部标签栏不可关闭（如首页）
}
```

::: warning 关于页面缓存（keep-alive）
若菜单管理中启用了「菜单缓存」，必须确保后台填写的 **组件名称** 与对应 `.vue` 文件中导出的 `name` 选项**完全一致**（区分大小写），否则 `<keep-alive>` 无法匹配并缓存该页面。
:::

## 添加自定义 SVG 图标

如果内置图标库无法满足业务需求，可从 [iconfont.cn](https://www.iconfont.cn/) 或其他 SVG 图标库下载 `.svg` 文件，直接放入 `src/assets/icons/svg/` 目录即可（`vite.config.js` 内置的 SVG Sprite 插件会自动扫描并打包注册，菜单管理的图标选择器也会通过 `import.meta.glob` 自动扫描该目录）。

![从 iconfont 下载 SVG 图标](/images/2022/5c9c93ce6a575.gif)

在任意 Vue 模板中使用 `<svg-icon>` 渲染，其中 `icon-class` 为去掉 `.svg` 后缀的文件名：

```html
<svg-icon icon-class="password" />
```

## 添加静态路由菜单

并非所有页面都需要录入数据库，像个人中心这类所有登录用户都可访问的公共页面，直接配置在 `src/router/routers.js` 中即可：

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
      name: '个人中心',
      meta: { title: '个人中心', icon: 'user' }
    }
  ]
}
```

## 配置动态菜单

在「系统管理 → 菜单管理」中可在线维护 **目录、菜单、按钮** 三种节点，支持最多 **4 级** 嵌套菜单、外链跳转以及自定义图标。列表页以全量树（`GET /api/menus` / `GET /api/menus/tree`）展示，支持按类型筛选、一键展开/折叠全部与行内「新增下级」，内置层级校验（按钮节点下不可挂载子节点），且仅超级管理员（`super_admin`）可执行菜单的新增、编辑和删除；按钮权限标识禁止使用 `admin`、`super_admin` 或 `ROLE_` 前缀。

### 添加外链菜单

路由地址必须以 `https://` 或 `http://` 开头，并将「外链菜单」设为 **是**：

![添加外链菜单](/images/2026/menu-link.png)

### 添加内部菜单

- **外链菜单**：选择「否」
- **菜单缓存**：选「是」后，切换标签页会保留当前页面状态（需同步填写与组件 `name` 一致的**组件名称**）
- **菜单可见**：选择「否」时路由仍可访问，但不在左侧菜单栏显示（适合列表跳转的隐藏子页）
- **路由地址**：浏览器 URL 路径片段（一级目录建议带 `/` 前缀，子菜单不要带 `/`）
- **组件名称**：对应页面组件导出的 `name`，开启缓存时必填
- **组件路径**：相对于 `src/views/` 的组件路径，例如 `system/job/index`（无需写 `.vue` 后缀）

![编辑内部菜单](/images/2026/menu-internal.png)

### 分配菜单权限

创建完菜单和按钮权限节点后，在「系统管理 → 角色管理」中编辑目标角色，切到弹窗内的 **菜单权限** 标签页勾选对应节点并保存，用户重新登录后即可生效。弹窗内置菜单搜索、一键展开/折叠、全选与**父子联动**切换；角色列表仅展示菜单数量并在点击编辑时按需拉取详情；内置超级管理员（`super_admin`）默认拥有全部权限，菜单树呈只读状态：

![角色菜单权限分配](/images/2026/role-menu.png)

## 按钮、列级与角色编码权限控制

前端在 `src/main.js` 中已全局注册菜单权限指令 `v-permission`、角色编码指令 `v-role`（源码：`src/components/Permission/`）与全局判断方法 `checkPer()` / `checkRole()`（源码：`src/utils/permission.js`，挂载于 `app.config.globalProperties`），无需在页面单独引入。

判定规则：接收权限标识或角色编码数组，**只要当前用户命中数组中任意一项即放行**，且两者均对内置超级管理员（`super_admin`）自动放行（新代码 `v-permission` / `checkPer()` 可直接传入 `['user:add']`，无需再硬写 `'admin'`，同时也兼容历史数组写法）：

::: tip 版本差异（JPA v3.0 / MP v2.0 与旧版）
- `v-role`、`checkRole()`、拆分的 `userStore.permissions` 以及超级管理员免写 `'admin'` 自动放行均自 **JPA v3.0 / MP v2.0** 引入；
- **JPA v2.9 / MP v1.3 及之前版本**仅提供 `v-permission` 与 `checkPer()`，且需在权限数组中保留 `'admin'`（如 `['admin', 'user:add']`）才能放行超级管理员。
:::

### 1. 使用指令 `v-permission`（适合按钮、区块）

无权限时指令会自动将该 DOM 节点从父节点移除（校验 `userStore.permissions`）：

```html
<el-button
  v-permission="['user:add']"
  class="filter-item"
  size="small"
  type="primary"
  plain
  icon="Plus"
  @click="crud.toAdd"
>新增</el-button>
```

### 2. 使用方法 `checkPer()`（适合表格列、动态逻辑）

`<el-table-column>` 属于抽象组件，直接挂载 DOM 指令无法正确卸载整列，应配合 `v-if="checkPer(...)"` 控制列显隐；在 JS 逻辑中也可直接调用 `this.checkPer([...])`：

```html
<el-table-column
  v-if="checkPer(['user:edit', 'user:del'])"
  label="操作"
  width="134"
  align="center"
  fixed="right"
>
  <template #default="scope">
    <udOperation :data="scope.row" :permission="permission" />
  </template>
</el-table-column>
```

### 3. 使用指令 `v-role` 与方法 `checkRole()`（按角色编码控制）

当功能需要按角色编码（而非按钮菜单权限）控制显隐时，使用 `v-role` 或 `checkRole()`（校验 `userStore.roles`，超级管理员 `super_admin` 默认放行）：

```html
<!-- 指令方式：仅拥有 finance 或 auditor 角色编码（及超管）可见 -->
<el-button v-role="['finance', 'auditor']" size="small" type="primary">财务复核</el-button>

<!-- 方法方式：表格列或 JS 逻辑中校验角色编码 -->
<el-table-column
  v-if="checkRole(['super_admin'])"
  label="操作"
  width="136"
  align="center"
  fixed="right"
>
  ...
</el-table-column>
```
