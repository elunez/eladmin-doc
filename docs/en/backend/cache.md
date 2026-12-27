---
title: Caching
---

# Caching

## Caching Architecture Overview

ELADMIN uses **Redis** as its unified cache store and supports two usage styles:

1. **Spring Cache annotations** (`@CacheConfig` / `@Cacheable` / `@CacheEvict`): Best suited for standard primary-key or fixed-key lookups (widely used in the JPA edition).
2. **Programmatic helper `RedisUtils`** (`vip.eladmin.common.utils.RedisUtils`): Best suited when you need explicit TTL control, batch deletion by prefix, or complex data structures such as Hash, Set, List, or counters (widely used in the MyBatis-Plus edition and security sessions).

Core cache key prefixes are centralized in `vip.eladmin.common.constant.CacheKey` to prevent scattered hardcoded strings and missed evictions:

```java
public interface CacheKey {
    String USER_ID   = "user::id:";
    String MENU_ID   = "menu::id:";
    String MENU_USER = "menu::user:";
    String ROLE_AUTH = "role::auth:";
    String ROLE_USER = "role::user:";
    String ROLE_ID   = "role::id:";
    String DEPT_ID   = "dept::id:";
    String JOB_ID    = "job::id:";
    String DICT_NAME = "dict::name:";
}
```

## Serialization and Package Whitelist (`RedisConfiguration`)

Cache configuration lives in `eladmin-common` at `vip.eladmin.common.config.RedisConfiguration`:

- Uses **Jackson 3 (`GenericJacksonJsonRedisSerializer`)** for serialization with a default 2-hour cache TTL and unified defaults applied via `JsonUtils::applyDefaults`.
- To mitigate deserialization security risks, `createJsonRedisSerializer()` configures a `BasicPolymorphicTypeValidator` allowlist (permitting `vip.eladmin.` along with standard collection, time, and Spring Security authority packages by default).

::: warning Important When Renaming the Base Package
If you customize the project's base package so it no longer starts with `vip.eladmin.`, add the new package prefix to `BasicPolymorphicTypeValidator` in `RedisConfiguration.createJsonRedisSerializer()`; otherwise, reading cached entries or logging in will trigger deserialization errors. See [Login failure or deserialization error after renaming base package](/en/pages/020101/#login-failure-or-deserialization-error-after-renaming-base-package).
:::

::: details JDK 8 (jdk8-vue3) Serialization & Whitelist
The `jdk8-vue3` branch still uses **Fastjson2** with the AutoType whitelist `WHITELIST_STR`; when renaming the base package, add the new package prefix to `WHITELIST_STR` in `RedisConfiguration`.
:::

## Option 1: Spring Cache Annotations

| Annotation | Purpose | Typical Placement |
| --- | --- | --- |
| `@CacheConfig(cacheNames = "job")` | Declares the shared cache namespace prefix for the class | Service implementation class |
| `@Cacheable(key = "'id:' + #p0")` | Checks the cache first and returns on hit; otherwise executes the method and caches the result | Frequent read methods such as `findById` or dictionary lookups |
| `@CachePut(key = "'id:' + #p0.id")` | Always executes the method and updates the cache with the new return value | Write-through update scenarios |
| `@CacheEvict(key = "'id:' + #p0.id")` | Removes the specified key after execution (use `allEntries = true` to clear the entire namespace) | Update and delete methods |

```java
@Service
@RequiredArgsConstructor
@CacheConfig(cacheNames = "job")
public class JobServiceImpl implements JobService {

    private final JobRepository jobRepository;
    private final RedisUtils redisUtils;

    @Override
    @Cacheable(key = "'id:' + #p0")
    public JobDto findById(Long id) {
        Job job = jobRepository.findById(id).orElseGet(Job::new);
        ValidationUtil.isNull(job.getId(), "Job", "id", id);
        return jobMapper.toDto(job);
    }

    @Override
    @CacheEvict(key = "'id:' + #p0.id")
    @Transactional(rollbackFor = Exception.class)
    public void update(Job resources) {
        // Automatically evicts job::id:<id> after updating the database
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void delete(Set<Long> ids) {
        jobRepository.deleteAllByIdIn(ids);
        // Batch deletes cannot be expressed with a single @CacheEvict; use RedisUtils instead
        redisUtils.delByKeys(CacheKey.JOB_ID, ids);
    }
}
```

## Option 2: Programmatic Caching (`RedisUtils`)

When you need a per-entry TTL (such as 1 day) or prefix-based batch invalidation, inject `RedisUtils` directly (for example, in the MyBatis-Plus `JobServiceImpl`):

```java
@Override
public Job findById(Long id) {
    String key = CacheKey.JOB_ID + id;
    Job job = redisUtils.get(key, Job.class);
    if (job == null) {
        job = getById(id);
        redisUtils.set(key, job, 1, TimeUnit.DAYS);
    }
    return job;
}
```

### `RedisUtils` Quick Reference {#redisutils-quick-reference}

| Method | Description |
| --- | --- |
| `set(key, value)` / `set(key, value, time, timeUnit)` | Writes a cache entry (strongly recommended to set an expiration time) |
| `get(key, Class<T>)` / `getList(key, Class<T>)` / `getStr(key)` | Reads a typed object, list, or string |
| `del(String... keys)` | Deletes one or more exact keys |
| `delByKeys(String prefix, Set<Long> ids)` | Batch-deletes keys matching a prefix and set of IDs (e.g. deleting multiple jobs/menus/roles) |
| `scanDel(String pattern)` | Non-blocking deletion of keys matching a pattern via `SCAN` cursor (avoids blocking production Redis with `KEYS *`) |
| `hset` / `hget` / `hmset` / `hdel` | Hash read/write operations |
| `increment(key)` / `decrement(key)` | Atomic increment/decrement (useful for rate limiting, sequences, and counters) |
| `expire(key, time, timeUnit)` / `getExpire(key)` | Extends or inspects the remaining TTL |

## Usage and Consistency Best Practices

1. **Choose the right data**: Cache **read-heavy, write-light** data (such as user profiles, role/menu permissions, data dictionaries, and department/job master data). Avoid blindly caching high-churn transactional detail tables.
2. **Cascade evictions**: When modifying role permissions or menu trees, evict not only the entity's own primary-key cache, but also related `MENU_USER`, `ROLE_USER`, and `ROLE_AUTH` entries (see `UserServiceImpl.delCaches` and `RoleServiceImpl.delCaches`).
3. **Avoid same-class self-invocation**: Spring Cache relies on AOP proxies. Calling `this.findById(...)` inside the same service class bypasses `@Cacheable`; extract the call to another bean or invoke it through the proxy.
4. **Never cache Spring `Page<T>` directly**: Always convert paginated results to `PageResult<T>` before caching to avoid deserialization failures.
5. **System parameter cache (`CacheKey.CONFIG_KEY`)**: Dynamic system parameters are stored as strings under `config::key:<configKey>` (missing keys store a 5-minute null sentinel to prevent cache penetration). Create/update/delete operations sync the cache automatically, and `DELETE /api/config/refreshCache` runs `scanDel("config::key:*")` followed by a full warm-up.
