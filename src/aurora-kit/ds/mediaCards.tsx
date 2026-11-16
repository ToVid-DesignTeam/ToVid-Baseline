import { createPortal } from 'react-dom'
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { nn, useCompact } from './layout'
import { G } from './glyphs'

import { toast } from './feedback'
import { Tag } from './ui'
import { Heart, Play as PlayIcon, WxHitReplicate } from './icons'
import { WxLogoMarkLight } from './iconsCustom'
import { MasonryGrid } from './layout'
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=720&q=75`
/** 不裁切：保留原图宽高比 */
const raw = (id: string) => `https://images.unsplash.com/${id}?auto=format&w=640&q=75`

type Kind = 'video' | 'image' | 'audio' | 'human'
type Item = { id: number; kind: Kind; title: string; sub: string; cat: string; img?: string; info: string[]; hue?: [string, string] }

const items: Item[] = [
  { id: 1, kind: 'video', title: '雨夜东京 · 赛博街景', sub: 'Valentin Beauvais · 2 天前', cat: '城市', img: u('photo-1601042879364-f3947d3f9c16'), info: ['4K', '60fps', '02:48'] },
  { id: 2, kind: 'human', title: '凌 · 虚拟主播', sub: '中文 / 英文 · 温柔女声', cat: '直播', img: u('photo-1664309389073-72bf57cbb8f1'), info: ['唇形同步', '实时驱动'] },
  { id: 3, kind: 'audio', title: 'Midnight Drive', sub: 'Synthwave · Aurora Sound', cat: '电子', info: ['128 BPM', '03:42', 'WAV'], hue: ['#8261FF', '#3D7BFF'] },
  { id: 4, kind: 'image', title: '流体渐变 · Purple Wave', sub: 'Milad Fakurian', cat: '抽象', img: u('photo-1620641788421-7a1c342ea42e'), info: ['8000×6000', 'JPG'] },
  { id: 5, kind: 'video', title: '霓虹招牌延时', sub: 'lf.Franciz · 1 周前', cat: '商业', img: u('photo-1542902093-d55926049754'), info: ['1080p', '30fps', '00:36'] },
  { id: 6, kind: 'image', title: '柔雾 · 薰衣草渐变', sub: 'MagicPattern', cat: '壁纸', img: u('photo-1635776063328-153b13e3c245'), info: ['5120×2880', 'PNG'] },
  { id: 7, kind: 'human', title: '岚 · 品牌代言人', sub: '中文 · 知性播报', cat: '营销', img: u('photo-1611407278462-30bc4aaafbbd'), info: ['4K 形象', '多语种'] },
  { id: 8, kind: 'audio', title: '晨雾钢琴', sub: 'Ambient · 林小满', cat: '氛围', info: ['72 BPM', '04:15', 'MP3'], hue: ['#FF5FA2', '#FFB547'] },
  { id: 9, kind: 'video', title: '夜行人潮 · 慢镜', sub: 'Kevin Laminto · 3 周前', cat: '人文', img: u('photo-1519608487953-e999c86e7455'), info: ['4K', '120fps', '01:12'] },
  { id: 10, kind: 'image', title: '雨伞与街灯', sub: 'Juan Felipe', cat: '摄影', img: u('photo-1580895456895-cfdf02e4c23f'), info: ['3993×5990', 'JPG'] },
  { id: 11, kind: 'human', title: '绯 · 数字导购', sub: '中文 · 活力女声', cat: '电商', img: u('photo-1710757885750-d93707231791'), info: ['唇形同步', '手势库'] },
  { id: 12, kind: 'audio', title: 'Deep Focus', sub: 'Lo-fi · Studio Nine', cat: '学习', info: ['85 BPM', '05:01', 'FLAC'], hue: ['#2FC77E', '#3D7BFF'] },
]

const tabs: { id: 'all' | Kind; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'video', label: '视频' },
  { id: 'image', label: '图片' },
  { id: 'audio', label: '音频' },
  { id: 'human', label: '数字人' },
]

/* ---------------- Shared pieces ---------------- */
const Play = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
  </svg>
)
const Pause = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <rect x="6" y="5" width="4" height="14" rx="1.2" />
    <rect x="14" y="5" width="4" height="14" rx="1.2" />
  </svg>
)

/** group：菜单分组（如 查看 / 操作 / 删除），相邻两项 group 不同时在其间显示横向分割线 */
export type CardAction = { label: string; icon?: ReactNode; danger?: boolean; group?: string; onSelect?: () => void }

/** 菜单锚点：below 按钮下方右对齐 · left 按钮左侧（菜单右上角对齐按钮左上角左侧 4px）· point 光标位置（右键菜单） */
export type MenuAnchor = { kind: 'below' | 'left'; rect: DOMRect } | { kind: 'point'; x: number; y: number }
const EDGE = 8
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))

/**
 * 操作菜单浮层（portal 渲染，不受列表裁切 / 遮罩影响）：渲染后实测尺寸再定位，空间不足时翻转方向，并始终限制在视口内（四周留 8px）。
 * keep：点击该元素不视为“点击外部”（如触发按钮自身，由其负责切换）。
 */
export function ActionMenu({ anchor, title, actions, onClose, keep, width = 144 }: { anchor: MenuAnchor; title: string; actions: (string | CardAction)[]; onClose: () => void; keep?: RefObject<HTMLElement | null>; /** 菜单宽度（默认 144） */ width?: number }) {
  const menu = useRef<HTMLDivElement>(null)
  const [xy, setXY] = useState<{ left: number; top: number } | null>(null)
  const list: CardAction[] = actions.map((a, i) => (typeof a === 'string' ? { label: a, danger: i === actions.length - 1 } : a))
  useLayoutEffect(() => {
    const el = menu.current!
    const w = el.offsetWidth
    const h = el.offsetHeight
    const vw = window.innerWidth
    const vh = window.innerHeight
    let left: number
    let top: number
    if (anchor.kind === 'point') {
      // 默认在光标右下；右侧 / 下方放不下时翻到光标左侧 / 上方
      left = anchor.x + w > vw - EDGE ? anchor.x - w : anchor.x
      top = anchor.y + h > vh - EDGE ? anchor.y - h : anchor.y
    } else if (anchor.kind === 'left') {
      const r = anchor.rect
      left = r.left - 4 - w
      top = r.top + h > vh - EDGE ? r.bottom - h : r.top
    } else {
      const r = anchor.rect
      left = r.right - w
      top = r.bottom + 4 + h > vh - EDGE && r.top - 4 - h >= EDGE ? r.top - 4 - h : r.bottom + 4
    }
    setXY({ left: clamp(left, EDGE, vw - w - EDGE), top: clamp(top, EDGE, vh - h - EDGE) })
  }, [anchor])
  useEffect(() => {
    const off = (e: MouseEvent) => !keep?.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && onClose()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('mousedown', off)
    window.addEventListener('resize', onClose)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('mousedown', off)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('keydown', key)
    }
  }, [onClose, keep])
  // 定位用 left / top（不用 transform，避免与入场动画的 transform 冲突）；测量完成前不可见
  return createPortal(
    <div ref={menu} role="menu" onClick={(e) => e.stopPropagation()} onContextMenu={(e) => (e.preventDefault(), e.stopPropagation())} className={`fixed z-[80] rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)] ${xy ? 'anim-fade-up' : 'invisible'}`} style={{ width, ...(xy ?? { left: 0, top: 0 }) }}>
      {list.map((a, i) => (
        <Fragment key={a.label}>
        {i > 0 && a.group !== undefined && a.group !== list[i - 1].group && <div role="separator" className="mx-1 my-1 h-px bg-line" />}
        <button
          role="menuitem"
          onClick={() => {
            onClose()
            a.onSelect ? a.onSelect() : toast(`${a.label} · ${title}`)
          }}
          className={`flex w-full items-center gap-2 rounded-xs px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-colors hover:bg-surface-2 ${a.danger ? 'text-danger' : 'text-fg'}`}
        >
          {a.icon}
          {a.label}
        </button>
        </Fragment>
      ))}
    </div>,
    document.body,
  )
}

/** 更多操作：位于卡片标题行右侧并垂直居中；自带 surface-2 底色；鼠标移入卡片时自右向左线性滑入，点击展开菜单 */
/** place：below 在按钮下方右对齐（默认）；left 菜单右上角对齐按钮左上角的左侧、覆盖在卡片上方（资产卡片使用）；两者都会自动翻转并限制在视口内 */
export function MoreMenu({ title, actions, place = 'below', width }: { title: string; actions: (string | CardAction)[]; place?: 'below' | 'left'; width?: number }) {
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const open = !!anchor
  const close = useCallback(() => setAnchor(null), [])
  const toggle = () => setAnchor(open ? null : { kind: place, rect: ref.current!.getBoundingClientRect() })
  // 移入：300ms 线性自右向左滑入；移出：仅 300ms 淡出（与卡片背景同步），位移在淡出结束后再复位（Tailwind v4 位移类使用独立的 translate 属性）
  return (
    <div ref={ref} onClick={(e) => e.stopPropagation()} className={`relative shrink-0 [transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${open ? 'translate-x-0 opacity-100' : 'translate-x-3 opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100'}`}>
      <button onClick={toggle} aria-label="更多操作" aria-expanded={open} className={`grid size-7 place-items-center rounded-xs transition-colors ${open ? 'bg-surface-3 text-fg' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`}>
        <G n="more" size={15} />
      </button>
      {anchor && <ActionMenu anchor={anchor} title={title} actions={actions} onClose={close} keep={ref} width={width} />}
    </div>
  )
}

/** 信息标签：鼠标移入卡片时显示 */
function InfoTags({ info, className = 'bottom-2.5 left-2.5' }: { info: string[]; className?: string }) {
  return (
    <div className={`absolute flex flex-wrap gap-1 transition-all duration-200 group-hover/c:translate-y-0 group-hover/c:opacity-100 translate-y-1 opacity-0 ${className}`}>
      {info.map((t) => (
        <span key={t} className="mono rounded-xs bg-black/55 px-1.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-md">
          {t}
        </span>
      ))}
    </div>
  )
}

/** 分类标签：常显 */
const CatTag = ({ children }: { children: ReactNode }) => (
  <span className="absolute top-2.5 left-2.5 rounded-xs bg-black/45 px-1.5 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-md">{children}</span>
)

function Shell({ it, media, foot, actions }: { it: Item; media: ReactNode; foot?: ReactNode; actions?: string[] }) {
  return <MediaCard title={it.title} sub={it.sub} media={media} foot={foot} actions={actions} />
}

/**
 * 媒体卡片外壳：16:9 预览 + 标题行。更多操作位于标题行右侧（悬浮显示）。
 * title 可传 ReactNode（如行内重命名输入框）；moreTitle 用于默认提示文案。
 */
export function MediaCard({ title, sub, media, foot, actions, onOpen, moreTitle, bare, badge }: { bare?: boolean; title: ReactNode; sub?: ReactNode; media: ReactNode; foot?: ReactNode; actions?: (string | CardAction)[]; onOpen?: () => void; moreTitle?: string; badge?: ReactNode }) {
  return (
    <article onClick={onOpen} className={`group/c anim-fade-up min-w-0 transition-all duration-300 ease-[var(--ease-ui8)] ${bare ? '-m-2 rounded-xl p-2 hover:bg-surface/80' : 'rounded-lg'} ${bare ? '' : 'bg-surface shadow-[var(--shadow-card)] hover:-translate-y-0.5 hover:bg-surface-2'} ${onOpen ? 'cursor-pointer' : ''}`}>
      <div className={`relative aspect-video w-full overflow-hidden bg-surface-3 ${bare ? 'rounded-lg' : 'rounded-t-lg'}`}>
        {/* 内容绝对定位：避免竖图的固有高度撑破 16:9 */}
        <div className="absolute inset-0">{media}</div>
        {badge && <ThumbBadge>{badge}</ThumbBadge>}
      </div>
      {/* 标题行左右 14px 内边距（bare 与有底色卡片一致），标题 / 副标题与更多操作不贴缩略图边缘 */}
      <div className={`flex items-center gap-2 px-3.5 ${bare ? 'pt-2.5' : 'pt-3 pb-3.5'}`}>
        <div className="min-w-0 flex-1">
          {typeof title === 'string' ? <h4 className="truncate text-[14px] font-semibold tracking-[-0.01em]">{title}</h4> : title}
          {sub && <p className="mt-0.5 truncate text-[12px] text-fg-3">{sub}</p>}
        </div>
        {foot}
        {actions && <MoreMenu title={moreTitle ?? (typeof title === 'string' ? title : '')} actions={actions} />}
      </div>
    </article>
  )
}


/**
 * 缩略图左上角标签底衬：不透明 surface + 浅阴影，保证 Tag（15% 色底）在任意亮度的缩略图上都清晰可读；
 * flex 容器避免行内元素按文字基线对齐导致标签偏下。
 */
export function ThumbBadge({ children }: { children: ReactNode }) {
  return <span className="absolute top-2.5 left-2.5 z-[1] flex rounded-xs bg-surface shadow-[var(--shadow-1)]">{children}</span>
}

/**
 * 缺省缩略图（任务 / 项目尚未生成内容）：万象拓影图形 LOGO 的灰色烙印。
 * 三层单色剪影叠加成压印效果（样式见 styles.css `.blank-mark`，深浅主题分别取值）：顶部 1px 内阴影 · 底部 1px 高光 · 灰色凹陷面。
 */
export function MediaBlank({ size = 56 }: { size?: number }) {
  return (
    <div className="grid size-full place-items-center bg-surface-2">
      <div className="blank-mark transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-105">
        <WxLogoMarkLight size={size} className="blank-rim" />
        <WxLogoMarkLight size={size} className="blank-lip" />
        <WxLogoMarkLight size={size} className="blank-face" />
      </div>
    </div>
  )
}

/** 排名标签：TOP N；前 hot 名（默认 5）为暖色渐变 + 光泽扫过（`.rank-hot`），其余为深色毛玻璃 */
export function RankTag({ rank, hot = 5 }: { rank: number; hot?: number }) {
  const on = rank <= hot
  return <span className={`num inline-flex h-5 items-center rounded-xs px-1.5 text-[11px] font-bold tracking-[0.02em] text-white italic ${on ? 'rank-hot' : 'bg-black/45 backdrop-blur-md'}`}>TOP {rank}</span>
}

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** 灵感视频卡片数据：plays / likes 为已格式化文本（如「128万」） */
export type FeedVideo = { title: string; img: string; video?: string; ratio: number; duration: number; author: string; avatar: string; plays: string; likes: string }

/**
 * 灵感视频卡片（瀑布流）：原比例缩略图；左上角排名标签，右上角「复刻」图标按钮（悬浮出现），右下角时长；
 * 下方标题（最多两行）+ 作者区：40px 头像，右侧两行（间距 4）与头像对齐 —— 作者名称 / 播放数 · 点赞数。
 * 悬浮 120ms 后静音自动播放（视频仅悬浮时挂载），隐藏时长，缩略图底部出现播放控制器：贴底进度条（可点击跳转）+ 右上方「当前 / 总时长」。
 */
export function FeedVideoCard({ v, rank, onReplicate, onOpen }: { v: FeedVideo; rank?: number; onReplicate?: () => void; onOpen?: () => void }) {
  const [hover, setHover] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState(v.duration)
  const timer = useRef(0)
  const video = useRef<HTMLVideoElement>(null)
  const live = hover && !!v.video

  useEffect(() => {
    const el = video.current
    if (!live || !el) return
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
  }, [live])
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
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    const el = video.current
    if (!el || !d) return
    const r = e.currentTarget.getBoundingClientRect()
    el.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d
    setT(el.currentTime)
  }
  const pct = d ? Math.min(100, (t / d) * 100) : 0

  return (
    <article onClick={onOpen} onMouseEnter={enter} onMouseLeave={leave} className={`group/c anim-fade-up overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)] transition-all duration-300 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-3)] ${onOpen ? 'cursor-pointer' : ''}`}>
      <div className="relative overflow-hidden bg-surface-3" style={{ aspectRatio: v.ratio }}>
        <img src={v.img} alt={v.title} loading="lazy" draggable={false} className="size-full object-cover" />
        {live && (
          <video
            ref={video}
            src={v.video}
            muted
            loop
            playsInline
            preload="auto"
            onPlaying={() => setPlaying(true)}
            onLoadedMetadata={(e) => setD(e.currentTarget.duration)}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${playing ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        {rank !== undefined && (
          <span className="absolute top-2.5 left-2.5 flex">
            <RankTag rank={rank} />
          </span>
        )}
        <span className={`num absolute right-2.5 bottom-2.5 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] text-white backdrop-blur-md transition-opacity duration-200 ${live ? 'opacity-0' : 'opacity-100'}`}>{clock(v.duration)}</span>
        {v.video && (
          <div className={`absolute inset-x-0 bottom-0 transition-opacity duration-200 ${live ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-black/55 to-transparent" />
            <span className="num relative mr-2.5 mb-2 block text-right text-[11px] text-white">
              {clock(t)} / {clock(d)}
            </span>
            <div role="slider" aria-label="播放进度" aria-valuemin={0} aria-valuemax={Math.floor(d)} aria-valuenow={Math.floor(t)} onClick={seek} className="group/p relative flex h-3 cursor-pointer items-end">
              <div className="relative h-0.5 w-full bg-white/25 transition-[height] duration-150 group-hover/p:h-1">
                <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        )}
        {onReplicate && (
          <button
            aria-label="复刻"
            title="复刻"
            onClick={(e) => {
              e.stopPropagation()
              onReplicate()
            }}
            className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-md transition-all duration-200 ease-[var(--ease-ui8)] group-hover/c:opacity-100 hover:scale-110 hover:bg-black/55 focus-visible:opacity-100 active:scale-95"
          >
            <WxHitReplicate size={16} variant="solid" />
          </button>
        )}
      </div>
      <div className="px-3.5 pt-3 pb-3.5">
        <h4 className="line-clamp-2 text-[14px] leading-snug font-semibold tracking-[-0.01em]">{v.title}</h4>
        <div className="mt-3 flex items-center gap-2.5">
          <img src={v.avatar} alt="" loading="lazy" className="size-10 shrink-0 rounded-full bg-surface-3 object-cover" />
          <div className="min-w-0 flex-1 text-[12px] leading-[18px]">
            <div className="truncate font-medium text-fg-2">{v.author}</div>
            <div className="mt-1 flex items-center gap-3 text-fg-3">
              <span className="flex items-center gap-1" title="播放">
                <PlayIcon size={16} />
                <span className="num">{v.plays}</span>
              </span>
              <span className="flex items-center gap-1" title="点赞">
                <Heart size={16} />
                <span className="num">{v.likes}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

/** FeedVideoCard 非图片部分高度估算，供 MasonryGrid extra 使用 */
export const FEED_CARD_EXTRA = 120

/** 灵感视频卡片骨架（懒加载中追加在瀑布流末尾）：结构与 FeedVideoCard 一致 */
export function FeedVideoSkeleton({ ratio }: { ratio: number }) {
  return (
    <div aria-hidden className="anim-fade-up overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      <div className="skeleton" style={{ aspectRatio: ratio }} />
      <div className="px-3.5 pt-3.5 pb-4">
        <div className="skeleton h-3.5 w-full rounded-xs" />
        <div className="skeleton mt-2 h-3.5 w-2/3 rounded-xs" />
        <div className="mt-3.5 flex items-center gap-2.5">
          <div className="skeleton size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-3 w-28 rounded-xs" />
            <div className="skeleton h-3 w-20 rounded-xs" />
          </div>
        </div>
      </div>
    </div>
  )
}

const Img = ({ it }: { it: Item }) => <img src={it.img} alt={it.title} loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.05]" />

/* ---------------- Cards ---------------- */
export function VideoCard({ it }: { it: Item }) {
  const duration = it.info[it.info.length - 1]
  return (
    <Shell
      it={it}
      actions={['收藏', '下载', '复制链接', '删除']}
      media={
        <>
          <Img it={it} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25 opacity-60 transition-opacity duration-300 group-hover/c:opacity-100" />
          <button onClick={() => toast(`播放 · ${it.title}`)} aria-label="播放" className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-white/20 pl-0.5 text-white opacity-0 backdrop-blur-md transition-all duration-300 group-hover/c:scale-100 group-hover/c:opacity-100 hover:bg-accent">
            <Play size={18} />
          </button>
          <CatTag>{it.cat}</CatTag>
          <InfoTags info={it.info.slice(0, -1)} />
          <span className="num absolute right-2.5 bottom-2.5 rounded-xs bg-black/55 px-1.5 py-0.5 text-[10.5px] text-white backdrop-blur-md">{duration}</span>
        </>
      }
    />
  )
}

export function ImageCard({ it }: { it: Item }) {
  return (
    <Shell
      it={it}
      actions={['收藏', '下载原图', '设为封面', '删除']}
      media={
        <>
          <Img it={it} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 transition-opacity duration-300 group-hover/c:opacity-100" />
          <CatTag>{it.cat}</CatTag>
          <InfoTags info={it.info} />
        </>
      }
    />
  )
}

export function AudioCard({ it }: { it: Item }) {
  const [on, setOn] = useState(false)
  const [a, b] = it.hue!
  const bars = [0.35, 0.6, 0.9, 0.5, 0.75, 1, 0.65, 0.4, 0.8, 0.55, 0.95, 0.45, 0.7, 0.3, 0.6, 0.85, 0.5, 0.7, 0.4, 0.65]
  return (
    <Shell
      it={it}
      actions={['收藏', '下载', '加入歌单', '删除']}
      media={
        <div className="relative size-full" style={{ background: `radial-gradient(90% 80% at 20% 10%, ${a}cc, transparent 60%), radial-gradient(80% 80% at 100% 100%, ${b}aa, transparent 60%), var(--surface-3)` }}>
          {/* 波形：播放时律动 */}
          <div className="absolute inset-x-5 top-1/2 flex h-16 -translate-y-1/2 items-center justify-between">
            {bars.map((h, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-white/85"
                style={{ height: `${h * 100}%`, animation: on ? `eq ${0.6 + (i % 5) * 0.12}s ease-in-out ${i * 0.04}s infinite alternate` : 'none', transformOrigin: 'center' }}
              />
            ))}
          </div>
          <CatTag>{it.cat}</CatTag>
          <InfoTags info={it.info} />
        </div>
      }
      foot={
        <button onClick={() => setOn((v) => !v)} aria-label={on ? '暂停' : '播放'} className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full transition-all duration-200 active:scale-[.92] ${on ? 'bg-accent text-white shadow-[var(--shadow-glow)]' : 'bg-surface-3 text-fg hover:bg-accent hover:text-white'}`}>
          {on ? <Pause size={13} /> : <span className="pl-0.5"><Play size={13} /></span>}
        </button>
      }
    />
  )
}

export function HumanCard({ it }: { it: Item }) {
  return (
    <Shell
      it={it}
      actions={['编辑形象', '更换音色', '克隆', '删除']}
      media={
        <>
          <img src={it.img} alt={it.title} loading="lazy" draggable={false} className="size-full object-cover object-[50%_20%] transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.05]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <CatTag>{it.cat}</CatTag>
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/45 py-0.5 pr-2 pl-1.5 text-[10.5px] font-semibold text-white backdrop-blur-md transition-opacity duration-200 group-hover/c:opacity-0">
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-success" />
              <span className="relative size-1.5 rounded-full bg-success" />
            </span>
            在线
          </span>
          <InfoTags info={it.info} />
        </>
      }
      foot={
        <button onClick={() => toast(`开始对话 · ${it.title}`)} className="mt-0.5 shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-[11.5px] font-semibold text-accent transition-colors hover:bg-accent hover:text-white">
          对话
        </button>
      }
    />
  )
}

const render: Record<Kind, (p: { it: Item }) => ReactNode> = { video: VideoCard, image: ImageCard, audio: AudioCard, human: HumanCard }

/* ---------------- List ---------------- */
/* ---------------- 瀑布流 ---------------- */
const falls: { id: string; title: string; sub: string; cat: string; info: string; kind: Kind }[] = [
  { id: 'photo-1601042879364-f3947d3f9c16', title: '雨夜东京 · 赛博街景', sub: 'Valentin Beauvais', cat: '城市', info: '4K · 02:48', kind: 'video' },
  { id: 'photo-1580895456895-cfdf02e4c23f', title: '雨伞与街灯', sub: 'Juan Felipe', cat: '摄影', info: '3993×5990', kind: 'image' },
  { id: 'photo-1620641788421-7a1c342ea42e', title: '流体渐变 · Purple Wave', sub: 'Milad Fakurian', cat: '抽象', info: '8000×6000', kind: 'image' },
  { id: 'photo-1664309389073-72bf57cbb8f1', title: '凌 · 虚拟主播', sub: '温柔女声', cat: '直播', info: '唇形同步', kind: 'human' },
  { id: 'photo-1542902093-d55926049754', title: '霓虹招牌延时', sub: 'lf.Franciz', cat: '商业', info: '1080p · 00:36', kind: 'video' },
  { id: 'photo-1611407278462-30bc4aaafbbd', title: '岚 · 品牌代言人', sub: '知性播报', cat: '营销', info: '4K 形象', kind: 'human' },
  { id: 'photo-1635776063328-153b13e3c245', title: '柔雾 · 薰衣草渐变', sub: 'MagicPattern', cat: '壁纸', info: '5120×2880', kind: 'image' },
  { id: 'photo-1519608487953-e999c86e7455', title: '夜行人潮 · 慢镜', sub: 'Kevin Laminto', cat: '人文', info: '4K · 01:12', kind: 'video' },
  { id: 'photo-1710757885750-d93707231791', title: '绯 · 数字导购', sub: '活力女声', cat: '电商', info: '手势库', kind: 'human' },
]

const FALL_RATIOS = [9 / 16, 3 / 4, 1, 9 / 16, 4 / 3, 3 / 4, 9 / 16, 1, 3 / 4]
const FALL_AVATARS = ['photo-1534528741775-53994a69daeb', 'photo-1659356576362-b5d6ace37de0', 'photo-1687298703924-0d11be697d8b']

export function Masonry() {
  const list = falls.map((f, i) => ({
    id: f.id,
    v: {
      title: f.title,
      img: `https://images.unsplash.com/${f.id}?auto=format&fit=crop&w=480&h=${Math.round(480 / FALL_RATIOS[i])}&q=75`,
      ratio: FALL_RATIOS[i],
      duration: 12 + i * 7,
      author: f.sub,
      avatar: `https://images.unsplash.com/${FALL_AVATARS[i % 3]}?auto=format&fit=crop&crop=faces&w=72&h=72&q=70`,
      plays: `${(128 - i * 11).toFixed(0)}万`,
      likes: `${(3.6 - i * 0.3).toFixed(1)}万`,
    },
  }))
  return (
    <>
      <div className="pt-4">
        <h3 className="text-[18px] font-bold tracking-[-0.02em]">瀑布流 · 灵感视频卡片</h3>
        <p className="mt-0.5 text-[12.5px] text-fg-3">MasonryGrid 列数同 AutoGrid；缩略图保持原始宽高比，各列独立堆叠。左上角 TOP 排名（前 5 名渐变 + 光泽），悬浮出现「复刻」图标按钮；传入 video 时悬浮自动播放并显示播放控制器。</p>
      </div>
      <MasonryGrid items={list} ratio={(x) => x.v.ratio} keyOf={(x) => x.id} extra={FEED_CARD_EXTRA} render={(x) => <FeedVideoCard v={x.v} rank={list.indexOf(x) + 1} onReplicate={() => toast('已发起复刻')} />} />
      <div className="grid grid-cols-4 gap-4">
        <FeedVideoSkeleton ratio={3 / 4} />
        <FeedVideoSkeleton ratio={1} />
        <FeedVideoSkeleton ratio={9 / 16} />
        <FeedVideoSkeleton ratio={4 / 3} />
      </div>
    </>
  )
}

export function MediaCards() {
  const [tab, setTab] = useState<'all' | Kind>('all')
  const list = tab === 'all' ? items : items.filter((i) => i.kind === tab)
  return (
    <>
      <style>{'@keyframes eq { from { transform: scaleY(.3) } to { transform: scaleY(1) } }'}</style>
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div>
          <h3 className="text-[18px] font-bold tracking-[-0.02em]">媒体卡片 · Media</h3>
          <p className="mt-0.5 text-[12.5px] text-fg-3">分类标签常显；信息标签与更多操作在鼠标移入时出现。</p>
        </div>
        <div role="tablist" className="flex gap-1 rounded-full bg-surface p-1 shadow-[var(--shadow-card)]">
          {tabs.map((t) => {
            const n = t.id === 'all' ? items.length : items.filter((i) => i.kind === t.id).length
            const on = tab === t.id
            return (
              <button key={t.id} role="tab" aria-selected={on} onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all duration-200 ${on ? 'bg-accent text-white shadow-[var(--shadow-glow)]' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}>
                {t.label}
                <span className={`num text-[11.5px] ${on ? 'text-white/75' : 'text-fg-3'}`}>{n}</span>
              </button>
            )
          })}
        </div>
      </div>
      {/* 卡片直接落在页面栅格上：每张 6/24 列，一行 4 列 */}
      <div key={tab} className="g-row" style={nn(6, 6, false)}>
        {list.map((it) => {
          const C = render[it.kind]
          return <C key={it.id} it={it} />
        })}
      </div>
      <TaskCards />
      <Masonry />
    </>
  )
}

/** 规范页：任务 / 项目卡片（万象智作、万象画布）—— MediaCard bare + 左上角来源标签 + 缺省缩略图 */
function TaskCards() {
  const cards: { title: string; sub: string; tag: ReactNode; img?: string }[] = [
    { title: '玫瑰果油 · 种草口播', sub: '更新于 24 分钟前', tag: <Tag tone="accent">自主创作</Tag>, img: u('photo-1779228900994-5b055597a0ec') },
    { title: '精华液产品元素合成', sub: '更新于 2 小时前', tag: <Tag tone="pink">元素工坊</Tag> },
    { title: '618 跑鞋爆款复刻', sub: '更新于 5 小时前', tag: <Tag tone="violet">批量复刻</Tag>, img: u('photo-1560769629-975ec94e6a86') },
    { title: '直播回放切片', sub: '更新于 13 天前', tag: <Tag tone="blue">切片裂变</Tag> },
  ]
  return (
    <>
      <div className="pt-4">
        <h3 className="text-[18px] font-bold tracking-[-0.02em]">任务卡片 · Task</h3>
        <p className="mt-0.5 text-[12.5px] text-fg-3">MediaCard bare：标题行左右 14px 内边距；来源标签放在缩略图左上角（badge，不透明底衬）；未生成内容时缩略图为 LOGO 灰色烙印（MediaBlank）。</p>
      </div>
      <div className="g-row" style={nn(6, 6, false)}>
        {cards.map((c) => (
          <MediaCard key={c.title} bare title={c.title} sub={c.sub} badge={c.tag} media={c.img ? <img src={c.img} alt="" className="size-full object-cover" /> : <MediaBlank />} actions={['打开', '重命名', '删除']} />
        ))}
      </div>
    </>
  )
}
