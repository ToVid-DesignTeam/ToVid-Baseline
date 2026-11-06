import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type SyntheticEvent } from 'react'
import { ArrowRight, Btn, Drawer, IconBtn, Package, RankTag, Sparkles, Tag, fmtDay, fmtRange, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { Seg } from '@/pages/ad-compass/parts'
import qianchuanLogo from '@/pages/works/qianchuan.svg'
import { useSize } from './charts'
import { DIMS, fmtClock, fmtDim, fnOf, staffOf, type Dim, type HotWork } from './data'

type Item = { w: HotWork; rank: number }

/**
 * 星云 3D 排布（坐标以主卡宽 / 高为单位，相对中心）：TOP1 居中最大最清晰；TOP2 / 3 位于左右、轻微 3D 偏转并微失焦；
 * TOP4 / 5 位于更外侧、更小更虚。ry 为 Y 轴偏转（外沿向后退，形成环绕景深），rot 为 Z 轴倾斜，px / py 为鼠标视差系数。
 * 相邻卡片之间留有间隙，名称与数据始终完整可见。
 */
const SCATTER = [
  { x: 0, y: 0, s: 1, op: 1, blur: 0, ry: 0, rot: 0, px: 10, py: 6 },
  { x: -0.98, y: -0.08, s: 0.72, op: 0.8, blur: 1.5, ry: -16, rot: -2, px: 6, py: 4 },
  { x: 1.0, y: 0.09, s: 0.72, op: 0.8, blur: 1.5, ry: 16, rot: 2, px: 6, py: 4 },
  { x: -1.62, y: 0.17, s: 0.52, op: 0.5, blur: 3, ry: -26, rot: -4, px: 2, py: 1 },
  { x: 1.64, y: -0.16, s: 0.52, op: 0.5, blur: 3, ry: 26, rot: 4, px: 2, py: 1 },
]
/** 背景星尘：极度模糊、透明度极低的卡片残影 */
const DEEP = [
  { x: -0.7, y: -0.2, s: 1.3, rot: -16, op: 0.1 },
  { x: 0.78, y: 0.18, s: 1.4, rot: 14, op: 0.09 },
  { x: 0, y: 0.05, s: 1.75, rot: 4, op: 0.06 },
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
/** 封面加载失败时隐藏破图标记，露出卡片底色 */
const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = 'hidden'
}

/** 千川作品按当前维度降序排名；内部作品无排名，永远排在千川作品之后 */
function rankItems(qc: HotWork[], inner: HotWork[], dim: Dim): Item[] {
  const ranked = [...qc].sort((a, b) => b.biz![dim] - a.biz![dim]).map((w, i) => ({ w, rank: i + 1 }))
  return [...ranked, ...inner.map((w) => ({ w, rank: 0 }))]
}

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
          <Orbit items={items.slice(0, SCATTER.length)} dim={dim} />
          <div className="flex shrink-0 justify-center">
            <Btn v="ghost" s="sm" onClick={() => setBoard(true)} className="!text-fg-2 hover:!text-accent">
              查看完整榜单
              <ArrowRight size={16} />
            </Btn>
          </div>
        </>
      )}
      <FullBoard open={board} onClose={() => setBoard(false)} items={items} dim={dim} onDim={setDim} range={range} />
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
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const [hot, setHot] = useState<string | null>(null)
  const tIn = useRef<number | undefined>(undefined)
  const tOut = useRef<number | undefined>(undefined)
  useEffect(
    () => () => {
      clearTimeout(tIn.current)
      clearTimeout(tOut.current)
    },
    [],
  )
  // 悬浮 300ms 后高亮并显示预览；移出 150ms 后消失（移入预览窗可保持）
  const enter = (id: string) => {
    clearTimeout(tOut.current)
    clearTimeout(tIn.current)
    tIn.current = window.setTimeout(() => setHot(id), ENTER_DELAY)
  }
  const stay = () => clearTimeout(tOut.current)
  const leave = () => {
    clearTimeout(tIn.current)
    clearTimeout(tOut.current)
    tOut.current = window.setTimeout(() => setHot(null), LEAVE_DELAY)
  }
  // 键盘聚焦立即显示
  const focus = (id: string) => {
    clearTimeout(tIn.current)
    clearTimeout(tOut.current)
    setHot(id)
  }

  // 主卡高度占区域 86%；宽度受横向散布约束（最外侧卡外沿约 1.9 倍主卡宽，保证不超出中栏）
  const cw = Math.max(64, Math.min((h * 0.86 * 9) / 16, w / 3.85))
  const ch = (cw * 16) / 9
  const hi = items.findIndex((it) => it.w.id === hot)
  // 预览窗宽度：不遮挡居中主卡
  const pw = Math.round(Math.max(168, Math.min(240, w / 2 - cw * 0.56 - 16)))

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
    <div ref={ref} onMouseMove={tilt} onMouseLeave={untilt} className="relative min-h-0 flex-1 [--px:0] [--py:0]">
      {/* 不裁切：光晕与模糊自然溢出 */}
      <div className="absolute inset-0">
        {w > 0 && <OrbitRing w={w} h={h} cw={cw} ch={ch} />}
        {w > 0 &&
          DEEP.map((d, i) => {
            const it = items[(i + 3) % items.length]
            return (
              <span key={i} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 overflow-hidden rounded-xl bg-surface-2" style={{ width: cw, height: ch, opacity: d.op, filter: 'blur(28px)', transform: `translate(-50%, -50%) translate(${(d.x * cw).toFixed(1)}px, ${(d.y * ch).toFixed(1)}px) rotateZ(${d.rot}deg) scale(${d.s})` }}>
                <img src={it.w.img} alt="" draggable={false} onError={hideBroken} className="size-full object-cover" />
              </span>
            )
          })}
        {w > 0 && items.map((it, i) => <OrbitCard key={it.w.id} it={it} pos={i} dim={dim} cw={cw} ch={ch} on={hot === it.w.id} onEnter={() => enter(it.w.id)} onLeave={leave} onFocus={() => focus(it.w.id)} />)}
      </div>
      {hi >= 0 && <Preview key={items[hi].w.id} it={items[hi]} dim={dim} side={SCATTER[hi].x > 0 ? 'left' : 'right'} width={pw} maxH={h} onEnter={stay} onLeave={leave} />}
    </div>
  )
}

/** 星云背景：主卡背后的主题色光晕 + 两团偏移的淡蓝星云（不绘制轨道，避免与卡片交叠） */
function OrbitRing({ cw, ch }: { w: number; h: number; cw: number; ch: number }) {
  return (
    <>
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 blur-3xl" style={{ width: cw * 1.6, height: ch * 0.8 }} />
      <span aria-hidden className="pointer-events-none absolute top-[28%] left-[22%] rounded-full bg-blue/10 blur-3xl" style={{ width: cw * 1.4, height: ch * 0.5 }} />
      <span aria-hidden className="pointer-events-none absolute right-[18%] bottom-[22%] rounded-full bg-accent/10 blur-3xl" style={{ width: cw * 1.4, height: ch * 0.5 }} />
    </>
  )
}

function QcMark({ className = '' }: { className?: string }) {
  return (
    <span title="千川投放作品" className={`grid size-6 place-items-center rounded-full bg-white/90 ${className}`}>
      <img src={qianchuanLogo} alt="千川" draggable={false} className="size-3.5" />
    </span>
  )
}

function OrbitCard({ it, pos, dim, cw, ch, on, onEnter, onLeave, onFocus }: { it: Item; pos: number; dim: Dim; cw: number; ch: number; on: boolean; onEnter: () => void; onLeave: () => void; onFocus: () => void }) {
  const g = SCATTER[pos]
  const far = pos > 0
  const biz = it.w.biz
  // 悬浮：原地变清晰、摆正并微放大
  const style: CSSProperties = {
    width: cw,
    height: ch,
    zIndex: on ? 20 : far ? 10 - pos : 10,
    transform: `translate(-50%, -50%) perspective(900px) translate(calc(${(g.x * cw).toFixed(1)}px + var(--px) * ${g.px}px), calc(${(g.y * ch).toFixed(1)}px + var(--py) * ${g.py}px)) rotateY(${on ? g.ry * 0.3 : g.ry}deg) rotateZ(${on ? 0 : g.rot}deg) scale(${on ? g.s * 1.06 : g.s})`,
    filter: on || !g.blur ? 'none' : `blur(${g.blur}px)`,
    opacity: on ? 1 : g.op,
  }
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={`${it.rank ? `TOP ${it.rank}` : '内部作品'} · ${it.w.title}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onFocus}
      onBlur={onLeave}
      className={`ck-card absolute top-1/2 left-1/2 overflow-hidden rounded-lg bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent ${far ? 'shadow-[var(--shadow-xl)]' : 'shadow-[var(--shadow-glow)]'}`}
      style={style}
    >
      <img src={it.w.img} alt="" draggable={false} onError={hideBroken} className="absolute inset-0 size-full object-cover" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />
      {!far && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-lg p-px" style={GLOW_EDGE} />}
      {it.rank > 0 && (
        <span className="absolute top-3 left-3 whitespace-nowrap">
          <RankTag rank={it.rank} />
        </span>
      )}
      {biz && <QcMark className="absolute top-3 right-3" />}
      <div className="absolute inset-x-0 bottom-0 p-3.5">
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
    <div className={`min-w-0 rounded-sm px-2 py-1.5 ${on ? 'bg-accent-soft' : 'bg-surface-2'}`}>
      <dt className={`text-[10px] ${on ? 'text-accent' : 'text-fg-3'}`}>{k}</dt>
      <dd className={`num mt-0.5 truncate text-[13px] font-semibold ${on ? 'text-accent' : 'text-fg'}`}>{v}</dd>
    </div>
  )
}

/** 视频播放预览 + 精简信息：浮现在卡片墙远离该卡片的一侧；当前排序维度高亮 */
function Preview({ it, dim, side, width, maxH, onEnter, onLeave }: { it: Item; dim: Dim; side: 'left' | 'right'; width: number; maxH: number; onEnter: () => void; onLeave: () => void }) {
  const [broken, setBroken] = useState(false)
  const fn = fnOf(it.w.fn)
  const who = staffOf(it.w.staff)
  const biz = it.w.biz
  const vh = Math.round(Math.max(80, Math.min((width * 4) / 3, maxH - (biz ? 200 : 152))))
  return (
    <aside
      aria-label={`${it.w.title} 预览`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`anim-fade-up absolute top-1/2 z-40 -translate-y-1/2 rounded-lg bg-[var(--glass)] p-2 shadow-[var(--shadow-4)] backdrop-blur-xl ${side === 'left' ? 'left-2' : 'right-2'}`}
      style={{ width }}
    >
      <div className="relative overflow-hidden rounded-md bg-bg" style={{ height: vh }}>
        <img src={it.w.img} alt="" onError={hideBroken} className="absolute inset-0 size-full object-cover" />
        {!broken && <video src={it.w.video} poster={it.w.img} autoPlay muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" onError={() => setBroken(true)} className="absolute inset-0 size-full object-cover" />}
        <span className="absolute top-2 left-2 whitespace-nowrap">{it.rank ? <RankTag rank={it.rank} /> : <span className="inline-flex h-5 items-center rounded-xs bg-black/45 px-1.5 text-[11px] font-semibold text-white backdrop-blur-md">内部作品</span>}</span>
        <span className="num absolute right-2 bottom-2 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] text-white">{fmtClock(it.w.dur)}</span>
      </div>
      <div className="px-1.5 pt-2.5 pb-1">
        <div className="line-clamp-2 text-[13px] leading-snug font-semibold text-fg">{it.w.title}</div>
        <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[11px] text-fg-3">
          <Tag tone={fn.tone}>{fn.name}</Tag>
          <span className="truncate">
            {who.name} · <span className="num">{fmtDay(it.w.created)}</span>
          </span>
        </div>
        <dl className="mt-2.5 grid grid-cols-2 gap-1.5">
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
    </aside>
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

/* ================= 完整榜单（抽屉） ================= */
function BoardRow({ it, dim }: { it: Item; dim: Dim }) {
  const fn = fnOf(it.w.fn)
  const biz = it.w.biz
  return (
    <li className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-surface-2">
      <span className="flex w-14 shrink-0 justify-center whitespace-nowrap">{it.rank ? <RankTag rank={it.rank} /> : <span className="text-[12px] text-fg-3">—</span>}</span>
      <span className="h-16 w-9 shrink-0 overflow-hidden rounded-sm bg-surface-2">
        <img src={it.w.thumb} alt="" draggable={false} onError={hideBroken} className="size-full object-cover" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-fg">{it.w.title}</div>
        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-fg-3">
          <Tag tone={fn.tone}>{fn.name}</Tag>
          <span className="truncate">
            {staffOf(it.w.staff).name} · <span className="num">{fmtClock(it.w.dur)}</span>
          </span>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className={`num ${biz ? 'text-[15px] font-bold text-fg' : 'text-[13px] text-fg-2'}`}>{biz ? fmtDim(dim, biz[dim]) : fmtDay(it.w.created)}</div>
        <div className="mt-0.5 text-[11px] text-fg-3">{biz ? DIMS.find((d) => d.k === dim)!.label : '创建日期'}</div>
      </div>
    </li>
  )
}

function FullBoard({ open, onClose, items, dim, onDim, range }: { open: boolean; onClose: () => void; items: Item[]; dim: Dim; onDim: (d: Dim) => void; range: DateRange }) {
  const qc = items.filter((i) => i.rank)
  const inner = items.filter((i) => !i.rank)
  return (
    <Drawer open={open} onClose={onClose} side="right" label="热门作品完整榜单">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div className="min-w-0">
          <div className="truncate text-[16px] font-bold tracking-[-0.015em] text-fg">热门作品完整榜单</div>
          <div className="mt-0.5 text-[12px] text-fg-3">
            <span className="num">{fmtRange(range)}</span> · 千川作品 {qc.length} · 内部作品 {inner.length}
          </div>
        </div>
        <IconBtn n="x" label="关闭" onClick={onClose} />
      </header>
      <div className="shrink-0 px-6 pt-4 pb-1">
        <Seg options={DIMS} value={dim} onChange={onDim} label="榜单排序维度" />
      </div>
      <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        {qc.length > 0 && (
          <section>
            <h3 className="px-2 pt-4 pb-2 text-[12px] font-semibold text-fg-3">千川作品 · 按{DIMS.find((d) => d.k === dim)!.label}排序</h3>
            <ol>
              {qc.map((it) => (
                <BoardRow key={it.w.id} it={it} dim={dim} />
              ))}
            </ol>
          </section>
        )}
        {inner.length > 0 && (
          <section>
            <h3 className="px-2 pt-4 pb-2 text-[12px] font-semibold text-fg-3">内部作品 · 未关联千川数据，按创建时间排序</h3>
            <ol>
              {inner.map((it) => (
                <BoardRow key={it.w.id} it={it} dim={dim} />
              ))}
            </ol>
          </section>
        )}
        {!items.length && <p className="py-16 text-center text-[13px] text-fg-3">所选时间范围内暂无作品</p>}
      </div>
    </Drawer>
  )
}
