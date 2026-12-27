---
title: Deployment & Troubleshooting
---

# Deployment & Troubleshooting

This guide covers production security baselines, Maven packaging and low-memory launch commands, Nginx gateway proxying, Quartz clustering, and common troubleshooting steps for `eladmin-cloud`.

## 1. Production Config & Security Baseline

### Switch to Native MySQL Driver (Disable P6Spy)

`eladmin-datasource.yml` enables P6Spy for local SQL logging by default. **Switch back to the native MySQL driver in production** to avoid overhead and sensitive SQL logs:

```yaml
spring:
  datasource:
    druid:
      driverClassName: com.mysql.cj.jdbc.Driver
      url: jdbc:mysql://<mysql-host>:3306/eladmin-cloud?serverTimezone=Asia/Shanghai&characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true
```

### Enforce `prod` Profile & Production Secrets

The default `dev` profile loads bundled local dev secrets (`eladmin-dev.properties` and `eladmin-rsa-dev.properties`) and is strictly for local development. Always set `prod` in production:

```bash
SPRING_PROFILES_ACTIVE=prod
# For clustered Quartz scheduling:
# SPRING_PROFILES_ACTIVE=prod,quartz
```

Inject the following environment variables (services fail fast on startup if required secrets are missing or too short):

| Variable | Scope | Requirements |
| --- | --- | --- |
| `JWT_BASE64_SECRET` | All services (identical) | Single-line Base64 encoding of at least 64 random bytes (`openssl rand -base64 64 \| tr -d '\n'`) |
| `INTERNAL_AUTH_SECRET` | All services (identical) | High-entropy random string of at least 32 characters for gateway headers & `@InnerAuth` |
| `RSA_PRIVATE_KEY` | `eladmin-auth`, `eladmin-system` only | Single-line Base64 PKCS#8 private key; never expose to frontend or shared configs |
| `VUE_APP_RSA_PUBLIC_KEY` | `eladmin-web` build time | Public key paired with `RSA_PRIVATE_KEY` |
| `NACOS_SERVER_ADDR` | All services | Nacos server address, e.g. `10.0.0.10:8848` |
| `NACOS_USERNAME` / `NACOS_PASSWORD` | All services | Required when Nacos server authentication is enabled |
| `NACOS_NAMESPACE` | All services (optional) | Nacos namespace ID for multi-environment isolation |
| `SWAGGER_ENABLED` | Gateway & services | Set to `false` in production to disable aggregated API docs |

> Keep `eladmin.security.allow-direct-token: false` in production so all external traffic passes through the gateway. Rotating `JWT_BASE64_SECRET` invalidates existing online tokens.

## 2. Build & Launch Examples

### Backend Packaging

From `eladmin-cloud/` (directory containing the root `pom.xml`):

```bash
mvn clean package -DskipTests
```

Executable JARs are produced under each service's `target/` directory (e.g. `eladmin-gateway/target/eladmin-gateway-1.0.0-SNAPSHOT.jar`).

### Low-Memory / Standard Launch (JDK 17 / 21)

Size heap and metaspace explicitly per service (`redisson.enabled=false` is already the default):

```bash
export SPRING_PROFILES_ACTIVE=prod
export NACOS_SERVER_ADDR=127.0.0.1:8848
export NACOS_USERNAME=nacos
export NACOS_PASSWORD=<nacos-password>
export JWT_BASE64_SECRET=<64-byte-base64-secret>
export INTERNAL_AUTH_SECRET=<32+-char-secret>
export SWAGGER_ENABLED=false

# 1. Gateway
nohup java -Xms128m -Xmx256m -XX:MaxMetaspaceSize=160m \
  -jar eladmin-gateway-1.0.0-SNAPSHOT.jar > logs/gateway.log 2>&1 &

# 2. Auth (requires RSA_PRIVATE_KEY)
RSA_PRIVATE_KEY=<rsa-private-key> \
nohup java -Xms128m -Xmx256m -XX:MaxMetaspaceSize=160m \
  -jar eladmin-auth-1.0.0-SNAPSHOT.jar > logs/auth.log 2>&1 &

# 3. System (requires RSA_PRIVATE_KEY)
RSA_PRIVATE_KEY=<rsa-private-key> \
nohup java -Xms256m -Xmx512m -XX:MaxMetaspaceSize=256m \
  -jar eladmin-system-1.0.0-SNAPSHOT.jar > logs/system.log 2>&1 &
```

> Launch `eladmin-storage` and `eladmin-quartz` only as needed; `eladmin-gen` is typically not deployed in production.

### Frontend Build

```bash
cd eladmin-web
npm install
# Inject matching production public key if RSA keys were rotated:
# export VUE_APP_RSA_PUBLIC_KEY="<production-rsa-public-key>"
npm run build:prod
```

Upload `eladmin-web/dist/` to your Nginx static root.

## 3. Nginx Reverse Proxy & Trusted Client IP

Route all backend REST and WebSocket traffic through a single `/api/` location (see `docker/nginx/eladmin-cloud.conf`):

```nginx
server {
    listen 80;
    server_name _;
    client_max_body_size 100m;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Forward API & WebSocket only; do not expose /doc.html or /actuator
    location ^~ /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 3600s;
    }
}
```

### Gateway Trusted Proxies

By default the gateway ignores forwarded headers (`GATEWAY_TRUST_FORWARD_HEADERS=false`) to prevent IP spoofing:

- **Behind Nginx**: Set `GATEWAY_TRUST_FORWARD_HEADERS=true` and `GATEWAY_TRUSTED_PROXIES` to the proxy egress IP (`127.0.0.1` when co-located, or comma-separated private IPs across hosts), and restrict gateway port access to trusted proxies only.
- **Direct access to gateway**: Keep `GATEWAY_TRUST_FORWARD_HEADERS=false`.

## 4. Quartz Clustering & Table Name Casing

- Fresh databases: import `sql/quartz.sql` (uppercase `QRTZ_` tables matching `tablePrefix: QRTZ_` in `application-quartz.yml`) and launch `eladmin-quartz` with `SPRING_PROFILES_ACTIVE=prod,quartz`.
- Existing databases with lowercase `qrtz_*` tables on case-sensitive Linux MySQL: stop all scheduler nodes, back up the DB, and execute `sql/upgrade/20261225_统一Quartz集群表名大小写.sql` before restarting (`sql/quartz.sql` drops tables and must not be used for upgrades).

## 5. Rollout & Troubleshooting

- **Upgrade order**: Upgrade downstream services before `eladmin-gateway` whenever propagated headers change. Avoid mixing old and new `eladmin-auth` instances during single-login session upgrades.
- **Redis topology**: Atomic single-login Lua scripts operate on session keys and `online_index:` keys together, targeting Standalone, Master-Replica, and Sentinel deployments rather than cross-slot Redis Cluster.

| Symptom | Checkpoints |
| --- | --- |
| `UnsupportedClassVersionError` (class file version 61.0) | Default `java` on the host is JDK 8; invoke JDK 17 / 21 via its absolute path |
| Session immediately expires right after login | Verify `eladmin-gateway` and `eladmin-auth` share the same Redis database (`spring.data.redis.database`), `JWT_BASE64_SECRET`, and `INTERNAL_AUTH_SECRET` |
| UI shows "Service temporarily unavailable" (503) | Confirm the target microservice (`eladmin-gen`, `eladmin-storage`, `eladmin-quartz`, etc.) is running and healthy in Nacos |
| An instance shows "Unreachable" in Server Monitor | Verify direct network reachability from `eladmin-system` to that instance and matching `INTERNAL_AUTH_SECRET` |
| Avatar upload fails or reports storage disabled | Confirm `eladmin-storage` is running and `eladmin-storage.yml` endpoint, credentials, and bucket policies are valid |

[Quick Start](/en/pages/070101/) · [Nacos Setup](/en/pages/070102/) · [Architecture & Development](/en/pages/070103/) · [Storage & Email](/en/pages/070104/)
