---
title: Configuration & Environment
---

# Configuration & Environment

## Configuration File Layout

Backend configuration files are centralized in the startup module under `eladmin-server/src/main/resources/config/` (for JPA v2.9 / MP v1.3 and earlier, they reside in `eladmin-system/src/main/resources/config/` and the packaged artifact is `eladmin-system.jar`), organized via Spring Boot multi-environment profiles:

```text
eladmin-server/src/main/resources/config/
├── application.yml          # Shared config (port, HTTP/2, GZIP, Redis, thread pool, RSA, SMTP keys)
├── application-dev.yml      # Development config (data source, P6Spy, JWT, login captcha, file storage, S3)
├── application-prod.yml     # Production config (disables code generator & Swagger; injects secrets via env vars)
└── application-quartz.yml   # Quartz distributed cluster config (append the quartz profile when needed)
```

### Switching Environments

By default, `application.yml` activates the `dev` profile:

```yaml
spring:
  profiles:
    # Use dev for local development, prod for single-node production;
    # append quartz for Quartz clustering, e.g. prod,quartz
    active: dev
```

In production, override the active profile via command-line arguments or environment variables rather than repackaging:

```bash
java -jar eladmin-server.jar --spring.profiles.active=prod
# Enable Quartz clustered scheduling
java -jar eladmin-server.jar --spring.profiles.active=prod,quartz
```

## Core Configuration Groups

### 1. Server, Redis, and Thread Pool (`application.yml`)

| Key / Prefix | Default | Description |
| --- | --- | --- |
| `server.port` | `8000` | Backend HTTP listening port |
| `server.http2.enabled` | `true` | Enables HTTP/2 support |
| `server.compression.enabled` | `true` | Enables GZIP compression for text and JSON responses |
| `spring.data.redis.*` | `127.0.0.1:6379 / JPA DB 0 / MP DB 1` | Supports injection via `REDIS_HOST`, `REDIS_PORT`, `REDIS_PWD`, and `REDIS_DB`; shared by both `RedisTemplate` and `RedissonClient` (`spring.redis.*` on `jdk8-vue3`) |
| `spring.jpa.database-platform` | `org.hibernate.dialect.MySQLDialect` | JPA `master` only (not needed on `jdk8-vue3`). For MariaDB 10.6+, set `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect` |
| `redisson.enabled` | `true` | Toggle for the standalone Redisson distributed-lock client (enabled by default; set to `false` to disable auto-configuration and save connection pool resources) |
| `task.pool.*` | `core=10, max=30, queue=50` | Parameters for the custom default async thread pool (`AsyncExecutor`) |
| `code.expiration` | `300` | Email verification code TTL (seconds) |
| `smtp.credential-key` | `${SMTP_CREDENTIAL_KEY:}` | Encryption key for SMTP passwords (16-byte Base64; must be injected before using email features) |
| `alipay.credential-key` | `${ALIPAY_CREDENTIAL_KEY:${SMTP_CREDENTIAL_KEY:}}` | Encryption key for the Alipay app private key (16-byte Base64; falls back to `SMTP_CREDENTIAL_KEY` if not set separately) |
| `monitor.mask-sensitive` | `${MONITOR_MASK_SENSITIVE:true}` | Sensitive-data masking toggle for server and cache monitoring (enabled by default); masks IP addresses and hides Redis ports and non-root mount paths. Set to `false` for trusted internal networks |
| `rsa.private_key` | Built-in dev private key | Decrypts RSA-encrypted passwords submitted by the frontend; replace the key pair before deploying to production |

### 2. Data Source, Druid, and P6Spy (`application-dev.yml`)

In development, `com.p6spy.engine.spy.P6SpyDriver` proxies the Druid data source by default to print SQL statements with inlined parameters and execution time to the console (formatted by `CustomP6SpyLogger`). The built-in Druid monitor dashboard (`/druid/*`) and slow-SQL tracking (logging queries exceeding `2000ms` by default) are also enabled.

::: warning Production Recommendation
Disable P6Spy in production (switch back to `com.mysql.cj.jdbc.Driver` with a standard `jdbc:mysql://...` URL) to avoid SQL logging overhead, and restrict `/druid/*` access or isolate it behind a firewall.
:::

### 3. JWT Authentication and Auto-Renewal (`jwt.*`)

ELADMIN uses a dual **JWT + Redis online session** mechanism: issued JWTs do not embed a fixed expiration timestamp; instead, their lifetime is governed entirely by the Redis online session TTL. This allows instant forced logout and sliding renewal for active users.

```yaml
jwt:
  header: Authorization
  token-start-with: Bearer
  # Inject via environment variable in production; HS512 requires at least 64 bytes after Base64 decoding, or startup will fail
  base64-secret: ${JWT_BASE64_SECRET:...}
  # Online session validity (milliseconds), default 4 hours
  token-validity-in-seconds: 14400000
  online-key: "online_token:"
  code-key: "captcha_code:"
  # Renewal detection window (milliseconds, default 30 minutes): auto-renews when remaining TTL drops below this value on activity
  detect: 1800000
  # Extension duration per renewal (milliseconds, default 1 hour)
  renew: 3600000
```

### 4. Login and Captcha (`login.*`)

| Key | Default | Description |
| --- | --- | --- |
| `login.single-login` | `false` | When `true`, allows only one active session per account; a new login automatically evicts the previous session |
| `login.rate-limit.code-period` / `code-count` | `60` / `120` | Per-source-IP window (seconds) and max requests for `GET /auth/code`; set count to `0` to disable |
| `login.rate-limit.login-fail-period` / `login-fail-count` | `60` / `30` | Per-source-IP window (seconds) and max failed login attempts (counts failures only; successful logins do not consume quota); set count to `0` to disable |
| `login.user-cache.idle-time` | `21600` | TTL for cached logged-in user details (seconds, default 6 hours) |
| `login.code.code-type` | `spec` | Captcha type matching `LoginCodeEnum`: `spec` (static letters, recommended), `gif` (animated alphanumeric), `arithmetic`, `chinese`, `chinese_gif` |
| `login.code.expiration` | `2` | Captcha expiration time (minutes) |
| `login.code.width` / `height` / `length` | `111` / `36` / `4` | Captcha image dimensions and character length |

### 5. Security Switches and Storage Paths

```yaml
# Global code generator switch: keep false in production
generator:
  enabled: false

# OpenAPI 3 / Knife4j docs switch (controls both springdoc and knife4j): recommended to keep false in production
swagger:
  enabled: false

# Local storage directories and upload size limits (MB)
file:
  linux:
    path: /home/eladmin/file/
    avatar: /home/eladmin/avatar/
  maxSize: 100
  avatarMaxSize: 5
```

For S3-compatible object storage (`amz.s3.*`) and email settings, see [Storage & Email](/en/pages/010213/). For the complete list of production environment variables, see [Standard Deployment](/en/pages/010401/).

## Web MVC and JSON Serialization

`vip.eladmin.common.config.web.ConfigurerAdapter` (located at `vip.eladmin.config.webConfig.ConfigurerAdapter` in JPA v2.9 / MP v1.3 and earlier) centralizes the core Web MVC setup:

- **CORS filter (`CorsFilter`)**: Allows cross-origin preflight requests and credentials by default; restrict `addAllowedOriginPattern` to explicit frontend origins in production as needed.
- **Static resource mapping**: Maps `/avatar/**` and `/file/**` to the local `file.*.avatar` and `file.*.path` directories.
- **Sort parameter interceptor**: Globally registers `SortParameterInterceptor` to validate pagination sort fields together with `@AllowedSortFields`.
- **Jackson 3 customization (`JsonMapperBuilderCustomizer`)**: Delegates to `JsonUtils::applyDefaults` to configure unified date/time formatting (`yyyy-MM-dd HH:mm:ss`) and default serialization rules (the JDK 8 maintenance branch `jdk8-vue3` uses a Fastjson2 message converter).

## Dynamic System Configuration (`sys_config` / `ConfigApi`)

Starting from JPA `v3.1` / MP `v2.1`, ELADMIN includes a built-in **Parameter Configuration** module (**System → Config**, table `sys_config`) for managing dynamic parameters online without restarting the application.

### Built-in Parameters

| Key (`SysConfigKeys`) | Default | Description |
| --- | --- | --- |
| `sys.site.title` | `ELADMIN 管理系统` | Site title displayed in the browser tab, next to the sidebar logo, and on the login page |
| `sys.user.initPassword` | `123456` | Default initial password assigned when creating or batch-importing users |
| `sys.account.captchaEnabled` | `true` | Login captcha toggle (`true` enabled, `false` disabled; hides the captcha on the login page accordingly) |
| `sys.account.captchaType` | `spec` | Captcha style (`spec` / `gif` / `arithmetic` / `chinese` / `chinese_gif`); falls back to `spec` if invalid or blank |
| `sys.account.captchaExpiration` | `2` | Captcha TTL in minutes (must be a positive integer) |
| `sys.account.singleLogin` | `false` | Single-session login toggle (takes precedence over static `login.single-login`; falls back to static config if unset) |
| `sys.account.loginMaxFailCount` | `5` | Consecutive failed login attempts from the same source before temporarily throttling it (set `0` to disable) |
| `sys.account.loginLockMinutes` | `10` | Auto-unlock duration in minutes for a throttled source (must be a positive integer) |
| `sys.file.maxSize` | `100` | Maximum local file upload size in MB (takes precedence over static `file.maxSize`) |
| `sys.file.avatarMaxSize` | `5` | Maximum user avatar upload size in MB (takes precedence over static `file.avatarMaxSize`) |
| `sys.site.footerTxt` | Apache 2.0 copyright text | Footer copyright text (supports HTML links; leave blank to hide; sorted at the end of built-in parameters by default) |
| `sys.site.caseNumber` | `""` (empty) | ICP filing number shown in the footer (hidden when blank; sorted at the end of built-in parameters by default) |

- Built-in parameters (`built_in = 1`) are protected by default: their `configKey` cannot be changed, the built-in flag cannot be cleared, and they cannot be deleted.
- The table supports a `configSort` column (default `99`, smaller values appear first). The default list order is `built_in DESC → configSort ASC → id ASC`.
- `configValue` allows empty strings (e.g., leaving `sys.site.caseNumber` blank), with full support in both management UI and Excel export.
- `GET /api/config/site` is an anonymous public endpoint that **returns only three public fields: `title`, `footerTxt`, and `caseNumber`**. All other parameters remain protected by `config:list`.
- Parameter reads and writes are cached in Redis under `CacheKey.CONFIG_KEY` (`config::key:`), using a short-lived sentinel for missing keys to prevent cache penetration. Click **Refresh Cache** in the frontend toolbar to rebuild all parameter caches and immediately refresh site info.

### Reading Parameters from Business Modules

Inject the shared SPI interface `vip.eladmin.common.api.ConfigApi` in either the same module or another module:

```java
@RequiredArgsConstructor
@Service
public class DemoServiceImpl {

    private final ConfigApi configApi;

    public void checkSwitch() {
        String initPwd = configApi.getValue(SysConfigKeys.USER_INIT_PASSWORD, "123456");
        boolean captchaOn = configApi.getBoolean(SysConfigKeys.ACCOUNT_CAPTCHA_ENABLED, true);
        int retryLimit = configApi.getInt("biz.order.retryLimit", 3);
    }
}
```
