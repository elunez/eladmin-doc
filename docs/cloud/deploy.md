---
title: 部署与排错
---

# 部署与排错

本文汇总 `eladmin-cloud` 的生产环境安全基线、Maven 打包与低内存启动建议、Nginx 反向代理、Quartz 集群配置与高频问题排查。

## 一、生产环境配置与安全基线

### 1. 切换生产数据源驱动（关闭 P6Spy）

`eladmin-datasource.yml` 模板默认启用了 P6Spy 打印 SQL，方便本地调试。**上线生产前务必改回原生 MySQL 驱动**，减少性能开销并避免日志暴露敏感数据：

```yaml
spring:
  datasource:
    druid:
      driverClassName: com.mysql.cj.jdbc.Driver
      url: jdbc:mysql://你的MySQL地址:3306/eladmin-cloud?serverTimezone=Asia/Shanghai&characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true
```

### 2. 强制开启 `prod` Profile 与生产密钥

默认 `dev` profile 仅用于本机开发（自动加载内置 `eladmin-dev.properties` 与 `eladmin-rsa-dev.properties`）。正式部署必须显式设置：

```bash
SPRING_PROFILES_ACTIVE=prod
# 启用 Quartz 多副本 JDBC 集群时使用：
# SPRING_PROFILES_ACTIVE=prod,quartz
```

生产环境必须通过环境变量（或密管平台）注入以下密钥，缺失或长度不足时服务会主动拒绝启动：

| 环境变量 | 生效服务 | 要求 |
| --- | --- | --- |
| `JWT_BASE64_SECRET` | 全部服务（须一致） | 至少 64 字节随机串的单行 Base64（`openssl rand -base64 64 \| tr -d '\n'`） |
| `INTERNAL_AUTH_SECRET` | 全部服务（须一致） | 至少 32 个字符的高熵随机字符串，用于网关透传与 `@InnerAuth` 鉴权 |
| `RSA_PRIVATE_KEY` | 仅 `eladmin-auth`、`eladmin-system` | 单行 Base64 格式 PKCS#8 私钥，切勿写入前端或共享配置 |
| `VUE_APP_RSA_PUBLIC_KEY` | `eladmin-web` 构建期 | 与 `RSA_PRIVATE_KEY` 配套的公钥 |
| `NACOS_SERVER_ADDR` | 全部服务 | Nacos 地址，如 `10.0.0.10:8848` |
| `NACOS_USERNAME` / `NACOS_PASSWORD` | 全部服务 | Nacos 开启服务端鉴权时必填 |
| `NACOS_NAMESPACE` | 全部服务（可选） | 多环境隔离时填 Nacos 命名空间 ID |
| `SWAGGER_ENABLED` | 网关与业务服务 | 生产建议设为 `false` 关闭聚合文档 |

> `eladmin.security.allow-direct-token` 默认 `false`，生产环境请保持关闭，确保所有外部流量必须经过统一网关校验。切换 `JWT_BASE64_SECRET` 会使历史在线令牌全部失效。

## 二、打包与启动命令参考

### 1. 后端打包

在仓库 `eladmin-cloud/`（含根 `pom.xml` 的目录）执行：

```bash
mvn clean package -DskipTests
```

打包完成后，各微服务可执行 JAR 位于对应模块的 `target/` 目录下（如 `eladmin-gateway/target/eladmin-gateway-1.0.0-SNAPSHOT.jar`、`eladmin-auth/target/...`、`eladmin-modules/eladmin-system/target/...`）。

### 2. 低内存 / 常规启动示例（JDK 17 / 21）

为每个进程显式限制堆与元空间上限，并复用 `redisson.enabled=false`（默认已关闭），避免小内存主机 OOM：

```bash
# 公共环境变量（可写入 systemd EnvironmentFile 或部署脚本）
export SPRING_PROFILES_ACTIVE=prod
export NACOS_SERVER_ADDR=127.0.0.1:8848
export NACOS_USERNAME=nacos
export NACOS_PASSWORD=你的Nacos密码
export JWT_BASE64_SECRET=你的64字节Base64密钥
export INTERNAL_AUTH_SECRET=你的32位以上内部密钥
export SWAGGER_ENABLED=false

# 1. 启动网关
nohup java -Xms128m -Xmx256m -XX:MaxMetaspaceSize=160m \
  -jar eladmin-gateway-1.0.0-SNAPSHOT.jar > logs/gateway.log 2>&1 &

# 2. 启动认证中心（需要 RSA_PRIVATE_KEY）
RSA_PRIVATE_KEY=你的私钥 \
nohup java -Xms128m -Xmx256m -XX:MaxMetaspaceSize=160m \
  -jar eladmin-auth-1.0.0-SNAPSHOT.jar > logs/auth.log 2>&1 &

# 3. 启动系统核心服务（需要 RSA_PRIVATE_KEY）
RSA_PRIVATE_KEY=你的私钥 \
nohup java -Xms256m -Xmx512m -XX:MaxMetaspaceSize=256m \
  -jar eladmin-system-1.0.0-SNAPSHOT.jar > logs/system.log 2>&1 &
```

> 生产机器建议按实际业务按需启动 `eladmin-storage`、`eladmin-quartz`，通常生产环境不启动代码生成服务 `eladmin-gen`。

### 3. 前端构建

```bash
cd eladmin-web
npm install
# 如替换了生产 RSA 密钥，构建前注入对应公钥：
# export VUE_APP_RSA_PUBLIC_KEY="你的生产RSA公钥"
npm run build:prod
```

将生成的 `eladmin-web/dist/` 上传至 Nginx 静态目录。

## 三、Nginx 反向代理与客户端真实 IP

所有后端 REST 接口与 WebSocket 统一收口到单条 `/api/` 规则（参考仓库 `docker/nginx/eladmin-cloud.conf`）：

```nginx
server {
    listen 80;
    server_name _;
    client_max_body_size 100m;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 统一转发 API 与 WebSocket，不对外暴露 /doc.html、/actuator 等端点
    location ^~ /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 3600s;
    }
}
```

### 网关可信代理配置

为了防止客户端伪造 `X-Forwarded-For` / `X-Real-IP` 绕过登录限流与审计，网关默认**不信任**转发头（`GATEWAY_TRUST_FORWARD_HEADERS=false`）：

- **经 Nginx 代理时**：为网关配置 `GATEWAY_TRUST_FORWARD_HEADERS=true` 与 `GATEWAY_TRUSTED_PROXIES`（同机填 `127.0.0.1`，跨机填 Nginx 实际内网出口 IP，多地址逗号分隔），并通过防火墙/安全组确保网关端口仅允许可信代理访问。
- **直接访问网关时**：保持 `GATEWAY_TRUST_FORWARD_HEADERS=false`。

## 四、Quartz 集群与表名大小写

- 新库直接执行 `sql/quartz.sql`（全部使用大写 `QRTZ_` 前缀，与 `application-quartz.yml` 中 `tablePrefix: QRTZ_` 保持一致），并以 `SPRING_PROFILES_ACTIVE=prod,quartz` 启动 `eladmin-quartz`。
- 存量库若存在旧版小写 `qrtz_*` 表且运行在区分表名大小写的 Linux MySQL 上：先停止全部调度节点并备份，再在目标库执行 `sql/upgrade/20261225_统一Quartz集群表名大小写.sql`，确认表名一致后再启动（`sql/quartz.sql` 包含 `DROP TABLE`，切勿用于存量库升级）。

## 五、滚动升级与高频排错

- **滚动发布顺序**：涉及网关透传头变更时，遵循**先升级下游微服务，再升级 `eladmin-gateway`**；升级 `eladmin-auth` 单点登录逻辑时避免新旧实例长时间混跑。
- **Redis 架构约束**：在线会话原子单点登录脚本同时操作会话键与 `online_index:` 索引键，适用于单机、主从与哨兵（Sentinel）模式，不适用于跨槽的 Redis Cluster。

| 常见现象 | 排查要点 |
| --- | --- |
| 启动报 `UnsupportedClassVersionError`（class file version 61.0） | 服务器默认 `java` 仍指向 JDK 8，改用 JDK 17 / 21 绝对路径启动（如 `/path/to/jdk-21/bin/java -jar ...`） |
| 登录后立即提示「登录状态已过期」 | 检查 `eladmin-gateway` 与 `eladmin-auth` 连接的是否为同一个 Redis 库（`spring.data.redis.database`）以及相同的 `JWT_BASE64_SECRET` / `INTERNAL_AUTH_SECRET` |
| 页面提示「当前服务暂不可用，请稍后重试」 | 网关返回 503，检查对应业务微服务（如 `eladmin-gen`、`eladmin-storage`、`eladmin-quartz`）是否已启动并在 Nacos 健康上线 |
| 服务监控里某实例显示「不可达」 | 确认该节点网络能被 `eladmin-system` 直连访问，且各节点 `INTERNAL_AUTH_SECRET` 一致 |
| 头像上传提示「文件存储服务未启用」或上传失败 | 确认 `eladmin-storage` 已启动且 `eladmin-storage.yml` 中的 MinIO / S3 端点、凭据与桶权限正常 |

[快速上手](/pages/070101/) · [Nacos 安装与配置](/pages/070102/) · [架构与开发](/pages/070103/) · [对象存储与邮件](/pages/070104/)
