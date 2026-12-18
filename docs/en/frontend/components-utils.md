---
title: Components & Utils
---

# Components & Utils

A quick reference of the most frequently reused built-in components and utility helpers for custom development.

## 1. Date Range Picker (`DateRangePicker`)

Located at `src/components/DateRangePicker/index.vue`, wrapping Element Plus `DatePicker` with:

- Built-in preset ranges (today, yesterday, last 7 days, last 30 days, etc., from `src/utils/shortcuts.js`).
- Default `value-format="YYYY-MM-DD HH:mm:ss"` (Day.js syntax), defaulting start/end times to `00:00:00` and `23:59:59`.
- Binds directly to `query.createTime` to pair with backend `@Query(type = Query.Type.BETWEEN)` fields.

```vue
<template>
  <date-range-picker v-model="query.createTime" class="date-item" />
</template>

<script>
import DateRangePicker from '@/components/DateRangePicker'
export default {
  components: { DateRangePicker }
}
</script>
```

## 2. Icon Picker & SVG Icon (`IconSelect` / `SvgIcon`)

- `SvgIcon` (globally registered): renders any SVG icon under `src/assets/icons/svg/`.
- `IconSelect` (`src/components/IconSelect/index.vue`): pairs with `<el-popover>` to provide a searchable icon dropdown.

```vue
<template>
  <el-popover
    placement="bottom-start"
    width="450"
    trigger="click"
    @show="$refs['iconSelect'].reset()"
  >
    <IconSelect ref="iconSelect" @selected="name => (form.icon = name)" />
    <template #reference>
      <el-input v-model="form.icon" placeholder="Click to select an icon" readonly>
        <template #prefix>
          <svg-icon v-if="form.icon" :icon-class="form.icon" class="el-input__icon" />
          <el-icon v-else class="el-input__icon"><Search /></el-icon>
        </template>
      </el-input>
    </template>
  </el-popover>
</template>

<script>
import IconSelect from '@/components/IconSelect'
export default {
  components: { IconSelect }
}
</script>
```

## 3. Tree Select (Element Plus `el-tree-select`)

Used for hierarchical fields such as department or parent menu selection, supporting lazy child loading and `cache-data` display in edit mode (helpers in `src/utils/tree.js`):

```vue
<template>
  <el-tree-select
    v-model="form.pid"
    :data="depts"
    :cache-data="deptCacheData"
    :props="{ value: 'id', label: 'label', children: 'children', isLeaf: 'isLeaf' }"
    node-key="id"
    lazy
    :load="loadDepts"
    check-strictly
    clearable
    style="width: 100%;"
    placeholder="Select parent department"
  />
</template>

<script>
import { getDepts } from '@/api/system/dept'
import { normalizeDeptNodes } from '@/utils/tree'

export default {
  data() {
    return { depts: [], deptCacheData: [] }
  },
  methods: {
    loadDepts(node, resolve) {
      if (node.level === 0) {
        return resolve(this.depts)
      }
      getDepts({ enabled: true, pid: node.data.id }).then(res => {
        resolve(normalizeDeptNodes(res.content || []))
      }).catch(() => resolve([]))
    }
  }
}
</script>
```

## 4. Rich Text, Markdown & Other Built-In Components

### Rich Text (`WangEditor`)

Located at `src/components/WangEditor/index.vue`, wrapping **@wangeditor-next/editor-for-vue** with local image upload wired up (`upload(imagesUploadApi, file)` automatically inserts the returned URL). Supports `v-model` and `:editor-height`:

```vue
<template>
  <wang-editor v-model="form.content" :editor-height="420" />
</template>

<script>
import WangEditor from '@/components/WangEditor'
export default {
  components: { WangEditor }
}
</script>
```

### Markdown (`md-editor-v3`)

The project bundles `md-editor-v3` as its Vue 3 Markdown editor. See the demo at `src/views/components/MarkDown.vue` (with image upload wired up) and the [md-editor-v3 documentation](https://imzbf.github.io/md-editor-v3/) for full options.

### Avatar Cropper (`AvatarCropper`) & Count-Up (`CountTo`)

- `src/components/AvatarCropper/index.vue`: avatar cropping and upload dialog built on `cropperjs` + `el-dialog` (used in the user center).
- `src/components/CountTo/index.vue`: zero-dependency `requestAnimationFrame` animated counter (used in dashboard KPI cards).
- `src/components/Echarts/BaseChart.vue`: responsive **ECharts 6** wrapper that adapts to container resizing and sidebar collapse.

## 5. Code Viewer Components (`JavaEdit` / `YamlEdit`)

Built on [CodeMirror](https://github.com/codemirror/CodeMirror) for code generator previews and syntax-highlighted logs/configs (located in `src/components/JavaEdit/` and `src/components/YamlEdit/`):

```vue
<template>
  <java-edit :value="codeText" height="500px" />
</template>

<script>
import JavaEdit from '@/components/JavaEdit'
export default {
  components: { JavaEdit }
}
</script>
```

## 6. Common Utility Functions (`src/utils/`)

| File | Common Exports | Purpose |
| --- | --- | --- |
| `src/utils/index.js` | `parseTime(time, cFormat)` | Formats a timestamp or `Date` using patterns like `{y}-{m}-{d} {h}:{i}:{s}` |
| `src/utils/index.js` | `formatTime(time, option)` | Relative time display (e.g., "just now", "5 minutes ago") |
| `src/utils/index.js` | `downloadFile(obj, name, suffix)` | Triggers a browser download from a backend `Blob` (appends a date suffix) |
| `src/utils/index.js` | `debounce(func, wait, immediate)` | Debounces frequent calls such as window resize or search input |
| `src/utils/validate.js` | `validEmail` / `isvalidPhone` / `isExternal` / `validateURL` | Form validators for email, phone number, external links, and URLs |
| `src/utils/clipboard.js` | `handleClipboard(text, event)` | Copies text to the clipboard and shows a feedback notification |
| `src/utils/permission.js` | `checkPer(value)` / `checkRole(value)` | Global helpers checking whether the current user has a permission or role code (`super_admin` passes automatically) |
