---
title: Introduction
---

# Introduction

## Overview

[![Gitee stars](https://gitee.com/elunez/eladmin/badge/star.svg?theme=white)](https://gitee.com/elunez/eladmin)
[![GitHub stars](https://img.shields.io/github/stars/elunez/eladmin.svg?style=social&label=Stars)](https://github.com/elunez/eladmin)
[![GitHub forks](https://img.shields.io/github/forks/elunez/eladmin.svg?style=social&label=Fork)](https://github.com/elunez/eladmin)

ELADMIN is a decoupled full-stack admin system built with Spring Boot 2.7.18 (JDK 8) on the stable release and Spring Boot 4.1.4 (JDK 17+) in preview on `develop`, together with Spring Security, JWT, Redis, Vue 3, Element Plus, Pinia, and Vite. The backend is available in Spring Data JPA, MyBatis-Plus, and Spring Cloud microservices (`eladmin-cloud`) editions.

## Background

ELADMIN originally launched with Spring Data JPA for data access. A MyBatis-Plus edition was later added, keeping the same admin features and UI while offering a native MyBatis workflow.

## Live Demo

The online demo currently runs MyBatis-Plus (MP) `v3.0 Beta` (`develop` branch, JDK 17+ / Spring Boot 4.1.4). You can sign in with `admin / 123456` or `test / 123456`. Both backend editions share closely matching APIs and core capabilities.

- Desktop: [Live Demo](https://eladmin.vip/demo/)
- Mobile (`eladmin-app`): [Live Demo](https://eladmin.vip/app-demo)

## Source Code

Pick JPA or MyBatis-Plus for a modular monolith, or `eladmin-cloud` for Spring Cloud microservices—each repository bundles backend, `eladmin-web/`, and SQL scripts (`sql/`). The mobile client `eladmin-app` lives in its own repository and works with both JPA and MP backends. [Project Structure](/en/pages/010102/#project-structure) · [Quick Start](/en/pages/010103/) · [Microservices Edition](/en/pages/070101/) · [Mobile Edition](/en/pages/050101/) · [Changelog](/en/pages/060101/)

| Edition | GitHub | Gitee | Latest Release / Notes |
| --- | --- | --- | --- |
| Spring Data JPA | [elunez/eladmin](https://github.com/elunez/eladmin) | [elunez/eladmin](https://gitee.com/elunez/eladmin) | v3.2.1 · [GitHub](https://github.com/elunez/eladmin/releases/tag/v3.2.1) · [Gitee](https://gitee.com/elunez/eladmin/releases/tag/v3.2.1) |
| MyBatis-Plus | [elunez/eladmin-mp](https://github.com/elunez/eladmin-mp) | [elunez/eladmin-mp](https://gitee.com/elunez/eladmin-mp) | v2.2.1 · [GitHub](https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1) · [Gitee](https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2.1) |
| Microservices (Spring Cloud) | [elunez/eladmin-cloud](https://github.com/elunez/eladmin-cloud) | [elunez/eladmin-cloud](https://gitee.com/elunez/eladmin-cloud) | 1.0.0 Preview (JDK 17+ / Spring Boot 4) · [Cloud Docs](/en/pages/070101/) |
| Mobile (uni-app) | [elunez/eladmin-app](https://github.com/elunez/eladmin-app) | [elunez/eladmin-app](https://gitee.com/elunez/eladmin-app) | v1.0.0 · [GitHub](https://github.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Gitee](https://gitee.com/elunez/eladmin-app/releases/tag/v1.0.0) · [Mobile Docs](/en/pages/050101/) |

::: tip Branch Policy
- `master` (default stable): **JDK 8 + Spring Boot 2.7 + Vue 3** (Vite + Element Plus + Pinia).
- `develop` (preview): **JDK 17+ + Spring Boot 4.1.4 + Jakarta EE 11 + Jackson 3 + OpenAPI 3 / Knife4j Boot 4 + Vue 3** (JPA `4.0-beta`: [GitHub](https://github.com/elunez/eladmin/tree/develop) · [Gitee](https://gitee.com/elunez/eladmin/tree/develop) / MP `3.0-beta`: [GitHub](https://github.com/elunez/eladmin-mp/tree/develop) · [Gitee](https://gitee.com/elunez/eladmin-mp/tree/develop)). Early testing and feedback via Issues are welcome.
- `jdk8-vue2` (archived): legacy **JDK 8 + Vue 2** codebase ([JPA `jdk8-vue2`](https://github.com/elunez/eladmin/tree/jdk8-vue2) · [MP `jdk8-vue2`](https://github.com/elunez/eladmin-mp/tree/jdk8-vue2)), frozen for reference and essential security fixes only.
:::

## Feedback & Community

Please open an issue in the corresponding GitHub repository: [JPA Issues](https://github.com/elunez/eladmin/issues) · [MP Issues](https://github.com/elunez/eladmin-mp/issues) · [Cloud Issues](https://github.com/elunez/eladmin-cloud/issues).
