/**
 * 字体加载（导入 Aurora Kit 时自动执行一次）
 * 思源黑体 Noto Sans SC（正文）· JetBrains Mono（代码）· Barlow（数字回退；本机装有 D-DIN PRO 时优先使用）
 * 之所以不放在 styles.css：@import url() 被 Tailwind 内联后不在样式表最前面，浏览器会忽略它。
 */
const FONTS_HREF = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&family=Barlow:wght@400;500;600;700&display=swap'

if (typeof document !== 'undefined' && !document.querySelector('link[data-aurora-fonts]')) {
  for (const href of ['https://fonts.googleapis.com', 'https://fonts.gstatic.com']) {
    const pre = document.createElement('link')
    pre.rel = 'preconnect'
    pre.href = href
    if (href.includes('gstatic')) pre.crossOrigin = ''
    document.head.appendChild(pre)
  }
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = FONTS_HREF
  link.dataset.auroraFonts = ''
  document.head.appendChild(link)
}

export {}
