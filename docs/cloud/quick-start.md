---
title: 快速上手
---

# 快速上手

`eladmin-cloud` 是 ELADMIN 的官方微服务版本，由 `eladmin-mp`（JDK 17+ / Spring Boot 4.1.4）演进而来，集成 **Spring Cloud `2025.1.2`**（Gateway WebFlux + LoadBalancer）、**Spring Cloud Alibaba `2025.1.0.0`**（Nacos）、**MyBatis-Plus `3.5.19`**、Spring 7 原生 `@HttpExchange + RestClient`、纯 S3 / MinIO 对象存储与 **Knife4j `5.0.0`** 网关聚合文档，前端沿用 **Vue 3（Vite + Element Plus + Pinia）**。

- 源码仓库：[GitHub · elunez/eladmin-cloud](https://github.com/elunez/eladmin-cloud) · [Gitee · elunez/eladmin-cloud](https://gitee.com/elunez/eladmin-cloud)（默认主分支 `master`）
- 当前版本：后端 `1.0.0-SNAPSHOT` · 前端 `1.0.0-beta.0`（预览版，欢迎通过 [Issues](https://github.com/elunez/eladmin-cloud/issues) 反馈）

## 服务清单与端口规范

Nginx / Vite 开发代理只需配置单条 `/api/` 转发规则（含 WebSocket Upgrade），网关匹配 `/api/{service}/**` 后自动执行 `StripPrefix=1` 转发至对应微服务：

| 服务名 | 默认端口 | 网关对外前缀 | 下游路由前缀 | 职责 |
| --- | :---: | --- | --- | --- |
| `eladmin-gateway` | `8000` | `/api/**` | — | 统一路由、全站 CORS、JWT 与在线会话校验透传、内部路径屏蔽、Knife4j 聚合文档 |
| `eladmin-auth` | `8010` | `/api/auth/**` | `/auth/**` | 登录授权、图形验证码、JWT 签发与登出、防爆破风控、WebSocket 票据（无数据库） |
| `eladmin-system` | `8020` | `/api/system/**` | `/system/**` | 用户/角色/菜单/部门/岗位/字典/参数/公告、操作与登录日志、在线用户、集群服务与缓存监控、Redis Pub/Sub 推送、Nacos 邮件 |
| `eladmin-storage` | `8030` | `/api/storage/**` | `/storage/**` | 纯 S3 / MinIO 对象存储（公开/私有双桶、头像与富文本图片上传、流式与预签名下载） |
| `eladmin-quartz` | `8040` | `/api/quartz/**` | `/quartz/**` | 分布式定时任务（支持 `dev,quartz` / `prod,quartz` JDBC 集群与白名单跨服务回调） |
| `eladmin-gen` | `8050` | `/api/gen/**` | `/gen/**` | 代码生成（预览、ZIP 打包与本地写入，默认生成微服务路由与模块规范） |

## 环境要求

| 工具 / 中间件 | 建议版本 | 是否必需 | 说明 |
| --- | --- | :---: | --- |
| JDK & Maven | JDK 17+（推荐 JDK 21 LTS）、Maven 3.9+ | 必需 | Spring Boot 4.1.4 要求 JDK 17 及以上 |
| MySQL | MySQL 8.0 / 8.4 | 必需 | 业务库 `eladmin-cloud`（及可选 Nacos 持久化库） |
| Redis | Redis 7.x（单机 / 主从 / 哨兵） | 必需 | 共享在线会话、用户上下文缓存、限流与 WS 广播 |
| Nacos | Nacos 2.5+ 或 3.3+ | 必需 | 注册中心与统一配置中心，详见 [Nacos 安装与配置](/pages/070102/) |
| MinIO / S3 | MinIO 或兼容 S3 的云对象存储 | 可选 | 仅启动 `eladmin-storage`、上传头像或文件时需要，详见 [对象存储与邮件](/pages/070104/) |
| Node.js & npm | Node.js 20+（推荐 22 LTS）、npm 10+ | 必需 | 启动 `eladmin-web` 前端开发服务 |

## 一、获取源码

```bash
# 克隆仓库（国内也可替换为 Gitee：https://gitee.com/elunez/eladmin-cloud.git）
git clone https://github.com/elunez/eladmin-cloud.git
cd eladmin-cloud
```

## 二、准备基础设施（二选一）

### 方式 1：Docker Compose 一键启动（最省事）

仓库 `docker/docker-compose.yml` 已编排好 MySQL 8.4、Redis 7、Nacos 2.5.1 与 MinIO（首次启动会自动导入 `sql/eladmin-cloud.sql` 与 `sql/quartz.sql`，并自动创建 `eladmin-public`、`eladmin-private` 两个桶）：

```bash
cd docker
docker compose up -d
```

等待容器全部就绪后确认端口：
- MySQL：`127.0.0.1:3306`（默认 `root` / `123456`）
- Redis：`127.0.0.1:6379`（无密码，业务默认使用 DB `1`）
- Nacos 控制台：`http://127.0.0.1:8848/nacos`（Compose 默认关闭鉴权）
- MinIO API / 控制台：`http://127.0.0.1:9000` / `http://127.0.0.1:9001`（默认 `eladmin` / `eladmin123`）

### 方式 2：使用本机已有中间件

1. **初始化 MySQL**：直接导入仓库中的 `sql/eladmin-cloud.sql`（脚本自带 `CREATE DATABASE IF NOT EXISTS eladmin-cloud` 与 19 张表初始化）；如果计划开启 Quartz 集群调度，再导入 `sql/quartz.sql`。
2. **确认 Redis**：启动本机 Redis（默认 `127.0.0.1:6379`）。
3. **安装并启动 Nacos**：请按 [Nacos 安装与配置](/pages/070102/) 完成下载、单机启动（及可选的 MySQL 持久化与鉴权配置）。
4. **准备对象存储（按需）**：如不需要文件/头像上传，可先跳过 MinIO，详见 [对象存储与邮件](/pages/070104/)。

## 三、导入 Nacos 配置（必做）

`eladmin-cloud` 将 Redis、MySQL、JWT、内部鉴权、邮件、S3 对象存储与监控脱敏配置统一托管在 Nacos。**未导入配置前微服务无法启动**。

1. 打开 Nacos 控制台，进入 **配置管理 → 配置列表**（保持默认命名空间 `public`、分组 `DEFAULT_GROUP`）。
2. 点击右上角 **导入配置**，选择仓库中的 `sql/nacos/eladmin-cloud-nacos-import.zip` 一键导入全部 5 份配置（也可逐份导入 `sql/nacos/*.yml`，详细操作与字段说明见 [Nacos 安装与配置](/pages/070102/#import-config)）。
3. 按实际环境核对并保存以下两份配置：
   - `eladmin-common.yml`：确认 `spring.data.redis.host` / `port` / `password` / `database`；
   - `eladmin-datasource.yml`：确认 `spring.datasource.druid.url` / `username` / `password`。

## 四、在 IDE 中启动后端微服务

1. 用 IntelliJ IDEA / OpenIDEA 打开 `eladmin-cloud/pom.xml`（注意是仓库根目录下的 `eladmin-cloud/` 子目录），等待 Maven 依赖加载完成，确认项目 SDK 为 JDK 17 或 JDK 21。
2. **Nacos 开启鉴权时的启动参数**：如果 Nacos 开启了服务端鉴权（如 Nacos 3.3+ 默认开启），请为每个微服务启动配置的 **VM 选项** 填入账号密码（切勿勾选「存储为项目文件」以免把密码写入仓库）：
   ```bash
   -DNACOS_USERNAME=nacos -DNACOS_PASSWORD=你的Nacos密码
   ```
   若 Nacos 地址非本机 `127.0.0.1:8848`，同时加上 `-DNACOS_SERVER_ADDR=你的IP:8848`。
3. **按需启动服务**（开发环境默认激活 `dev`，自动加载内置开发密钥，无需额外配 JWT/RSA）：
   - **最小核心集**（登录、RBAC、字典、参数、日志、公告、监控全部可用）：
     1. `EladminGatewayApplication`（`8000`）
     2. `EladminAuthApplication`（`8010`）
     3. `EladminSystemApplication`（`8020`）
   - **按需扩展**：
     - `EladminStorageApplication`（`8030`，头像与对象存储上传）
     - `EladminQuartzApplication`（`8040`，定时任务；多副本集群加 `-DSPRING_PROFILES_ACTIVE=dev,quartz`）
     - `EladminGenApplication`（`8050`，代码生成）
4. 打开 Nacos 控制台 **服务管理 → 服务列表**，确认上述服务的健康实例数均为 `1`，即可访问网关聚合文档：`http://localhost:8000/doc.html`。

## 五、启动前端并验证

```bash
cd eladmin-web
npm install
npm run dev
```

前端默认运行在 `8013` 端口，Vite 已通过 `vite.config.js` 将 `/api` 代理至网关 `http://localhost:8000`（含 WebSocket）。

浏览器打开 [http://localhost:8013](http://localhost:8013)，使用默认账号 `admin` / `123456` 登录：
- 进入 **系统监控 → 服务监控**，点击「集群总览」即可查看 Nacos 下全部在线微服务的实时 CPU、内存与 JVM 指标；
- 进入 **系统监控 → 缓存监控**，即可查看 Redis 内存、QPS、命中率与命令统计。

[Nacos 安装与配置](/pages/070102/) · [架构与开发](/pages/070103/) · [对象存储与邮件](/pages/070104/) · [部署与排错](/pages/070105/)
