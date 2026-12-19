import { nextTick } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Layout from './Layout.vue'
import VpsAd from './components/VpsAd.vue'
import SupportPage from './components/SupportPage.vue'
import HomePage from './components/HomePage.vue'
import './custom.css'

function createRouteProgress() {
  let bar: HTMLDivElement | null = null
  let active = false
  let progress = 0
  let trickleTimer: number | undefined
  let fadeTimer: number | undefined
  let resetTimer: number | undefined

  const ensureBar = () => {
    if (bar && bar.isConnected) return bar
    bar = document.createElement('div')
    bar.id = 'el-route-progress'
    bar.setAttribute('aria-hidden', 'true')
    document.body.appendChild(bar)
    return bar
  }

  const clearTimers = () => {
    window.clearInterval(trickleTimer)
    window.clearTimeout(fadeTimer)
    window.clearTimeout(resetTimer)
    trickleTimer = undefined
    fadeTimer = undefined
    resetTimer = undefined
  }

  const start = () => {
    const el = ensureBar()
    clearTimers()
    active = true
    progress = 0.28

    el.style.transition = 'none'
    el.style.opacity = '1'
    el.style.transform = 'scaleX(0)'
    void el.offsetWidth

    el.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease'
    el.style.transform = `scaleX(${progress})`

    trickleTimer = window.setInterval(() => {
      if (!active || !bar) return
      progress = Math.min(progress + (0.9 - progress) * 0.22, 0.9)
      bar.style.transform = `scaleX(${progress})`
    }, 160)
  }

  const done = () => {
    if (!active || !bar) return
    const el = bar
    clearTimers()
    active = false
    progress = 1

    el.style.transition = 'transform 0.18s ease-out, opacity 0.22s ease'
    el.style.transform = 'scaleX(1)'

    fadeTimer = window.setTimeout(() => {
      el.style.opacity = '0'
      resetTimer = window.setTimeout(() => {
        el.style.transition = 'none'
        el.style.transform = 'scaleX(0)'
        progress = 0
      }, 220)
    }, 180)
  }

  return { start, done }
}

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router }) {
    app.component('VpsAd', VpsAd)
    app.component('SupportPage', SupportPage)
    app.component('HomePage', HomePage)

    if (typeof window !== 'undefined') {
      const routeProgress = createRouteProgress()
      const isHomePath = (pathname: string) =>
        pathname === '/' ||
        pathname === '/index.html' ||
        pathname === '/en' ||
        pathname === '/en/' ||
        pathname === '/en/index.html'

      let finishViewTransition: (() => void) | null = null
      let vtSafetyTimer: number | undefined

      const releaseViewTransition = () => {
        if (vtSafetyTimer !== undefined) {
          window.clearTimeout(vtSafetyTimer)
          vtSafetyTimer = undefined
        }
        if (finishViewTransition) {
          const done = finishViewTransition
          finishViewTransition = null
          done()
        }
      }

      // 记录用户通过顶栏/移动端语言切换器的手动选择，避免后续被自动跳转覆盖
      document.addEventListener(
        'click',
        (event) => {
          const target = event.target as HTMLElement | null
          const link = target?.closest(
            '.VPNavBarTranslations a, .VPNavScreenTranslations a, .VPNavBarExtra .group.translations a'
          ) as HTMLAnchorElement | null
          if (!link) return
          try {
            const href = link.getAttribute('href') || ''
            const nextPath = new URL(href, window.location.href).pathname
            const lang = nextPath === '/en' || nextPath.startsWith('/en/') ? 'en' : 'zh'
            window.localStorage.setItem('eladmin-doc-lang', lang)
          } catch {
            // 忽略无痕模式或受限环境下的存储异常
          }
        },
        true
      )

      router.onBeforeRouteChange = (to) => {
        try {
          const nextUrl = new URL(to, window.location.href)
          if (nextUrl.pathname === window.location.pathname) return
        } catch {
          // 忽略异常 URL，回退为正常触发
        }
        routeProgress.start()
      }

      // 仅在「首页 ↔ 内页」跨布局切换时触发极轻 View Transition 淡入淡出，同布局页保持秒切
      router.onAfterPageLoad = (to) => {
        const doc = document as Document & {
          startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> }
        }
        if (
          typeof doc.startViewTransition !== 'function' ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return
        }

        let nextPath = to
        try {
          nextPath = new URL(to, window.location.href).pathname
        } catch {
          // 保留原路径值
        }

        if (isHomePath(router.route.path) === isHomePath(nextPath)) {
          return
        }

        releaseViewTransition()

        return new Promise<void>((resolveReady) => {
          try {
            doc.startViewTransition!(() => {
              return new Promise<void>((resolveDone) => {
                finishViewTransition = resolveDone
                vtSafetyTimer = window.setTimeout(releaseViewTransition, 300)
                resolveReady()
              })
            })
          } catch {
            releaseViewTransition()
            resolveReady()
          }
        })
      }

      router.onAfterRouteChange = async (to) => {
        if (finishViewTransition) {
          await nextTick()
          await nextTick()
          releaseViewTransition()
        }
        routeProgress.done()
        const hmt = (window as unknown as { _hmt?: Array<unknown[]> })._hmt
        if (hmt && to) {
          hmt.push(['_trackPageview', to])
        }
      }
    }
  }
} satisfies Theme
