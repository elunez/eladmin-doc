---
title: Async & Monitoring
---

# Async & Monitoring

## Async Thread Pools (`AsyncExecutor`)

Spring Boot's default `SimpleAsyncTaskExecutor` spawns a new thread for every call and can quickly exhaust resources under high load. ELADMIN provides Spring-managed bounded thread pools in `vip.eladmin.common.config.AsyncExecutor` (`eladmin-common`), configured with `CallerRunsPolicy`, a `60s` graceful shutdown, SLF4J `MDC` context propagation, and an `AsyncUncaughtExceptionHandler` fallback. Pool sizes are configured in `application.yml` under `task.pool.*` and `task.async-pool.*`:

```yaml
task:
  pool:
    core-pool-size: 10
    max-pool-size: 30
    keep-alive-seconds: 60
    queue-capacity: 50
  async-pool:
    core-pool-size: 4
    max-pool-size: 8
    keep-alive-seconds: 60
    queue-capacity: 50
```

### Built-In Dual Thread Pools

`AsyncExecutor` registers two managed thread pools, both using `CallerRunsPolicy` (when the queue is full, the calling thread runs the task instead of dropping it):

| Pool | Usage | Thread Name Prefix | Use Case |
| --- | --- | --- | --- |
| Default async pool (`elAsync`, `@Primary`) | `@Async` | `el-async-*` | General async business work (emails, logging, notifications) |
| Dedicated heavy-task pool (bean `taskAsync`) | `@Async("taskAsync")` | `el-task-*` | Isolated long-running tasks or parallel computation so they do not starve normal async work (Quartz `ExecutionJob` runs directly on Quartz worker threads and no longer nests inside `taskAsync`) |

```java
@Service
public class NotifyService {

    // Uses the default async pool (el-async-*)
    @Async
    public void sendWelcomeEmail(String email) {
        // Send email asynchronously
    }

    // Uses the dedicated heavy-task pool (el-task-*)
    @Async("taskAsync")
    public void runHeavyJob() {
        // Long-running background computation
    }
}
```

::: warning Common `@Async` Pitfalls
1. **Self-invocation is ignored**: `@Async` relies on Spring AOP proxies. Calling `this.xxx()` inside the same class runs synchronously—extract the method into a separate bean instead.
2. **Security and web context are not propagated**: `AsyncExecutor` propagates SLF4J `MDC` via a `TaskDecorator`, but `RequestHolder.getHttpServletRequest()` and `SecurityUtils.getCurrentUsername()` are unavailable inside async threads. **Extract the username and needed parameters on the calling thread before invoking the `@Async` method.**
:::

## Server & Cache Monitoring

Under **System Monitor**, ELADMIN provides two live dashboards—**Server Monitor (`/monitor/server`)** and **Cache Monitor (`/monitor/cache`)**—collected via **OSHI**, JDK `ManagementFactory`, and read-only Spring Data Redis commands in `vip.eladmin.service.impl.MonitorServiceImpl` (`eladmin-server`), returning strongly typed `ServerMonitorVo` and `RedisMonitorVo` objects from `vip.eladmin.model.resp`:

![Server Monitor](/images/2026/monitor-server.png)

- **Server Monitor (`GET /api/monitor`, permission `monitor:list`)**:
  - Host info: OS, architecture, IP, application/host uptime, and 1/5/15-minute load averages.
  - Core health: total CPU usage (broken down into user / system / I/O wait), physical memory and swap, JVM heap (used / `-Xmx` max / non-heap), and deduplicated disk partition details with virtual mounts filtered out.
  - JVM diagnostics: live/daemon/peak thread counts, GC counts and cumulative time per collector, JDK version, and start time (sensitive server details such as `JAVA_HOME`, working directory, hostname, and PID are omitted).
- **Cache Monitor (`GET /api/monitor/redis`, permission `cache:list`)**:
  - Uses native read-only commands (`INFO`, `INFO commandstats`, `DBSIZE`) to report Redis version, mode/role/persistence status, used/peak memory and fragmentation ratio, instantaneous ops/sec, cache hit ratio, connections and total keys, top 10 most frequent commands with call counts and average latency, and keyspace/average TTL per logical database (`db0`–`db15`).
- **Performance & security safeguards**:
  - Reuses a singleton OSHI `SystemInfo` and computes non-blocking CPU deltas from cached ticks. Both dashboards maintain independent **1.5-second snapshot debounce caches** and apply per-IP `@Limit` rate limiting.
  - `monitor.mask-sensitive` is enabled by default (`MONITOR_MASK_SENSITIVE=true`), masking IPs (e.g., `10.*.*.10`), hiding the Redis port, and exposing only the root partition (exact OS, JDK, and Redis versions remain visible). Set it to `false` on trusted internal networks if you need full IPs and all partitions.
  - Both dashboards render smooth trend charts over the last 30 samples (theme-aware and responsive), threshold alert colors, and selectable refresh intervals (3s / 5s / 10s / manual), automatically pausing polling when the tab is hidden.

::: tip Looking for Other Core Capabilities?
Core conventions and security features previously grouped on this page have been moved to dedicated guides:
- Shared base classes `BaseEntity` / `BaseDTO` / `BaseMapper` → [Coding Conventions](/en/pages/010215/)
- `@Limit` rate limiting, `@AllowedSortFields` whitelist, and Redisson locks → [Locks & Security](/en/pages/010216/)
:::
