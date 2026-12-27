---
title: Nacos Setup
---

# Nacos Setup

`eladmin-cloud` uses Nacos for both **service discovery** and **centralized configuration**. This guide walks through choosing a version, installing and starting Nacos, enabling MySQL persistence and authentication, importing `eladmin-cloud` configs, and resolving common startup errors.

## 1. Version Selection & Download

`eladmin-cloud` uses Spring Cloud Alibaba `2025.1.0.0` (`nacos-client 3.1.1`) and supports both **Nacos 2.5.x** and **Nacos 3.x**:

| Track | Recommended | Default Console URL | Notes |
| --- | --- | --- | --- |
| Nacos 2.5.x | `2.5.1` (Docker Compose default) | `http://127.0.0.1:8848/nacos` | Mature, auth disabled by default, fastest setup |
| Nacos 3.x | `3.3.1` (latest 3.x stable) | `http://127.0.0.1:8080` (configurable) | Separates console port from server ports (`8848`/`9848`), requires JDK 17+, prompts for auth secrets on first run |

- **Official Releases**: [https://github.com/alibaba/nacos/releases](https://github.com/alibaba/nacos/releases) (`nacos-server-x.x.x.tar.gz` or `.zip`)
- **Official Docs**: [https://nacos.io/docs/latest/quickstart/quick-start/](https://nacos.io/docs/latest/quickstart/quick-start/)

## 2. Install & Start Nacos

### Option A: Docker Standalone (Fastest for Local Dev)

Via the bundled Compose file:

```bash
cd docker
docker compose up -d nacos
```

Or run a standalone Nacos 2.5.1 container directly:

```bash
docker run -d --name eladmin-nacos \
  -e MODE=standalone \
  -e PREFER_HOST_MODE=hostname \
  -e NACOS_AUTH_ENABLE=false \
  -p 8848:8848 -p 9848:9848 \
  nacos/nacos-server:v2.5.1
```

### Option B: Local Binary Distribution (macOS / Linux / Windows)

Using **Nacos 3.3.1** as an example (Nacos 2.5.x is identical except the console remains on `8848/nacos`):

#### 1. Extract & Verify JDK

```bash
tar -xzf nacos-server-3.3.1.tar.gz
cd nacos
```

Nacos 3.x requires **JDK 17+**. If your default `JAVA_HOME` still points to JDK 8, set `export JAVA_HOME=/path/to/jdk-21` before launching or inside `bin/startup.sh`.

#### 2. Configure MySQL Persistence (Recommended)

1. Create a `nacos` database (`utf8mb4`) and import `conf/mysql-schema.sql` from the Nacos distribution:
   ```sql
   CREATE DATABASE IF NOT EXISTS `nacos` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
   ```
   ```bash
   mysql -u root -p nacos < conf/mysql-schema.sql
   ```
2. Update `conf/application.properties`:
   ```properties
   spring.sql.init.platform=mysql
   db.num=1
   db.url.0=jdbc:mysql://127.0.0.1:3306/nacos?characterEncoding=utf8&connectTimeout=1000&socketTimeout=3000&autoReconnect=true&useUnicode=true&useSSL=false&serverTimezone=Asia/Shanghai&allowPublicKeyRetrieval=true
   db.user.0=root
   db.password.0=123456
   ```

#### 3. Configure Ports & Authentication (Nacos 3.x)

Edit `conf/application.properties`:

```properties
# Server port (gRPC automatically uses server port + 1000 = 9848)
nacos.server.main.port=8848
# Dedicated Nacos 3.x console port (default 8080; change to e.g. 28080 if occupied)
nacos.console.port=28080

# Enable server SDK authentication (optional for local dev; required for staging/prod)
nacos.core.auth.enabled=true
# Base64-encoded secret with original length >= 32 bytes
nacos.core.auth.plugin.nacos.token.secret.key=<your-base64-secret>
# Cluster identity header (non-empty key/value)
nacos.core.auth.server.identity.key=eladmin-nacos-key
nacos.core.auth.server.identity.value=eladmin-nacos-value
```

Generate a valid Base64 token secret:

```bash
openssl rand -base64 32 | tr -d '\n'
```

::: tip Passwordless Local Dev
For purely local development, set `nacos.core.auth.enabled=false`. When authentication is enabled, the console prompts you to initialize the `nacos` admin password on first visit, and all microservices must start with `NACOS_USERNAME` and `NACOS_PASSWORD`.
:::

#### 4. Start & Stop in Standalone Mode

Always pass **`-m standalone`** on a single machine (default mode is cluster):

```bash
# macOS / Linux
sh bin/startup.sh -m standalone

# Confirm startup ("Nacos started successfully in stand alone mode")
tail -f logs/start.out

# Stop Nacos
sh bin/shutdown.sh
```

Windows:

```cmd
bin\startup.cmd -m standalone
```

## 3. Import `eladmin-cloud` Configurations {#3-import-eladmin-cloud-configurations}

All six microservices load configs via `spring.config.import` from the **`public`** namespace and **`DEFAULT_GROUP`**.

### Method 1: One-Click ZIP Import (Recommended)

1. Sign in to the Nacos Console (`http://127.0.0.1:8848/nacos` on 2.x, or `http://127.0.0.1:28080` / `8080` on 3.x).
2. Navigate to **Configuration Management → Configurations** under the **public** namespace.
3. Click **Import Configuration**, select `sql/nacos/eladmin-cloud-nacos-import.zip`, choose a conflict policy, and submit.
4. Confirm all **5 YAML configurations** appear under `DEFAULT_GROUP`:

| Data ID | Consumed By | Key Settings |
| --- | --- | --- |
| `eladmin-common.yml` | All 6 services | Redis, JWT, internal HTTP timeouts & auth flags, `monitor.mask-sensitive` |
| `eladmin-datasource.yml` | `system`, `storage`, `quartz`, `gen` | MySQL / Druid pool, P6Spy dev SQL logging, MyBatis-Plus |
| `eladmin-auth.yml` | `eladmin-auth` | Single-login toggle, IP rate limits, captcha defaults, RSA private key placeholder |
| `eladmin-system.yml` | `eladmin-system` | SMTP mail, sender display info, email code TTL, RSA private key placeholder |
| `eladmin-storage.yml` | `eladmin-storage` | S3 / MinIO endpoint, domain, credentials, public/private buckets, presign TTL |

> **Why are `eladmin-gateway.yml`, `eladmin-quartz.yml`, and `eladmin-gen.yml` not included?**  
> Those services import them with `optional:nacos:...` and run out of the box without dedicated Nacos files; create them only when you want to override defaults.

### Method 2: Manual Creation

Click **+ Create** and add each file from `sql/nacos/eladmin-*.yml`:
- **Data ID**: e.g. `eladmin-common.yml` (must include `.yml`)
- **Group**: `DEFAULT_GROUP`
- **Format**: `YAML`

## 4. Environment Adjustments & Reload Behavior

1. Edit `eladmin-common.yml` to verify `spring.data.redis.*` (`database: 1` by default).
2. Edit `eladmin-datasource.yml` to verify `spring.datasource.druid.url`, `username`, and `password`.
3. **Reload scope**:
   - Infrastructure beans (Druid datasource, Redis connection factory, JWT keys) require **restarting the affected service** after Nacos edits;
   - Runtime business parameters (site title, captcha switch, single-login switch, upload limits) live in **System → Parameters** (`sys_config` + Redis cache) and take effect immediately.

## 5. Namespaces & Multi-Environment Isolation

- **Local / single environment**: Keep the default `public` namespace (no `NACOS_NAMESPACE` needed).
- **Shared Nacos for dev / test / prod**: Create a namespace per environment in Nacos, import the five configs into each namespace, and pass `-DNACOS_NAMESPACE=<namespace-id>` when starting services.

## 6. Common Startup Issues

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Config data resource ... via location 'nacos:eladmin-xxx.yml' does not exist` | Missing Data ID, wrong namespace, or **most commonly: Nacos 3.x auth is enabled without client credentials** (401 gets surfaced as `does not exist`) | Verify namespace & Data ID; pass `-DNACOS_USERNAME=nacos -DNACOS_PASSWORD=<pwd>` and check Nacos `logs/core-auth.log` |
| ZIP import reports success but list stays empty | Imported into a different namespace or repacked ZIP missing `DEFAULT_GROUP/` prefix | Switch namespace or use the bundled `sql/nacos/eladmin-cloud-nacos-import.zip` |
| Nacos fails to start with cluster or Tomcat port error | Missing `-m standalone` or port `8848` / `8080` already in use | Start with `sh bin/startup.sh -m standalone` and change `nacos.console.port` |
| Services hang connecting to Nacos or gateway returns 503 | Firewall blocks gRPC port `9848`, or service not yet healthy | Allow both `8848` and `9848` and check **Service List** for healthy instances |

[Quick Start](/en/pages/070101/) · [Architecture & Development](/en/pages/070103/) · [Storage & Email](/en/pages/070104/) · [Deployment & Troubleshooting](/en/pages/070105/)
