---
title: Quick Overview
---

# Quick Overview

ELADMIN uses Role-Based Access Control (RBAC). The backend returns menus and permissions per role, and the frontend builds dynamic routes and button-level controls from them.

## Key Features

- Dual-layer control using role codes (with built-in `super_admin`) and endpoint permission identifiers, supporting five standard data scopes, action-aggregated multi-role isolation, and an assignable-role whitelist.
- Built-in full-stack CRUD code generator, reusable table and CRUD helpers, data dictionary components, and centralized exception handling.
- Request rate limiting, online session management, and single-sign-on session control.

## Core Modules

| Area | Description |
| --- | --- |
| System Management | Users (with Excel bulk import), roles, menus, departments, jobs, and data dictionaries |
| Monitoring & Logs | Online sessions, operation and error logs, Druid SQL monitoring, server monitoring, and cache monitoring |
| Dev & Scheduling | Code generator, Quartz scheduled jobs, and WebSocket push |
| System Tools | Email, local storage, S3-compatible object storage, and Alipay integration |

## Project Structure {#project-structure}

Both JPA and MyBatis-Plus editions share the same directory layout. Import `eladmin/pom.xml` for the backend, run the frontend in `eladmin-web/`, and find initialization SQL scripts under `sql/`. [Startup Steps](/en/pages/010103/)

## Detailed Layout

### JPA v3.0+ / MP v2.0+ (4-Layer Modular Monolith)

```text
├── eladmin/                     Backend Maven project (4-layer modular monolith)
│   ├── eladmin-common/          Shared config, annotations, aspects, base types, SPI interfaces, utilities
│   ├── eladmin-system/          Core system management (user/role/menu/dept/job/dict/log) & auth
│   ├── eladmin-modules/         Pluggable extension modules
│   │   ├── eladmin-gen/         Full-stack CRUD code generator
│   │   ├── eladmin-quartz/      Quartz dynamic scheduled jobs
│   │   └── eladmin-tools/       Email, local/S3 object storage, and Alipay tools
│   └── eladmin-server/          Application entry point (EladminApplication), config files, monitoring
├── eladmin-web/                 Vue 3 frontend (Vite + Element Plus + Pinia)
└── sql/                         MySQL init scripts, incremental upgrades (upgrade/), Quartz cluster SQL
```

### JPA v2.9 / MP v1.3 and Earlier

```text
├── eladmin/                Backend Maven project
│   ├── eladmin-system/     Entry point (AppRun), config/, RBAC, monitoring, and legacy maint module
│   ├── eladmin-common/     Shared config, base types, and utilities
│   ├── eladmin-logging/    Operation and exception logs
│   ├── eladmin-tools/      Email, storage, and Alipay
│   └── eladmin-generator/  Full-stack CRUD code generator
├── eladmin-web/            Vue frontend
└── sql/                    MySQL init scripts, incremental upgrades (upgrade/), Quartz cluster SQL
```

> Note: In the legacy layout, config files live under `eladmin-system/src/main/resources/config/` and the main class is `vip.eladmin.AppRun`.

### Module & Package Mapping by Version

| Capability | JPA v3.0+ / MP v2.0+ | JPA v2.9 / MP v1.3 and Earlier |
| --- | --- | --- |
| Entry point & config | `eladmin-server` (`vip.eladmin.EladminApplication`, `config/`) | `eladmin-system` (`vip.eladmin.AppRun`, `config/`) |
| Shared foundation | `eladmin-common` (`vip.eladmin.common.*`) | `eladmin-common` (`vip.eladmin.base/config/utils/...`) |
| Core system & auth | `eladmin-system` (`vip.eladmin.system.*`) | `eladmin-system` (`vip.eladmin.modules.system/security.*`) |
| Operation & error logs | `eladmin-common` (`@Log` aspect publishes events) + `eladmin-system` (listener persists) | Standalone `eladmin-logging` module |
| Code generator | `eladmin-modules/eladmin-gen` (`vip.eladmin.gen.*`) | `eladmin-generator` |
| Scheduled jobs | `eladmin-modules/eladmin-quartz` (`vip.eladmin.quartz.*`) | `eladmin-system` (`vip.eladmin.modules.quartz.*`) |
| Tools & monitoring | `eladmin-modules/eladmin-tools` (tools), `eladmin-server` (server/cache monitor) | `eladmin-tools` (tools), `eladmin-system` (server/cache monitor) |
