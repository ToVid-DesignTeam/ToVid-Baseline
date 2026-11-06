import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Btn, DateRangePicker, TopBar, lastDays, todayNo, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useDarkOnly } from '@/app/theme'
import HotWall from './HotWall'
import { AlertsCard, AssetPanel, FnBars, LiveBoard, StaffBoard, TrendCard } from './parts'
import { UPDATED_AT, alertsOf, assetsAt, hotWorks, summarize } from './data'

/** 返回上一页；直接打开链接（无历史）时回到我的作品 */
const goBack = () => (window.history.length > 1 ? window.history.back() : navigate('works'))

/** 驾驶舱样式：卡片墙过渡 / 入场、刻度环旋转、实时数字跳动、标题聚光灯（减少动态效果时关闭） */
const CSS = `
@keyframes ck-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes ck-spin { to { transform: rotate(360deg) } }
@keyframes ck-tick { from { color: var(--accent); text-shadow: 0 0 18px color-mix(in srgb, var(--accent) 60%, transparent) } to { color: var(--fg); text-shadow: none } }
.ck-card { transition: transform .5s var(--ease-ui8), filter .3s var(--ease-ui8), box-shadow .3s var(--ease-ui8); animation: ck-in .45s ease-out both }
.ck-spin { animation: ck-spin 30s linear infinite }
.ck-tick { animation: ck-tick 1.2s ease-out both }
/* 标题：舞台聚光灯 —— 顶部一道发光灯条 + 自上而下展开的主题色光锥（两侧淡蓝），标题字保持高对比度 */
.ck-lamp {
  top: -38px; width: 520px; height: 96px;
  background:
    conic-gradient(from 180deg at 50% 0%, transparent 152deg, color-mix(in srgb, var(--accent) 70%, transparent) 180deg, transparent 208deg),
    radial-gradient(60% 100% at 50% 0%, color-mix(in srgb, var(--blue) 30%, transparent), transparent 70%);
  -webkit-mask-image: linear-gradient(180deg, black 30%, transparent);
  mask-image: linear-gradient(180deg, black 30%, transparent);
  filter: blur(10px);
  opacity: .55;
}
.ck-lamp-bar {
  top: -14px; width: 180px; height: 2px; border-radius: 9999px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 50%, var(--fg)), transparent);
  box-shadow: 0 0 18px 4px color-mix(in srgb, var(--accent) 45%, transparent);
}
.ck-title { text-shadow: 0 0 24px color-mix(in srgb, var(--accent) 35%, transparent), 0 2px 0 color-mix(in srgb, var(--bg) 60%, transparent) }
.ck-rule {
  height: 1px;
  background-image: radial-gradient(circle, color-mix(in srgb, var(--fg) 70%, var(--accent)) 0.6px, transparent 0.8px);
  background-size: 4px 1px;
  -webkit-mask-image: linear-gradient(90deg, transparent, black);
  mask-image: linear-gradient(90deg, transparent, black);
  opacity: .55;
}
@media (prefers-reduced-motion: reduce) {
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
            <Btn v="ghost" s="sm" onClick={goBack} className="relative z-10 !gap-1.5 !px-2 !text-fg-2 hover:!text-fg">
              <ArrowLeft size={16} />
              退出驾驶舱
            </Btn>
            {/* 舞台聚光灯：标题正上方打下一束主题色光锥，照亮高对比度的标题字 */}
            <h1 className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-5">
              <span aria-hidden className="ck-lamp absolute left-1/2 -translate-x-1/2" />
              <span aria-hidden className="ck-lamp-bar absolute left-1/2 -translate-x-1/2" />
              <span aria-hidden className="ck-rule relative w-[120px]" />
              <span className="ck-title relative pl-[0.28em] text-[34px] leading-none font-black tracking-[0.28em] text-fg">企业驾驶舱</span>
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
        {/* 左栏 25%：作品实时大盘（高度自适应）· 产出趋势 · 资产管理（4 : 5 分配剩余高度） */}
        <div className="col-span-6 flex min-h-0 flex-col gap-4">
          <LiveBoard key={`${range.from}-${range.to}`} sum={sum} live={live} className="shrink-0" />
          <TrendCard sum={sum} className="flex-[4]" />
          <AssetPanel assets={assets} className="flex-[5]" />
        </div>
        {/* 中栏 50%：热门作品星云卡片墙 75%（无包裹层）· 作品投入产出 25% */}
        <div className="col-span-12 flex min-h-0 flex-col gap-4">
          <HotWall qc={hot.qc} inner={hot.inner} range={range} className="flex-[75]" />
          <FnBars sum={sum} className="flex-[25]" />
        </div>
        {/* 右栏 25%：告警（固定 5.5 行高，内部滚动）· 员工效能榜（剩余高度） */}
        <div className="col-span-6 flex min-h-0 flex-col gap-4">
          <AlertsCard alerts={alerts} />
          <StaffBoard rows={sum.staff} className="flex-1" />
        </div>
      </main>
    </div>
  )
}
