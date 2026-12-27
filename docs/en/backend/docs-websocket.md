---
title: API Docs & Push
---

# API Docs & Push

## Knife4j / OpenAPI 3 API Documentation

The backend integrates **OpenAPI 3 (springdoc-openapi)** with the enhanced **Knife4j 5** UI, configured in `eladmin-common` at `vip.eladmin.common.config.web.SwaggerConfig`:

- **URL**: After starting the backend locally, open `http://localhost:8000/doc.html` (or view it embedded via **System Tools → API Docs**).
- **Toggle**: Controlled by `swagger.enabled`, which toggles both `springdoc.*` and `knife4j.enable` (`true` in development; **keep `false` in production**).
- **Automatic auth wiring**: `SwaggerConfig` scans endpoints annotated with `@AnonymousAccess` as public and attaches the `Authorization` header definition to all remaining protected endpoints.

### 1. Annotating Controllers & Entities

::: code-group

```java [JDK 17+ (OpenAPI 3)]
@RestController
@RequiredArgsConstructor
@Tag(name = "System: Job Management")
@RequestMapping("/api/job")
public class JobController {

    @Operation(summary = "Query jobs")
    @GetMapping
    @PreAuthorize("@el.check('job:list')")
    public ResponseEntity<PageResult<JobDto>> queryJob(JobQueryCriteria criteria, Pageable pageable) {
        return new ResponseEntity<>(jobService.queryAll(criteria, pageable), HttpStatus.OK);
    }
}
```

```java [JDK 8 (Swagger 2)]
@RestController
@RequiredArgsConstructor
@Api(tags = "System: Job Management")
@RequestMapping("/api/job")
public class JobController {

    @ApiOperation("Query jobs")
    @GetMapping
    @PreAuthorize("@el.check('job:list')")
    public ResponseEntity<PageResult<JobDto>> queryJob(JobQueryCriteria criteria, Pageable pageable) {
        return new ResponseEntity<>(jobService.queryAll(criteria, pageable), HttpStatus.OK);
    }
}
```

:::

Document entity/DTO fields with schema annotations, and set `hidden = true` on internal audit fields you do not want exposed in request-body docs:

::: code-group

```java [JDK 17+ (OpenAPI 3)]
@Schema(description = "Job name")
private String name;

@Schema(description = "Created time", hidden = true)
private Timestamp createTime;
```

```java [JDK 8 (Swagger 2)]
@ApiModelProperty(value = "Job name", required = true)
private String name;

@ApiModelProperty(value = "Created time", hidden = true)
private Timestamp createTime;
```

:::

### 2. Testing with a Token in Knife4j

1. Call `POST /auth/login` (or copy the header from the browser) to obtain the full `Bearer <token>`.
2. Open **Document Management → Global Parameters** in Knife4j's left sidebar and add a `header` parameter named `Authorization` with value `Bearer <your-token>`.
3. Subsequent requests to protected endpoints will include the authentication header automatically.

## WebSocket Real-Time Push

In `eladmin-common`, `vip.eladmin.common.config.web.WebSocketConfig` registers `ServerEndpointExporter`, and `vip.eladmin.common.websocket.WebSocketServer` provides a ready-to-use general-purpose push endpoint.

### 1. Endpoint & Message Model

- **Path**: `@ServerEndpoint("/webSocket/{sid}")`, where `sid` identifies a client or business channel (e.g., the notification center uses `notice`).
- **Server-trusted identity binding**: After signing in, request a one-time ticket via `POST /auth/websocket-ticket?channel=notice`. When the handshake consumes the ticket, the server binds the connection to the authenticated session and user ID.
- **Heartbeat**: When a client sends the text `ping` (case-insensitive), the server replies only to that session with `{"msg":"pong","msgType":"CONNECT"}`. Client messages must never trigger broadcasts.
- **Message payload (`SocketMsg`)**: Contains `msg` (title or text prompt), `msgType` (`MsgType` enum: `CONNECT` / `CLOSE` / `INFO` / `ERROR` / `NOTICE`), and an optional `data` payload.

### 2. Pushing Messages from the Backend

Call the static push helpers from any service or post-commit callback (`afterCommit`):

```java
import vip.eladmin.common.websocket.MsgType;
import vip.eladmin.common.websocket.SocketMsg;
import vip.eladmin.common.websocket.WebSocketServer;

// 1) Broadcast to all authenticated online clients
WebSocketServer.sendToAll(new SocketMsg("System upgrade notice", MsgType.NOTICE, payload));

// 2) Target specific users by server-bound user ID (recommended for inbox/approval alerts)
WebSocketServer.sendToUserIds(new SocketMsg("You have a new pending task", MsgType.NOTICE, payload), targetUserIds);

// 3) Target a specific channel sid (e.g., offline/async log stream)
WebSocketServer.sendInfo(new SocketMsg("Task completed: 120 records processed", MsgType.INFO), sid);
```

### 3. Built-In Example: Notices & Inbox

Starting with JPA `v3.1` / MP `v2.1`, ELADMIN ships a built-in **Notices / Inbox** module powered by this WebSocket layer:

- **Admin management**: **System Management → Notices** (`sys_notice`, permissions `notice:list/add/edit/del/publish`) supports rich-text editing and preview via `WangEditor`, broadcast announcements or targeted user messages, and draft / published / revoked lifecycle transitions.
- **Rich-text XSS sanitization & summaries**: Before saving, `SysNoticeServiceImpl` strips dangerous scripts/event handlers and extracts a plain-text summary with `HtmlUtil` prior to pushing. On the frontend, previews and detail dialogs pass HTML through `src/utils/sanitizeHtml.js` (a native `DOMParser` allowlist sanitizer) before rendering.
- **Hybrid read-state storage**: `sys_notice_user` combines lazy inserts (for broadcast notices) with eager writes at publish time (for targeted users). Republishing recalculates recipients and unread status, while admins can inspect historical rounds in the read-receipt details.
- **Real-time notification center**: The top navbar includes `NoticeBell`, which maintains the `/webSocket/notice?ticket=...` connection with 30s heartbeats and backoff reconnects. Publishing or revoking a notice pushes `MsgType.NOTICE` after transaction commit to show a live toast and refresh the unread badge.

### 4. Connecting from the Frontend

By default, the WebSocket URL is derived from `VUE_APP_BASE_API` and the current page origin. For a dedicated push domain, set `VUE_APP_WS_API`. On every connect or reconnect, request a fresh 30-second one-time ticket using standard HTTP header authentication first:

```js
import request from '@/utils/request'

async function connectNoticeSocket(wsBaseUrl) {
  const { ticket } = await request({
    url: 'auth/websocket-ticket',
    method: 'post',
    params: { channel: 'notice' }
  })
  return new WebSocket(`${wsBaseUrl}/webSocket/notice?ticket=${encodeURIComponent(ticket)}`)
}
```

::: warning Production Deployment & Security
1. When reverse-proxying WebSocket behind Nginx, configure `proxy_http_version 1.1;`, `Upgrade`, and `Connection "upgrade"` headers inside `location /webSocket`.
2. Logging out or force-kicking a user closes matching connections on the local node; other nodes verify the online session on the next heartbeat or send and close stale connections. Cross-node broadcasting still requires Redis Pub/Sub or a message queue.
:::
