---
title: Quick Start
---

# Quick Start

`eladmin-cloud` is the official microservices edition of ELADMIN, evolved from `eladmin-mp` (JDK 17+ / Spring Boot 4.1.4). It integrates **Spring Cloud `2025.1.2`** (Gateway WebFlux + LoadBalancer), **Spring Cloud Alibaba `2025.1.0.0`** (Nacos), **MyBatis-Plus `3.5.19`**, Spring 7 native `@HttpExchange + RestClient`, S3 / MinIO object storage, and **Knife4j `5.0.0`** aggregated API docs, paired with the **Vue 3 (Vite + Element Plus + Pinia)** frontend.

- Source Code: [GitHub · elunez/eladmin-cloud](https://github.com/elunez/eladmin-cloud) · [Gitee · elunez/eladmin-cloud](https://gitee.com/elunez/eladmin-cloud) (default branch: `master`)
- Current Preview: backend `1.0.0-SNAPSHOT` · frontend `1.0.0-beta.0` (feedback welcome via [Issues](https://github.com/elunez/eladmin-cloud/issues))

## Services & Route Conventions

Nginx or Vite dev proxy only needs a single `/api/` rule (with WebSocket upgrade). The gateway matches `/api/{service}/**` and applies `StripPrefix=1` before forwarding to the target service:

| Service | Default Port | Gateway Prefix | Downstream Prefix | Responsibility |
| --- | :---: | --- | --- | --- |
| `eladmin-gateway` | `8000` | `/api/**` | — | Unified routing, global CORS, JWT & online session verification, internal path blocking, Knife4j aggregation |
| `eladmin-auth` | `8010` | `/api/auth/**` | `/auth/**` | Login, captcha, JWT issuing & logout, brute-force protection, WebSocket tickets (stateless / no DB) |
| `eladmin-system` | `8020` | `/api/system/**` | `/system/**` | RBAC, dicts, configs, notices, audit & login logs, online users, cluster server & Redis monitoring, Redis Pub/Sub WS, Nacos mail |
| `eladmin-storage` | `8030` | `/api/storage/**` | `/storage/**` | S3 / MinIO object storage (public/private buckets, avatars & images, streaming & presigned downloads) |
| `eladmin-quartz` | `8040` | `/api/quartz/**` | `/quartz/**` | Distributed scheduled jobs (`dev,quartz` / `prod,quartz` JDBC cluster & allowlisted internal callbacks) |
| `eladmin-gen` | `8050` | `/api/gen/**` | `/gen/**` | Code generator (preview, ZIP export, local write with microservice route conventions) |

## Prerequisites

| Tool / Service | Recommended Version | Required | Notes |
| --- | --- | :---: | --- |
| JDK & Maven | JDK 17+ (21 LTS recommended), Maven 3.9+ | Yes | Required by Spring Boot 4.1.4 |
| MySQL | MySQL 8.0 / 8.4 | Yes | Business DB `eladmin-cloud` (plus optional Nacos DB) |
| Redis | Redis 7.x (Standalone / Master-Replica / Sentinel) | Yes | Shared sessions, user context cache, rate limiting, WS pub/sub |
| Nacos | Nacos 2.5+ or 3.3+ | Yes | Service discovery & centralized config; see [Nacos Setup](/en/pages/070102/) |
| MinIO / S3 | MinIO or S3-compatible cloud storage | Optional | Required only for `eladmin-storage` and avatar/file uploads; see [Storage & Email](/en/pages/070104/) |
| Node.js & npm | Node.js 20+ (22 LTS recommended), npm 10+ | Yes | For `eladmin-web` development & build |

## 1. Clone the Repository

```bash
git clone https://github.com/elunez/eladmin-cloud.git
cd eladmin-cloud
```

## 2. Start Infrastructure (Pick One)

### Option 1: Docker Compose (Fastest)

`docker/docker-compose.yml` launches MySQL 8.4, Redis 7, Nacos 2.5.1, and MinIO locally (automatically imports `sql/eladmin-cloud.sql` and `sql/quartz.sql`, and initializes `eladmin-public` and `eladmin-private` buckets):

```bash
cd docker
docker compose up -d
```

Default local endpoints:
- MySQL: `127.0.0.1:3306` (`root` / `123456`)
- Redis: `127.0.0.1:6379` (no password; DB `1` by default)
- Nacos Console: `http://127.0.0.1:8848/nacos` (auth disabled in Compose)
- MinIO API / Console: `http://127.0.0.1:9000` / `http://127.0.0.1:9001` (`eladmin` / `eladmin123`)

### Option 2: Existing Local Middleware

1. **Initialize MySQL**: Import `sql/eladmin-cloud.sql` (creates `eladmin-cloud` DB and seeds 19 tables), and optionally `sql/quartz.sql` if using Quartz clustering.
2. **Start Redis**: Ensure Redis is running on `127.0.0.1:6379`.
3. **Install & Start Nacos**: Follow [Nacos Setup](/en/pages/070102/) for standalone startup, MySQL persistence, and authentication settings.
4. **Object Storage (Optional)**: Skip MinIO if you do not need file/avatar uploads yet; see [Storage & Email](/en/pages/070104/).

## 3. Import Nacos Configurations (Required)

Redis, MySQL, JWT, internal auth, SMTP mail, S3 storage, and monitor masking settings are centrally managed in Nacos. **Services will fail to start until the configurations are imported.**

1. Open the Nacos Console → **Configuration Management → Configurations** (`public` namespace, `DEFAULT_GROUP`).
2. Click **Import Configuration** and upload `sql/nacos/eladmin-cloud-nacos-import.zip` (or create each of the five YAML files manually; see [Nacos Setup](/en/pages/070102/#3-import-eladmin-cloud-configurations)).
3. Review and publish local credentials in:
   - `eladmin-common.yml`: `spring.data.redis.host` / `port` / `password` / `database`;
   - `eladmin-datasource.yml`: `spring.datasource.druid.url` / `username` / `password`.

## 4. Launch Backend Microservices in IDE

1. Open `eladmin-cloud/pom.xml` (inside the `eladmin-cloud/` subdirectory) in IntelliJ IDEA / OpenIDEA and ensure the project SDK is JDK 17 or 21.
2. **If Nacos authentication is enabled** (default on Nacos 3.3+), add VM options to each service run configuration (do not save credentials into project files):
   ```bash
   -DNACOS_USERNAME=nacos -DNACOS_PASSWORD=your-nacos-password
   ```
   Pass `-DNACOS_SERVER_ADDR=<host>:8848` if Nacos is not on `127.0.0.1:8848`.
3. **Start services** (default `dev` profile auto-loads local dev JWT/RSA secrets):
   - **Minimal core set** (covers login, RBAC, dicts, configs, logs, notices, and monitoring):
     1. `EladminGatewayApplication` (`8000`)
     2. `EladminAuthApplication` (`8010`)
     3. `EladminSystemApplication` (`8020`)
   - **Optional services**:
     - `EladminStorageApplication` (`8030`, S3 file & avatar uploads)
     - `EladminQuartzApplication` (`8040`, scheduled jobs; add `-DSPRING_PROFILES_ACTIVE=dev,quartz` for JDBC clustering)
     - `EladminGenApplication` (`8050`, code generator)
4. Verify healthy instances in Nacos **Service Management → Service List**, then browse aggregated API docs at `http://localhost:8000/doc.html`.

## 5. Start Frontend & Verify

```bash
cd eladmin-web
npm install
npm run dev
```

Visit [http://localhost:8013](http://localhost:8013) (Vite proxies `/api` and WebSocket to `http://localhost:8000`) and sign in with `admin` / `123456`:
- Open **System Monitor → Server Monitor** and toggle **Cluster Overview** to inspect CPU, memory, and JVM metrics across all registered instances;
- Open **System Monitor → Cache Monitor** to inspect Redis memory, QPS, hit rate, and command stats.

[Nacos Setup](/en/pages/070102/) · [Architecture & Development](/en/pages/070103/) · [Storage & Email](/en/pages/070104/) · [Deployment & Troubleshooting](/en/pages/070105/)
