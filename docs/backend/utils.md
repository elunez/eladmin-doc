---
title: 常用工具类
---

# 常用工具类

`eladmin-common` 封装了一批覆盖鉴权、分页、文件导出、缓存、网络解析与容器访问的公共工具类（包路径：`vip.eladmin.common.utils`，相关模型与常量分别位于 `vip.eladmin.common.model`、`vip.eladmin.common.constant`）。下表按日常使用频率整理了核心类及常用方法，方便开发时直接查阅。

## 工具类总览

| 工具类 | 所在模块 | 核心职责 |
| --- | --- | --- |
| `SecurityUtils` | `eladmin-common` | 获取当前登录用户、用户 ID、用户名与请求 Token |
| `PageUtil` / `PageResult` | `eladmin-common`（`common.utils` / `common.model`） | 统一分页返回结构与内存 List 分页 |
| `FileUtil` | `eladmin-common` | 文件上传、大小校验、MD5 去重、安全下载与单元格公式注入转义 |
| `ExcelUtil` | `eladmin-common` | 基于 Apache Fesod（原 FastExcel）的强类型 Excel 流式导出、动态导出兼容与同步/分批导入 |
| `RedisUtils` | `eladmin-common` | Redis 字符串/对象/集合/Hash 读写与按前缀批量清理 |
| `StringUtils` | `eladmin-common` | 字符串处理、客户端真实 IP、IP 归属地与浏览器/UA 解析 |
| `SpringBeanHolder` | `eladmin-common` | 在非 Spring 托管类中获取 Bean 与配置属性 |
| `RequestHolder` | `eladmin-common` | 获取当前线程绑定的 `HttpServletRequest` |
| `DataScopeContextHolder` | `eladmin-common`（`common.model`） | 线程级临时跳过数据权限过滤（`runIgnore`） |
| `RsaUtils` | `eladmin-common` | RSA 公私钥生成与加解密 |
| `ThrowableUtil` | `eladmin-common` | 提取完整异常堆栈字符串（日志与告警使用） |
| `ValidationUtil` | `eladmin-common`（JPA 版） | 实体查询非空断言（为空抛出 `BadRequestException`） |
| `SmtpCredentialCipher` | `eladmin-modules/eladmin-tools` | 使用独立环境变量密钥加解密 SMTP 邮箱凭据 |
| `CacheKey` / `ElConstant` | `eladmin-common`（`common.constant`） | 系统缓存键前缀与公共常量定义 |

## 高频工具类用法速查

### 1. `SecurityUtils`（获取当前登录人）

```java
// 获取当前登录用户 ID 与用户名（直接从当前请求 JWT 解析，无需查库）
Long userId = SecurityUtils.getCurrentUserId();
String username = SecurityUtils.getCurrentUsername();

// 获取完整 UserDetails（含角色权限集合，会经 UserDetailsService / 缓存加载）
UserDetails currentUser = SecurityUtils.getCurrentUser();

// 获取去掉 Bearer 前缀后的原始 Token
String token = SecurityUtils.getToken();
```

::: warning 注意
在定时任务或 `@Async` 异步线程中没有 HTTP 请求上下文，直接调用无参的 `getCurrentUserId()` / `getCurrentUsername()` 会抛出空指针异常，需在主线程先取出再传参，或做好异常兜底。
:::

### 2. `PageUtil`（分页封装与内存分页）

```java
// JPA 版：将 Spring Data Page<T> 转为 PageResult<T>
PageResult<JobDto> result = PageUtil.toPage(page.map(jobMapper::toDto));

// MyBatis-Plus 版：将 IPage<T> 转为 PageResult<T>
PageResult<Job> result = PageUtil.toPage(jobMapper.findAll(criteria, page));

// 内存集合分页（page 从 0 开始）
List<String> subList = PageUtil.paging(0, 10, fullList);
PageResult<String> customResult = PageUtil.toPage(subList, fullList.size());

// 快速返回空分页
return PageUtil.noData();
```

### 3. `ExcelUtil` & `FileUtil`（Excel 读写与文件上传校验）

```java
// 强类型导出 Excel（基于 Apache Fesod @ExcelProperty，内置防公式注入与自适应列宽）
ExcelUtil.exportExcel(voList, JobExportVo.class, response);
ExcelUtil.exportExcel(voList, JobExportVo.class, "岗位列表", "岗位数据", response);

// 同步导入（中小体量）与流式分批导入（大文件防 OOM）
List<JobImportVo> rows = ExcelUtil.readExcel(multipartFile, JobImportVo.class);
ExcelUtil.readExcel(multipartFile, JobImportVo.class, batch -> jobService.saveBatch(batch), 200);

// 校验上传文件大小上限（单位：MB），超限抛出 BadRequestException
FileUtil.checkSize(properties.getMaxSize(), multipartFile.getSize());

// 上传到本地目录（自动生成唯一文件名并做目录边界校验）
File saved = FileUtil.upload(multipartFile, filePath);

// 获取文件扩展名、人类可读大小与 MD5
String ext = FileUtil.getExtensionName("report.xlsx"); // "xlsx"
String readableSize = FileUtil.getSize(saved.length()); // 例如 "1.25MB"
String md5 = FileUtil.getMd5(saved);
```

### 4. `StringUtils` & `RequestHolder`（IP 与客户端信息）

```java
HttpServletRequest request = RequestHolder.getHttpServletRequest();
String ip = StringUtils.getIp(request);          // 解析代理头获取客户端真实 IP
String city = StringUtils.getCityInfo(ip);       // 基于本地 IP 库/接口解析归属地
String browser = StringUtils.getBrowser(request);// 解析浏览器名称与版本
```

### 5. `SpringBeanHolder`（静态获取 Bean 与配置）

适合在工具类、监听器或未交由 Spring 管理的普通类中获取容器 Bean 或读取 `application.yml` 属性：

```java
// 按类型或名称获取 Bean
RedisUtils redisUtils = SpringBeanHolder.getBean(RedisUtils.class);
Object bean = SpringBeanHolder.getBean("testTask");

// 读取配置项（支持指定默认值与目标类型）
Boolean enabled = SpringBeanHolder.getProperties("swagger.enabled", false, Boolean.class);
```

### 6. `DataScopeContextHolder`（临时跳过数据权限）

当业务内部需要执行一次系统级全局查重或统计、不希望被当前登录用户的数据权限条件拦截时使用（详见 [数据权限](/pages/010207/)）：

```java
User exist = DataScopeContextHolder.runIgnore(() -> userRepository.findByUsername(username));
```

### 7. `RedisUtils`

完整缓存读写与批量失效方法见 [系统缓存 → RedisUtils 高频方法速查](/pages/010204/#redisutils-高频方法速查)。
