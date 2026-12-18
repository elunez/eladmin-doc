<script setup lang="ts">
import { computed } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { useData } from 'vitepress'
import VpsAd from './components/VpsAd.vue'

const { Layout } = DefaultTheme
const { frontmatter } = useData()

const isVpsPage = computed(() => frontmatter.value.pageClass === 'vps-page')

const isAdHiddenPage = computed(() => {
  if (frontmatter.value.layout === 'home') return true
  const cls = frontmatter.value.pageClass
  return cls === 'el-home-page' || cls === 'support-page-view' || cls === 'vps-page'
})

// 除首页、支持项目、VPS 推荐页外，宽屏下统一在右下角固定悬浮展示
const showFloatAd = computed(() => !isAdHiddenPage.value)
</script>

<template>
  <Layout>
    <template #sidebar-nav-before>
      <VpsAd v-if="!isVpsPage" variant="sidebar" />
    </template>
    <template #aside-bottom>
      <VpsAd v-if="showFloatAd" variant="float" />
    </template>
  </Layout>
</template>
