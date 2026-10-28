import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { ChartTooltip, CHART_COLORS, Icons } from '@/aurora-kit'

type Tip = Parameters<typeof ChartTooltip>[0]['tip']

/** 容器宽度（随窗口缩放、抽屉打开自动重绘） */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** 图表 / 表格统一空态 */
export function ChartEmpty({ height = 240, text = '暂无数据', sub = '当前账户在所选时间内没有投放数据' }: { height?: number; text?: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-md bg-surface-2 text-center" style={{ height }}>
      <span className="grid size-12 place-items-center rounded-full bg-surface-3 text-fg-3">
        <Icons.BarChart3 size={20} />
      </span>
      <div>
        <div className="text-[13px] font-semibold text-fg-2">{text}</div>
        <div className="mt-1 text-[12px] text-fg-3">{sub}</div>
      </div>
    </div>
  )
}

/** 向上取「好看」的刻度最大值 */
export function niceMax(v: number, ticks = 4) {
  if (v <= 0) return 1
  const raw = v / ticks
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * mag >= raw)! * mag
  return step * ticks
}
const short = (v: number) => (Math.abs(v) >= 1e4 ? `${+(v / 1e4).toFixed(1)}万` : Math.abs(v) < 10 && v % 1 ? v.toFixed(1) : `${Math.round(v)}`)

/** Catmull-Rom 平滑曲线 */
function smooth(pts: [number, number][]) {
  if (!pts.length) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const [p1, p2] = [pts[i], pts[i + 1]]
    const p3 = pts[i + 2] ?? p2
    const t = 0.18
    d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`
  }
  return d
}

/** 直角阶梯折线：在相邻两点的中点处垂直转折，数据点保持在各自刻度上 */
function step(pts: [number, number][]) {
  if (!pts.length) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const mx = (pts[i - 1][0] + pts[i][0]) / 2
    d += ` H${mx} V${pts[i][1]} H${pts[i][0]}`
  }
  return d
}

/* ================= 迷你趋势 ================= */
export function Spark({ d, c = CHART_COLORS[0], className = 'h-8 w-full' }: { d: number[]; c?: string; className?: string }) {
  const id = useId()
  if (d.length < 2) return <div className={className} />
  const min = Math.min(...d)
  const max = Math.max(...d)
  const pts = d.map((v, i) => [(i / (d.length - 1)) * 100, 30 - ((v - min) / (max - min || 1)) * 26] as [number, number])
  const line = smooth(pts)
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={`block overflow-visible ${className}`}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={c} stopOpacity={0.35} />
          <stop offset="1" stopColor={c} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${line} L100,32 L0,32 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={c} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  )
}

/* ================= 趋势图（折线 / 面积 / 双 Y 轴） ================= */
export type Series = { k: string; d: number[]; c: string; axis?: 'l' | 'r'; dash?: boolean; area?: boolean; fmt?: (v: number) => string }

export function TrendChart({ labels, series, height = 280, points, band, hover = true, legend = true, curve = 'smooth' }: { labels: string[]; series: Series[]; height?: number; points?: boolean; band?: [number, number]; hover?: boolean; legend?: boolean; curve?: 'smooth' | 'step' }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hi, setHi] = useState<{ i: number; y: number } | null>(null)
  const uid = useId()
  const dual = series.some((s) => s.axis === 'r')
  const M = { l: 44, r: dual ? 44 : 12, t: 12, b: 26 }
  const iw = Math.max(1, w - M.l - M.r)
  const ih = height - M.t - M.b
  const n = labels.length
  const maxOf = (ax: 'l' | 'r') => niceMax(Math.max(0, ...series.filter((s) => (s.axis ?? 'l') === ax).flatMap((s) => s.d)))
  const max = { l: maxOf('l'), r: maxOf('r') }
  const x = (i: number) => M.l + (n > 1 ? (iw / (n - 1)) * i : iw / 2)
  const y = (v: number, ax: 'l' | 'r' = 'l') => M.t + ih - (v / max[ax]) * ih
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 64))))
  const ticks = [0, 1, 2, 3, 4]
  const move = (e: MouseEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - r.left
    setHi({ i: Math.max(0, Math.min(n - 1, Math.round(n > 1 ? (px / r.width) * (n - 1) : 0))), y: M.t + e.clientY - r.top })
  }
  const tip: Tip = hi && { x: x(hi.i), y: Math.min(...series.map((s) => y(s.d[hi.i] ?? 0, s.axis))), title: labels[hi.i], rows: series.map((s) => ({ c: s.c, k: s.k, v: (s.fmt ?? short)(s.d[hi.i] ?? 0) })) }
  return (
    <div>
      {legend && (
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-fg-2">
          {series.map((s) => (
            <span key={s.k} className="flex items-center gap-1.5">
              <svg width="18" height="6" aria-hidden>
                <line x1="1" x2="17" y1="3" y2="3" stroke={s.c} strokeWidth={2} strokeDasharray={s.dash ? '4 3' : undefined} strokeLinecap="round" />
              </svg>
              {s.k}
              {dual && <span className="text-fg-3">{s.axis === 'r' ? '右轴' : '左轴'}</span>}
            </span>
          ))}
        </div>
      )}
      <div ref={ref} className="relative" style={{ height }}>
        {w > 0 && (
          <svg width={w} height={height} className="block overflow-visible select-none">
            <defs>
              {series.map((s, i) => (
                <linearGradient key={s.k} id={`${uid}-${i}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={s.c} stopOpacity={0.32} />
                  <stop offset="1" stopColor={s.c} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {ticks.map((t) => {
              const yy = M.t + ih - (ih / 4) * t
              return (
                <g key={t}>
                  <line x1={M.l} x2={w - M.r} y1={yy} y2={yy} className="stroke-line" strokeDasharray={t ? '3 4' : undefined} />
                  <text x={M.l - 8} y={yy} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
                    {short((max.l / 4) * t)}
                  </text>
                  {dual && (
                    <text x={w - M.r + 8} y={yy} dy="0.32em" className="num fill-fg-3 text-[10px]">
                      {short((max.r / 4) * t)}
                    </text>
                  )}
                </g>
              )
            })}
            {labels.map((l, i) =>
              i % every ? null : (
                <text key={i} x={x(i)} y={height - 6} textAnchor="middle" className="num fill-fg-3 text-[10px]">
                  {l}
                </text>
              ),
            )}
            {band && <rect x={x(band[0])} y={M.t} width={Math.max(0, x(band[1]) - x(band[0]))} height={ih} className="fill-accent/10" />}
            {series.map((s, i) => {
              const line = (curve === 'step' ? step : smooth)(s.d.map((v, j) => [x(j), y(v, s.axis)]))
              return (
                <g key={s.k}>
                  {s.area && <path d={`${line} L${x(n - 1)},${M.t + ih} L${x(0)},${M.t + ih} Z`} fill={`url(#${uid}-${i})`} />}
                  <path d={line} fill="none" stroke={s.c} strokeWidth={2} strokeDasharray={s.dash ? '6 5' : undefined} strokeLinecap={curve === 'step' ? 'butt' : 'round'} strokeLinejoin={curve === 'step' ? 'miter' : 'round'} />
                  {points && s.d.map((v, j) => <circle key={j} cx={x(j)} cy={y(v, s.axis)} r={2.5} fill={s.c} className="stroke-surface" strokeWidth={1.5} />)}
                </g>
              )
            })}
            {hover && hi && (
              <g className="pointer-events-none">
                <line x1={x(hi.i)} x2={x(hi.i)} y1={M.t} y2={M.t + ih} className="stroke-line-2" strokeDasharray="3 3" />
                <line x1={M.l} x2={w - M.r} y1={Math.min(M.t + ih, Math.max(M.t, hi.y))} y2={Math.min(M.t + ih, Math.max(M.t, hi.y))} className="stroke-line-2" strokeDasharray="3 3" />
                {series.map((s) => <circle key={s.k} cx={x(hi.i)} cy={y(s.d[hi.i] ?? 0, s.axis)} r={4} fill={s.c} className="stroke-surface" strokeWidth={2} />)}
              </g>
            )}
            {hover && <rect x={M.l} y={M.t} width={iw} height={ih} fill="transparent" className="cursor-crosshair" onMouseMove={move} onMouseLeave={() => setHi(null)} />}
          </svg>
        )}
        {hover && <ChartTooltip tip={tip} w={w || 1} h={height} />}
      </div>
    </div>
  )
}

/* ================= 四象限散点 ================= */
export type Dot = { k: string; x: number; y: number; s: number }
const QUADS = [
  { k: '高耗高效', c: CHART_COLORS[0], hint: '主力素材，稳定放量' },
  { k: '低耗高效', c: CHART_COLORS[2], hint: '潜力素材，建议加投' },
  { k: '低耗低效', c: CHART_COLORS[1], hint: '观察素材，迭代创意' },
  { k: '高耗低效', c: CHART_COLORS[3], hint: '风险素材，控制预算' },
]
export const quadOf = (p: Dot, mx: number, my: number) => QUADS[p.y >= my ? (p.x >= mx ? 0 : 1) : p.x >= mx ? 3 : 2]

export function QuadrantChart({ dots, height = 300, xFmt = short, yFmt = (v: number) => v.toFixed(2) }: { dots: Dot[]; height?: number; xFmt?: (v: number) => string; yFmt?: (v: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hi, setHi] = useState<number | null>(null)
  const M = { l: 36, r: 12, t: 12, b: 26 }
  const iw = Math.max(1, w - M.l - M.r)
  const ih = height - M.t - M.b
  const mx = dots.reduce((a, p) => a + p.x, 0) / (dots.length || 1)
  const my = dots.reduce((a, p) => a + p.y, 0) / (dots.length || 1)
  const xMax = niceMax(Math.max(...dots.map((p) => p.x)) * 1.08)
  const yMax = niceMax(Math.max(...dots.map((p) => p.y)) * 1.08)
  const sMax = Math.max(...dots.map((p) => p.s), 1)
  const x = (v: number) => M.l + (v / xMax) * iw
  const y = (v: number) => M.t + ih - (v / yMax) * ih
  const r = (s: number) => 4 + Math.sqrt(s / sMax) * 8
  const p = hi === null ? null : dots[hi]
  const tip: Tip = p && { x: x(p.x), y: y(p.y) - r(p.s), title: p.k, rows: [{ k: '整体消耗', v: `¥${xFmt(p.x)}` }, { k: '支付 ROI', v: yFmt(p.y) }, { c: quadOf(p, mx, my).c, k: '象限', v: quadOf(p, mx, my).k }] }
  const qx = [x(mx), M.l, M.l, x(mx)]
  const qy = [M.t, M.t, y(my), y(my)]
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-fg-2">
        {QUADS.map((q) => (
          <span key={q.k} className="flex items-center gap-1.5" title={q.hint}>
            <span className="size-2 rounded-full" style={{ background: q.c }} />
            {q.k}
          </span>
        ))}
      </div>
      <div ref={ref} className="relative" style={{ height }}>
        {w > 0 && (
          <svg width={w} height={height} className="block overflow-visible select-none">
            {QUADS.map((q, i) => {
              const qw = i === 0 || i === 3 ? w - M.r - x(mx) : x(mx) - M.l
              const qh = i < 2 ? y(my) - M.t : M.t + ih - y(my)
              return (
                <g key={q.k}>
                  <rect x={qx[i]} y={qy[i]} width={Math.max(0, qw)} height={Math.max(0, qh)} fill={q.c} fillOpacity={0.06} />
                  <text x={i === 0 || i === 3 ? w - M.r - 8 : M.l + 8} y={i < 2 ? M.t + 16 : M.t + ih - 8} textAnchor={i === 0 || i === 3 ? 'end' : 'start'} fill={q.c} className="text-[11px] font-semibold" fillOpacity={0.85}>
                    {q.k}
                  </text>
                </g>
              )
            })}
            <line x1={x(mx)} x2={x(mx)} y1={M.t} y2={M.t + ih} className="stroke-line-2" strokeDasharray="4 4" />
            <line x1={M.l} x2={w - M.r} y1={y(my)} y2={y(my)} className="stroke-line-2" strokeDasharray="4 4" />
            <line x1={M.l} x2={w - M.r} y1={M.t + ih} y2={M.t + ih} className="stroke-line" />
            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <text x={M.l - 6} y={y(yMax * t)} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
                  {yFmt(yMax * t)}
                </text>
                <text x={x(xMax * t)} y={height - 6} textAnchor={t === 1 ? 'end' : t ? 'middle' : 'start'} className="num fill-fg-3 text-[10px]">
                  {xFmt(xMax * t)}
                </text>
              </g>
            ))}
            {dots.map((d, i) => {
              const c = quadOf(d, mx, my).c
              const on = hi === i
              return <circle key={d.k} cx={x(d.x)} cy={y(d.y)} r={on ? r(d.s) + 2 : r(d.s)} fill={c} fillOpacity={hi === null || on ? 0.72 : 0.22} stroke={c} strokeWidth={on ? 2 : 0} className="cursor-pointer transition-all duration-150" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
            })}
          </svg>
        )}
        <ChartTooltip tip={tip} w={w || 1} h={height} />
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-fg-3">
        <span>纵轴 · 支付 ROI</span>
        <span>横轴 · 整体消耗（¥）</span>
      </div>
    </div>
  )
}

/* ================= 环形占比 ================= */
function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]
  const big = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = p(r1, a0)
  const [x1, y1] = p(r1, a1)
  const [x2, y2] = p(r0, a1)
  const [x3, y3] = p(r0, a0)
  return `M${x0},${y0} A${r1},${r1} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${big} 0 ${x3},${y3} Z`
}

export function DonutChart({ data, total, centerLabel, fmt }: { data: { k: string; v: number; c: string }[]; total: number; centerLabel: string; fmt: (v: number) => string }) {
  const [hi, setHi] = useState<number | null>(null)
  const S = 200
  let acc = 0
  const sumV = data.reduce((a, d) => a + d.v, 0) || 1
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <svg viewBox={`0 0 ${S} ${S}`} className="block size-[200px] shrink-0 overflow-visible">
        {data.map((d, i) => {
          const a0 = (acc / sumV) * Math.PI * 2
          acc += d.v
          const a1 = (acc / sumV) * Math.PI * 2
          const on = hi === i
          return <path key={d.k} d={arc(S / 2, S / 2, 64, on ? 96 : 90, a0 + 0.018, a1 - 0.018)} fill={d.c} opacity={hi === null || on ? 1 : 0.35} className="cursor-pointer transition-all duration-200" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
        })}
        <text x={S / 2} y={S / 2 - 4} textAnchor="middle" className="num fill-fg text-[20px] font-bold">
          {hi === null ? fmt(total) : fmt(data[hi].v)}
        </text>
        <text x={S / 2} y={S / 2 + 16} textAnchor="middle" className="fill-fg-3 text-[11px]">
          {hi === null ? centerLabel : `${((data[hi].v / sumV) * 100).toFixed(1)}%`}
        </text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-1">
        {data.map((d, i) => (
          <li key={d.k} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className={`flex cursor-default items-center gap-2.5 rounded-sm px-2.5 py-2 text-[12.5px] transition-colors ${hi === i ? 'bg-surface-2' : ''}`}>
            <span className="size-2 shrink-0 rounded-full" style={{ background: d.c }} />
            <span className="min-w-0 flex-1 truncate text-fg-2">{d.k}</span>
            <span className="num shrink-0 text-fg">¥{fmt(d.v)}</span>
            <span className="num w-12 shrink-0 text-right text-fg-3">{((d.v / sumV) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ================= 堆叠柱状（图例可点击隐藏） ================= */
export function StackedBars({ labels, keys, colors, rows, height = 260, fmt }: { labels: string[]; keys: string[]; colors: string[]; rows: number[][]; height?: number; fmt: (v: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const [off, setOff] = useState<Set<number>>(new Set())
  const [hi, setHi] = useState<number | null>(null)
  const M = { l: 44, r: 12, t: 12, b: 26 }
  const iw = Math.max(1, w - M.l - M.r)
  const ih = height - M.t - M.b
  const on = keys.map((_, i) => !off.has(i))
  const totals = rows.map((r) => r.reduce((a, v, i) => a + (on[i] ? v : 0), 0))
  const max = niceMax(Math.max(0, ...totals))
  const band = iw / (labels.length || 1)
  const bw = Math.min(28, band * 0.56)
  const y = (v: number) => (v / max) * ih
  const every = Math.max(1, Math.ceil(labels.length / Math.max(2, Math.floor(iw / 56))))
  const toggle = (i: number) =>
    setOff((s) => {
      const n = new Set(s)
      if (n.has(i)) n.delete(i)
      else if (n.size < keys.length - 1) n.add(i)
      return n
    })
  const tip: Tip = hi === null ? null : { x: M.l + band * hi + band / 2, y: M.t + ih - y(totals[hi]), title: labels[hi], rows: [...keys.flatMap((k, i) => (on[i] ? [{ c: colors[i], k, v: fmt(rows[hi][i]) }] : [])), { k: '合计', v: fmt(totals[hi]) }] }
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-1 gap-y-1 text-[12px]" role="group" aria-label="图例：点击隐藏 / 显示计划">
        {keys.map((k, i) => (
          <span
            key={k}
            role="checkbox"
            aria-checked={on[i]}
            tabIndex={0}
            onClick={() => toggle(i)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(i))}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xs px-2 py-1 transition-colors select-none hover:bg-surface-2 ${on[i] ? 'text-fg-2' : 'text-fg-3 line-through opacity-60'}`}
          >
            <span className="size-2 rounded-full" style={{ background: on[i] ? colors[i] : 'currentColor' }} />
            {k}
          </span>
        ))}
      </div>
      <div ref={ref} className="relative" style={{ height }}>
        {w > 0 && (
          <svg width={w} height={height} className="block overflow-visible select-none">
            {[0, 1, 2, 3, 4].map((t) => {
              const yy = M.t + ih - (ih / 4) * t
              return (
                <g key={t}>
                  <line x1={M.l} x2={w - M.r} y1={yy} y2={yy} className="stroke-line" strokeDasharray={t ? '3 4' : undefined} />
                  <text x={M.l - 8} y={yy} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
                    {short((max / 4) * t)}
                  </text>
                </g>
              )
            })}
            {labels.map((l, i) => {
              const cx = M.l + band * i + band / 2
              let base = M.t + ih
              return (
                <g key={i} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}>
                  <rect x={M.l + band * i + 2} y={M.t} width={band - 4} height={ih} rx={6} className={hi === i ? 'fill-surface-2' : 'fill-transparent'} />
                  {rows[i].map((v, j) => {
                    if (!on[j]) return null
                    const h = y(v)
                    base -= h
                    return <rect key={j} x={cx - bw / 2} y={base} width={bw} height={Math.max(0, h - 1)} rx={2} fill={colors[j]} className="transition-all duration-300" />
                  })}
                  {i % every ? null : (
                    <text x={cx} y={height - 6} textAnchor="middle" className="num fill-fg-3 text-[10px]">
                      {l}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        )}
        <ChartTooltip tip={tip} w={w || 1} h={height} />
      </div>
    </div>
  )
}
