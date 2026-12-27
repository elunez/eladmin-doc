---
title: 架构与开发
---

# 架构与开发

`eladmin-cloud` 在保留与单体版一致的权限模型、代码风格和前端 CRUD 体验的基础上，将后端拆分为公共基础层、内部契约层、统一网关、认证中心与业务微服务五层结构。

## 目录与模块结构

```text
eladmin-cloud/
├── eladmin-cloud/                         # Maven 根工程（统一 BOM 与版本管理）
│   ├── eladmin-common/                    # 公共自动装配层（Spring Boot 4 AutoConfiguration）
│   │   ├── eladmin-common-core/           # 零 Servlet/DB 依赖（JWT、JSON、模型、监控采集器、内部 RestClient 工厂）
│   │   ├── eladmin-common-redis/          # RedisTemplate、Jackson 3 多态白名单序列化、限流切面、按需 Redisson
│   │   ├── eladmin-common-web/            # 全局异常、Jackson 3 Web 配置、上传配置、线程池、ip2region
│   │   ├── eladmin-common-security/       # 网关头鉴权过滤器、@InnerAuth 切面、@el 权限校验、节点监控端点
│   │   ├── eladmin-common-mybatis/        # MyBatis-Plus 分页、数据权限拦截器与审计字段自动填充
│   │   ├── eladmin-common-log/            # @Log 操作日志切面与跨服务异步上报
│   │   └── eladmin-common-doc/            # 下游 OpenAPI 3 自动装配（自动剔除 /internal/** 文档暴露）
│   ├── eladmin-api/                       # 服务间内部 RPC 契约与 SPI 适配器
│   │   ├── eladmin-api-system/            # 调用 eladmin-system 的 @HttpExchange 客户端与远程 SPI 实现
│   │   └── eladmin-api-storage/           # 调用 eladmin-storage 的公开上传与对象删除客户端
│   ├── eladmin-gateway/                   # Spring Cloud Gateway（WebFlux），统一入口、鉴权与文档聚合
│   ├── eladmin-auth/                      # 无数据库认证授权中心
│   └── eladmin-modules/                   # 业务微服务集合
│       ├── eladmin-system/                # 系统核心服务与集群/缓存监控聚合
│       ├── eladmin-storage/               # 纯 S3 / MinIO 对象存储服务
│       ├── eladmin-quartz/                # 分布式定时任务服务
│       └── eladmin-gen/                   # 代码生成服务
├── eladmin-web/                           # Vue 3 + Vite + Element Plus 管理端
├── docker/                                # docker-compose.yml 与生产 Nginx 示例
└── sql/                                   # 初始化脚本、增量脚本（upgrade/）与 Nacos 模板（nacos/）
```

> **设计边界**：`eladmin-common-core` 刻意保持零 Servlet 与零数据库依赖，确保 WebFlux 网关 `eladmin-gateway` 与无数据库的 `eladmin-auth` 均可直接复用 `JwtTokenHelper`、`JsonUtils` 与 `NodeMonitorCollector`。

## 网关路由与安全透传链路

1. **统一入口与内部屏蔽**：外部请求全部经网关 `/api/{service}/**` 进入，网关剥离 `/api` 前缀后转发至下游 `/{service}/**`；任何包含 `/internal/` 的路径在网关层直接拦截并返回 `403`。
2. **伪造头清洗与可信透传**：`GatewaySecurityGlobalFilter` 先清除外部请求自带的 `X-User-Id`、`X-Username`、`X-Username-Encoded`、`X-Session-Id`、`X-Client-Ip`、`X-Internal-Token`，再注入服务端共享密钥与真实来源 IP。
3. **无状态验签 + Redis 在线态核验**：非白名单请求在网关校验 JWT 签名并核对 Redis 在线会话摘要（支持近过期自动续期），随后透传用户 ID 与用户名（纯 ASCII 走 `X-Username`，中文等非 ASCII 走 Base64URL 编码的 `X-Username-Encoded`）。
4. **下游零 DB 鉴权**：业务微服务由 `GatewayHeaderAuthenticationFilter` 校验 `X-Internal-Token` 后，从共享 Redis 缓存加载 `LoginUser` 权限上下文，继续复用熟悉的 `@PreAuthorize("@el.check('xxx:xxx')")`。
5. **内部服务鉴权**：微服务间 RPC 与节点监控采集统一携带 `X-Internal-Token`，服务端通过 `@InnerAuth` 切面（网关侧由 `GatewayInternalMonitorController` 独立校验）常量时间比对密钥，防止内网越权。

## 服务间调用（`eladmin-api-*`）与新增内部接口

服务间调用不引入 OpenFeign，而是基于 Spring 7 原生 **`@HttpExchange` + `RestClient` + Spring Cloud LoadBalancer**，由 `InternalRestClientFactory` 统一注入 `JsonUtils.mapper()`、超时与 `X-Internal-Token`。

以 `eladmin-api-system` 为例，其四个子包职责明确：

| 包路径 | 职责 |
| --- | --- |
| `dto` | 跨服务传输对象（只放必要字段，不暴露内部实体或密码外无关字段） |
| `client` | 声明式 `@HttpExchange` 接口（如 `SystemInternalClient`），映射提供方 `/{service}/internal/**` |
| `adapter` | 将远端 HTTP 客户端适配为 `eladmin-common-core` 中的通用 SPI（如 `UserApi`、`ConfigApi`、`DataScopeProvider`） |
| `config` | `AutoConfiguration` 自动装配类，通过 `@ConditionalOnMissingBean` 注册远端代理（提供方本地实现优先于远端代理） |

### 新增内部接口步骤

1. **在契约模块定义 DTO 与客户端方法**：在 `eladmin-api-{service}` 的 `dto` 下新建 DTO（须保留无参构造函数以兼容 Jackson 3），在 `client` 的 `@HttpExchange` 接口中声明路径与方法：
   ```java
   @GetExchange("/depts/{id}")
   DeptBriefDto getDeptBrief(@PathVariable("id") Long id);
   ```
2. **在提供方实现内部端点**：在对应服务的 `InternalXxxController`（类上标注 `@Hidden` 与 `@InnerAuth`，路径规范 `/{service}/internal/**`）中实现同名路径与方法。
3. **在消费方直接注入调用**：在消费服务的 `pom.xml` 引入 `eladmin-api-{service}`，直接构造注入 `XxxInternalClient` 调用即可（自动走 Nacos 负载均衡并携带 `X-Internal-Token`）。
4. **仅公共模块需要回调时才写 `adapter`**：如果只是业务服务之间互相调，不需要写 `adapter`；只有像 `eladmin-common-security` / `eladmin-common-log` 这类公共模块依赖 `eladmin-common-core` 中的 SPI 接口时，才在 `adapter` 补适配器并在 `config` 注册 `@ConditionalOnMissingBean`。

## 新增自定义业务微服务

当业务规模扩大，需要拆出一个独立服务（例如 `eladmin-order`，端口 `8060`，路由 `/api/order/**`）时，按以下清单接入：

1. **创建子模块**：在 `eladmin-cloud/eladmin-modules/` 下新建 `eladmin-order`，并在 `eladmin-modules/pom.xml` 的 `<modules>` 注册。按需引入 `eladmin-common-web`、`eladmin-common-security`、`eladmin-common-mybatis`、`eladmin-common-log`、`eladmin-common-doc`、`eladmin-api-system` 与 Nacos 依赖。
2. **配置 `application.yml`**：设置 `server.port: ${SERVER_PORT:8060}`、`spring.application.name: eladmin-order`，通过 `spring.config.import` 导入 `nacos:eladmin-common.yml`、`nacos:eladmin-datasource.yml`（或独立库配置）和 `optional:nacos:eladmin-order.yml`，并设置 `springdoc.api-docs.path: /order/v3/api-docs`。
3. **注册网关路由与聚合文档**：在 `eladmin-gateway/src/main/resources/application.yml` 中新增：
   - `routes`：`- id: eladmin-order`，`uri: lb://eladmin-order`，`predicates: [Path=/api/order/**]`；
   - `knife4j.gateway.routes`：指向 `url: /api/order/v3/api-docs`、`context-path: /api`。
4. **Controller 路由约定**：下游 Controller 统一以 `@RequestMapping("/order/...")` 开头（对应网关对外 `/api/order/...`），按钮与接口权限继续使用 `@PreAuthorize("@el.check('order:list')")`。

## 服务监控与缓存监控

- **全集群服务监控（Nacos 多服务多实例）**：
  - 全部 6 个服务（含 WebFlux 网关）自动暴露内部节点采集端点 `GET /internal/monitor/node`，基于 `NodeMonitorCollector`（OSHI 单例 + 1.5s 防抖缓存）采集宿主机 CPU/内存/磁盘与进程 JVM 堆/线程/GC 指标。
  - `eladmin-system` 的 `ServerMonitorServiceImpl` 通过 Nacos `DiscoveryClient` 发现全部在线服务与实例，按注册表白名单（防 SSRF）定点直连拉取节点数据，前端支持两级下拉切换与全集群实例健康总览表。
- **缓存监控（单机 / 主从 / 哨兵）**：
  - `RedisMonitorServiceImpl` 仅执行只读命令 `INFO` / `INFO commandstats` / `DBSIZE`，采集内存、吞吐、命中率、高频命令 Top 10、Keyspace 分布及主从复制状态（`replicas`）。
- **默认脱敏**：共享配置 `eladmin-common.yml` 默认开启 `monitor.mask-sensitive: true`，隐藏真实 IP 中间段、非根磁盘挂载路径与 Redis 端口；内网运维环境可设为 `false`。

## 其他开发约定

- **Redisson 分布式锁按需启用**：`RedissonConfiguration` 默认关闭（`redisson.enabled=false`），避免无锁需求的服务空耗连接池；需要注入 `RedissonClient` 的微服务在配置中开启 `redisson.enabled: true` 即可。
- **跨服务定时任务**：Quartz 回调通过 `QuartzTasksConfig` 白名单显式注册（如内置 `remoteServiceTask.pingSystem`），不允许任务参数指定任意服务名或 URL。
- **代码生成规范**：生成器默认输出到 `eladmin-modules/eladmin-system` 与 `vip.eladmin.system`，接口路由前缀自动从模块名最后一级推导（去掉 `eladmin-` 前缀，如 `eladmin-order` → `/api/order/`）。

[快速上手](/pages/070101/) · [Nacos 安装与配置](/pages/070102/) · [对象存储与邮件](/pages/070104/) · [部署与排错](/pages/070105/)
