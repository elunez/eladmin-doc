---
title: 组件与工具
---

# 组件与工具

本文汇总二次开发时最高频复用的内置业务组件与工具函数，方便直接复制调用。

## 1. 日期范围选择器（`DateRangePicker`）

源码位于 `src/components/DateRangePicker/index.vue`，基于 Element Plus `DatePicker` 二次封装，开箱提供：

- 内置快捷时间段（今天、昨天、最近一周、最近 30 天等，来自 `src/utils/shortcuts.js`）；
- 默认 `value-format="YYYY-MM-DD HH:mm:ss"`（Day.js 规范），默认起止时间为当天的 `00:00:00` 与 `23:59:59`；
- 绑定到 `query.createTime` 后，直接与后端 `@Query(type = Query.Type.BETWEEN)` 字段无缝对接。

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

## 2. 图标选择器与 SVG 图标（`IconSelect` / `SvgIcon`）

- `SvgIcon`（已全局注册）：渲染 `src/assets/icons/svg/` 下的任意 SVG 图标；
- `IconSelect`（源码 `src/components/IconSelect/index.vue`）：配合 `<el-popover>` 实现带搜索过滤的图标下拉选择。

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
      <el-input v-model="form.icon" placeholder="点击选择图标" readonly>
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

## 3. 树形选择框（Element Plus `el-tree-select`）

用于部门选择、上级菜单选择等树状层级表单，内置支持异步懒加载子节点与编辑态 `cache-data` 回显（配套工具函数位于 `src/utils/tree.js`）：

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
    placeholder="选择上级部门"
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

## 4. 富文本、Markdown 与其他内置组件

### 富文本（`WangEditor`）

源码位于 `src/components/WangEditor/index.vue`，基于 **@wangeditor-next/editor-for-vue** 封装，已内置本地图片上传对接（调用 `upload(imagesUploadApi, file)` 并自动插入图片链接），支持 `v-model` 与 `:editor-height`：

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

### Markdown（`md-editor-v3`）

项目内置 `md-editor-v3` 作为 Vue 3 Markdown 编辑器，示例页面位于 `src/views/components/MarkDown.vue`（已对接图片上传），详细配置参考 [md-editor-v3 文档](https://imzbf.github.io/md-editor-v3/)。

### 头像裁剪（`AvatarCropper`）与数字滚动（`CountTo`）

- `src/components/AvatarCropper/index.vue`：基于 `cropperjs` + `el-dialog` 封装的头像裁剪上传弹窗（用于个人中心）；
- `src/components/CountTo/index.vue`：零依赖 `requestAnimationFrame` 数字滚动组件（用于首页 KPI 指标卡）；
- `src/components/Echarts/BaseChart.vue`：基于 **ECharts 6** 封装的自适应图表组件（自动响应容器尺寸与侧边栏折叠）。

## 5. 代码展示组件（`JavaEdit` / `YamlEdit`）

基于 [CodeMirror](https://github.com/codemirror/CodeMirror) 封装，用于代码生成预览、日志/配置高亮展示（源码分别位于 `src/components/JavaEdit/` 与 `src/components/YamlEdit/`）：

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

## 6. 常用工具函数（`src/utils/`）

| 文件 | 常用导出 | 用途 |
| --- | --- | --- |
| `src/utils/index.js` | `parseTime(time, cFormat)` | 将时间戳或 `Date` 格式化为 `{y}-{m}-{d} {h}:{i}:{s}` |
| `src/utils/index.js` | `formatTime(time, option)` | 相对时间展示（如「刚刚」「5分钟前」） |
| `src/utils/index.js` | `downloadFile(obj, name, suffix)` | 将后端返回的 `Blob` 触发浏览器下载（自动附加日期后缀） |
| `src/utils/index.js` | `debounce(func, wait, immediate)` | 防抖函数，适合窗口尺寸变化、搜索输入节流 |
| `src/utils/validate.js` | `validEmail` / `isvalidPhone` / `isExternal` / `validateURL` | 表单规则校验器（邮箱、手机号、外链、URL 等） |
| `src/utils/clipboard.js` | `handleClipboard(text, event)` | 一键复制文本到剪贴板并弹出结果提示 |
| `src/utils/permission.js` | `checkPer(value)` / `checkRole(value)` | 全局原型方法，校验当前用户是否具备指定权限标识或角色编码（超级管理员默认放行） |
