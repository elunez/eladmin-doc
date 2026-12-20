<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useData, useRoute } from 'vitepress'
import type { DefaultTheme } from 'vitepress'

const props = defineProps<{
  item: DefaultTheme.NavItemWithChildren
}>()

const { site } = useData()
const route = useRoute()
const open = ref(false)

interface FlatLink {
  text: string
  link: string
  target?: string
  rel?: string
}

const links = computed<FlatLink[]>(() =>
  (props.item.items || []).filter((child): child is FlatLink => 'link' in child && typeof child.link === 'string')
)

const firstLink = computed(() => {
  const withLink = props.item as DefaultTheme.NavItemWithChildren & { link?: string }
  return withLink.link || links.value[0]?.link || '/'
})

function isExternal(url: string) {
  return /^https?:\/\//.test(url)
}

function normalizePath(p: string) {
  return p.replace(/index\.html$/, '').replace(/\.html$/, '')
}

function isChildActive(link: string) {
  const current = normalizePath(route.path)
  if (current === link) return true
  const m = link.match(/^((?:\/en)?\/pages\/\d{4})\d{2}\/$/)
  if (m && current.startsWith(m[1])) return true
  return false
}

const isGroupActive = computed(() => {
  const current = normalizePath(route.path)
  const base = site.value.base || '/'
  const rel = current.startsWith(base) ? '/' + current.slice(base.length) : current
  if (props.item.activeMatch) {
    try {
      if (new RegExp(props.item.activeMatch).test(rel)) return true
    } catch {
      // 忽略无效正则
    }
  }
  return links.value.some((child) => isChildActive(child.link))
})

function onFocusOut(event: FocusEvent) {
  const container = event.currentTarget as HTMLElement | null
  const next = event.relatedTarget as Node | null
  if (!container || !next || !container.contains(next)) {
    open.value = false
  }
}

function onTriggerClick(event: MouseEvent) {
  // 触屏设备无法先悬停展开，首次点击先展开下拉菜单供选择，再次点击才直达首项
  if (!open.value && typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) {
    event.preventDefault()
    open.value = true
    return
  }
  open.value = false
}
</script>

<template>
  <div
    class="VPFlyout VPNavBarMenuGroup"
    :class="{ active: isGroupActive, 'is-open': open }"
    @mouseenter="open = true"
    @mouseleave="open = false"
    @focusin="open = true"
    @focusout="onFocusOut"
    @keydown.escape="open = false"
  >
    <a
      class="button"
      :href="firstLink"
      :target="isExternal(firstLink) ? '_blank' : undefined"
      :rel="isExternal(firstLink) ? 'noopener noreferrer' : undefined"
      aria-haspopup="true"
      :aria-expanded="open"
      @click="onTriggerClick"
    >
      <span class="text">
        <span class="label" v-html="item.text"></span>
        <span class="el-nav-caret" aria-hidden="true"></span>
      </span>
    </a>

    <div class="menu">
      <div class="VPMenu">
        <div class="items">
          <div v-for="child in links" :key="child.link" class="VPMenuLink">
            <a
              class="VPLink link"
              :class="{ active: isChildActive(child.link) }"
              :href="child.link"
              :target="child.target || (isExternal(child.link) ? '_blank' : undefined)"
              :rel="child.rel || (isExternal(child.link) ? 'noopener noreferrer' : undefined)"
              @click="open = false"
            >
              {{ child.text }}
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
