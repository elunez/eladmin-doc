---
title: 锁与安全防护
---

# 锁与安全防护

ELADMIN 在 `eladmin-common` 中内置了分布式锁、接口限流、排序白名单和敏感凭据加解密能力，适合高并发与生产安全加固场景直接使用。

## 1. Redisson 分布式锁

系统仅引入纯 `org.redisson:redisson` 客户端，通过 `vip.eladmin.common.config.RedissonConfiguration` 复用 Spring Boot 的 `spring.data.redis.*` 配置装配独立 `RedissonClient` Bean（不接管 Spring Data Redis 的 Lettuce 连接池，原生支持单机、哨兵、集群与 TLS，兼容密码、ACL 用户名与 `Duration` 超时写法），在业务 Service 中直接注入即可使用。若项目不需要分布式锁，可在配置文件中设置 `redisson.enabled: false` 关闭自动装配，也可自定义 `RedissonClient` Bean 覆盖默认配置；`jdk8-vue3` 分支对应复用 `spring.redis.*`。

### 推荐加锁模板

```java
@Service
@RequiredArgsConstructor
public class OrderServiceImpl {

    private final RedissonClient redissonClient;

    public void processOrder(Long orderId) {
        RLock lock = redissonClient.getLock("lock:order:" + orderId);
        boolean locked = false;
        try {
            // 等待最多 3 秒获取锁；不传 leaseTime 时自动启用看门狗（Watchdog）续期，防止业务未完成锁提前过期
            locked = lock.tryLock(3, TimeUnit.SECONDS);
            if (!locked) {
                throw new BadRequestException("系统繁忙，请稍后重试");
            }
            // 执行核心业务逻辑...
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("操作被中断，请重试");
        } finally {
            // 仅释放当前线程持有的锁，避免误删其他线程的锁
            if (locked && lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }
}
```

::: warning 与 `@Transactional` 一起使用的顺序注意
如果方法同时带有事务，**务必让加锁范围包住事务边界**（即先获取锁 → 再开启事务 → 提交事务 → 最后释放锁），避免事务尚未提交就提前释放锁导致其他线程读到旧数据。
:::

## 2. 注解式接口限流（`@Limit`）

源码位于 `vip.eladmin.common.annotation.Limit` 与 `vip.eladmin.common.aspect.LimitAspect`，底层通过 Redis Lua 脚本原子计数实现固定时间窗口限流，超限时自动抛出 `BadRequestException`（返回 HTTP 429）。`LimitType.IP` 模式下无论是否显式配置 `key`，均会绑定 `request.getRemoteAddr()`（默认不信任客户端可伪造的 `X-Forwarded-For` 等转发头；反向代理部署请通过 Spring Boot `server.forward-headers-strategy: native` 配合可信代理配置传递真实来源 IP）。

### 注解属性说明

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `period` | `int` | 必填 | 限流统计时间窗口（单位：秒） |
| `count` | `int` | 必填 | 时间窗口内允许的最大请求次数 |
| `limitType` | `LimitType` | `CUSTOMER` | `CUSTOMER`：按自定义 `key` 全局限流；`IP`：按客户端请求 IP 分别限流 |
| `key` | `String` | `""` | 限流键名（`CUSTOMER` 模式下不填时默认取方法名） |
| `prefix` | `String` | `""` | Redis Key 前缀，建议按业务分类填写（如 `"limit"`） |
| `name` | `String` | `""` | 接口中文描述，用于日志记录 |

### 使用示例

```java
// 同一 IP 60 秒内最多获取 20 次图形验证码
@Limit(key = "captcha", period = 60, count = 20, name = "获取验证码", prefix = "limit", limitType = LimitType.IP)
@AnonymousGetMapping(value = "/code")
public ResponseEntity<Object> getCode() {
    // 略
}

// 全局 10 秒内最多触发 5 次耗时导出
@Limit(key = "export_report", period = 10, count = 5, name = "导出报表", prefix = "limit", limitType = LimitType.CUSTOMER)
@GetMapping("/download")
public void exportReport(HttpServletResponse response) {
    // 略
}
```

## 3. 排序字段白名单（`@AllowedSortFields`）

Spring Data 的 `Pageable` 默认允许客户端通过 `?sort=xxx,desc` 指定任意属性名，若不加限制，恶意请求可能触发未索引列全表扫描、异常报错或实体字段探测。

ELADMIN 通过 `SortParameterInterceptor`（在 `ConfigurerAdapter` 中全局注册）配合 `@AllowedSortFields` 注解进行请求前校验，非法排序字段会直接拒绝并返回 400：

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

::: tip 配合前端 CRUD 注意
如果前端 `CRUD({ sort: ['dictSort,asc', 'id,desc'] })` 配置了自定义排序字段，请确保这些字段都已加入后端接口的 `@AllowedSortFields` 白名单中。
:::

## 4. 密码与敏感凭据安全

系统在不同环节内置了分层加密策略，生产上线前建议逐项核对：

| 场景 | 实现类 / 配置 | 安全要点 |
| --- | --- | --- |
| **登录 / 改密传输加密** | `RsaUtils` + `rsa.private_key` + 前端 `src/utils/rsaEncrypt.js` | 前端用公钥加密明文，后端用私钥解密后再校验；**生产环境请生成全新 RSA 密钥对并同步替换前后端**。 |
| **用户密码入库存储** | `BoundedBCryptPasswordEncoder` | 基于 BCrypt 哈希存储，并限制明文长度上限防止超长密码引发 BCrypt CPU DoS。 |
| **SMTP 邮箱密码存储** | `SmtpCredentialCipher` + `SMTP_CREDENTIAL_KEY` | 使用独立 16 字节 Base64 环境变量密钥加密入库，避免数据库泄漏直接暴露邮箱授权码。 |
| **支付宝应用私钥存储** | `AlipayCredentialCipher` + `ALIPAY_CREDENTIAL_KEY` | 使用 AES-GCM 加密入库（未单独配置时默认复用 `SMTP_CREDENTIAL_KEY`），并通过 `AlipayConfigForm` 防止接口与日志回显私钥。 |

## 5. 登录失败次数锁定

`vip.eladmin.system.auth.service.LoginSecurityService` 基于动态系统参数和 Redis 原子计数提供防暴力破解保护，并在 `AuthController.login` 中自动生效：

- **系统参数驱动**（可在「系统管理 → 参数配置」在线修改并实时生效）：
  - `sys.account.loginMaxFailCount`：同一来源连续登录失败允许的最大次数（默认 `5` 次；设为 `0` 可关闭限制功能）；
  - `sys.account.loginLockMinutes`：达到阈值后的临时限制时长（单位：分钟，默认 `10` 分钟，到期后 Redis 键自动过期解锁）。
- **按「账号 + 来源 IP」隔离与防枚举**：失败计数键 `CacheKey.LOGIN_SOURCE_FAIL_COUNT`（`login::src:fail:<sha256(username)>:<remoteIp>`）与限制键 `CacheKey.LOGIN_SOURCE_LOCK`（`login::src:lock:<sha256(username)>:<remoteIp>`）按直连来源 IP 隔离，防止匿名攻击者跨源锁死合法账号；达到阈值后仅对当前来源返回 HTTP 429。对不存在的用户名同样执行等量计数与 BCrypt 耗时对齐，并对所有凭据错误统一返回 `"用户名或密码错误"`（密码通过后再校验账号启用状态），消除用户名与状态枚举。
- **入口频控与校验顺序**：`GET /auth/code` 与 `POST /auth/login` 通过 `login.rate-limit.*`（`application.yml`）按直连来源 IP 限流（超限返回 HTTP 429，次数设为 `0` 可关闭）：其中取码默认 60 秒 120 次，登录频控**仅统计失败请求**（默认 60 秒 30 次），公司共享公网出口下多员工正常集中登录不受影响。来源频控与账号来源限制均置于验证码、RSA 解密与查库之前；图形验证码错误计入单来源失败频控但不计入账号密码失败次数；登录成功后仅清理当前来源 IP 对该账号的密码失败记录，不解除其他异常来源的限制。
- **管理员人工解锁**：在「系统监控 → 登录日志」中可直接对带有「已锁定」标记的账号一键解锁，也可点击右上角「解锁账号」输入用户名清除该账号下全部来源的限制记录（对应接口 `DELETE /api/login-logs/unlock?username=...`，权限 `loginLog:unlock`）。

### 反向代理与可信来源 IP 配置

`@Limit(limitType = LimitType.IP)` 与 `LoginSecurityService` 默认仅读取 `request.getRemoteAddr()`，不直接信任客户端可随意伪造的 `X-Forwarded-For` 等请求头。如果应用部署在 Nginx 等反向代理之后，请按实际拓扑配置可信转发策略，否则所有访客都会共用代理服务器的 IP 导致误锁或误限流：

1. **Nginx 与后端同机或内网互通**（代理 IP 属于 `127.0.0.1`、`10.x`、`172.16-31.x`、`192.168.x`）：在生产配置或启动参数中开启 Spring Boot 原生转发头支持即可：
   ```yaml
   server:
     forward-headers-strategy: native
   ```
2. **Nginx 与后端跨公网不同机器**：Tomcat 默认只信任标准内网段，需保留 `forward-headers-strategy: native`，并通过环境变量（推荐，避免将服务器 IP 写入仓库）把 Nginx 出口公网 IP 加入可信代理正则，同时在安全组将后端端口仅放行给该 Nginx IP：
   ```bash
   SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES='127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[0-1])\.\d+\.\d+|<Nginx公网IP点号转义>'
   ```
3. **边缘 Nginx 防客户端伪造**：若 Nginx 直接面向公网（前端未套 CDN），建议在反代配置中使用 `proxy_set_header X-Forwarded-For $remote_addr;` 覆写客户端传入的伪造头；若前面套了 CDN，则保持 `$proxy_add_x_forwarded_for` 并先在 Nginx 配置对应 CDN 网段的 `set_real_ip_from`。
