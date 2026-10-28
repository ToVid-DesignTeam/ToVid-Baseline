import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CHART_COLORS, GlowGrid, GlowLayers, RankTag, TrendingDown, TrendingUp, cols, fmtRange, nn, useCompact, type DateRange } from '@/aurora-kit'
import { useGrid } from '@/aurora-kit/grid-kit'
import { ChartEmpty, DonutChart, QuadrantChart, Spark, StackedBars, TrendChart, type Series } from './charts'
import { ChartCard, Seg } from './parts'
import { KPIS, PLANS, PLAN_COLORS, dayLabels, fmtInt, fmtKpi, fmtWan, materialRows, planCosts, planRows, type Day, type KpiKey, type Account } from './data'

type Props = { acc: Account; days: Day[]; prev: Day[]; range: DateRange }

/**
 * 图表区布局密度：页面宽 ≥ 1440 时始终使用常规（并排）布局，
 * 让 1440 ~ 1920 导航展开时与 1440 导航收起保持同一套布局；更窄时才按栅格密度降列。
 */
const STATS_REGULAR_W = 1440
function useStatsCompact() {
  const g = useGrid()
  return g.density === 'compact' && g.W < STATS_REGULAR_W
}

export default function Stats({ acc, days, prev, range }: Props) {
  const compact = useStatsCompact()
  const empty = !days.length
  const labels = dayLabels(days)
  const mats = useMemo(() => materialRows(days), [days])
  return (
    <>
      <KpiMatrix days={days} prev={prev} range={range} />
      <div className="g-row">
        <MainTrend style={nn(16, 24, compact)} days={days} labels={labels} />
        <ChartCard style={nn(8, 24, compact)} title="素材效率四象限">
          {empty ? <ChartEmpty height={300} /> : <QuadrantChart dots={mats.map((m) => ({ k: m.name, x: m.cost, y: m.roi, s: m.orders }))} xFmt={(v) => fmtWan(v)} />}
        </ChartCard>
      </div>
      <div className="g-row">
        <ChartCard style={nn(12, 24, compact)} title="日支付 ROI">
          {empty ? <ChartEmpty /> : <TrendChart labels={labels} height={240} points series={[{ k: '支付 ROI', d: days.map((d) => d.gmv / d.cost), c: CHART_COLORS[2], area: true, fmt: (v) => v.toFixed(2) }]} />}
        </ChartCard>
        <ChartCard style={nn(12, 24, compact)} title="素材消耗占比 Top5">
          {empty ? <ChartEmpty /> : <ShareDonut mats={mats} />}
        </ChartCard>
      </div>
      <div className="g-row">
        <ChartCard style={nn(12, 24, compact)} title="日消耗">
          {empty ? <ChartEmpty height={260} /> : <StackedBars labels={labels} keys={PLANS} colors={PLAN_COLORS} rows={planCosts(acc, days)} fmt={(v) => `¥${fmtWan(v)}`} />}
        </ChartCard>
        <TopList style={nn(12, 24, compact)} acc={acc} days={days} mats={mats} />
      </div>
    </>
  )
}

/* ================= 未绑定账号：数据看板骨架屏（阻断页背景，静态色块，无扫光动效） ================= */
const Bone = ({ className, style }: { className: string; style?: React.CSSProperties }) => <div className={`rounded-xs bg-surface-2 ${className}`} style={style} />
function CardBones({ style, height, tools = 1 }: { style: React.CSSProperties; height: number; tools?: number }) {
  return (
    <div className="flex flex-col rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]" style={style}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <Bone className="h-4 w-28" />
        <div className="flex gap-2">
          {Array.from({ length: tools }, (_, i) => (
            <Bone key={i} className="h-7 w-28 rounded-sm" />
          ))}
        </div>
      </div>
      <Bone className="mb-3 h-3 w-48" />
      <Bone className="w-full rounded-md" style={{ height }} />
    </div>
  )
}

/** 与真实投放统计同构的骨架屏（顶栏 + 指标矩阵 + 图表行），自上而下以 mask-image 渐隐至背景 */
export function StatsSkeleton() {
  const compact = useStatsCompact()
  // 遮罩只读取透明度，颜色无关：black = 完全显示，55% = 半显示，transparent = 隐去
  const fade = 'linear-gradient(to bottom, black 0%, color-mix(in srgb, black 55%, transparent) 38%, transparent 82%)'
  return (
    <div aria-hidden className="g-sec pointer-events-none content-start select-none" style={{ WebkitMaskImage: fade, maskImage: fade }}>
      <div className="mt-3.5 flex h-14 items-center justify-between gap-4">
        <div className="flex gap-6">
          <Bone className="h-5 w-16" />
          <Bone className="h-5 w-16" />
        </div>
        <div className="flex gap-2">
          {['w-40', 'w-56', 'w-20', 'w-24'].map((w, i) => (
            <Bone key={i} className={`h-9 rounded-sm ${w}`} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: KPIS.length }, (_, i) => (
          <div key={i} className="rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
            <Bone className="h-3 w-20" />
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <Bone className={`${compact ? 'h-6' : 'h-8'} w-28`} />
                <Bone className="mt-2 h-4 w-14" />
              </div>
              <Bone className="mb-1 h-8 w-[36%] max-w-24" />
            </div>
          </div>
        ))}
      </div>
      <div className="g-row">
        <CardBones style={nn(16, 24, compact)} height={300} />
        <CardBones style={nn(8, 24, compact)} height={300} tools={0} />
      </div>
      <div className="g-row">
        <CardBones style={nn(12, 24, compact)} height={240} tools={0} />
        <CardBones style={nn(12, 24, compact)} height={240} tools={0} />
      </div>
    </div>
  )
}

/* ================= 核心指标：流光按钮矩阵 ================= */
function KpiMatrix({ days, prev, range }: { days: Day[]; prev: Day[]; range: DateRange }) {
  const compact = useCompact()
  // 始终一行四列；紧凑密度只收小字号
  const n = 4
  const [hover, setHover] = useState<{ key: KpiKey; rect: DOMRect; i: number } | null>(null)
  const timer = useRef<number>(undefined)
  const enter = (key: KpiKey, i: number, el: HTMLElement) => {
    clearTimeout(timer.current)
    const rect = el.getBoundingClientRect()
    timer.current = window.setTimeout(() => setHover({ key, rect, i }), 160)
  }
  const leave = () => {
    clearTimeout(timer.current)
    setHover(null)
  }
  // 页面滚动时收起悬浮卡片，避免与卡片错位
  useEffect(() => {
    if (!hover) return
    window.addEventListener('scroll', leave, true)
    return () => window.removeEventListener('scroll', leave, true)
  }, [hover])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <GlowGrid className="relative" radius={300} style={{ ...cols(n, n, compact), gap: 12 }}>
      {KPIS.map((k, i) => {
        const v = days.length ? k.f(days) : 0
        const p = prev.length ? k.f(prev) : 0
        const ch = p ? (v - p) / p : 0
        const good = ch * k.good >= 0
        return (
          <div key={k.key} data-glow onMouseEnter={(e) => days.length && enter(k.key, i, e.currentTarget)} onMouseLeave={leave} className="group/t relative cursor-default overflow-hidden rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
            <GlowLayers />
            <div className="relative z-[2]">
              <div className="truncate text-[12px] text-fg-2">{k.name}</div>
              <div className="mt-3 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1 text-fg">
                    {k.unit === '¥' && <span className="num text-[16px] font-semibold text-fg-2">¥</span>}
                    <span className={`num ${compact ? 'text-[24px]' : 'text-[32px]'} leading-none font-bold tracking-[-0.02em]`}>{days.length ? fmtKpi(k.key, v) : '--'}</span>
                  </div>
                  {/* 涨跌幅：数字下方居左，按指标好坏取 success（绿）/ danger（红） */}
                  <div className="mt-2 flex h-4 items-center">
                    {days.length > 0 && p > 0 ? (
                      <span className={`num flex items-center gap-1 text-[12px] font-semibold ${good ? 'text-success' : 'text-danger'}`}>
                        {ch >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                        {ch >= 0 ? '+' : ''}
                        {(ch * 100).toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-[12px] text-fg-3">{days.length ? '暂无对比' : '暂无数据'}</span>
                    )}
                  </div>
                </div>
                {days.length > 0 && <Spark d={days.map(k.day)} c={CHART_COLORS[i % 4 === 3 ? 1 : 0]} className="mb-1 h-8 w-[36%] max-w-24 shrink-0" />}
              </div>
            </div>
          </div>
        )
      })}
      {hover && <KpiPopover k={hover.key} rect={hover.rect} right={hover.i % n >= n / 2} days={days} range={range} />}
    </GlowGrid>
  )
}

/** 悬浮指标卡片：详细统计曲线（坐标轴 + 数据点） */
function KpiPopover({ k, rect, right, days, range }: { k: KpiKey; rect: DOMRect; right: boolean; days: Day[]; range: DateRange }) {
  const def = KPIS.find((x) => x.key === k)!
  const d = days.map(def.day)
  const W = 380
  const max = Math.max(...d)
  const min = Math.min(...d)
  const avg = d.reduce((a, b) => a + b, 0) / d.length
  const below = rect.bottom + 300 < window.innerHeight
  const style = { ...(below ? { top: rect.bottom + 8 } : { bottom: window.innerHeight - rect.top + 8 }), width: W, left: right ? rect.right - W : rect.left }
  return createPortal(
    <div className="anim-fade-up pointer-events-none fixed z-[50] rounded-md bg-surface-3 p-4 shadow-[var(--shadow-4)]" style={style}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-fg">{def.name}</span>
        <span className="num text-[11px] text-fg-3">{fmtRange(range)}</span>
      </div>
      <div className="mt-3">
        <TrendChart labels={dayLabels(days)} height={150} points hover={false} legend={false} series={[{ k: def.name, d, c: CHART_COLORS[0], area: true }]} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
        {[
          ['最高', max],
          ['最低', min],
          ['日均', avg],
        ].map(([t, v]) => (
          <div key={t as string} className="rounded-sm bg-surface-2 px-2.5 py-2">
            <div className="text-fg-3">{t}</div>
            <div className="num mt-0.5 text-[13px] font-semibold text-fg">
              {def.unit === '¥' ? '¥' : ''}
              {fmtKpi(k, v as number)}
            </div>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  )
}

/* ================= 主趋势对比 ================= */
const DIMS = [
  { k: 'cg', name: '消耗 · 成交' },
  { k: 'cr', name: '消耗 · ROI' },
  { k: 'go', name: '成交 · 订单' },
] as const
function MainTrend({ days, labels, style }: { days: Day[]; labels: string[]; style: React.CSSProperties }) {
  const [dim, setDim] = useState<(typeof DIMS)[number]['k']>('cg')
  const money = (v: number) => `¥${fmtWan(v)}`
  const cost: Series = { k: '整体消耗', d: days.map((d) => d.cost), c: CHART_COLORS[0], fmt: money }
  const gmv: Series = { k: '整体成交金额', d: days.map((d) => d.gmv), c: CHART_COLORS[1], fmt: money }
  const series: Series[] =
    dim === 'cg'
      ? [cost, { ...gmv, axis: 'r', dash: true }]
      : dim === 'cr'
        ? [cost, { k: '支付 ROI', d: days.map((d) => d.gmv / d.cost), c: CHART_COLORS[2], axis: 'r', dash: true, fmt: (v) => v.toFixed(2) }]
        : [gmv, { k: '成交订单数', d: days.map((d) => d.orders), c: CHART_COLORS[3], axis: 'r', dash: true, fmt: fmtInt }]
  return (
    <ChartCard style={style} title="投放趋势对比" tools={<Seg label="对比维度" options={DIMS} value={dim} onChange={setDim} />}>
      {days.length ? <TrendChart key={dim} labels={labels} series={series} height={300} curve="step" /> : <ChartEmpty height={300} />}
    </ChartCard>
  )
}

/* ================= 素材消耗占比 ================= */
function ShareDonut({ mats }: { mats: ReturnType<typeof materialRows> }) {
  const sorted = [...mats].sort((a, b) => b.cost - a.cost)
  const top = sorted.slice(0, 5)
  const rest = sorted.slice(5).reduce((a, m) => a + m.cost, 0)
  const total = sorted.reduce((a, m) => a + m.cost, 0)
  const data = [...top.map((m, i) => ({ k: m.name, v: m.cost, c: CHART_COLORS[i] })), ...(rest ? [{ k: '其他', v: rest, c: CHART_COLORS[5] }] : [])]
  return <DonutChart data={data} total={total} centerLabel="总消耗（¥）" fmt={fmtWan} />
}

/* ================= Top 计划 / Top 素材 ================= */
function TopList({ acc, days, mats, style }: { acc: Account; days: Day[]; mats: ReturnType<typeof materialRows>; style: React.CSSProperties }) {
  const [tab, setTab] = useState<'plan' | 'mat'>('plan')
  const [by, setBy] = useState<'cost' | 'roi'>('cost')
  const rows = (tab === 'plan' ? planRows(acc, days) : mats).map((r) => ({ id: r.id, name: r.name, cost: r.cost, roi: r.roi, gmv: r.gmv }))
  const list = [...rows].sort((a, b) => b[by] - a[by]).slice(0, 5)
  const top = Math.max(...list.map((r) => r[by]), 1)
  return (
    <ChartCard
      style={style}
      title={tab === 'plan' ? 'Top 计划' : 'Top 素材'}
      tools={
        <>
          <Seg label="榜单" options={[{ k: 'plan', name: '计划' }, { k: 'mat', name: '素材' }] as const} value={tab} onChange={setTab} />
          <Seg label="排序" options={[{ k: 'cost', name: '消耗' }, { k: 'roi', name: 'ROI' }] as const} value={by} onChange={setBy} />
        </>
      }
    >
      {!days.length ? (
        <ChartEmpty height={260} />
      ) : (
        <ol className="divide-y divide-line">
          {list.map((r, i) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5">
              <RankTag rank={i + 1} hot={3} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-fg">{r.name}</div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-[var(--ease-ui8)]" style={{ width: `${(r[by] / top) * 100}%`, opacity: 1 - i * 0.14 }} />
                </div>
              </div>
              <div className="w-24 shrink-0 text-right">
                <div className={`num text-[13px] ${by === 'cost' ? 'font-semibold text-fg' : 'text-fg-2'}`}>¥{fmtWan(r.cost)}</div>
                <div className="text-[11px] text-fg-3">消耗</div>
              </div>
              <div className="w-14 shrink-0 text-right">
                <div className={`num text-[13px] ${by === 'roi' ? 'font-semibold text-fg' : 'text-fg-2'}`}>{r.roi.toFixed(2)}</div>
                <div className="text-[11px] text-fg-3">ROI</div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  )
}
