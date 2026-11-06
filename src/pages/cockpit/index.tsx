import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Btn, DateRangePicker, TopBar, lastDays, todayNo, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useDarkOnly } from '@/app/theme'
import HotWall from './HotWall'
import { AlertsCard, AssetPanel, FnBars, LiveBoard, StaffBoard, TrendCard } from './parts'
import { UPDATED_AT, alertsOf, assetsAt, hotWorks, summarize } from './data'

/** 返回上一页；直接打开链接（无历史）时回到我的作品 */
const goBack = () => (window.history.length > 1 ? window.history.back() : navigate('works'))

/** 驾驶舱样式：卡片墙过渡 / 入场、刻度环旋转、实时数字跳动、标题灯管与扇形光束（减少动态效果时关闭） */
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
   .ck-lamp 为灯管中心锚点：位于标题正上方（距页面顶部 12px），层级在背景之上、内容层之下；标题在顶栏内，压在光束上方。
   灯管 .ck-filament：200 × 4 的纯白实体灯芯（驾驶舱锁定深色主题，--fg 即纯白）+ 20 / 40px 双层紫色外发光。
   光束 .ck-beam：左右两道 conic-gradient 扇形，分别以灯管左 / 右端为顶点向左下、右下展开 ——
   贴着灯管的角度为近白高亮紫，越向外下方越暗；再叠纵向遮罩，自灯管向下逐渐变暗直至完全消散。
   两道光束在中线汇合；色标的硬切换角度都落在灯管所在的水平线上，光束内部无切割线，外层 2px 模糊柔化接缝与色阶。 */
.ck-lamp {
  position: absolute; left: 50%; top: 12px; width: 0; height: 0; pointer-events: none;
  --ck-c0: color-mix(in srgb, var(--violet) 65%, var(--fg));
  --ck-c1: color-mix(in srgb, var(--violet) 80%, transparent);
  --ck-c2: color-mix(in srgb, var(--violet) 46%, transparent);
  --ck-c3: color-mix(in srgb, var(--accent) 24%, transparent);
  --ck-fade: linear-gradient(180deg, black, color-mix(in srgb, black 72%, transparent) 16%, color-mix(in srgb, black 36%, transparent) 48%, color-mix(in srgb, black 12%, transparent) 76%, transparent);
}
.ck-beams { position: absolute; left: 0; top: 0; filter: blur(2px); opacity: 0; animation: ck-beam .8s .35s ease-out forwards }
.ck-beam { position: absolute; top: 0; width: 540px; height: 360px; -webkit-mask-image: var(--ck-fade); mask-image: var(--ck-fade) }
.ck-beam-l { right: 0; background: conic-gradient(from 90deg at calc(100% - 100px) 0, var(--ck-c0), var(--ck-c1) 28deg, var(--ck-c2) 90deg, var(--ck-c3) 124deg, transparent 144deg) }
.ck-beam-r { left: 0; background: conic-gradient(from 126deg at 100px 0, transparent, var(--ck-c3) 20deg, var(--ck-c2) 54deg, var(--ck-c1) 116deg, var(--ck-c0) 144deg, transparent 0) }
.ck-filament {
  position: absolute; left: 0; top: 0; width: 200px; height: 4px; border-radius: 9999px;
  background: var(--fg);
  box-shadow: 0 0 20px var(--violet), 0 0 40px var(--violet);
  transform: translate(-50%, -50%) scaleX(0);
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
@keyframes ck-filament { to { transform: translate(-50%, -50%) scaleX(1) } }
@keyframes ck-beam { to { opacity: 1 } }
@keyframes ck-rise { to { opacity: 1; transform: none } }
@media (prefers-reduced-motion: reduce) {
  .ck-zoom, .ck-spin, .ck-tick { animation: none }
  .ck-beams, .ck-filament, .ck-title { animation: none; opacity: 1; transform: none }
  .ck-filament { transform: translate(-50%, -50%) }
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

/** 主视觉深层幽灵卡片：不承载数据的视觉点缀 —— 大角度旋转、重度模糊、极低透明度的紫 / 蓝渐变卡，叠放在热门作品卡片墙后方 */
const GHOST_CARDS = [
  { left: '38%', top: '30%', w: 300, h: 400, rot: 28, op: 0.1, blur: 24, from: 'from-accent', to: 'to-violet' },
  { left: '58%', top: '12%', w: 240, h: 320, rot: -14, op: 0.12, blur: 24, from: 'from-violet', to: 'to-blue' },
]

/**
 * 左栏幽灵卡片：3 个真实 div，绝对定位在左栏底层（z-0），各自旋转 + 30px 重度高斯模糊 + 30% 主题色实底，
 * 错落压在三张前景毛玻璃数据卡片（z-10）正下方，透过玻璃显现。x / y 为幽灵卡片中心在左栏中的位置（相对宽 / 高）。
 * 作品实时大盘高度随内容固定（约 170–185px），第一张按像素定位，避免矮屏时溢出到顶栏；另两张随卡片高度按比例定位。
 */
const LEFT_GHOSTS = [
  { x: '70%', y: '140px', w: 200, h: 250, rot: -15, tone: 'bg-violet/30' }, // 作品实时大盘下方，偏右
  { x: '26%', y: '47%', w: 200, h: 250, rot: 10, tone: 'bg-accent/30' }, // 产出趋势下方，偏左
  { x: '70%', y: '76%', w: 200, h: 250, rot: -12, tone: 'bg-violet/30' }, // 资产管理下方，偏右
]

/** 深空背景：顶部主题色光晕（减半，让灯管光束的扇形边缘清晰可辨）+ 向下渐隐的网格点 + 幽灵卡片 */
function Backdrop() {
  const fade = 'radial-gradient(ellipse 75% 65% at 50% 0%, black, transparent)'
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="hero-glow absolute inset-x-0 top-0 h-[55vh] opacity-50" />
      <div className="dot-grid absolute inset-0 opacity-60" style={{ maskImage: fade, WebkitMaskImage: fade }} />
      {GHOST_CARDS.map((g, i) => (
        <span key={i} className={`absolute rounded-xl bg-gradient-to-br ${g.from} ${g.to}`} style={{ left: g.left, top: g.top, width: g.w, height: g.h, opacity: g.op, filter: `blur(${g.blur}px)`, transform: `rotate(${g.rot}deg)` }} />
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
      {/* Lamp：标题正上方的实体灯管 + 左右扇形光束（背景之上、内容层之下）。入场：灯管展开 → 光束亮起 → 标题升入光中 */}
      <div aria-hidden className="ck-lamp">
        <div className="ck-beams">
          <div className="ck-beam ck-beam-l" />
          <div className="ck-beam ck-beam-r" />
        </div>
        <div className="ck-filament" />
      </div>
      <TopBar
        left={
          <>
            <Btn v="ghost" s="sm" onClick={goBack} className="relative z-10 !gap-1.5 !px-2 !text-fg-2 hover:!text-fg">
              <ArrowLeft size={16} />
              退出驾驶舱
            </Btn>
            {/* 标题：下移 6px，与上方灯管留出间距 */}
            <h1 className="pointer-events-none absolute inset-x-0 top-1/2 mt-1.5 flex -translate-y-1/2 justify-center">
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

      <main className="relative z-10 grid min-h-0 flex-1 grid-cols-24 gap-x-4 pt-2 pb-5">
        {/* 左栏 25%（relative + isolate 自成层叠上下文）：底层 3 张幽灵卡片（z-0），前景 3 张毛玻璃数据卡片（z-10）——
            作品实时大盘（高度自适应）· 产出趋势 · 资产管理（4 : 5 分配剩余高度） */}
        <div className="relative isolate col-span-6 flex min-h-0 flex-col gap-4">
          {LEFT_GHOSTS.map((g, i) => (
            <div key={i} aria-hidden className={`pointer-events-none absolute z-0 rounded-xl blur-[30px] ${g.tone}`} style={{ left: g.x, top: g.y, width: g.w, height: g.h, transform: `translate(-50%, -50%) rotate(${g.rot}deg)` }} />
          ))}
          <LiveBoard key={`${range.from}-${range.to}`} sum={sum} live={live} className="relative z-10 shrink-0" />
          <TrendCard sum={sum} className="relative z-10 flex-[4]" />
          <AssetPanel assets={assets} className="relative z-10 flex-[5]" />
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
