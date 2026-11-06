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
@keyframes ck-zoom { from { transform: scale(1) } to { transform: scale(1.08) } }
.ck-zoom { animation: ck-zoom 8s ease-out both }
.ck-tick { animation: ck-tick 1.2s ease-out both }
/* ---------- Lamp Header ----------
   .ck-lamp 为灯丝中心锚点（标题上方）；左右光束以锚点为顶点，用 conic-gradient 画出指向中心的楔形光，
   再用两层 mask（向下渐隐 ∩ 向外渐隐）让光自然消散；标题为自上而下的白 → 淡紫渐变字，下方极淡光池托底。 */
.ck-lamp { position: absolute; left: 50%; top: -30px; width: 0; height: 0 }
.ck-beam {
  position: absolute; top: 0; width: 320px; height: 170px; opacity: 0;
  -webkit-mask-image: linear-gradient(180deg, black 15%, transparent 90%), linear-gradient(var(--fade-dir), black 30%, transparent);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(180deg, black 15%, transparent 90%), linear-gradient(var(--fade-dir), black 30%, transparent);
  mask-composite: intersect;
  animation: ck-beam .6s .45s ease-out forwards;
}
.ck-beam-l { right: -24px; --fade-dir: 270deg; background: conic-gradient(from 172deg at calc(100% - 24px) 0%, color-mix(in srgb, var(--accent) 70%, transparent) 0deg, color-mix(in srgb, var(--accent) 34%, transparent) 30deg, color-mix(in srgb, var(--blue) 14%, transparent) 52deg, transparent 64deg, transparent 360deg) }
.ck-beam-r { left: -24px; --fade-dir: 90deg; background: conic-gradient(from 124deg at 24px 0%, transparent 0deg, color-mix(in srgb, var(--blue) 14%, transparent) 12deg, color-mix(in srgb, var(--accent) 34%, transparent) 34deg, color-mix(in srgb, var(--accent) 70%, transparent) 64deg, transparent 64.1deg, transparent 360deg) }
.ck-halo {
  position: absolute; top: -18px; left: -120px; width: 240px; height: 44px; border-radius: 9999px;
  background: color-mix(in srgb, var(--accent) 55%, transparent); filter: blur(22px); opacity: 0;
  animation: ck-beam .6s .3s ease-out forwards;
}
.ck-filament {
  position: absolute; top: -1px; left: 0; width: 200px; height: 2px; border-radius: 9999px; transform: translateX(-50%) scaleX(0);
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 55%, var(--fg)) 15%, color-mix(in srgb, var(--accent) 35%, var(--fg)) 50%, color-mix(in srgb, var(--accent) 55%, var(--fg)) 85%, transparent);
  box-shadow: 0 0 8px 1px color-mix(in srgb, var(--accent) 70%, transparent), 0 0 28px 6px color-mix(in srgb, var(--accent) 35%, transparent);
  animation: ck-filament .5s ease-out forwards;
}
.ck-pool {
  position: absolute; top: 50%; left: 50%; width: 380px; height: 70px; transform: translate(-50%, -10%);
  background: radial-gradient(closest-side, color-mix(in srgb, var(--accent) 22%, transparent), transparent); opacity: .7;
}
.ck-title {
  color: transparent;
  background: linear-gradient(180deg, var(--fg) 25%, color-mix(in srgb, var(--accent-hover) 62%, var(--fg)) 100%);
  -webkit-background-clip: text; background-clip: text;
  filter: drop-shadow(0 0 16px color-mix(in srgb, var(--accent) 28%, transparent));
  opacity: 0; transform: translateY(20px);
  animation: ck-rise .7s .8s ease-out forwards;
}
@keyframes ck-filament { to { transform: translateX(-50%) scaleX(1) } }
@keyframes ck-beam { to { opacity: 1 } }
@keyframes ck-rise { to { opacity: 1; transform: none } }
@media (prefers-reduced-motion: reduce) {
  .ck-zoom, .ck-spin, .ck-tick { animation: none }
  .ck-beam, .ck-halo, .ck-filament, .ck-title { animation: none; opacity: 1; transform: none }
  .ck-filament { transform: translateX(-50%) }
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

/** 幽灵卡片：不承载数据的视觉点缀 —— 大角度旋转、重度模糊、极低透明度的紫 / 蓝渐变卡，错落叠放在左栏与主视觉后方 */
const GHOST_CARDS = [
  { left: '3%', top: '16%', w: 260, h: 340, rot: 15, op: 0.14, from: 'from-accent', to: 'to-blue' },
  { left: '13%', top: '58%', w: 220, h: 300, rot: -22, op: 0.12, from: 'from-blue', to: 'to-accent' },
  { left: '38%', top: '30%', w: 300, h: 400, rot: 28, op: 0.1, from: 'from-accent', to: 'to-violet' },
  { left: '58%', top: '12%', w: 240, h: 320, rot: -14, op: 0.12, from: 'from-violet', to: 'to-blue' },
]

/** 深空背景：顶部主题色光晕 + 向下渐隐的网格点 + 幽灵卡片 */
function Backdrop() {
  const fade = 'radial-gradient(ellipse 75% 65% at 50% 0%, black, transparent)'
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="hero-glow absolute inset-x-0 top-0 h-[55vh]" />
      <div className="dot-grid absolute inset-0 opacity-60" style={{ maskImage: fade, WebkitMaskImage: fade }} />
      {GHOST_CARDS.map((g, i) => (
        <span key={i} className={`absolute rounded-xl bg-gradient-to-br ${g.from} ${g.to}`} style={{ left: g.left, top: g.top, width: g.w, height: g.h, opacity: g.op, filter: 'blur(24px)', transform: `rotate(${g.rot}deg)` }} />
      ))}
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
            {/* Lamp Header：灯丝 → 两束对称锥形光束 → 标题升入光池（入场约 1.5s） */}
            <h1 className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <span aria-hidden className="ck-lamp">
                <span className="ck-beam ck-beam-l" />
                <span className="ck-beam ck-beam-r" />
                <span className="ck-halo" />
                <span className="ck-filament" />
              </span>
              <span aria-hidden className="ck-pool" />
              <span className="ck-title relative pl-[0.28em] text-[34px] leading-none font-black tracking-[0.28em]">企业驾驶舱</span>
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
