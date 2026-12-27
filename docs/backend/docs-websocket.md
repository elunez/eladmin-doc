---
title: 接口文档与推送
---

# 接口文档与推送

## 一、Knife4j / OpenAPI 3 接口文档

后端集成了 **OpenAPI 3（springdoc-openapi）** 与增强 UI **Knife4j 5**，配置类位于 `eladmin-common` 模块的 `vip.eladmin.common.config.web.SwaggerConfig`：

- **访问地址**：本地启动后端后打开 `http://localhost:8000/doc.html`（或通过后台菜单「系统工具 → 接口文档」内嵌查看）；
- **环境开关**：由 `swagger.enabled` 统一联动 `springdoc.*` 与 `knife4j.enable`（开发环境 `true`，**生产环境建议保持 `false`**）；
- **自动鉴权适配**：`SwaggerConfig` 会扫描 `@AnonymousAccess` 放行接口，其余受保护接口自动关联 `Authorization` 请求头定义。

### 1. 在 Controller 与实体中编写文档注解

::: code-group

```java [JDK 17+ (OpenAPI 3)]
@RestController
@RequiredArgsConstructor
@Tag(name = "系统：岗位管理")
@RequestMapping("/api/job")
public class JobController {

    @Operation(summary = "查询岗位")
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
@Api(tags = "系统：岗位管理")
@RequestMapping("/api/job")
public class JobController {

    @ApiOperation("查询岗位")
    @GetMapping
    @PreAuthorize("@el.check('job:list')")
    public ResponseEntity<PageResult<JobDto>> queryJob(JobQueryCriteria criteria, Pageable pageable) {
        return new ResponseEntity<>(jobService.queryAll(criteria, pageable), HttpStatus.OK);
    }
}
```

:::

实体/DTO 字段通过注解标注中文说明，不希望出现在请求体文档中的内部审计字段可加上 `hidden = true`：

::: code-group

```java [JDK 17+ (OpenAPI 3)]
@Schema(description = "岗位名称")
private String name;

@Schema(description = "创建时间", hidden = true)
private Timestamp createTime;
```

```java [JDK 8 (Swagger 2)]
@ApiModelProperty(value = "岗位名称", required = true)
private String name;

@ApiModelProperty(value = "创建时间", hidden = true)
private Timestamp createTime;
```

:::

### 2. 在 Knife4j 中携带 Token 调试

1. 先调用 `POST /auth/login`（或从浏览器前端请求头复制）获取完整的 `Bearer <token>`；
2. 打开 Knife4j 左侧菜单 **文档管理 → 全局参数设置**，新增一个 `header` 参数：参数名填 `Authorization`，参数值填 `Bearer <你的token>`；
3. 之后调试所有受保护接口都会自动带上认证头。

## 二、WebSocket 实时推送

后端在 `eladmin-common` 中通过 `vip.eladmin.common.config.web.WebSocketConfig` 注册了 `ServerEndpointExporter`，并在 `vip.eladmin.common.websocket.WebSocketServer` 中提供了现成的通用服务端推送端点。

### 1. 端点与消息模型

- **连接路径**：`@ServerEndpoint("/webSocket/{sid}")`，其中 `sid` 用于区分客户端或业务通道（如消息中心固定使用 `notice`）；
- **服务端可信身份绑定**：登录后通过 `POST /auth/websocket-ticket?channel=notice` 申请一次性凭据。握手消费凭据后，服务端将连接绑定到实际登录会话和用户 ID；
- **心跳保活**：客户端发送文本 `ping`（忽略大小写）时，服务端仅向当前会话回复 `{"msg":"pong","msgType":"CONNECT"}`，严禁客户端消息触发广播；
- **消息对象（`SocketMsg`）**：包含 `msg`（文本标题或提示）、`msgType`（枚举 `MsgType`：`CONNECT` / `CLOSE` / `INFO` / `ERROR` / `NOTICE`）与可选 `data`（业务扩展载荷）。

### 2. 后端主动推送消息

在任意业务 Service 或事务提交后回调（`afterCommit`）中调用静态推送方法：

```java
import vip.eladmin.common.websocket.MsgType;
import vip.eladmin.common.websocket.SocketMsg;
import vip.eladmin.common.websocket.WebSocketServer;

// 1）全员广播（面向所有已鉴权在线客户端）
WebSocketServer.sendToAll(new SocketMsg("系统升级公告", MsgType.NOTICE, payload));

// 2）按服务端绑定的真实用户 ID 定向推送（推荐用于站内信/审批提醒）
WebSocketServer.sendToUserIds(new SocketMsg("您有新的待办提醒", MsgType.NOTICE, payload), targetUserIds);

// 3）按业务通道 sid 定向推送（如离线/异步日志通道）
WebSocketServer.sendInfo(new SocketMsg("任务执行完成，共处理 120 条记录", MsgType.INFO), sid);
```

### 3. 内置最佳实践：通知公告 / 站内信

从 JPA `v3.1` / MP `v2.1` 起，系统基于上述 WebSocket 能力内置了「通知公告 / 站内信」模块：

- **后台管理**：「系统管理 → 通知公告」（`sys_notice`，`notice:list/add/edit/del/publish`），支持基于 `WangEditor` 的富文本图文编辑与预览、全员公告与指定用户站内信、草稿/已发布/已撤回状态流转；
- **富文本 XSS 防护与摘要提取**：入库前由 `SysNoticeServiceImpl` 清洗危险脚本/事件属性并在推送前利用 `HtmlUtil` 提取纯文本摘要，前端预览与消息详情弹窗统一通过 `src/utils/sanitizeHtml.js`（原生 `DOMParser` 白名单过滤）后再渲染，兼顾富文本展示与安全防护；
- **混合已读存储**：`sys_notice_user` 结合惰性插入（全员公告）与发布预写入（指定用户）。公告重新发布时重新计算接收范围和未读状态，管理端可在已读明细中查看历史轮次；
- **实时消息中心**：顶部导航栏内置 `NoticeBell` 组件，自动维护 `/webSocket/notice?ticket=...` 长连接、30s 心跳与断线退避重连，发布/撤回公告时在事务提交后推送 `MsgType.NOTICE` 实时弹窗并刷新未读数。

### 4. 前端建立连接示例

默认根据 `VUE_APP_BASE_API` 和页面地址推导 WebSocket 地址。独立推送域名可显式设置 `VUE_APP_WS_API`。每次连接或重连都先用正常的 HTTP 请求头认证，再申请一张新的 30 秒一次性凭据。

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

::: warning 生产部署与安全注意
1. 通过 Nginx 反向代理 WebSocket 时，需在对应 `location /webSocket` 中配置 `proxy_http_version 1.1;`、`Upgrade` 与 `Connection "upgrade"` 头；
2. 退出或强制下线会关闭本节点的对应连接，其他节点在下次心跳或发送时校验在线会话并关闭失效连接。跨节点广播仍需配合 Redis Pub/Sub 或 MQ。
:::
