---
title: 简介
---

# 简介

## 项目简介

[![Gitee stars](https://gitee.com/elunez/eladmin/badge/star.svg?theme=white)](https://gitee.com/elunez/eladmin)
[![GitHub stars](https://img.shields.io/github/stars/elunez/eladmin.svg?style=social&label=Stars)](https://github.com/elunez/eladmin)
[![GitHub forks](https://img.shields.io/github/forks/elunez/eladmin.svg?style=social&label=Fork)](https://github.com/elunez/eladmin)

ELADMIN 是一个前后端分离的后台管理系统，使用 Spring Boot 2.7.18、Spring Security、JWT、Redis、Vue 3、Element Plus、Pinia 与 Vite。后端提供 Spring Data JPA 和 MyBatis-Plus 两个版本。

## 项目来源

ELADMIN 最初以 Spring Data JPA 为数据访问方案，后来在保留相同管理端功能的基础上增加了 MyBatis-Plus 版本。

## 在线体验

在线演示使用 MyBatis-Plus（MP）版，可用 `admin / 123456` 或 `test / 123456` 登录，两版接口与核心功能保持一致。

- 桌面端：[在线演示](https://eladmin.vip/demo/)
- 移动端（`eladmin-app`）：[在线演示](https://eladmin.vip/app-demo)

## 项目源码

后端按数据访问框架选一个版本，两版均把后端 `eladmin/`、Web 前端 `eladmin-web/` 和初始化脚本 `sql/` 放在同一仓库中；移动端 `eladmin-app` 维护在独立仓库，一套代码同时兼容 JPA 与 MP 后端。 [目录结构](/pages/010102/#项目结构) · [快速开始](/pages/010103/) · [移动端版](/pages/050101/) · [更新日志](/pages/060101/)

| 版本 | GitHub | Gitee | 正式版 / 说明 |
| --- | --- | --- | --- |
| Spring Data JPA | [elunez/eladmin](https://github.com/elunez/eladmin) | [elunez/eladmin](https://gitee.com/elunez/eladmin) | v3.2.1 · [GitHub](https://github.com/elunez/eladmin/releases/tag/v3.2.1) · [Gitee](https://gitee.com/elunez/eladmin/releases/tag/v3.2.1) |
| MyBatis-Plus | [elunez/eladmin-mp](https://github.com/elunez/eladmin-mp) | [elunez/eladmin-mp](https://gitee.com/elunez/eladmin-mp) | v2.2.1 · [GitHub](https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1) · [Gitee](https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.1) |
| 移动端（uni-app） | [elunez/eladmin-app](https://github.com/elunez/eladmin-app) | [elunez/eladmin-app](https://gitee.com/elunez/eladmin-app) | v1.0.0 · [GitHub](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0) · [移动端文档](/pages/050101/) |

::: tip 分支说明
两个仓库的默认分支 `master` 为 **JDK 8 + Vue 3（Vite + Element Plus + Pinia）**；旧版 **JDK 8 + Vue 2** 代码已冻结归档至各自仓库的 `jdk8-vue2` 分支（[JPA `jdk8-vue2`](https://github.com/elunez/eladmin/tree/jdk8-vue2) · [MP `jdk8-vue2`](https://github.com/elunez/eladmin-mp/tree/jdk8-vue2)），停止新功能迭代，仅保留历史查阅与必要安全修复。
:::

## 反馈交流

请在对应版本的 GitHub 仓库提交问题。 [JPA Issues](https://github.com/elunez/eladmin/issues) · [MP Issues](https://github.com/elunez/eladmin-mp/issues)

QQ 交流群 `891137268`、`947578238`、`659622532`

[VPS 推荐](/pages/040101/)
