<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const usdtAddress = '0x3b001eb604ad292ee30bc4e2d5d42cc63e746c9a'
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

const copy = computed(() =>
  isEn.value
    ? {
        lead: 'ELADMIN is free and open-source under Apache 2.0. If it saved you time, starring the repository or buying the author a drink goes a long way toward keeping it maintained.',
        jpaRepo: 'GitHub · JPA',
        mpRepo: 'GitHub · MP',
        giteeJpaRepo: 'Gitee · JPA',
        giteeMpRepo: 'Gitee · MP',
        wechatTitle: 'WeChat Pay',
        wechatSub: 'Scan with WeChat',
        wechatAlt: 'WeChat Pay QR code',
        wechatHint: 'Appreciation code',
        alipayTitle: 'Alipay',
        alipaySub: 'Scan with Alipay',
        alipayAlt: 'Alipay QR code',
        alipayHint: 'Appreciation code',
        usdtTitle: 'USDT',
        usdtSub: 'BSC (BEP-20) network only',
        usdtAlt: 'USDT BEP-20 QR code',
        copyBtn: 'Copy',
        copiedBtn: 'Copied',
        thanks: 'Thank you to every developer who contributes code, reports issues, or supports ELADMIN.'
      }
    : {
        lead: 'ELADMIN 长期以 Apache 2.0 协议免费开源维护。如果这个项目为你节省了开发时间，欢迎前往仓库点个 Star，或扫码请作者喝杯咖啡。',
        jpaRepo: 'GitHub · JPA 版',
        mpRepo: 'GitHub · MP 版',
        giteeJpaRepo: 'Gitee · JPA 版',
        giteeMpRepo: 'Gitee · MP 版',
        wechatTitle: '微信赞赏',
        wechatSub: '使用微信扫一扫',
        wechatAlt: '微信赞赏码',
        wechatHint: '个人赞赏码',
        alipayTitle: '支付宝',
        alipaySub: '使用支付宝扫一扫',
        alipayAlt: '支付宝赞赏码',
        alipayHint: '个人赞赏码',
        usdtTitle: 'USDT',
        usdtSub: '仅支持 BSC 网络',
        usdtAlt: 'USDT BEP-20 收款码',
        copyBtn: '复制',
        copiedBtn: '已复制',
        thanks: '感谢每一位提交代码、反馈问题或支持 ELADMIN 的朋友。'
      }
)

function markCopied() {
  copied.value = true
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copied.value = false
  }, 2000)
}

function fallbackCopy(text: string) {
  const input = document.createElement('textarea')
  input.value = text
  input.setAttribute('readonly', '')
  input.style.position = 'fixed'
  input.style.opacity = '0'
  document.body.appendChild(input)
  input.select()
  try {
    document.execCommand('copy')
    markCopied()
  } catch {
    // 忽略浏览器不支持时的复制异常
  }
  document.body.removeChild(input)
}

function copyUsdtAddress() {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(usdtAddress).then(markCopied).catch(() => fallbackCopy(usdtAddress))
  } else {
    fallbackCopy(usdtAddress)
  }
}

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div class="support-page">
    <div class="support-head">
      <p class="support-lead">{{ copy.lead }}</p>
      <div class="support-links">
        <a class="support-link" href="https://github.com/elunez/eladmin" target="_blank" rel="noopener noreferrer">{{ copy.jpaRepo }} ↗</a>
        <a class="support-link" href="https://github.com/elunez/eladmin-mp" target="_blank" rel="noopener noreferrer">{{ copy.mpRepo }} ↗</a>
        <a class="support-link" href="https://gitee.com/elunez/eladmin" target="_blank" rel="noopener noreferrer">{{ copy.giteeJpaRepo }} ↗</a>
        <a class="support-link" href="https://gitee.com/elunez/eladmin-mp" target="_blank" rel="noopener noreferrer">{{ copy.giteeMpRepo }} ↗</a>
      </div>
    </div>

    <div class="support-grid">
      <div class="support-col">
        <div class="support-col-head">
          <span class="support-dot is-wechat" aria-hidden="true"></span>
          <span class="support-title">{{ copy.wechatTitle }}</span>
        </div>
        <div class="support-sub">{{ copy.wechatSub }}</div>
        <div class="support-qr-box">
          <img class="support-qr-img" src="/images/donate/wechat.png" :alt="copy.wechatAlt" />
        </div>
        <div class="support-foot-text">{{ copy.wechatHint }}</div>
      </div>

      <div class="support-col">
        <div class="support-col-head">
          <span class="support-dot is-alipay" aria-hidden="true"></span>
          <span class="support-title">{{ copy.alipayTitle }}</span>
        </div>
        <div class="support-sub">{{ copy.alipaySub }}</div>
        <div class="support-qr-box">
          <img class="support-qr-img" src="/images/donate/alipay.jpg" :alt="copy.alipayAlt" />
        </div>
        <div class="support-foot-text">{{ copy.alipayHint }}</div>
      </div>

      <div class="support-col">
        <div class="support-col-head">
          <span class="support-dot is-usdt" aria-hidden="true"></span>
          <span class="support-title">{{ copy.usdtTitle }}</span>
          <span class="support-net">BEP-20</span>
        </div>
        <div class="support-sub">{{ copy.usdtSub }}</div>
        <div class="support-qr-box">
          <img class="support-qr-img" src="/images/donate/usdt-bep20.jpg" :alt="copy.usdtAlt" />
        </div>
        <div class="support-addr">
          <code class="support-addr-text" :title="usdtAddress">0x3b00...6c9a</code>
          <button
            type="button"
            class="support-copy-btn"
            :class="{ 'is-copied': copied }"
            @click="copyUsdtAddress"
          >
            {{ copied ? copy.copiedBtn : copy.copyBtn }}
          </button>
        </div>
      </div>
    </div>

    <p class="support-thanks">{{ copy.thanks }}</p>
  </div>
</template>
