import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitepress'
import type { DefaultTheme } from 'vitepress'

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
      `(function(){try{var k='eladmin-doc-lang';if(localStorage.getItem(k))return;if(/bot|crawl|spider|slurp|bingpreview|lighthouse/i.test(navigator.userAgent))return;var p=location.pathname;if(p==='/en'||p.indexOf('/en/')===0)return;if(p!=='/'&&p!=='/index.html'&&p.indexOf('/pages/')!==0)return;var l=((navigator.languages&&navigator.languages[0])||navigator.language||'').toLowerCase();if(l&&l.indexOf('zh')!==0){localStorage.setItem(k,'en');location.replace((p==='/index.html'?'/en/':'/en'+p)+location.search+location.hash);}}catch(e){}})();`
    ],
    ['link', { rel: 'icon', href: '/logo/small.png' }],
    ['meta', { name: 'keywords', content: 'eladmin,el-admin,eladmin官网,eladmin在线文档,Spring Boot,Vue 3,后台管理系统' }],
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
  hm.src = "//hm.baidu.com/hm.js?a8cc029036ab1e31acc5e8c8a519fe45";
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
                noResultsText: '无法找到相关结果',
                resetButtonTitle: '清除查询条件',
                footer: {
                  selectText: '选择',
                  navigateText: '切换',
                  closeText: '关闭'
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
          { text: '常见问题', link: '/pages/020101/' },
          { text: '更新日志', link: '/pages/060101/' },
          { text: '支持项目', link: '/pages/030101/' },
          { text: 'VPS 推荐', link: '/pages/040101/' },
          { text: '在线体验', link: 'https://eladmin.vip/demo/', noIcon: true }
        ],
        sidebar: {
          '/pages/01': guideSidebar('', false),
          '/pages/02': [
            {
              text: '问题分类',
              items: [
                { text: '环境与启动', link: '/pages/020101/#环境与启动' },
                { text: '权限与登录', link: '/pages/020101/#权限与登录' },
                { text: '开发与接口', link: '/pages/020101/#开发与接口' },
                { text: '升级与部署', link: '/pages/020101/#升级与部署' },
                { text: '问题反馈', link: '/pages/020101/#问题反馈' }
              ]
            }
          ],
          '/pages/06': [
            {
              text: '版本记录',
              items: [
                { text: 'JPA v3.2 / MP v2.2', link: '/pages/060101/#jpa-v3-2-mp-v2-2' },
                { text: 'JPA v3.1 / MP v2.1', link: '/pages/060101/#jpa-v3-1-mp-v2-1' },
                { text: 'JPA v3.0 / MP v2.0', link: '/pages/060101/#jpa-v3-0-mp-v2-0' },
                { text: 'JPA v2.9', link: '/pages/060101/#jpa-v2-9' },
                { text: 'MP v1.3', link: '/pages/060101/#mp-v1-3' },
                { text: 'JPA v2.8', link: '/pages/060101/#jpa-v2-8' },
                { text: 'MP v1.2', link: '/pages/060101/#mp-v1-2' },
                { text: '早期历史版本', link: '/pages/060101/#早期历史版本' }
              ]
            }
          ],
          '/pages/04': [
            {
              text: '本页目录',
              items: [
                { text: '按用途选择', link: '/pages/040101/#按用途选择' },
                { text: '主力系列对比', link: '/pages/040101/#主力系列对比' },
                { text: '常见机房特点', link: '/pages/040101/#常见机房特点' },
                { text: '选购与使用贴士', link: '/pages/040101/#选购与使用贴士' }
              ]
            }
          ]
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
          { text: 'FAQ', link: '/en/pages/020101/' },
          { text: 'Changelog', link: '/en/pages/060101/' },
          { text: 'Sponsor', link: '/en/pages/030101/' },
          { text: 'VPS Guide', link: '/en/pages/040101/' },
          { text: 'Live Demo', link: 'https://eladmin.vip/demo/', noIcon: true }
        ],
        sidebar: {
          '/en/pages/01': guideSidebar('/en', true),
          '/en/pages/02': [
            {
              text: 'Categories',
              items: [
                { text: 'Env & Startup', link: '/en/pages/020101/#environment-startup' },
                { text: 'Permissions & Login', link: '/en/pages/020101/#permissions-login' },
                { text: 'Dev & APIs', link: '/en/pages/020101/#development-apis' },
                { text: 'Upgrade & Deploy', link: '/en/pages/020101/#upgrade-deployment' },
                { text: 'Feedback', link: '/en/pages/020101/#feedback' }
              ]
            }
          ],
          '/en/pages/06': [
            {
              text: 'Releases',
              items: [
                { text: 'JPA v3.2 / MP v2.2', link: '/en/pages/060101/#jpa-v3-2-mp-v2-2' },
                { text: 'JPA v3.1 / MP v2.1', link: '/en/pages/060101/#jpa-v3-1-mp-v2-1' },
                { text: 'JPA v3.0 / MP v2.0', link: '/en/pages/060101/#jpa-v3-0-mp-v2-0' },
                { text: 'JPA v2.9', link: '/en/pages/060101/#jpa-v2-9' },
                { text: 'MP v1.3', link: '/en/pages/060101/#mp-v1-3' },
                { text: 'JPA v2.8', link: '/en/pages/060101/#jpa-v2-8' },
                { text: 'MP v1.2', link: '/en/pages/060101/#mp-v1-2' },
                { text: 'Earlier Releases', link: '/en/pages/060101/#earlier-releases' }
              ]
            }
          ],
          '/en/pages/04': [
            {
              text: 'On This Page',
              items: [
                { text: 'Choosing by Use Case', link: '/en/pages/040101/#choosing-by-use-case' },
                { text: 'Plan Series Comparison', link: '/en/pages/040101/#plan-series-comparison' },
                { text: 'Popular Datacenters', link: '/en/pages/040101/#popular-datacenters' },
                { text: 'Buying & Usage Tips', link: '/en/pages/040101/#buying-usage-tips' }
              ]
            }
          ]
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
        outline: {
          level: [2, 3],
          label: 'On this page'
        },
        footer: {
          message: 'Released under the Apache 2.0 License',
          copyright: 'Copyright © 2018-present <a href="https://www.ydyno.com" target="_blank" rel="noopener noreferrer">ELADMIN</a>'
        }
      }
    }
  }
})
