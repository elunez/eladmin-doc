---
title: Storage & Email
---

# Storage & Email

## File Storage

**System Tools → Storage Management** supports both **local storage** and **S3-compatible object storage**. The backend implementation lives in `eladmin-modules/eladmin-tools`.

![Storage Management](/images/2026/storage-manage.png)

### Local Storage

Files are stored under the OS-specific paths configured under `file` in `application-dev.yml` / `application-prod.yml`. Both uploads and deletions validate normalized paths against the configured directory boundary to prevent path traversal:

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
  # Max file and avatar size (in MB)
  maxSize: 100
  avatarMaxSize: 5
```

### S3-Compatible Object Storage

Built on AWS SDK v2 using the standard S3 protocol (replacing the legacy Qiniu integration), this works with Alibaba Cloud OSS, Tencent Cloud COS, Huawei Cloud OBS, Qiniu S3, MinIO, Cloudflare R2, and any other S3-compatible provider.

Configure it in `application-dev.yml` / `application-prod.yml` (bound to `vip.eladmin.tools.config.AmzS3Config`):

```yaml
amz:
  s3:
    # Region (for self-hosted services like MinIO, match the bucket region, e.g., us-east-1)
    region: cn-hangzhou
    # S3 endpoint for the region
    endPoint: https://oss-cn-hangzhou.aliyuncs.com
    # Public access domain (used to build download URLs)
    domain: https://cdn.example.com
    # Access credentials (inject via environment variables in production)
    accessKey: your-access-key
    secretKey: your-secret-key
    # Default bucket
    defaultBucket: your-bucket
    # Date-based subdirectory format
    timeformat: yyyy-MM
```

::: tip Public vs. Private Buckets
`S3StorageController.downloadS3Storage` returns the public URL `domain + "/" + objectKey` by default. For private-read buckets, call `S3StorageService.privateDownload(...)` in your business code to stream the object from the bucket and return its Base64-encoded content.
:::

## Email Tool

**System Tools → Email Tool** lets you manage SMTP server settings online and send test emails.

![Email tool configuration](/images/2026/email-config.png)

### Setup Steps

1. Inject a 16-byte Base64 environment variable `SMTP_CREDENTIAL_KEY` into the backend process (see [SMTP Credential Key](/en/pages/010401/#smtp-credential-key)). `SmtpCredentialCipher` encrypts the SMTP password/authorization code with this key before saving it to the database.
2. Go to **System Tools → Email Tool → Email Config** and fill in the sender address, sender name, SMTP password (or third-party authorization code), SMTP host, encryption mode (`SSL` / `STARTTLS` / `NONE`), and port, then save. By default, the full sender email is used as the SMTP login; if your provider uses a separate login (such as AWS SES), fill in **SMTP Account** as well.
3. Switch to the **Send Email** tab to verify delivery (separate multiple recipients with commas or semicolons). Scheduled-job failure alerts also reuse this configuration.

## Alipay Tool

**System Tools → Alipay Tool** provides built-in Alipay web payment configuration and testing (implemented by `AliPayController` / `AliPayServiceImpl` in `eladmin-modules/eladmin-tools`), supporting both sandbox and production gateways:

1. **Private key encryption**: The app private key is encrypted with AES-GCM via `AlipayCredentialCipher` before storage. Inject the 16-byte Base64 key `ALIPAY_CREDENTIAL_KEY` into the backend process (falls back to `SMTP_CREDENTIAL_KEY` when unset).
2. **Gateway URL**: Defaults to `https://openapi-sandbox.dl.alipaydev.com/gateway.do` for sandbox; switch to `https://openapi.alipay.com/gateway.do` for production.
3. **Parameters**: Configure `APPID`, the PKCS8 RSA2 app private key, Alipay's public key, and the async callback URL (`POST /api/aliPay/notify` must be publicly reachable). `sysServiceProviderId` (service provider PID) is optional for ISV rebate scenarios; regular merchants can leave it blank.
