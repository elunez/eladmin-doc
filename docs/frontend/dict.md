---
title: 数据字典
---

# 数据字典

## 字典管理能力

在「系统管理 → 字典管理」中维护业务字典，当前版本支持：

- **全宽列表 + 抽屉维护**：主表按行展示字典编码、字典名称与**字典项数量统计（如 `8 项`）**，不再在列表接口中返回全量明细；点击编码、数量或「字典项」按钮在右侧抽屉内按需加载并维护明细（导出时后端按需批量关联明细）。
- **标签样式（`tagType`）**：每个字典项可选配置 Element Plus 标签风格（`primary` / `success` / `warning` / `danger` / `info` 或留空纯文本）。
- **启停状态（`enabled`）**：支持对单个字典项启用或停用。停用后的字典项**不会出现在新建/编辑表单的可选项中**，但列表和详情页的译文回显仍会保留完整映射，避免历史数据丢失标签。
- **唯一性校验**：字典编码全局唯一，同一字典下的字典值唯一。

![字典管理与字典项抽屉](/images/2026/dict-manage.png)

## 在组件中使用数据字典

前端已全局注册字典插件（源码位于 `src/components/Dict/index.js` 和 `src/components/Dict/Dict.js`）。在 Vue 组件中声明 `dicts` 数组即可，插件会自动将多个字典编码合并为一次 `GET /api/dictDetail/map` 批量请求加载。

### 暴露的数据结构

声明 `dicts: ['user_status', 'job_status']` 后，组件内自动挂载 `this.dict`：

| 属性 | 内容 | 适用场景 |
| --- | --- | --- |
| `this.dict.<编码>` | 仅包含**已启用**（`enabled !== false`）的字典项数组 | 下拉框 `<el-select>`、单选框 `<el-radio>` 等表单选项 |
| `this.dict.label.<编码>[value]` | 全量字典项（含已停用项）的「值 → 标签」映射 | 表格列与详情页文案回显 |
| `this.dict.tagType.<编码>[value]` | 全量字典项的「值 → 标签样式」映射 | 表格列 `<el-tag>` 颜色渲染 |
| `this.dict.dict.<编码>[value]` | 全量字典项完整对象映射 | 需要读取 `enabled`、`dictSort` 等完整字段时 |

字典全部加载完成后，组件会触发 `dictReady` 事件，可在需要依赖字典数据的初始化逻辑中监听。

### 使用示例

```vue
<template>
  <div>
    <!-- 1. 表单项：自动只展示启用状态的字典项 -->
    <el-radio-group v-model="form.enabled">
      <el-radio
        v-for="item in dict.user_status"
        :key="item.id"
        :value="item.value"
      >{{ item.label }}</el-radio>
    </el-radio-group>

    <!-- 2. 列表回显：含停用项的完整标签 + 标签样式 -->
    <el-table-column prop="enabled" label="状态">
      <template #default="scope">
        <el-tag
          size="small"
          :type="dict.tagType.user_status[scope.row.enabled] || 'info'"
        >
          {{ dict.label.user_status[scope.row.enabled] }}
        </el-tag>
      </template>
    </el-table-column>
  </div>
</template>

<script>
export default {
  // 声明需要加载的字典编码，多个编码会自动合并为一次批量请求
  dicts: ['user_status']
}
</script>
```

::: tip 提示
表单绑定字段如果后端返回的是布尔值或数字，而字典值是字符串，请留意表单初始化时做好类型对齐（如 `form.enabled = form.enabled.toString()`），避免单选框或下拉框无法命中已选项。
:::
