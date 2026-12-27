---
title: Locks & Security
---

# Locks & Security

ELADMIN bundles distributed locking, endpoint rate limiting, sort-field whitelisting, and credential encryption inside `eladmin-common`, ready for high-concurrency and production-hardening workloads.

## 1. Redisson Distributed Lock

The project depends only on the plain `org.redisson:redisson` client. `vip.eladmin.common.config.RedissonConfiguration` reuses Spring Boot's `spring.data.redis.*` properties to configure a standalone `RedissonClient` bean without taking over Spring Data Redis's Lettuce pool. It natively supports standalone, sentinel, cluster, and TLS topologies, as well as passwords, ACL usernames, and `Duration` timeouts. Inject `RedissonClient` directly into any service bean. If you do not need distributed locks, disable auto-configuration with `redisson.enabled: false`, or define your own `RedissonClient` bean to override the default (on `jdk8-vue3`, it reuses `spring.redis.*`).

### Recommended Locking Pattern

```java
@Service
@RequiredArgsConstructor
public class OrderServiceImpl {

    private final RedissonClient redissonClient;

    public void processOrder(Long orderId) {
        RLock lock = redissonClient.getLock("lock:order:" + orderId);
        boolean locked = false;
        try {
            // Wait up to 3s to acquire; omitting leaseTime enables the Watchdog to auto-renew before expiry
            locked = lock.tryLock(3, TimeUnit.SECONDS);
            if (!locked) {
                throw new BadRequestException("System busy, please try again later");
            }
            // Core business logic...
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("Operation interrupted, please retry");
        } finally {
            // Release only if held by the current thread to avoid unlocking another thread's lock
            if (locked && lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }
}
```

::: warning Ordering with `@Transactional`
When combining a lock with a transaction, **always wrap the transaction boundary inside the lock** (acquire lock → begin transaction → commit transaction → release lock). Otherwise, another thread may acquire the lock and read stale data before the transaction commits.
:::

## 2. Annotation-Based Rate Limiting (`@Limit`)

Implemented by `vip.eladmin.common.annotation.Limit` and `vip.eladmin.common.aspect.LimitAspect`, this feature enforces fixed-window rate limiting via atomic Redis Lua scripts. When a request exceeds the limit, it throws `BadRequestException` (HTTP 429). Under `LimitType.IP`, the client's `request.getRemoteAddr()` is always bound into the key even when a custom `key` is specified (spoofable `X-Forwarded-For` headers are not trusted by default; behind a reverse proxy, configure Spring Boot `server.forward-headers-strategy: native` with trusted proxy rules).

### Attributes

| Attribute | Type | Default | Description |
| --- | --- | --- | --- |
| `period` | `int` | Required | Rate-limit time window in seconds |
| `count` | `int` | Required | Maximum allowed requests within the window |
| `limitType` | `LimitType` | `CUSTOMER` | `CUSTOMER`: global limit by custom `key`; `IP`: per-client-IP limit |
| `key` | `String` | `""` | Rate-limit key (defaults to the method name in `CUSTOMER` mode when omitted) |
| `prefix` | `String` | `""` | Redis key prefix; group by domain (e.g., `"limit"`) |
| `name` | `String` | `""` | Human-readable endpoint description for logging |

### Examples

```java
// Allow at most 20 captcha requests per IP every 60 seconds
@Limit(key = "captcha", period = 60, count = 20, name = "Fetch captcha", prefix = "limit", limitType = LimitType.IP)
@AnonymousGetMapping(value = "/code")
public ResponseEntity<Object> getCode() {
    // ...
}

// Allow at most 5 expensive exports globally every 10 seconds
@Limit(key = "export_report", period = 10, count = 5, name = "Export report", prefix = "limit", limitType = LimitType.CUSTOMER)
@GetMapping("/download")
public void exportReport(HttpServletResponse response) {
    // ...
}
```

## 3. Sort-Field Whitelist (`@AllowedSortFields`)

By default, Spring Data's `Pageable` lets clients pass any property name via `?sort=xxx,desc`. Left unrestricted, malicious requests can trigger full-table scans on unindexed columns, errors, or entity-field probing.

ELADMIN validates sort parameters before the handler runs using `SortParameterInterceptor` (registered globally in `ConfigurerAdapter`) together with `@AllowedSortFields`, rejecting disallowed fields with HTTP 400:

```java
@GetMapping
@PreAuthorize("@el.check('storage:list')")
public ResponseEntity<PageResult<S3StorageVo>> queryS3Storage(
        S3StorageQueryCriteria criteria,
        @AllowedSortFields({"id", "createTime", "updateTime", "name", "bucket", "suffix", "type", "size"})
        Pageable pageable) {
    return new ResponseEntity<>(s3StorageService.queryAll(criteria, pageable), HttpStatus.OK);
}
```

::: tip Using with Frontend CRUD
If your frontend configures custom sorting such as `CRUD({ sort: ['dictSort,asc', 'id,desc'] })`, make sure every referenced field is included in the backend endpoint's `@AllowedSortFields` whitelist.
:::

## 4. Password & Sensitive Credential Security

ELADMIN applies layered encryption across different flows. Verify each item before going to production:

| Scenario | Class / Config | Security Notes |
| --- | --- | --- |
| **Login / password-change transport** | `RsaUtils` + `rsa.private_key` + frontend `src/utils/rsaEncrypt.js` | Frontend encrypts plaintext with the public key; backend decrypts with the private key before verifying. **Generate a fresh RSA key pair for production and update both frontend and backend.** |
| **Stored user passwords** | `BoundedBCryptPasswordEncoder` | Uses BCrypt hashing with a maximum plaintext length limit to prevent CPU DoS from oversized passwords. |
| **Stored SMTP password** | `SmtpCredentialCipher` + `SMTP_CREDENTIAL_KEY` | Encrypted at rest with a dedicated 16-byte Base64 environment-variable key so a database leak does not expose mail credentials. |
| **Stored Alipay app private key** | `AlipayCredentialCipher` + `ALIPAY_CREDENTIAL_KEY` | Encrypted at rest with AES-GCM (falls back to `SMTP_CREDENTIAL_KEY` when unset); `AlipayConfigForm` prevents the private key from being echoed in API responses or logs. |

## 5. Login Failure Lockout

`vip.eladmin.system.auth.service.LoginSecurityService` provides brute-force protection backed by dynamic system parameters and atomic Redis counters, enforced automatically in `AuthController.login`:

- **Parameter-driven** (editable online under **System Management → Parameters**, taking effect immediately):
  - `sys.account.loginMaxFailCount`: Maximum consecutive failed login attempts allowed from the same source (default `5`; set to `0` to disable).
  - `sys.account.loginLockMinutes`: Temporary throttle duration in minutes once the threshold is reached (default `10`; expires automatically in Redis).
- **Per-source isolation & anti-enumeration**: Failure counters (`CacheKey.LOGIN_SOURCE_FAIL_COUNT`, `login::src:fail:<sha256(username)>:<remoteIp>`) and lock keys (`CacheKey.LOGIN_SOURCE_LOCK`, `login::src:lock:<sha256(username)>:<remoteIp>`) are isolated per direct client IP so an anonymous caller cannot lock out legitimate users from other sources, returning HTTP 429 only to the offending source. Nonexistent usernames undergo the same failure counting and dummy BCrypt timing alignment, and all credential failures return a unified `"用户名或密码错误"` response (account disabled status is only revealed after password verification succeeds).
- **Configurable per-source rate limits & check order**: `GET /auth/code` and `POST /auth/login` enforce direct-IP rate limits configured under `login.rate-limit.*` in `application.yml` (HTTP 429 on excess; set count to `0` to disable). Captcha issuance defaults to 120 requests / 60s per IP, while login rate limiting counts **failed attempts only** (default 30 failures / 60s per IP) so normal logins behind a shared office NAT IP are never throttled. Both rate-limit and source-lock checks run before captcha, RSA decryption, and database queries. Invalid captchas count toward per-IP login failure rate limits but not per-account password failure counts. A successful login clears only the current source IP's password failure record for that account without unlocking other offending sources.
- **Manual admin unlock**: Under **System Monitor → Login Logs**, admins can click **Unlock** on any row marked **Locked**, or click **Unlock Account** in the top-right corner and enter a username to clear all source-level locks for that account (`DELETE /api/login-logs/unlock?username=...`, permission `loginLog:unlock`).

### Reverse Proxy & Trusted Source IP

`@Limit(limitType = LimitType.IP)` and `LoginSecurityService` read `request.getRemoteAddr()` by default and ignore spoofable client headers such as `X-Forwarded-For`. When deploying behind Nginx or another reverse proxy, configure trusted proxy forwarding so visitors do not all share the proxy's IP for rate limiting and login throttling:

1. **Nginx and backend on the same host or private network** (`127.0.0.1`, `10.x`, `172.16-31.x`, `192.168.x`): enable Spring Boot's native forwarded-header handling:
   ```yaml
   server:
     forward-headers-strategy: native
   ```
2. **Nginx and backend across different public hosts**: Tomcat only trusts private subnets by default. Keep `forward-headers-strategy: native` and append your Nginx egress IP via environment variable (recommended over committing server IPs into Git), while restricting the backend port in your firewall to that Nginx IP only:
   ```bash
   SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES='127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[0-1])\.\d+\.\d+|<escaped-nginx-public-ip>'
   ```
3. **Prevent spoofing at the edge Nginx**: if Nginx faces clients directly without a CDN, overwrite the header with `proxy_set_header X-Forwarded-For $remote_addr;`. If behind a CDN, keep `$proxy_add_x_forwarded_for` and configure `set_real_ip_from` for your CDN ranges.
