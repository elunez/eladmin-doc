---
title: 异步与监控
---

# 异步与监控

## 一、异步线程池（`AsyncExecutor`）

Spring Boot 默认的 `SimpleAsyncTaskExecutor` 每次调用都会新建线程，在高并发下容易耗尽资源。ELADMIN 在 `eladmin-common` 的 `vip.eladmin.common.config.AsyncExecutor` 中统一由 Spring 托管了有界线程池（均支持 `CallerRunsPolicy` 拒绝兜底、优雅停机 `60s`、SLF4J `MDC` 日志上下文透传与 `AsyncUncaughtExceptionHandler` 异常日志兜底），并通过 `application.yml` 中的 `task.pool.*` / `task.async-pool.*` 集中管理参数：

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

### 内置双线程池分工

`AsyncExecutor` 同时提供了两个托管线程池，拒绝策略均为 `CallerRunsPolicy`（队列满时由调用线程兜底执行，避免直接丢弃任务）：

| 线程池 | 使用方式 | 线程名前缀 | 适用场景 |
| --- | --- | --- | --- |
| 默认异步线程池（`elAsync`，`@Primary`） | `@Async` | `el-async-*` | 通用业务异步操作（发邮件、写日志、通知推送） |
| 独立耗时任务线程池（Bean 名 `taskAsync`） | `@Async("taskAsync")` | `el-task-*` | 独立耗时异步任务或并行计算，避免与普通业务相互抢占线程（Quartz 定时任务 `ExecutionJob` 直接在 Quartz 工作线程内执行，不再嵌套占满 `taskAsync`） |

```java
@Service
public class NotifyService {

    // 使用默认异步线程池（el-async-*）
    @Async
    public void sendWelcomeEmail(String email) {
        // 异步发送邮件
    }

    // 指定独立耗时任务线程池（el-task-*）
    @Async("taskAsync")
    public void runHeavyJob() {
        // 耗时后台计算
    }
}
```

::: warning 使用 `@Async` 的常见注意项
1. **同类内部自调用不生效**：`@Async` 依赖 Spring AOP 代理，在同一个类内通过 `this.xxx()` 调用会退化为同步执行，应拆分到独立 Bean 中调用；
2. **安全与 Web 上下文不会自动传递**：`AsyncExecutor` 已通过 `TaskDecorator` 自动透传 SLF4J `MDC` 日志上下文，但进入异步线程后 `RequestHolder.getHttpServletRequest()` 与 `SecurityUtils.getCurrentUsername()` 仍无法读取原请求上下文，**需要在调用 `@Async` 方法前先在主线程取出用户名/参数再传入**。
:::

## 二、服务监控与缓存监控

「系统监控」下提供独立的 **服务监控（`/monitor/server`）** 与 **缓存监控（`/monitor/cache`）** 两个实时看板（后端基于 **OSHI**、JDK `ManagementFactory` 与 Spring Data Redis 只读命令采集，源码位于 `eladmin-server` 的 `vip.eladmin.service.impl.MonitorServiceImpl`，分别返回位于 `vip.eladmin.model.resp` 的强类型 `ServerMonitorVo` 与 `RedisMonitorVo`）：

![服务监控](/images/2026/monitor-server.png)

- **服务监控（`GET /api/monitor`，权限 `monitor:list`）**：
  - 宿主机信息：操作系统、架构、IP、应用/宿主机运行时长、1/5/15 分钟平均负载；
  - 核心健康指标：CPU 总使用率（含用户态 / 内核态 / IO 等待细分）、系统物理内存与 Swap、JVM 堆内存（已用 / `-Xmx` 上限 / 非堆）、以及过滤虚拟挂载并去重后的多磁盘分区明细；
  - JVM 深度诊断：活跃/守护/峰值线程数、各垃圾收集器 GC 次数与累计耗时、JDK 版本与启动时间（不暴露 `JAVA_HOME`、工作目录、主机名与进程 PID 等服务端敏感信息）；
- **缓存监控（`GET /api/monitor/redis`，权限 `cache:list`）**：
  - 通过原生只读命令 `INFO`、`INFO commandstats`、`DBSIZE` 采集 Redis 版本、运行模式/角色/持久化状态、已用/峰值内存与碎片率、瞬时 QPS、缓存命中率、连接与 Key 总数、Top 10 高频命令调用次数与均耗、以及各逻辑库（`db0`~`db15`）键空间与平均 TTL；
- **性能与安全防护**：
  - 后端全局单例复用 OSHI `SystemInfo`，通过缓存上次 CPU ticks 做无阻塞差值计算，服务监控与缓存监控各自维护独立的 **1.5 秒快照防抖缓存**，并配合 `@Limit` 做单 IP 限流防刷；
  - `monitor.mask-sensitive` 默认开启（`MONITOR_MASK_SENSITIVE=true`），自动对 IP 打码（如 `10.*.*.10`）、隐藏 Redis 端口并仅暴露根分区（OS、JDK 与 Redis 精确版本正常展示）；内网自用如需查看完整 IP 与全部分区，可设为 `false`；
  - 前端均提供最近 30 次采样的平滑趋势图（跟随主题色并自适应容器尺寸）、阈值告警配色与刷新周期切换（3s / 5s / 10s / 手动），切走标签页或隐藏窗口自动暂停轮询。

::: tip 找其他基础能力？
原本归档在本页的基础开发与安全能力已拆分为独立专题，方便直接查阅：
- 公共基类 `BaseEntity` / `BaseDTO` / `BaseMapper` → [开发规范](/pages/010215/)
- 接口限流 `@Limit`、排序白名单 `@AllowedSortFields` 与 Redisson 锁 → [锁与安全防护](/pages/010216/)
:::
