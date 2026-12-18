---
title: 定时任务
---

# 定时任务

## 简介

对于固定周期的简单后台任务，使用 Spring 原生 `@Scheduled` 即可；如需在后台界面动态新增、暂停、恢复、立即执行、配置子任务链路与失败告警，使用内置的 **Quartz 动态任务调度**（源码位于 `eladmin-modules/eladmin-quartz` 模块的 `vip.eladmin.quartz` 包；JPA v2.9 / MP v1.3 及之前版本位于 `eladmin-system` 模块的 `vip.eladmin.modules.quartz` 包）。

## 显式注册任务类

自 JPA v2.8 与 MyBatis-Plus v1.2 起，出于安全加固考虑，Quartz 调度器**不再反射调用任意 Spring Bean 方法，只执行在 `QuartzTasksConfig` 中显式注册的任务**。

### 1. 编写任务执行 Bean

```java
@Slf4j
@Service
public class TestTask {

    public void run() {
        log.info("run 执行成功");
    }

    public void run1(String str) {
        log.info("run1 执行成功，参数为：{}", str);
    }

    public void run2() {
        log.info("run2 执行成功");
    }
}
```

### 2. 在 `QuartzTasksConfig` 中注册

源码路径：`eladmin-modules/eladmin-quartz/src/main/java/vip/eladmin/quartz/config/QuartzTasksConfig.java`（旧版位于 `eladmin-system/src/main/java/vip/eladmin/modules/quartz/config/QuartzTasksConfig.java`）。无参方法使用 `withoutArguments`，接收单个字符串参数的方法使用 `withStringArgument`：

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

::: warning 安全与排查提示
在页面配置的 **Bean 名称** 与 **执行方法** 必须与 `QuartzTaskRegistration` 注册时完全一致，未注册的 Bean/方法会在保存或执行时被拒绝。
:::

## 在后台配置与监控任务

打开「系统管理 → 任务调度」点击「新增」：

- **Bean 名称 / 执行方法**：对应注册的 `testTask` 与 `run` / `run1`；无参任务参数留空，有参任务填写字符串参数；
- **Cron 表达式**：指定触发周期；
- **子任务**：支持通过可搜索的多选下拉选择多个子任务（展示任务名称与 `beanName.methodName`），自动排除当前任务自身，主任务执行成功后按选择顺序依次触发；
- **失败后暂停 & 告警邮箱**：开启「失败后暂停」后，任务抛出异常会自动置为暂停态避免持续报错；填写告警邮箱（支持英文逗号分隔多个）会在失败时通过邮件工具发送告警通知；
- **执行日志**：点击工具栏「日志」按钮可按状态（成功/失败）查看历史执行记录、耗时与异常详情。

![定时任务与子任务多选配置](/images/2026/timing-subtask.png)

## 集群部署模式

系统默认按单机内存模式运行。多实例集群部署时，按以下两步开启 Quartz JDBC 集群模式（避免同一任务在多台机器重复执行）：

1. 将仓库中的 `sql/quartz.sql` 导入各实例共用的 MySQL 数据库；
2. 启动参数在现有 Spring Profile 后追加 `quartz`（对应配置文件 `application-quartz.yml`）：

```bash
java -jar eladmin-server.jar --spring.profiles.active=prod,quartz
```

## 常用 Cron 表达式速查

Quartz 使用 **6 位（秒 分 时 日 月 周）** 或 **7 位（含年）** Cron 表达式：

| 表达式 | 含义 |
| --- | --- |
| `0/5 * * * * ?` | 每隔 5 秒执行一次 |
| `0 0/5 * * * ?` | 每隔 5 分钟执行一次 |
| `0 0 12 * * ?` | 每天中午 12:00 触发 |
| `0 15 10 * * ?` | 每天上午 10:15 触发 |
| `0 0 10,14,16 * * ?` | 每天 10:00、14:00、16:00 触发 |
| `0 0/30 9-17 * * ?` | 每天 9:00 至 17:59 期间每半小时触发 |
| `0 15 10 ? * MON-FRI` | 每周一至周五上午 10:15 触发 |
| `0 0 12 ? * WED` | 每周三中午 12:00 触发 |
| `0 15 10 15 * ?` | 每月 15 日上午 10:15 触发 |
| `0 15 10 L * ?` | 每月最后一日上午 10:15 触发 |
| `0 15 10 ? * 6L` | 每月最后一个星期五上午 10:15 触发 |
| `0 15 10 ? * 6#3` | 每月第三个星期五上午 10:15 触发 |

### 升级已有的 JDBC 调度库

从 JPA ≤ v2.9 或 MP ≤ v1.3 升级时，Quartz 库里可能仍有旧 Java 包名的任务。停止所有共用该调度库的实例，备份后执行对应源码仓库后续补充的 `sql/upgrade/optional/20261212_重建旧版Quartz调度.sql`。脚本会同时匹配 `me.zhengjie.modules.quartz.utils.ExecutionJob` 与 `vip.eladmin.modules.quartz.utils.ExecutionJob` 两代旧包名，使用默认调度器名称 `eladmin` 和表前缀 `qrtz_`，自定义配置需先核对并调整。使用内存调度的实例无需执行，也无需导入 `sql/quartz.sql`。脚本会检查当前库所需的调度表，缺表时跳过清理并返回原因，执行完成后会输出实际清理的任务数量。已启用 JDBC 的实例看到未找到表或匹配为 0 条的提示时，应确认所选数据库、调度器名称和表前缀。

脚本清理可从 `sys_quartz_job` 重建的旧记录，保留任务配置、暂停状态和执行日志。新版启动时重建已启用任务，暂停任务在手动恢复时重建。停机期间错过的触发不会补跑，升级后核对关键任务的下一次执行时间。
