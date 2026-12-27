# ELADMIN-DOC

ELADMIN 在线文档源码（中英双语），基于 [VitePress](https://vitepress.dev/) 构建。

## 本地开发与构建

要求 Node.js 18+（推荐 20 / 22 LTS）。

```bash
# 安装依赖
npm install

# 启动本地开发服务
npm run dev

# 构建生产产物（输出至 docs/.vitepress/dist）
npm run build

# 预览生产构建产物
npm run preview
```

## 目录说明

- `docs/`：中文文档源文件（`guide/`、`backend/`、`frontend/`、`deploy/`、`cloud/`、`mobile/` 及独立页）
- `docs/en/`：英文文档源文件，与中文目录一一对应
- `docs/public/`：静态资源（Logo、截图、SVG 架构图等）
- `docs/.vitepress/`：VitePress 配置与自定义主题，通过 `rewrites` 保留 `/pages/xxxxxx/` 与 `/en/pages/xxxxxx/` 线上路径

## License

[Apache License 2.0](https://github.com/elunez/eladmin-doc/blob/master/LICENSE)
