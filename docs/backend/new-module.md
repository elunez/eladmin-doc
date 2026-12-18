---
title: 新增模块
---

# 新增模块

## 新建业务子模块

ELADMIN 采用四层模块化单体结构（`eladmin-common` → `eladmin-system` / `eladmin-modules/*` → `eladmin-server`）。新增业务功能时，建议以 IntelliJ IDEA 在 `eladmin/eladmin-modules/` 下创建一个业务扩展子模块（如 `eladmin-biz`）：

::: tip 版本说明
本页按 **JPA v3.0+ / MP v2.0+ 四层架构**编写（新模块挂入 `eladmin-modules/`、依赖 `eladmin-common` 并由 `eladmin-server` 聚合启动）。若使用 **JPA v2.9 / MP v1.3 及之前版本**，新模块直接建在根 `eladmin/` 下、依赖 `eladmin-tools` 并挂入 `eladmin-system`，包名和启动类分别对应 `vip.eladmin.modules.<模块>` 与 `vip.eladmin.AppRun`。
:::

### 1、创建 Maven 子模块

1. 在 IDEA 中打开 `eladmin/`，右键 `eladmin-modules` 目录选择 **New → Module**。
2. 左侧选择 **Maven**，确认 Parent 指向 `eladmin-modules`，填写模块名称（如 `eladmin-biz`）并完成创建。
3. 确认根工程 `eladmin/pom.xml` 的四层模块结构保持不变，且 `eladmin/eladmin-modules/pom.xml` 的 `<modules>` 中已自动加入新模块：

```xml
<!-- 根工程 eladmin/pom.xml -->
<modules>
    <module>eladmin-common</module>
    <module>eladmin-system</module>
    <module>eladmin-modules</module>
    <module>eladmin-server</module>
</modules>
```

```xml
<!-- 扩展聚合模块 eladmin/eladmin-modules/pom.xml -->
<modules>
    <module>eladmin-gen</module>
    <module>eladmin-quartz</module>
    <module>eladmin-tools</module>
    <module>eladmin-biz</module>
</modules>
```

### 2、创建包目录

在新模块的 `src/main/java` 下沿用 `vip.eladmin.<模块名>` 包前缀，并统一按 `controller / service / model/{entity,query,req,resp}` 分层组织（MyBatis-Plus 版搭配 `mapper`，JPA 版搭配 `repository` 与 `convert`）：

```text
eladmin-modules/eladmin-biz/
├── src/main/java/vip/eladmin/biz/
│   ├── controller/
│   ├── model/
│   │   ├── entity/
│   │   ├── query/
│   │   ├── req/
│   │   └── resp/
│   ├── mapper/          # MyBatis-Plus 版（JPA 版为 repository/ 与 convert/）
│   └── service/
│       └── impl/
└── pom.xml
```

::: tip
如果新模块的包名不是 `vip.eladmin` 及其子包，需要在 `eladmin-server` 模块的 `EladminApplication` 启动类中补充扫描路径：JPA 版需增加 `@ComponentScan`、`@EnableJpaRepositories` 与 `@EntityScan`；MyBatis-Plus 版需增加 `@ComponentScan` 与 `@MapperScan`。
:::

详见：[新建模块后访问接口 404](/pages/020101/#新建模块后访问接口-404)

### 3、引入公共依赖并挂入 `eladmin-server`

在新模块 `eladmin-biz/pom.xml` 中引入 `eladmin-common`（已内置公共配置、`@Log` 日志切面、Swagger 与工具类；如需跨模块调用用户、邮件、Token 或数据权限能力，优先注入 `vip.eladmin.common.api` 中的 `UserApi` / `MailApi` / `TokenAuthApi` / `DataScopeProvider` SPI 接口，避免直接耦合 `eladmin-system` 或 `eladmin-tools`）：

```xml
<dependency>
    <groupId>vip.eladmin</groupId>
    <artifactId>eladmin-common</artifactId>
</dependency>
```

接着在根工程 `eladmin/pom.xml` 的 `<dependencyManagement>` 中声明新模块版本，并在启动模块 `eladmin-server/pom.xml` 的 `<dependencies>` 中引入新模块：

```xml
<!-- eladmin/pom.xml -> <dependencyManagement> -->
<dependency>
    <groupId>vip.eladmin</groupId>
    <artifactId>eladmin-biz</artifactId>
    <version>${project.version}</version>
</dependency>

<!-- eladmin-server/pom.xml -> <dependencies> -->
<dependency>
    <groupId>vip.eladmin</groupId>
    <artifactId>eladmin-biz</artifactId>
</dependency>
```

重新加载 Maven 项目后即可随 `eladmin-server` 一起启动并自动注册接口与 Swagger 文档。
