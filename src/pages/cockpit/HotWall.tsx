import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react'
import { ArrowRight, Btn, DateRangePicker, IconBtn, Modal, todayNo, Package, RankTag, Sparkles, Tag, fmtDay, type DateRange } from '@/aurora-kit'
import { createPortal } from 'react-dom'
import { navigate } from '@/app/router'
import qianchuanLogo from '@/pages/works/qianchuan.svg'
import { useSize } from './charts'
import { DIMS, fmtClock, fmtDim, fmtInt, fnOf, hotWorks, staffOf, type Dim, type HotWork } from './data'

type Item = { w: HotWork; rank: number }

/**
 * 星际星云散落：每张卡片的位置、尺寸、三轴倾斜、模糊与透明度各不相同，刻意不对称、不共用水平基线。
 * cx / cy 为卡片中心在卡片墙中的位置（相对宽 / 高，可小于 0 或大于 1 以溢出边缘），hs 为卡片高度占卡片墙高度的比例。
 * 层级：TOP1 为核心层（偏右、最大、清晰、始终最上）；TOP2–6 为环绕散落层（漂浮倾斜 + 失焦）；GHOSTS 为远景星尘层。
 */
type Spot = { cx: number; cy: number; hs: number; rz: number; ry: number; rx: number; blur: number; op: number; z: number; px: number; py: number }
const SPOTS: Spot[] = [
  { cx: 0.57, cy: 0.49, hs: 0.78, rz: -1.5, ry: -4, rx: 2, blur: 0, op: 1, z: 30, px: 10, py: 6 },
  { cx: 0.21, cy: 0.29, hs: 0.44, rz: -8, ry: 15, rx: 5, blur: 1.5, op: 0.86, z: 22, px: 6, py: 5 },
  { cx: 0.865, cy: 0.37, hs: 0.4, rz: 6, ry: -18, rx: -4, blur: 2, op: 0.78, z: 21, px: 5, py: 3 },
  { cx: 0.31, cy: 0.8, hs: 0.34, rz: 12, ry: 10, rx: 8, blur: 2, op: 0.7, z: 20, px: 4, py: -3 },
  { cx: 0.8, cy: 0.85, hs: 0.3, rz: -15, ry: -12, rx: 6, blur: 2.5, op: 0.62, z: 19, px: 3, py: -2 },
  { cx: 0.055, cy: 0.66, hs: 0.26, rz: 5, ry: 22, rx: -6, blur: 3, op: 0.5, z: 18, px: -3, py: 2 },
]
/** 远景星尘：部分藏在 TOP1 背后、部分溢出卡片墙边缘的模糊残影 */
const GHOSTS = [
  { cx: 0.46, cy: 0.27, hs: 0.62, rz: -11, op: 0.2 },
  { cx: 0.985, cy: 0.08, hs: 0.5, rz: 17, op: 0.16 },
  { cx: 0.1, cy: 1.02, hs: 0.56, rz: -21, op: 0.14 },
]
const ENTER_DELAY = 300
const LEAVE_DELAY = 150
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** TOP1 渐变微光描边：1px 渐变环（内容区与边框区做差集遮罩） */
const GLOW_EDGE: CSSProperties = {
  background: 'linear-gradient(140deg, color-mix(in srgb, var(--fg) 70%, transparent), color-mix(in srgb, var(--accent) 80%, transparent) 35%, transparent 55%, color-mix(in srgb, var(--blue) 70%, transparent))',
  WebkitMask: 'linear-gradient(black, black) content-box, linear-gradient(black, black)',
  WebkitMaskComposite: 'xor',
  mask: 'linear-gradient(black, black) content-box exclude, linear-gradient(black, black)',
}
/** 描边流光只保留 1px 环：内容区与边框区做差集遮罩（.spin-border 自带 1px 内边距） */
const RING_ONLY: CSSProperties = {
  WebkitMask: 'linear-gradient(black, black) content-box, linear-gradient(black, black)',
  WebkitMaskComposite: 'xor',
  mask: 'linear-gradient(black, black) content-box exclude, linear-gradient(black, black)',
}
/** 封面加载失败时隐藏破图标记，露出卡片底色 */
const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = 'hidden'
}

/** 千川作品按当前维度降序排名；内部作品无排名，永远排在千川作品之后 */
function rankItems(qc: HotWork[], inner: HotWork[], dim: Dim): Item[] {
  const ranked = [...qc].sort((a, b) => b.biz![dim] - a.biz![dim]).map((w, i) => ({ w, rank: i + 1 }))
  return [...ranked, ...inner.map((w) => ({ w, rank: 0 }))]
}

/** 「查看完整榜单」入口暂时隐藏，原位置显示数据来源提示；完整榜单弹窗保留，改为 true 即恢复 */
const SHOW_FULL_BOARD = false

/* ================= 热门作品主视觉 ================= */
export default function HotWall({ qc, inner, range, className = '' }: { qc: HotWork[]; inner: HotWork[]; range: DateRange; className?: string }) {
  const [dim, setDim] = useState<Dim>('revenue')
  const [board, setBoard] = useState(false)
  const items = useMemo(() => rankItems(qc, inner, dim), [qc, inner, dim])
  const empty = !items.length
  return (
    <section aria-label="热门作品榜" className={`relative flex min-h-0 min-w-0 flex-col ${className}`}>
      {empty ? (
        <EmptyBox />
      ) : (
        <>
          <div className="flex shrink-0 justify-center">
            <DimTabs value={dim} onChange={setDim} />
          </div>
          <Orbit items={items.slice(0, SPOTS.length)} dim={dim} />
          <div className="flex h-8 shrink-0 items-center justify-center">
            {SHOW_FULL_BOARD ? (
              <Btn v="ghost" s="sm" onClick={() => setBoard(true)} className="!text-fg-2 hover:!text-accent">
                查看完整榜单
                <ArrowRight size={16} />
              </Btn>
            ) : (
              <p className="text-[12px] text-fg-3">该榜单数据来自于已关联的千川数据</p>
            )}
          </div>
        </>
      )}
      <FullBoard open={board} onClose={() => setBoard(false)} range={range} dim={dim} />
    </section>
  )
}

/** 极简维度切换：未选中为灰字，选中项高亮并在下方带一条发光短下划线 */
function DimTabs({ value, onChange }: { value: Dim; onChange: (d: Dim) => void }) {
  return (
    <div role="radiogroup" aria-label="热门作品排序维度" className="flex items-center gap-1">
      {DIMS.map((d) => {
        const on = d.k === value
        return (
          <button key={d.k} role="radio" aria-checked={on} onClick={() => onChange(d.k)} className={`relative h-8 px-3 text-[13px] transition-colors duration-200 ${on ? 'font-semibold text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
            {d.name}
            <span aria-hidden className={`absolute bottom-0.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-accent shadow-[var(--shadow-glow)] transition-opacity duration-200 ${on ? 'opacity-100' : 'opacity-0'}`} />
          </button>
        )
      })}
    </div>
  )
}

/* ================= 星云卡片墙 ================= */
function Orbit({ items, dim }: { items: Item[]; dim: Dim }) {
  const [ref, { h }] = useSize<HTMLDivElement>()
  const [hot, setHot] = useState<{ id: string; at: DOMRect } | null>(null)
  const tIn = useRef<number | undefined>(undefined)
  const tOut = useRef<number | undefined>(undefined)
  useEffect(
    () => () => {
      clearTimeout(tIn.current)
      clearTimeout(tOut.current)
    },
    [],
  )
  // 悬浮 300ms 后高亮并在该卡片旁弹出预览；移出 150ms 后消失（移入预览窗可保持）
  const enter = (id: string, el: HTMLElement) => {
    clearTimeout(tOut.current)
    clearTimeout(tIn.current)
    tIn.current = window.setTimeout(() => setHot({ id, at: el.getBoundingClientRect() }), ENTER_DELAY)
  }
  const stay = () => clearTimeout(tOut.current)
  const leave = () => {
    clearTimeout(tIn.current)
    clearTimeout(tOut.current)
    tOut.current = window.setTimeout(() => setHot(null), LEAVE_DELAY)
  }
  // 键盘聚焦立即显示
  const focus = (id: string, el: HTMLElement) => {
    clearTimeout(tIn.current)
    clearTimeout(tOut.current)
    setHot({ id, at: el.getBoundingClientRect() })
  }
  const hi = items.findIndex((it) => it.w.id === hot?.id)

  const tilt = (e: MouseEvent<HTMLDivElement>) => {
    if (reduceMotion()) return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3))
    e.currentTarget.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3))
  }
  const untilt = (e: MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--px', '0')
    e.currentTarget.style.setProperty('--py', '0')
  }

  return (
    // 不裁切、无边框：光晕、模糊与溢出的星尘自然延伸
    <div ref={ref} onMouseMove={tilt} onMouseLeave={untilt} className="relative min-h-0 flex-1 [--px:0] [--py:0]">
      {/* 极光星云：两团偏移的紫 / 蓝弥散光晕 */}
      <span aria-hidden className="pointer-events-none absolute top-[18%] left-[34%] h-[70%] w-[62%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--accent),transparent)] opacity-[0.16] blur-2xl" />
      <span aria-hidden className="pointer-events-none absolute top-[42%] left-[74%] h-[60%] w-[48%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--blue),transparent)] opacity-[0.12] blur-2xl" />
      {h > 0 &&
        GHOSTS.map((g, i) => {
          const it = items[(i + 2) % items.length]
          const gh = h * g.hs
          return (
            <span key={i} aria-hidden className="pointer-events-none absolute overflow-hidden rounded-xl bg-surface-2" style={{ left: `${g.cx * 100}%`, top: `${g.cy * 100}%`, width: (gh * 9) / 16, height: gh, zIndex: 1, opacity: g.op, filter: 'blur(6px)', transform: `translate(-50%, -50%) rotateZ(${g.rz}deg)` }}>
              <img src={it.w.img} alt="" draggable={false} onError={hideBroken} className="size-full object-cover" />
            </span>
          )
        })}
      {h > 0 && items.map((it, i) => <OrbitCard key={it.w.id} it={it} spot={SPOTS[i]} core={i === 0} dim={dim} h={h} on={hot?.id === it.w.id} onEnter={(el) => enter(it.w.id, el)} onLeave={leave} onFocus={(el) => focus(it.w.id, el)} />)}
      {hi >= 0 && hot && <Preview key={items[hi].w.id} it={items[hi]} dim={dim} at={hot.at} onEnter={stay} onLeave={leave} />}
    </div>
  )
}

function QcMark({ className = '' }: { className?: string }) {
  return (
    <span title="千川投放作品" className={`grid size-6 place-items-center rounded-full bg-white/90 ${className}`}>
      <img src={qianchuanLogo} alt="千川" draggable={false} className="size-3.5" />
    </span>
  )
}

function OrbitCard({ it, spot: g, core, dim, h, on, onEnter, onLeave, onFocus }: { it: Item; spot: Spot; core: boolean; dim: Dim; h: number; on: boolean; onEnter: (el: HTMLElement) => void; onLeave: () => void; onFocus: (el: HTMLElement) => void }) {
  const ch = h * g.hs
  const biz = it.w.biz
  // 漂浮在太空中的三轴倾斜；悬浮时原地清晰、摆正并微放大
  const style: CSSProperties = {
    left: `${g.cx * 100}%`,
    top: `${g.cy * 100}%`,
    width: (ch * 9) / 16,
    height: ch,
    zIndex: on ? 40 : g.z,
    transform: `translate(-50%, -50%) translate(calc(var(--px) * ${g.px}px), calc(var(--py) * ${g.py}px)) perspective(1000px) rotateY(${on ? g.ry * 0.3 : g.ry}deg) rotateX(${on ? 0 : g.rx}deg) rotateZ(${on ? 0 : g.rz}deg) scale(${on ? 1.06 : 1})`,
    filter: on || !g.blur ? 'none' : `blur(${g.blur}px)`,
    opacity: on ? 1 : g.op,
  }
  // 小卡片按比例缩小文字，避免挤出卡片
  const k = Math.max(0.62, Math.min(1, ch / 300))
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={`${it.rank ? `TOP ${it.rank}` : '内部作品'} · ${it.w.title}`}
      onMouseEnter={(e) => onEnter(e.currentTarget)}
      onMouseLeave={onLeave}
      onFocus={(e) => onFocus(e.currentTarget)}
      onBlur={onLeave}
      className={`ck-card absolute overflow-hidden rounded-lg bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent ${core ? 'shadow-[var(--shadow-glow)]' : 'shadow-[var(--shadow-xl)]'}`}
      style={style}
    >
      <img src={it.w.img} alt="" draggable={false} onError={hideBroken} className="absolute inset-0 size-full object-cover" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />
      {core && !on && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-lg p-px" style={GLOW_EDGE} />}
      {/* 悬浮：系统规范「描边流光」—— 一圈光效顺时针绕行 */}
      {on && <span aria-hidden className="spin-border is-focus pointer-events-none absolute inset-0 z-10 !rounded-lg !shadow-none" style={RING_ONLY} />}
      {it.rank > 0 && (
        <span className="absolute top-3 left-3 origin-top-left whitespace-nowrap" style={{ scale: k }}>
          <RankTag rank={it.rank} />
        </span>
      )}
      {biz && <QcMark className="absolute top-3 right-3" />}
      <div className="absolute inset-x-0 bottom-0 origin-bottom-left p-3.5" style={{ scale: k, width: `${100 / k}%` }}>
        <div className="truncate text-[13px] font-semibold text-white">{it.w.title}</div>
        {biz ? (
          <div className="mt-2">
            <div className="text-[11px] text-white/60">{DIMS.find((d) => d.k === dim)!.label}</div>
            <div className="num mt-1 text-[20px] leading-none font-bold text-white">{fmtDim(dim, biz[dim])}</div>
          </div>
        ) : (
          <dl className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <dt className="text-white/55">时长</dt>
              <dd className="num mt-0.5 text-[13px] text-white">{fmtClock(it.w.dur)}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-white/55">制作人</dt>
              <dd className="mt-0.5 truncate text-[13px] text-white">{staffOf(it.w.staff).name}</dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  )
}

/* ================= 悬浮预览窗 ================= */
function Metric({ k, v, on }: { k: string; v: string; on?: boolean }) {
  return (
    <div className={`min-w-0 rounded-sm px-2.5 py-2 transition-colors ${on ? 'bg-accent-soft' : 'bg-surface-2'}`}>
      <dt className={`text-[11px] ${on ? 'text-accent' : 'text-fg-3'}`}>{k}</dt>
      <dd className={`num mt-0.5 truncate text-[16px] font-semibold ${on ? 'text-accent' : 'text-fg'}`}>{v}</dd>
    </div>
  )
}

/** 预览窗尺寸（较上一版放大 20%）与距卡片的间距 */
const POP_W = 288
const POP_GAP = 16

/**
 * 跟随弹出的预览窗：弹在悬浮卡片的旁边（卡片偏右则弹在左侧，偏左则弹在右侧），垂直方向与卡片居中并限制在视口内；
 * 挂到 body 上叠加在整个页面最上层，系统毛玻璃背景；封面缓慢推近、视频自动播放，当前排序维度高亮。
 */
function Preview({ it, dim, at, onEnter, onLeave }: { it: Item; dim: Dim; at: DOMRect; onEnter: () => void; onLeave: () => void }) {
  const [broken, setBroken] = useState(false)
  const fn = fnOf(it.w.fn)
  const who = staffOf(it.w.staff)
  const biz = it.w.biz
  const vw = window.innerWidth
  const vhh = window.innerHeight
  const vh = Math.round(Math.max(140, Math.min((POP_W * 4) / 3, vhh - (biz ? 260 : 210))))
  const ph = vh + (biz ? 236 : 186)
  const right = at.left + at.width / 2 > vw / 2
  const left = right ? Math.max(8, at.left - POP_GAP - POP_W) : Math.min(vw - POP_W - 8, at.right + POP_GAP)
  const top = Math.min(Math.max(8, at.top + at.height / 2 - ph / 2), vhh - ph - 8)
  return createPortal(
    <aside
      aria-label={`${it.w.title} 预览`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`fixed z-[1200] rounded-xl bg-[var(--glass)] p-2.5 shadow-[var(--shadow-4)] backdrop-blur-xl ${right ? 'anim-slide-l' : 'anim-fade-up'}`}
      style={{ left, top, width: POP_W }}
    >
      {/* 指向卡片的小三角 */}
      <span aria-hidden className={`absolute top-1/2 size-3 -translate-y-1/2 rotate-45 bg-[var(--glass)] ${right ? '-right-1.5' : '-left-1.5'}`} />
      <div className="relative overflow-hidden rounded-lg bg-bg" style={{ height: vh }}>
        <img src={it.w.img} alt="" onError={hideBroken} className="ck-zoom absolute inset-0 size-full object-cover" />
        {!broken && <video src={it.w.video} poster={it.w.img} autoPlay muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" onError={() => setBroken(true)} className="absolute inset-0 size-full object-cover" />}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute top-2.5 left-2.5 whitespace-nowrap">{it.rank ? <RankTag rank={it.rank} /> : <span className="inline-flex h-5 items-center rounded-xs bg-black/45 px-1.5 text-[11px] font-semibold text-white backdrop-blur-md">内部作品</span>}</span>
        <span className="num absolute right-2.5 bottom-2.5 rounded-xs bg-black/55 px-1.5 py-0.5 text-[12px] text-white">{fmtClock(it.w.dur)}</span>
      </div>
      <div className="px-1.5 pt-3 pb-1">
        <div className="line-clamp-2 text-[15px] leading-snug font-semibold text-fg">{it.w.title}</div>
        <div className="mt-2 flex min-w-0 items-center gap-1.5 text-[12px] text-fg-3">
          <Tag tone={fn.tone}>{fn.name}</Tag>
          <span className="truncate">
            {who.name} · <span className="num">{fmtDay(it.w.created)}</span>
          </span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {biz ? (
            DIMS.map((d) => <Metric key={d.k} k={d.label} v={fmtDim(d.k, biz[d.k])} on={d.k === dim} />)
          ) : (
            <>
              <Metric k="时长" v={fmtClock(it.w.dur)} />
              <Metric k="制作人" v={who.name} />
            </>
          )}
        </dl>
      </div>
    </aside>,
    document.body,
  )
}

/* ================= 空态：发光空箱 ================= */
function EmptyBox() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
      <div className="relative grid size-40 place-items-center">
        <span aria-hidden className="absolute inset-6 rounded-full bg-accent/30 blur-2xl motion-safe:animate-pulse" />
        <span aria-hidden className="ck-spin absolute inset-0 rounded-full border border-dashed border-accent/30" />
        <span aria-hidden className="absolute inset-6 rounded-full border border-accent/15" />
        <div className="spin-border relative size-20 !rounded-lg shadow-[var(--shadow-glow)]">
          <div className="grid size-full place-items-center rounded-lg bg-surface-2 text-accent">
            <Package size={40} />
          </div>
        </div>
      </div>
      <p className="mt-4 text-[16px] font-semibold text-fg">暂无热门作品</p>
      <p className="mt-1.5 text-[13px] text-fg-3">所选时间范围内还没有千川投放作品或内部作品</p>
      <Btn className="mt-5" onClick={() => navigate('smart-create')}>
        <Sparkles size={16} />
        去创作作品
      </Btn>
    </div>
  )
}

/* ================= 完整榜单（超大弹窗 · 表格） ================= */
const TH = 'sticky top-0 z-10 bg-surface px-4 py-3 text-left text-[12px] font-medium whitespace-nowrap text-fg-3'
const TD = 'px-4 py-3 align-middle'
const NUM = `${TD} num text-right text-[13px] whitespace-nowrap text-fg`

/** 表格内缩略图 + 名称 */
function MediaCell({ thumb, title, sub }: { thumb: string; title: string; sub?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="h-14 w-8 shrink-0 overflow-hidden rounded-xs bg-surface-2">
        <img src={thumb} alt="" draggable={false} onError={hideBroken} className="size-full object-cover" />
      </span>
      <div className="min-w-0">
        <div className="truncate text-[13px] font-medium text-fg">{title}</div>
        {sub && <div className="mt-1 flex items-center gap-1.5 text-[11px] text-fg-3">{sub}</div>}
      </div>
    </div>
  )
}

/** 排序箭头：上下两个实心三角，当前方向高亮为主题色 */
function SortGlyph({ dir }: { dir: 'asc' | 'desc' | null }) {
  return (
    <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden className="shrink-0">
      <path d="M4 0.5 7.5 5H0.5z" className={dir === 'asc' ? 'fill-accent' : 'fill-fg-3 opacity-50'} />
      <path d="M4 11.5 0.5 7h7z" className={dir === 'desc' ? 'fill-accent' : 'fill-fg-3 opacity-50'} />
    </svg>
  )
}

/** 表头里的可排序字段：点击当前字段切换正序 / 倒序，点击其他字段切换过去并默认倒序 */
function SortTh({ k, label, dim, dir, onSort }: { k: Dim; label: string; dim: Dim; dir: 'asc' | 'desc'; onSort: (k: Dim) => void }) {
  const on = dim === k
  return (
    <th className={`${TH} text-right`} aria-sort={on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => onSort(k)} className={`inline-flex items-center gap-1.5 transition-colors hover:text-fg ${on ? 'text-fg' : ''}`}>
        {label}
        <SortGlyph dir={on ? dir : null} />
      </button>
    </th>
  )
}

/**
 * 完整榜单：自带时间范围（打开时同步驾驶舱当前范围，弹窗内单独筛选）；排序字段与方向在表头切换。
 * 排名始终按所选字段从高到低计算；内部作品无投放数据，固定排在千川作品之后。
 */
function FullBoard({ open, onClose, range: pageRange, dim: pageDim }: { open: boolean; onClose: () => void; range: DateRange; dim: Dim }) {
  const [range, setRange] = useState(pageRange)
  const [dim, setDim] = useState<Dim>(pageDim)
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  useEffect(() => {
    if (!open) return
    setRange(pageRange)
    setDim(pageDim)
    setDir('desc')
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => {
    const { qc, inner } = hotWorks(range, todayNo())
    const ranked = rankItems(qc, inner, dim)
    const q = ranked.filter((i) => i.rank)
    return [...(dir === 'desc' ? q : [...q].reverse()), ...ranked.filter((i) => !i.rank)]
  }, [range, dim, dir])
  const sort = (k: Dim) => {
    if (k === dim) setDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    else {
      setDim(k)
      setDir('desc')
    }
  }
  const th = { dim, dir, onSort: sort }
  return (
    <Modal open={open} onClose={onClose} label="热门作品完整榜单" width={100000}>
      {/* 弹窗距视口四边 24px：宽度由 Modal 限制为视口 − 48，高度撑满 */}
      <div className="flex h-[calc(var(--app-vh,100vh)-48px)] min-h-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 px-6 py-4">
          <h2 className="truncate text-[16px] font-bold tracking-[-0.015em] text-fg">热门作品完整榜单</h2>
          <div className="flex items-center gap-3">
            <DateRangePicker value={range} onChange={setRange} label="榜单时间范围" />
            <IconBtn n="x" label="关闭" onClick={onClose} />
          </div>
        </header>
        <div className="scroll-hover min-h-0 flex-1 overflow-auto px-2 pb-4">
          {items.length ? (
            <table className="w-full min-w-[1100px] border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className={`${TH} w-16 text-center`}>排名</th>
                  <th className={TH}>作品信息</th>
                  <th className={TH}>关联素材</th>
                  <th className={TH}>制作人</th>
                  <SortTh k="shows" label="展示次数" {...th} />
                  <SortTh k="clicks" label="点击次数" {...th} />
                  <SortTh k="roi" label="支付ROI" {...th} />
                  <SortTh k="revenue" label="成交" {...th} />
                  <th className={`${TH} text-right`}>消耗</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const b = it.w.biz
                  const fn = fnOf(it.w.fn)
                  const na = <span className="text-fg-3">—</span>
                  return (
                    <tr key={it.w.id} className="border-b border-line transition-colors hover:bg-surface-2">
                      <td className={TD}>
                        <span className="flex justify-center whitespace-nowrap">{it.rank ? <RankTag rank={it.rank} /> : <span className="text-[12px] text-fg-3">—</span>}</span>
                      </td>
                      <td className={`${TD} max-w-[320px]`}>
                        <MediaCell thumb={it.w.thumb} title={it.w.title} sub={<><Tag tone={fn.tone}>{fn.name}</Tag><span className="num">{fmtClock(it.w.dur)}</span></>} />
                      </td>
                      <td className={`${TD} max-w-[280px]`}>
                        <MediaCell thumb={it.w.material.thumb} title={it.w.material.title} />
                      </td>
                      <td className={`${TD} text-[13px] whitespace-nowrap text-fg-2`}>{staffOf(it.w.staff).name}</td>
                      <td className={NUM}>{b ? fmtInt(b.shows) : na}</td>
                      <td className={NUM}>{b ? fmtInt(b.clicks) : na}</td>
                      <td className={NUM}>{b ? b.roi.toFixed(2) : na}</td>
                      <td className={NUM}>{b ? `¥${fmtInt(b.revenue)}` : na}</td>
                      <td className={NUM}>{b ? `¥${fmtInt(b.revenue / b.roi)}` : na}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <p className="py-16 text-center text-[13px] text-fg-3">所选时间范围内暂无作品</p>
          )}
        </div>
      </div>
    </Modal>
  )
}
