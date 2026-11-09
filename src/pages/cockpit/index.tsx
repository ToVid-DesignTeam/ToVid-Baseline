import { useEffect, useMemo, useState, type SyntheticEvent } from 'react'
import { ArrowLeft, Btn, DateRangePicker, RefreshCw, TopBar, WxLogoMarkLight, dayNo, lastDays, todayNo, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useDarkOnly } from '@/app/theme'
import HotWall from './HotWall'
import { AlertDrill, AssetDrill, LiveDrill, StaffDrill } from './drill'
import { AlertsCard, AssetPanel, FnBars, LiveBoard, MaterialTrend, StaffBoard, WorksTrend } from './parts'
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
/* 可下钻的卡片：手型 + 悬浮轻微上浮、阴影加深；键盘聚焦显示主题色焦点环 */
[data-drill] { cursor: pointer; transition: transform .2s var(--ease-ui8), box-shadow .2s var(--ease-ui8) }
section[data-drill]:hover { transform: translateY(-2px); box-shadow: var(--shadow-3) }
[data-drill]:focus-visible { outline: none; box-shadow: var(--shadow-focus) }
/* ---------- Lamp Header ----------
   .ck-lamp 为灯管中心锚点：位于标题正上方、灯管上沿贴页面上边缘（锚点距顶 2px = 灯管半高），层级在背景之上、内容层之下；标题在顶栏内，压在光束上方。
   灯管 .ck-filament：200 × 4 的纯白实体灯芯（驾驶舱锁定深色主题，--fg 即纯白）+ 20 / 40px 双层紫色外发光。
   光束 .ck-beam：左右两道 conic-gradient 扇形，分别以灯管左 / 右端为顶点向左下、右下展开 ——
   贴着灯管的角度为近白高亮紫，越向外下方越暗；再叠纵向遮罩，自灯管向下逐渐变暗直至完全消散。
   两道光束画在同一个元素的左 / 右两半背景层上（各占 50% 宽、互不重叠，共用一层纵向遮罩），在中线汇合：
   不拆成两个独立遮罩元素拼接，避免非整数缩放（125% / 150% 等）下拼接处出现模糊暗缝；
   色标的硬切换角度都落在灯管所在的水平线上，光束内部无切割线，外层 2px 模糊柔化色阶。 */
.ck-lamp {
  position: absolute; left: 50%; top: 2px; width: 0; height: 0; pointer-events: none;
  --ck-c0: color-mix(in srgb, var(--violet) 65%, var(--fg));
  --ck-c1: color-mix(in srgb, var(--violet) 80%, transparent);
  --ck-c2: color-mix(in srgb, var(--violet) 46%, transparent);
  --ck-c3: color-mix(in srgb, var(--accent) 24%, transparent);
  --ck-fade: linear-gradient(180deg, black, color-mix(in srgb, black 72%, transparent) 16%, color-mix(in srgb, black 36%, transparent) 48%, color-mix(in srgb, black 12%, transparent) 76%, transparent);
}
.ck-beams { position: absolute; left: 0; top: 0; filter: blur(2px); opacity: 0; animation: ck-beam .8s .35s ease-out forwards }
.ck-beam {
  position: absolute; top: 0; left: -540px; width: 1080px; height: 360px;
  background:
    conic-gradient(from 90deg at calc(100% - 100px) 0, var(--ck-c0), var(--ck-c1) 28deg, var(--ck-c2) 90deg, var(--ck-c3) 124deg, transparent 144deg) 0 0 / 50% 100% no-repeat,
    conic-gradient(from 126deg at 100px 0, transparent, var(--ck-c3) 20deg, var(--ck-c2) 54deg, var(--ck-c1) 116deg, var(--ck-c0) 144deg, transparent 0) 100% 0 / 50% 100% no-repeat;
  -webkit-mask-image: var(--ck-fade); mask-image: var(--ck-fade);
}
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
}
/* 标题行（客户 LOGO · 分隔线 · 标题 · 分隔线 · 系统 LOGO）整体升入光中 */
.ck-title-row { opacity: 0; transform: translateY(20px); animation: ck-rise .7s .8s ease-out forwards }
@keyframes ck-filament { to { transform: translate(-50%, -50%) scaleX(1) } }
@keyframes ck-beam { to { opacity: 1 } }
@keyframes ck-rise { to { opacity: 1; transform: none } }
@media (prefers-reduced-motion: reduce) {
  .ck-zoom, .ck-spin, .ck-tick { animation: none }
  .ck-beams, .ck-filament, .ck-title-row { animation: none; opacity: 1; transform: none }
  .ck-filament { transform: translate(-50%, -50%) }
  .ck-card { transition-duration: 0s; animation: none }
}
`

/** 当前时间：每 30 秒刷新一次，驱动「N 分钟前」等相对时间 */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  return now
}

const pad2 = (n: number) => String(n).padStart(2, '0')
const hhmm = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
/** 完整更新时间（悬浮提示）：YYYY-MM-DD HH:mm */
const fmtFull = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${hhmm(d)}`
}
/** 相对更新时间：1 分钟内「刚刚」· 1 小时内「N 分钟前」· 今天「N 小时前」· 昨天「昨天 HH:mm」· 今年「M月D日 HH:mm」· 更早「YYYY年M月D日」 */
function fmtAgo(t: number, now: number) {
  const m = Math.floor((now - t) / 60_000)
  const d = new Date(t)
  const days = dayNo(new Date(now)) - dayNo(d)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  if (days === 0) return `${Math.floor(m / 60)} 小时前`
  if (days === 1) return `昨天 ${hhmm(d)}`
  return d.getFullYear() === new Date(now).getFullYear() ? `${d.getMonth() + 1}月${d.getDate()}日 ${hhmm(d)}` : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

/** 主视觉深层幽灵卡片：不承载数据的视觉点缀 —— 大角度旋转、重度模糊、极低透明度的紫 / 蓝渐变卡，叠放在热门作品卡片墙后方 */
const GHOST_CARDS = [
  { left: '38%', top: '30%', w: 300, h: 400, rot: 28, op: 0.1, blur: 24, from: 'from-accent', to: 'to-violet' },
  { left: '58%', top: '12%', w: 240, h: 320, rot: -14, op: 0.12, blur: 24, from: 'from-violet', to: 'to-blue' },
]

/**
 * 幽灵卡片：真实 div，填充热门作品榜缩略图（只有图片、没有文字），旋转 + 6px 高斯模糊 + 75% 不透明度 + 50% 亮度（压暗，保证卡片内容可读）。
 * x / y 为卡片中心在所在栏中的位置（相对宽 / 高，或像素）；img 为取图序号（见 GHOST_FROM），挪动卡片时缩略图跟着走。
 */
type Ghost = { x: string; y: string; w: number; h: number; rot: number; img: number }
/**
 * 左栏：绝对定位在左栏底层（z-0），错落压在前景毛玻璃数据卡片（z-10）正下方，透过玻璃（再叠 20px 背景模糊）显现为磨砂照片卡。
 * 作品实时大盘高度随内容固定（约 170–185px），第一张按像素定位，避免矮屏时溢出到顶栏。
 */
const LEFT_GHOSTS: Ghost[] = [
  { x: '70%', y: '140px', w: 200, h: 250, rot: -15, img: 0 }, // 作品实时大盘下方，偏右
  // 员工效能榜（左栏底部）中下部：工牌为不透明底，只从工牌缝隙、空位工牌与左栏右侧露出
  { x: '79%', y: '80%', w: 200, h: 250, rot: 10, img: 1 },
]
/** 右栏：资产管理（右上，毛玻璃）下方，偏右 */
const RIGHT_GHOSTS: Ghost[] = [
  { x: '70%', y: '22%', w: 200, h: 250, rot: -12, img: 2 },
]
/** 幽灵卡片从榜单第 7 名起取图，避开卡片墙已展示的 TOP 6；榜单不足时从头循环 */
const GHOST_FROM = 6
/** 缩略图加载失败时隐藏破图标记 */
const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = 'hidden'
}

/** 客户企业 LOGO（示例，纯白）：几何「星环」图形，接入后替换为企业上传的 LOGO */
function ClientLogo() {
  return (
    <svg width={36} height={36} viewBox="0 0 36 36" role="img" aria-label="客户企业 LOGO" className="shrink-0 text-fg">
      <path d="M18 2 31.9 10v16L18 34 4.1 26V10z" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M18 9.5 24.5 18 18 26.5 11.5 18z" fill="currentColor" />
      <circle cx={18} cy={18} r={2.2} className="fill-bg" />
    </svg>
  )
}

function GhostCard({ g, src, className }: { g: Ghost; src: string; className: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute overflow-hidden rounded-xl bg-surface-2 opacity-75 blur-[6px] brightness-50 ${className}`} style={{ left: g.x, top: g.y, width: g.w, height: g.h, transform: `translate(-50%, -50%) rotate(${g.rot}deg)` }}>
      <img key={src} src={src} alt="" draggable={false} onError={hideBroken} className="size-full object-cover" />
    </div>
  )
}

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
  // 热门作品榜：与卡片墙默认排序一致（千川作品按收益降序，内部作品排在其后）
  const board = useMemo(() => [...hot.qc].sort((a, b) => b.biz!.revenue - a.biz!.revenue).concat(hot.inner), [hot])
  const ghostSrc = (g: Ghost) => board[(GHOST_FROM + g.img) % board.length].thumb
  const now = useNow()
  // 数据下钻弹窗：实时大盘与作品投入产出共用同一个弹窗
  const [drill, setDrill] = useState<null | 'live' | 'asset' | 'alert' | 'staff'>(null)
  const close = () => setDrill(null)
  const live = range.to >= today

  return (
    <div className="relative isolate col-span-full flex h-[var(--app-vh)] flex-col overflow-hidden">
      <style>{CSS}</style>
      <Backdrop />
      {/* Lamp：标题正上方的实体灯管 + 左右扇形光束（背景之上、内容层之下）。入场：灯管展开 → 光束亮起 → 标题升入光中 */}
      <div aria-hidden className="ck-lamp">
        <div className="ck-beams">
          <div className="ck-beam" />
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
            {/* 标题：与顶栏两侧控件垂直居中对齐，位于灯管光束中 */}
            <h1 className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <span aria-hidden className="ck-pool" />
              {/* 左：客户企业 LOGO · 右：系统 LOGO（纯白图形），与标题之间用极短竖线分隔 */}
              <span className="ck-title-row relative flex items-center gap-4">
                <ClientLogo />
                <span aria-hidden className="h-4 w-px bg-fg/30" />
                <span className="ck-title pl-[0.28em] text-[34px] leading-none font-black tracking-[0.28em]">企业驾驶舱</span>
                <span aria-hidden className="h-4 w-px bg-fg/30" />
                <WxLogoMarkLight size={36} aria-label="万象拓影" className="shrink-0" />
              </span>
            </h1>
          </>
        }
        right={
          <div className="relative z-10 flex shrink-0 items-center gap-3">
            <DateRangePicker value={range} onChange={setRange} label="统计时间范围" />
            {/* 数据更新时间：刷新图标 + 相对时间（悬浮显示完整时间） */}
            <span title={`数据更新于 ${fmtFull(UPDATED_AT)}`} className="flex items-center gap-1.5 text-[12px] whitespace-nowrap text-fg-3 opacity-70">
              <RefreshCw size={16} />
              <span className="sr-only">数据更新于</span>
              <span className="num">{fmtAgo(UPDATED_AT, now)}</span>
            </span>
          </div>
        }
      />

      <main className="relative z-10 grid min-h-0 flex-1 grid-cols-24 gap-x-4 pt-2 pb-5">
        {/* 左栏 25%（relative + isolate 自成层叠上下文）：底层 2 张幽灵卡片（z-0），前景 z-10 ——
            作品实时大盘（高度自适应）· 作品产出趋势 · 员工效能榜（超出滚动），4 : 5 分配剩余高度 */}
        <div className="relative isolate col-span-6 flex min-h-0 flex-col gap-4">
          {board.length > 0 && LEFT_GHOSTS.map((g) => <GhostCard key={g.img} g={g} src={ghostSrc(g)} className="z-0" />)}
          <LiveBoard key={`${range.from}-${range.to}`} sum={sum} live={live} className="relative z-10 shrink-0" onOpen={() => setDrill('live')} />
          <WorksTrend sum={sum} className="relative z-10 flex-[4]" />
          <StaffBoard rows={sum.staff} className="relative z-10 flex-[5]" onOpen={() => setDrill('staff')} />
        </div>
        {/* 中栏 50%：热门作品星云卡片墙 75%（无包裹层）· 作品投入产出 25% */}
        <div className="col-span-12 flex min-h-0 flex-col gap-4">
          <HotWall qc={hot.qc} inner={hot.inner} range={range} className="flex-[75]" />
          <FnBars sum={sum} className="flex-[25]" onOpen={() => setDrill('live')} />
        </div>
        {/* 右栏 25%（relative + isolate）：底层 1 张幽灵卡片（z-0）· 资产管理 · 素材增长趋势（5 : 3）· 告警（固定 4.5 行高，最下方） */}
        <div className="relative isolate col-span-6 flex min-h-0 flex-col gap-4">
          {board.length > 0 && RIGHT_GHOSTS.map((g) => <GhostCard key={g.img} g={g} src={ghostSrc(g)} className="z-0" />)}
          <AssetPanel assets={assets} className="relative z-10 flex-[5]" onOpen={() => setDrill('asset')} />
          <MaterialTrend sum={sum} className="relative z-10 flex-[3]" />
          <AlertsCard alerts={alerts} className="relative z-10" onOpen={() => setDrill('alert')} />
        </div>
      </main>
      <LiveDrill open={drill === 'live'} onClose={close} range={range} />
      <AssetDrill open={drill === 'asset'} onClose={close} />
      <AlertDrill open={drill === 'alert'} onClose={close} range={range} />
      <StaffDrill open={drill === 'staff'} onClose={close} range={range} />
    </div>
  )
}
