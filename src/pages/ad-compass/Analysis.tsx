import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  BarChart3,
  Btn,
  CHART_COLORS,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  CreditCard,
  DateRangePicker,
  Eye,
  Gauge,
  Gift,
  History,
  IconBtn,
  Monitor,
  MousePointerClick,
  Receipt,
  RectangleHorizontal,
  RectangleVertical,
  Ring,
  Scissors,
  ShoppingCart,
  Square,
  Tag,
  TrendingUp,
  Wallet,
  fmtRange,
  lastDays,
  toast,
  type DateRange,
  type LucideIcon,
} from '@/aurora-kit'
import { SLICE_FOLDER, addAssets } from '@/pages/assets/store'
import { ChartEmpty, TrendChart, useWidth } from './charts'
import { ChartCard, Seg } from './parts'
import { INTERACT, daysOf, fmtDate, fmtSec, fmtStamp, interactCurve, materialStats, type Account, type InteractKey, type MaterialRow } from './data'

const drawerCss = `
@keyframes ac-d-in { from { transform: translateX(100%) } }
@keyframes ac-d-out { to { transform: translateX(100%) } }
@keyframes ac-f-in { from { opacity: 0 } }
@keyframes ac-f-out { to { opacity: 0 } }
`
const EASE_IN = 'cubic-bezier(.22,1,.36,1)'

/** 高光切片最长时长（秒） */
const MAX_SPAN = 15

/** 在逐点曲线中找出数据总和最高的 span 秒窗口 */
function peakWindow(curve: number[], dur: number, span = MAX_SPAN): [number, number] {
  if (dur <= span) return [0, dur]
  const steps = curve.length - 1
  const n = Math.max(1, Math.round((span / dur) * steps))
  let sum = curve.slice(0, n + 1).reduce((a, b) => a + b, 0)
  let best = sum
  let at = 0
  for (let i = 1; i + n <= steps; i++) {
    sum += curve[i + n] - curve[i - 1]
    if (sum > best) (best = sum), (at = i)
  }
  const a = +((at / steps) * dur).toFixed(1)
  return [a, +Math.min(dur, a + span).toFixed(1)]
}

/** 12 项指标对应图标 */
const STAT_ICON: Record<string, LucideIcon> = {
  消耗: Wallet,
  展示数: Eye,
  点击数: MousePointerClick,
  成交金额: CreditCard,
  总成交金额: ShoppingCart,
  智能优惠券: Gift,
  电商平台补贴金额: Coins,
  转化数: CheckCircle2,
  ROI: TrendingUp,
  转化率: Gauge,
  转化成本: Receipt,
  千次展现费用: BarChart3,
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** 画幅：比例 + 横/竖/方 */
function aspect(w: number, h: number) {
  const g = gcd(w, h) || 1
  const ratio = `${w / g}:${h / g}`
  if (w === h) return { ratio, name: '方形', Icon: Square }
  return w > h ? { ratio, name: '横屏', Icon: RectangleHorizontal } : { ratio, name: '竖屏', Icon: RectangleVertical }
}

/** 宽抽屉：右侧滑出，占视口约 76% 宽度（规范 Drawer 最宽 520，此处承载分析看板） */
function WideDrawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
    } else if (mounted) {
      setClosing(true)
      const t = setTimeout(() => setMounted(false), 280)
      return () => clearTimeout(t)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', key)
    }
  }, [mounted, onClose])
  if (!mounted) return null
  return createPortal(
    <div className="fixed inset-0 z-[900]" role="dialog" aria-modal="true" aria-label={label}>
      <style>{drawerCss}</style>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} style={{ animation: closing ? 'ac-f-out .28s ease-in both' : 'ac-f-in .36s ease-out both' }} />
      <div className="absolute inset-y-0 right-0 flex flex-col bg-surface shadow-[var(--shadow-4)]" style={{ width: 'min(max(76vw, 760px), 100vw)', animation: closing ? 'ac-d-out .28s ease-in both' : `ac-d-in .46s ${EASE_IN} both` }}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

/** 时间轴双滑块：选取高光区间（秒）；区间长度限定在 [min, span]，超出时另一端跟随移动 */
function RangeSlider({ max, value, onChange, step = 0.1, min = 0.5, span = Infinity }: { max: number; value: [number, number]; onChange: (v: [number, number], which: 0 | 1) => void; step?: number; min?: number; span?: number }) {
  const track = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<0 | 1 | null>(null)
  const snap = (v: number) => Math.round(Math.min(max, Math.max(0, v)) / step) * step
  const at = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    return snap(((clientX - r.left) / r.width) * max)
  }
  const put = (which: 0 | 1, v: number) => {
    const [a, b] = value
    let next: [number, number]
    if (which === 0) {
      const s = Math.min(v, b - min)
      next = [s, Math.min(b, s + span)]
    } else {
      const e = Math.max(v, a + min)
      next = [Math.max(a, e - span), e]
    }
    onChange([Math.max(0, +next[0].toFixed(2)), Math.min(max, +next[1].toFixed(2))], which)
  }
  const down = (e: React.PointerEvent, which?: 0 | 1) => {
    const v = at(e.clientX)
    const w = which ?? (Math.abs(v - value[0]) <= Math.abs(v - value[1]) ? 0 : 1)
    setDrag(w)
    put(w, v)
    const move = (ev: PointerEvent) => put(w, at(ev.clientX))
    const up = () => {
      setDrag(null)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const pct = (v: number) => `${(v / max) * 100}%`
  return (
    <div ref={track} onPointerDown={(e) => down(e)} className="relative h-6 cursor-pointer touch-none select-none">
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-3" />
      <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent" style={{ left: pct(value[0]), width: `calc(${pct(value[1])} - ${pct(value[0])})` }} />
      {([0, 1] as const).map((i) => (
        <div
          key={i}
          role="slider"
          tabIndex={0}
          aria-label={i ? '区间结束' : '区间开始'}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={value[i]}
          aria-valuetext={fmtSec(value[i])}
          onPointerDown={(e) => (e.stopPropagation(), down(e, i))}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : 0
            if (d) (e.preventDefault(), put(i, snap(value[i] + d * (e.shiftKey ? 10 : 1))))
          }}
          className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full bg-fg shadow-[var(--shadow-2)] ring-4 transition-[box-shadow] outline-none focus-visible:ring-accent/50 active:cursor-grabbing ${drag === i ? 'ring-accent/40' : 'ring-accent/20'}`}
          style={{ left: pct(value[i]) }}
        >
          <span className={`num absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-xs bg-surface-3 px-1.5 py-0.5 text-[11px] whitespace-nowrap text-fg shadow-[var(--shadow-2)] transition-opacity ${drag === i ? 'opacity-100' : 'opacity-0'}`}>{fmtSec(value[i])}</span>
        </div>
      ))}
    </div>
  )
}

export default function AnalysisDrawer({ m, acc, ver, today, onClose }: { m: MaterialRow | null; acc: Account; ver: number; today: number; onClose: () => void }) {
  const [last, setLast] = useState(m)
  if (m && m !== last) setLast(m)
  const cur = m ?? last
  return (
    <WideDrawer open={!!m} onClose={onClose} label="素材分析">
      {cur && <AnalysisBody key={cur.id} m={cur} acc={acc} ver={ver} today={today} onClose={onClose} />}
    </WideDrawer>
  )
}

function AnalysisBody({ m, acc, ver, today, onClose }: { m: MaterialRow; acc: Account; ver: number; today: number; onClose: () => void }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const video = useRef<HTMLVideoElement>(null)
  const [range, setRange] = useState<DateRange>(() => lastDays(7))
  const [dim, setDim] = useState<InteractKey>('click')
  const [meta, setMeta] = useState({ dur: m.duration, w: m.w, h: m.h })
  // 默认选中当前维度数据最高的 15 秒
  const [sel, setSel] = useState<[number, number]>(() => peakWindow(interactCurve(m, 'click', range, m.duration), m.duration))
  const [saving, setSaving] = useState(false)
  const days = useMemo(() => daysOf(acc, range, ver, today), [acc, range, ver, today])
  const stats = useMemo(() => materialStats(m, days), [m, days])
  const def = INTERACT.find((x) => x.key === dim)!
  const cur = useMemo(() => interactCurve(m, dim, range, meta.dur), [m, dim, range, meta.dur])
  const prev = useMemo(() => interactCurve(m, dim, range, meta.dur, true), [m, dim, range, meta.dur])
  const steps = cur.length - 1
  const labels = cur.map((_, i) => fmtSec((i / steps) * meta.dur, 1))
  const wide = w >= 900
  const asp = aspect(meta.w, meta.h)

  const onMeta = () => {
    const v = video.current
    if (!v || !Number.isFinite(v.duration)) return
    const dur = +v.duration.toFixed(1)
    setMeta({ dur, w: v.videoWidth || m.w, h: v.videoHeight || m.h })
    setSel(peakWindow(interactCurve(m, dim, range, dur), dur))
  }
  const onSel = (v: [number, number], which: 0 | 1) => {
    setSel(v)
    if (video.current) {
      video.current.pause()
      video.current.currentTime = v[which]
    }
  }
  const save = () => {
    setSaving(true)
    const [a, b] = sel
    setTimeout(() => {
      addAssets([
        {
          root: 'material',
          parent: SLICE_FOLDER,
          kind: 'video',
          name: `${m.name} · 爆点 ${fmtSec(a)}-${fmtSec(b)}`,
          desc: `切自千川素材 ${m.qcId}（${m.name}），区间 ${fmtSec(a)} – ${fmtSec(b)}，统计周期 ${fmtRange(range)}。`,
          file: `${m.video}#t=${a.toFixed(1)},${b.toFixed(1)}`,
          w: meta.w,
          h: meta.h,
          duration: Math.round((b - a) * 10) / 10,
          format: 'MP4',
        },
      ])
      setSaving(false)
      toast.success('已切割并保存至「素材库 / 爆点切片」')
    }, 1200)
  }

  const specs: [string, LucideIcon, ReactNode][] = [
    ['时长', Clock, fmtSec(meta.dur)],
    ['分辨率', Monitor, `${meta.w}×${meta.h}`],
    ['画幅', asp.Icon, `${asp.ratio} ${asp.name}`],
  ]
  const copyId = () => {
    navigator.clipboard?.writeText(m.qcId).then(
      () => toast.success('千川素材 ID 已复制'),
      () => toast.error('复制失败'),
    )
  }

  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div className="min-w-0">
          <div className="truncate text-[16px] font-bold tracking-[-0.015em] text-fg">素材分析 · {m.name}</div>
          <div className="mt-0.5 text-[12px] text-fg-3">
            {acc.name} · 创建于 <span className="num">{fmtDate(m.createdAt)}</span>
          </div>
        </div>
        <IconBtn n="x" label="关闭" onClick={onClose} />
      </header>
      <div ref={ref} className="scroll-hover min-h-0 flex-1 overflow-y-auto p-6">
        <div className="grid items-start gap-6" style={{ gridTemplateColumns: wide ? 'minmax(0, 3fr) minmax(0, 7fr)' : 'minmax(0, 1fr)' }}>
          {/* 左栏：视频预览 + 信息 */}
          <aside className="flex flex-col gap-4" style={wide ? { position: 'sticky', top: 0 } : undefined}>
            <div className="overflow-hidden rounded-md bg-bg">
              <video ref={video} src={m.video} controls playsInline preload="metadata" onLoadedMetadata={onMeta} className="block aspect-video w-full object-contain" />
            </div>
            <section className="rounded-md bg-surface-2 p-4" aria-label="视频信息">
              {/* 来源 */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag tone="accent">{m.source}</Tag>
                <Tag>千川素材</Tag>
              </div>

              {/* 规格：三格指标 */}
              <dl className="mt-4 grid grid-cols-3 gap-2">
                {specs.map(([k, Icon, v]) => (
                  <div key={k} className="min-w-0 rounded-sm bg-surface px-2.5 py-2">
                    <dt className="flex items-center gap-1 text-[11px] text-fg-3">
                      <Icon size={12} className="shrink-0" />
                      {k}
                    </dt>
                    <dd className="num mt-1 truncate text-[13px] font-semibold text-fg" title={String(v)}>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* 标识与时间 */}
              <div className="mt-4 border-t border-line pt-3">
                <div className="text-[11px] text-fg-3">千川素材 ID</div>
                <div className="mt-1 flex items-center gap-1">
                  <span className="mono min-w-0 flex-1 truncate text-[12.5px] text-fg">{m.qcId}</span>
                  <button type="button" onClick={copyId} title="复制 ID" aria-label="复制千川素材 ID" className="grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors duration-150 hover:bg-surface-3 hover:text-fg">
                    <Copy size={14} />
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-fg-3">
                  <History size={12} className="shrink-0" />
                  更新于 <span className="num text-fg-2">{fmtStamp(m.updatedAt)}</span>
                </div>
              </div>
            </section>
          </aside>

          {/* 右栏：互动曲线 + 高光切割 + 数据卡片 */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[14px] font-semibold text-fg">投放表现</div>
              <DateRangePicker value={range} onChange={setRange} />
            </div>
            <ChartCard
              className="bg-surface-2 shadow-none"
              title="互动数据对比"
              desc={`逐秒${def.name} · 实线为本期，虚线为上一周期`}
              tools={<Seg label="互动维度" options={INTERACT.map((x) => ({ k: x.key, name: x.name }))} value={dim} onChange={setDim} />}
            >
              {days.length ? (
                <>
                  <TrendChart
                    labels={labels}
                    height={240}
                    band={[(sel[0] / meta.dur) * steps, (sel[1] / meta.dur) * steps]}
                    series={[
                      { k: `本期${def.name}`, d: cur, c: CHART_COLORS[0], area: true, fmt: (v) => `${v.toFixed(2)}%` },
                      { k: `上期${def.name}`, d: prev, c: CHART_COLORS[1], dash: true, fmt: (v) => `${v.toFixed(2)}%` },
                    ]}
                  />
                  {/* 双滑块与图表绘图区左右对齐（左轴 44 / 右边距 12） */}
                  <div className="mt-5 pr-3 pl-11">
                    <RangeSlider max={meta.dur} value={sel} onChange={onSel} span={MAX_SPAN} />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[12px] text-fg-3">
                      已选高光区间 <span className="num text-fg">{fmtSec(sel[0])}</span> – <span className="num text-fg">{fmtSec(sel[1])}</span> · 时长 <span className="num text-fg">{(sel[1] - sel[0]).toFixed(1)}s</span>
                      <span className="ml-2 opacity-70">拖动两端滑块调整，最长 {MAX_SPAN} 秒</span>
                    </div>
                    <Btn s="sm" disabled={saving} onClick={save}>
                      {saving ? <Ring size={16} stroke={2} /> : <Scissors size={16} />}
                      {saving ? '正在切割…' : '切割并保存至素材库'}
                    </Btn>
                  </div>
                </>
              ) : (
                <ChartEmpty height={240} />
              )}
            </ChartCard>
            {stats ? (
              <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))' }}>
                {stats.map(([k, v]) => {
                  const Icon = STAT_ICON[k] ?? BarChart3
                  return (
                    <div key={k} className="rounded-md bg-surface-2 px-3.5 py-3">
                      <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-fg-3">
                        <Icon size={14} className="shrink-0 text-accent" />
                        <span className="truncate">{k}</span>
                      </div>
                      <div className="num mt-1.5 truncate text-[18px] font-bold tracking-[-0.01em] text-fg">{v}</div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <ChartEmpty height={160} />
            )}
          </div>
        </div>
      </div>
    </>
  )
}
