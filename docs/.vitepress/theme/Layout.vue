<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { useData, useRoute } from 'vitepress'
import VpsAd from './components/VpsAd.vue'
import ThemeModeFab from './components/ThemeModeFab.vue'

const { Layout } = DefaultTheme
const { frontmatter } = useData()
const route = useRoute()

const isVpsPage = computed(() => frontmatter.value.pageClass === 'vps-page')

const isAdHiddenPage = computed(() => {
  if (frontmatter.value.layout === 'home') return true
  const cls = frontmatter.value.pageClass
  return cls === 'el-home-page' || cls === 'support-page-view' || cls === 'vps-page'
})

// 除首页、支持项目、VPS 推荐页外，宽屏下统一在右下角固定悬浮展示
const showFloatAd = computed(() => !isAdHiddenPage.value)

interface HashSidebarEntry {
  item: Element
  link: HTMLAnchorElement
  id: string
}

let cleanupHashSpy: (() => void) | null = null

function normalizePathname(pathname: string) {
  return decodeURI(pathname).replace(/index\.html$/, '').replace(/\.html$/, '')
}

function decodeHashId(hash: string) {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

function setupHashSidebarSpy() {
  cleanupHashSpy?.()
  cleanupHashSpy = null
  if (typeof window === 'undefined') return

  const sidebar = document.querySelector('.VPSidebar')
  if (!sidebar) return

  const currentPath = normalizePathname(window.location.pathname)
  const items = Array.from(sidebar.querySelectorAll('.VPSidebarItem.level-1.is-link'))
  const entries: HashSidebarEntry[] = []

  for (const item of items) {
    item.removeAttribute('data-el-hash-active')
    const link = item.querySelector(':scope > .item > a.link') as HTMLAnchorElement | null
    if (!link) continue
    try {
      const url = new URL(link.getAttribute('href') || '', window.location.href)
      if (url.origin === window.location.origin && normalizePathname(url.pathname) === currentPath && url.hash) {
        const id = decodeHashId(url.hash)
        if (id) entries.push({ item, link, id })
      }
    } catch {
      // 忽略异常链接
    }
  }

  if (entries.length === 0) {
    sidebar.removeAttribute('data-el-hash-sidebar')
    return
  }

  sidebar.setAttribute('data-el-hash-sidebar', 'true')

  let activeId = ''
  let clickLockUntil = 0
  let rafId = 0

  const setActive = (id: string) => {
    if (!id || id === activeId) return
    activeId = id
    for (const entry of entries) {
      if (entry.id === id) {
        entry.item.setAttribute('data-el-hash-active', 'true')
      } else {
        entry.item.removeAttribute('data-el-hash-active')
      }
    }
  }

  const updateByScroll = () => {
    if (Date.now() < clickLockUntil) return
    const atBottom =
      window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8
    if (atBottom) {
      setActive(entries[entries.length - 1].id)
      return
    }
    let matched = entries[0].id
    for (const entry of entries) {
      const target = document.getElementById(entry.id)
      if (!target) continue
      if (target.getBoundingClientRect().top <= 128) {
        matched = entry.id
      }
    }
    setActive(matched)
  }

  const onScroll = () => {
    if (rafId) return
    rafId = window.requestAnimationFrame(() => {
      rafId = 0
      updateByScroll()
    })
  }

  const onHashChange = () => {
    const id = decodeHashId(window.location.hash)
    if (id && entries.some((entry) => entry.id === id)) {
      clickLockUntil = Date.now() + 450
      setActive(id)
    }
  }

  const onSidebarClick = (event: Event) => {
    const target = event.target as HTMLElement | null
    const anchor = target?.closest('a.link') as HTMLAnchorElement | null
    if (!anchor) return
    const matched = entries.find((entry) => entry.link === anchor)
    if (!matched) return
    clickLockUntil = Date.now() + 450
    setActive(matched.id)
  }

  const initialId = decodeHashId(window.location.hash)
  if (initialId && entries.some((entry) => entry.id === initialId)) {
    setActive(initialId)
  } else {
    updateByScroll()
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('hashchange', onHashChange)
  sidebar.addEventListener('click', onSidebarClick)

  cleanupHashSpy = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('hashchange', onHashChange)
    sidebar.removeEventListener('click', onSidebarClick)
    sidebar.removeAttribute('data-el-hash-sidebar')
    for (const entry of entries) {
      entry.item.removeAttribute('data-el-hash-active')
    }
  }
}

onMounted(() => {
  nextTick(setupHashSidebarSpy)
})

watch(
  () => route.path,
  () => {
    nextTick(() => {
      nextTick(setupHashSidebarSpy)
    })
  }
)

onBeforeUnmount(() => {
  cleanupHashSpy?.()
  cleanupHashSpy = null
})
</script>

<template>
  <Layout>
    <template #sidebar-nav-before>
      <VpsAd v-if="!isVpsPage" variant="sidebar" />
    </template>
    <template #aside-bottom>
      <VpsAd v-if="showFloatAd" variant="float" />
    </template>
    <template #layout-bottom>
      <ThemeModeFab />
    </template>
  </Layout>
</template>
