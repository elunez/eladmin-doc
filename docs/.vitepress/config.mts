import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitepress'
import type { DefaultTheme } from 'vitepress'

const DOCS_DIR_URL = new URL('../', import.meta.url)
const R_CONTROL = /[\u0000-\u001f]/g
const R_SPECIAL = /[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g
const R_COMBINING = /[\u0300-\u036F]/g

/** 与 VitePress（@mdit-vue/shared）保持一致的标题锚点生成规则 */
function slugifyHeading(str: string): string {
  return str
    .normalize('NFKD')
    .replace(R_COMBINING, '')
    .replace(R_CONTROL, '')
    .replace(R_SPECIAL, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()
}

/** 从 Markdown 自动提取全部 ## 二级标题生成单页侧边栏，避免新增版本或改标题时手工同步 */
function h2SidebarFromMarkdown(
  relMdPath: string,
  pageUrl: string,
  groupTitle: string
): DefaultTheme.SidebarItem[] {
  const raw = readFileSync(new URL(relMdPath, DOCS_DIR_URL), 'utf-8')
  const lines = raw.split(/\r?\n/)
  const seen = new Map<string, number>()
  const items: DefaultTheme.SidebarItem[] = []
  let inFence = false

  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = line.match(/^##\s+(.+?)\s*$/)
    if (!match) continue

    let title = match[1].replace(/\s+#+\s*$/, '').trim()
    let customSlug = ''
    const customMatch = title.match(/\s*\{#([^}\s]+)\}\s*$/)
    if (customMatch) {
      customSlug = customMatch[1]
      title = title.slice(0, customMatch.index).trim()
    }
    const displayText = title.replace(/`([^`]+)`/g, '$1')
    const baseSlug = customSlug || slugifyHeading(displayText)
    const count = seen.get(baseSlug) || 0
    seen.set(baseSlug, count + 1)
    const finalSlug = count === 0 ? baseSlug : `${baseSlug}-${count}`

    items.push({
      text: displayText,
      link: `${pageUrl}#${finalSlug}`
    })
  }

  return [{ text: groupTitle, items }]
}

/**
 * 源文件（语义化目录）与线上路由（保留原 /pages/xxxxxx/）的双向映射
 */
const PAGE_ROUTES: Record<string, string> = {
  // 快速开始
  'guide/introduction.md': 'pages/010101/index.md',
  'guide/overview.md': 'pages/010102/index.md',
  'guide/quick-start.md': 'pages/010103/index.md',
  'guide/acknowledgements.md': 'pages/010104/index.md',
  // 后端手册
  'backend/config.md': 'pages/010214/index.md',
  'backend/new-module.md': 'pages/010201/index.md',
  'backend/conventions.md': 'pages/010215/index.md',
  'backend/security.md': 'pages/010202/index.md',
  'backend/data-scope.md': 'pages/010207/index.md',
  'backend/query-help.md': 'pages/010203/index.md',
  'backend/cache.md': 'pages/010204/index.md',
  'backend/exception.md': 'pages/010205/index.md',
  'backend/logging.md': 'pages/010206/index.md',
  'backend/quartz.md': 'pages/010208/index.md',
  'backend/generator.md': 'pages/010209/index.md',
  'backend/lock-security.md': 'pages/010216/index.md',
  'backend/docs-websocket.md': 'pages/010217/index.md',
  'backend/storage-email.md': 'pages/010213/index.md',
  'backend/async-monitor.md': 'pages/010212/index.md',
  'backend/utils.md': 'pages/010211/index.md',
  // 前端手册
  'frontend/structure.md': 'pages/010308/index.md',
  'frontend/router-permission.md': 'pages/010301/index.md',
  'frontend/crud-start.md': 'pages/010302/index.md',
  'frontend/crud-lifecycle.md': 'pages/010303/index.md',
  'frontend/crud-components.md': 'pages/010304/index.md',
  'frontend/dict.md': 'pages/010305/index.md',
  'frontend/request.md': 'pages/010306/index.md',
  'frontend/components-utils.md': 'pages/010307/index.md',
  // 部署项目
  'deploy/standard.md': 'pages/010401/index.md',
  'deploy/docker.md': 'pages/010402/index.md',
  // 微服务版（eladmin-cloud）
  'cloud/quick-start.md': 'pages/070101/index.md',
  'cloud/nacos.md': 'pages/070102/index.md',
  'cloud/architecture.md': 'pages/070103/index.md',
  'cloud/storage-mail.md': 'pages/070104/index.md',
  'cloud/deploy.md': 'pages/070105/index.md',
  // 移动端版（eladmin-app）
  'mobile/quick-start.md': 'pages/050101/index.md',
  'mobile/structure.md': 'pages/050102/index.md',
  'mobile/development.md': 'pages/050103/index.md',
  'mobile/deploy.md': 'pages/050104/index.md',
  // 独立页面
  'faq.md': 'pages/020101/index.md',
  'support.md': 'pages/030101/index.md',
  'vps.md': 'pages/040101/index.md',
  'changelog.md': 'pages/060101/index.md'
}

const rewrites: Record<string, string> = {}
for (const [src, dest] of Object.entries(PAGE_ROUTES)) {
  rewrites[src] = dest
  rewrites[`en/${src}`] = `en/${dest}`
}

const GITEE_SVG =
  '<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg"><path d="M512 1024C229.222 1024 0 794.778 0 512S229.222 0 512 0s512 229.222 512 512-229.222 512-512 512zm259.149-568.883h-290.74a25.293 25.293 0 0 0-25.292 25.293l-.026 63.206c0 13.952 11.315 25.293 25.267 25.293h177.024c13.978 0 25.293 11.315 25.293 25.267v12.646a75.853 75.853 0 0 1-75.853 75.853h-240.23a25.293 25.293 0 0 1-25.267-25.293V417.203a75.853 75.853 0 0 1 75.827-75.853h353.946a25.293 25.293 0 0 0 25.267-25.292l.077-63.207a25.293 25.293 0 0 0-25.268-25.293H417.152a189.62 189.62 0 0 0-189.62 189.645V771.15c0 13.977 11.316 25.293 25.294 25.293h372.94a170.65 170.65 0 0 0 170.65-170.65V480.384a25.293 25.293 0 0 0-25.267-25.267z"/></svg>'

function guideSidebar(prefix = '', isEn = false): DefaultTheme.SidebarItem[] {
  if (isEn) {
    return [
      {
        text: 'Getting Started',
        items: [
          { text: 'Introduction', link: `${prefix}/pages/010101/` },
          { text: 'Quick Overview', link: `${prefix}/pages/010102/` },
          { text: 'Quick Start', link: `${prefix}/pages/010103/` },
          { text: 'Acknowledgements', link: `${prefix}/pages/010104/` }
        ]
      },
      {
        text: 'Backend Guide',
        items: [
          { text: 'Configuration & Env', link: `${prefix}/pages/010214/` },
          { text: 'Adding a Module', link: `${prefix}/pages/010201/` },
          { text: 'Coding Conventions', link: `${prefix}/pages/010215/` },
          { text: 'Access Control', link: `${prefix}/pages/010202/` },
          { text: 'Data Permissions', link: `${prefix}/pages/010207/` },
          { text: 'Generic Query', link: `${prefix}/pages/010203/` },
          { text: 'Caching', link: `${prefix}/pages/010204/` },
          { text: 'Exception Handling', link: `${prefix}/pages/010205/` },
          { text: 'System Logging', link: `${prefix}/pages/010206/` },
          { text: 'Scheduled Jobs', link: `${prefix}/pages/010208/` },
          { text: 'Code Generator', link: `${prefix}/pages/010209/` },
          { text: 'Locks & Security', link: `${prefix}/pages/010216/` },
          { text: 'API Docs & Push', link: `${prefix}/pages/010217/` },
          { text: 'Storage & Email', link: `${prefix}/pages/010213/` },
          { text: 'Async & Monitoring', link: `${prefix}/pages/010212/` },
          { text: 'Common Utilities', link: `${prefix}/pages/010211/` }
        ]
      },
      {
        text: 'Frontend Guide',
        items: [
          { text: 'Structure & Config', link: `${prefix}/pages/010308/` },
          { text: 'Routing & Permissions', link: `${prefix}/pages/010301/` },
          { text: 'CRUD Quick Start', link: `${prefix}/pages/010302/` },
          { text: 'CRUD Lifecycle', link: `${prefix}/pages/010303/` },
          { text: 'CRUD Components', link: `${prefix}/pages/010304/` },
          { text: 'Data Dictionary', link: `${prefix}/pages/010305/` },
          { text: 'Requests & Errors', link: `${prefix}/pages/010306/` },
          { text: 'Components & Utils', link: `${prefix}/pages/010307/` }
        ]
      },
      {
        text: 'Deployment',
        items: [
          { text: 'Standard Deployment', link: `${prefix}/pages/010401/` },
          { text: 'Container Deployment', link: `${prefix}/pages/010402/` }
        ]
      }
    ]
  }

  return [
    {
      text: '快速开始',
      items: [
        { text: '简介', link: '/pages/010101/' },
        { text: '快速了解', link: '/pages/010102/' },
        { text: '快速开始', link: '/pages/010103/' },
        { text: '特别鸣谢', link: '/pages/010104/' }
      ]
    },
    {
      text: '后端手册',
      items: [
        { text: '配置与环境', link: '/pages/010214/' },
        { text: '新增模块', link: '/pages/010201/' },
        { text: '开发规范', link: '/pages/010215/' },
        { text: '权限控制', link: '/pages/010202/' },
        { text: '数据权限', link: '/pages/010207/' },
        { text: '通用查询', link: '/pages/010203/' },
        { text: '系统缓存', link: '/pages/010204/' },
        { text: '异常处理', link: '/pages/010205/' },
        { text: '系统日志', link: '/pages/010206/' },
        { text: '定时任务', link: '/pages/010208/' },
        { text: '代码生成', link: '/pages/010209/' },
        { text: '锁与安全防护', link: '/pages/010216/' },
        { text: '接口文档与推送', link: '/pages/010217/' },
        { text: '存储与邮件', link: '/pages/010213/' },
        { text: '异步与监控', link: '/pages/010212/' },
        { text: '常用工具类', link: '/pages/010211/' }
      ]
    },
    {
      text: '前端手册',
      items: [
        { text: '结构与配置', link: '/pages/010308/' },
        { text: '路由与权限', link: '/pages/010301/' },
        { text: 'CRUD 快速上手', link: '/pages/010302/' },
        { text: 'CRUD 生命周期', link: '/pages/010303/' },
        { text: 'CRUD 内置组件', link: '/pages/010304/' },
        { text: '数据字典', link: '/pages/010305/' },
        { text: '请求与异常', link: '/pages/010306/' },
        { text: '组件与工具', link: '/pages/010307/' }
      ]
    },
    {
      text: '部署项目',
      items: [
        { text: '常规部署', link: '/pages/010401/' },
        { text: '容器部署', link: '/pages/010402/' }
      ]
    }
  ]
}

function cloudSidebar(prefix = '', isEn = false): DefaultTheme.SidebarItem[] {
  if (isEn) {
    return [
      {
        text: 'Microservices Edition',
        items: [
          { text: 'Quick Start', link: `${prefix}/pages/070101/` },
          { text: 'Nacos Setup', link: `${prefix}/pages/070102/` },
          { text: 'Architecture & Development', link: `${prefix}/pages/070103/` },
          { text: 'Storage & Email', link: `${prefix}/pages/070104/` },
          { text: 'Deployment & Troubleshooting', link: `${prefix}/pages/070105/` }
        ]
      }
    ]
  }

  return [
    {
      text: '微服务版',
      items: [
        { text: '快速上手', link: '/pages/070101/' },
        { text: 'Nacos 安装与配置', link: '/pages/070102/' },
        { text: '架构与开发', link: '/pages/070103/' },
        { text: '对象存储与邮件', link: '/pages/070104/' },
        { text: '部署与排错', link: '/pages/070105/' }
      ]
    }
  ]
}

function mobileSidebar(prefix = '', isEn = false): DefaultTheme.SidebarItem[] {
  if (isEn) {
    return [
      {
        text: 'Mobile Edition',
        items: [
          { text: 'Quick Start', link: `${prefix}/pages/050101/` },
          { text: 'Structure & Config', link: `${prefix}/pages/050102/` },
          { text: 'Development & Extensions', link: `${prefix}/pages/050103/` },
          { text: 'Build & Deployment', link: `${prefix}/pages/050104/` }
        ]
      }
    ]
  }

  return [
    {
      text: '移动端版',
      items: [
        { text: '快速上手', link: '/pages/050101/' },
        { text: '结构与配置', link: '/pages/050102/' },
        { text: '开发与扩展', link: '/pages/050103/' },
        { text: '打包与部署', link: '/pages/050104/' }
      ]
    }
  ]
}

export default defineConfig({
  base: '/',
  cleanUrls: false,
  lastUpdated: true,
  ignoreDeadLinks: 'localhostLinks',
  rewrites,

  vite: {
    server: {
      port: 8080
    },
    resolve: {
      alias: [
        {
          find: /^.*\/VPNavBarMenuGroup\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/CustomNavBarMenuGroup.vue', import.meta.url)
          )
        }
      ]
    }
  },

  sitemap: {
    hostname: 'https://eladmin.vip'
  },

  markdown: {
    lineNumbers: true,
    config(md) {
      const defaultOpen = md.renderer.rules.table_open || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
      const defaultClose = md.renderer.rules.table_close || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
      md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
        `<div class="vp-table-wrap">${defaultOpen(tokens, idx, options, env, self)}`
      md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
        `${defaultClose(tokens, idx, options, env, self)}</div>`
    }
  },

  head: [
    [
      'script',
      {},
      `(function(){try{var k='eladmin-doc-lang';if(localStorage.getItem(k))return;if(/bot|crawl|spider|slurp|bingpreview|lighthouse/i.test(navigator.userAgent))return;var p=location.pathname;if(p==='/en'||p.indexOf('/en/')===0)return;if(p!=='/'&&p!=='/index.html'&&p.indexOf('/pages/')!==0)return;var langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];var hasZh=false;for(var i=0;i<langs.length;i++){if(String(langs[i]||'').toLowerCase().indexOf('zh')===0){hasZh=true;break;}}if(!hasZh&&langs[0]){localStorage.setItem(k,'en');var h=location.hash||'';if(/[^\\x00-\\x7F]/.test(decodeURIComponent(h)))h='';location.replace((p==='/index.html'?'/en/':'/en'+p)+location.search+h);}}catch(e){}})();`
    ],
    [
      'script',
      {},
      `(function(){try{var m=localStorage.getItem('eladmin-doc-theme-mode');var h=document.documentElement;if(m==='read'){h.classList.remove('dark');h.classList.add('el-read-mode');}else if(m==='dark'){h.classList.remove('el-read-mode');h.classList.add('dark');}else if(m==='light'){h.classList.remove('el-read-mode');h.classList.remove('dark');}}catch(e){}})();`
    ],
    ['link', { rel: 'icon', href: '/logo/small.png' }],
    ['meta', { name: 'theme-color', content: '#0284c7' }],
    ['meta', { name: 'baidu-site-verification', content: 'code-kdORRzs7wW' }],
    ['meta', { name: 'sogou_site_verification', content: 'M7FZGnsiqa' }],
    ['meta', { name: '360-site-verification', content: 'f6ae0ca805b4ad57430f50784d798c2e' }],
    [
      'script',
      {},
      `var _hmt = _hmt || [];
(function() {
  var hm = document.createElement("script");
  hm.src = "https://hm.baidu.com/hm.js?a8cc029036ab1e31acc5e8c8a519fe45";
  var s = document.getElementsByTagName("script")[0];
  s.parentNode.insertBefore(hm, s);
})();`
    ]
  ],

  themeConfig: {
    logo: '/logo/small.png',
    outline: [2, 3],

    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: {
                buttonText: '搜索文档',
                buttonAriaLabel: '搜索文档'
              },
              modal: {
                displayDetails: '显示详细列表',
                noResultsText: '无法找到相关结果',
                resetButtonTitle: '清除查询条件',
                backButtonTitle: '关闭搜索',
                footer: {
                  selectText: '选择',
                  selectKeyAriaLabel: '回车选择',
                  navigateText: '切换',
                  navigateUpKeyAriaLabel: '向上切换',
                  navigateDownKeyAriaLabel: '向下切换',
                  closeText: '关闭',
                  closeKeyAriaLabel: '关闭搜索弹窗'
                }
              }
            }
          }
        }
      }
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/elunez', ariaLabel: 'GitHub' },
      { icon: { svg: GITEE_SVG }, link: 'https://gitee.com/elunez', ariaLabel: 'Gitee' }
    ]
  },

  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'ELADMIN 在线文档',
      description: '一个简单且易上手的 Spring Boot 后台管理框架',
      head: [
        ['meta', { name: 'keywords', content: 'eladmin,el-admin,eladmin官网,eladmin在线文档,Spring Boot,Spring Cloud,微服务,Vue 3,后台管理系统' }]
      ],
      themeConfig: {
        nav: [
          {
            text: '开发指南',
            activeMatch: '^/pages/01',
            items: [
              { text: '快速开始', link: '/pages/010101/' },
              { text: '后端手册', link: '/pages/010214/' },
              { text: '前端手册', link: '/pages/010308/' },
              { text: '部署项目', link: '/pages/010401/' }
            ]
          },
          { text: '微服务版', link: '/pages/070101/', activeMatch: '^/pages/07' },
          { text: '移动端版', link: '/pages/050101/', activeMatch: '^/pages/05' },
          { text: '支持项目', link: '/pages/030101/' },
          { text: 'VPS 推荐', link: '/pages/040101/' },
          {
            text: '在线体验',
            items: [
              { text: '桌面端演示', link: 'https://eladmin.vip/demo/' },
              { text: '移动端演示', link: 'https://eladmin.vip/app-demo/' }
            ]
          },
          {
            text: '更多',
            activeMatch: '^/pages/(02|06)',
            items: [
              { text: '更新日志', link: '/pages/060101/' },
              { text: '常见问题', link: '/pages/020101/' }
            ]
          }
        ],
        sidebar: {
          '/pages/01': guideSidebar('', false),
          '/pages/07': cloudSidebar('', false),
          '/pages/05': mobileSidebar('', false),
          '/pages/02': h2SidebarFromMarkdown('faq.md', '/pages/020101/', '问题分类'),
          '/pages/06': h2SidebarFromMarkdown('changelog.md', '/pages/060101/', '版本记录'),
          '/pages/04': h2SidebarFromMarkdown('vps.md', '/pages/040101/', '本页目录')
        },
        editLink: {
          pattern: ({ filePath }) => `https://github.com/elunez/eladmin-doc/edit/master/docs/${filePath}`,
          text: '帮助我们改善此页面'
        },
        lastUpdated: {
          text: '上次更新',
          formatOptions: {
            dateStyle: 'medium',
            timeStyle: 'short'
          }
        },
        docFooter: {
          prev: '上一页',
          next: '下一页'
        },
        outline: {
          level: [2, 3],
          label: '本页目录'
        },
        returnToTopLabel: '返回顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色模式',
        darkModeSwitchTitle: '切换到深色模式',
        langMenuLabel: '切换语言',
        notFound: {
          title: '页面未找到',
          quote: '这里什么都没有，可能链接已经变更或被移除。',
          linkLabel: '返回首页',
          linkText: '返回首页'
        },
        footer: {
          message: '基于 Apache 2.0 许可发布',
          copyright: 'Copyright © 2018-present <a href="https://www.ydyno.com" target="_blank" rel="noopener noreferrer">知了小站</a>'
        }
      }
    },

    en: {
      label: 'English',
      lang: 'en-US',
      title: 'ELADMIN Docs',
      description: 'A clean, practical Spring Boot & Vue 3 admin framework with JPA and MyBatis-Plus editions',
      head: [
        ['meta', { name: 'keywords', content: 'eladmin,Spring Boot admin,Spring Cloud,microservices,Vue 3 admin,RBAC,Spring Data JPA,MyBatis-Plus,open source admin framework' }]
      ],
      themeConfig: {
        nav: [
          {
            text: 'Guide',
            activeMatch: '^/en/pages/01',
            items: [
              { text: 'Getting Started', link: '/en/pages/010101/' },
              { text: 'Backend Guide', link: '/en/pages/010214/' },
              { text: 'Frontend Guide', link: '/en/pages/010308/' },
              { text: 'Deployment', link: '/en/pages/010401/' }
            ]
          },
          { text: 'Cloud', link: '/en/pages/070101/', activeMatch: '^/en/pages/07' },
          { text: 'Mobile', link: '/en/pages/050101/', activeMatch: '^/en/pages/05' },
          { text: 'Sponsor', link: '/en/pages/030101/' },
          { text: 'VPS Guide', link: '/en/pages/040101/' },
          {
            text: 'Live Demo',
            items: [
              { text: 'Desktop Demo', link: 'https://eladmin.vip/demo/' },
              { text: 'Mobile Demo', link: 'https://eladmin.vip/app-demo/' }
            ]
          },
          {
            text: 'More',
            activeMatch: '^/en/pages/(02|06)',
            items: [
              { text: 'Changelog', link: '/en/pages/060101/' },
              { text: 'FAQ', link: '/en/pages/020101/' }
            ]
          }
        ],
        sidebar: {
          '/en/pages/01': guideSidebar('/en', true),
          '/en/pages/07': cloudSidebar('/en', true),
          '/en/pages/05': mobileSidebar('/en', true),
          '/en/pages/02': h2SidebarFromMarkdown('en/faq.md', '/en/pages/020101/', 'Categories'),
          '/en/pages/06': h2SidebarFromMarkdown('en/changelog.md', '/en/pages/060101/', 'Releases'),
          '/en/pages/04': h2SidebarFromMarkdown('en/vps.md', '/en/pages/040101/', 'On This Page')
        },
        editLink: {
          pattern: ({ filePath }) => `https://github.com/elunez/eladmin-doc/edit/master/docs/${filePath}`,
          text: 'Edit this page on GitHub'
        },
        lastUpdated: {
          text: 'Last updated',
          formatOptions: {
            dateStyle: 'medium',
            timeStyle: 'short'
          }
        },
        docFooter: {
          prev: 'Previous page',
          next: 'Next page'
        },
        outline: {
          level: [2, 3],
          label: 'On this page'
        },
        returnToTopLabel: 'Return to top',
        sidebarMenuLabel: 'Menu',
        darkModeSwitchLabel: 'Appearance',
        lightModeSwitchTitle: 'Switch to light theme',
        darkModeSwitchTitle: 'Switch to dark theme',
        langMenuLabel: 'Change language',
        notFound: {
          title: 'Page Not Found',
          quote: 'Nothing here—the link may have moved or been removed.',
          linkLabel: 'Go to home',
          linkText: 'Take me home'
        },
        footer: {
          message: 'Released under the Apache 2.0 License',
          copyright: 'Copyright © 2018-present <a href="https://www.ydyno.com" target="_blank" rel="noopener noreferrer">ELADMIN</a>'
        }
      }
    }
  }
})
