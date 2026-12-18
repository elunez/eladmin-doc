---
title: Adding a Module
---

# Adding a Module

## Creating a Business Submodule

ELADMIN uses a four-layer modular monolith architecture (`eladmin-common` → `eladmin-system` / `eladmin-modules/*` → `eladmin-server`). When adding new business features, create a business extension submodule under `eladmin/eladmin-modules/` (for example, `eladmin-biz`) in IntelliJ IDEA.

::: tip Version Note
This page is written for the **JPA v3.0+ / MP v2.0+ four-layer architecture** (new modules live under `eladmin-modules/`, depend on `eladmin-common`, and are assembled by `eladmin-server`). For **JPA v2.9 / MP v1.3 and earlier**, create new modules directly under the root `eladmin/` directory, depend on `eladmin-tools`, and wire them into `eladmin-system`, using the package `vip.eladmin.modules.<module>` and the startup class `vip.eladmin.AppRun`.
:::

### 1. Create a Maven Submodule

1. Open `eladmin/` in IntelliJ IDEA, right-click the `eladmin-modules` directory, and select **New → Module**.
2. Choose **Maven** on the left, confirm **Parent** is set to `eladmin-modules`, enter a module name (e.g., `eladmin-biz`), and create it.
3. Verify that the four-layer layout in the root `eladmin/pom.xml` remains unchanged and that the new module has been added to `<modules>` in `eladmin/eladmin-modules/pom.xml`:

```xml
<!-- Root project: eladmin/pom.xml -->
<modules>
    <module>eladmin-common</module>
    <module>eladmin-system</module>
    <module>eladmin-modules</module>
    <module>eladmin-server</module>
</modules>
```

```xml
<!-- Extension aggregator: eladmin/eladmin-modules/pom.xml -->
<modules>
    <module>eladmin-gen</module>
    <module>eladmin-quartz</module>
    <module>eladmin-tools</module>
    <module>eladmin-biz</module>
</modules>
```

### 2. Create Package Directories

Under `src/main/java` of the new module, follow the `vip.eladmin.<module>` package prefix and organize layers as `controller / service / model/{entity,query,req,resp}` (plus `mapper` for the MyBatis-Plus edition, or `repository` and `convert` for the JPA edition):

```text
eladmin-modules/eladmin-biz/
├── src/main/java/vip/eladmin/biz/
│   ├── controller/
│   ├── model/
│   │   ├── entity/
│   │   ├── query/
│   │   ├── req/
│   │   └── resp/
│   ├── mapper/          # MyBatis-Plus edition (use repository/ and convert/ for JPA)
│   └── service/
│       └── impl/
└── pom.xml
```

::: tip
If the new module's package is not under `vip.eladmin`, add its base package to the scan annotations on `EladminApplication` in `eladmin-server`: update `@ComponentScan`, `@EnableJpaRepositories`, and `@EntityScan` for the JPA edition, or `@ComponentScan` and `@MapperScan` for the MyBatis-Plus edition.
:::

See also: [404 when calling a newly created module](/en/pages/020101/#new-module-404)

### 3. Add Common Dependency and Register in `eladmin-server`

Add `eladmin-common` to the new module's `eladmin-biz/pom.xml`. It provides shared configuration, the `@Log` aspect, Swagger setup, and utilities. When you need cross-module user, email, token, or data-scope capabilities, inject the SPI interfaces under `vip.eladmin.common.api` (`UserApi`, `MailApi`, `TokenAuthApi`, `DataScopeProvider`) instead of depending directly on `eladmin-system` or `eladmin-tools`:

```xml
<dependency>
    <groupId>vip.eladmin</groupId>
    <artifactId>eladmin-common</artifactId>
</dependency>
```

Next, declare the new module's version in `<dependencyManagement>` of the root `eladmin/pom.xml`, and add it to `<dependencies>` in the startup module `eladmin-server/pom.xml`:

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

Reload the Maven project. The new module will start up alongside `eladmin-server` with its endpoints and Swagger docs registered automatically.
