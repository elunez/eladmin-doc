---
title: 请求与异常
---

# 请求与异常

## Axios 实例与请求拦截器

项目所有接口请求均基于 `src/utils/request.js` 中创建的统一 `axios` 实例：

- **基础地址（`baseURL`）**：开发环境使用 `'/'`（交给 `vite.config.js` 代理转发），生产环境读取 `import.meta.env.VUE_APP_BASE_API`（兼容 `VITE_APP_BASE_API`）；
- **超时时间（`timeout`）**：读取 `src/settings.js` 中的 `Config.timeout`；
- **请求拦截器**：若本地 Cookie 中存在有效 Token（`getToken()`），自动向请求头注入 `Authorization`；非 `FormData` 请求默认设置 `Content-Type: application/json`。

```js
// src/utils/request.js（节选）
const baseApi = import.meta.env.VUE_APP_BASE_API || import.meta.env.VITE_APP_BASE_API || '/'
const service = axios.create({
  baseURL: import.meta.env.PROD ? baseApi : '/',
  timeout: Config.timeout
})

service.interceptors.request.use(
  config => {
    if (getToken()) {
      config.headers['Authorization'] = getToken()
    }
    if (!(config.data instanceof FormData) && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json'
    }
    return config
  },
  error => Promise.reject(error)
)
```

## 响应拦截器与统一异常处理

`response` 拦截器在成功时直接返回 `response.data`（因此业务代码拿到的就是后端响应体本身，无需再写 `res.data`）；失败时按如下优先级统一弹窗提示或跳转：

1. **Blob 导出接口返回 JSON 错误**：当导出接口设置 `responseType: 'blob'` 但后端抛出异常（响应类型为 JSON）时，通过 `FileReader` 读取并解析 `message` 弹出错误通知；
2. **请求超时**：捕获 `Error: timeout` 并提示「网络请求超时」；
3. **401 登录过期 / 未认证**：执行 `useUserStore().LogOut()` 清理本地会话，写入 `Cookies.set('point', 401)` 并刷新跳转到登录页弹出登录过期提示；
4. **403 无权访问**：自动跳转至 `/401` 无权限提示页；
5. **其他业务异常（400 / 500 等）**：读取后端统一的 `error.response.data.message` 并通过右上角 `ElNotification.error` 提示；无法解析状态码时提示「接口请求失败」。

```js
// src/utils/request.js（响应拦截器节选）
service.interceptors.response.use(
  response => response.data,
  error => {
    // 1. 兼容 Blob 下载出错时的 JSON 错误提示
    if (
      error.response &&
      error.response.data instanceof Blob &&
      error.response.data.type.toLowerCase().indexOf('json') !== -1
    ) {
      const reader = new FileReader()
      reader.readAsText(error.response.data, 'utf-8')
      reader.onload = function() {
        const errorMsg = JSON.parse(reader.result).message
        ElNotification.error({ title: errorMsg, duration: 5000 })
      }
    } else {
      let code = 0
      try {
        code = error.response.data.status
      } catch (e) {
        if (error.toString().indexOf('Error: timeout') !== -1) {
          ElNotification.error({ title: '网络请求超时', duration: 5000 })
          return Promise.reject(error)
        }
      }
      if (code === 401) {
        useUserStore().LogOut().then(() => {
          Cookies.set('point', 401)
          location.reload()
        })
      } else if (code === 403) {
        router.push({ path: '/401' })
      } else if (code) {
        const errorMsg = error.response.data.message
        if (errorMsg !== undefined) {
          ElNotification.error({ title: errorMsg, duration: 5000 })
        }
      } else {
        ElNotification.error({ title: '接口请求失败', duration: 5000 })
      }
    }
    return Promise.reject(error)
  }
)
```

## 通用查询与文件下载（`src/api/data.js`）

`src/api/data.js` 封装了 CRUD 框架底层使用的列表查询与导出下载函数，业务中需要带数组参数（如日期区间 `createTime`、多选状态）发起 `GET` 请求时，同样推荐使用 `qs.stringify(params, { indices: false })` 序列化，这样数组会被编码为 `createTime=2026-01-01...&createTime=2026-01-31...`，与 Spring MVC 参数绑定完全匹配：

```js
// src/api/data.js
import request from '@/utils/request'
import qs from 'qs'

export function initData(url, params) {
  return request({
    url: url + '?' + qs.stringify(params, { indices: false }),
    method: 'get'
  })
}

export function download(url, params) {
  return request({
    url: url + '?' + qs.stringify(params, { indices: false }),
    method: 'get',
    responseType: 'blob'
  })
}
```

下载拿到 `Blob` 结果后，调用 `src/utils/index.js` 中的 `downloadFile(result, fileName, 'xlsx')` 即可触发浏览器保存文件。

## 文件上传与内置接口地址

### 1. 代码方式上传（`src/utils/upload.js`）

适合富文本编辑器自定义上传、粘贴上传等需要手动发 `multipart/form-data` 的场景：

```js
import { upload } from '@/utils/upload'

upload(this.imagesUploadApi, file).then(res => {
  // 注意：upload() 直接使用原生 axios.post，返回值为完整响应对象 res.data
  const data = res.data
  const url = this.baseApi + data.url
})
```

### 2. 组件直传（`<el-upload>` + `store/modules/api.js`）

`src/store/modules/api.js` 集中维护了系统常用的上传和外链地址（已自动适配生产环境 Nginx `VUE_APP_BASE_API === '/'`），配合 Pinia `useApiStore()` 和 `getToken()` 即可直接使用：

| 属性名称 | 对应后端路径 | 用途 |
| --- | --- | --- |
| `baseApi` | `VUE_APP_BASE_API`（`/` 时为空串） | 拼接静态资源与预览地址前缀 |
| `fileUploadApi` | `/api/localStorage` | 本地存储通用文件上传 |
| `imagesUploadApi` | `/api/localStorage/pictures` | 图片上传（如富文本插图） |
| `s3UploadApi` | `/api/s3Storage` | 对象存储（S3 / OSS / COS / MinIO 等）上传 |
| `updateAvatarApi` | `/api/users/updateAvatar` | 个人中心头像上传 |
| `swaggerApi` | `/doc.html` | Knife4j 接口文档地址 |
| `sqlApi` | `/druid/index.html` | Druid SQL 监控地址 |

本地图片上传返回包含相对访问路径 `url` 的 `LocalStorageVo`，服务器物理存储路径不直接返回给前端。对象存储上传成功后返回包含记录 `id`、`name`、`bucket` 等字段的 `S3StorageVo`，下载时通过 `GET /api/s3Storage/download/{id}` 获取访问链接，列表和 Excel 导出同样省略内部对象键 `objectKey`。

## RSA 密码加密与 Token 管理

- **RSA 公钥加密（`src/utils/rsaEncrypt.js`）**：登录、修改密码与修改邮箱前，调用 `encrypt(plainText)` 用内置 RSA 公钥加密明文，再传给后端对应的私钥解密。**生产部署更换后端 `rsa.private_key` 时，务必同步替换 `src/utils/rsaEncrypt.js` 中的 `publicKey`**；
- **Token 读写（`src/utils/auth.js`）**：封装了 `getToken()`、`setToken(token, rememberMe)`、`removeToken()`，键名与勾选「记住我」后的过期天数统一读取自 `src/settings.js`。
