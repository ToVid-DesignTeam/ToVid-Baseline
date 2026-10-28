import { useEffect, useRef, useState } from 'react'
import { UnderlineTabs } from '@/aurora-kit'
import FeaturedFeed from '@/pages/featured/FeaturedFeed'
import { CATS } from '@/pages/featured/data'

/* 与 TopBar 一致：高 56；距吸顶位置 14px 内淡入毛玻璃 */
const BAR_H = 56
const FADE = 14
/** 首项「全部」不筛选分类（与精选作品页一致） */
const TABS = ['全部', ...CATS]

const scrollParent = (el: HTMLElement | null) => {
  let sc = el?.parentElement ?? null
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
  return sc
}

/**
 * 万象智作首页「精选作品」模块：标题左、分类下划线选项卡右（同精选作品页），下方复用精选作品视频瀑布流。
 * 标题行向上滚动到顶栏位置时吸顶，并淡入与 TopBar 相同的毛玻璃背景（左右延伸至滚动容器边缘）。
 */
export default function FeaturedWorks() {
  const [tab, setTab] = useState(0)
  const [p, setP] = useState(0)
  const [bleed, setBleed] = useState({ l: 0, r: 0 })
  const wrap = useRef<HTMLElement>(null)
  const head = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = head.current
    const sc = scrollParent(el)
    if (!el || !sc) return
    const on = () => {
      const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top
      setP(Math.max(0, Math.min(1, (FADE - top) / FADE)))
    }
    const measure = () => {
      const a = el.getBoundingClientRect()
      const b = sc.getBoundingClientRect()
      const l = Math.max(0, a.left - b.left)
      const r = Math.max(0, b.right - a.right)
      setBleed((o) => (o.l === l && o.r === r ? o : { l, r }))
      on()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(sc)
    ro.observe(el)
    sc.addEventListener('scroll', on, { passive: true })
    return () => {
      ro.disconnect()
      sc.removeEventListener('scroll', on)
    }
  }, [])

  // 吸顶状态下切换分类：回到模块起始位置，从新列表的第一批开始浏览
  const pick = (i: number) => {
    const sc = scrollParent(wrap.current)
    const w = wrap.current
    if (sc && w) {
      const d = w.getBoundingClientRect().top - sc.getBoundingClientRect().top
      if (d < 0) sc.scrollTop += d
    }
    setTab(i)
  }

  return (
    <section ref={wrap} aria-labelledby="featured-works-title" className="relative mt-4">
      <div ref={head} className="sticky top-0 z-30">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 border-b border-line bg-[var(--glass)]" style={{ left: -bleed.l, right: -bleed.r, opacity: p, backdropFilter: `blur(${24 * p}px)`, WebkitBackdropFilter: `blur(${24 * p}px)` }} />
        <div className="relative flex min-w-0 items-center justify-between gap-4" style={{ height: BAR_H }}>
          <h2 id="featured-works-title" className="truncate text-[18px] font-bold tracking-[-0.02em]">
            精选作品
          </h2>
          <UnderlineTabs tabs={TABS} value={tab} onChange={pick} />
        </div>
      </div>
      <div className="mt-4">
        <FeaturedFeed cat={tab === 0 ? undefined : tab - 1} />
      </div>
    </section>
  )
}
