<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'

type ThemeMode = 'auto' | 'light' | 'dark' | 'read'

const MODE_KEY = 'eladmin-doc-theme-mode'
const VP_APPEARANCE_KEY = 'vitepress-theme-appearance'

const { isDark, lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const open = ref(false)
const showBackTop = ref(false)
const mode = ref<ThemeMode>('auto')
const rootEl = ref<HTMLElement | null>(null)

let syncingInternal = false
let mediaQuery: MediaQueryList | null = null
let scrollRaf = 0

const copy = computed(() =>
  isEn.value
    ? {
        backTopTitle: 'Back to top',
        btnTitle: 'Theme mode',
        items: [
          { id: 'auto' as ThemeMode, label: 'System' },
          { id: 'light' as ThemeMode, label: 'Light' },
          { id: 'dark' as ThemeMode, label: 'Dark' },
          { id: 'read' as ThemeMode, label: 'Reading' }
        ]
      }
    : {
        backTopTitle: '回到顶部',
        btnTitle: '切换主题模式',
        items: [
          { id: 'auto' as ThemeMode, label: '跟随系统' },
          { id: 'light' as ThemeMode, label: '浅色模式' },
          { id: 'dark' as ThemeMode, label: '深色模式' },
          { id: 'read' as ThemeMode, label: '阅读模式' }
        ]
      }
)

function readStoredMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(MODE_KEY)
    if (saved === 'auto' || saved === 'light' || saved === 'dark' || saved === 'read') {
      return saved
    }
    const vp = window.localStorage.getItem(VP_APPEARANCE_KEY)
    if (vp === 'dark') return 'dark'
    if (vp === 'light') return 'light'
  } catch {
    // 忽略受限存储环境
  }
  return 'auto'
}

function applyMode(next: ThemeMode, persist = true) {
  mode.value = next
  if (typeof window === 'undefined') return

  syncingInternal = true
  const html = document.documentElement

  if (next === 'read') {
    isDark.value = false
    html.classList.remove('dark')
    html.classList.add('el-read-mode')
  } else {
    html.classList.remove('el-read-mode')
    const targetDark =
      next === 'dark'
        ? true
        : next === 'light'
          ? false
          : !!window.matchMedia('(prefers-color-scheme: dark)').matches
    isDark.value = targetDark
    html.classList.toggle('dark', targetDark)
  }

  if (persist) {
    try {
      window.localStorage.setItem(MODE_KEY, next)
      const vpVal = next === 'auto' ? 'auto' : next === 'dark' ? 'dark' : 'light'
      // 延迟一微任务覆盖 VueUse useDark 的默认写入，保证 auto 模式刷新后仍跟随系统
      Promise.resolve().then(() => {
        try {
          window.localStorage.setItem(VP_APPEARANCE_KEY, vpVal)
        } catch {
          // 忽略存储异常
        }
      })
    } catch {
      // 忽略受限存储环境
    }
  }

  Promise.resolve().then(() => {
    syncingInternal = false
  })
}

function selectMode(next: ThemeMode) {
  applyMode(next, true)
  open.value = false
}

function scrollToTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}

function updateBackTop() {
  showBackTop.value = window.scrollY > 240
}

function onScroll() {
  if (scrollRaf) return
  scrollRaf = window.requestAnimationFrame(() => {
    scrollRaf = 0
    updateBackTop()
  })
}

function onDocumentClick(event: MouseEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (rootEl.value && target && !rootEl.value.contains(target)) {
    open.value = false
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    open.value = false
  }
}

function onSystemSchemeChange(event: MediaQueryListEvent) {
  if (mode.value !== 'auto') return
  syncingInternal = true
  isDark.value = event.matches
  document.documentElement.classList.toggle('dark', event.matches)
  Promise.resolve().then(() => {
    syncingInternal = false
  })
}

// 兼容移动端汉堡菜单原生深浅开关操作，保持状态同步
watch(isDark, (dark) => {
  if (syncingInternal || typeof window === 'undefined') return
  document.documentElement.classList.remove('el-read-mode')
  const synced: ThemeMode = dark ? 'dark' : 'light'
  mode.value = synced
  try {
    window.localStorage.setItem(MODE_KEY, synced)
  } catch {
    // 忽略存储异常
  }
})

onMounted(() => {
  applyMode(readStoredMode(), false)
  updateBackTop()
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('scroll', onScroll, { passive: true })
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', onSystemSchemeChange)
})

onBeforeUnmount(() => {
  if (scrollRaf) {
    window.cancelAnimationFrame(scrollRaf)
    scrollRaf = 0
  }
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('scroll', onScroll)
  mediaQuery?.removeEventListener('change', onSystemSchemeChange)
})
</script>

<template>
  <div ref="rootEl" class="el-theme-fab" :class="{ 'is-open': open }">
    <Transition name="el-fab-fade">
      <button
        v-show="showBackTop"
        type="button"
        class="el-fab-circle el-backtop-btn"
        :aria-label="copy.backTopTitle"
        :title="copy.backTopTitle"
        @click="scrollToTop"
      >
        <svg class="el-theme-fab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5.5 6.5h13" />
          <path d="M12 18.5V6.8" />
          <path d="M7.2 11.6 12 6.8l4.8 4.8" />
        </svg>
      </button>
    </Transition>

    <div class="el-theme-fab-slot">
      <Transition name="el-fab-pop">
        <div
          v-show="open"
          class="el-theme-fab-menu"
          role="menu"
          :aria-label="copy.btnTitle"
        >
          <button
            v-for="item in copy.items"
            :key="item.id"
            type="button"
            role="menuitemradio"
            :aria-checked="mode === item.id"
            class="el-theme-fab-item"
            :class="{ 'is-active': mode === item.id }"
            @click="selectMode(item.id)"
          >
            <span class="el-theme-fab-item-icon" aria-hidden="true">
              <!-- 跟随系统 -->
              <svg v-if="item.id === 'auto'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
                <path d="m9.5 15 2.5-6 2.5 6M10.4 13h3.2" />
              </svg>
              <!-- 浅色模式 -->
              <svg v-else-if="item.id === 'light'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <!-- 深色模式 -->
              <svg v-else-if="item.id === 'dark'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                <path d="M19 3v3M20.5 4.5h-3" />
              </svg>
              <!-- 阅读模式 -->
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v14.5a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 15.5v-10Z" />
                <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v14.5a1.5 1.5 0 0 1 1.5-1.5h6a2.5 2.5 0 0 0 2.5-2.5v-10Z" />
              </svg>
            </span>
            <span class="el-theme-fab-item-label">{{ item.label }}</span>
            <svg
              v-if="mode === item.id"
              class="el-theme-fab-check"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m3.5 8.5 3 3 6-6.5" />
            </svg>
          </button>
        </div>
      </Transition>

      <button
        type="button"
        class="el-fab-circle el-theme-fab-btn"
        :aria-label="copy.btnTitle"
        :title="copy.btnTitle"
        aria-haspopup="menu"
        :aria-expanded="open"
        @click="open = !open"
      >
        <svg class="el-theme-fab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 5c.9 2 5.1 2 6 0l3.3 1.1L21 9.8l-2.8 2-1.7-1.3V19h-9v-8.5l-1.7 1.3-2.8-2 2.7-3.7Z" />
        </svg>
      </button>
    </div>
  </div>
</template>
