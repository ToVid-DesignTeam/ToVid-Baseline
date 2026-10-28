import { useMemo, useState, type ReactNode } from 'react'
import { WORLD } from './worldMap'
import { Panel } from './ui'
import { nn, useCompact } from './layout'

/* ================= 共享规范 ================= */
/** 图表色板：按顺序取色；第一色永远是品牌强调色 */
export const CHART_COLORS = ['#8261FF', '#3D7BFF', '#22C3A6', '#FF8A3D', '#FF5FA2', '#FFB547']
const [C1, C2, C3, C4] = CHART_COLORS
const UP = '#FF4D5E' // 涨（红）
const DOWN = '#2FC77E' // 跌（绿）

const W = 480
const H = 240
const M = { l: 40, r: 12, t: 16, b: 28 }
const IW = W - M.l - M.r
const IH = H - M.t - M.b

/** 确定性随机数，保证每次渲染数据一致 */
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}
const fmt = (n: number) => n.toLocaleString('zh-CN')

/** Catmull-Rom → 三次贝塞尔，得到平滑曲线 */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const t = 0.18
    d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`
  }
  return d
}

type Tip = { x: number; y: number; title: string; rows: { c?: string; k: string; v: string }[] } | null

/** 统一悬浮提示：坐标使用 viewBox 单位，按百分比定位 */
export function Tooltip({ tip, w = W, h = H }: { tip: Tip; w?: number; h?: number }) {
  if (!tip) return null
  return (
    <div className="pointer-events-none absolute z-10 min-w-[120px] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-sm bg-surface-3 px-3 py-2 text-[12px] whitespace-nowrap shadow-[var(--shadow-4)]" style={{ left: `${(tip.x / w) * 100}%`, top: `${(tip.y / h) * 100}%` }}>
      <div className="mb-1 font-semibold text-fg">{tip.title}</div>
      {tip.rows.map((r) => (
        <div key={r.k} className="flex items-center gap-2 text-fg-2">
          {r.c && <span className="size-2 rounded-full" style={{ background: r.c }} />}
          <span className="flex-1">{r.k}</span>
          <span className="num text-fg">{r.v}</span>
        </div>
      ))}
    </div>
  )
}

export function Legend({ items }: { items: { c: string; k: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-fg-2">
      {items.map((i) => (
        <span key={i.k} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: i.c }} />
          {i.k}
        </span>
      ))}
    </div>
  )
}

function Frame({ tip, children, w = W, h = H, legend }: { tip: Tip; children: ReactNode; w?: number; h?: number; legend?: ReactNode }) {
  return (
    <div>
      {legend && <div className="mb-2">{legend}</div>}
      <div className="relative">
        <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full overflow-visible select-none">
          {children}
        </svg>
        <Tooltip tip={tip} w={w} h={h} />
      </div>
    </div>
  )
}

/** Y 轴网格与刻度 */
function YAxis({ max, min = 0, ticks = 4, unit = '' }: { max: number; min?: number; ticks?: number; unit?: string }) {
  return (
    <g>
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const v = min + ((max - min) / ticks) * i
        const y = M.t + IH - (IH / ticks) * i
        return (
          <g key={i}>
            <line x1={M.l} x2={W - M.r} y1={y} y2={y} className="stroke-line" strokeDasharray={i ? '3 4' : undefined} />
            <text x={M.l - 8} y={y} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
              {fmt(Math.round(v))}
              {unit}
            </text>
          </g>
        )
      })}
    </g>
  )
}
function XLabels({ labels, x, every = 1 }: { labels: string[]; x: (i: number) => number; every?: number }) {
  return (
    <g>
      {labels.map((l, i) =>
        i % every ? null : (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-fg-3 text-[10px]">
            {l}
          </text>
        ),
      )}
    </g>
  )
}

const MONTHS = Array.from({ length: 12 }, (_, i) => `${i + 1}月`)

/* ================= 折线图 ================= */
export function LineChart() {
  const a = [320, 410, 380, 520, 610, 580, 690, 760, 720, 840, 910, 980]
  const b = [210, 260, 300, 280, 350, 420, 400, 470, 520, 500, 580, 640]
  const max = 1000
  const x = (i: number) => M.l + (IW / 11) * i
  const y = (v: number) => M.t + IH - (v / max) * IH
  const [hi, setHi] = useState<number | null>(null)
  const series = [
    { k: '生成次数', d: a, c: C1 },
    { k: '下载次数', d: b, c: C2 },
  ]
  const tip: Tip = hi === null ? null : { x: x(hi), y: y(Math.max(a[hi], b[hi])), title: MONTHS[hi], rows: series.map((s) => ({ c: s.c, k: s.k, v: fmt(s.d[hi]) })) }
  return (
    <Frame tip={tip} legend={<Legend items={series} />}>
      <YAxis max={max} />
      <XLabels labels={MONTHS} x={x} every={2} />
      {hi !== null && <line x1={x(hi)} x2={x(hi)} y1={M.t} y2={M.t + IH} className="stroke-line-2" />}
      {series.map((s) => (
        <path key={s.k} d={smooth(s.d.map((v, i) => [x(i), y(v)]))} fill="none" stroke={s.c} strokeWidth={2} strokeLinecap="round" />
      ))}
      {hi !== null && series.map((s) => <circle key={s.k} cx={x(hi)} cy={y(s.d[hi])} r={4} fill={s.c} className="stroke-surface" strokeWidth={2} />)}
      {MONTHS.map((_, i) => (
        <rect key={i} x={x(i) - IW / 22} y={M.t} width={IW / 11} height={IH} fill="transparent" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
      ))}
    </Frame>
  )
}

/* ================= 区域图 ================= */
export function AreaChart() {
  const r = rng(7)
  const d1 = Array.from({ length: 30 }, (_, i) => 40 + Math.sin(i / 4) * 14 + r() * 10 + i * 0.8)
  const d2 = d1.map((v) => v * 0.55 + r() * 6)
  const max = 100
  const x = (i: number) => M.l + (IW / 29) * i
  const y = (v: number) => M.t + IH - (v / max) * IH
  const [hi, setHi] = useState<number | null>(null)
  const series = [
    { k: '存储 (GB)', d: d1, c: C1 },
    { k: '带宽 (GB)', d: d2, c: C3 },
  ]
  const days = d1.map((_, i) => `10/${i + 1}`)
  const tip: Tip = hi === null ? null : { x: x(hi), y: y(d1[hi]), title: days[hi], rows: series.map((s) => ({ c: s.c, k: s.k, v: s.d[hi].toFixed(1) })) }
  return (
    <Frame tip={tip} legend={<Legend items={series} />}>
      <defs>
        {series.map((s, i) => (
          <linearGradient key={i} id={`area-${i}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={s.c} stopOpacity={0.45} />
            <stop offset="1" stopColor={s.c} stopOpacity={0} />
          </linearGradient>
        ))}
      </defs>
      <YAxis max={max} />
      <XLabels labels={days} x={x} every={5} />
      {series.map((s, i) => {
        const line = smooth(s.d.map((v, j) => [x(j), y(v)]))
        return (
          <g key={s.k}>
            <path d={`${line} L${x(29)},${M.t + IH} L${x(0)},${M.t + IH} Z`} fill={`url(#area-${i})`} />
            <path d={line} fill="none" stroke={s.c} strokeWidth={2} />
          </g>
        )
      })}
      {hi !== null && (
        <>
          <line x1={x(hi)} x2={x(hi)} y1={M.t} y2={M.t + IH} className="stroke-line-2" />
          {series.map((s) => <circle key={s.k} cx={x(hi)} cy={y(s.d[hi])} r={4} fill={s.c} className="stroke-surface" strokeWidth={2} />)}
        </>
      )}
      {days.map((_, i) => (
        <rect key={i} x={x(i) - IW / 58} y={M.t} width={IW / 29} height={IH} fill="transparent" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
      ))}
    </Frame>
  )
}

/* ================= 柱状图 ================= */
export function BarChart() {
  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const series = [
    { k: '视频', d: [120, 180, 150, 210, 260, 320, 290], c: C1 },
    { k: '图片', d: [80, 110, 140, 120, 170, 190, 160], c: C2 },
  ]
  const max = 400
  const band = IW / days.length
  const bw = 12
  const y = (v: number) => M.t + IH - (v / max) * IH
  const [hi, setHi] = useState<number | null>(null)
  const bar = (x: number, v: number) => {
    const top = y(v)
    const r = 3
    return `M${x},${M.t + IH} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${M.t + IH} Z`
  }
  const tip: Tip = hi === null ? null : { x: M.l + band * hi + band / 2, y: y(Math.max(...series.map((s) => s.d[hi]))), title: days[hi], rows: series.map((s) => ({ c: s.c, k: s.k, v: fmt(s.d[hi]) })) }
  return (
    <Frame tip={tip} legend={<Legend items={series} />}>
      <YAxis max={max} />
      <XLabels labels={days} x={(i) => M.l + band * i + band / 2} />
      {days.map((_, i) => (
        <g key={i} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}>
          <rect x={M.l + band * i + 4} y={M.t} width={band - 8} height={IH} rx={6} className={hi === i ? 'fill-surface-2' : 'fill-transparent'} />
          {series.map((s, j) => (
            <path key={s.k} d={bar(M.l + band * i + band / 2 - bw - 2 + j * (bw + 4), s.d[i])} fill={s.c} opacity={hi === null || hi === i ? 1 : 0.45} className="transition-opacity" />
          ))}
        </g>
      ))}
    </Frame>
  )
}

/* ================= 饼图（环形） ================= */
function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]
  const big = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = p(r1, a0)
  const [x1, y1] = p(r1, a1)
  const [x2, y2] = p(r0, a1)
  const [x3, y3] = p(r0, a0)
  return `M${x0},${y0} A${r1},${r1} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${big} 0 ${x3},${y3} Z`
}

export function PieChart() {
  const data = [
    { k: '视频', v: 386, c: C1 },
    { k: '图片', v: 214, c: C2 },
    { k: '音频', v: 82, c: C3 },
    { k: '数字人', v: 69, c: C4 },
    { k: '其他', v: 31, c: '#6B6B80' },
  ]
  const total = data.reduce((a, b) => a + b.v, 0)
  const [hi, setHi] = useState<number | null>(null)
  const cx = 130
  const cy = H / 2
  let acc = 0
  const gap = 0.02
  return (
    <Frame tip={null}>
      {data.map((d, i) => {
        const a0 = (acc / total) * Math.PI * 2
        acc += d.v
        const a1 = (acc / total) * Math.PI * 2
        const on = hi === i
        return <path key={d.k} d={arc(cx, cy, 62, on ? 98 : 92, a0 + gap, a1 - gap)} fill={d.c} opacity={hi === null || on ? 1 : 0.4} className="cursor-pointer transition-all duration-200" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
      })}
      <text x={cx} y={cy - 6} textAnchor="middle" className="num fill-fg text-[22px] font-bold">
        {hi === null ? fmt(total) : fmt(data[hi].v)}
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" className="fill-fg-3 text-[11px]">
        {hi === null ? '总素材 (GB)' : data[hi].k}
      </text>
      {data.map((d, i) => (
        <g key={d.k} transform={`translate(270, ${48 + i * 32})`} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className="cursor-pointer">
          <rect x={-8} y={-12} width={200} height={26} rx={6} className={hi === i ? 'fill-surface-2' : 'fill-transparent'} />
          <circle cx={4} cy={1} r={4} fill={d.c} />
          <text x={16} y={1} dy="0.32em" className="fill-fg-2 text-[12px]">
            {d.k}
          </text>
          <text x={140} y={1} dy="0.32em" textAnchor="end" className="num fill-fg text-[12px]">
            {d.v}
          </text>
          <text x={184} y={1} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[12px]">
            {((d.v / total) * 100).toFixed(1)}%
          </text>
        </g>
      ))}
    </Frame>
  )
}

/* ================= 玫瑰图 ================= */
export function RoseChart() {
  const data = [
    { k: '城市', v: 82 },
    { k: '人像', v: 64 },
    { k: '自然', v: 96 },
    { k: '抽象', v: 48 },
    { k: '美食', v: 38 },
    { k: '科技', v: 72 },
    { k: '运动', v: 56 },
    { k: '动物', v: 30 },
  ]
  const max = 100
  const cx = W / 2
  const cy = H / 2
  const [hi, setHi] = useState<number | null>(null)
  const step = (Math.PI * 2) / data.length
  const tip: Tip =
    hi === null
      ? null
      : (() => {
          const a = step * hi + step / 2
          const r = 24 + (data[hi].v / max) * 88
          return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a), title: data[hi].k, rows: [{ c: CHART_COLORS[hi % 6], k: '作品数', v: `${data[hi].v} 千` }] }
        })()
  return (
    <Frame tip={tip}>
      {[40, 70, 100].map((v) => (
        <circle key={v} cx={cx} cy={cy} r={24 + (v / max) * 88} fill="none" className="stroke-line" strokeDasharray="3 4" />
      ))}
      {data.map((d, i) => {
        const r = 24 + (d.v / max) * 88
        const a = step * i + step / 2
        return (
          <g key={d.k} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className="cursor-pointer">
            <path d={arc(cx, cy, 24, r, step * i + 0.03, step * (i + 1) - 0.03)} fill={CHART_COLORS[i % 6]} opacity={hi === null || hi === i ? 0.9 : 0.35} className="transition-opacity" />
            <text x={cx + (r + 12) * Math.sin(a)} y={cy - (r + 12) * Math.cos(a)} dy="0.32em" textAnchor="middle" className="fill-fg-3 text-[10px]">
              {d.k}
            </text>
          </g>
        )
      })}
    </Frame>
  )
}

/* ================= 雷达图 ================= */
export function RadarChart() {
  const axes = ['画质', '速度', '稳定性', '创意度', '一致性', '可控性']
  const series = [
    { k: 'Aurora v3', d: [92, 78, 88, 84, 90, 76], c: C1 },
    { k: '行业均值', d: [74, 70, 72, 66, 68, 62], c: C3 },
  ]
  const cx = W / 2
  const cy = H / 2 + 6
  const R = 92
  const pt = (i: number, v: number) => {
    const a = ((Math.PI * 2) / axes.length) * i
    return [cx + R * (v / 100) * Math.sin(a), cy - R * (v / 100) * Math.cos(a)] as const
  }
  const [hi, setHi] = useState<number | null>(null)
  const tip: Tip = hi === null ? null : { x: pt(hi, 100)[0], y: pt(hi, 100)[1], title: axes[hi], rows: series.map((s) => ({ c: s.c, k: s.k, v: String(s.d[hi]) })) }
  return (
    <Frame tip={tip} legend={<Legend items={series} />}>
      {[25, 50, 75, 100].map((v) => (
        <polygon key={v} points={axes.map((_, i) => pt(i, v).join(',')).join(' ')} fill="none" className="stroke-line" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 100)
        const [lx, ly] = pt(i, 116)
        return (
          <g key={a}>
            <line x1={cx} y1={cy} x2={x} y2={y} className="stroke-line" />
            <text x={lx} y={ly} dy="0.32em" textAnchor="middle" className={`text-[11px] ${hi === i ? 'fill-fg' : 'fill-fg-3'}`}>
              {a}
            </text>
          </g>
        )
      })}
      {series.map((s) => (
        <g key={s.k}>
          <polygon points={s.d.map((v, i) => pt(i, v).join(',')).join(' ')} fill={s.c} fillOpacity={0.18} stroke={s.c} strokeWidth={2} strokeLinejoin="round" />
          {s.d.map((v, i) => (
            <circle key={i} cx={pt(i, v)[0]} cy={pt(i, v)[1]} r={hi === i ? 4.5 : 3} fill={s.c} className="stroke-surface" strokeWidth={1.5} />
          ))}
        </g>
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 100)
        return <circle key={i} cx={x} cy={y} r={20} fill="transparent" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
      })}
    </Frame>
  )
}

/* ================= 散点图 ================= */
export function ScatterChart() {
  const pts = useMemo(() => {
    const r = rng(42)
    const g = (mx: number, my: number, n: number, c: string, k: string) =>
      Array.from({ length: n }, () => ({ x: mx + (r() - 0.5) * 40 + (r() - 0.5) * 20, y: my + (r() - 0.5) * 36 + (r() - 0.5) * 18, s: 3 + r() * 7, c, k }))
    return [...g(35, 40, 26, C1, '短视频'), ...g(68, 70, 22, C2, '长视频'), ...g(55, 30, 14, C3, '直播切片')]
  }, [])
  const x = (v: number) => M.l + (v / 100) * IW
  const y = (v: number) => M.t + IH - (v / 100) * IH
  const [hi, setHi] = useState<number | null>(null)
  const p = hi === null ? null : pts[hi]
  const tip: Tip = p && { x: x(p.x), y: y(p.y) - p.s, title: p.k, rows: [{ k: '时长 (分)', v: p.x.toFixed(1) }, { k: '完播率', v: `${p.y.toFixed(1)}%` }, { k: '播放量', v: `${(p.s * 1.3).toFixed(1)} 万` }] }
  return (
    <Frame tip={tip} legend={<Legend items={[{ c: C1, k: '短视频' }, { c: C2, k: '长视频' }, { c: C3, k: '直播切片' }]} />}>
      <YAxis max={100} unit="%" />
      <XLabels labels={['0', '20', '40', '60', '80', '100']} x={(i) => x(i * 20)} />
      {pts.map((p, i) => (
        <circle key={i} cx={x(p.x)} cy={y(p.y)} r={hi === i ? p.s + 2 : p.s} fill={p.c} fillOpacity={hi === null || hi === i ? 0.7 : 0.25} stroke={p.c} strokeWidth={hi === i ? 2 : 0} className="cursor-pointer transition-all duration-150" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
      ))}
    </Frame>
  )
}

/* ================= K 线图 ================= */
export function CandleChart() {
  const data = useMemo(() => {
    const r = rng(11)
    let last = 52
    return Array.from({ length: 32 }, (_, i) => {
      const o = last
      const c = Math.max(30, o + (r() - 0.47) * 6)
      const hi = Math.max(o, c) + r() * 2.5
      const lo = Math.min(o, c) - r() * 2.5
      last = c
      return { d: `9/${i + 1}`, o, c, h: hi, l: lo, vol: 20 + r() * 80 }
    })
  }, [])
  const min = Math.floor(Math.min(...data.map((d) => d.l)) / 5) * 5
  const max = Math.ceil(Math.max(...data.map((d) => d.h)) / 5) * 5
  const volH = 34
  const ph = IH - volH - 8
  const band = IW / data.length
  const y = (v: number) => M.t + ph - ((v - min) / (max - min)) * ph
  const [hi, setHi] = useState<number | null>(null)
  const ma = data.map((_, i) => (i < 4 ? null : data.slice(i - 4, i + 1).reduce((a, b) => a + b.c, 0) / 5))
  const d = hi === null ? null : data[hi]
  const tip: Tip = d && { x: M.l + band * hi! + band / 2, y: y(d.h), title: d.d, rows: [{ k: '开', v: d.o.toFixed(2) }, { k: '收', v: d.c.toFixed(2) }, { k: '高', v: d.h.toFixed(2) }, { k: '低', v: d.l.toFixed(2) }] }
  return (
    <Frame tip={tip} legend={<Legend items={[{ c: UP, k: '上涨' }, { c: DOWN, k: '下跌' }, { c: C4, k: 'MA5' }]} />}>
      {Array.from({ length: 4 }, (_, i) => {
        const v = min + ((max - min) / 3) * i
        return (
          <g key={i}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} className="stroke-line" strokeDasharray="3 4" />
            <text x={M.l - 8} y={y(v)} dy="0.32em" textAnchor="end" className="num fill-fg-3 text-[10px]">
              {v.toFixed(0)}
            </text>
          </g>
        )
      })}
      <XLabels labels={data.map((d) => d.d)} x={(i) => M.l + band * i + band / 2} every={6} />
      {data.map((d, i) => {
        const cx = M.l + band * i + band / 2
        const col = d.c >= d.o ? UP : DOWN
        const vh = (d.vol / 100) * volH
        return (
          <g key={i} opacity={hi === null || hi === i ? 1 : 0.55}>
            <line x1={cx} x2={cx} y1={y(d.h)} y2={y(d.l)} stroke={col} />
            <rect x={cx - band * 0.32} y={y(Math.max(d.o, d.c))} width={band * 0.64} height={Math.max(1, Math.abs(y(d.o) - y(d.c)))} fill={col} rx={1} />
            <rect x={cx - band * 0.32} y={M.t + IH - vh} width={band * 0.64} height={vh} fill={col} opacity={0.4} rx={1} />
          </g>
        )
      })}
      <path d={smooth(ma.flatMap((v, i) => (v === null ? [] : [[M.l + band * i + band / 2, y(v)] as [number, number]])))} fill="none" stroke={C4} strokeWidth={1.5} />
      {hi !== null && <line x1={M.l + band * hi + band / 2} x2={M.l + band * hi + band / 2} y1={M.t} y2={M.t + IH} className="stroke-line-2" strokeDasharray="2 3" />}
      {data.map((_, i) => (
        <rect key={i} x={M.l + band * i} y={M.t} width={band} height={IH} fill="transparent" onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} />
      ))}
    </Frame>
  )
}

/* ================= 盒须图 ================= */
export function BoxChart() {
  const cats = ['文生图', '图生图', '文生视频', '图生视频', '数字人']
  const stats = useMemo(() => {
    const r = rng(5)
    return cats.map((k, ci) => {
      const base = [8, 12, 46, 38, 24][ci]
      const xs = Array.from({ length: 40 }, () => base + (r() + r() + r() - 1.5) * base * 0.5).sort((a, b) => a - b)
      xs.push(base * 2.1, base * 0.15)
      xs.sort((a, b) => a - b)
      const q = (p: number) => xs[Math.floor(p * (xs.length - 1))]
      const q1 = q(0.25)
      const q3 = q(0.75)
      const iqr = q3 - q1
      const lo = Math.max(xs[0], q1 - 1.5 * iqr)
      const hi = Math.min(xs[xs.length - 1], q3 + 1.5 * iqr)
      return { k, q1, med: q(0.5), q3, lo, hi, out: xs.filter((v) => v < lo || v > hi) }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const max = 100
  const band = IW / cats.length
  const y = (v: number) => M.t + IH - (v / max) * IH
  const [hi, setHi] = useState<number | null>(null)
  const s = hi === null ? null : stats[hi]
  const tip: Tip = s && { x: M.l + band * hi! + band / 2, y: y(s.hi), title: `${s.k} · 耗时 (秒)`, rows: [{ k: '最大', v: s.hi.toFixed(1) }, { k: 'Q3', v: s.q3.toFixed(1) }, { k: '中位数', v: s.med.toFixed(1) }, { k: 'Q1', v: s.q1.toFixed(1) }, { k: '最小', v: s.lo.toFixed(1) }] }
  return (
    <Frame tip={tip}>
      <YAxis max={max} unit="s" />
      <XLabels labels={cats} x={(i) => M.l + band * i + band / 2} />
      {stats.map((s, i) => {
        const cx = M.l + band * i + band / 2
        const bw = 28
        const c = CHART_COLORS[i % 6]
        return (
          <g key={s.k} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} opacity={hi === null || hi === i ? 1 : 0.45} className="transition-opacity">
            <rect x={cx - band / 2 + 4} y={M.t} width={band - 8} height={IH} fill="transparent" />
            <line x1={cx} x2={cx} y1={y(s.hi)} y2={y(s.q3)} stroke={c} />
            <line x1={cx} x2={cx} y1={y(s.q1)} y2={y(s.lo)} stroke={c} />
            <line x1={cx - 8} x2={cx + 8} y1={y(s.hi)} y2={y(s.hi)} stroke={c} />
            <line x1={cx - 8} x2={cx + 8} y1={y(s.lo)} y2={y(s.lo)} stroke={c} />
            <rect x={cx - bw / 2} y={y(s.q3)} width={bw} height={y(s.q1) - y(s.q3)} rx={3} fill={c} fillOpacity={0.2} stroke={c} />
            <line x1={cx - bw / 2} x2={cx + bw / 2} y1={y(s.med)} y2={y(s.med)} stroke={c} strokeWidth={2} />
            {s.out.map((v, j) => (
              <circle key={j} cx={cx} cy={y(v)} r={2.5} fill="none" stroke={c} />
            ))}
          </g>
        )
      })}
    </Frame>
  )
}

/* ================= 热力图 ================= */
export function HeatChart() {
  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const data = useMemo(() => {
    const r = rng(3)
    return days.map((_, d) => Array.from({ length: 24 }, (_, h) => {
      const peak = Math.exp(-((h - 21) ** 2) / 18) + 0.6 * Math.exp(-((h - 13) ** 2) / 10)
      return Math.round((peak * (d >= 5 ? 1.25 : 1) * 0.8 + r() * 0.25) * 100)
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const HW = 980
  const HH = 260
  const l = 44
  const t = 8
  const cw = (HW - l - 8) / 24
  const ch = (HH - t - 28) / 7
  const max = Math.max(...data.flat())
  const [hi, setHi] = useState<[number, number] | null>(null)
  const tip: Tip = hi && { x: l + cw * hi[1] + cw / 2, y: t + ch * hi[0], title: `${days[hi[0]]} ${hi[1]}:00`, rows: [{ c: C1, k: '活跃用户', v: `${fmt(data[hi[0]][hi[1]] * 37)}` }] }
  return (
    <Frame
      tip={tip}
      w={HW}
      h={HH}
      legend={
        <div className="flex items-center gap-2 text-[12px] text-fg-3">
          少
          <span className="h-2 w-28 rounded-full" style={{ background: `linear-gradient(90deg, var(--surface-3), ${C2}, ${C1})` }} />多
        </div>
      }
    >
      {data.map((row, d) =>
        row.map((v, h) => {
          const k = v / max
          const on = hi?.[0] === d && hi?.[1] === h
          return (
            <rect
              key={`${d}-${h}`}
              x={l + cw * h + 1.5}
              y={t + ch * d + 1.5}
              width={cw - 3}
              height={ch - 3}
              rx={4}
              fill={k < 0.15 ? 'var(--surface-3)' : k < 0.55 ? C2 : C1}
              fillOpacity={k < 0.15 ? 1 : 0.25 + k * 0.75}
              stroke={on ? 'white' : 'none'}
              strokeWidth={1.5}
              onMouseEnter={() => setHi([d, h])}
              onMouseLeave={() => setHi(null)}
            />
          )
        }),
      )}
      {days.map((d, i) => (
        <text key={d} x={l - 10} y={t + ch * i + ch / 2} dy="0.32em" textAnchor="end" className="fill-fg-3 text-[11px]">
          {d}
        </text>
      ))}
      {Array.from({ length: 24 }, (_, h) =>
        h % 3 ? null : (
          <text key={h} x={l + cw * h + cw / 2} y={HH - 8} textAnchor="middle" className="num fill-fg-3 text-[11px]">
            {h}:00
          </text>
        ),
      )}
    </Frame>
  )
}

/* ================= 仪表盘 ================= */
export function GaugeChart() {
  const [v, setV] = useState(72)
  const cx = W / 2
  const cy = 150
  const R = 100
  const a0 = -Math.PI * 0.75
  const span = Math.PI * 1.5
  const ang = a0 + (v / 100) * span
  const pos = (r: number, a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]
  const arcPath = (from: number, to: number, r: number) => {
    const [x0, y0] = pos(r, from)
    const [x1, y1] = pos(r, to)
    return `M${x0},${y0} A${r},${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${x1},${y1}`
  }
  const tone = v >= 90 ? '#FF4D5E' : v >= 75 ? '#FFB547' : C1
  return (
    <div>
      <Frame tip={null}>
        <defs>
          <linearGradient id="gauge-g" x1="0" x2="1">
            <stop offset="0" stopColor={C2} />
            <stop offset="1" stopColor={C1} />
          </linearGradient>
        </defs>
        <path d={arcPath(a0, a0 + span, R)} fill="none" className="stroke-surface-3" strokeWidth={14} strokeLinecap="round" />
        <path d={arcPath(a0, ang, R)} fill="none" stroke={v >= 75 ? tone : 'url(#gauge-g)'} strokeWidth={14} strokeLinecap="round" className="transition-all duration-500" />
        {Array.from({ length: 11 }, (_, i) => {
          const a = a0 + (span / 10) * i
          const [x0, y0] = pos(R - 18, a)
          const [x1, y1] = pos(R - (i % 5 ? 23 : 27), a)
          const [tx, ty] = pos(R - 38, a)
          return (
            <g key={i}>
              <line x1={x0} y1={y0} x2={x1} y2={y1} className="stroke-fg-3" strokeWidth={i % 5 ? 1 : 1.5} />
              {i % 5 === 0 && (
                <text x={tx} y={ty} dy="0.32em" textAnchor="middle" className="num fill-fg-3 text-[10px]">
                  {i * 10}
                </text>
              )}
            </g>
          )
        })}
        <g style={{ transform: `rotate(${(ang * 180) / Math.PI}deg)`, transformOrigin: `${cx}px ${cy}px` }} className="transition-transform duration-500 ease-[var(--ease-ui8)]">
          <path d={`M${cx - 4},${cy} L${cx},${cy - R + 30} L${cx + 4},${cy} Z`} className="fill-fg" />
        </g>
        <circle cx={cx} cy={cy} r={7} className="fill-surface stroke-fg" strokeWidth={2} />
        <text x={cx} y={cy + 44} textAnchor="middle" className="num fill-fg text-[28px] font-bold">
          {v}
          <tspan className="text-[14px]">%</tspan>
        </text>
        <text x={cx} y={cy + 64} textAnchor="middle" className="fill-fg-3 text-[11px]">
          GPU 集群负载
        </text>
      </Frame>
      <input type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)} aria-label="调整负载" className="mt-1 w-full accent-[#8261FF]" />
    </div>
  )
}

/* ================= 关系图 ================= */
const GRAPH = (() => {
  const nodes = [
    { id: '数字人', g: 0, s: 22 },
    { id: '文生视频', g: 0, s: 20 },
    { id: '图生图', g: 0, s: 18 },
    { id: '配音', g: 1, s: 14 },
    { id: '唇形同步', g: 1, s: 12 },
    { id: '镜头运动', g: 1, s: 12 },
    { id: '风格迁移', g: 2, s: 13 },
    { id: '超分辨率', g: 2, s: 12 },
    { id: '抠图', g: 2, s: 10 },
    { id: '脚本生成', g: 3, s: 14 },
    { id: '分镜', g: 3, s: 11 },
    { id: '字幕', g: 3, s: 10 },
    { id: '模板库', g: 4, s: 12 },
    { id: '素材库', g: 4, s: 14 },
  ]
  const links: [number, number][] = [
    [0, 3], [0, 4], [0, 9], [0, 12], [1, 5], [1, 9], [1, 10], [1, 2], [2, 6], [2, 7], [2, 8], [3, 4], [9, 10], [10, 11], [1, 11], [13, 2], [13, 1], [13, 0], [12, 1], [7, 1],
  ]
  // 一次性离线力导向布局
  const r = rng(9)
  const P = nodes.map(() => ({ x: W / 2 + (r() - 0.5) * 200, y: H / 2 + (r() - 0.5) * 120, vx: 0, vy: 0 }))
  for (let it = 0; it < 300; it++) {
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x
        const dy = P[i].y - P[j].y
        const d2 = Math.max(dx * dx + dy * dy, 40)
        const f = 1600 / d2
        const d = Math.sqrt(d2)
        P[i].vx += (dx / d) * f
        P[i].vy += (dy / d) * f
        P[j].vx -= (dx / d) * f
        P[j].vy -= (dy / d) * f
      }
    for (const [a, b] of links) {
      const dx = P[b].x - P[a].x
      const dy = P[b].y - P[a].y
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const f = (d - 70) * 0.04
      P[a].vx += (dx / d) * f
      P[a].vy += (dy / d) * f
      P[b].vx -= (dx / d) * f
      P[b].vy -= (dy / d) * f
    }
    for (const p of P) {
      p.vx += (W / 2 - p.x) * 0.01
      p.vy += (H / 2 - p.y) * 0.02
      p.x = Math.min(W - 30, Math.max(30, p.x + p.vx * 0.5))
      p.y = Math.min(H - 20, Math.max(20, p.y + p.vy * 0.5))
      p.vx *= 0.6
      p.vy *= 0.6
    }
  }
  return { nodes: nodes.map((n, i) => ({ ...n, x: P[i].x, y: P[i].y })), links }
})()

export function GraphChart() {
  const [hi, setHi] = useState<number | null>(null)
  const near = (i: number) => hi === null || i === hi || GRAPH.links.some(([a, b]) => (a === hi && b === i) || (b === hi && a === i))
  const groups = ['核心能力', '音频', '图像处理', '内容', '资源']
  return (
    <Frame tip={null} legend={<Legend items={groups.map((k, i) => ({ k, c: CHART_COLORS[i] }))} />}>
      {GRAPH.links.map(([a, b], i) => {
        const on = hi !== null && (a === hi || b === hi)
        return <line key={i} x1={GRAPH.nodes[a].x} y1={GRAPH.nodes[a].y} x2={GRAPH.nodes[b].x} y2={GRAPH.nodes[b].y} stroke={on ? CHART_COLORS[GRAPH.nodes[hi!].g] : 'var(--line-2)'} strokeWidth={on ? 1.5 : 1} opacity={hi === null || on ? 1 : 0.25} className="transition-all" />
      })}
      {GRAPH.nodes.map((n, i) => (
        <g key={n.id} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} opacity={near(i) ? 1 : 0.25} className="cursor-pointer transition-opacity">
          <circle cx={n.x} cy={n.y} r={n.s / 2 + 4} fill={CHART_COLORS[n.g]} fillOpacity={0.2} />
          <circle cx={n.x} cy={n.y} r={n.s / 2} fill={CHART_COLORS[n.g]} />
          <text x={n.x} y={n.y + n.s / 2 + 12} textAnchor="middle" className={`text-[10px] ${hi === i ? 'fill-fg font-semibold' : 'fill-fg-2'}`}>
            {n.id}
          </text>
        </g>
      ))}
    </Frame>
  )
}

/* ================= 地理坐标图 ================= */
const GW = WORLD.w
const GH = WORLD.h
const CITIES: { k: string; ll: [number, number]; v: number }[] = [
  { k: '上海', ll: [121.47, 31.23], v: 9820 },
  { k: '北京', ll: [116.4, 39.9], v: 7640 },
  { k: '东京', ll: [139.69, 35.69], v: 5210 },
  { k: '新加坡', ll: [103.82, 1.35], v: 3380 },
  { k: '伦敦', ll: [-0.13, 51.51], v: 4120 },
  { k: '法兰克福', ll: [8.68, 50.11], v: 2860 },
  { k: '纽约', ll: [-74.0, 40.71], v: 6030 },
  { k: '旧金山', ll: [-122.42, 37.77], v: 4870 },
  { k: '圣保罗', ll: [-46.63, -23.55], v: 1940 },
  { k: '悉尼', ll: [151.21, -33.87], v: 2150 },
  { k: '迪拜', ll: [55.27, 25.2], v: 1760 },
]
const GEO = { land: WORLD.land, grat: WORLD.graticule, sphere: WORLD.sphere }

export function GeoChart() {
  const [hi, setHi] = useState<number | null>(null)
  const pts = CITIES.map((c) => WORLD.points[c.k as keyof typeof WORLD.points] as unknown as [number, number])
  const maxV = Math.max(...CITIES.map((c) => c.v))
  const [ox, oy] = pts[0]
  const tip: Tip = hi === null ? null : { x: pts[hi][0], y: pts[hi][1] - 6, title: CITIES[hi].k, rows: [{ c: C1, k: '创作者', v: fmt(CITIES[hi].v) }] }
  return (
    <Frame tip={tip} w={GW} h={GH} legend={<Legend items={[{ c: C1, k: '创作者分布' }, { c: C2, k: '内容分发链路（自上海）' }]} />}>
      <path d={GEO.sphere} className="fill-bg" />
      <path d={GEO.grat} fill="none" className="stroke-line" strokeWidth={0.5} />
      <path d={GEO.land} className="fill-surface-3 stroke-line-2" strokeWidth={0.5} />
      {pts.slice(1).map(([x, y], i) => {
        const mx = (ox + x) / 2
        const my = (oy + y) / 2 - Math.hypot(x - ox, y - oy) * 0.25
        return <path key={i} d={`M${ox},${oy} Q${mx},${my} ${x},${y}`} fill="none" stroke={C2} strokeWidth={1.2} strokeDasharray="4 6" opacity={hi === null || hi === i + 1 ? 0.8 : 0.2} className="geo-flow" />
      })}
      {pts.map(([x, y], i) => {
        const r = 3 + (CITIES[i].v / maxV) * 9
        return (
          <g key={CITIES[i].k} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className="cursor-pointer">
            <circle cx={x} cy={y} r={r} fill={C1} className="geo-pulse" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${i * 0.18}s` }} />
            <circle cx={x} cy={y} r={r} fill={C1} fillOpacity={0.35} stroke={C1} strokeWidth={hi === i ? 2 : 1} />
            <circle cx={x} cy={y} r={2} fill="white" />
            <text x={x + r + 4} y={y} dy="0.32em" className={`text-[11px] ${hi === i ? 'fill-fg font-semibold' : 'fill-fg-2'}`}>
              {CITIES[i].k}
            </text>
          </g>
        )
      })}
    </Frame>
  )
}

/* ================= 页面 ================= */
function Card({ title, en, meta, children }: { title: string; en: string; meta: string; children: ReactNode }) {
  return (
    <Panel title={`${title} · ${en}`} meta={meta} className="h-full">
      {children}
    </Panel>
  )
}

export function Charts() {
  const compact = useCompact()
  return (
    <div className="g-sec">
      <Panel title="图表规范" meta="纯 SVG · 设计令牌">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-fg-3">色板</span>
            {CHART_COLORS.map((c, i) => (
              <span key={c} className="flex items-center gap-1">
                <span className="size-4 rounded-xs" style={{ background: c }} />
                <span className="num text-[11px] text-fg-3">{i + 1}</span>
              </span>
            ))}
          </div>
          <div className="text-[12px] text-fg-3">
            涨跌 <span style={{ color: UP }}>涨红</span> / <span style={{ color: DOWN }}>跌绿</span>
          </div>
          <div className="text-[12px] text-fg-3">网格线 虚线 3/4 · 坐标轴文字 10px · 数值使用数字字体 · 悬浮提示统一样式</div>
        </div>
      </Panel>
      <div className="g-row" style={nn(8, 12, compact)}>
        <Card title="折线图" en="Line" meta="趋势 · 平滑曲线">
          <LineChart />
        </Card>
        <Card title="区域图" en="Area" meta="渐变填充">
          <AreaChart />
        </Card>
        <Card title="柱状图" en="Bar" meta="分组 · 顶部圆角 3">
          <BarChart />
        </Card>
        <Card title="饼图" en="Pie" meta="环形 · 占比">
          <PieChart />
        </Card>
        <Card title="玫瑰图" en="Rose" meta="南丁格尔 · 半径映射数值">
          <RoseChart />
        </Card>
        <Card title="雷达图" en="Radar" meta="多维对比">
          <RadarChart />
        </Card>
        <Card title="散点图" en="Scatter" meta="气泡大小 = 第三维">
          <ScatterChart />
        </Card>
        <Card title="K 线图" en="Candlestick" meta="OHLC · 成交量 · MA5">
          <CandleChart />
        </Card>
        <Card title="盒须图" en="Box plot" meta="四分位 · 离群点">
          <BoxChart />
        </Card>
      </div>
      <div className="g-row">
        <div style={nn(16, 24, compact)}>
          <Card title="热力图" en="Heatmap" meta="7 × 24 时段活跃度">
            <HeatChart />
          </Card>
        </div>
        <div style={nn(8, 12, compact)}>
          <Card title="仪表盘" en="Gauge" meta="拖动滑块 · ≥75 警告 · ≥90 危险">
            <GaugeChart />
          </Card>
        </div>
        <div style={nn(16, 24, compact)}>
          <Card title="地理坐标图" en="Geo" meta="Natural Earth 投影 · 气泡 + 飞线">
            <GeoChart />
          </Card>
        </div>
        <div style={nn(8, 12, compact)}>
          <Card title="关系图" en="Graph" meta="力导向 · 悬停高亮邻接">
            <GraphChart />
          </Card>
        </div>
      </div>
    </div>
  )
}

export default Charts
