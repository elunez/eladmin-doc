---
title: Container Deployment
---

# Container Deployment

If you are already comfortable with Docker, containerized deployment is simpler and easier to manage.

The examples below use `/home` as the working directory and store all mounted Docker volumes there.

### Install Docker

```bash
curl -fsSL https://get.docker.com | bash -s docker --mirror Aliyun && systemctl start docker && systemctl enable docker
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

### Install MySQL & Redis

This example uses the `mariadb` image and mounts database files to `/home/mysql/` on the host:

```bash
docker run -v /home/mysql/:/var/lib/mysql \
-p 3306:3306 -e MYSQL_ROOT_PASSWORD=123456 \
--privileged=true --restart=always --name mariadb -d mariadb
```

Install Redis:

```bash
docker run -itd --name redis --restart=always -p 6379:6379 redis
```

### Build & Run the Java Container

Package the backend from the root of your chosen repository, copy the executable JAR from `eladmin/eladmin-server/target/` into your server's build directory, and rename it to `eladmin-server.jar` (for JPA v2.9 / MP v1.3 and earlier: `eladmin/eladmin-system/target/`, named `eladmin-system.jar`). [Backend Packaging & Production Secrets](/en/pages/010401/#backend-deployment)

#### Build the Image

Create a `Dockerfile` alongside the JAR using a Java 8 runtime. [Eclipse Temurin Official Image](https://hub.docker.com/_/eclipse-temurin)

```dockerfile
FROM eclipse-temurin:8-jre-noble
COPY eladmin-server.jar /app.jar
ENV TZ=Asia/Shanghai
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

```bash
docker build -t eladmin .
```

#### Start the Java Container

Save your deployment environment variables to `/etc/eladmin/eladmin.env` on the host and restrict its file permissions. Below is an example file—ensure the database and Redis hosts are reachable from inside the Java container, and match `DB_NAME` to your initialized database.

```text
SPRING_PROFILES_ACTIVE=prod
DB_HOST=172.17.0.1
DB_PORT=3306
DB_NAME=eladmin
DB_USER=eladmin
DB_PWD=<database-password>
REDIS_HOST=172.17.0.1
REDIS_PORT=6379
JWT_BASE64_SECRET=<saved-base64-secret>
# Required when email features are enabled
SMTP_CREDENTIAL_KEY=<saved-smtp-key>
```

If Redis requires authentication, also set `REDIS_PWD`. Keep the production JWT secret on the host and inject it at runtime. [Production JWT Secret](/en/pages/010401/#production-jwt-secret)

When using email features, define `SMTP_CREDENTIAL_KEY` in the same env file. After upgrading, re-save your password or authorization code in Email Management. [SMTP Credential Key](/en/pages/010401/#smtp-credential-key)

```bash
docker run -d \
  --name eladmin --restart always \
  -p 8000:8000 \
  --env-file /etc/eladmin/eladmin.env \
  -v /home/data/:/home/eladmin/ \
  eladmin
```

### Install & Configure the Nginx Container

#### Install Nginx

::: tip
- `/home/nginx/conf.d` — site configuration files
- `/home/nginx/cert` — HTTPS certificates
- `/home/nginx/html` — static web files
- `/home/nginx/logs` — Nginx logs
:::

Create `/home/nginx/nginx.conf` first; otherwise starting the Nginx container will fail:

```nginx
user  nginx;
worker_processes  1;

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

#    access_log  /var/log/nginx/access.log  main;

    sendfile        on;
    #tcp_nopush     on;

    keepalive_timeout  65;

    include /etc/nginx/conf.d/*.conf;
}
```

Then start Nginx:

```bash
docker run -d \
--name nginx --restart always \
-p 80:80 -p 443:443 \
-e "TZ=Asia/Shanghai" \
-v /home/nginx/nginx.conf:/etc/nginx/nginx.conf \
-v /home/nginx/conf.d:/etc/nginx/conf.d \
-v /home/nginx/logs:/var/log/nginx \
-v /home/nginx/cert:/etc/nginx/cert \
-v /home/nginx/html:/usr/share/nginx/html \
nginx:alpine
```

#### Configure Nginx

Nginx reverse-proxies requests to the backend service. For container-to-host communication, use the Docker bridge IP `172.17.0.1`.

Create `/home/nginx/conf.d/eladmin.conf`:

```nginx
server
    {
        listen 80;
        server_name your-domain-or-public-ip;
        index index.html;
        root  /usr/share/nginx/html/eladmin/dist;  # Uploaded dist path

        # Avoid 404 errors on SPA route refresh
        location / {
          try_files $uri $uri/ @router;
          index  index.html;
        }

        location @router {
          rewrite ^.*$ /index.html last;
        }

        # Backend API
        location /api {
          proxy_pass http://172.17.0.1:8000;
          proxy_set_header X-Forwarded-Proto $scheme;
          proxy_set_header X-Forwarded-Port $server_port;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_set_header Upgrade $http_upgrade;
          proxy_set_header Connection "upgrade";
        }

        # Auth endpoints
        location /auth {
          proxy_pass http://172.17.0.1:8000;
          proxy_set_header X-Forwarded-Proto $scheme;
          proxy_set_header X-Forwarded-Port $server_port;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_set_header Upgrade $http_upgrade;
          proxy_set_header Connection "upgrade";
        }

        # WebSocket service
        location /webSocket {
          proxy_redirect off;
          proxy_pass http://172.17.0.1:8000/webSocket;
          proxy_http_version 1.1;
          proxy_set_header Upgrade $http_upgrade;
          proxy_set_header Connection "upgrade";
          proxy_set_header Host $http_host;
          proxy_set_header X-Real-IP $remote_addr;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_connect_timeout 60s;
          proxy_read_timeout 86400s;
          proxy_send_timeout 60s;
        }

        # Avatars
        location /avatar {
          proxy_pass http://172.17.0.1:8000;
        }

        # Uploaded files
        location /file {
          proxy_pass http://172.17.0.1:8000;
        }
    }
```

Note: `/usr/share/nginx/html/eladmin/dist` inside the container maps to `/home/nginx/html/eladmin/dist` on the host, so upload files to the host path.

### Build & Upload the Frontend

When Nginx proxies `/api`, `/auth`, and other routes under the same domain, set `VUE_APP_BASE_API` to `'/'` in `eladmin-web/.env.production`, then run from the repository root:

```bash
cd eladmin-web
npm install
npm run build:prod
```

Upload the generated `eladmin-web/dist/` directory to `/home/nginx/html/eladmin/dist/` on the host. After updating Nginx config, test and reload it:

```bash
docker exec nginx nginx -t
docker exec nginx nginx -s reload
```
