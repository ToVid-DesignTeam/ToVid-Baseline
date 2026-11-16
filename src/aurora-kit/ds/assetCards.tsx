import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionMenu, MoreMenu, type CardAction } from './mediaCards'
import { Box } from './table'
import { Tag } from './ui'
import { AudioWaveform, Play, X } from './icons'
import productDark from './assets/folder-product-dark.svg'
import productLight from './assets/folder-product-light.svg'
import humanDark from './assets/folder-human-dark.svg'
import humanLight from './assets/folder-human-light.svg'
import materialDark from './assets/folder-material-dark.svg'
import materialLight from './assets/folder-material-light.svg'
import motionDark from './assets/folder-motion-dark.svg'
import motionLight from './assets/folder-motion-light.svg'

/* ================= 主题（读取 <html data-theme>，切换时同步刷新） ================= */
const subs = new Set<() => void>()
let mo: MutationObserver | null = null
const subscribe = (f: () => void) => {
  subs.add(f)
  if (!mo) {
    mo = new MutationObserver(() => subs.forEach((s) => s()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  }
  return () => void subs.delete(f)
}
const useThemeMode = () => useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'))

/* ================= 资产文件夹图标 ================= */
export type AssetRoot = 'product' | 'human' | 'material' | 'motion'
const FOLDERS: Record<AssetRoot, { dark: string; light: string }> = {
  product: { dark: productDark, light: productLight },
  human: { dark: humanDark, light: humanLight },
  material: { dark: materialDark, light: materialLight },
  motion: { dark: motionDark, light: motionLight },
}
/** 资产库根目录主题色：商品库 pink · 数字人 blue · 素材库 accent · 动作参考 success（目录树图标、文件夹图标统一取色） */
export const ASSET_TONE: Record<AssetRoot, { text: string; color: string; primary: 'pink' | 'blue' | 'accent' | 'success' }> = {
  product: { text: 'text-pink', color: 'var(--pink)', primary: 'pink' },
  human: { text: 'text-blue', color: 'var(--blue)', primary: 'blue' },
  material: { text: 'text-accent', color: 'var(--accent)', primary: 'accent' },
  motion: { text: 'text-success', color: 'var(--success)', primary: 'success' },
}

/** 资产文件夹图标：按资产类型取色，随深 / 浅色主题自动切换；默认高度为缩略区的 64% */
export function AssetFolder({ kind, className = 'h-[64%]' }: { kind: AssetRoot; className?: string }) {
  const theme = useThemeMode()
  return <img src={FOLDERS[kind][theme]} alt="" draggable={false} className={`w-auto transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/c:-translate-y-1 ${className}`} />
}

/* ================= 缩略图 ================= */
/**
 * 素材缩略图：保持原比例，按宽高比自适应缩略区域的宽或高（contain），不额外显示背景。
 * ratio = 素材宽 / 高；area = 缩略区宽 / 高（与 AssetCard 的 ratio 一致，默认 4 / 3）。
 * video：中心显示播放标识；src 为视频文件时传 videoSrc 以首帧作为缩略图。
 */
export function AssetThumb({ src, videoSrc, alt = '', ratio, area = 4 / 3, video, corner }: { src?: string; videoSrc?: string; alt?: string; ratio: number; area?: number; video?: boolean; /** 画面右下角的状态角标（如作品「已关联千川数据」） */ corner?: ReactNode }) {
  const wide = ratio >= area
  return (
    <div className={`relative max-h-full max-w-full overflow-hidden rounded-md ${wide ? 'w-full' : 'h-full'}`} style={{ aspectRatio: ratio }}>
      {videoSrc ? (
        <video src={`${videoSrc}#t=0.1`} muted preload="metadata" className="size-full object-cover" />
      ) : (
        <img src={src} alt={alt} loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]" />
      )}
      {video && (
        <span className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/40 pl-0.5 text-white backdrop-blur-md transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/c:scale-110">
          <Play size={16} variant="solid" />
        </span>
      )}
      {corner && <span className="absolute right-1.5 bottom-1.5">{corner}</span>}
    </div>
  )
}

/** 无画面素材（音频 / 音色）的图形缩略：主题色淡渐变方块 / 圆形 + 图标或波形 */
export function AssetGlyph({ tone = 'accent', shape = 'square', children }: { tone?: 'accent' | 'blue' | 'pink' | 'violet' | 'info' | 'success' | 'warning'; shape?: 'square' | 'circle'; children?: ReactNode }) {
  const c = `var(--${tone})`
  return (
    <div
      className={`relative grid aspect-square h-[72%] place-items-center overflow-hidden transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/c:-translate-y-1 ${shape === 'circle' ? 'rounded-full' : 'rounded-lg'}`}
      style={{ color: c, background: `linear-gradient(150deg, color-mix(in srgb, ${c} 26%, transparent), color-mix(in srgb, ${c} 8%, transparent))` }}
    >
      {children ?? <AudioWaveform size={40} />}
    </div>
  )
}

/** 波形（用于音频缩略）：values 取 0–1 */
export function AssetWave({ values }: { values: number[] }) {
  return (
    <div className="flex h-[46%] w-[70%] items-center justify-between">
      {values.map((h, i) => (
        <span key={i} className="w-[3px] rounded-full bg-current" style={{ height: `${Math.max(10, h * 100)}%`, opacity: 0.55 + h * 0.45 }} />
      ))}
    </div>
  )
}

/* ================= 资产卡片 ================= */
// 悬浮控件显隐：与任务卡片的更多操作一致 —— 移入 300ms 线性滑入 12px，移出只淡出、位移在淡出后复位
const reveal = (on: boolean, from: 'left' | 'right') =>
  `[transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${
    on ? 'translate-x-0 opacity-100' : `${from === 'left' ? '-translate-x-3' : 'translate-x-3'} opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100`
  }`

/* ================= 拖拽（卡片拖入文件夹） ================= */
type DropReg = { accept?: (dragId: string) => boolean; onDrop: (dragId: string) => void }
const drops = new Map<string, DropReg>()
let dnd: { id: string | null; over: string | null } = { id: null, over: null }
const dndSubs = new Set<() => void>()
const setDnd = (next: typeof dnd) => {
  if (next.id === dnd.id && next.over === dnd.over) return
  dnd = next
  dndSubs.forEach((f) => f())
}
/** 当前拖拽状态：id 正在拖拽的卡片，over 光标下可放置的目标 */
export const useAssetDrag = () => useSyncExternalStore((f) => (dndSubs.add(f), () => void dndSubs.delete(f)), () => dnd)
function useDropTarget(id: string | undefined, reg: DropReg | null) {
  const ref = useRef(reg)
  ref.current = reg
  useEffect(() => {
    if (!id) return
    drops.set(id, { accept: (d) => ref.current?.accept?.(d) ?? true, onDrop: (d) => ref.current?.onDrop(d) })
    return () => void drops.delete(id)
  }, [id])
}

/** 放置区域：拖拽卡片经过时高亮（accent-soft），松开时触发 onDrop；accept 返回 false 时不可放置（如跨资产库） */
export function DropZone({ id, accept, onDrop, children, className = '' }: { id: string; accept?: (dragId: string) => boolean; onDrop: (dragId: string) => void; children: ReactNode; className?: string }) {
  useDropTarget(id, { accept, onDrop })
  const { over } = useAssetDrag()
  return (
    <div data-drop-id={id} className={`rounded-sm transition-colors duration-150 ${over === id ? 'bg-accent-soft' : ''} ${className}`}>
      {children}
    </div>
  )
}

const DRAG_START = 4 // 移动超过 4px 才开始拖拽，避免误触
const GHOST_SCALE = 0.5

/**
 * 卡片拖拽：左键按下并移动后开始；跟随光标的卡片 50% 透明度、缩小 50%，原位置卡片 50% 透明度；
 * 松开时光标下若为可放置目标（data-drop-id），触发其 onDrop。Esc 取消。拖拽结束后吞掉随后的一次点击。
 */
function useCardDrag(dragId: string | undefined, measure: () => HTMLElement | null) {
  const [ghost, setGhost] = useState<{ w: number } | null>(null)
  const ghostRef = useRef<HTMLDivElement>(null)
  // 指针位置与按下点在卡片内的偏移：缩小后按下点仍位于光标下
  const pt = useRef({ x: 0, y: 0, ox: 0, oy: 0 })
  const place = () => {
    const g = ghostRef.current
    const p = pt.current
    if (g) g.style.transform = `translate(${p.x - p.ox * GHOST_SCALE}px, ${p.y - p.oy * GHOST_SCALE}px)`
  }
  useLayoutEffect(() => void (ghost && place()), [ghost])
  const onPointerDown = (e: RPointerEvent) => {
    if (!dragId || e.button !== 0 || (e.target as Element).closest('[data-no-drag], input, textarea, button')) return
    const el = measure()
    if (!el) return
    const x0 = e.clientX
    const y0 = e.clientY
    let started = false
    let raf = 0
    const move = (ev: PointerEvent) => {
      if (!started) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START) return
        started = true
        const r = el.getBoundingClientRect()
        pt.current = { x: ev.clientX, y: ev.clientY, ox: x0 - r.left, oy: y0 - r.top }
        setGhost({ w: r.width })
        document.body.style.userSelect = 'none'
        document.body.style.cursor = 'grabbing'
      }
      pt.current.x = ev.clientX
      pt.current.y = ev.clientY
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(place)
      const hit = (document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop-id]') as HTMLElement | null)?.dataset.dropId ?? null
      const ok = !!hit && hit !== dragId && !!drops.get(hit)?.accept?.(dragId)
      setDnd({ id: dragId, over: ok ? hit : null })
    }
    const end = (drop: boolean) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', key)
      cancelAnimationFrame(raf)
      if (!started) return
      const target = dnd.over
      setDnd({ id: null, over: null })
      setGhost(null)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      // 拖拽结束后浏览器仍可能派发一次 click：捕获并吞掉，避免误开卡片
      const swallow = (ce: MouseEvent) => (ce.stopPropagation(), ce.preventDefault())
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
      if (drop && target) drops.get(target)?.onDrop(dragId)
    }
    const up = () => end(true)
    const key = (ke: KeyboardEvent) => ke.key === 'Escape' && end(false)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', key)
  }
  return { ghost, ghostRef, onPointerDown }
}

/**
 * 资产卡片（资产库文件 / 文件夹，区别于任务卡片 MediaCard）：
 * 上方缩略区（文件夹图标或素材缩略图，默认 4:3，无背景）+ 下方名称 / 副标题两行居中。
 * 默认无卡片背景；悬浮时左上角出现复选、右上角出现更多操作；选中后显示卡片背景（surface）。
 * selecting：列表处于多选状态时常显复选，点击卡片即切换选中；否则点击卡片触发 onOpen。
 * 右键：在光标处弹出与更多操作相同的菜单（自动翻转并限制在视口内）。
 * badge：标题前的状态标签（如「已拆解」「3衍生」），与标题同行居中。
 * 拖拽：传 dragId 即可拖拽（dragCount > 1 时跟随卡片显示数量角标；dimmed 用于多选拖拽时同组其他卡片同步半透明）；文件夹传 dropId + onDropIn 成为放置目标（canDrop 过滤非法目标）。
 */
/** 资产卡片操作菜单宽度：比通用菜单（144）宽 24，容纳「迁移到企业空间」等较长操作名 */
const ASSET_MENU_W = 168
export function AssetCard({ media, title, badge, sub, actions, moreTitle, selected = false, selecting = false, onSelect, onOpen, ratio = '4 / 3', dragId, dragCount = 1, dimmed = false, dropId, canDrop, onDropIn }: { media: ReactNode; title: ReactNode; badge?: ReactNode; sub?: ReactNode; actions?: (string | CardAction)[]; moreTitle?: string; selected?: boolean; selecting?: boolean; onSelect?: (on: boolean) => void; onOpen?: () => void; ratio?: string; dragId?: string; dragCount?: number; dimmed?: boolean; dropId?: string; canDrop?: (dragId: string) => boolean; onDropIn?: (dragId: string) => void }) {
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null)
  const closeCtx = useCallback(() => setCtx(null), [])
  const self = useRef<HTMLElement>(null)
  const name = moreTitle ?? (typeof title === 'string' ? title : '')
  const { ghost, ghostRef, onPointerDown } = useCardDrag(dragId, () => self.current)
  useDropTarget(dropId && onDropIn ? dropId : undefined, onDropIn ? { accept: canDrop, onDrop: onDropIn } : null)
  const drag = useAssetDrag()
  const dragging = !!dragId && drag.id === dragId
  const dropOn = !!dropId && drag.over === dropId

  const body = (
    <>
      <div className="relative w-full" style={{ aspectRatio: ratio }}>
        <div className="absolute inset-0 flex items-center justify-center">{media}</div>
      </div>
      <div className="mt-2.5 min-w-0 px-1 text-center">
        {typeof title === 'string' ? (
          // 标签与标题同为 20px 行高并在 flex 中垂直居中；标签外层必须是 flex，否则 inline-flex 的 Tag 会按文字基线对齐而整体偏下
          <h4 className="flex min-w-0 items-center justify-center gap-1.5 text-[14px] leading-5 font-semibold tracking-[-0.01em]">
            {badge && <span className="flex shrink-0">{badge}</span>}
            <span className="truncate">{title}</span>
          </h4>
        ) : (
          title
        )}
        {sub && <p className="num mt-0.5 truncate text-[12px] text-fg-3">{sub}</p>}
      </div>
    </>
  )

  return (
    <article
      ref={self}
      data-drop-id={dropId && onDropIn ? dropId : undefined}
      onClick={() => (selecting && onSelect ? onSelect(!selected) : onOpen?.())}
      onContextMenu={actions ? (e) => (e.preventDefault(), setCtx({ x: e.clientX, y: e.clientY })) : undefined}
      onPointerDown={onPointerDown}
      onDragStart={(e) => e.preventDefault()}
      aria-selected={selected}
      className={`group/c anim-fade-up relative min-w-0 cursor-pointer rounded-lg p-2 transition-[background-color,box-shadow,opacity] duration-300 ease-[var(--ease-ui8)] ${dropOn ? 'bg-accent-soft' : selected ? 'bg-surface shadow-[var(--shadow-card)]' : ''} ${dragging || dimmed ? 'opacity-50' : ''}`}
    >
      {body}
      {onSelect && (
        <span data-no-drag onClick={(e) => e.stopPropagation()} className={`absolute top-3 left-3 z-[1] grid size-7 place-items-center rounded-xs bg-surface-2 ${reveal(selected || selecting, 'left')}`}>
          <Box on={selected} onClick={() => onSelect(!selected)} />
        </span>
      )}
      {actions && (
        <div data-no-drag className="absolute top-3 right-3 z-[1]">
          <MoreMenu place="left" title={name} actions={actions} width={ASSET_MENU_W} />
        </div>
      )}
      {ctx && actions && <ActionMenu anchor={{ kind: 'point', ...ctx }} title={name} actions={actions} onClose={closeCtx} width={ASSET_MENU_W} />}
      {/* 跟随光标的卡片：50% 透明度、缩小 50%；多选拖拽时显示数量 */}
      {ghost &&
        createPortal(
          <div ref={ghostRef} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[90]" style={{ width: ghost.w * GHOST_SCALE }}>
            <div className="origin-top-left rounded-lg bg-surface p-2 opacity-50 shadow-[var(--shadow-4)]" style={{ width: ghost.w, transform: `scale(${GHOST_SCALE})` }}>
              {body}
            </div>
            {dragCount > 1 && <span className="num absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white shadow-[var(--shadow-glow)]">{dragCount}</span>}
          </div>,
          document.body,
        )}
    </article>
  )
}

/* ================= 批量操作行 ================= */
export type BatchAction = { label: string; icon?: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }

/**
 * 批量操作行：列表有选中项时出现在卡片列表顶部（surface 背景，高 48）。
 * 左侧 全选（复选，含半选态）/ 反选 / 已选中 N 项；右侧图标 + 文字操作按钮；末尾 × 取消选择。
 */
export function BatchBar({ count, total, onAll, onInvert, onClear, actions }: { count: number; total: number; onAll: (on: boolean) => void; onInvert: () => void; onClear?: () => void; actions: BatchAction[] }) {
  const all = total > 0 && count === total
  return (
    <div className="anim-fade-down flex h-12 min-w-0 items-center gap-1 rounded-lg bg-surface pr-2 pl-4 shadow-[var(--shadow-card)]">
      <span className="flex items-center gap-2">
        <Box on={all} half={count > 0 && !all} onClick={() => onAll(!all)} />
        <button onClick={() => onAll(!all)} className="text-[13px] text-fg-2 transition-colors hover:text-fg">
          全选
        </button>
      </span>
      <button onClick={onInvert} className="ml-3 text-[13px] text-fg-2 transition-colors hover:text-fg">
        反选
      </button>
      <span className="mx-3 h-4 w-px bg-line-2" />
      <span className="text-[13px] whitespace-nowrap text-fg-2">
        已选中 <span className="num font-semibold text-fg">{count}</span> 项
      </span>
      <div className="ml-auto flex min-w-0 items-center gap-0.5">
        {actions.map((a) => (
          <button
            key={a.label}
            disabled={a.disabled}
            onClick={a.onClick}
            className={`flex h-8 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${a.danger ? 'text-danger hover:bg-danger/10 disabled:hover:bg-transparent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg disabled:hover:bg-transparent disabled:hover:text-fg-2'}`}
          >
            {a.icon}
            {a.label}
          </button>
        ))}
        {onClear && (
          <>
            <span className="mx-1.5 h-4 w-px bg-line-2" />
            <button onClick={onClear} aria-label="取消选择" title="取消选择" className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
              <X size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/* ================= 规范页演示 ================= */
const raw = (id: string) => `https://images.unsplash.com/${id}?auto=format&w=640&q=75`
type Demo = { id: string; title: string; sub: string; media: ReactNode; badge?: ReactNode }
const demos: Demo[] = [
  { id: 'f1', title: '618 大促', sub: '12 个商品', media: <AssetFolder kind="product" /> },
  { id: 'f2', title: '直播主播', sub: '4 个数字人', media: <AssetFolder kind="human" /> },
  { id: 'f3', title: '品牌素材', sub: '26 个素材', media: <AssetFolder kind="material" /> },
  { id: 'v1', title: '街头穿搭 · 竖屏', badge: <Tag tone="accent">已拆解</Tag>, sub: '1080P | 00:00:15', media: <AssetThumb src={raw('photo-1590886157883-2c3fafa47223')} ratio={9 / 16} video /> },
  { id: 'v2', title: '城市夜景延时', sub: '4K | 00:00:32', media: <AssetThumb src={raw('photo-1679212839469-fb16a48919ce')} ratio={16 / 9} video /> },
  { id: 'i1', title: '高楼夜景', sub: '5860×3907 | JPG', media: <AssetThumb src={raw('photo-1535391879778-3bae11d29a24')} ratio={3 / 2} /> },
  { id: 'a1', title: '轻快带货 BGM', sub: 'MP3 | 00:00:32', media: <AssetGlyph><AssetWave values={[0.4, 0.7, 1, 0.6, 0.85, 0.5, 0.9, 0.45, 0.75, 0.35, 0.65, 0.55]} /></AssetGlyph> },
  { id: 'o1', title: '温柔女声', sub: '女声 · 温柔 | 中文', media: <AssetGlyph tone="pink" shape="circle" /> },
]

export function AssetCards() {
  const [sel, setSel] = useState<Set<string>>(new Set(['v2']))
  const toggle = (id: string, on: boolean) => setSel((s) => { const x = new Set(s); on ? x.add(id) : x.delete(id); return x })
  return (
    <>
      <div className="pt-4">
        <h3 className="text-[18px] font-bold tracking-[-0.02em]">资产卡片 · Asset</h3>
        <p className="mt-0.5 text-[12.5px] text-fg-3">资产库专用：缩略区 4:3 无背景（文件夹图标 / 原比例缩略图），名称 + 副标题居中；默认无卡片背景，悬浮出现复选与更多操作，选中显示背景。列表用 AutoGrid 自适应（1440 导航展开 4 列、收起 5 列）。</p>
      </div>
      {sel.size > 0 && <BatchBar count={sel.size} total={demos.length} onAll={(on) => setSel(new Set(on ? demos.map((d) => d.id) : []))} onInvert={() => setSel(new Set(demos.filter((d) => !sel.has(d.id)).map((d) => d.id)))} onClear={() => setSel(new Set())} actions={[{ label: '编辑', onClick: () => {}, disabled: sel.size > 1 }, { label: '移动', onClick: () => {} }, { label: '删除', danger: true, onClick: () => setSel(new Set()) }]} />}
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(196px, 1fr))' }}>
        {demos.map((d) => (
          <AssetCard key={d.id} media={d.media} title={d.title} badge={d.badge} sub={d.sub} selected={sel.has(d.id)} selecting={sel.size > 0} onSelect={(on) => toggle(d.id, on)} actions={['打开', '重命名', '移动', '删除']} />
        ))}
      </div>
    </>
  )
}
