---
title: 简介
---

# 简介

## 项目简介

[![Gitee stars](https://gitee.com/elunez/eladmin/badge/star.svg?theme=white)](https://gitee.com/elunez/eladmin)
[![GitHub stars](https://img.shields.io/github/stars/elunez/eladmin.svg?style=social&label=Stars)](https://github.com/elunez/eladmin)
[![GitHub forks](https://img.shields.io/github/forks/elunez/eladmin.svg?style=social&label=Fork)](https://github.com/elunez/eladmin)

ELADMIN 是一个前后端分离的后台管理系统，正式版使用 Spring Boot 2.7.18（JDK 8），并在 `develop` 分支提供 Spring Boot 4.1.4（JDK 17+）公测版，配套 Spring Security、JWT、Redis、Vue 3、Element Plus、Pinia 与 Vite。后端提供 Spring Data JPA、MyBatis-Plus 单体版以及基于 Spring Cloud 2025 + Nacos 的微服务版（`eladmin-cloud`）。

## 项目来源

ELADMIN 最初以 Spring Data JPA 为数据访问方案，后来在保留相同管理端功能的基础上增加了 MyBatis-Plus 版本。

## 在线体验

在线演示当前运行 MyBatis-Plus（MP）`v3.0 Beta`（`develop` 分支，JDK 17+ / Spring Boot 4.1.4），可用 `admin / 123456` 或 `test / 123456` 登录，两版接口与核心功能保持一致。

- 桌面端：[在线演示](https://eladmin.vip/demo/)
- 移动端（`eladmin-app`）：[在线演示](https://eladmin.vip/app-demo)

## 项目源码

单体版按数据访问框架选 JPA 或 MyBatis-Plus，微服务场景可选 `eladmin-cloud`，均把后端、Web 前端 `eladmin-web/` 和初始化脚本 `sql/` 放在同一仓库中；移动端 `eladmin-app` 维护在独立仓库，一套代码同时兼容 JPA 与 MP 后端。 [目录结构](/pages/010102/#项目结构) · [快速开始](/pages/010103/) · [微服务版](/pages/070101/) · [移动端版](/pages/050101/) · [更新日志](/pages/060101/)

| 版本 | GitHub | Gitee | 正式版 / 说明 |
| --- | --- | --- | --- |
| Spring Data JPA | [elunez/eladmin](https://github.com/elunez/eladmin) | [elunez/eladmin](https://gitee.com/elunez/eladmin) | v3.2.1 · [GitHub](https://github.com/elunez/eladmin/releases/tag/v3.2.1) · [Gitee](https://gitee.com/elunez/eladmin/releases/tag/v3.2.1) |
| MyBatis-Plus | [elunez/eladmin-mp](https://github.com/elunez/eladmin-mp) | [elunez/eladmin-mp](https://gitee.com/elunez/eladmin-mp) | v2.2.1 · [GitHub](https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1) · [Gitee](https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.1) |
| 微服务版（Spring Cloud） | [elunez/eladmin-cloud](https://github.com/elunez/eladmin-cloud) | [elunez/eladmin-cloud](https://gitee.com/elunez/eladmin-cloud) | 1.0.0 预览版（JDK 17+ / Spring Boot 4）· [微服务文档](/pages/070101/) |
| 移动端（uni-app） | [elunez/eladmin-app](https://github.com/elunez/eladmin-app) | [elunez/eladmin-app](https://gitee.com/elunez/eladmin-app) | v1.0.0 · [GitHub](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0) · [移动端文档](/pages/050101/) |

::: tip 分支说明
- `master`（默认正式版）：**JDK 8 + Spring Boot 2.7 + Vue 3**（Vite + Element Plus + Pinia）。
- `develop`（公测预览版）：**JDK 17+ + Spring Boot 4.1.4 + Jakarta EE 11 + Jackson 3 + OpenAPI 3 / Knife4j Boot 4 + Vue 3**（JPA `4.0-beta`：[GitHub](https://github.com/elunez/eladmin/tree/develop) · [Gitee](https://gitee.com/elunez/eladmin/tree/develop) / MP `3.0-beta`：[GitHub](https://github.com/elunez/eladmin-mp/tree/develop) · [Gitee](https://gitee.com/elunez/eladmin-mp/tree/develop)），欢迎提前试用并通过 Issues 反馈。
- `jdk8-vue2`（历史归档）：旧版 **JDK 8 + Vue 2** 代码（[JPA `jdk8-vue2`](https://github.com/elunez/eladmin/tree/jdk8-vue2) · [MP `jdk8-vue2`](https://github.com/elunez/eladmin-mp/tree/jdk8-vue2)），停止新功能迭代，仅保留历史查阅与必要安全修复。
:::

## 反馈交流

请在对应版本的 GitHub 仓库提交问题。 [JPA Issues](https://github.com/elunez/eladmin/issues) · [MP Issues](https://github.com/elunez/eladmin-mp/issues) · [Cloud Issues](https://github.com/elunez/eladmin-cloud/issues)

QQ 交流群 `891137268`、`947578238`、`659622532`

[VPS 推荐](/pages/040101/)
