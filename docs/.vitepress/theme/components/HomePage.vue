<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const prefix = computed(() => (isEn.value ? '/en' : ''))

const activeTab = ref(0)
const cloneEdition = ref<'jpa' | 'mp' | 'cloud' | 'app'>('jpa')
const copiedKey = ref<string | null>(null)
let timer: ReturnType<typeof setTimeout> | null = null

const cloneCmd = computed(() => {
  if (cloneEdition.value === 'mp') return 'git clone https://github.com/elunez/eladmin-mp.git'
  if (cloneEdition.value === 'cloud') return 'git clone https://github.com/elunez/eladmin-cloud.git'
  if (cloneEdition.value === 'app') return 'git clone https://github.com/elunez/eladmin-app.git'
  return 'git clone https://github.com/elunez/eladmin.git'
})

function copyCmd(key: string, text: string) {
  const done = () => {
    copiedKey.value = key
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      copiedKey.value = null
    }, 1800)
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done))
  } else {
    fallbackCopy(text, done)
  }
}

function fallbackCopy(text: string, done: () => void) {
  const el = document.createElement('textarea')
  el.value = text
  el.setAttribute('readonly', '')
  el.style.position = 'fixed'
  el.style.opacity = '0'
  document.body.appendChild(el)
  el.select()
  try {
    document.execCommand('copy')
    done()
  } catch {
    // 忽略不支持的复制环境
  }
  document.body.removeChild(el)
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})

const copy = computed(() =>
  isEn.value
    ? {
        versionLink: 'JPA v3.2.1 / MP v2.2.1 / Cloud 1.0 / App v1.0.0',
        subtitle: 'Spring Boot & Vue 3 Admin',
        desc: 'A clean, modular full-stack starter built on Spring Boot 2.7.18 (JDK 8) with a Spring Boot 4.1.4 (JDK 17+) preview on develop, Spring Security, Redis, and Vue 3 — available in JPA, MyBatis-Plus, and Spring Cloud microservices editions.',
        primaryCta: 'Get Started',
        demoCta: 'Live Demo',
        meta: ['JDK 8 / 17+', 'Spring Boot 2.7 / 4.1', 'Vue 3.5', 'Apache 2.0'],
        previews: [
          { label: 'Dashboard', src: '/images/2026/dashboard-home.png', alt: 'ELADMIN dashboard overview' },
          { label: 'Monitor', src: '/images/2026/monitor-server.png', alt: 'Server Monitor dashboard' },
          { label: 'Menus', src: '/images/2026/menu-permission.png', alt: 'ELADMIN menu management' },
          { label: 'Login', src: '/images/2026/login-page.png', alt: 'ELADMIN login interface' }
        ],
        pillars: [
          {
            icon: 'shield',
            title: 'RBAC & Data Scope',
            desc: 'Role codes, endpoint permission tags, five data scopes, and assignable-role whitelists.',
            link: '/en/pages/010202/'
          },
          {
            icon: 'code',
            title: 'Code Generator',
            desc: 'Generate Java/XML backends, Vue 3 CRUD views, and menu SQL straight from tables.',
            link: '/en/pages/010209/'
          },
          {
            icon: 'layers',
            title: 'Modular Monolith',
            desc: 'Four clean Maven layers with pluggable generator, Quartz scheduler, and tool modules.',
            link: '/en/pages/010102/'
          },
          {
            icon: 'box',
            title: 'Production Defaults',
            desc: 'Redis session binding, login lockout, audit logs, rate limiting, and S3 object storage.',
            link: '/en/pages/010216/'
          }
        ],
        editionsTitle: 'Three backend editions, one convention',
        editionsSub: 'Choose JPA or MyBatis-Plus modular monoliths, or the Spring Cloud microservices edition — all sharing the same Vue 3 admin experience.',
        editions: [
          {
            name: 'Spring Data JPA',
            ver: 'v3.2.1',
            desc: 'Annotation-driven repositories and clean domain mapping with MapStruct.',
            specs: [
              { k: 'Persistence', v: 'Spring Data JPA + MapStruct' },
              { k: 'Queries', v: 'QueryHelp specification builder' },
              { k: 'Pagination', v: '0-based (starts at 0)' }
            ],
            github: 'https://github.com/elunez/eladmin',
            gitee: 'https://gitee.com/elunez/eladmin',
            ctaLabel: 'Release notes',
            ctaUrl: 'https://github.com/elunez/eladmin/releases/tag/v3.2.1',
            ctaExternal: true
          },
          {
            name: 'MyBatis-Plus',
            ver: 'v2.2.1',
            desc: 'Identical admin features backed by MyBatis-Plus and transparent Mapper XML.',
            specs: [
              { k: 'Persistence', v: 'MyBatis-Plus + Mapper XML' },
              { k: 'Data Scope', v: 'Declarative SQL interceptor' },
              { k: 'Pagination', v: '1-based (starts at 1)' }
            ],
            github: 'https://github.com/elunez/eladmin-mp',
            gitee: 'https://gitee.com/elunez/eladmin-mp',
            ctaLabel: 'Release notes',
            ctaUrl: 'https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1',
            ctaExternal: true
          },
          {
            name: 'Microservices · Cloud',
            ver: '1.0 Preview',
            desc: 'Spring Boot 4 + Spring Cloud 2025 + Nacos & Gateway microservices split from MP.',
            specs: [
              { k: 'Gateway & Config', v: 'Gateway WebFlux + Nacos' },
              { k: 'Internal RPC', v: '@HttpExchange + @InnerAuth' },
              { k: 'Storage & Docs', v: 'S3 / MinIO + Knife4j 5' }
            ],
            github: 'https://github.com/elunez/eladmin-cloud',
            gitee: 'https://gitee.com/elunez/eladmin-cloud',
            ctaLabel: 'Cloud Docs',
            ctaUrl: '/en/pages/070101/',
            ctaExternal: false
          }
        ],
        mobileCard: {
          name: 'Mobile Console · eladmin-app',
          tag: 'v1.0.0 · uni-app',
          desc: 'One codebase for H5, iOS/Android App, and WeChat Mini Program. Connects to MP by default and switches to JPA via environment config.',
          demoLabel: 'Mobile Demo',
          docsLabel: 'Mobile Docs',
          demoUrl: 'https://eladmin.vip/app-demo',
          docsLink: '/en/pages/050101/',
          github: 'https://github.com/elunez/eladmin-app',
          gitee: 'https://gitee.com/elunez/eladmin-app'
        },
        editionAriaLabel: 'Select edition',
        copyAriaLabel: 'Copy clone command',
        copiedAriaLabel: 'Copied',
        previewAriaLabel: 'Feature previews',
        branchNote: {
          before: 'The ',
          main: 'master',
          middleDevelop: ' branch targets JDK 8 + Spring Boot 2.7 + Vue 3; the ',
          develop: 'develop',
          developDesc: ' branch previews JDK 17+ + Spring Boot 4.1 (',
          jpaDevelopLabel: 'JPA 4.0-beta',
          jpaDevelopUrl: 'https://github.com/elunez/eladmin/tree/develop',
          mpDevelopLabel: 'MP 3.0-beta',
          mpDevelopUrl: 'https://github.com/elunez/eladmin-mp/tree/develop',
          middleLegacy: '); legacy Vue 2 code is archived on ',
          legacy: 'jdk8-vue2',
          after: '.'
        }
      }
    : {
        versionLink: 'JPA v3.2.1 / MP v2.2.1 / Cloud 1.0 / App v1.0.0',
        subtitle: '开箱即用的 Spring Boot 后台框架',
        desc: '正式版基于 Spring Boot 2.7.18（JDK 8），并在 develop 分支提供 Spring Boot 4.1.4（JDK 17+）公测版，配套 Spring Security、Redis 与 Vue 3，提供 JPA、MyBatis-Plus 与微服务（Spring Cloud）版本。',
        primaryCta: '快速开始',
        demoCta: '在线体验',
        meta: ['JDK 8 / 17+', 'Spring Boot 2.7 / 4.1', 'Vue 3.5', 'Apache 2.0'],
        previews: [
          { label: '数据工作台', src: '/images/2026/dashboard-home.png', alt: 'ELADMIN 数据工作台界面' },
          { label: '服务监控', src: '/images/2026/monitor-server.png', alt: 'ELADMIN 服务监控界面' },
          { label: '菜单管理', src: '/images/2026/menu-permission.png', alt: 'ELADMIN 菜单管理界面' },
          { label: '登录界面', src: '/images/2026/login-page.png', alt: 'ELADMIN 登录界面' }
        ],
        pillars: [
          {
            icon: 'shield',
            title: 'RBAC 与数据权限',
            desc: '角色编码、细粒度接口权限、五种数据范围与可分配角色白名单。',
            link: '/pages/010202/'
          },
          {
            icon: 'code',
            title: '前后端代码生成',
            desc: '按表结构在线预览并一键导出 Java、Vue\u00A03 页面与菜单权限 SQL。',
            link: '/pages/010209/'
          },
          {
            icon: 'layers',
            title: '四层模块化单体',
            desc: '核心与扩展分离，代码生成、定时任务与系统工具按需插拔。',
            link: '/pages/010102/'
          },
          {
            icon: 'box',
            title: '生产级安全默认',
            desc: 'JWT 绑定在线会话、登录锁定、审计日志、限流与 S3 对象存储。',
            link: '/pages/010216/'
          }
        ],
        editionsTitle: '一套规范，三种后端架构',
        editionsSub: '提供 JPA、MyBatis-Plus 模块化单体与 Spring Cloud 微服务版，共用同一套 Vue 3 管理端体验，按团队规模直接选用。',
        editions: [
          {
            name: 'Spring Data JPA 版',
            ver: 'v3.2.1',
            desc: '官方原版，侧重注解驱动的仓储接口与简洁的领域对象映射。',
            specs: [
              { k: '数据访问', v: 'Spring Data JPA + MapStruct' },
              { k: '动态查询', v: 'QueryHelp 注解式条件构造' },
              { k: '分页基准', v: '0-based，从 0 开始' }
            ],
            github: 'https://github.com/elunez/eladmin',
            gitee: 'https://gitee.com/elunez/eladmin',
            ctaLabel: '发行说明',
            ctaUrl: 'https://github.com/elunez/eladmin/releases/tag/v3.2.1',
            ctaExternal: true
          },
          {
            name: 'MyBatis-Plus 版',
            ver: 'v2.2.1',
            desc: '保留完全一致的管理端功能，SQL 与 Mapper XML 直观可控。',
            specs: [
              { k: '数据访问', v: 'MyBatis-Plus + Mapper XML' },
              { k: '数据权限', v: '拦截器声明式 SQL 过滤' },
              { k: '分页基准', v: '1-based，从 1 开始' }
            ],
            github: 'https://github.com/elunez/eladmin-mp',
            gitee: 'https://gitee.com/elunez/eladmin-mp',
            ctaLabel: '发行说明',
            ctaUrl: 'https://github.com/elunez/eladmin-mp/releases/tag/v2.2.1',
            ctaExternal: true
          },
          {
            name: '微服务版 · Cloud',
            ver: '1.0 预览版',
            desc: '基于 Spring Boot 4 与 Spring Cloud 2025 演进，集成 Nacos 与统一网关。',
            specs: [
              { k: '网关与配置', v: 'Gateway WebFlux + Nacos' },
              { k: '内部通信', v: '@HttpExchange + @InnerAuth' },
              { k: '存储与文档', v: 'S3 / MinIO + Knife4j 5' }
            ],
            github: 'https://github.com/elunez/eladmin-cloud',
            gitee: 'https://gitee.com/elunez/eladmin-cloud',
            ctaLabel: '微服务文档',
            ctaUrl: '/pages/070101/',
            ctaExternal: false
          }
        ],
        mobileCard: {
          name: '移动端控制台 · eladmin-app',
          tag: 'v1.0.0 · uni-app',
          desc: '一套代码覆盖 H5、iOS/Android App 与微信小程序，默认对接 MP 版，并通过环境变量兼容 JPA 版。',
          demoLabel: '移动体验',
          docsLabel: '移动端文档',
          demoUrl: 'https://eladmin.vip/app-demo',
          docsLink: '/pages/050101/',
          github: 'https://github.com/elunez/eladmin-app',
          gitee: 'https://gitee.com/elunez/eladmin-app'
        },
        editionAriaLabel: '切换项目版本',
        copyAriaLabel: '复制克隆命令',
        copiedAriaLabel: '已复制',
        previewAriaLabel: '界面预览切换',
        branchNote: {
          before: '默认 ',
          main: 'master',
          middleDevelop: ' 分支为 JDK 8 + Spring Boot 2.7 + Vue 3；',
          develop: 'develop',
          developDesc: ' 分支提供 JDK 17+ + Spring Boot 4.1 公测版（',
          jpaDevelopLabel: 'JPA 4.0-beta',
          jpaDevelopUrl: 'https://github.com/elunez/eladmin/tree/develop',
          mpDevelopLabel: 'MP 3.0-beta',
          mpDevelopUrl: 'https://github.com/elunez/eladmin-mp/tree/develop',
          middleLegacy: '）；旧版 Vue 2 已冻结归档至各仓库 ',
          legacy: 'jdk8-vue2',
          after: ' 分支。'
        }
      }
)

const currentPreview = computed(() => copy.value.previews[activeTab.value] || copy.value.previews[0])
</script>

<template>
  <div class="eh-root">
    <!-- 首屏 Hero -->
    <section class="eh-hero">
      <div class="eh-hero-bg" aria-hidden="true"></div>
      <div class="eh-hero-grid">
        <div class="eh-hero-left">
          <h1 class="eh-title">
            <span class="eh-title-brand">ELADMIN</span>
            <span class="eh-title-sub">{{ copy.subtitle }}</span>
          </h1>

          <p class="eh-desc">{{ copy.desc }}</p>

          <div class="eh-actions">
            <a class="eh-btn is-primary" :href="`${prefix}/pages/010101/`">{{ copy.primaryCta }}</a>
            <a class="eh-btn is-secondary" href="https://eladmin.vip/demo/" target="_blank" rel="noopener noreferrer">
              {{ copy.demoCta }}
              <svg class="eh-btn-ext" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5.5 3.5h7v7M12.5 3.5 4 12" />
              </svg>
            </a>
          </div>

          <div class="eh-clone-box">
            <div class="eh-clone-switch" role="tablist" :aria-label="copy.editionAriaLabel">
              <button
                type="button"
                role="tab"
                :aria-selected="cloneEdition === 'jpa'"
                class="eh-clone-tab"
                :class="{ 'is-active': cloneEdition === 'jpa' }"
                @click="cloneEdition = 'jpa'"
              >
                JPA
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="cloneEdition === 'mp'"
                class="eh-clone-tab"
                :class="{ 'is-active': cloneEdition === 'mp' }"
                @click="cloneEdition = 'mp'"
              >
                MP
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="cloneEdition === 'cloud'"
                class="eh-clone-tab"
                :class="{ 'is-active': cloneEdition === 'cloud' }"
                @click="cloneEdition = 'cloud'"
              >
                Cloud
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="cloneEdition === 'app'"
                class="eh-clone-tab"
                :class="{ 'is-active': cloneEdition === 'app' }"
                @click="cloneEdition = 'app'"
              >
                APP
              </button>
            </div>
            <code class="eh-clone-code">{{ cloneCmd }}</code>
            <button
              type="button"
              class="eh-cmd-copy"
              :class="{ 'is-copied': copiedKey === 'hero' }"
              :aria-label="copiedKey === 'hero' ? copy.copiedAriaLabel : copy.copyAriaLabel"
              :title="copiedKey === 'hero' ? copy.copiedAriaLabel : copy.copyAriaLabel"
              @click="copyCmd('hero', cloneCmd)"
            >
              <svg v-if="copiedKey === 'hero'" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="m3.5 8.5 3 3 6-6.5" />
              </svg>
              <svg v-else viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
                <path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
              </svg>
            </button>
          </div>

          <ul class="eh-meta">
            <li><a class="eh-meta-link" :href="`${prefix}/pages/060101/`">{{ copy.versionLink }}</a></li>
            <li v-for="item in copy.meta" :key="item">{{ item }}</li>
          </ul>
        </div>

        <div class="eh-hero-right">
          <div class="eh-window-glow" aria-hidden="true"></div>
          <div class="eh-window">
            <div class="eh-window-bar">
              <div class="eh-window-dots" aria-hidden="true">
                <span class="is-red"></span>
                <span class="is-yellow"></span>
                <span class="is-green"></span>
              </div>
              <div class="eh-window-tabs" role="tablist" :aria-label="copy.previewAriaLabel">
                <button
                  v-for="(item, idx) in copy.previews"
                  :key="item.label"
                  type="button"
                  role="tab"
                  :aria-selected="activeTab === idx"
                  class="eh-window-tab"
                  :class="{ 'is-active': activeTab === idx }"
                  @click="activeTab = idx"
                >
                  {{ item.label }}
                </button>
              </div>
            </div>
            <div class="eh-window-body">
              <img
                :key="currentPreview.src"
                :src="currentPreview.src"
                :alt="currentPreview.alt"
                class="eh-window-img"
                width="1440"
                height="900"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 1. 四栏核心特性矩阵 -->
    <section class="eh-section eh-pillars-wrap">
      <div class="eh-pillars">
        <a v-for="item in copy.pillars" :key="item.title" class="eh-pillar" :href="item.link">
          <div class="eh-pillar-top">
            <span class="eh-pillar-icon-box" aria-hidden="true">
              <svg v-if="item.icon === 'shield'" class="eh-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3 4.5 6v6c0 4.8 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.7 7.5-9.5V6L12 3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <svg v-else-if="item.icon === 'code'" class="eh-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15" />
              </svg>
              <svg v-else-if="item.icon === 'layers'" class="eh-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="m12 3 9 4.5-9 4.5L3 7.5 12 3Z" />
                <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
              </svg>
              <svg v-else class="eh-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8Z" />
                <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
              </svg>
            </span>
            <svg class="eh-pillar-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5.5 3.5h7v7M12.5 3.5 4 12" />
            </svg>
          </div>
          <h2 class="eh-pillar-title">{{ item.title }}</h2>
          <p class="eh-pillar-desc">{{ item.desc }}</p>
        </a>
      </div>
    </section>

    <!-- 2. 双版本对比 -->
    <section class="eh-section eh-editions-wrap">
      <div class="eh-editions-head">
        <h2 class="eh-sec-title">{{ copy.editionsTitle }}</h2>
        <p class="eh-sec-sub">{{ copy.editionsSub }}</p>
      </div>

      <div class="eh-compare">
        <article v-for="ed in copy.editions" :key="ed.name" class="eh-edition-card">
          <div class="eh-edition-head">
            <div class="eh-edition-title-row">
              <h3 class="eh-edition-name">{{ ed.name }}</h3>
              <span class="eh-edition-ver">{{ ed.ver }}</span>
            </div>
            <p class="eh-edition-desc">{{ ed.desc }}</p>
          </div>

          <div class="eh-edition-body">
            <dl class="eh-specs">
              <div v-for="spec in ed.specs" :key="spec.k" class="eh-spec-row">
                <dt>{{ spec.k }}</dt>
                <dd>{{ spec.v }}</dd>
              </div>
            </dl>
          </div>

          <div class="eh-edition-foot">
            <div class="eh-edition-btns">
              <a class="eh-edition-btn" :href="ed.github" target="_blank" rel="noopener noreferrer">
                <svg class="eh-edition-btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.98 10.98 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                GitHub
              </a>
              <a class="eh-edition-btn" :href="ed.gitee" target="_blank" rel="noopener noreferrer">
                <svg class="eh-edition-btn-icon" viewBox="0 0 1024 1024" fill="currentColor" aria-hidden="true">
                  <path d="M512 1024C229.222 1024 0 794.778 0 512S229.222 0 512 0s512 229.222 512 512-229.222 512-512 512zm259.149-568.883h-290.74a25.293 25.293 0 0 0-25.292 25.293l-.026 63.206c0 13.952 11.315 25.293 25.267 25.293h177.024c13.978 0 25.293 11.315 25.293 25.267v12.646a75.853 75.853 0 0 1-75.853 75.853h-240.23a25.293 25.293 0 0 1-25.267-25.293V417.203a75.853 75.853 0 0 1 75.827-75.853h353.946a25.293 25.293 0 0 0 25.267-25.292l.077-63.207a25.293 25.293 0 0 0-25.268-25.293H417.152a189.62 189.62 0 0 0-189.62 189.645V771.15c0 13.977 11.316 25.293 25.294 25.293h372.94a170.65 170.65 0 0 0 170.65-170.65V480.384a25.293 25.293 0 0 0-25.267-25.267z" />
                </svg>
                Gitee
              </a>
            </div>
            <a
              class="eh-edition-release"
              :href="ed.ctaUrl"
              :target="ed.ctaExternal ? '_blank' : undefined"
              :rel="ed.ctaExternal ? 'noopener noreferrer' : undefined"
            >
              {{ ed.ctaLabel }}
              <svg v-if="ed.ctaExternal" class="eh-btn-ext" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5.5 3.5h7v7M12.5 3.5 4 12" />
              </svg>
              <svg v-else class="eh-btn-ext" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.5 8h9M8.5 4l4 4-4 4" />
              </svg>
            </a>
          </div>
        </article>
      </div>

      <!-- 移动端伴侣横幅卡 -->
      <article class="eh-mobile-card">
        <div class="eh-mobile-info">
          <div class="eh-edition-title-row eh-mobile-title-row">
            <h3 class="eh-edition-name">{{ copy.mobileCard.name }}</h3>
            <span class="eh-edition-ver">{{ copy.mobileCard.tag }}</span>
          </div>
          <p class="eh-edition-desc">{{ copy.mobileCard.desc }}</p>
        </div>
        <div class="eh-mobile-actions">
          <a class="eh-edition-btn is-primary" :href="copy.mobileCard.demoUrl" target="_blank" rel="noopener noreferrer">
            {{ copy.mobileCard.demoLabel }}
            <svg class="eh-btn-ext" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5.5 3.5h7v7M12.5 3.5 4 12" />
            </svg>
          </a>
          <a class="eh-edition-btn" :href="copy.mobileCard.docsLink">
            {{ copy.mobileCard.docsLabel }}
          </a>
          <a class="eh-edition-btn" :href="copy.mobileCard.github" target="_blank" rel="noopener noreferrer">
            <svg class="eh-edition-btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.98 10.98 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            GitHub
          </a>
          <a class="eh-edition-btn" :href="copy.mobileCard.gitee" target="_blank" rel="noopener noreferrer">
            <svg class="eh-edition-btn-icon" viewBox="0 0 1024 1024" fill="currentColor" aria-hidden="true">
              <path d="M512 1024C229.222 1024 0 794.778 0 512S229.222 0 512 0s512 229.222 512 512-229.222 512-512 512zm259.149-568.883h-290.74a25.293 25.293 0 0 0-25.292 25.293l-.026 63.206c0 13.952 11.315 25.293 25.267 25.293h177.024c13.978 0 25.293 11.315 25.293 25.267v12.646a75.853 75.853 0 0 1-75.853 75.853h-240.23a25.293 25.293 0 0 1-25.267-25.293V417.203a75.853 75.853 0 0 1 75.827-75.853h353.946a25.293 25.293 0 0 0 25.267-25.292l.077-63.207a25.293 25.293 0 0 0-25.268-25.293H417.152a189.62 189.62 0 0 0-189.62 189.645V771.15c0 13.977 11.316 25.293 25.294 25.293h372.94a170.65 170.65 0 0 0 170.65-170.65V480.384a25.293 25.293 0 0 0-25.267-25.267z" />
            </svg>
            Gitee
          </a>
        </div>
      </article>

      <div class="eh-branch-note">
        <svg class="eh-branch-note-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 7.25v3.5M8 5.25h.01" />
        </svg>
        <p class="eh-branch-note-text">
          {{ copy.branchNote.before }}<code>{{ copy.branchNote.main }}</code>{{ copy.branchNote.middleDevelop }}<code>{{ copy.branchNote.develop }}</code>{{ copy.branchNote.developDesc }}<a :href="copy.branchNote.jpaDevelopUrl" target="_blank" rel="noopener noreferrer">{{ copy.branchNote.jpaDevelopLabel }}</a> · <a :href="copy.branchNote.mpDevelopUrl" target="_blank" rel="noopener noreferrer">{{ copy.branchNote.mpDevelopLabel }}</a>{{ copy.branchNote.middleLegacy }}<code>{{ copy.branchNote.legacy }}</code>{{ copy.branchNote.after }}
        </p>
      </div>
    </section>
  </div>
</template>
