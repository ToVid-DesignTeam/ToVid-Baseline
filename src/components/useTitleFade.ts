import { useEffect, useState, type RefObject } from 'react'

/** 顶栏高度：吸顶后标题区滑入其下方即被遮挡 */
const BAR_H = 56

/** 页面名称透明度：标题区主标题上沿到达顶栏底部时开始淡入，主标题完全被顶栏遮住时完全显示 */
export function useTitleFade(root: RefObject<HTMLElement | null>, title: RefObject<HTMLElement | null>) {
  const [p, setP] = useState(0)
  useEffect(() => {
    let sc: HTMLElement | null = root.current?.parentElement ?? null
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
    const target: HTMLElement | Window = sc ?? window
    const on = () => {
      const el = title.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const barBottom = (sc ? sc.getBoundingClientRect().top : 0) + BAR_H
      setP(Math.max(0, Math.min(1, (barBottom - r.top) / Math.max(1, r.height))))
    }
    on()
    target.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      target.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [root, title])
  return p
}
