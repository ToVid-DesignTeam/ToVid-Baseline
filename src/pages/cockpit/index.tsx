import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Btn, DateRangePicker, Sparkles, TopBar, lastDays, todayNo, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useDarkOnly } from '@/app/theme'
import HotWall from './HotWall'
import { AlertsCard, AssetPanel, FnBars, LiveBoard, StaffBoard, TrendCard } from './parts'
import { UPDATED_AT, alertsOf, assetsAt, hotWorks, summarize } from './data'

/** 返回上一页；直接打开链接（无历史）时回到我的作品 */
const goBack = () => (window.history.length > 1 ? window.history.back() : navigate('works'))

/** 驾驶舱样式：卡片墙过渡 / 入场、刻度环旋转、实时数字跳动、标题星光闪烁（减少动态效果时关闭），以及实时大盘的尺寸容器布局 */
const CSS = `
@keyframes ck-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes ck-spin { to { transform: rotate(360deg) } }
@keyframes ck-tick { from { color: var(--accent); text-shadow: 0 0 18px color-mix(in srgb, var(--accent) 60%, transparent) } to { color: var(--fg); text-shadow: none } }
@keyframes ck-twinkle { 0%, 100% { opacity: 1; transform: scale(1) } 50% { opacity: .45; transform: scale(.82) } }
.ck-card { transition: transform .5s var(--ease-ui8), filter .3s var(--ease-ui8), box-shadow .3s var(--ease-ui8); animation: ck-in .45s ease-out both }
.ck-spin { animation: ck-spin 30s linear infinite }
.ck-tick { animation: ck-tick 1.2s ease-out both }
.ck-twinkle { animation: ck-twinkle 2.8s ease-in-out infinite }
/* 作品实时大盘：总数字号 = 容器剩余高度；次要数据常规为 3 + 2 宫格，高度不足 150 时改为两列单行 */
.ck-live { container-type: size }
.ck-big { font-size: clamp(24px, calc(100cqh - 112px), 48px) }
.ck-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px }
.ck-stats > * { grid-column: span 2 }
.ck-stats > :nth-child(n + 4) { grid-column: span 3 }
@container (max-height: 150px) {
  .ck-big { font-size: clamp(22px, calc(100cqh - 96px), 40px) }
  .ck-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 4px }
  .ck-stats > *, .ck-stats > :nth-child(n + 4) { grid-column: auto; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-block: 3px }
  .ck-stats dd { margin-top: 0 }
}
@media (prefers-reduced-motion: reduce) {
  .ck-card { transition-duration: 0s; animation: none }
  .ck-spin, .ck-tick, .ck-twinkle { animation: none }
}
`

/** 「数据更新于 N 分钟前」：每 30 秒刷新一次 */
function useMinutesAgo(t: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  return Math.max(1, Math.round((now - t) / 60_000))
}

/** 深空背景：顶部主题色光晕 + 向下渐隐的网格点 */
function Backdrop() {
  const fade = 'radial-gradient(ellipse 75% 65% at 50% 0%, black, transparent)'
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="hero-glow absolute inset-x-0 top-0 h-[55vh]" />
      <div className="dot-grid absolute inset-0 opacity-60" style={{ maskImage: fade, WebkitMaskImage: fade }} />
    </div>
  )
}

/**
 * 企业驾驶舱（#/cockpit）：面向企业管理者的全局数据看板。二级页面，进入时隐藏左侧导航（见 App 的 hideNav），并锁定深色主题。
 * 绝对一屏：外层 flex 纵向 + 定高视口（--app-vh，本页无福利横幅时即 100vh）+ overflow hidden，页面不出现纵向滚动；
 * 主体按 24 列栅格分为 6 / 12 / 6 列（25% : 50% : 25%），每栏内部用 flex 比例纵向分配高度。
 */
export default function CockpitPage() {
  useDarkOnly()
  const [range, setRange] = useState<DateRange>(() => lastDays(7))
  const today = todayNo()
  const sum = useMemo(() => summarize(range, today), [range, today])
  const hot = useMemo(() => hotWorks(range, today), [range, today])
  const assets = useMemo(() => assetsAt(Math.min(range.to, today), today), [range.to, today])
  const alerts = useMemo(() => alertsOf(sum, range, today), [sum, range, today])
  const ago = useMinutesAgo(UPDATED_AT)
  const live = range.to >= today

  return (
    <div className="relative isolate col-span-full flex h-[var(--app-vh)] flex-col overflow-hidden">
      <style>{CSS}</style>
      <Backdrop />
      <TopBar
        left={
          <>
            <Btn v="ghost" s="sm" aria-label="返回" title="返回" onClick={goBack} className="relative z-10 !size-8 !px-0 !text-fg-2 hover:!text-fg">
              <ArrowLeft size={16} />
            </Btn>
            {/* 标题相对整条顶栏居中，不随两侧内容宽度偏移 */}
            <h1 className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-3">
              <span aria-hidden className="h-px w-20 bg-gradient-to-r from-transparent to-accent/70" />
              <Sparkles size={20} aria-hidden className="ck-twinkle text-accent" />
              <span className="pl-[0.12em] text-[24px] leading-none font-bold tracking-[0.12em] text-fg">企业驾驶舱</span>
              <Sparkles size={20} aria-hidden className="ck-twinkle text-accent [animation-delay:1.4s]" />
              <span aria-hidden className="h-px w-20 bg-gradient-to-l from-transparent to-accent/70" />
            </h1>
          </>
        }
        right={
          <div className="relative z-10 flex shrink-0 items-center gap-3">
            <DateRangePicker value={range} onChange={setRange} label="统计时间范围" />
            <span className="text-[12px] whitespace-nowrap text-fg-3 opacity-70">
              数据更新于 <span className="num">{ago}</span> 分钟前
            </span>
          </div>
        }
      />

      <main className="grid min-h-0 flex-1 grid-cols-24 gap-x-4 pt-2 pb-5">
        {/* 左栏 25%：作品实时大盘 30% · 产出趋势 30% · 资产管理 40% */}
        <div className="col-span-6 flex min-h-0 flex-col gap-4">
          <LiveBoard key={`${range.from}-${range.to}`} sum={sum} live={live} className="flex-[3]" />
          <TrendCard sum={sum} className="flex-[3]" />
          <AssetPanel assets={assets} className="flex-[4]" />
        </div>
        {/* 中栏 50%：热门作品卡片墙 65% · 作品投入产出 35% */}
        <div className="col-span-12 flex min-h-0 flex-col gap-4">
          <HotWall qc={hot.qc} inner={hot.inner} range={range} className="flex-[65]" />
          <FnBars sum={sum} className="flex-[35]" />
        </div>
        {/* 右栏 25%：需要关注 30% · 员工效能榜 70% */}
        <div className="col-span-6 flex min-h-0 flex-col gap-4">
          <AlertsCard alerts={alerts} className="flex-[3]" />
          <StaffBoard rows={sum.staff} className="flex-[7]" />
        </div>
      </main>
    </div>
  )
}
