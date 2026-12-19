---
title: Requests & Errors
---

# Requests & Errors

## Axios Instance & Request Interceptor

All API calls share the unified `axios` instance defined in `src/utils/request.js`:

- **Base URL (`baseURL`)**: Uses `'/'` in development (proxied by `vite.config.js`), and reads `import.meta.env.VUE_APP_BASE_API` (with fallback to `VITE_APP_BASE_API`) in production.
- **Timeout (`timeout`)**: Reads `Config.timeout` from `src/settings.js`.
- **Request interceptor**: Injects the `Authorization` header when `getToken()` returns a token from cookies, and defaults `Content-Type` to `application/json` for non-`FormData` payloads.

```js
// src/utils/request.js (excerpt)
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

## Response Interceptor & Unified Error Handling

On success, the `response` interceptor unwraps and returns `response.data` directly (so callers receive the backend payload without writing `res.data`). On failure, errors are handled in the following order:

1. **JSON error from a Blob export**: When `responseType: 'blob'` receives a JSON error response, `FileReader` reads the blob and displays the parsed `message`.
2. **Request timeout**: Catches `Error: timeout` and shows a timeout notification (`网络请求超时`).
3. **401 Unauthorized / session expired**: Calls `useUserStore().LogOut()` to clear the local session, sets `Cookies.set('point', 401)`, and reloads to redirect to the login page with an expiration prompt.
4. **403 Forbidden**: Redirects to `/401`.
5. **Other business errors (400 / 500, etc.)**: Displays `error.response.data.message` via `ElNotification.error`; falls back to a generic failure notification (`接口请求失败`) if no status code can be parsed.

```js
// src/utils/request.js (response interceptor excerpt)
service.interceptors.response.use(
  response => response.data,
  error => {
    // 1. Handle JSON error payloads returned from Blob downloads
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
          ElNotification.error({ title: 'Request timed out', duration: 5000 })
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
        ElNotification.error({ title: 'Request failed', duration: 5000 })
      }
    }
    return Promise.reject(error)
  }
)
```

## Generic Queries & Downloads (`src/api/data.js`)

`src/api/data.js` wraps the list query and export helpers used by the CRUD framework. For custom `GET` requests with array parameters (such as date ranges like `createTime` or multi-select statuses), serialize with `qs.stringify(params, { indices: false })` so arrays encode as `createTime=2026-01-01...&createTime=2026-01-31...`, matching Spring MVC binding:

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

Pass the returned `Blob` to `downloadFile(result, fileName, 'xlsx')` from `src/utils/index.js` to trigger a browser download.

## File Uploads & Built-In Endpoints

### 1. Programmatic Upload (`src/utils/upload.js`)

Useful for rich-text editor uploads, paste uploads, and other manual `multipart/form-data` requests:

```js
import { upload } from '@/utils/upload'

upload(this.imagesUploadApi, file).then(res => {
  // Note: upload() calls raw axios.post directly, so read res.data from the full response
  const data = res.data
  const url = this.baseApi + data.url
})
```

### 2. Component Upload (`<el-upload>` + `store/modules/api.js`)

`src/store/modules/api.js` centralizes common upload and external link URLs (already adapted for same-origin Nginx deployment when `VUE_APP_BASE_API === '/'`). Use them with Pinia's `useApiStore()` and `getToken()`:

| Property | Backend Path | Purpose |
| --- | --- | --- |
| `baseApi` | `VUE_APP_BASE_API` (empty string when `'/'`) | Prefix for static asset and preview URLs |
| `fileUploadApi` | `/api/localStorage` | Generic local file upload |
| `imagesUploadApi` | `/api/localStorage/pictures` | Image upload (e.g., rich-text editor images) |
| `s3UploadApi` | `/api/s3Storage` | Object storage upload (S3 / OSS / COS / MinIO, etc.) |
| `updateAvatarApi` | `/api/users/updateAvatar` | User center avatar upload |
| `swaggerApi` | `/doc.html` | Knife4j API documentation |
| `sqlApi` | `/druid/index.html` | Druid SQL monitor |

Local image uploads return a `LocalStorageVo` containing a relative `url`; physical server paths are never exposed. Object storage uploads return an `S3StorageVo` containing `id`, `name`, `bucket`, etc.; fetch download URLs via `GET /api/s3Storage/download/{id}`. Both list responses and Excel exports omit the internal `objectKey`.

## RSA Password Encryption & Token Helpers

- **RSA public-key encryption (`src/utils/rsaEncrypt.js`)**: Before logging in or changing a password/email, call `encrypt(plainText)` to encrypt with the embedded RSA public key; the backend decrypts using its matching private key. **Whenever you rotate `rsa.private_key` in production, update `publicKey` in `src/utils/rsaEncrypt.js` to match.**
- **Token storage (`src/utils/auth.js`)**: Provides `getToken()`, `setToken(token, rememberMe)`, and `removeToken()`, reading the cookie key and "Remember Me" expiration days from `src/settings.js`.
