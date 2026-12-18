<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

defineProps<{
  variant: 'sidebar' | 'aside' | 'float'
}>()

const { lang } = useData()
const dismissed = ref(false)

const isEn = computed(() => lang.value.startsWith('en'))
const guideHref = computed(() => (isEn.value ? '/en/pages/040101/' : '/pages/040101/'))
const affUrl = 'https://bwh81.net/aff.php?aff=70876'

const copy = computed(() =>
  isEn.value
    ? {
        sponsorLabel: 'Recommended',
        sidebarTag: 'Pick',
        sidebarTitle: 'BandwagonHost',
        sidebarDesc: 'CN2 GIA · KVM · Alipay',
        sidebarGuide: 'VPS buying guide',
        floatName: 'BandwagonHost',
        floatSub: 'KVM VPS Hosting',
        floatDesc: 'Low-latency global VPS',
        floatTags: ['CN2 GIA', 'Multi-DC'],
        floatBtn: 'Visit official site',
        floatClose: 'Dismiss'
      }
    : {
        sponsorLabel: '推荐',
        sidebarTag: '推荐',
        sidebarTitle: '搬瓦工 VPS',
        sidebarDesc: 'CN2 GIA · 免备案 · 支付宝',
        sidebarGuide: 'VPS 推荐与选购指南',
        floatName: '搬瓦工 VPS',
        floatSub: 'BandwagonHost',
        floatDesc: '海外建站 · 高速稳定代理',
        floatTags: ['CN2 GIA', '多机房切换'],
        floatBtn: '前往官网查看',
        floatClose: '关闭'
      }
)
</script>

<template>
  <div v-if="variant === 'sidebar'" class="bwg-ad-sidebar-wrap">
    <a class="bwg-ad-sidebar" :href="affUrl" target="_blank" rel="noopener noreferrer">
      <span class="bwg-ad-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5a14.5 14.5 0 0 1 3.8 9.5A14.5 14.5 0 0 1 12 21.5 14.5 14.5 0 0 1 8.2 12 14.5 14.5 0 0 1 12 2.5Z" />
        </svg>
      </span>
      <div class="bwg-ad-sidebar-body">
        <div class="bwg-ad-sidebar-head">
          <span class="bwg-ad-title">{{ copy.sidebarTitle }}</span>
          <span class="bwg-ad-tag-soft">{{ copy.sidebarTag }}</span>
        </div>
        <div class="bwg-ad-desc">{{ copy.sidebarDesc }}</div>
      </div>
    </a>
    <a class="bwg-ad-sidebar-guide" :href="guideHref">{{ copy.sidebarGuide }} →</a>
  </div>

  <div v-else-if="(variant === 'float' || variant === 'aside') && !dismissed" :class="variant === 'aside' ? 'bwg-ad-aside-wrap' : 'bwg-ad-float-wrap'">
    <button
      type="button"
      class="bwg-ad-float-close"
      :aria-label="copy.floatClose"
      @click="dismissed = true"
    >
      ×
    </button>
    <a class="bwg-ad-float" :href="affUrl" target="_blank" rel="noopener noreferrer">
      <span class="bwg-ad-float-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5a14.5 14.5 0 0 1 3.8 9.5A14.5 14.5 0 0 1 12 21.5 14.5 14.5 0 0 1 8.2 12 14.5 14.5 0 0 1 12 2.5Z" />
        </svg>
      </span>
      <span class="bwg-ad-float-name">{{ copy.floatName }}</span>
      <span class="bwg-ad-float-sub">{{ copy.floatSub }}</span>
      <span class="bwg-ad-float-divider" aria-hidden="true" />
      <span class="bwg-ad-float-desc">{{ copy.floatDesc }}</span>
      <span class="bwg-ad-float-tags">
        <span v-for="tag in copy.floatTags" :key="tag" class="bwg-ad-float-tag">{{ tag }}</span>
      </span>
      <span class="bwg-ad-float-btn">{{ copy.floatBtn }} →</span>
    </a>
  </div>
</template>
