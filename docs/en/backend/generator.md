---
title: Code Generator
---

# Code Generator

## Overview

ELADMIN includes a visual code generator (located at `eladmin-modules/eladmin-gen`, module `eladmin-gen`; in JPA v2.9 / MP v1.3 and earlier, it was the standalone module `eladmin-generator`). Design your table in the database, then preview, write directly into your project directory, or download a ZIP of complete full-stack CRUD code—including the frontend `@crud/crud` page, API module, and backend Controller, Service, and persistence layer—cutting roughly 80% of repetitive boilerplate.

::: warning Always Disable in Production
The code generator reads database metadata and can write files directly to the server filesystem. **Keep `generator.enabled: false` in production (`application-prod.yml`)** and enable it only during local development.
:::

## Table Design Guidelines

Follow these conventions when creating tables so generated code needs minimal manual editing:

1. **Clear primary key**: Use an auto-increment integer (`BIGINT`) or string primary key with an explicit `PRIMARY KEY` constraint.
2. **Explicit constraints**: Set `NOT NULL` where appropriate; the generator automatically derives required-field validation rules for both frontend forms and backend entities.
3. **Table and column comments**: Frontend table headers, form labels, and backend `@ApiModelProperty` descriptions are read directly from SQL comments.
4. **Standard audit columns**: Keep `create_by`, `update_by`, `create_time`, and `update_time` to align with `BaseEntity`.

Open **System Tools → Code Generator** to see all tables in the current database. The list displays each table's **Configuration Status** (`Configured`, `Configured (Overwrite)`, or `Default`). For new tables, you can click **Preview** or **Download** right away using defaults, or click **Configure** to customize query filters, dictionary bindings, and column visibility. When `generator.enabled` is disabled, the **Generate** button is automatically disabled with a prompt to use preview or download instead.

![Code generator table list and batch download](/images/2026/gen-list.png)

## Configuration & Generation Steps

### 1. Configure Columns

Click **Configure** on a table row. In the **Column Configuration** tab, you can customize each column. On initial sync, auto-increment primary keys and common audit columns (`create_by`, `update_by`, `create_time`, `update_time`) are automatically hidden from forms, and input controls (text input, textarea, or date picker) are inferred from column types:

![Column configuration](/images/2026/gen-config-columns.png)

- **Primary key badge & bulk selection**: Primary key columns display a `PK` badge, and the **Required / List / Form** headers support one-click select-all and toggle.
- **List**: When checked, displays the column in the frontend `<el-table>` (the template automatically includes a continuous cross-page row-index column and overflow tooltips).
- **Form**: When checked, includes the field in the add/edit dialog form with a configurable input type (text, textarea, radio, select, date, etc.).
- **Query type**: Choose `=`, `!=`, `>=`, `<=`, `Like`, `NotNull`, `BetWeen`, etc. to generate query filters (dictionary-bound fields generate dropdown filters automatically; range fields automatically import `DateRangePicker`).
- **Date annotation**: Configure automatic creation/update timestamp annotations (JPA edition only).
- **Dictionary**: Bind a system dictionary code to generate `dicts: [...]` options and tag labels in the table automatically.

### 2. Configure Generation Settings

In the **Generation Configuration** tab, set the author, module name (pick a scanned Maven module from the dropdown or enter one manually, e.g., `eladmin-modules/eladmin-biz` or `eladmin-system`), package path (e.g., `vip.eladmin.biz`), frontend code path, API name, and whether to overwrite existing files. A live **target output path preview** is shown below the form:

![Generation configuration](/images/2026/gen-config-form.png)

### 3. Preview, Generate & Batch Download

- **Preview**: Click **Preview** in the row actions or at the top of the configuration page to inspect generated backend/frontend code and the menu permission SQL script across file tabs (with syntax highlighting for Java / XML / JS / Vue / SQL, target path display, and one-click copy).
- **Save & Generate**: On the configuration page, **Save & Generate** validates the generation settings first, then saves both generation and column configs and writes files directly into your local backend and frontend project directories (prompting for an extra confirmation when overwrite mode is enabled).
- **Single / Batch Download**: Click **Download** on a row or inside the configuration page to export a single-table ZIP. Select multiple tables in the list (selection persists across pages) and click **Batch Download** to export a combined ZIP.

![Code generator preview](/images/2026/gen-preview.png)

## Generated Files & Custom Templates

The generator is powered by **FreeMarker** templates under `eladmin-modules/eladmin-gen/src/main/resources/template/` (previously `eladmin-generator/src/main/resources/template/`). Teams can customize these `.ftl` files to enforce their own coding standards:

```text
eladmin-modules/eladmin-gen/src/main/resources/template/
├── admin/                        # Backend templates
│   ├── Controller.ftl            # REST endpoints & permission annotations
│   ├── Entity.ftl                # Entity class
│   ├── QueryCriteria.ftl         # Query criteria class
│   ├── Service.ftl               # Service interface
│   ├── ServiceImpl.ftl           # Service implementation
│   ├── Repository.ftl / Dto.ftl / Mapper.ftl   # JPA edition only (JPA Repository + MapStruct DTO)
│   └── Mapper.ftl / Mapper-xml.ftl             # MyBatis-Plus edition only (Mapper interface + XML)
├── front/                        # Frontend templates
│   ├── api.ftl                   # src/api/ module
│   └── index.ftl                 # Full management page built on @crud/crud
└── sql/                          # Init script templates (preview & download ZIP only; never written to local source)
    └── menu.sql.ftl              # Menu & list/add/edit/del button permission SQL
```

## Post-Generation Steps

After placing the generated code into your backend and frontend projects, register the menu in the admin UI:

1. **Import menu and button permissions**: Copy `menu.sql` from the preview (or extract `sql/<entity>_menu.sql` from the downloaded ZIP), replace `@parent_id` with your target parent menu ID, and execute it—or manually add the menu and `list/add/edit/del` button permissions under **System Management → Menu Management** (matching the generated `@PreAuthorize("@el.check('<entity>:list/add/edit/del')")`).
2. **Grant role permissions & refresh cache**: Under **System Management → Role Management**, check the new menu and button permissions, save, and sign in again for changes to take effect.
