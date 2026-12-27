---
title: Storage & Email
---

# Storage & Email

Unlike the monolith editions (which store local files on disk and SMTP settings in the database), `eladmin-cloud` keeps services stateless across replicas: **object storage uses S3-compatible protocols** (MinIO / RustFS / Aliyun OSS / Tencent COS / AWS S3), and **both S3 and SMTP credentials are managed in Nacos**.

## 1. Object Storage (`eladmin-storage`)

### Public vs. Private Buckets

- **Public bucket (`public-bucket`, default `eladmin-public`)**: stores user avatars and rich-text images served via direct URLs; requires an **anonymous read (public download)** policy.
- **Private bucket (`private-bucket`, default `eladmin-private`)**: stores protected files uploaded from the Object Storage module; stays private and is accessed through streaming download (`/api/storage/file/{id}`) or presigned URLs (`/api/storage/presign/{id}`).

> Running without `eladmin-storage` does not affect login, RBAC, dicts, logs, or monitoring—only the Object Storage page and avatar uploads will report the storage service as unavailable.

### Local MinIO Setup (Pick One)

#### Option A: Docker Compose (Recommended)

`docker/docker-compose.yml` includes `minio` and `minio-init`, which automatically creates `eladmin-public` (anonymous download enabled) and `eladmin-private`:

```bash
cd docker
docker compose up -d minio minio-init
```

- MinIO API: `http://127.0.0.1:9000`
- MinIO Console: `http://127.0.0.1:9001` (`eladmin` / `eladmin123`)

#### Option B: Standalone MinIO

1. Create `eladmin-public` and `eladmin-private` under **Buckets** (auto-creation on upload still needs manual public-read setup).
2. Set `eladmin-public` → **Access Policy** to **Public (download)** so avatars and images load directly in browsers.
3. Generate an Access Key and place it in Nacos `eladmin-storage.yml`.

### `eladmin-storage.yml` Reference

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

Provider parameter comparison:

| Provider | Example `endpoint` | `domain` (Public URL Base) | `path-style-access` |
| --- | --- | --- | :---: |
| Local MinIO | `http://127.0.0.1:9000` | `http://127.0.0.1:9000` (or reverse proxy domain) | `true` |
| Aliyun OSS | `https://oss-cn-hangzhou.aliyuncs.com` | Custom CDN or bucket domain | `false` |
| Tencent COS | `https://cos.ap-guangzhou.myqcloud.com` | Custom CDN or bucket domain | `false` |
| AWS S3 | `https://s3.us-east-1.amazonaws.com` | CloudFront or bucket domain | `false` |

> Restart `eladmin-storage` after editing `eladmin-storage.yml` to rebuild the S3 client. If `domain` is blank, public URLs fall back to `endpoint`.

## 2. Email Service (SMTP)

`eladmin-system` sends emails via Spring Boot `spring-boot-starter-mail` (for email verification codes, Email Tool testing, and Quartz job failure alerts), configured in Nacos `eladmin-system.yml`:

### SSL Mode (Port 465)

```yaml
spring:
  mail:
    host: smtp.qq.com
    port: 465
    username: your-account@qq.com
    password: <smtp-authorization-code>
    default-encoding: UTF-8
    properties:
      mail.smtp.auth: true
      mail.smtp.ssl.enable: true

eladmin:
  mail:
    from: your-account@qq.com
    from-name: ELADMIN Cloud
```

### STARTTLS Mode (Port 587)

```yaml
spring:
  mail:
    host: smtp.office365.com
    port: 587
    username: your-account@example.com
    password: <app-password>
    default-encoding: UTF-8
    properties:
      mail.smtp.auth: true
      mail.smtp.starttls.enable: true
      mail.smtp.starttls.required: true
```

### Verification

1. Publish changes to `eladmin-system.yml` in Nacos and restart `eladmin-system`.
2. Open **System Tools → Email** in the admin UI to verify configuration status and send a test email.
3. On cloud VMs, ensure outbound ports `465` / `587` are open in security groups (port `25` is blocked by most cloud providers).

[Quick Start](/en/pages/070101/) · [Nacos Setup](/en/pages/070102/) · [Architecture & Development](/en/pages/070103/) · [Deployment & Troubleshooting](/en/pages/070105/)
