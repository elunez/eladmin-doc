---
title: 快速了解
---

# 快速了解

ELADMIN 使用基于角色的访问控制（RBAC）。后端按角色返回菜单和权限，前端据此加载路由和操作按钮。

## 主要特性

- 基于角色编码（内置 `super_admin` 超级管理员）与接口权限标识的双维度控制，支持五种标准数据范围、多角色按动作聚合隔离与可分配角色白名单。
- 提供前后端 CRUD 代码生成、通用表格、数据字典组件和统一异常处理。
- 支持请求限流、在线用户管理和单账号登录限制。

## 主要功能

| 功能 | 说明 |
| --- | --- |
| 系统管理 | 用户管理与 Excel 批量导入、角色、菜单、部门、岗位和数据字典 |
| 监控与日志 | 在线会话、操作与异常日志、Druid SQL 监控、服务监控和缓存监控 |
| 开发与调度 | 代码生成、Quartz 定时任务和 WebSocket 推送 |
| 系统工具 | 邮件、本地存储、S3 兼容对象存储和支付宝支付 |

## 项目结构

JPA 和 MyBatis-Plus 两版使用相同的目录结构。从仓库根目录导入 `eladmin/pom.xml`，在 `eladmin-web/` 运行前端，在 `sql/` 查找初始化脚本。 [启动步骤](/pages/010103/)

## 详细结构

### JPA v3.0+ / MP v2.0+（四层模块化架构）

```text
├── eladmin/                     后端 Maven 项目（四层模块化单体）
│   ├── eladmin-common/          公共配置、注解、切面、基础类型、SPI 接口与工具类
│   ├── eladmin-system/          核心系统管理（用户/角色/菜单/部门/岗位/字典/日志）与认证鉴权
│   ├── eladmin-modules/         可插拔业务扩展模块
│   │   ├── eladmin-gen/         前后端 CRUD 代码生成
│   │   ├── eladmin-quartz/      Quartz 动态定时任务
│   │   └── eladmin-tools/       邮件、本地/S3 对象存储和支付宝工具
│   └── eladmin-server/          应用启动入口（EladminApplication）、配置文件与系统监控
├── eladmin-web/                 Vue 3 前端（Vite + Element Plus + Pinia）
└── sql/                         MySQL 初始化、增量升级（upgrade/）和 Quartz 集群脚本
```

### JPA v2.9 / MP v1.3 及之前版本

```text
├── eladmin/                后端 Maven 项目
│   ├── eladmin-system/     应用入口（AppRun）、配置文件（config/）、权限管理、监控和运维
│   ├── eladmin-common/     公共配置、基础类型和工具类
│   ├── eladmin-logging/    操作日志和异常日志
│   ├── eladmin-tools/      邮件、存储和支付
│   └── eladmin-generator/  前后端 CRUD 代码生成
├── eladmin-web/            Vue 前端
└── sql/                    MySQL 初始化、增量升级（upgrade/）和 Quartz 集群脚本
```

> 说明：该历史布局下配置文件位于 `eladmin-system/src/main/resources/config/`，启动类为 `vip.eladmin.AppRun`。

### 模块与包路径版本对照

| 能力 | JPA v3.0+ / MP v2.0+ | JPA v2.9 / MP v1.3 及之前版本 |
| --- | --- | --- |
| 启动入口与配置 | `eladmin-server`（`vip.eladmin.EladminApplication`、`config/`） | `eladmin-system`（`vip.eladmin.AppRun`、`config/`） |
| 公共基础层 | `eladmin-common`（`vip.eladmin.common.*`） | `eladmin-common`（`vip.eladmin.base/config/utils/...`） |
| 核心系统与认证 | `eladmin-system`（`vip.eladmin.system.*`） | `eladmin-system`（`vip.eladmin.modules.system/security.*`） |
| 操作与异常日志 | `eladmin-common`（`@Log` 切面发事件）+ `eladmin-system`（监听落库） | 独立模块 `eladmin-logging` |
| 代码生成 | `eladmin-modules/eladmin-gen`（`vip.eladmin.gen.*`） | `eladmin-generator` |
| 定时任务 | `eladmin-modules/eladmin-quartz`（`vip.eladmin.quartz.*`） | `eladmin-system`（`vip.eladmin.modules.quartz.*`） |
| 工具与服务监控 | `eladmin-modules/eladmin-tools`（工具）、`eladmin-server`（服务/缓存监控） | `eladmin-tools`（工具）、`eladmin-system`（服务/缓存监控） |
