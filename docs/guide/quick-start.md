---
title: 快速开始
---

# 快速开始

按数据访问框架选择 JPA 或 MyBatis-Plus。两版的源码包均包含前端、后端和数据库初始化脚本。 [更新日志](/pages/060101/)

- JPA v4.0.0：[GitHub 正式版](https://github.com/elunez/eladmin/releases/tag/v4.0.0) · [Gitee 正式版](https://gitee.com/elunez/eladmin/releases/tag/v4.0.0)
- MyBatis-Plus v3.0.0：[GitHub 正式版](https://github.com/elunez/eladmin-mp/releases/tag/v3.0.0) · [Gitee 正式版](https://gitee.com/elunez/eladmin-mp/releases/tag/v3.0.0)
- JDK 8 / Vue 3 · [JPA v3.2.2](https://github.com/elunez/eladmin/releases/tag/v3.2.2) · [MP v2.2.2](https://github.com/elunez/eladmin-mp/releases/tag/v2.2.2)
- 微服务版（`eladmin-cloud`，1.0.0 预览版）：[GitHub](https://github.com/elunez/eladmin-cloud) · [Gitee](https://gitee.com/elunez/eladmin-cloud) · [微服务文档](/pages/070101/)
- 移动端 v1.0.0：[GitHub 正式版](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee 正式版](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0) · [移动端文档](/pages/050101/)

## 所需环境

| 工具 | 用途 |
| --- | --- |
| JDK 17+（推荐 21 LTS；`jdk8-vue3` 分支用 JDK 8）和 Maven | 编译和运行后端 |
| MySQL 和 Redis | 初始化业务数据库和运行缓存服务 |
| Node.js 20+（推荐 22 LTS）和 npm 10+ | 安装前端依赖并启动 Vue 开发服务 |

Node.js 建议使用 22 LTS。 [JPA 前端说明](https://github.com/elunez/eladmin/tree/v4.0.0/eladmin-web) · [MP 前端说明](https://github.com/elunez/eladmin-mp/tree/v3.0.0/eladmin-web)

## 开发准备

从对应正式版页面下载源码 ZIP 或 tar.gz 并解压，也可以用 Git 克隆该标签。后续命令均从所选源码目录的根目录开始。

::: code-group

```bash [JDK 17+ (master)]
# JPA (v4.0.0)
git clone --branch v4.0.0 https://github.com/elunez/eladmin.git

# MyBatis-Plus (v3.0.0)
git clone --branch v3.0.0 https://github.com/elunez/eladmin-mp.git
```

```bash [JDK 8 (jdk8-vue3)]
# JPA (v3.2.2；如需维护分支最新提交可改用 --branch jdk8-vue3)
git clone --branch v3.2.2 https://github.com/elunez/eladmin.git

# MyBatis-Plus (v2.2.2；如需维护分支最新提交可改用 --branch jdk8-vue3)
git clone --branch v2.2.2 https://github.com/elunez/eladmin-mp.git
```

:::

::: tip 从 JPA v3.2.2 或 MP v2.2.2 升级
- 构建机和服务器均需 JDK 17+。自定义模块请核对 Jakarta 包名、Jackson 3 配置和 OpenAPI 3 注解。开发环境通过 `/doc.html` 访问 Knife4j。
- JPA 默认使用 MySQL 8.0+ 方言。使用 MariaDB 10.6+ 时，核对 JDBC 地址并在启动前设置 `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect`。
- 将配置文件和启动参数中的 `spring.redis.*` 改为 `spring.data.redis.*`。JPA 默认使用 Redis 0 号库，MP 使用 1 号库。
- 统一切换所有后端实例，避免新旧版本共用同一 Redis 库。用户需重新登录，旧会话会自然过期。
:::

> 旧版 Vue 2 项目可检出归档分支 `--branch jdk8-vue2`（仅保留历史查阅与必要安全修复）。

### `master`（JDK 17+）与 `jdk8-vue3`（JDK 8）主要差异 {#jdk-edition-diff}

两版的前端（Vue 3）、数据库表结构、权限模型与业务功能完全一致。本站点教程默认以 `master` 为准，使用 `jdk8-vue3` 维护分支时只需对照下表差异：

| 对比项 | `master`（JPA v4.0+ / MP v3.0+） | `jdk8-vue3`（JPA v3.2.x / MP v2.2.x） |
| --- | --- | --- |
| 运行环境与镜像 | JDK 17+（推荐 21 LTS） / `eclipse-temurin:21-jre-noble` | JDK 8 / `eclipse-temurin:8-jre-noble` |
| 基础框架与安全写法 | Spring Boot 4.1+、`jakarta.*`、Spring Security 7 Lambda DSL | Spring Boot 2.7、`javax.*`、`authorizeRequests().antMatchers()` |
| Redis 配置前缀 | `spring.data.redis.*` | `spring.redis.*` |
| JSON 与缓存序列化 | Jackson 3（`BasicPolymorphicTypeValidator`、`JsonMapperBuilderCustomizer`） | Fastjson2（`WHITELIST_STR`、Fastjson2 消息转换器） |
| 接口文档注解 | OpenAPI 3 / Knife4j 5（`@Tag`、`@Operation`、`@Schema`） | Swagger 2 / Knife4j（`@Api`、`@ApiOperation`、`@ApiModelProperty`） |
| JPA + MariaDB 方言 | MariaDB 10.6+ 需设置 `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect` | 无需额外配置 |

在 IntelliJ IDEA 中打开 `eladmin/pom.xml`。使用 Eclipse 时，从 **File → Import → Maven → Existing Maven Projects** 导入 `eladmin/`。如果 IDE 无法识别 Lombok 或未生成 JPA 版的 MapStruct 实现，请检查注解处理设置。 [Lombok 指南](https://www.ydyno.com/archives/1147.html) · [MapStruct IDE 配置](https://mapstruct.org/documentation/ide-support/)

## 运行项目

### 启动后端

1. 首次安装时，创建一个使用 `utf8mb4` 编码的 MySQL 数据库，并导入仓库根目录的 `sql/eladmin.sql`。启用 Quartz 集群时，再导入 `sql/quartz.sql`。已有数据库请按本页的增量升级步骤处理。 [存量库增量升级](#存量库增量升级)
2. 检查 `eladmin/eladmin-server/src/main/resources/config/` 中的配置（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin/eladmin-system/src/main/resources/config/`）。开发环境默认使用 `dev`，在 `application-dev.yml` 配置 MySQL，在 `application.yml` 配置 Redis。JPA 默认数据库名为 `eladmin`，MP 默认为 `eladmin-mp`，以实际 JDBC URL 为准。
3. 在 IDE 中运行 `eladmin-server` 模块的 `vip.eladmin.EladminApplication`（JPA v2.9 / MP v1.3 及之前版本运行 `eladmin-system` 模块的 `vip.eladmin.AppRun`）。后端默认监听 `8000` 端口。

### 启动前端

在 WebStorm 中打开 `eladmin-web/`，或从仓库根目录执行以下命令。

```bash
cd eladmin-web
npm install
npm run dev
```

前端默认监听 `8013` 端口。前后端都启动后，访问 [http://localhost:8013](http://localhost:8013)。

### 前端运行常见问题

- 安装依赖失败时，先确认 Node.js 版本与对应前端说明一致，再检查 npm 源。可以用 `npm config get registry` 查看当前源，或为单次安装指定镜像。
- 前端页面可打开但 API 请求失败时，检查后端是否启动，并核对 `eladmin-web/.env.development` 的 `VUE_APP_BASE_API` 与后端地址和端口是否一致。

### 存量库增量升级

从 JPA v3.2.2 升级到 v4.0.0，或从 MP v2.2.2 升级到 v3.0.0，均无需新增 SQL。请勿向存量库导入 `sql/eladmin.sql`。

从 JPA v3.2.1 升级到 v3.2.2，或从 MP v2.2.1 升级到 v2.2.2，均无需新增 SQL 脚本。更新后端并重新构建前端即可。

从 JPA v3.2 / MP v2.2（或 JPA v3.1 / MP v2.1）升级至 JPA v3.2.1 / MP v2.2.1 时，执行 `20261219_升级登录验证码默认类型.sql` 并清理 Redis 中的 `config::*` 缓存。SQL 和缓存清理仅是数据侧步骤；还需替换并重启新版后端，重新构建并发布 `eladmin-web`（从 v3.2 / v2.2 升级无新增前端依赖；从 v3.1 / v2.1 升级需先使用 Node.js 20+ 重新安装依赖）。

从 JPA v2.8 / MP v1.2 或 JPA v2.9 / MP v1.3 升级至 JPA v3.2.1 / MP v2.2.1 前，先备份数据库，再按下表核对并执行对应仓库中尚未应用的脚本。使用 Quartz JDBC 存储的旧版实例还需处理持久化调度记录。 [Quartz 升级说明](/pages/010208/#升级已有的-jdbc-调度库)

从 JPA v3.0 / MP v2.0 升级至 JPA v3.2.1 / MP v2.2.1 时，按顺序执行 `20261211_*`、`20261212_*` 与 `20261219_*` 系列脚本。`sql/eladmin.sql` 会删除并重建表，仅用于初始化新库。 [JPA v3.2.1 增量脚本](https://github.com/elunez/eladmin/tree/v3.2.1/sql/upgrade) · [MP v2.2.1 增量脚本](https://github.com/elunez/eladmin-mp/tree/v2.2.1/sql/upgrade)

| 脚本 | 变更及执行条件 |
| --- | --- |
| `20261205_岗位新增编码.sql` | 补齐岗位编码字段与唯一索引。已完成岗位编码迁移的数据库跳过此脚本。 |
| `20261206_字典表结构优化.sql` | 增加标签样式、启停状态和唯一索引。执行前处理重复的 `sys_dict.name`、同一字典下的重复值，以及 `sys_dict_detail.dict_id` 为空的记录。 |
| `20261206_新增缓存监控菜单.sql` | 添加独立缓存监控菜单及内置角色授权。 |
| `20261206_角色与数据权限重构.sql` | 转换历史数据范围，移除 `sys_role.level`，新增可分配角色白名单 `assignable_role_ids`，补齐分配角色、重置密码和执行数据库脚本的权限。 |
| `20261206_修正演示定时任务Bean.sql`（仅 MP） | 修正仍保留默认配置且处于暂停状态的任务告警示例。 |
| `20261208_角色新增编码并移除用户超管字段.sql`（JPA v3.0 / MP v2.0） | 新增唯一角色编码，将原 `is_admin = 1` 的用户绑定到 `super_admin`，再移除 `sys_user.is_admin`。自定义库请先核对 `role_id = 1` 的实际用途，脚本会将该角色设为 `super_admin` 并赋予全部数据范围。 |
| `20261210_移除运维管理菜单与数据表.sql`（JPA v3.0 / MP v2.0） | 清理运维管理目录、菜单和角色授权，并删除六张 `mnt_*` 业务表。执行前备份需要保留的历史运维记录，并核对运维目录下的自定义菜单。 |
| `20261211_新增系统参数配置.sql`（JPA v3.1 / MP v2.1） | 幂等创建并升级 `sys_config` 表、初始化 10 条内置系统参数（初始密码、验证码、单点登录、站点信息及上传上限），并新增「参数配置」菜单、按钮权限与超级管理员授权。 |
| `20261211_登录安全锁定与登录日志.sql`（JPA v3.1 / MP v2.1） | 为 `sys_config` 幂等补充 `config_sort` 排序列并校准内置参数顺序，新增登录失败锁定次数与锁定时长两条内置参数，创建独立登录日志表 `sys_login_log` 及「登录日志」菜单和删除/解锁权限。 |
| `20261211_新增通知公告与站内信.sql`（JPA v3.1 / MP v2.1） | 幂等创建 `sys_notice` 与 `sys_notice_user` 表及初始欢迎公告，在「系统管理」下新增「通知公告」菜单、按钮权限与超级管理员授权。 |
| `20261211_补齐日志监控与工具菜单权限标识.sql`（JPA v3.1 / MP v2.1） | 补齐操作日志、异常日志、在线用户、代码生成、邮件工具与支付宝工具菜单的权限标识，并幂等补充清空日志、强退用户及存储上传/编辑按钮与超管授权。 |
| `20261212_区分站内信发布轮次.sql`（JPA v3.1 / MP v2.1） | 在通知模块脚本之后执行，升级接收和阅读记录的索引并保留历史记录。执行时停止旧版实例。 |
| `20261212_优化本地存储与S3存储表结构.sql`（JPA v3.1 / MP v2.1） | 优化 `tool_local_storage` 与 `tool_s3_storage` 字段结构（`tool_s3_storage` 新增 `bucket` 列并保留原访问域信息与统一文件名、下载/改名支持）。 |
| `20261212_优化邮件配置表结构.sql`（JPA v3.1 / MP v2.1） | 修正 `tool_email_config` 字段注释，并幂等补充可选独立 SMTP 登录账号 `auth_user` 与加密方式 `security_type`。 |
| `20261212_优化支付宝配置表结构.sql`（JPA v3.1 / MP v2.1） | 修正 `tool_alipay_config` 字段注释、规范编码大小写并清理早期硬编码废弃演示记录。 |
| `20261219_升级登录验证码默认类型.sql`（JPA v3.2.1 / MP v2.2.1） | 幂等将仍停留在旧默认 `arithmetic` 的 `sys.account.captchaType` 升级为 `spec`，并同步登录失败锁定次数与锁定时长参数说明。 |

按脚本注释清理本实例的 Redis 缓存。登录缓存前缀为 JPA `user-login-cache:*`、MP `user_login_cache:*`，其他相关缓存包括 `role::*`、`menu::*`、`user::*` 和 `config::*`。清理后启动新版后端，重新构建并发布 `eladmin-web`，再重新登录。复核业务角色的数据范围、可分配角色，以及分配角色、重置密码和缓存监控权限。

有自定义模块时，除将 Java 基础包名和 Maven `groupId` 从 `me.zhengjie` 迁移至 `vip.eladmin` 外，新架构拆分出四层模块：公共类归入 `vip.eladmin.common.*`，核心系统归入 `vip.eladmin.system.*`，业务扩展模块放入 `eladmin-modules/`，启动类与配置文件迁至 `eladmin-server` 的 `vip.eladmin.EladminApplication`；同步更新配置中的包扫描路径与类名。MP 版还需检查 Mapper XML 的命名空间和类名。

[常规部署](/pages/010401/) · [容器部署](/pages/010402/)
