/** 插入自定义html模块 (可用于插入广告模块等)
 * {
 *   homeSidebarB: htmlString, 首页侧边栏底部
 *
 *   sidebarT: htmlString, 全局左侧边栏顶部
 *   sidebarB: htmlString, 全局左侧边栏底部
 *
 *   pageT: htmlString, 全局页面顶部
 *   pageB: htmlString, 全局页面底部
 *   pageTshowMode: string, 页面顶部-显示方式：未配置默认全局；'article' => 仅文章页①； 'custom' => 仅自定义页①
 *   pageBshowMode: string, 页面底部-显示方式：未配置默认全局；'article' => 仅文章页①； 'custom' => 仅自定义页①
 *
 *   windowLB: htmlString, 全局左下角②
 *   windowRB: htmlString, 全局右下角②
 * }
 *
 * ①注：在.md文件front matter配置`article: false`的页面是自定义页，未配置的默认是文章页（首页除外）。
 * ②注：windowLB 和 windowRB：1.展示区块宽高最大是200*200px。2.请给自定义元素定一个不超过200px的固定宽高。3.在屏宽小于960px时无论如何都不会显示。
 */
const BWG_ICON_SVG = `<svg class="bwg-ad-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/></svg>`;

module.exports = {
  sidebarT: `
    <div class="bwg-ad-sidebar-wrap">
      <a class="bwg-ad-sidebar" href="https://bwh81.net/aff.php?aff=70876" target="_blank" rel="noopener noreferrer">
        <span class="bwg-ad-logo bwg-ad-logo-sidebar">${BWG_ICON_SVG}</span>
        <span class="bwg-ad-body">
          <span class="bwg-ad-title-row">
            <span class="bwg-ad-title">搬瓦工 VPS</span>
            <span class="bwg-ad-badge">推荐</span>
          </span>
          <span class="bwg-ad-desc">CN2 GIA · 海外免备案 · 支付宝</span>
        </span>
      </a>
      <a class="bwg-ad-sidebar-guide" href="/pages/040101/">VPS 推荐与选购指南 →</a>
    </div>
  `,
  windowRB: `
    <div class="bwg-ad-float-wrap">
      <a class="bwg-ad-float" href="https://bwh81.net/aff.php?aff=70876" target="_blank" rel="noopener noreferrer">
        <div class="bwg-ad-float-head">
          <span class="bwg-ad-logo bwg-ad-logo-sm">${BWG_ICON_SVG}</span>
          <div class="bwg-ad-float-brand">
            <div class="bwg-ad-float-name">搬瓦工 VPS</div>
            <div class="bwg-ad-float-sub">BandwagonHost</div>
          </div>
        </div>
        <div class="bwg-ad-float-desc">海外建站 · 高速稳定代理</div>
        <div class="bwg-ad-float-tags">
          <span class="bwg-ad-tag">CN2 GIA</span>
          <span class="bwg-ad-tag">多机房切换</span>
        </div>
        <div class="bwg-ad-float-btn">前往官网查看 →</div>
      </a>
    </div>
  `
};
