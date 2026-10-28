import { useEffect, useMemo, useRef, useState } from 'react'
import { Btn, Clock, MasonryGrid, MediaDetail, RectangleHorizontal, WxCanvasStudio, toast } from '@/aurora-kit'
import WorkCard, { WORK_CARD_EXTRA, WorkSkeleton } from './WorkCard'
import { CATS, WORKS, fmtClock, fmtRatio, thumb, type Work } from './data'

/** 每批加载数量 */
const PAGE = 20
/** 加载中骨架卡片的比例（最多 8 张）：16:9 与 9:16 混排 */
const SK_RATIOS = [9 / 16, 16 / 9, 9 / 16, 16 / 9, 16 / 9, 9 / 16, 16 / 9, 9 / 16]

/** 演示环境：「查看创作过程」暂不跳转 */
const showProcess = (w: Work) => toast.info(`演示环境：正式版将打开「${w.title}」的创作画布`)

/** 精选作品视频列表（精选作品页 / 万象智作首页共用）：按分类（不传为全部）与关键词过滤的瀑布流 + 作品详情；切换条件时重新从第一批开始加载 */
export default function FeaturedFeed({ cat, q = '' }: { cat?: number; q?: string }) {
  const [cur, setCur] = useState<Work | null>(null)
  const kw = q.trim().toLowerCase()
  const list = useMemo(
    () => WORKS.filter((w) => (cat === undefined || w.cat === cat) && (!kw || `${w.title} ${w.author} ${CATS[w.cat]}`.toLowerCase().includes(kw))),
    [cat, kw],
  )
  return (
    <>
      {list.length ? <Feed key={`${cat ?? 'all'}|${kw}`} items={list} onOpen={setCur} /> : <p className="py-20 text-center text-[13px] text-fg-3">没有找到与「{q.trim()}」相关的作品</p>}
      <WorkDetail w={cur} onClose={() => setCur(null)} />
    </>
  )
}

type Cell = { k: 'v'; w: Work } | { k: 's'; id: string; ratio: number }

/**
 * 瀑布流懒加载（同灵感中心）：首批 PAGE 个；底部哨兵进入滚动容器可视区时加载下一批，加载期间在列表下方追加骨架卡片（最多 8 张）；
 * 全部加载完后不再触发，并显示列表结束提示。
 */
function Feed({ items, onOpen }: { items: Work[]; onOpen: (w: Work) => void }) {
  const [count, setCount] = useState(PAGE)
  const [loading, setLoading] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const more = count < items.length

  useEffect(() => {
    const el = end.current
    if (!el || !more || loading) return
    let root: HTMLElement | null = el.parentElement
    while (root && !/(auto|scroll)/.test(getComputedStyle(root).overflowY)) root = root.parentElement
    // 每次加载完成后重新观察：若哨兵仍在可视区（屏幕较高），会继续加载下一批
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLoading(true), { root, rootMargin: '0px 0px 120px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [more, loading, count])

  useEffect(() => {
    if (!loading) return
    // 模拟接口请求耗时；接入接口后改为请求下一页
    const t = setTimeout(() => {
      setCount((c) => c + PAGE)
      setLoading(false)
    }, 1200)
    return () => clearTimeout(t)
  }, [loading])

  const sk = loading ? Math.min(SK_RATIOS.length, items.length - count) : 0
  const cells: Cell[] = [...items.slice(0, count).map((w): Cell => ({ k: 'v', w })), ...SK_RATIOS.slice(0, sk).map((ratio, i): Cell => ({ k: 's', id: `sk${i}`, ratio }))]

  return (
    <div className="relative">
      <MasonryGrid
        items={cells}
        ratio={(c) => (c.k === 'v' ? c.w.ratio : c.ratio)}
        keyOf={(c) => (c.k === 'v' ? c.w.id : c.id)}
        extra={WORK_CARD_EXTRA}
        render={(c) => (c.k === 'v' ? <WorkCard w={c.w} onOpen={() => onOpen(c.w)} onProcess={() => showProcess(c.w)} /> : <WorkSkeleton ratio={c.ratio} />)}
      />
      <div ref={end} aria-hidden className="h-px" />
      <p role="status" aria-live="polite" className="pt-8 text-center text-[12px] text-fg-3">
        {loading ? <span className="sr-only">正在加载更多作品</span> : !more && items.length > PAGE ? `已加载全部 ${items.length} 个作品` : null}
      </p>
    </div>
  )
}

/** 作品详情：规范组件多媒体详情弹窗 MediaDetail —— 作者卡片 + 时长 / 比例指标 + 分类标签；主操作为查看创作过程 */
function WorkDetail({ w, onClose }: { w: Work | null; onClose: () => void }) {
  const [last, setLast] = useState(w)
  useEffect(() => void (w && setLast(w)), [w])
  const v = w ?? last
  if (!v) return null
  return (
    <MediaDetail
      open={!!w}
      onClose={onClose}
      label={v.title}
      media={<video key={v.id} src={v.video} poster={thumb(v.photo, v.ratio, 1080)} autoPlay muted loop playsInline controls className="anim-fade-up size-full object-contain" />}
      title={v.title}
      meta={['精选作品']}
      source={{ avatar: v.avatar, name: v.author, sub: 'AI 创作者' }}
      stats={[
        { icon: Clock, label: '时长', value: fmtClock(v.duration) },
        { icon: RectangleHorizontal, label: '画面比例', value: fmtRatio(v.ratio) },
      ]}
      tags={[CATS[v.cat], 'AI 创作']}
      primary={
        <Btn onClick={() => showProcess(v)}>
          <WxCanvasStudio size={16} />
          查看创作过程
        </Btn>
      }
    />
  )
}
