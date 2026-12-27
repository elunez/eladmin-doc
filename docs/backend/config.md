---
title: 配置与环境
---

# 配置与环境

## 配置文件结构

后端配置文件集中在启动模块 `eladmin-server/src/main/resources/config/` 目录下（JPA v2.9 / MP v1.3 及之前版本位于 `eladmin-system/src/main/resources/config/`，打包产物为 `eladmin-system.jar`），通过 Spring Boot 多环境 Profile 组织：

```text
eladmin-server/src/main/resources/config/
├── application.yml          # 公共配置（端口、HTTP/2、GZIP、Redis、线程池、RSA、SMTP 密钥）
├── application-dev.yml      # 开发环境配置（数据源、P6Spy、JWT、登录验证码、文件存储、S3）
├── application-prod.yml     # 生产环境配置（关闭代码生成与 Swagger、环境变量注入敏感项）
└── application-quartz.yml   # Quartz 分布式集群配置（按需追加 quartz profile 启用）
```

### 多环境切换方式

在 `application.yml` 中默认激活 `dev`：

```yaml
spring:
  profiles:
    # 单机开发使用 dev；生产单机使用 prod；启用 Quartz 集群时追加 quartz，例如 prod,quartz
    active: dev
```

生产启动时推荐通过命令行参数或环境变量覆盖，无需重新打包：

```bash
java -jar eladmin-server.jar --spring.profiles.active=prod
# 启用 Quartz 集群调度
java -jar eladmin-server.jar --spring.profiles.active=prod,quartz
```

## 核心配置分组详解

### 1. 服务、Redis 与线程池（`application.yml`）

| 配置前缀 / 键 | 默认值 | 说明 |
| --- | --- | --- |
| `server.port` | `8000` | 后端监听端口 |
| `server.http2.enabled` | `true` | 开启 HTTP/2 |
| `server.compression.enabled` | `true` | 开启文本/JSON 响应 GZIP 压缩 |
| `spring.data.redis.*` | `127.0.0.1:6379 / JPA DB 0 / MP DB 1` | 支持通过环境变量 `REDIS_HOST`、`REDIS_PORT`、`REDIS_PWD`、`REDIS_DB` 注入，同时复用于 `RedisTemplate` 与 `RedissonClient`（`jdk8-vue3` 分支为 `spring.redis.*`） |
| `spring.jpa.database-platform` | `org.hibernate.dialect.MySQLDialect` | 仅 JPA `master` 版（`jdk8-vue3` 无需设置）。使用 MariaDB 10.6+ 时设置 `SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect` |
| `redisson.enabled` | `true` | Redisson 分布式锁独立客户端开关（默认开启，设为 `false` 可关闭装配以节省连接池资源） |
| `task.pool.*` | `core=10, max=30, queue=50` | 自定义默认异步线程池（`AsyncExecutor`）参数 |
| `code.expiration` | `300` | 邮箱验证码有效期（秒） |
| `smtp.credential-key` | `${SMTP_CREDENTIAL_KEY:}` | SMTP 密码加密密钥（16 字节 Base64，使用邮箱功能前须注入） |
| `alipay.credential-key` | `${ALIPAY_CREDENTIAL_KEY:${SMTP_CREDENTIAL_KEY:}}` | 支付宝应用私钥加密密钥（16 字节 Base64，未单独配置时默认复用 `SMTP_CREDENTIAL_KEY`） |
| `monitor.mask-sensitive` | `${MONITOR_MASK_SENSITIVE:true}` | 服务与缓存监控脱敏开关（默认开启），自动对 IP 打码并隐藏 Redis 端口与非根挂载路径，内网自用可设为 `false` |
| `rsa.private_key` | 内置开发私钥 | 解密前端 RSA 加密密码，生产部署务必替换公私钥对 |

### 2. 数据源、Druid 与 P6Spy（`application-dev.yml`）

开发环境默认通过 `com.p6spy.engine.spy.P6SpyDriver` 代理 Druid 数据源，在控制台打印拼接完整参数的 SQL 及其耗时（格式化器位于 `CustomP6SpyLogger`）；同时内置 Druid 监控面板 `/druid/*` 与慢 SQL 统计（默认超过 `2000ms` 记录慢 SQL）。

::: warning 生产环境建议
生产环境建议关闭 P6Spy（改回直连 `com.mysql.cj.jdbc.Driver` 与标准 `jdbc:mysql://...`）以减少 SQL 日志开销，并按需限制 `/druid/*` 访问或配置防火墙隔离。
:::

### 3. JWT 认证与自动续期（`jwt.*`）

ELADMIN 采用 **JWT + Redis 在线会话** 双重机制：签发 JWT 时本身不设置固定过期时间戳，实际有效期完全由 Redis 中的在线会话 TTL 托管，从而支持即时踢人下线与活跃自动续期。

```yaml
jwt:
  header: Authorization
  token-start-with: Bearer
  # 生产务必通过环境变量注入；HS512 要求 Base64 解码后至少 64 字节，否则启动直接报错
  base64-secret: ${JWT_BASE64_SECRET:...}
  # 在线会话有效期（毫秒），默认 4 小时
  token-validity-in-seconds: 14400000
  online-key: "online_token:"
  code-key: "captcha_code:"
  # 续期检查窗口（毫秒，默认 30 分钟）：剩余有效期低于该值且用户继续操作时自动续期
  detect: 1800000
  # 每次续期延长的时长（毫秒，默认 1 小时）
  renew: 3600000
```

### 4. 登录与图形验证码（`login.*`）

| 配置键 | 默认值 | 说明 |
| --- | --- | --- |
| `login.single-login` | `false` | 设为 `true` 时同一账号仅允许一处在线，新登录会自动踢掉旧会话 |
| `login.rate-limit.code-period` / `code-count` | `60` / `120` | 单个直连来源 IP 获取图形验证码的时间窗口（秒）与次数上限；次数设为 `0` 关闭 |
| `login.rate-limit.login-fail-period` / `login-fail-count` | `60` / `30` | 单个直连来源 IP 允许登录失败的时间窗口（秒）与次数上限（仅统计失败请求，正常登录成功不计数）；次数设为 `0` 关闭 |
| `login.user-cache.idle-time` | `21600` | 登录用户信息缓存有效期（秒，默认 6 小时） |
| `login.code.code-type` | `spec` | 验证码类型，对应 `LoginCodeEnum`：`spec`（静态纯字母，推荐）、`gif`（字母动图）、`arithmetic`（算术）、`chinese`（中文）、`chinese_gif`（中文动图） |
| `login.code.expiration` | `2` | 图形验证码过期时间（分钟） |
| `login.code.width` / `height` / `length` | `111` / `36` / `4` | 验证码图片宽高与字符长度 |

### 5. 安全开关与存储路径

```yaml
# 代码生成总开关：生产环境务必保持 false
generator:
  enabled: false

# OpenAPI 3 / Knife4j 文档开关（统一联动 springdoc 与 knife4j）：生产环境建议保持 false
swagger:
  enabled: false

# 本地存储目录与上传大小上限（MB）
file:
  linux:
    path: /home/eladmin/file/
    avatar: /home/eladmin/avatar/
  maxSize: 100
  avatarMaxSize: 5
```

更多 S3 兼容对象存储（`amz.s3.*`）与邮箱配置详见 [存储与邮件](/pages/010213/)，生产环境变量清单详见 [常规部署](/pages/010401/)。

## Web MVC 与 JSON 序列化

`vip.eladmin.common.config.web.ConfigurerAdapter`（JPA v2.9 / MP v1.3 及之前版本位于 `vip.eladmin.config.webConfig.ConfigurerAdapter`）统一管理以下 Web 基础配置：

- **跨域过滤（`CorsFilter`）**：默认放行跨域预检与携带凭据，生产可按需收紧 `addAllowedOriginPattern` 为固定前端域名；
- **静态资源映射**：将 `/avatar/**` 与 `/file/**` 映射到本地 `file.*.avatar` / `file.*.path` 目录；
- **排序参数拦截器**：全局注册 `SortParameterInterceptor`，配合 `@AllowedSortFields` 校验分页排序字段；
- **Jackson 3 序列化定制（`JsonMapperBuilderCustomizer`）**：委托 `JsonUtils::applyDefaults` 统一配置日期时间格式（`yyyy-MM-dd HH:mm:ss`）与默认序列化规则（JDK 8 维护分支 `jdk8-vue3` 使用 Fastjson2 消息转换器）。

## 动态系统参数配置（`sys_config` / `ConfigApi`）

从 JPA `v3.1` / MP `v2.1` 起，系统内置了「参数配置」模块（`系统管理 -> 参数配置`，数据表 `sys_config`），用于在后台在线维护无需重启即可生效的动态参数。

### 预置内置参数

| 参数键名（`SysConfigKeys`） | 默认值 | 说明 |
| --- | --- | --- |
| `sys.site.title` | `ELADMIN 管理系统` | 系统名称（展示在浏览器标题、侧边栏 Logo 旁与登录页） |
| `sys.user.initPassword` | `123456` | 新增用户及批量导入用户时使用的默认初始密码 |
| `sys.account.captchaEnabled` | `true` | 登录图形验证码开关（`true` 开启，`false` 关闭；登录页同步隐藏验证码） |
| `sys.account.captchaType` | `spec` | 图形验证码样式（`spec` / `gif` / `arithmetic` / `chinese` / `chinese_gif`），配置无效或留空默认回退 `spec` |
| `sys.account.captchaExpiration` | `2` | 图形验证码有效期（单位：分钟，须为正整数） |
| `sys.account.singleLogin` | `false` | 账号单点登录开关（优先级高于静态 `login.single-login`，缺省时回退到静态配置） |
| `sys.account.loginMaxFailCount` | `5` | 同一来源连续登录失败触发临时限制的次数阈值（填 `0` 表示关闭限制） |
| `sys.account.loginLockMinutes` | `10` | 同一来源触发登录失败限制后的自动解锁时长（单位：分钟，须为正整数） |
| `sys.file.maxSize` | `100` | 本地文件上传大小上限（单位：MB，优先于静态 `file.maxSize`） |
| `sys.file.avatarMaxSize` | `5` | 用户头像上传大小上限（单位：MB，优先于静态 `file.avatarMaxSize`） |
| `sys.site.footerTxt` | Apache 2.0 版权文案 | 页面底部版权文案（支持 HTML 链接，留空可隐藏；默认排序置于内置参数末尾） |
| `sys.site.caseNumber` | `""`（空） | 站点底部展示的 ICP 备案号（留空则不显示；默认排序置于内置参数末尾） |

- 系统内置参数（`built_in = 1`）默认受保护：不允许修改 `configKey`、不允许取消内置标记，也不允许删除。
- 参数配置表支持 `configSort` 排序字段（默认 `99`，数值越小越靠前），列表默认按 `内置标记降序 → 排序升序 → ID 升序` 展示。
- `configValue` 允许空字符串（如 `sys.site.caseNumber` 留空场景），后台维护及导出均正常兼容。
- `GET /api/config/site` 为匿名白名单公开接口，**仅返回 `title`、`footerTxt`、`caseNumber` 三个公开字段**，其余系统参数仍受 `config:list` 权限保护。
- 参数读写通过 `CacheKey.CONFIG_KEY`（`config::key:`）缓存到 Redis（未命中空值使用短期哨兵防止缓存穿透），可在前端工具栏点击「刷新缓存」重建全部参数缓存并实时刷新前端站点信息。

### 业务模块读取示例

跨模块或同模块业务服务可直接注入公共 SPI 接口 `vip.eladmin.common.api.ConfigApi`：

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
