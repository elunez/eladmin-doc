---
title: System Logging
---

# System Logging

## How It Works (`@Log` + AOP Aspect + Events)

ELADMIN uses **Spring AOP + event-driven processing** to audit user actions and exceptions across modules without cluttering business code:

- The `@Log` annotation and `vip.eladmin.common.aspect.LogAspect` live in `eladmin-common` (so any business module only needs a dependency on `eladmin-common`). After running, the aspect publishes a Spring event: `vip.eladmin.common.model.LogRecordEvent`.
- In `eladmin-system`, `vip.eladmin.system.listener.LogRecordListener` listens for that event and delegates to `vip.eladmin.system.service.impl.SysLogServiceImpl` to write it asynchronously to `sys_log` (in JPA v2.9 / MP v1.3 and earlier, these lived in the standalone `eladmin-logging` module as `vip.eladmin.aspect.LogAspect` and `vip.eladmin.service.impl.SysLogServiceImpl`).

Annotating any Controller method with `@Log("operation description")` automatically captures:

1. **Operation logs (`INFO`)**: An `@Around` advice records execution duration, requester username, client IP, IP geolocation (`StringUtils.getCityInfo`), browser (`StringUtils.getBrowser`), fully qualified class and method name, and serialized request parameters, persisting them to `sys_log` on normal completion.
2. **Error logs (`ERROR`)**: The aspect catches unhandled exceptions thrown by the endpoint and publishes an `ERROR` log event. In addition to the base metadata, it stores the full stack trace (`ThrowableUtil.getStackTrace(e)`) to simplify diagnosing production issues.

## Example

```java
@Log("Create user")
@Operation(summary = "Create user")
@PostMapping
@PreAuthorize("@el.check('user:add')")
public ResponseEntity<Object> createUser(@Validated @RequestBody User resources) {
    resources.setPassword(passwordEncoder.encode("123456"));
    userService.create(resources);
    return new ResponseEntity<>(HttpStatus.CREATED);
}
```

## Best Practices & Caveats

::: warning Avoid Logging Sensitive Data
`LogAspect` persists Controller method parameters as JSON in `sys_log.params` and automatically redacts common credential fields recursively (including `password`, `pwd`, `pass`, `privateKey`, `secretKey`, `accessKey`, `token`, `jdbcUrl`, `configValue`, and credential keywords such as `secret` and `credential`). For **sensitive endpoints such as login, password changes, secret resets, large rich-text bodies, or domain-specific secrets**:
- To mask specific fields on an endpoint (e.g., notice/email body or verification codes), use `@Log(value = "...", excludeParams = {"content"})`;
- To skip recording request arguments altogether, use `@Log(value = "...", saveParams = false)` or omit `@Log`;
- High-frequency read endpoints (`GET` list queries) generally **should not** carry `@Log`, as they cause the log table to grow rapidly.
:::

- **Username fallback for unauthenticated endpoints**: When `SecurityUtils.getCurrentUsername()` is empty (for example, during login), the aspect attempts to populate the operator from the `username` field in the request arguments.
- **Periodic archiving or cleanup**: The top-right corner of the system log pages supports one-click clearing of operation logs or error logs. In production, pair this with a scheduled job to archive or purge `sys_log` rows older than your retention window (e.g., 90 days) to keep table size under control.

## Viewing Logs in the Admin UI

Under **System Monitor → Operation Logs / Error Logs**, you can filter by keyword and date range, export records, and expand error logs to inspect the full Java stack trace:

### Operation Logs

![Operation Logs](/images/2026/log-info.png)

### Error Logs

![Error Logs](/images/2026/log-error.png)

## Dedicated Login Logs (`sys_login_log`)

Starting with JPA `v3.1` / MP `v2.1`, login auditing no longer relies on `@Log` on `AuthController.login` (preventing expected failures like wrong passwords or locked accounts from polluting `sys_log` error logs). Instead, it uses a dedicated event flow and the `sys_login_log` table:

- **Async event persistence**: `AuthController.login` publishes `vip.eladmin.common.model.LoginLogEvent` on success and on every failure branch. `vip.eladmin.system.listener.LoginLogListener` asynchronously calls `SysLoginLogService.saveRecord`, populating IP geolocation, browser, and OS (`StringUtils.getOs`), and safely truncating fields to fit column lengths before inserting.
- **Admin management**: **System Monitor → Login Logs** (`GET /api/login-logs`, permissions `loginLog:list` / `loginLog:del` / `loginLog:unlock`) supports searching by username/IP/location/message and success/failure status, Excel export, and one-click clearing. Accounts that are currently locked are tagged **Locked** with a quick **Unlock** button.
- **Self-service in Profile**: Regular users can view a paginated history of their recent login time, location, IP, client, and result under **Profile → Login Logs** (`GET /api/login-logs/user`) to spot unfamiliar logins or suspicious attempts.
