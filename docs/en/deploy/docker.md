---
title: Container Deployment
---

# Container Deployment

This guide covers both **Docker Compose (Recommended)** and **Step-by-Step `docker run`** deployments. Both approaches share the same directory layout, build artifacts, Dockerfiles, Nginx configs, and isolated Docker bridge network (`eladmin-net`):

- Only Nginx exposes ports `80` / `443` publicly; MariaDB, Redis, and the backend (`8000`) communicate strictly inside the private container network.
- Spring Boot `SERVER_FORWARD_HEADERS_STRATEGY=native` and edge Nginx header sanitization are enabled by default so login rate limiting, per-source lockouts, and `@Limit(LimitType.IP)` observe the real client IP.
- Base images are pinned to stable major versions, with automated initial SQL import, Redis password & AOF persistence, Nginx `100m` upload limit, and CAPTCHA font support included.

## Install Docker & Compose

Install Docker Engine and the Docker Compose plugin on your Linux host (mainland China servers can optionally pass `--mirror Aliyun` to the install script):

```bash
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
docker compose version
```

If pulling official images is slow, configure a registry mirror in `/etc/docker/daemon.json` and reload Docker:

```json
{
  "registry-mirrors": [
    "https://your-registry-mirror"
  ]
}
```

```bash
systemctl daemon-reload && systemctl restart docker
```

## Prepare Workspace, Artifacts & Configs

The examples below use `/home/eladmin` as the unified host deployment root:

```text
/home/eladmin/
├── docker-compose.yml       # Docker Compose manifest (Option 1)
├── .env                     # Shared Compose env vars (chmod 600)
├── eladmin.env              # Backend-only env file (Option 2, chmod 600)
├── app/
│   ├── Dockerfile           # Backend image definition
│   └── eladmin-server.jar   # Packaged backend JAR
├── data/                    # Persistent uploads & avatars (mounted to /home/eladmin)
├── mysql/
│   ├── data/                # MariaDB data directory
│   └── init/
│       └── eladmin.sql      # Initial schema SQL (from sql/eladmin.sql)
├── redis/
│   └── data/                # Redis AOF persistence directory
└── nginx/
    ├── nginx.conf           # Main Nginx configuration
    ├── conf.d/
    │   └── eladmin.conf     # Site & reverse-proxy configuration
    ├── html/
    │   └── dist/            # Built frontend assets (contents of eladmin-web/dist)
    ├── cert/                # HTTPS certificates
    └── logs/                # Nginx logs
```

Create the directory structure on the server:

```bash
mkdir -p /home/eladmin/{app,data,mysql/data,mysql/init,redis/data,nginx/conf.d,nginx/html/dist,nginx/cert,nginx/logs}
```

### Build Backend, Frontend & Prepare SQL

1. **Package the backend**: Run Maven from the root of your chosen repository (JPA or MP), then upload the executable JAR from `eladmin/eladmin-server/target/` to `/home/eladmin/app/eladmin-server.jar` (for JPA v2.9 / MP v1.3 and earlier: `eladmin/eladmin-system/target/`). [Backend Deployment](/en/pages/010401/#backend-deployment)

```bash
mvn -f eladmin/pom.xml -DskipTests package
```

2. **Initial SQL**: Upload `sql/eladmin.sql` from the repository root to `/home/eladmin/mysql/init/eladmin.sql`. If you use Quartz clustering, also place `sql/quartz.sql` in the same directory.

::: tip About the init directory
MariaDB executes scripts under `/docker-entrypoint-initdb.d/` **only on first startup when `/home/eladmin/mysql/data` is empty**. For existing databases, skip auto-initialization and follow [Incremental Database Upgrades](/en/pages/010103/#incremental-upgrades).
:::

3. **Build the frontend**: Frontend builds require **Node.js 20+ (22 LTS recommended) and npm 10+**. For same-origin reverse proxying, ensure `VUE_APP_BASE_API = '/'` in `eladmin-web/.env.production` (WebSocket URLs automatically follow the API origin/protocol without setting `VUE_APP_WS_API`), then build and upload the contents of `eladmin-web/dist/` to `/home/eladmin/nginx/html/dist/`:

```bash
cd eladmin-web
npm install
npm run build:prod
```

### Create the Backend Dockerfile

Create `/home/eladmin/app/Dockerfile` with timezone data and base fonts required by graphical CAPTCHAs, selecting the base image for your branch: [Eclipse Temurin Official Image](https://hub.docker.com/_/eclipse-temurin)

::: code-group

```dockerfile [JDK 17+ (master)]
FROM eclipse-temurin:21-jre-noble

# Install timezone data and base fonts required by EasyCaptcha (add fonts-wqy-zenhei for Chinese CAPTCHAs)
RUN apt-get update \
    && apt-get install -y --no-install-recommends tzdata fontconfig fonts-dejavu-core \
    && ln -snf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && rm -rf /var/lib/apt/lists/*

ENV TZ=Asia/Shanghai \
    JAVA_OPTS="-Xms256m -Xmx512m -Duser.timezone=Asia/Shanghai -Djava.security.egd=file:/dev/./urandom"

WORKDIR /app
COPY eladmin-server.jar /app/app.jar

EXPOSE 8000
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
```

```dockerfile [JDK 8 (jdk8-vue3)]
FROM eclipse-temurin:8-jre-noble

# Install timezone data and base fonts required by EasyCaptcha (add fonts-wqy-zenhei for Chinese CAPTCHAs)
RUN apt-get update \
    && apt-get install -y --no-install-recommends tzdata fontconfig fonts-dejavu-core \
    && ln -snf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && rm -rf /var/lib/apt/lists/*

ENV TZ=Asia/Shanghai \
    JAVA_OPTS="-Xms256m -Xmx512m -Duser.timezone=Asia/Shanghai -Djava.security.egd=file:/dev/./urandom"

WORKDIR /app
COPY eladmin-server.jar /app/app.jar

EXPOSE 8000
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
```

:::

### Configure Environment Variables & Secrets

Generate strong random keys on the host and persist them securely (all instances and future restarts must use the same keys): [Production JWT Secret](/en/pages/010401/#production-jwt-secret) · [SMTP Credential Key](/en/pages/010401/#smtp-credential-key)

```bash
# Generate JWT secret (64 bytes when Base64-decoded)
openssl rand -base64 64 | tr -d '\n'; echo

# Generate 16-byte Base64 credential encryption key if using Email or Alipay tools
openssl rand -base64 16
```

Create `/home/eladmin/.env` and restrict its permissions (avoid `$` in passwords, or escape it as `$$` for Compose interpolation):

```text
# Database (default DB_NAME: eladmin for JPA; use eladmin-mp for MP if preferred)
MARIADB_ROOT_PASSWORD=<strong-root-password>
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=<strong-db-password>
# JPA with MariaDB 10.6+ (including mariadb:11.4 below) only; not needed for MP
# SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect

# Redis (default REDIS_DB: 0 for JPA, 1 for MP)
REDIS_DB=0
REDIS_PWD=<strong-redis-password>

# JWT signing secret (required, >= 64 bytes when Base64-decoded)
JWT_BASE64_SECRET=<generated-jwt-secret>

# Mask sensitive host/Redis info in monitor views (keep true in production)
MONITOR_MASK_SENSITIVE=true

# Optional keys: keep commented out if unused; do not inject empty values that override defaults
# SMTP_CREDENTIAL_KEY=<16-byte-base64-key>
# ALIPAY_CREDENTIAL_KEY=<16-byte-base64-key>
# RSA_PRIVATE_KEY=<2048-bit-rsa-private-key-matching-frontend-public-key>
```

```bash
chmod 600 /home/eladmin/.env
```

### Configure Nginx

Create `/home/eladmin/nginx/nginx.conf` before starting Nginx (otherwise Docker creates an empty directory at that path and Nginx will fail to start):

```nginx
user  nginx;
worker_processes  auto;

error_log  /var/log/nginx/error.log warn;
pid        /var/run/nginx.pid;

events {
    worker_connections  1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile        on;
    keepalive_timeout  65;
    # Match backend file.maxSize default (100M) to avoid HTTP 413 on uploads
    client_max_body_size 100m;

    gzip on;
    gzip_min_length 1k;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;

    include /etc/nginx/conf.d/*.conf;
}
```

Create `/home/eladmin/nginx/conf.d/eladmin.conf` proxying to the private network service `eladmin:8000`:

```nginx
server {
    listen 80;
    server_name your-domain-or-public-ip;
    index index.html;
    root /usr/share/nginx/html/dist;

    # SPA History mode fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API, auth endpoints, avatars, and uploaded files
    location ~ ^/(api|auth|avatar|file)/ {
        proxy_pass http://eladmin:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        # Overwrite with $remote_addr when directly facing clients; behind a CDN use $proxy_add_x_forwarded_for with set_real_ip_from
        proxy_set_header X-Forwarded-For $remote_addr;
    }

    # WebSocket (real-time notifications)
    location ^~ /webSocket {
        proxy_pass http://eladmin:8000/webSocket;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_connect_timeout 60s;
        proxy_read_timeout 86400s;
        proxy_send_timeout 60s;
    }
}
```

::: warning Real Client IP Behind Reverse Proxies
Login rate limits, per-source lockouts, and `@Limit(limitType = LimitType.IP)` rely on `request.getRemoteAddr()`. Because Nginx and the backend share the private `eladmin-net` bridge (trusted by Tomcat by default), both options below inject `SERVER_FORWARD_HEADERS_STRATEGY=native`. If you place a CDN or external load balancer in front of Nginx, configure `set_real_ip_from` or trusted proxy patterns as documented in [Locks & Security](/en/pages/010216/).
:::

## Option 1: Docker Compose (Recommended)

Create `/home/eladmin/docker-compose.yml`. Each service receives only the environment variables it needs, and the backend waits until MariaDB and Redis pass their health checks:

```yaml
services:
  mariadb:
    image: mariadb:11.4
    restart: always
    command:
      - --character-set-server=utf8mb4
      - --collation-server=utf8mb4_general_ci
    environment:
      TZ: Asia/Shanghai
      MARIADB_ROOT_PASSWORD: ${MARIADB_ROOT_PASSWORD}
      MARIADB_DATABASE: ${DB_NAME}
      MARIADB_USER: ${DB_USER}
      MARIADB_PASSWORD: ${DB_PWD}
    volumes:
      - ./mysql/data:/var/lib/mysql
      - ./mysql/init:/docker-entrypoint-initdb.d:ro
    # Uncomment only for local host maintenance via loopback
    # ports:
    #   - "127.0.0.1:3306:3306"
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 30s
    networks:
      - eladmin-net

  redis:
    image: redis:7-alpine
    restart: always
    command: ["redis-server", "--appendonly", "yes", "--requirepass", "${REDIS_PWD}"]
    environment:
      TZ: Asia/Shanghai
      REDIS_PWD: ${REDIS_PWD}
    volumes:
      - ./redis/data:/data
    healthcheck:
      test: ["CMD-SHELL", "REDISCLI_AUTH=\"$$REDIS_PWD\" redis-cli ping | grep -q PONG"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - eladmin-net

  eladmin:
    build:
      context: ./app
      dockerfile: Dockerfile
    image: eladmin:latest
    restart: always
    depends_on:
      mariadb:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      TZ: Asia/Shanghai
      SPRING_PROFILES_ACTIVE: prod
      SERVER_FORWARD_HEADERS_STRATEGY: native
      DB_HOST: mariadb
      DB_PORT: 3306
      DB_NAME: ${DB_NAME}
      DB_USER: ${DB_USER}
      DB_PWD: ${DB_PWD}
      # Uncomment for JPA with MariaDB 10.6+ after enabling it in .env
      # SPRING_JPA_DATABASE_PLATFORM: ${SPRING_JPA_DATABASE_PLATFORM}
      REDIS_HOST: redis
      REDIS_PORT: 6379
      REDIS_DB: ${REDIS_DB:-0}
      REDIS_PWD: ${REDIS_PWD}
      JWT_BASE64_SECRET: ${JWT_BASE64_SECRET}
      MONITOR_MASK_SENSITIVE: ${MONITOR_MASK_SENSITIVE:-true}
      # Uncomment after setting the matching variable in .env
      # SMTP_CREDENTIAL_KEY: ${SMTP_CREDENTIAL_KEY}
      # ALIPAY_CREDENTIAL_KEY: ${ALIPAY_CREDENTIAL_KEY}
      # RSA_PRIVATE_KEY: ${RSA_PRIVATE_KEY}
    volumes:
      - ./data:/home/eladmin
    networks:
      - eladmin-net

  nginx:
    image: nginx:1.27-alpine
    restart: always
    depends_on:
      - eladmin
    environment:
      TZ: Asia/Shanghai
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./nginx/html/dist:/usr/share/nginx/html/dist:ro
      - ./nginx/cert:/etc/nginx/cert:ro
      - ./nginx/logs:/var/log/nginx
    networks:
      - eladmin-net

networks:
  eladmin-net:
    driver: bridge
```

### Start & Verify

```bash
cd /home/eladmin
docker compose up -d --build
```

Check container status, backend logs, and Nginx configuration:

```bash
docker compose ps
docker compose logs -f eladmin
docker compose exec nginx nginx -t
```

### Updating & Maintenance

```bash
# 1. Update backend: replace /home/eladmin/app/eladmin-server.jar, then rebuild and restart eladmin
cd /home/eladmin
docker compose up -d --build --no-deps eladmin

# 2. Update frontend: overwrite /home/eladmin/nginx/html/dist/ directly (no container restart needed)

# 3. Reload Nginx after config changes
docker compose exec nginx nginx -t && docker compose exec nginx nginx -s reload

# 4. Stop and remove containers (mounted volumes are preserved)
docker compose down
```

## Option 2: Step-by-Step `docker run`

If you prefer managing containers individually without Compose, reuse the exact same `/home/eladmin/` workspace, artifacts, `Dockerfile`, and Nginx configuration prepared above.

### 1. Create the Bridge Network

```bash
docker network create eladmin-net
```

### 2. Start MariaDB & Redis

Start MariaDB (automatically creates the `eladmin` database/user and imports `/home/eladmin/mysql/init/eladmin.sql` on first run):

```bash
docker run -d \
  --name mariadb \
  --network eladmin-net \
  --restart always \
  -e TZ=Asia/Shanghai \
  -e MARIADB_ROOT_PASSWORD='<strong-root-password>' \
  -e MARIADB_DATABASE=eladmin \
  -e MARIADB_USER=eladmin \
  -e MARIADB_PASSWORD='<strong-db-password>' \
  -v /home/eladmin/mysql/data:/var/lib/mysql \
  -v /home/eladmin/mysql/init:/docker-entrypoint-initdb.d:ro \
  mariadb:11.4 \
  --character-set-server=utf8mb4 --collation-server=utf8mb4_general_ci
```

Start Redis with password authentication and AOF persistence:

```bash
docker run -d \
  --name redis \
  --network eladmin-net \
  --restart always \
  -e TZ=Asia/Shanghai \
  -v /home/eladmin/redis/data:/data \
  redis:7-alpine \
  redis-server --appendonly yes --requirepass '<strong-redis-password>'
```

::: tip Local maintenance access
Ports `3306` and `6379` are intentionally not published publicly. If you need local access over an SSH tunnel, bind loopback only with `-p 127.0.0.1:3306:3306` or `-p 127.0.0.1:6379:6379`.
:::

### 3. Build & Start the Java Container

Create a dedicated backend env file `/home/eladmin/eladmin.env` (excluding the MariaDB root password) and restrict its permissions:

```text
SPRING_PROFILES_ACTIVE=prod
SERVER_FORWARD_HEADERS_STRATEGY=native
DB_HOST=mariadb
DB_PORT=3306
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=<strong-db-password>
# JPA with MariaDB 10.6+ only
# SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.MariaDBDialect
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0
REDIS_PWD=<strong-redis-password>
JWT_BASE64_SECRET=<generated-jwt-secret>
MONITOR_MASK_SENSITIVE=true
# Uncomment only when needed; do not pass empty values
# SMTP_CREDENTIAL_KEY=<16-byte-base64-key>
# ALIPAY_CREDENTIAL_KEY=<16-byte-base64-key>
# RSA_PRIVATE_KEY=<2048-bit-rsa-private-key>
```

```bash
chmod 600 /home/eladmin/eladmin.env
```

Once MariaDB finishes initializing (check with `docker logs mariadb`), build the image and start the backend container:

```bash
docker build -t eladmin:latest /home/eladmin/app

docker run -d \
  --name eladmin \
  --network eladmin-net \
  --restart always \
  --env-file /home/eladmin/eladmin.env \
  -v /home/eladmin/data:/home/eladmin \
  eladmin:latest
```

### 4. Start & Verify Nginx

```bash
docker run -d \
  --name nginx \
  --network eladmin-net \
  --restart always \
  -p 80:80 -p 443:443 \
  -e TZ=Asia/Shanghai \
  -v /home/eladmin/nginx/nginx.conf:/etc/nginx/nginx.conf:ro \
  -v /home/eladmin/nginx/conf.d:/etc/nginx/conf.d:ro \
  -v /home/eladmin/nginx/html/dist:/usr/share/nginx/html/dist:ro \
  -v /home/eladmin/nginx/cert:/etc/nginx/cert:ro \
  -v /home/eladmin/nginx/logs:/var/log/nginx \
  nginx:1.27-alpine
```

Verify logs and Nginx syntax:

```bash
docker logs -f eladmin
docker exec nginx nginx -t && docker exec nginx nginx -s reload
```

## HTTPS & Mobile Deployment

- **Enable HTTPS**: Place your certificate files (e.g., `fullchain.pem` and `privkey.pem`) in `/home/eladmin/nginx/cert/`, add a `listen 443 ssl;` server block referencing `/etc/nginx/cert/` in `eladmin.conf`, then run `nginx -t` and `nginx -s reload`.
- **Mobile Deployment**: To also deploy `eladmin-app` (H5 subpath proxy, WeChat Mini Program, and App builds), see [Mobile Build & Deployment](/en/pages/050104/). For non-container deployment, see [Standard Deployment](/en/pages/010401/).
