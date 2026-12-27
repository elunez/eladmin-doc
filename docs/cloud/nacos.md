---
title: Nacos 安装与配置
---

# Nacos 安装与配置

`eladmin-cloud` 使用 Nacos 同时承担**服务注册发现**与**统一配置中心**两个角色。本文完整介绍 Nacos 的版本选型、安装方式、MySQL 持久化、鉴权密钥配置、启停命令、配置导入步骤与常见报错排查。

## 一、版本选择与下载

`eladmin-cloud` 集成 Spring Cloud Alibaba `2025.1.0.0`（内置 `nacos-client 3.1.1`），兼容 **Nacos 2.5.x** 与 **Nacos 3.x**：

| 版本线 | 推荐版本 | 默认控制台地址 | 特点 |
| --- | --- | --- | --- |
| Nacos 2.5.x | `2.5.1`（Docker Compose 默认） | `http://127.0.0.1:8848/nacos` | 成熟稳定，默认不强制开启鉴权，上手最快 |
| Nacos 3.x | `3.3.1`（或最新 3.x 稳定版） | `http://127.0.0.1:8080`（可改端口） | 服务端（`8848`/`9848`）与控制台端口解耦，要求 JDK 17+，首次启动会引导设置鉴权密钥 |

- **官方下载地址（GitHub Releases）**：[https://github.com/alibaba/nacos/releases](https://github.com/alibaba/nacos/releases)（下载 `nacos-server-x.x.x.tar.gz` 或 `.zip`）
- **官方中文文档**：[https://nacos.io/docs/latest/quickstart/quick-start/](https://nacos.io/docs/latest/quickstart/quick-start/)

## 二、安装与启动 Nacos

### 方式 A：Docker 单机启动（最快，适合本地开发）

如果直接使用仓库自带的 `docker/docker-compose.yml`：

```bash
cd docker
docker compose up -d nacos
```

也可以单独启动一个 Nacos 2.5.1 容器（关闭鉴权、内置 Derby 存储）：

```bash
docker run -d --name eladmin-nacos \
  -e MODE=standalone \
  -e PREFER_HOST_MODE=hostname \
  -e NACOS_AUTH_ENABLE=false \
  -p 8848:8848 -p 9848:9848 \
  nacos/nacos-server:v2.5.1
```

### 方式 B：本地二进制包安装（macOS / Linux / Windows）

以 **Nacos 3.3.1** 为例（Nacos 2.5.x 除控制台端口仍在 `8848/nacos` 外步骤基本一致）：

#### 1. 解压并确认 JDK

```bash
tar -xzf nacos-server-3.3.1.tar.gz
cd nacos
```

Nacos 3.x 要求 **JDK 17+**（如果本机默认 `JAVA_HOME` 还是 JDK 8，可在 `bin/startup.sh` 顶部或当前终端显式指定 `export JAVA_HOME=/你的/jdk21路径`）。

#### 2. 配置 MySQL 持久化（推荐，避免重启丢失配置）

Nacos 默认使用嵌入式 Derby，建议改连本地 MySQL：

1. 在 MySQL 中新建数据库 `nacos`（字符集 `utf8mb4`），并导入 Nacos 安装包自带的 `conf/mysql-schema.sql`：
   ```sql
   CREATE DATABASE IF NOT EXISTS `nacos` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
   ```
   ```bash
   mysql -u root -p nacos < conf/mysql-schema.sql
   ```
2. 编辑 `conf/application.properties`，取消注释并填写数据库连接：
   ```properties
   spring.sql.init.platform=mysql
   db.num=1
   db.url.0=jdbc:mysql://127.0.0.1:3306/nacos?characterEncoding=utf8&connectTimeout=1000&socketTimeout=3000&autoReconnect=true&useUnicode=true&useSSL=false&serverTimezone=Asia/Shanghai&allowPublicKeyRetrieval=true
   db.user.0=root
   db.password.0=123456
   ```

#### 3. 配置鉴权与端口（Nacos 3.x 重点）

编辑 `conf/application.properties`：

```properties
# 服务通信端口（gRPC 自动占用 server.port + 1000 = 9848）
nacos.server.main.port=8848
# Nacos 3.x 独立控制台端口（默认 8080，若与本地项目冲突可改为 28080 等）
nacos.console.port=28080

# 是否开启服务端 SDK 鉴权（本地纯开发可设为 false；测试/生产务必设为 true）
nacos.core.auth.enabled=true
# JWT 签名密钥：原始串 >= 32 字节后再做 Base64 编码
nacos.core.auth.plugin.nacos.token.secret.key=替换为你生成的Base64密钥
# 集群节点通信身份头（自定义非空键值）
nacos.core.auth.server.identity.key=eladmin-nacos-key
nacos.core.auth.server.identity.value=eladmin-nacos-value
```

可用以下命令直接生成合法的 32 字节以上 Base64 密钥：

```bash
openssl rand -base64 32 | tr -d '\n'
```

::: tip 本地开发想免密启动？
若仅在本机开发联调，可将 `nacos.core.auth.enabled=false`（Nacos 3.x 首次启动交互提示时也可留空或按提示配置控制台登录密码）。开启鉴权后，首次访问控制台会要求初始化管理员 `nacos` 的密码，之后所有微服务启动都必须携带 `NACOS_USERNAME` 与 `NACOS_PASSWORD`。
:::

#### 4. 单机模式启动与停止

**必须加 `-m standalone`**（不加默认按集群模式启动，单机下会报错）：

```bash
# macOS / Linux 启动单机模式
sh bin/startup.sh -m standalone

# 查看启动日志，看到 "Nacos started successfully in stand alone mode" 即启动成功
tail -f logs/start.out

# 停止 Nacos
sh bin/shutdown.sh
```

Windows 使用命令提示符执行：

```cmd
bin\startup.cmd -m standalone
```

## 三、导入 `eladmin-cloud` 配置 {#import-config}

`eladmin-cloud` 全部 6 个微服务启动时通过 `spring.config.import` 从 Nacos 拉取配置，**默认命名空间 `public`、分组 `DEFAULT_GROUP`**。

### 方式 1：ZIP 一键导入（推荐）

1. 登录 Nacos 控制台（Nacos 2.x 为 `http://127.0.0.1:8848/nacos`，Nacos 3.x 为 `http://127.0.0.1:28080` 或默认 `8080`）。
2. 左侧进入 **配置管理 → 配置列表**，确认顶部命名空间为 **public**。
3. 点击右上角 **导入配置**，选择仓库文件 `sql/nacos/eladmin-cloud-nacos-import.zip`，冲突策略选择 **跳过** 或 **覆盖配置** 后提交。
4. 导入完成后，列表应出现以下 **5 份 YAML 配置**（分组均为 `DEFAULT_GROUP`）：

| Data ID | 加载该配置的微服务 | 主要内容 |
| --- | --- | --- |
| `eladmin-common.yml` | 全部 6 个服务 | Redis 连接、JWT 参数、内部调用超时与鉴权开关、`monitor.mask-sensitive` 脱敏开关 |
| `eladmin-datasource.yml` | `system`、`storage`、`quartz`、`gen` | MySQL / Druid 连接池、P6Spy 开发 SQL 日志、MyBatis-Plus 配置 |
| `eladmin-auth.yml` | `eladmin-auth` | 单点登录开关、IP 防爆破频控、图形验证码默认样式、RSA 私钥占位 |
| `eladmin-system.yml` | `eladmin-system` | SMTP 邮件配置、发件人名称、邮箱验证码有效期、RSA 私钥占位 |
| `eladmin-storage.yml` | `eladmin-storage` | S3 / MinIO 端点、访问域名、AK/SK、公开/私有双桶、预签名时长 |

> **为什么没有 `eladmin-gateway.yml` / `eladmin-quartz.yml` / `eladmin-gen.yml`？**  
> 这三个服务在本地 `application.yml` 中使用 `optional:nacos:eladmin-xxx.yml` 引入，不需要单独创建即可直接启动；仅在你想覆盖它们的默认配置时才需要在 Nacos 新增对应 Data ID。

### 方式 2：逐份手动新建

如果控制台不方便导入 ZIP，也可以点击 **+ 新建配置**，依次按上表填写：
- **Data ID**：如 `eladmin-common.yml`（**必须带 `.yml` 后缀**）
- **Group**：`DEFAULT_GROUP`
- **配置格式**：选择 **YAML**
- **配置内容**：复制对应 `sql/nacos/eladmin-*.yml` 文件全文并点击 **发布**。

## 四、按本机环境修改配置与生效说明

1. 在配置列表点击 `eladmin-common.yml` 的 **编辑**，检查 `spring.data.redis.host`、`port`、`password`、`database`（默认 `1`），修改后点击 **发布**。
2. 点击 `eladmin-datasource.yml` 的 **编辑**，检查 `spring.datasource.druid.url`（库名 `eladmin-cloud`）、`username`、`password`（默认 `root` / `123456`），修改后点击 **发布**。
3. **动态刷新边界**：
   - 数据库连接池（Druid）、Redis 连接工厂、JWT 密钥等底层基础设施变更后，需**重启对应微服务**生效；
   - 业务系统参数（如站点名称、验证码开关、单点登录开关、上传上限等）维护在后台 **系统管理 → 参数配置**（`sys_config` 表 + Redis 缓存），页面保存后实时生效，无需改 Nacos。

## 五、命名空间与多环境建议

- **本地 / 常规单环境**：保持默认命名空间 `public` 即可，微服务默认不传 `NACOS_NAMESPACE` 就会连接 `public`。
- **一套 Nacos 共用多环境（dev / test / prod）**：
  1. 在 Nacos **命名空间** 页面新建独立命名空间（如 `dev`、`prod`），复制生成的**命名空间 ID**；
  2. 将 5 份配置分别导入到对应命名空间并填入该环境的数据库、Redis、密钥和对象存储参数；
  3. 启动各微服务时传入环境变量或 JVM 参数：`-DNACOS_NAMESPACE=你的命名空间ID`。

## 六、常见报错排查

| 现象 / 报错 | 原因 | 解决方法 |
| --- | --- | --- |
| 启动报 `Config data resource ... via location 'nacos:eladmin-xxx.yml' does not exist` | ① 没导入对应 Data ID；② 导入到了非 `public` 命名空间；③ **最常见：Nacos 3.x 开启了鉴权但微服务没传账号密码**（服务端返回 401，客户端提示为 `does not exist`） | 检查 Nacos 配置列表与命名空间；若开启鉴权，为微服务加上 `-DNACOS_USERNAME=nacos -DNACOS_PASSWORD=密码`（可查看 Nacos `logs/core-auth.log` 确认是否有 `User not found!`） |
| 导入 ZIP 提示成功但列表为空 | 导入时选中了其他命名空间，或自定义打包的 ZIP 缺少 `DEFAULT_GROUP/` 目录前缀 | 切换命名空间检查，或直接使用仓库自带的 `sql/nacos/eladmin-cloud-nacos-import.zip` |
| Nacos 启动失败，日志报 `cluster` 报错或 `Unable to start embedded Tomcat` | 未加 `-m standalone` 导致按集群模式启动，或端口 `8848` / `8080` 被占用 | 使用 `sh bin/startup.sh -m standalone`，并在 `conf/application.properties` 调整 `nacos.console.port` |
| 微服务启动卡在连接 Nacos 或注册后网关报 503 | 防火墙拦截了 gRPC 端口 `9848`，或 Nacos 刚启动未完全就绪 | 同时放行 `8848` 与 `9848` 端口，并在 Nacos **服务列表**确认目标服务健康实例数 `>= 1` |

[快速上手](/pages/070101/) · [架构与开发](/pages/070103/) · [对象存储与邮件](/pages/070104/) · [部署与排错](/pages/070105/)
