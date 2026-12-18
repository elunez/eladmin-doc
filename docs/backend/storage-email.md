---
title: 存储与邮件
---

# 存储与邮件

## 文件存储

「系统工具 → 存储管理」同时提供**本地存储**与 **S3 兼容对象存储**两种方式，相关后端代码位于 `eladmin-modules/eladmin-tools` 模块。

![存储管理](/images/2026/storage-manage.png)

### 本地存储

文件按操作系统保存在 `application-dev.yml` / `application-prod.yml` 的 `file` 配置路径下，上传与删除均会对实际规范化路径进行目录边界校验，防止越权访问：

```yaml
file:
  mac:
    path: ~/file/
    avatar: ~/avatar/
  linux:
    path: /home/eladmin/file/
    avatar: /home/eladmin/avatar/
  windows:
    path: C:\eladmin\file\
    avatar: C:\eladmin\avatar\
  # 文件与头像大小上限（单位：MB）
  maxSize: 100
  avatarMaxSize: 5
```

### S3 兼容对象存储

系统基于 AWS SDK v2 实现了标准 S3 协议接入（替代旧版七牛云集成），可对接阿里云 OSS、腾讯云 COS、华为云 OBS、七牛云 S3、MinIO、Cloudflare R2 等任意兼容 S3 协议的对象存储服务。

配置位于后端 `application-dev.yml` / `application-prod.yml`（绑定到 `vip.eladmin.tools.config.AmzS3Config`）：

```yaml
amz:
  s3:
    # 地域（MinIO 等自建服务可按桶区域填写，如 us-east-1）
    region: cn-hangzhou
    # 地域对应的 S3 Endpoint
    endPoint: https://oss-cn-hangzhou.aliyuncs.com
    # 文件访问域名（用于拼接公开访问 URL）
    domain: https://cdn.example.com
    # 访问密钥（生产环境建议通过环境变量注入）
    accessKey: 你的AccessKey
    secretKey: 你的SecretKey
    # 默认存储桶（Bucket）
    defaultBucket: your-bucket
    # 按日期自动分目录格式
    timeformat: yyyy-MM
```

::: tip 公开读与私有读
`S3StorageController.downloadS3Storage` 默认按 `domain + "/" + objectKey` 返回公开访问地址；如果存储桶为私有读，可在业务中改用 `S3StorageService.privateDownload(...)` 从存储桶读取对象流并返回 Base64 编码内容。
:::

## 邮件工具

「系统工具 → 邮件工具」支持在线维护 SMTP 服务器配置与发送测试邮件。

![邮件工具配置](/images/2026/email-config.png)

### 启用步骤

1. 在后端进程环境变量中注入 16 字节 Base64 密钥 `SMTP_CREDENTIAL_KEY`（详见 [SMTP 凭据密钥](/pages/010401/#smtp-凭据密钥)），系统会使用 `SmtpCredentialCipher` 对 SMTP 密码/授权码加密后入库。
2. 登录后台进入「系统工具 → 邮件工具 → 邮箱配置」，填写发件人邮箱、发件人名称、SMTP 密码（或第三方邮箱授权码）、SMTP 地址、加密方式（`SSL` / `STARTTLS` / `NONE`）与端口并保存；默认使用完整发件人邮箱登录 SMTP，如使用 AWS SES 等独立登录账号，可额外填写「SMTP 账号」。
3. 切换到「发送邮件」标签页验证发信是否正常（多收件人支持逗号或分号分隔）；定时任务执行失败时的告警邮件同样复用此配置。

## 支付宝工具

「系统工具 → 支付宝工具」内置支付宝网页支付配置与测试入口（源码位于 `eladmin-modules/eladmin-tools` 的 `AliPayController` / `AliPayServiceImpl`），支持沙箱与正式网关切换：

1. **私钥加密密钥**：应用私钥通过 `AlipayCredentialCipher`（AES-GCM）加密后落库，后端进程需注入 16 字节 Base64 密钥 `ALIPAY_CREDENTIAL_KEY`（未单独设置时默认复用 `SMTP_CREDENTIAL_KEY`）。
2. **网关切换**：沙箱默认使用 `https://openapi-sandbox.dl.alipaydev.com/gateway.do`，正式上线切换为 `https://openapi.alipay.com/gateway.do`。
3. **参数说明**：配置对应的 `APPID`、PKCS8 RSA2 应用私钥、支付宝公钥及异步通知地址（`POST /api/aliPay/notify` 需公网可达）；`sysServiceProviderId`（服务商 PID）仅 ISV 返佣场景选填，普通商户留空即可。
