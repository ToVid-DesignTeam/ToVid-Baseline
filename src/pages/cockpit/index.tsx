import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Btn, DateRangePicker, TopBar, lastDays, todayNo, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useDarkOnly } from '@/app/theme'
import HotWall from './HotWall'
import { AlertsCard, AssetPanel, FnBars, LiveBoard, StaffBoard, TrendCard } from './parts'
import { UPDATED_AT, alertsOf, assetsAt, hotWorks, summarize } from './data'

/** 返回上一页；直接打开链接（无历史）时回到我的作品 */
const goBack = () => (window.history.length > 1 ? window.history.back() : navigate('works'))

/** 驾驶舱样式：卡片墙过渡 / 入场、刻度环旋转、实时数字跳动、标题微光扫过（减少动态效果时关闭） */
const CSS = `
@keyframes ck-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes ck-spin { to { transform: rotate(360deg) } }
@keyframes ck-tick { from { color: var(--accent); text-shadow: 0 0 18px color-mix(in srgb, var(--accent) 60%, transparent) } to { color: var(--fg); text-shadow: none } }
.ck-card { transition: transform .5s var(--ease-ui8), filter .3s var(--ease-ui8), box-shadow .3s var(--ease-ui8); animation: ck-in .45s ease-out both }
.ck-spin { animation: ck-spin 30s linear infinite }
.ck-tick { animation: ck-tick 1.2s ease-out both }
/* 标题：亮银 → 淡主题色渐变字 + 每 4 秒一次柔和高光扫过；背后极弱主题色聚光；两侧点阵渐隐细线 */
.ck-shiny {
  color: transparent;
  background-image:
    linear-gradient(110deg, transparent 38%, color-mix(in srgb, var(--fg) 55%, transparent) 50%, transparent 62%),
    linear-gradient(180deg, var(--fg) 0%, color-mix(in srgb, var(--fg) 82%, var(--accent)) 55%, color-mix(in srgb, var(--fg) 58%, var(--accent)) 100%);
  background-size: 250% 100%, 100% 100%;
  background-repeat: no-repeat;
  background-position: 150% 0, 0 0;
  -webkit-background-clip: text;
  background-clip: text;
  animation: ck-shine 4s ease-in-out infinite;
}
@keyframes ck-shine { 0%, 25% { background-position: 150% 0, 0 0 } 75%, 100% { background-position: -50% 0, 0 0 } }
.ck-spot { background: radial-gradient(closest-side, var(--accent), transparent); opacity: .15; filter: blur(8px) }
.ck-rule {
  height: 1px;
  background-image: radial-gradient(circle, color-mix(in srgb, var(--fg) 70%, var(--accent)) 0.6px, transparent 0.8px);
  background-size: 4px 1px;
  -webkit-mask-image: linear-gradient(90deg, transparent, black);
  mask-image: linear-gradient(90deg, transparent, black);
  opacity: .55;
}
@media (prefers-reduced-motion: reduce) {
  .ck-shiny { animation: none }
  .ck-card { transition-duration: 0s; animation: none }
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
            <h1 className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-5">
              {/* 极弱聚光托底 */}
              <span aria-hidden className="ck-spot absolute top-1/2 left-1/2 h-16 w-80 -translate-x-1/2 -translate-y-1/2" />
              <span aria-hidden className="ck-rule relative w-[120px]" />
              <span className="ck-shiny relative pl-[0.32em] text-[24px] leading-none font-bold tracking-[0.32em]">企业驾驶舱</span>
              <span aria-hidden className="ck-rule relative w-[120px] rotate-180" />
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
        {/* 中栏 50%：热门作品星云卡片墙 75%（无包裹层）· 作品投入产出 25% */}
        <div className="col-span-12 flex min-h-0 flex-col gap-4">
          <HotWall qc={hot.qc} inner={hot.inner} range={range} className="flex-[75]" />
          <FnBars sum={sum} className="flex-[25]" />
        </div>
        {/* 右栏 25%：告警 22% · 员工效能榜 78% */}
        <div className="col-span-6 flex min-h-0 flex-col gap-4">
          <AlertsCard alerts={alerts} className="flex-[22]" />
          <StaffBoard rows={sum.staff} className="flex-[78]" />
        </div>
      </main>
    </div>
  )
}
