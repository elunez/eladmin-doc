---
title: 对象存储与邮件
---

# 对象存储与邮件

与单体版把文件落盘本地、把邮箱配置存在数据库不同，`eladmin-cloud` 采用面向微服务多副本的无状态方案：**对象存储全面走 S3 协议**（支持 MinIO / RustFS / 阿里云 OSS / 腾讯云 COS / AWS S3），**邮件 SMTP 与对象存储凭据统一托管于 Nacos**，避免多实例本地磁盘不同步和数据库存储明文密钥。

## 一、对象存储（`eladmin-storage`）

### 1. 公开桶与私有桶分工

`eladmin-storage` 将文件划分为两类存储桶：
- **公开桶（`public-bucket`，默认 `eladmin-public`）**：存放用户头像、富文本编辑器图片等需直接 URL 展示的资源，需开启**匿名只读（public download）**策略。
- **私有桶（`private-bucket`，默认 `eladmin-private`）**：存放后台「对象存储」模块上传的受保护业务文件，保持私有权限，通过后端流式下载（`/api/storage/file/{id}`）或临时预签名链接（`/api/storage/presign/{id}`）访问。

> 如果暂不启用对象存储（不启动 `eladmin-storage`），不影响登录、权限、字典、日志和监控等核心功能；仅「对象存储」页面与个人中心头像上传会提示服务不可用。

### 2. 本地搭建 MinIO（二选一）

#### 方式 A：通过仓库 Docker Compose 启动（推荐）

仓库 `docker/docker-compose.yml` 已包含 `minio` 与初始化容器 `minio-init`，启动后会自动创建 `eladmin-public`（已设匿名读）与 `eladmin-private` 两个桶：

```bash
cd docker
docker compose up -d minio minio-init
```

启动后即可访问：
- MinIO API 端点：`http://127.0.0.1:9000`
- MinIO 控制台：`http://127.0.0.1:9001`（默认账号 `eladmin` / `eladmin123`）

#### 方式 B：独立安装或已有 MinIO

使用独立 MinIO 时，登录 MinIO 控制台：
1. 在 **Buckets** 中创建 `eladmin-public` 与 `eladmin-private`（若未提前建桶，`eladmin-storage` 上传时也会自动尝试创建，但匿名读权限仍需手工配置）；
2. 进入 `eladmin-public` → **Access Policy**，将其设为 **Public（只读 / download）**，确保头像与图片 URL 可被浏览器直接加载；
3. 在 **Access Keys** 中创建访问密钥并填入 Nacos 的 `eladmin-storage.yml`。

### 3. Nacos `eladmin-storage.yml` 配置说明

```yaml
eladmin:
  s3:
    region: us-east-1
    endpoint: http://127.0.0.1:9000
    domain: http://127.0.0.1:9000
    access-key: eladmin
    secret-key: eladmin123
    public-bucket: eladmin-public
    private-bucket: eladmin-private
    path-style-access: true
    time-format: yyyy-MM
    presign-expiration-seconds: 300
```

切换不同对象存储服务时的关键参数对照：

| 场景 | `endpoint` 示例 | `domain`（公开访问域名） | `path-style-access` |
| --- | --- | --- | :---: |
| 本地 MinIO | `http://127.0.0.1:9000` | `http://127.0.0.1:9000`（或公网反代域名） | `true` |
| 阿里云 OSS | `https://oss-cn-hangzhou.aliyuncs.com` | 绑定自定义域名或 Bucket 域名（如 `https://cdn.example.com`） | `false` |
| 腾讯云 COS | `https://cos.ap-guangzhou.myqcloud.com` | 绑定自定义域名或 Bucket 域名 | `false` |
| AWS S3 | `https://s3.us-east-1.amazonaws.com` | CloudFront 或 Bucket 域名 | `false` |

> 修改 `eladmin-storage.yml` 后，需重启 `eladmin-storage` 重建 S3 客户端连接；`domain` 留空时默认回退使用 `endpoint` 拼接公开资源地址。

## 二、邮件服务（SMTP）

`eladmin-cloud` 在 `eladmin-system` 中基于 Spring Boot 原生 `spring-boot-starter-mail` 发送邮件（用于个人中心换绑邮箱验证码、邮件工具测试发信以及 `eladmin-quartz` 定时任务异常告警），配置集中在 Nacos 的 `eladmin-system.yml`：

### 1. SSL 加密模式（端口 465，QQ / 163 / 腾讯企业邮推荐）

```yaml
spring:
  mail:
    host: smtp.qq.com
    port: 465
    username: your-account@qq.com
    password: 邮箱授权码（非登录密码）
    default-encoding: UTF-8
    properties:
      mail.smtp.auth: true
      mail.smtp.ssl.enable: true

eladmin:
  mail:
    from: your-account@qq.com
    from-name: ELADMIN Cloud
```

### 2. STARTTLS 加密模式（端口 587，Gmail / Outlook / 部分企业邮）

```yaml
spring:
  mail:
    host: smtp.office365.com
    port: 587
    username: your-account@example.com
    password: 邮箱密码或应用专用密码
    default-encoding: UTF-8
    properties:
      mail.smtp.auth: true
      mail.smtp.starttls.enable: true
      mail.smtp.starttls.required: true
```

### 3. 配置生效与验证

1. 在 Nacos 修改并发布 `eladmin-system.yml` 后，重启 `eladmin-system`。
2. 登录后台进入 **系统工具 → 邮件工具**，页面顶部会显示当前是否已完成配置，填写收件人与内容即可发送测试邮件。
3. 云服务器部署时，若遇到发信连接超时，请确认宿主机防火墙与云厂商安全组已放行出站 `465` / `587` 端口（主流云厂商默认封禁 `25` 端口，不要使用 25 端口）。

[快速上手](/pages/070101/) · [Nacos 安装与配置](/pages/070102/) · [架构与开发](/pages/070103/) · [部署与排错](/pages/070105/)
