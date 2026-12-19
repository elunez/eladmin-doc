---
title: Locks & Security
---

# Locks & Security

ELADMIN bundles distributed locking, endpoint rate limiting, sort-field whitelisting, and credential encryption inside `eladmin-common`, ready for high-concurrency and production-hardening workloads.

## 1. Redisson Distributed Lock

The project depends only on the plain `org.redisson:redisson` client. `vip.eladmin.common.config.RedissonConfiguration` reuses Spring Boot's `spring.redis.*` properties to configure a standalone `RedissonClient` bean without taking over Spring Data Redis's Lettuce pool. It natively supports standalone, sentinel, cluster, and TLS topologies, as well as passwords, ACL usernames, and `Duration` timeouts. Inject `RedissonClient` directly into any service bean. If you do not need distributed locks, disable auto-configuration with `redisson.enabled: false`, or define your own `RedissonClient` bean to override the default.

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

Implemented by `vip.eladmin.common.annotation.Limit` and `vip.eladmin.common.aspect.LimitAspect`, this feature enforces fixed-window rate limiting via atomic Redis Lua scripts. When a request exceeds the limit, it throws `BadRequestException` (HTTP 400).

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
  - `sys.account.loginMaxFailCount`: Maximum consecutive failed login attempts allowed (default `5`; set to `0` to disable lockout).
  - `sys.account.loginLockMinutes`: Temporary lockout duration in minutes once the threshold is reached (default `10`; unlocks automatically when the Redis key expires).
- **Key space & normalization**: Both `CacheKey.LOGIN_FAIL_COUNT` (`login::fail:count:<username>`) and `CacheKey.LOGIN_LOCK` (`login::lock:<username>`) trim whitespace and lowercase the username to prevent bypassing counters via casing differences.
- **Check order & boundaries**: The lock check runs before RSA decryption and database/BCrypt verification, rejecting locked accounts immediately. Invalid captcha submissions do not count toward password failures. A successful login immediately clears both the failure counter and lock state.
- **Manual admin unlock**: Under **System Monitor → Login Logs**, admins can click **Unlock** on any row marked **Locked**, or click **Unlock Account** in the top-right corner and enter a username (`DELETE /api/login-logs/unlock?username=...`, permission `loginLog:unlock`).
