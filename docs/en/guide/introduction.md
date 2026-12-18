---
title: Introduction
---

# Introduction

## Overview

[![Gitee stars](https://gitee.com/elunez/eladmin/badge/star.svg?theme=white)](https://gitee.com/elunez/eladmin)
[![GitHub stars](https://img.shields.io/github/stars/elunez/eladmin.svg?style=social&label=Stars)](https://github.com/elunez/eladmin)
[![GitHub forks](https://img.shields.io/github/forks/elunez/eladmin.svg?style=social&label=Fork)](https://github.com/elunez/eladmin)

ELADMIN is a decoupled full-stack admin system built with Spring Boot 2.7.18, Spring Security, JWT, Redis, Vue 3, Element Plus, Pinia, and Vite. The backend is available in both Spring Data JPA and MyBatis-Plus editions.

## Background

ELADMIN originally launched with Spring Data JPA for data access. A MyBatis-Plus edition was later added, keeping the same admin features and UI while offering a native MyBatis workflow.

## Live Demo

The online demo runs the MyBatis-Plus (MP) edition. You can sign in with `admin / 123456` or `test / 123456`. Both editions share closely matching interfaces and core capabilities. [Live Demo](https://eladmin.vip/demo/)

## Source Code

Pick the edition that matches your preferred data-access framework. Each repository contains the backend (`eladmin/`), frontend (`eladmin-web/`), and SQL initialization scripts (`sql/`). Release pages include ZIP and tar.gz archives. [Project Structure](/en/pages/010102/#project-structure) · [Quick Start](/en/pages/010103/) · [Changelog](/en/pages/060101/)

| Edition | GitHub | Gitee | Latest Release |
| --- | --- | --- | --- |
| Spring Data JPA | [elunez/eladmin](https://github.com/elunez/eladmin) | [elunez/eladmin](https://gitee.com/elunez/eladmin) | v3.2 · [GitHub](https://github.com/elunez/eladmin/releases/tag/v3.2) · [Gitee](https://gitee.com/elunez/eladmin/releases/tag/v3.2) |
| MyBatis-Plus | [elunez/eladmin-mp](https://github.com/elunez/eladmin-mp) | [elunez/eladmin-mp](https://gitee.com/elunez/eladmin-mp) | v2.2 · [GitHub](https://github.com/elunez/eladmin-mp/releases/tag/v2.2) · [Gitee](https://gitee.com/elunez/eladmin-mp/releases/tag/v2.2) |

::: tip Branch Policy
The default `master` branch in both repositories targets **JDK 8 + Vue 3 (Vite + Element Plus + Pinia)**. The legacy **JDK 8 + Vue 2** codebase is frozen and archived on the `jdk8-vue2` branch ([JPA `jdk8-vue2`](https://github.com/elunez/eladmin/tree/jdk8-vue2) · [MP `jdk8-vue2`](https://github.com/elunez/eladmin-mp/tree/jdk8-vue2)) for reference and essential security fixes only.
:::

## Feedback & Community

Please open an issue in the corresponding GitHub repository: [JPA Issues](https://github.com/elunez/eladmin/issues) · [MP Issues](https://github.com/elunez/eladmin-mp/issues).
