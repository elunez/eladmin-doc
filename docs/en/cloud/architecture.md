---
title: Architecture & Development
---

# Architecture & Development

`eladmin-cloud` preserves the same RBAC model, coding conventions, and Vue 3 CRUD workflow as the modular monolith while splitting the backend into shared autoconfiguration modules, internal RPC contracts, a WebFlux gateway, a stateless auth center, and business microservices.

## Repository & Module Layout

```text
eladmin-cloud/
├── eladmin-cloud/                         # Root Maven BOM & version management
│   ├── eladmin-common/                    # Spring Boot 4 AutoConfiguration layer
│   │   ├── eladmin-common-core/           # Zero Servlet/DB deps (JWT, JSON, models, NodeMonitorCollector, InternalRestClientFactory)
│   │   ├── eladmin-common-redis/          # RedisTemplate, Jackson 3 allowlist serialization, @Limit aspect, opt-in Redisson
│   │   ├── eladmin-common-web/            # Global exception handler, Jackson 3 Web config, multipart, executor, ip2region
│   │   ├── eladmin-common-security/       # GatewayHeaderAuthenticationFilter, @InnerAuth aspect, @el checks, /internal/monitor/node
│   │   ├── eladmin-common-mybatis/        # MyBatis-Plus pagination, DataScope interceptor, audit auto-fill
│   │   ├── eladmin-common-log/            # @Log aspect & async cross-service log dispatch
│   │   └── eladmin-common-doc/            # Downstream OpenAPI 3 autoconfig (strips /internal/** from API docs)
│   ├── eladmin-api/                       # Internal RPC contracts & remote SPI adapters
│   │   ├── eladmin-api-system/            # @HttpExchange client & remote SPI adapters for eladmin-system
│   │   └── eladmin-api-storage/           # Internal public upload & object delete client for eladmin-storage
│   ├── eladmin-gateway/                   # Spring Cloud Gateway (WebFlux), unified entry, auth & Knife4j aggregation
│   ├── eladmin-auth/                      # Stateless authentication service (no DB)
│   └── eladmin-modules/                   # Business microservices
│       ├── eladmin-system/                # Core system service & cluster/cache monitoring aggregator
│       ├── eladmin-storage/               # S3 / MinIO object storage service
│       ├── eladmin-quartz/                # Distributed Quartz scheduler service
│       └── eladmin-gen/                   # Code generator service
├── eladmin-web/                           # Vue 3 + Vite + Element Plus admin UI
├── docker/                                # docker-compose.yml & production Nginx example
└── sql/                                   # Init SQL, upgrades (upgrade/), and Nacos templates (nacos/)
```

> **Clean boundary**: `eladmin-common-core` avoids Servlet and database dependencies so both WebFlux `eladmin-gateway` and DB-free `eladmin-auth` share `JwtTokenHelper`, `JsonUtils`, and `NodeMonitorCollector`.

## Gateway Routing & Identity Propagation

1. **Unified prefix & internal blocking**: External requests enter through `/api/{service}/**`, where the gateway strips `/api` and forwards to `/{service}/**`. Any path containing `/internal/` is rejected at the gateway with `403`.
2. **Header sanitization**: `GatewaySecurityGlobalFilter` strips forged client headers (`X-User-Id`, `X-Username`, `X-Username-Encoded`, `X-Session-Id`, `X-Client-Ip`, `X-Internal-Token`) and injects the shared internal secret and verified client IP.
3. **JWT + Redis session check**: Non-whitelisted routes verify the JWT signature and Redis session hash (with sliding renewal), then propagate user identity (ASCII usernames via `X-Username`; non-ASCII via Base64URL-encoded `X-Username-Encoded`).
4. **Zero-DB downstream auth**: `GatewayHeaderAuthenticationFilter` verifies `X-Internal-Token`, loads `LoginUser` from shared Redis, and feeds standard `@PreAuthorize("@el.check('xxx:xxx')")` authorization.
5. **Internal RPC protection**: Service-to-service calls and node monitoring probes send `X-Internal-Token`, verified in constant time by `@InnerAuth` (and directly in `GatewayInternalMonitorController` on WebFlux).

## Internal Service Calls (`eladmin-api-*`)

Instead of OpenFeign, internal RPC uses Spring 7 native **`@HttpExchange` + `RestClient` + Spring Cloud LoadBalancer**, constructed by `InternalRestClientFactory` with `JsonUtils.mapper()`, configured timeouts, and `X-Internal-Token`.

Taking `eladmin-api-system` as the template, its four packages play distinct roles:

| Package | Purpose |
| --- | --- |
| `dto` | Cross-service payload DTOs (minimal fields only, no entity leakage) |
| `client` | Declarative `@HttpExchange` interfaces (e.g. `SystemInternalClient`) targeting `/{service}/internal/**` |
| `adapter` | Bridges remote HTTP clients to shared SPIs in `eladmin-common-core` (`UserApi`, `ConfigApi`, `DataScopeProvider`) |
| `config` | `AutoConfiguration` registering remote beans with `@ConditionalOnMissingBean` so local implementations take precedence inside the provider |

### Adding a New Internal Endpoint

1. **Define DTO & client method**: Add a DTO (with a no-arg constructor for Jackson 3) under `eladmin-api-{service}/dto` and declare the method in `client`:
   ```java
   @GetExchange("/depts/{id}")
   DeptBriefDto getDeptBrief(@PathVariable("id") Long id);
   ```
2. **Implement provider endpoint**: Add the matching handler to `InternalXxxController` annotated with `@Hidden` and `@InnerAuth` under `/{service}/internal/**`.
3. **Inject in consumer**: Add `eladmin-api-{service}` to the consumer's `pom.xml` and inject `XxxInternalClient` directly (automatically load-balanced via Nacos with `X-Internal-Token`).
4. **Write `adapter` only for shared SPIs**: Business-to-business calls can use the `client` directly; add an `adapter` + `config` bean only when shared modules (`eladmin-common-*`) call it via an SPI in `eladmin-common-core`.

## Adding a Custom Business Microservice

To add a new service (e.g. `eladmin-order` on port `8060`, exposed at `/api/order/**`):

1. **Create module**: Add `eladmin-order` under `eladmin-cloud/eladmin-modules/` and register it in `eladmin-modules/pom.xml`. Depend on the needed `eladmin-common-*` starters, `eladmin-api-system`, and Nacos starters.
2. **Configure `application.yml`**: Set `server.port: ${SERVER_PORT:8060}`, `spring.application.name: eladmin-order`, import `nacos:eladmin-common.yml`, `nacos:eladmin-datasource.yml`, and `optional:nacos:eladmin-order.yml`, and set `springdoc.api-docs.path: /order/v3/api-docs`.
3. **Register gateway route & docs**: Update `eladmin-gateway/src/main/resources/application.yml`:
   - `routes`: `- id: eladmin-order`, `uri: lb://eladmin-order`, `predicates: [Path=/api/order/**]`;
   - `knife4j.gateway.routes`: `url: /api/order/v3/api-docs`, `context-path: /api`.
4. **Controller prefix**: Prefix controllers with `@RequestMapping("/order/...")` (matching `/api/order/...` externally) and secure endpoints with `@PreAuthorize("@el.check('order:list')")`.

## Cluster Server & Cache Monitoring

- **Multi-service, multi-instance server monitoring**:
  - All six services (including the WebFlux gateway) expose `GET /internal/monitor/node` powered by `NodeMonitorCollector` (singleton OSHI + 1.5s debounce cache).
  - `ServerMonitorServiceImpl` in `eladmin-system` discovers live instances via Nacos `DiscoveryClient` and queries only registry-verified targets (preventing SSRF), powering service/instance selectors and a cluster-wide health table.
- **Cache monitoring (Standalone / Master-Replica / Sentinel)**:
  - `RedisMonitorServiceImpl` executes read-only `INFO`, `INFO commandstats`, and `DBSIZE` commands to collect memory, QPS, hit rate, top-10 commands, keyspace stats, and replica replication status.
- **Default masking**: `monitor.mask-sensitive: true` in `eladmin-common.yml` masks IP octets, non-root disk mount paths, and Redis ports by default; set to `false` on private ops networks if full visibility is needed.

## Additional Conventions

- **Opt-in Redisson**: `RedissonConfiguration` defaults to disabled (`redisson.enabled=false`) to avoid idle connection pools across services that do not need distributed locks. Enable `redisson.enabled: true` only where `RedissonClient` is required.
- **Allowlisted cross-service Quartz jobs**: Register remote callbacks explicitly in `QuartzTasksConfig` (e.g. `remoteServiceTask.pingSystem`); arbitrary service names or URLs are never accepted from job parameters.
- **Code generator**: Defaults to `eladmin-modules/eladmin-system` and `vip.eladmin.system`, deriving the API prefix from the leaf module name without `eladmin-` (e.g. `eladmin-order` → `/api/order/`).

[Quick Start](/en/pages/070101/) · [Nacos Setup](/en/pages/070102/) · [Storage & Email](/en/pages/070104/) · [Deployment & Troubleshooting](/en/pages/070105/)
