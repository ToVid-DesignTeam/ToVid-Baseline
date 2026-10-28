import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { WxCanvasStudio } from '@/aurora-kit'
import { fmtClock, type Work } from './data'

/** 卡片非图片部分高度（12 + 40 + 14），供 MasonryGrid extra 使用 */
export const WORK_CARD_EXTRA = 66

/**
 * 精选作品卡片（瀑布流）：交互与灵感视频卡片 FeedVideoCard 一致 —— 原比例缩略图，右下角时长；
 * 悬浮 120ms 后静音自动播放（视频仅悬浮时挂载），隐藏时长，底部出现播放控制器（贴底进度条可点击跳转 + 「当前 / 总时长」）。
 * 信息栏：40px 作者头像，右侧视频标题 / 作者名称两行（总高与头像对齐）；悬浮卡片时右侧滑入「查看创作过程」图标按钮（同更多操作按钮）。
 */
export default function WorkCard({ w, onOpen, onProcess }: { w: Work; onOpen: () => void; onProcess: () => void }) {
  const [hover, setHover] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState(w.duration)
  const timer = useRef(0)
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = video.current
    if (!hover || !el) return
    el.play().catch(() => {})
    let raf = 0
    const tick = () => {
      setT(el.currentTime)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      el.pause()
    }
  }, [hover])
  useEffect(() => () => clearTimeout(timer.current), [])

  const enter = () => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHover(true), 120)
  }
  const leave = () => {
    clearTimeout(timer.current)
    setHover(false)
    setPlaying(false)
    setT(0)
  }
  const seek = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    const el = video.current
    if (!el || !d) return
    const r = e.currentTarget.getBoundingClientRect()
    el.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d
    setT(el.currentTime)
  }
  const pct = d ? Math.min(100, (t / d) * 100) : 0

  return (
    <article onClick={onOpen} onMouseEnter={enter} onMouseLeave={leave} className="group/c anim-fade-up cursor-pointer overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)] transition-all duration-300 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-3)]">
      <div className="relative overflow-hidden bg-surface-3" style={{ aspectRatio: w.ratio }}>
        <img src={w.img} alt={w.title} loading="lazy" draggable={false} className="size-full object-cover" />
        {hover && (
          <video
            ref={video}
            src={w.video}
            muted
            loop
            playsInline
            preload="auto"
            onPlaying={() => setPlaying(true)}
            onLoadedMetadata={(e) => setD(e.currentTarget.duration)}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${playing ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        <span className={`num absolute right-2.5 bottom-2.5 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] text-white backdrop-blur-md transition-opacity duration-200 ${hover ? 'opacity-0' : 'opacity-100'}`}>{fmtClock(w.duration)}</span>
        <div className={`absolute inset-x-0 bottom-0 transition-opacity duration-200 ${hover ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-black/55 to-transparent" />
          <span className="num relative mr-2.5 mb-2 block text-right text-[11px] text-white">
            {fmtClock(t)} / {fmtClock(d)}
          </span>
          <div role="slider" aria-label="播放进度" aria-valuemin={0} aria-valuemax={Math.floor(d)} aria-valuenow={Math.floor(t)} onClick={seek} className="group/p relative flex h-3 cursor-pointer items-end">
            <div className="relative h-0.5 w-full bg-white/25 transition-[height] duration-150 group-hover/p:h-1">
              <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2.5 px-3.5 pt-3 pb-3.5">
        <img src={w.avatar} alt="" loading="lazy" className="size-10 shrink-0 rounded-full bg-surface-3 object-cover" />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-[14px] leading-5 font-semibold tracking-[-0.01em]">{w.title}</h4>
          <p className="truncate text-[12px] leading-5 text-fg-3">{w.author}</p>
        </div>
        {/* 同卡片更多操作按钮：悬浮卡片时自右向左滑入 12px，移出时原位淡出 */}
        <div className="shrink-0 translate-x-3 opacity-0 [transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:translate-x-0 group-hover/c:opacity-100 group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] focus-within:translate-x-0 focus-within:opacity-100">
          <button
            onClick={(e) => {
              e.stopPropagation()
              onProcess()
            }}
            aria-label="查看创作过程"
            title="查看创作过程"
            className="grid size-7 place-items-center rounded-xs bg-surface-2 text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            <WxCanvasStudio size={16} />
          </button>
        </div>
      </div>
    </article>
  )
}

/** 骨架卡片（懒加载中追加在瀑布流末尾）：结构与 WorkCard 一致 */
export function WorkSkeleton({ ratio }: { ratio: number }) {
  return (
    <div aria-hidden className="anim-fade-up overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      <div className="skeleton" style={{ aspectRatio: ratio }} />
      <div className="flex items-center gap-2.5 px-3.5 pt-3 pb-3.5">
        <div className="skeleton size-10 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2.5">
          <div className="skeleton h-3 w-4/5 rounded-xs" />
          <div className="skeleton h-3 w-20 rounded-xs" />
        </div>
      </div>
    </div>
  )
}
