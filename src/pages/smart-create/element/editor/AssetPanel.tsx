import { useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { ArrowDown, ArrowRight, AudioLines, Eraser, FastForward, Focus, Maximize2, Square, Sun, ChevronLeft, ChevronRight, Files, Heart, Layers, Loader2, Moon, Play, Plus, RotateCcw, Sparkles, Tag, ThumbBadge, Type, UnderlineTabs, UploadIcon, WxAudio, WxImage, WxMaterialLibrary, WxSoundFx, WxSubtitle, WxTransition, WxVideo, Zap, ZoomIn, type LucideIcon } from '@/aurora-kit'
import { SUB_BASE, fmtDur, isText, type Asset, type AssetCat } from './model'
import { subCss } from './Stage'

export const CATS: { id: AssetCat; name: string; icon: LucideIcon }[] = [
  { id: 'video', name: '视频', icon: WxVideo },
  { id: 'audio', name: '音频', icon: WxAudio },
  { id: 'image', name: '图片', icon: WxImage },
  { id: 'subtitle', name: '字幕', icon: WxSubtitle },
  { id: 'fancy', name: '花字', icon: Type },
  { id: 'transition', name: '转场', icon: WxTransition },
  { id: 'sfx', name: '音效', icon: WxSoundFx },
]
/** 转场图标（素材卡片与时间轴转场块共用） */
export const TR_GLYPH: Record<string, LucideIcon> = { 叠化: Layers, 淡入淡出: Sun, 左右滑动: ArrowRight, 上下滑动: ArrowDown, 闪黑: Moon, 擦除: Eraser, 推拉: Maximize2, 缩放: ZoomIn, 旋转: RotateCcw, 翻页: Files, 模糊: Focus, 遮挡: Square, 甩镜: FastForward, 故障: Zap }
/** 转场缩略图：src/new-folder/<模板 id>.svg */
const TR_SVG = import.meta.glob<string>('/src/new-folder/*.svg', { eager: true, query: '?url', import: 'default' })
const trSvg = (id: string) => TR_SVG[`/src/new-folder/${id}.svg`]
/** 素材网格固定一行四列（收起时单列），卡片为正方形 */
const COLS = 4
const GAP = 8

type Props = {
  cat: AssetCat
  onCat: (c: AssetCat) => void
  lists: Record<AssetCat, Asset[]>
  collapsed: boolean
  onCollapse: (v: boolean) => void
  onLocal: (cat: AssetCat) => void
  onLibrary: (cat: AssetCat) => void
  onAutoSub: () => void
  subBusy: boolean
  onDragStart: (a: Asset, x: number, y: number) => void
  onAdd: (a: Asset) => void
  /** 已添加到轨道的素材 id */
  used: Set<string | undefined>
  /** 正在预览的素材 id */
  peek?: string
  onPeek: (a: Asset) => void
}

/**
 * 素材管理（.ce-assets）：分类切换（放不下时出现左右切换按钮，单列时一次只显示一个分类）；
 * 边缘按钮收起 / 展开（收起后固定单列）；网格固定一行四列正方形卡片；素材可拖拽或双击放入时间轴。
 */
export function AssetPanel({ cat, onCat, lists, collapsed, onCollapse, onLocal, onLibrary, onAutoSub, subBusy, onDragStart, onAdd, used, peek, onPeek }: Props) {
  const tabs = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  useLayoutEffect(() => {
    const tb = tabs.current
    if (!tb) return
    const measure = () => setOverflow(tb.scrollWidth > tb.clientWidth + 1)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(tb)
    return () => ro.disconnect()
  }, [collapsed])
  const n = collapsed ? 1 : COLS
  const single = n === 1
  const idx = CATS.findIndex((c) => c.id === cat)
  const go = (d: number) => {
    const next = CATS[(idx + d + CATS.length) % CATS.length]
    onCat(next.id)
    tabs.current?.querySelectorAll<HTMLElement>('[role="tab"]')[CATS.indexOf(next)]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }
  const list = lists[cat]
  const arrow = 'grid size-7 shrink-0 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg'

  return (
    <aside aria-label="素材管理" className={`ce-assets relative flex shrink-0 rounded-lg bg-surface shadow-[var(--shadow-card)] transition-[width] duration-300 ease-[var(--ease-ui8)] ${collapsed ? 'w-[132px]' : 'w-[34%] min-w-[264px]'}`}>
      <div className="flex min-w-0 flex-1 flex-col">
      {/* 分类切换：下划线选项卡，样式与参数设置一致 */}
      <div className="flex shrink-0 items-center gap-1 pt-2 pr-3 pl-3">
        {(single || overflow) && (
          <button className={arrow} aria-label="上一个分类" onClick={() => go(-1)}>
            <ChevronLeft size={16} />
          </button>
        )}
        {single ? (
          <div className="flex min-w-0 flex-1 justify-center">
            <UnderlineTabs tabs={[CATS[idx].name]} value={0} onChange={() => {}} />
          </div>
        ) : (
          <div ref={tabs} aria-label="素材分类" className="min-w-0 flex-1 overflow-x-hidden">
            <UnderlineTabs tabs={CATS.map((c) => c.name)} value={idx} onChange={(i) => onCat(CATS[i].id)} />
          </div>
        )}
        {(single || overflow) && (
          <button className={arrow} aria-label="下一个分类" onClick={() => go(1)}>
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pt-3 pb-3 pl-3">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: GAP }}>
          {(cat === 'video' || cat === 'audio' || cat === 'image') && <AddCard onLocal={() => onLocal(cat)} onLibrary={() => onLibrary(cat)} />}
          {cat === 'subtitle' && (
            <button onClick={onAutoSub} disabled={subBusy} title="为视频轨识别语音并生成字幕" className="flex aspect-square min-w-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-md border border-dashed border-accent/50 bg-accent-soft px-1 text-center text-accent transition-colors hover:border-accent hover:bg-accent/20 disabled:cursor-wait">
              {subBusy ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
              <span className="max-w-full truncate text-[12px] font-semibold">{subBusy ? '识别中…' : '智能生成字幕'}</span>
            </button>
          )}
          {list.map((a) => (
            <Tile key={a.id} a={a} onDragStart={onDragStart} onAdd={onAdd} used={used.has(a.id)} peeking={peek === a.id} onPeek={onPeek} />
          ))}
          {list.length === 0 && (cat === 'audio' || cat === 'image') && (
            <div className="grid place-items-center rounded-md bg-surface-2 px-3 py-6 text-center text-[12px] leading-relaxed text-fg-3" style={single ? undefined : { gridColumn: `2 / span ${n - 1}` }}>
              暂无{cat === 'audio' ? '音频' : '图片'}素材
              <br />
              可从本地上传或素材库添加
            </div>
          )}
        </div>
      </div>

      </div>
      {/* 收起 / 展开：卡片内右侧垂直居中，占用卡片内部空间 */}
      <div className="flex w-6 shrink-0 items-center justify-center">
        <button onClick={() => onCollapse(!collapsed)} aria-label={collapsed ? '展开素材管理' : '收起素材管理'} title={collapsed ? '展开' : '收起'} className="grid h-12 w-4 place-items-center rounded-xs bg-surface-2 text-fg-3 transition-colors hover:bg-accent hover:text-white">
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  )
}

/** 添加素材：点击展开「本地上传 / 素材库」，失焦后收起 */
function AddCard({ onLocal, onLibrary }: { onLocal: () => void; onLibrary: () => void }) {
  const [open, setOpen] = useState(false)
  const opt = 'flex min-h-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-sm bg-surface text-[11px] font-medium text-fg-2 transition-colors hover:bg-accent hover:text-white'
  return (
    <div tabIndex={-1} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)} className="aspect-square min-w-0 rounded-md outline-none">
      {open ? (
        <div className="anim-fade-up flex size-full flex-col gap-1 rounded-md bg-accent-soft p-1">
          <button autoFocus className={opt} onClick={() => (setOpen(false), onLocal())}>
            <UploadIcon size={16} />
            本地上传
          </button>
          <button className={opt} onClick={() => (setOpen(false), onLibrary())}>
            <WxMaterialLibrary size={16} />
            素材库
          </button>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="flex size-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-accent/50 bg-accent-soft text-accent transition-colors hover:border-accent hover:bg-accent/20">
          <Plus size={24} />
          <span className="text-[12px] font-semibold">添加素材</span>
        </button>
      )}
    </div>
  )
}

/** 素材卡片：预览图 + 名称压在底部；左键拖动超过 4px 开始拖入时间轴，双击直接添加 */
function Tile({ a, onDragStart, onAdd, used, peeking, onPeek }: { a: Asset; onDragStart: Props['onDragStart']; onAdd: Props['onAdd']; used: boolean; peeking: boolean; onPeek: Props['onPeek'] }) {
  const down = (e: RPointerEvent) => {
    if (e.button !== 0) return
    const x0 = e.clientX
    const y0 = e.clientY
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return
      off()
      onDragStart(a, ev.clientX, ev.clientY)
    }
    const off = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', off)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', off)
  }
  const label = a.name
  const video = a.cat === 'video' && !!a.src
  return (
    <div onPointerDown={down} onClick={() => video && onPeek(a)} onDoubleClick={() => onAdd(a)} title={`${label}（${video ? '单击预览，' : ''}拖拽或双击添加到时间轴）`} className="group relative aspect-square min-w-0 cursor-grab overflow-hidden rounded-md bg-surface-2 select-none active:cursor-grabbing">
      <TileArt a={a} />
      {a.cat === 'video' && used && (
        <ThumbBadge>
          <Tag tone="success">已使用</Tag>
        </ThumbBadge>
      )}
      {peeking && (
        <span className="absolute inset-0 grid place-items-center bg-black/35">
          <span className="grid size-8 place-items-center rounded-full bg-accent text-white">
            <Play size={16} variant="solid" className="translate-x-px" />
          </span>
        </span>
      )}
      {a.cat === 'video' && a.heart && (
        <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-pink backdrop-blur-sm" title="上一步中选用的版本">
          <Heart size={16} variant="solid" />
        </span>
      )}
      {a.duration !== undefined && a.cat !== 'video' && <span className="num absolute top-1.5 right-1.5 rounded-xs bg-black/55 px-1.5 py-0.5 text-[10px] text-white">{fmtDur(a.duration)}</span>}
      <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/75 to-transparent px-2 pt-5 pb-1.5 text-[12px] font-medium text-white">{label}</span>
      <span className={`pointer-events-none absolute inset-0 rounded-md ring-2 ring-accent transition-opacity ring-inset ${peeking ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
    </div>
  )
}

function TileArt({ a }: { a: Asset }) {
  if (a.cat === 'video' || a.cat === 'image')
    return a.cover ? <img src={a.cover} alt="" draggable={false} className="size-full object-cover" /> : a.src ? <video src={`${a.src}#t=0.1`} muted preload="metadata" className="size-full object-cover" /> : null
  if (isText(a.cat)) {
    const s = { ...SUB_BASE, ...a.sub }
    return (
      <div className="grid size-full place-items-center bg-surface-3 px-1 pb-6">
        <span className={s.effect === 'bounce' ? 'group-hover:animate-bounce' : ''} style={{ ...subCss({ ...s, size: Math.round(s.size * 0.2) }), whiteSpace: 'nowrap' }}>
          {a.sample}
        </span>
      </div>
    )
  }
  if (a.cat === 'transition') {
    const G = TR_GLYPH[a.tr ?? ''] ?? Layers
    // 直观示意图（SVG）+ 中心转场图标；名称由卡片底部标签显示
    return (
      <div className="relative size-full">
        <img src={trSvg(a.id)} alt="" draggable={false} className="size-full object-cover" />
        <span className="absolute inset-0 grid place-items-center pb-6 text-white">
          <G size={16} />
        </span>
      </div>
    )
  }
  // 音频 / 音效：主题色图形 + 波形示意
  const I = a.cat === 'sfx' ? WxSoundFx : AudioLines
  return (
    <div className={`flex size-full flex-col items-center justify-center gap-2 pb-6 ${a.cat === 'sfx' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
      <I size={24} />
      <span className="flex h-5 items-center gap-0.5">
        {[0.4, 0.8, 0.55, 1, 0.7, 0.45, 0.9, 0.6, 0.35].map((h, i) => (
          <span key={i} className="w-0.5 rounded-full bg-current opacity-70" style={{ height: `${h * 100}%` }} />
        ))}
      </span>
    </div>
  )
}
