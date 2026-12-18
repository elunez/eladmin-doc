---
title: Data Dictionary
---

# Data Dictionary

## Dictionary Management

Manage business dictionaries under **System → Data Dictionary**. Supported capabilities include:

- **Full-width list + detail drawer**: The main table displays each dictionary's code, name, and **item count (e.g., `8 items`)** without fetching all child items upfront. Click the code, count, or **Items** button to load and edit entries on demand in the right-hand drawer (exports batch-join details on the backend).
- **Tag style (`tagType`)**: Assign an Element Plus tag type per item (`primary` / `success` / `warning` / `danger` / `info`, or leave empty for plain text).
- **Enable/disable (`enabled`)**: Toggle individual items on or off. Disabled items are **excluded from create/edit form options**, while tables and detail views keep the full mapping so historical records retain their labels.
- **Uniqueness validation**: Dictionary codes are globally unique; item values are unique within the same dictionary.

![Data dictionary management and detail drawer](/images/2026/dict-manage.png)

## Using Dictionaries in Components

The dictionary plugin is registered globally (source: `src/components/Dict/index.js` and `src/components/Dict/Dict.js`). Declare a `dicts` array on a Vue component, and the plugin batches all requested codes into a single `GET /api/dictDetail/map` request.

### Exposed Data Structure

After declaring `dicts: ['user_status', 'job_status']`, `this.dict` is attached to the component:

| Property | Contents | Intended Use |
| --- | --- | --- |
| `this.dict.<code>` | Array of **enabled** items only (`enabled !== false`) | Form options such as `<el-select>` and `<el-radio>` |
| `this.dict.label.<code>[value]` | `value → label` map of all items (including disabled) | Display labels in table columns and detail views |
| `this.dict.tagType.<code>[value]` | `value → tagType` map of all items | `<el-tag>` styling in table columns |
| `this.dict.dict.<code>[value]` | Full item object map of all items | When you need complete fields like `enabled` or `dictSort` |

Once all dictionaries finish loading, the component emits a `dictReady` event for initialization logic that depends on dictionary data.

### Example

```vue
<template>
  <div>
    <!-- 1. Form field: automatically shows enabled items only -->
    <el-radio-group v-model="form.enabled">
      <el-radio
        v-for="item in dict.user_status"
        :key="item.id"
        :value="item.value"
      >{{ item.label }}</el-radio>
    </el-radio-group>

    <!-- 2. Table display: full label map (including disabled) + tag style -->
    <el-table-column prop="enabled" label="Status">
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
  // Declare dictionary codes to load; multiple codes are batched into one request
  dicts: ['user_status']
}
</script>
```

::: tip Tip
If the backend returns a boolean or number while dictionary values are strings, align the type when initializing the form (e.g., `form.enabled = form.enabled.toString()`) so radios and selects match the active option properly.
:::
