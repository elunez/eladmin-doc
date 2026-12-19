---
title: Common Utilities
---

# Common Utilities

`eladmin-common` provides utility classes covering authentication, pagination, file export, caching, network parsing, and Spring container lookup (package `vip.eladmin.common.utils`, with related models and constants in `vip.eladmin.common.model` and `vip.eladmin.common.constant`). The table below summarizes the core classes by everyday usage.

## Overview

| Utility | Module | Responsibility |
| --- | --- | --- |
| `SecurityUtils` | `eladmin-common` | Get the current user, user ID, username, and request token |
| `PageUtil` / `PageResult` | `eladmin-common` (`common.utils` / `common.model`) | Unified pagination response wrapper and in-memory list pagination |
| `FileUtil` | `eladmin-common` | File upload, size checks, MD5 deduplication, safe downloads, and spreadsheet formula-injection escaping |
| `ExcelUtil` | `eladmin-common` | Strongly typed Excel streaming export, dynamic export compatibility, and sync/batched import via Apache Fesod (formerly FastExcel) |
| `RedisUtils` | `eladmin-common` | Redis string/object/set/hash read-write helpers and prefix-based bulk eviction |
| `StringUtils` | `eladmin-common` | String helpers, client real IP extraction, IP geolocation, and browser/UA parsing |
| `SpringBeanHolder` | `eladmin-common` | Look up Spring beans and configuration properties from non-managed classes |
| `RequestHolder` | `eladmin-common` | Retrieve the `HttpServletRequest` bound to the current thread |
| `DataScopeContextHolder` | `eladmin-common` (`common.model`) | Temporarily bypass data-permission filtering on the current thread (`runIgnore`) |
| `RsaUtils` | `eladmin-common` | RSA key-pair generation, encryption, and decryption |
| `ThrowableUtil` | `eladmin-common` | Format full exception stack traces as strings (for logs and alerts) |
| `ValidationUtil` | `eladmin-common` (JPA edition) | Non-null entity lookup assertions (throws `BadRequestException` when empty) |
| `SmtpCredentialCipher` | `eladmin-modules/eladmin-tools` | Encrypt/decrypt SMTP credentials using a dedicated environment-variable key |
| `CacheKey` / `ElConstant` | `eladmin-common` (`common.constant`) | System cache key prefixes and shared constants |

## Quick Reference

### 1. `SecurityUtils` (Current User)

```java
// Get current user ID and username (parsed directly from the request JWT, no DB query)
Long userId = SecurityUtils.getCurrentUserId();
String username = SecurityUtils.getCurrentUsername();

// Get full UserDetails (including roles/authorities, loaded via UserDetailsService / cache)
UserDetails currentUser = SecurityUtils.getCurrentUser();

// Get raw token with the Bearer prefix stripped
String token = SecurityUtils.getToken();
```

::: warning Note
Scheduled jobs and `@Async` threads have no HTTP request context. Calling the no-arg `getCurrentUserId()` / `getCurrentUsername()` there throws a `NullPointerException`—extract them on the calling thread beforehand or handle the absence explicitly.
:::

### 2. `PageUtil` (Pagination)

```java
// JPA edition: convert Spring Data Page<T> to PageResult<T>
PageResult<JobDto> result = PageUtil.toPage(page.map(jobMapper::toDto));

// MyBatis-Plus edition: convert IPage<T> to PageResult<T>
PageResult<Job> result = PageUtil.toPage(jobMapper.findAll(criteria, page));

// In-memory list pagination (0-based page index)
List<String> subList = PageUtil.paging(0, 10, fullList);
PageResult<String> customResult = PageUtil.toPage(subList, fullList.size());

// Return an empty page quickly
return PageUtil.noData();
```

### 3. `ExcelUtil` & `FileUtil` (Excel & File Uploads)

```java
// Strongly typed Excel export (Apache Fesod @ExcelProperty, with formula-injection protection & auto column width)
ExcelUtil.exportExcel(voList, JobExportVo.class, response);
ExcelUtil.exportExcel(voList, JobExportVo.class, "Jobs", "Job Data", response);

// Synchronous import (small/medium files) and streaming batched import (large files, avoids OOM)
List<JobImportVo> rows = ExcelUtil.readExcel(multipartFile, JobImportVo.class);
ExcelUtil.readExcel(multipartFile, JobImportVo.class, batch -> jobService.saveBatch(batch), 200);

// Validate upload size limit (in MB); throws BadRequestException if exceeded
FileUtil.checkSize(properties.getMaxSize(), multipartFile.getSize());

// Upload to local directory (generates unique filename and enforces directory boundary checks)
File saved = FileUtil.upload(multipartFile, filePath);

// Get extension, human-readable size, and MD5
String ext = FileUtil.getExtensionName("report.xlsx"); // "xlsx"
String readableSize = FileUtil.getSize(saved.length()); // e.g., "1.25MB"
String md5 = FileUtil.getMd5(saved);
```

### 4. `StringUtils` & `RequestHolder` (IP & Client Info)

```java
HttpServletRequest request = RequestHolder.getHttpServletRequest();
String ip = StringUtils.getIp(request);          // Resolve real client IP from proxy headers
String city = StringUtils.getCityInfo(ip);       // Resolve geolocation via local IP DB / API
String browser = StringUtils.getBrowser(request);// Parse browser name and version
```

### 5. `SpringBeanHolder` (Static Bean & Property Lookup)

Useful in utility classes, listeners, or plain classes not managed by Spring to fetch beans or read `application.yml` properties:

```java
// Look up a bean by type or name
RedisUtils redisUtils = SpringBeanHolder.getBean(RedisUtils.class);
Object bean = SpringBeanHolder.getBean("testTask");

// Read a property (with default value and target type)
Boolean enabled = SpringBeanHolder.getProperties("swagger.enabled", false, Boolean.class);
```

### 6. `DataScopeContextHolder` (Bypass Data Permissions)

Use when internal logic needs a global uniqueness check or aggregation without being filtered by the current user's data scope (see [Data Permissions](/en/pages/010207/)):

```java
User exist = DataScopeContextHolder.runIgnore(() -> userRepository.findByUsername(username));
```

### 7. `RedisUtils`

For full cache read/write and bulk-invalidation helpers, see [Caching → RedisUtils Quick Reference](/en/pages/010204/#redisutils-quick-reference).
