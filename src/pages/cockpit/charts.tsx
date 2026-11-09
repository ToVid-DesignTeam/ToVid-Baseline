import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { ChartTooltip } from '@/aurora-kit'
import { niceMax } from '@/pages/ad-compass/charts'

type Tip = Parameters<typeof ChartTooltip>[0]['tip']

/**
 * 容器宽高（ResizeObserver）：一屏看板里图表随所在格子的宽和高同时自适应。
 * 图表 SVG 绝对定位铺满容器，不反向撑开容器，缩放窗口时不会变形或溢出。
 */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width)
      const h = Math.round(e.contentRect.height)
      setSize((o) => (o.w === w && o.h === h ? o : { w, h }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

const short = (v: number) => (Math.abs(v) >= 1e4 ? `${+(v / 1e4).toFixed(1)}万` : `${Math.round(v)}`)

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

/* ================= 双折线面积图 ================= */
export type TrendSeries = { k: string; d: number[]; c: string }

/** 双折线面积图：无 Y 轴，3 条横向虚线作为隐形刻度，X 轴只保留首 / 中 / 尾刻度；悬浮显示十字线与数值 */
export function AreaTrend({ labels, series, fmt }: { labels: string[]; series: TrendSeries[]; fmt: (v: number) => string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const [hi, setHi] = useState<number | null>(null)
  const uid = useId().replace(/[^\w-]/g, '')
  const n = labels.length
  const M = { l: 4, r: 4, t: 8, b: 20 }
  const iw = Math.max(1, w - M.l - M.r)
  const ih = Math.max(1, h - M.t - M.b)
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.d)), 3)
  const x = (i: number) => M.l + (n > 1 ? (iw * i) / (n - 1) : iw / 2)
  const y = (v: number) => M.t + ih - (v / max) * ih
  // 今天按小时只画到当前小时：悬浮范围限制在已有数据内
  const len = Math.max(0, ...series.map((s) => s.d.length))
  const ticks = n > 2 ? [0, Math.round((n - 1) / 2), n - 1] : Array.from({ length: n }, (_, i) => i)
  const move = (e: MouseEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(n > 1 ? ((e.clientX - r.left) / r.width) * (n - 1) : 0)
    setHi(len ? Math.max(0, Math.min(len - 1, i)) : null)
  }
  const tip: Tip = hi === null ? null : { x: x(hi), y: Math.min(...series.map((s) => y(s.d[hi] ?? 0))), title: labels[hi], rows: series.map((s) => ({ c: s.c, k: s.k, v: fmt(s.d[hi] ?? 0) })) }
  return (
    <div ref={ref} className="relative min-h-0 flex-1">
      {w > 0 && h > 0 && (
        <svg width={w} height={h} className="absolute inset-0 block overflow-visible select-none">
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.k} id={`${uid}-${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={s.c} stopOpacity={0.34} />
                <stop offset="1" stopColor={s.c} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {[0, 1, 2, 3].map((t) => {
            const yy = M.t + ih - (ih / 3) * t
            return (
              <g key={t}>
                {t > 0 && <line x1={M.l} x2={w - M.r} y1={yy} y2={yy} strokeDasharray="3 4" strokeWidth={1.25} className="stroke-line-2" />}
              </g>
            )
          })}
          {series.map((s, i) => {
            if (!s.d.length) return null
            const line = smooth(s.d.map((v, j) => [x(j), y(v)]))
            return (
              <g key={s.k}>
                <path d={`${line} L${x(s.d.length - 1)},${M.t + ih} L${x(0)},${M.t + ih} Z`} fill={`url(#${uid}-${i})`} />
                <path d={line} fill="none" stroke={s.c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )
          })}
          {ticks.map((i) => (
            <text key={i} x={x(i)} y={h - 4} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="num fill-fg-3 text-[10px]">
              {labels[i]}
            </text>
          ))}
          {hi !== null && (
            <g className="pointer-events-none">
              <line x1={x(hi)} x2={x(hi)} y1={M.t} y2={M.t + ih} className="stroke-line-2" strokeDasharray="3 3" />
              {series.map((s) => (
                <circle key={s.k} cx={x(hi)} cy={y(s.d[hi] ?? 0)} r={3.5} fill={s.c} className="stroke-surface" strokeWidth={2} />
              ))}
            </g>
          )}
          <rect x={M.l} y={M.t} width={iw} height={ih} fill="transparent" className="cursor-crosshair" onMouseMove={move} onMouseLeave={() => setHi(null)} />
        </svg>
      )}
      <ChartTooltip tip={tip} w={w || 1} h={h || 1} />
    </div>
  )
}

/* ================= 环形图 ================= */
function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]
  const big = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = p(r1, a0)
  const [x1, y1] = p(r1, a1)
  const [x2, y2] = p(r0, a1)
  const [x3, y3] = p(r0, a0)
  return `M${x0},${y0} A${r1},${r1} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${big} 0 ${x3},${y3} Z`
}

export type Slice = { k: string; v: number; c: string }

/** 居中环形图：尺寸取容器宽高的较小值；中心显示总数（悬浮扇区时显示该类数量与占比） */
export function DonutRing({ data, hi, onHi, label, fmt }: { data: Slice[]; hi: number | null; onHi: (i: number | null) => void; label: string; fmt: (v: number) => string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const S = Math.min(w, h)
  const sum = data.reduce((a, d) => a + d.v, 0)
  const c = S / 2
  const R = c - 4
  const T = Math.max(8, Math.min(16, S * 0.09))
  const gap = 0.02
  let acc = 0
  const cur = hi === null ? null : data[hi]
  return (
    <div ref={ref} className="relative min-h-0 flex-1">
      {S > 48 && (
        <svg width={S} height={S} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible">
          <circle cx={c} cy={c} r={R - T / 2} fill="none" strokeWidth={T} className="stroke-surface-2" />
          {/* 内圈刻度环：缓慢旋转的虚线，增加仪表感 */}
          <g className="ck-spin" style={{ transformOrigin: `${c}px ${c}px` }}>
            <circle cx={c} cy={c} r={R - T - 7} fill="none" strokeWidth={1} strokeDasharray="2 6" className="stroke-line-2" />
          </g>
          {sum > 0 &&
            data.map((d, i) => {
              const a0 = (acc / sum) * Math.PI * 2
              acc += d.v
              const a1 = (acc / sum) * Math.PI * 2
              if (a1 - a0 <= 0) return null
              const g = a1 - a0 > gap * 3 ? gap : 0
              const on = hi === i
              return <path key={d.k} d={arc(c, c, R - T, on ? R + 3 : R, a0 + g, a1 - g)} fill={d.c} opacity={hi === null || on ? 1 : 0.28} className="transition-opacity duration-200" onMouseEnter={() => onHi(i)} onMouseLeave={() => onHi(null)} />
            })}
        </svg>
      )}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="num leading-none font-bold tracking-[-0.02em] text-fg" style={{ fontSize: Math.round(Math.max(16, Math.min(32, S * 0.16))) }}>
          {fmt(cur ? cur.v : sum)}
        </span>
        <span className="mt-1.5 text-[11px] text-fg-3">{cur ? `${cur.k} · ${sum ? ((cur.v / sum) * 100).toFixed(1) : 0}%` : label}</span>
      </div>
    </div>
  )
}

/* ================= 双 Y 轴柱状图 ================= */
export type BarSeries = { k: string; d: number[]; c: string; fmt: (v: number) => string }

/** 单系列柱状图：每组一根宽柱（组宽 36%，上限 48）；悬浮高亮整组并提示数值，extra 追加一行（如单片消耗） */
export function Bars({ labels, s, extra }: { labels: string[]; s: BarSeries; extra?: (i: number) => { k: string; v: string } }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const [hi, setHi] = useState<number | null>(null)
  const uid = useId().replace(/[^\w-]/g, '')
  const M = { l: 34, r: 8, t: 6, b: 20 }
  const iw = Math.max(1, w - M.l - M.r)
  const ih = Math.max(1, h - M.t - M.b)
  const max = niceMax(Math.max(0, ...s.d), 1)
  const band = iw / (labels.length || 1)
  const bw = Math.max(10, Math.min(48, band * 0.36))
  const hv = (v: number) => (v / max) * ih
  const base = M.t + ih
  const tip: Tip = hi === null ? null : { x: M.l + band * hi + band / 2, y: base - hv(s.d[hi]), title: labels[hi], rows: [{ c: s.c, k: s.k, v: s.fmt(s.d[hi]) }, ...(extra ? [extra(hi)] : [])] }
  return (
    <div ref={ref} className="relative min-h-0 flex-1">
      {w > 0 && h > 0 && (
        <svg width={w} height={h} className="absolute inset-0 block overflow-visible select-none">
          <defs>
            <linearGradient id={`${uid}-g`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={s.c} stopOpacity={1} />
              <stop offset="1" stopColor={s.c} stopOpacity={0.3} />
            </linearGradient>
          </defs>
          <line x1={M.l} x2={w - M.r} y1={base} y2={base} className="stroke-line" />
          <text x={M.l - 8} y={M.t} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
            {short(max)}
          </text>
          {labels.map((l, i) => {
            const cx = M.l + band * i + band / 2
            return (
              <g key={l} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}>
                <rect x={M.l + band * i + 3} y={M.t} width={Math.max(0, band - 6)} height={ih} rx={8} className={hi === i ? 'fill-surface-2' : 'fill-transparent'} />
                <rect x={cx - bw / 2} y={base - hv(s.d[i])} width={bw} height={hv(s.d[i])} rx={4} fill={`url(#${uid}-g)`} className="transition-all duration-500" />
                <text x={cx} y={h - 5} textAnchor="middle" className={`text-[11px] transition-colors ${hi === i ? 'fill-fg' : 'fill-fg-3'}`}>
                  {l}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      <ChartTooltip tip={tip} w={w || 1} h={h || 1} />
    </div>
  )
}

/** 双 Y 轴柱状图：每组左柱读左轴、右柱读右轴；悬浮高亮整组并提示两项数值与比值 */
export function DualBars({ labels, a, b, ratio }: { labels: string[]; a: BarSeries; b: BarSeries; ratio?: (a: number, b: number) => { k: string; v: string } }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const [hi, setHi] = useState<number | null>(null)
  const uid = useId().replace(/[^\w-]/g, '')
  const M = { l: 34, r: 40, t: 6, b: 20 }
  const iw = Math.max(1, w - M.l - M.r)
  const ih = Math.max(1, h - M.t - M.b)
  const ma = niceMax(Math.max(0, ...a.d), 1)
  const mb = niceMax(Math.max(0, ...b.d), 1)
  const n = labels.length
  const band = iw / (n || 1)
  const bw = Math.max(6, Math.min(18, band * 0.2))
  const gap = 4
  const ha = (v: number) => (v / ma) * ih
  const hb = (v: number) => (v / mb) * ih
  const base = M.t + ih
  const tip: Tip =
    hi === null
      ? null
      : {
          x: M.l + band * hi + band / 2,
          y: base - Math.max(ha(a.d[hi]), hb(b.d[hi])),
          title: labels[hi],
          rows: [{ c: a.c, k: a.k, v: a.fmt(a.d[hi]) }, { c: b.c, k: b.k, v: b.fmt(b.d[hi]) }, ...(ratio ? [ratio(a.d[hi], b.d[hi])] : [])],
        }
  return (
    <div ref={ref} className="relative min-h-0 flex-1">
      {w > 0 && h > 0 && (
        <svg width={w} height={h} className="absolute inset-0 block overflow-visible select-none">
          <defs>
            {[a, b].map((s, i) => (
              <linearGradient key={s.k} id={`${uid}-${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={s.c} stopOpacity={1} />
                <stop offset="1" stopColor={s.c} stopOpacity={0.3} />
              </linearGradient>
            ))}
          </defs>
          {/* 仅保留底线与两轴最大刻度，突出对比柱 */}
          <line x1={M.l} x2={w - M.r} y1={base} y2={base} className="stroke-line" />
          <text x={M.l - 8} y={M.t} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
            {short(ma)}
          </text>
          <text x={w - M.r + 8} y={M.t} dy="0.32em" className="num fill-fg-3 text-[10px]">
            {short(mb)}
          </text>
          {labels.map((l, i) => {
            const cx = M.l + band * i + band / 2
            return (
              <g key={l} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}>
                <rect x={M.l + band * i + 3} y={M.t} width={Math.max(0, band - 6)} height={ih} rx={8} className={hi === i ? 'fill-surface-2' : 'fill-transparent'} />
                <rect x={cx - gap / 2 - bw} y={base - ha(a.d[i])} width={bw} height={ha(a.d[i])} rx={3} fill={`url(#${uid}-0)`} className="transition-all duration-500" />
                <rect x={cx + gap / 2} y={base - hb(b.d[i])} width={bw} height={hb(b.d[i])} rx={3} fill={`url(#${uid}-1)`} className="transition-all duration-500" />
                <text x={cx} y={h - 5} textAnchor="middle" className={`text-[11px] transition-colors ${hi === i ? 'fill-fg' : 'fill-fg-3'}`}>
                  {l}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      <ChartTooltip tip={tip} w={w || 1} h={h || 1} />
    </div>
  )
}
