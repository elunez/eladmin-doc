---
title: Scheduled Jobs
---

# Scheduled Jobs

## Overview

For simple background jobs on a fixed interval, Spring's built-in `@Scheduled` is enough. When you need to create, pause, resume, run immediately, chain sub-tasks, or send failure alerts from the admin UI, use the built-in **Quartz dynamic scheduler** (source in `eladmin-modules/eladmin-quartz`, package `vip.eladmin.quartz`; in JPA v2.9 / MP v1.3 and earlier, it lived in `eladmin-system`, package `vip.eladmin.modules.quartz`).

## Explicitly Registering Task Beans

Since JPA v2.8 and MyBatis-Plus v1.2, for security hardening, the Quartz scheduler **no longer invokes arbitrary Spring bean methods via reflection; it only executes tasks explicitly registered in `QuartzTasksConfig`**.

### 1. Implement the Task Bean

```java
@Slf4j
@Service
public class TestTask {

    public void run() {
        log.info("run succeeded");
    }

    public void run1(String str) {
        log.info("run1 succeeded with arg: {}", str);
    }

    public void run2() {
        log.info("run2 succeeded");
    }
}
```

### 2. Register in `QuartzTasksConfig`

Source path: `eladmin-modules/eladmin-quartz/src/main/java/vip/eladmin/quartz/config/QuartzTasksConfig.java` (previously `eladmin-system/src/main/java/vip/eladmin/modules/quartz/config/QuartzTasksConfig.java`). Use `withoutArguments` for no-arg methods and `withStringArgument` for methods taking a single `String` parameter:

```java
@Configuration(proxyBeanMethods = false)
public class QuartzTasksConfig {

    @Bean
    public QuartzTaskRegistration testTaskRun(TestTask task) {
        return QuartzTaskRegistration.withoutArguments("testTask", "run", task::run);
    }

    @Bean
    public QuartzTaskRegistration testTaskRun1(TestTask task) {
        return QuartzTaskRegistration.withStringArgument("testTask", "run1", task::run1);
    }

    @Bean
    public QuartzTaskRegistration testTaskRun2(TestTask task) {
        return QuartzTaskRegistration.withoutArguments("testTask", "run2", task::run2);
    }
}
```

::: warning Security & Troubleshooting
The **Bean Name** and **Method Name** configured in the UI must match the values passed to `QuartzTaskRegistration` exactly. Unregistered beans or methods are rejected when saving or executing.
:::

## Configuring & Monitoring Jobs in the Admin UI

Go to **System Management → Job Scheduling** and click **Add**:

- **Bean Name / Method Name**: Matches the registered `testTask` and `run` / `run1`. Leave the parameter empty for no-arg tasks, or supply a string argument for parameterized tasks.
- **Cron Expression**: Defines the trigger schedule.
- **Sub-tasks**: A searchable multi-select dropdown lets you pick multiple sub-tasks (displaying task name and `beanName.methodName`), automatically excluding the current task. Sub-tasks are triggered sequentially in selection order after the parent job succeeds.
- **Pause on Failure & Alert Email**: When **Pause on Failure** is enabled, a job is automatically paused if it throws an exception to avoid repeated failures. Supplying alert email addresses (comma-separated for multiple) sends failure notifications via the built-in email tool.
- **Execution Logs**: Click **Logs** in the toolbar to inspect historical runs by status (success/failure), duration, and exception details.

![Scheduled jobs and sub-task multi-select configuration](/images/2026/timing-subtask.png)

## Cluster Mode

By default, Quartz runs in single-node in-memory mode. For multi-instance deployments, enable Quartz JDBC cluster mode in two steps so the same job does not execute simultaneously across nodes:

1. Import `sql/quartz.sql` from the repository into the shared MySQL database.
2. Append `quartz` to your active Spring profiles (which loads `application-quartz.yml`):

```bash
java -jar eladmin-server.jar --spring.profiles.active=prod,quartz
```

## Common Cron Expressions

Quartz uses **6-field (second minute hour day-of-month month day-of-week)** or **7-field (with year)** Cron expressions:

| Expression | Meaning |
| --- | --- |
| `0/5 * * * * ?` | Every 5 seconds |
| `0 0/5 * * * ?` | Every 5 minutes |
| `0 0 12 * * ?` | Every day at 12:00 PM (noon) |
| `0 15 10 * * ?` | Every day at 10:15 AM |
| `0 0 10,14,16 * * ?` | Every day at 10:00 AM, 2:00 PM, and 4:00 PM |
| `0 0/30 9-17 * * ?` | Every 30 minutes between 9:00 AM and 5:59 PM daily |
| `0 15 10 ? * MON-FRI` | Monday through Friday at 10:15 AM |
| `0 0 12 ? * WED` | Every Wednesday at 12:00 PM |
| `0 15 10 15 * ?` | On the 15th of every month at 10:15 AM |
| `0 15 10 L * ?` | On the last day of every month at 10:15 AM |
| `0 15 10 ? * 6L` | On the last Friday of every month at 10:15 AM |
| `0 15 10 ? * 6#3` | On the third Friday of every month at 10:15 AM |

### Upgrading an Existing JDBC Job Store {#upgrading-jdbc-store}

When upgrading from JPA ≤ v2.9 or MP ≤ v1.3, the Quartz database may still contain jobs referencing legacy Java package names. Stop all instances sharing that job store, take a backup, and run `sql/upgrade/optional/20261212_重建旧版Quartz调度.sql` from the corresponding repository. The script matches both legacy class names—`me.zhengjie.modules.quartz.utils.ExecutionJob` and `vip.eladmin.modules.quartz.utils.ExecutionJob`—and assumes the default scheduler name `eladmin` and table prefix `qrtz_` (adjust these if you customized them). Instances using the in-memory store do not need to run this script or import `sql/quartz.sql`. The script checks for the required Quartz tables in the current database, skips cleanup with a reason if any are missing, and outputs the number of cleaned-up jobs upon completion. If a JDBC-enabled instance reports missing tables or `0` matches, verify the selected database, scheduler name, and table prefix.

The script removes only legacy records that can be rebuilt from `sys_quartz_job`, preserving job definitions, paused states, and execution logs. Enabled jobs are rebuilt automatically on startup of the new version; paused jobs are rebuilt when manually resumed. Misfires during downtime are not re-run—verify the next fire time of critical jobs after upgrading.
