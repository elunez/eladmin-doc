---
title: 系统缓存
---

# 系统缓存

## 缓存架构概览

ELADMIN 使用 **Redis** 作为统一缓存存储，同时支持两种使用方式：

1. **Spring Cache 注解**（`@CacheConfig` / `@Cacheable` / `@CacheEvict`）：适合标准的按主键或固定键缓存查询（JPA 版中广泛使用）；
2. **编程式工具类 `RedisUtils`**（`vip.eladmin.common.utils.RedisUtils`）：适合需要显式控制过期时间、批量按前缀删除或复杂数据结构（Hash / Set / List / 计数器）的场景（MP 版与安全会话中广泛使用）。

系统核心缓存键前缀集中在 `vip.eladmin.common.constant.CacheKey` 接口中统一管理，避免硬编码散落导致漏清缓存：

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

## 序列化与包名白名单（`RedisConfiguration`）

缓存配置位于 `eladmin-common` 模块的 `vip.eladmin.common.config.RedisConfiguration`：

- 序列化器采用 **Jackson 3（`GenericJacksonJsonRedisSerializer`）**，默认全局缓存 TTL 为 2 小时，并通过 `JsonUtils::applyDefaults` 统一序列化行为；
- 为防止反序列化安全风险，`createJsonRedisSerializer()` 通过 `BasicPolymorphicTypeValidator` 开启了多态类型白名单（默认放行 `vip.eladmin.` 及标准集合/时间/安全权限等包前缀）。

::: warning 修改基础包名必看
如果二次开发修改了项目的基础包名（不再以 `vip.eladmin.` 开头），必须同步在 `RedisConfiguration.createJsonRedisSerializer()` 的 `BasicPolymorphicTypeValidator` 中追加新包名前缀，否则读取缓存或登录时会触发反序列化异常。详见 [修改包名后出现登录失败或反序列化异常](/pages/020101/#修改包名后出现登录失败或反序列化异常)。
:::

::: details JDK 8（jdk8-vue3）序列化与白名单说明
`jdk8-vue3` 分支仍采用 **Fastjson2** 序列化并开启 AutoType 白名单 `WHITELIST_STR`；修改基础包名时，将新包名前缀加入 `RedisConfiguration` 的 `WHITELIST_STR` 即可。
:::

## 方式一：Spring Cache 注解用法

| 注解 | 作用 | 常用位置 |
| --- | --- | --- |
| `@CacheConfig(cacheNames = "job")` | 声明当前类共用的缓存命名空间前缀 | Service 实现类上 |
| `@Cacheable(key = "'id:' + #p0")` | 先查缓存，命中直接返回；未命中则执行方法并将结果写入缓存 | `findById` / 字典查询等高频读方法 |
| `@CachePut(key = "'id:' + #p0.id")` | 始终执行方法并用新返回值刷新缓存 | 需要更新即回写的场景 |
| `@CacheEvict(key = "'id:' + #p0.id")` | 方法执行后移除指定缓存键（配合 `allEntries = true` 可清空整个命名空间） | 更新、删除方法 |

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
        ValidationUtil.isNull(job.getId(), "岗位", "id", id);
        return jobMapper.toDto(job);
    }

    @Override
    @CacheEvict(key = "'id:' + #p0.id")
    @Transactional(rollbackFor = Exception.class)
    public void update(Job resources) {
        // 更新数据库后自动清理 job::id:<id>
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void delete(Set<Long> ids) {
        jobRepository.deleteAllByIdIn(ids);
        // 批量删除无法用单个 @CacheEvict 表达，改用 RedisUtils 批量清理
        redisUtils.delByKeys(CacheKey.JOB_ID, ids);
    }
}
```

## 方式二：编程式缓存（`RedisUtils`）

当需要为单条缓存指定 TTL（如 1 天）或按前缀批量失效时，直接注入 `RedisUtils`（典型用法如 MP 版 `JobServiceImpl`）：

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

### `RedisUtils` 高频方法速查

| 方法 | 说明 |
| --- | --- |
| `set(key, value)` / `set(key, value, time, timeUnit)` | 写入缓存（强烈建议指定过期时间） |
| `get(key, Class<T>)` / `getList(key, Class<T>)` / `getStr(key)` | 按指定类型读取单个对象、集合或字符串 |
| `del(String... keys)` | 删除一个或多个精确键 |
| `delByKeys(String prefix, Set<Long> ids)` | 按前缀 + ID 集合批量清理缓存（如删除多条岗位/菜单/角色） |
| `scanDel(String pattern)` | 基于 `SCAN` 游标非阻塞清理匹配前缀的键（避免线上 `KEYS *` 阻塞） |
| `hset` / `hget` / `hmset` / `hdel` | Hash 结构读写 |
| `increment(key)` / `decrement(key)` | 原子自增 / 自减（可用于限流、序号、计数） |
| `expire(key, time, timeUnit)` / `getExpire(key)` | 续期与查询剩余 TTL |

## 缓存使用与一致性建议

1. **适用场景**：优先缓存**读多写少**的数据（如用户信息、角色菜单权限、数据字典、部门/岗位基础信息），不要盲目给高频变更的业务明细表加缓存；
2. **联动清理**：修改角色权限或菜单结构时，除了清自身主键缓存，还需联动清理关联用户的 `MENU_USER`、`ROLE_USER`、`ROLE_AUTH` 缓存（可参考 `UserServiceImpl.delCaches` 与 `RoleServiceImpl.delCaches`）；
3. **避免同类自调用失效**：Spring Cache 基于 AOP 代理实现，同一个 Service 类内部通过 `this.findById(...)` 自调用不会触发 `@Cacheable`，需拆出调用或通过代理调用；
4. **切勿直接缓存 Spring `Page<T>`**：分页结果务必先转成 `PageResult<T>` 再入缓存，避免反序列化失败；
5. **系统参数缓存（`CacheKey.CONFIG_KEY`）**：系统参数配置以 `config::key:<configKey>` 按字符串缓存（缺失键写入 5 分钟空值哨兵防缓存穿透），增删改自动同步对应缓存，也可通过 `DELETE /api/config/refreshCache` 调用 `scanDel("config::key:*")` 并全量预热。
