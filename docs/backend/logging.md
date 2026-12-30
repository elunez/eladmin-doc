---
title: 系统日志
---

# 系统日志

## 实现原理（`@Log` + AOP 切面 + 事件驱动）

ELADMIN 通过 **Spring AOP + 事件驱动** 实现了跨模块无侵入的用户操作与异常日志审计：

- `@Log` 注解与日志切面 `vip.eladmin.common.aspect.LogAspect` 位于 `eladmin-common`（任意业务模块仅依赖 `eladmin-common` 即可使用），切面执行后通过 Spring 事件发布 `vip.eladmin.common.model.LogRecordEvent`；
- `eladmin-system` 模块的 `vip.eladmin.system.listener.LogRecordListener` 监听事件并委托 `vip.eladmin.system.service.impl.SysLogServiceImpl` 异步写入 `sys_log` 表（JPA v2.9 / MP v1.3 及之前版本位于独立模块 `eladmin-logging` 的 `vip.eladmin.aspect.LogAspect` 与 `vip.eladmin.service.impl.SysLogServiceImpl`）。

只要在 Controller 方法上标注 `@Log("业务操作描述")`，切面就会自动完成以下采集：

1. **正常操作日志（`INFO`）**：通过 `@Around` 环绕通知记录方法执行耗时、请求者用户名、客户端 IP、IP 归属地（`StringUtils.getCityInfo`）、浏览器类型（`StringUtils.getBrowser`）、类与方法全路径以及序列化后的请求参数，正常执行后写入 `sys_log` 表；
2. **异常日志（`ERROR`）**：切面捕获接口抛出的未处理异常并发布 `ERROR` 级别日志事件，除基础信息外额外保存完整堆栈（`ThrowableUtil.getStackTrace(e)`），方便线上直接定位报错原因。

## 使用示例

```java
@Log("新增用户")
@Operation(summary = "新增用户")
@PostMapping
@PreAuthorize("@el.check('user:add')")
public ResponseEntity<Object> createUser(@Validated @RequestBody User resources) {
    resources.setPassword(passwordEncoder.encode("123456"));
    userService.create(resources);
    return new ResponseEntity<>(HttpStatus.CREATED);
}
```

## 最佳实践与注意事项

::: warning 避免记录敏感信息
`LogAspect` 会将 Controller 方法入参以 JSON 形式落库（`sys_log.params`），并内置常见凭据字段递归脱敏（包括 `password`、`pwd`、`pass`、`privateKey`、`secretKey`、`accessKey`、`token`、`jdbcUrl`、`configValue` 及 `secret`/`credential` 等常见凭据词根）。对于**登录、修改密码、重置密钥、大文本正文或包含业务敏感字段的接口**：
- 若只需屏蔽个别字段（如公告正文、邮件正文、验证码），可使用 `@Log(value = "...", excludeParams = {"content"})` 声明接口级脱敏字段；
- 若整个接口都不宜落库入参，可使用 `@Log(value = "...", saveParams = false)` 或评估不添加 `@Log`；
- 查询类高频接口（`GET` 列表查询）一般**不需要**加 `@Log`，以免日志表膨胀过快。
:::

- **未登录接口的用户名兜底**：如登录接口执行时 `SecurityUtils.getCurrentUsername()` 尚为空，切面会尝试从请求参数的 `username` 字段自动补填操作人；
- **定期归档或清理**：系统日志页面右上角支持按「操作日志 / 异常日志」一键清空，生产环境建议结合定时任务定期归档或清理超过保留周期（如 90 天）的 `sys_log` 记录，控制单表体量。

## 后台日志查看

在「系统监控 → 操作日志 / 异常日志」中可按关键字、时间范围检索并导出日志，异常日志支持直接展开查看完整 Java 异常堆栈：

### 操作日志

![操作日志](/images/2026/log-info.png)

### 异常日志

![异常日志](/images/2026/log-error.png)

## 独立登录日志（`sys_login_log`）

从 JPA `v3.1` / MP `v2.1` 起，登录审计不再使用 `AuthController.login` 上的 `@Log` 切面（避免登录密码错误、账号锁定等预期内失败写入 `sys_log` 异常日志），而是改由独立事件机制与数据表 `sys_login_log` 承载：

- **异步事件写入**：`AuthController.login` 在登录成功或任一失败分支都会发布 `vip.eladmin.common.model.LoginLogEvent`，由 `vip.eladmin.system.listener.LoginLogListener` 异步调用 `SysLoginLogService.saveRecord` 落库，自动填充 IP 归属地、浏览器与操作系统（`StringUtils.getOs`），并在入库前做字段长度安全截断。
- **后台管理能力**：「系统监控 → 登录日志」（`GET /api/login-logs`，权限 `loginLog:list` / `loginLog:del` / `loginLog:unlock`）支持按用户名/IP/地点/消息与成功失败状态检索、Excel 导出与一键清空，并对当前仍处于登录锁定状态的账号自动标注「已锁定」标签与快捷「解锁」按钮。
- **个人中心自查**：普通用户可在「个人中心 → 登录日志」（`GET /api/login-logs/user`）按分页查看本人近期的登录时间、登录地点、IP、终端与登录结果，排查异地登录或异常试错。
