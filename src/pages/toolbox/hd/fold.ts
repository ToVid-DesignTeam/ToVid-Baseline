import { useCallback, useEffect, useRef, useState } from 'react'
import { scrollParent } from './parts'

/** 展开后历史区顶部与吸顶栏的间距 */
const GAP = 16
/** 与历史区 height 过渡时长一致，期间页面持续贴底以同步上推工作台 */
const EXPAND_MS = 520
/** 新任务行闪烁总时长（0.8s × 3） */
const FLASH_MS = 2400

type Phase = 'fold' | 'opening' | 'open' | 'closing'

/**
 * 百宝箱工具页的历史区折叠 / 展开（一键高清、消除字幕共用）。
 * 页面为纵向 Flex（min-height var(--app-vh)，由外层内容区原生滚动）：吸顶栏 / 主工作台（自然高度）/ 历史区。
 * 折叠态历史区 flex 占满剩余空间，min-height 为「表头 + 3 行 + 安全边距」；工作台再增高时页面整体变长并滚动。
 * 展开 / 收起时临时改用实测像素高度做过渡：展开到当前页（最多 10 行）+ 分页栏的完整高度，完成后改为 auto；
 * 收起回到 Flex 的剩余空间后即还原为 Flex。列表内部始终不滚动。
 * root 挂在页面根节点（需带 .hd-page 以提供尺寸变量，首个子元素为吸顶栏），hist 挂在历史区。
 */
export function useFoldHistory() {
  const [phase, setPhase] = useState<Phase>('fold')
  const [height, setHeight] = useState<number | 'auto'>()
  const [fresh, setFresh] = useState<Set<string>>()
  const root = useRef<HTMLDivElement>(null)
  const hist = useRef<HTMLElement>(null)

  /** 实测：fold = 折叠态 Flex 剩余空间（不低于 min-height），full = 表格完整高度 + 分页栏，top = 历史区在滚动内容中的位置 */
  const measure = useCallback(() => {
    const r = root.current
    const h = hist.current
    if (!r || !h) return null
    const sc = scrollParent(r)
    const css = getComputedStyle(r)
    const safe = parseFloat(css.getPropertyValue('--safe-bottom-margin')) || 0
    const foot = parseFloat(css.getPropertyValue('--hd-foot')) || 0
    const min = parseFloat(getComputedStyle(h).minHeight) || 0
    const vh = sc?.clientHeight ?? window.innerHeight
    const origin = sc ? sc.getBoundingClientRect().top - sc.scrollTop : -window.scrollY
    const top = h.getBoundingClientRect().top - origin
    const table = h.querySelector('table')?.offsetHeight ?? 0
    return { sc, top, fold: Math.max(min, Math.floor(vh - top - safe)), full: Math.max(min, Math.ceil(table + foot)) }
  }, [])

  /** 由 Flex / auto 切到可过渡的像素高度：先固定当前高度并强制回流 */
  const pin = (h: HTMLElement) => {
    h.style.flex = 'none'
    h.style.height = `${h.offsetHeight}px`
    void h.offsetHeight
  }

  const expand = useCallback(() => {
    const h = hist.current
    const m = measure()
    if (!h || !m) return
    pin(h)
    setHeight(m.full)
    setPhase('opening')
    // 增高的同时把页面滚动到历史区顶部贴近吸顶栏，工作台随之被上推出视口
    const sc = m.sc
    if (!sc) return
    const bar = () => (root.current?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
    const end = performance.now() + EXPAND_MS
    const stick = () => {
      sc.scrollTop = Math.min(sc.scrollHeight - sc.clientHeight, m.top - bar() - GAP)
      if (performance.now() < end) requestAnimationFrame(stick)
    }
    requestAnimationFrame(stick)
  }, [measure])

  const collapse = useCallback(() => {
    const h = hist.current
    const m = measure()
    if (!h || !m) return
    pin(h)
    setHeight(m.fold)
    setPhase('closing')
  }, [measure])

  const settle = useCallback(() => {
    if (phase === 'opening') {
      setHeight('auto')
      setPhase('open')
    } else if (phase === 'closing') {
      setHeight(undefined)
      setPhase('fold')
    }
  }, [phase])

  // 高度未变化时不会触发 transitionend，兜底完成过渡
  useEffect(() => {
    if (phase !== 'opening' && phase !== 'closing') return
    const t = setTimeout(settle, EXPAND_MS + 80)
    return () => clearTimeout(t)
  }, [phase, settle])

  // 闪烁结束后清除标记，避免翻页回来时重复闪烁
  useEffect(() => {
    if (!fresh) return
    const t = setTimeout(() => setFresh(undefined), FLASH_MS + 200)
    return () => clearTimeout(t)
  }, [fresh])

  return {
    root,
    hist,
    height,
    fresh,
    /** 标记刚提交的任务，对应行闪烁提示 */
    flash: (ids: string[]) => setFresh(new Set(ids)),
    open: phase === 'opening' || phase === 'open',
    closing: phase === 'closing',
    expand,
    collapse,
    settle,
  }
}
