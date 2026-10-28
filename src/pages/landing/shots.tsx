import {
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  ArrowRight,
  CheckIcon,
  Coins,
  Play,
  Sparkles,
  TrendingUp,
  WxCanvasStudio,
  WxDreamFactory,
  WxFeaturedWorks,
  WxInspirationHub,
  WxLogoMarkLight,
  WxMyWorks,
  WxSmartCreate,
  WxToolbox,
} from "@/aurora-kit"
import { PHOTOS, still } from "./data"

/*
 * 产品界面示意图：按固定设计尺寸绘制，再整体等比缩放进容器，保证任意宽度下排版比例一致。
 * 纯装饰内容，整体以 role="img" + aria-label 暴露给读屏。
 */

/** 固定画布 w × h，按容器宽度等比缩放 */
function Scaled({
  w,
  h,
  children,
}: {
  w: number
  h: number
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / w))
    ro.observe(el)
    return () => ro.disconnect()
  }, [w])
  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden"
      style={{ aspectRatio: `${w} / ${h}` }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width: w, height: h, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  )
}

/** 玻璃质感窗口外框：极细边框 + 半透明底 + 背景模糊 */
function Window({
  url,
  label,
  children,
  className = "",
}: {
  url: string
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <figure
      role="img"
      aria-label={label}
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-white/3 shadow-[var(--shadow-xl)] backdrop-blur-xl ${className}`}
    >
      <div
        aria-hidden
        className="flex h-9 items-center gap-1.5 border-b border-white/6 px-4"
      >
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="mx-auto rounded-full bg-white/5 px-3 py-0.5 text-[11px] text-fg-3">
          {url}
        </span>
        <span className="w-10" />
      </div>
      <div aria-hidden>{children}</div>
    </figure>
  )
}

/** 窗口内的面板 */
function Panel({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-lg border border-white/6 bg-white/3 ${className}`}>
      {children}
    </div>
  )
}

/** 占位文字条 */
function Bar({
  w,
  className = "bg-white/8",
}: {
  w: string
  className?: string
}) {
  return (
    <span
      className={`block h-1.5 rounded-full ${className}`}
      style={{ width: w }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* 核心工作台                                                          */
/* ------------------------------------------------------------------ */

const NAV = [
  WxInspirationHub,
  WxFeaturedWorks,
  WxSmartCreate,
  WxCanvasStudio,
  WxDreamFactory,
  WxToolbox,
  WxMyWorks,
]
const STEPS = ["上传爆款", "拆解分析", "脚本编排", "分镜生成", "合成成片"]
const SCRIPTS = [
  {
    scene: "场景 1 · 痛点开场",
    items: ["脚本 1 · 痛点暴击型", "脚本 2 · 福利钩子型"],
  },
  {
    scene: "场景 2 · 卖点演示",
    items: [
      "脚本 3 · 测评开箱型",
      "脚本 4 · 达人种草型",
      "脚本 5 · 剧情故事型",
    ],
  },
]
const BLOCKS = [
  {
    k: "黄金 3 秒钩子",
    t: "0–3s",
    dot: "bg-accent",
    text: "“还在为皮肤暗沉发愁？这瓶精华我已经回购第 6 次了！”",
  },
  {
    k: "卖点展开",
    t: "3–12s",
    dot: "bg-blue",
    text: "镜头推近瓶身质地，叠加成分动画：烟酰胺 + 玻色因，28 天肉眼可见提亮。",
  },
  {
    k: "信任背书",
    t: "12–16s",
    dot: "bg-violet",
    text: "达人上脸实测对比，弹出 10 万+ 好评与复购数据。",
  },
  {
    k: "转化收口",
    t: "16–21s",
    dot: "bg-pink",
    text: "“今天直播间下单立减 50，再送同款旅行装！”",
  },
]
const TRACK = [
  { w: "14%", c: "bg-accent/50" },
  { w: "36%", c: "bg-blue/45" },
  { w: "20%", c: "bg-violet/45" },
  { w: "26%", c: "bg-pink/45" },
]
const WAVE = Array.from(
  { length: 96 },
  (_, i) =>
    20 + Math.round(Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 80),
)
const BOARDS = [
  still(PHOTOS.a, 280, 180),
  still(PHOTOS.b, 280, 180),
  still(PHOTOS.c, 280, 180),
  still(PHOTOS.b, 281, 180),
  null,
  null,
]
const RULER = ["0s", "5s", "10s", "15s", "20s"]

export function WorkbenchShot() {
  return (
    <Window
      url="tovid.ai/smart-create"
      label="万象拓影创作工作台界面示意：脚本列表、脚本分析、分镜预览与时间轴"
    >
      <Scaled w={1120} h={640}>
        <div className="flex size-full text-fg">
          {/* 导航栏 */}
          <div className="flex w-16 shrink-0 flex-col items-center gap-1.5 border-r border-white/6 bg-white/2 py-4">
            <WxLogoMarkLight size={28} />
            <span className="my-2 h-px w-8 bg-white/8" />
            {NAV.map((Icon, i) => (
              <span
                key={i}
                className={`grid size-10 place-items-center rounded-md ${
                  i === 2 ? "bg-accent/20 text-accent-hover" : "text-fg-3"
                }`}
              >
                <Icon size={20} />
              </span>
            ))}
            <span className="mt-auto size-8 rounded-full bg-linear-135 from-accent to-blue" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            {/* 顶栏 */}
            <div className="flex h-14 shrink-0 items-center gap-6 border-b border-white/6 px-5">
              <span className="text-[15px] font-semibold">
                逆向工坊 · 精华液种草
              </span>
              <div className="flex items-center gap-2 text-[12px]">
                {STEPS.map((s, i) => (
                  <Fragment key={s}>
                    {i > 0 && <span className="h-px w-5 bg-white/15" />}
                    <span
                      className={`flex items-center gap-1.5 ${
                        i < 2
                          ? "text-fg-2"
                          : i === 2
                            ? "font-semibold text-fg"
                            : "text-fg-3"
                      }`}
                    >
                      <span
                        className={`grid size-4.5 place-items-center rounded-full text-[10px] font-bold ${
                          i < 2
                            ? "bg-accent text-white"
                            : i === 2
                              ? "bg-accent-soft text-accent-hover ring-1 ring-accent"
                              : "bg-white/8 text-fg-3"
                        }`}
                      >
                        {i < 2 ? (
                          <CheckIcon size={10} strokeWidth={3} />
                        ) : (
                          i + 1
                        )}
                      </span>
                      {s}
                    </span>
                  </Fragment>
                ))}
              </div>
              <span className="ml-auto flex items-center gap-1.5 rounded-full border border-white/8 bg-white/4 px-3 py-1 text-[12px] text-fg-2">
                <Coins size={14} className="text-warning" />
                <span className="num font-semibold text-fg">20,860</span>
              </span>
            </div>

            {/* 三栏 */}
            <div className="flex min-h-0 flex-1 gap-3 p-4">
              <Panel className="flex w-52 shrink-0 flex-col gap-4 p-3">
                <span className="text-[12px] font-semibold text-fg-2">
                  脚本列表
                </span>
                {SCRIPTS.map((g, gi) => (
                  <div key={g.scene} className="flex flex-col gap-1">
                    <span className="mb-1 text-[11px] text-fg-3">
                      {g.scene}
                    </span>
                    {g.items.map((it, ii) => {
                      const on = gi === 0 && ii === 0
                      const checked = on || (gi === 1 && ii === 0)
                      return (
                        <span
                          key={it}
                          className={`flex items-center gap-2 rounded-md px-2 py-2 text-[12px] ${
                            on ? "bg-accent/15 text-fg" : "text-fg-2"
                          }`}
                        >
                          <span
                            className={`grid size-3.5 place-items-center rounded-xs ${
                              checked
                                ? "bg-accent text-white"
                                : "border border-white/20"
                            }`}
                          >
                            {checked && (
                              <CheckIcon size={9} strokeWidth={3.5} />
                            )}
                          </span>
                          {it}
                        </span>
                      )
                    })}
                  </div>
                ))}
                <span className="mt-auto flex items-center justify-center gap-1.5 rounded-md border border-dashed border-white/12 py-2 text-[11px] text-fg-3">
                  <Sparkles size={12} />
                  AI 再生成 3 条
                </span>
              </Panel>

              <Panel className="flex min-w-0 flex-1 flex-col gap-3 p-4">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold">
                    脚本 1 · 痛点暴击型
                  </span>
                  <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">
                    爆款相似度 94%
                  </span>
                  <span className="ml-auto text-[11px] text-fg-3">
                    总时长 21s
                  </span>
                </div>
                {BLOCKS.map((b) => (
                  <div
                    key={b.k}
                    className="rounded-md border border-white/6 bg-white/2 p-3"
                  >
                    <div className="mb-1.5 flex items-center gap-2 text-[11px]">
                      <span className={`size-1.5 rounded-full ${b.dot}`} />
                      <span className="font-semibold text-fg">{b.k}</span>
                      <span className="num ml-auto rounded-xs bg-white/6 px-1.5 py-0.5 text-fg-3">
                        {b.t}
                      </span>
                    </div>
                    <p className="text-[12px] leading-[1.6] text-fg-2">
                      {b.text}
                    </p>
                  </div>
                ))}
              </Panel>

              <Panel className="flex w-72 shrink-0 flex-col gap-3 p-3">
                <div className="flex items-center text-[12px]">
                  <span className="font-semibold text-fg-2">分镜预览</span>
                  <span className="ml-auto text-[11px] text-fg-3">
                    4 / 6 已生成
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BOARDS.map((src, i) => (
                    <div
                      key={i}
                      className="relative aspect-video overflow-hidden rounded-md bg-white/4"
                    >
                      {src ? (
                        <img
                          src={src}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover opacity-90"
                        />
                      ) : (
                        <div className="flex size-full animate-pulse flex-col justify-end gap-1.5 bg-linear-to-br from-accent/15 to-blue/10 p-2">
                          <Bar w="70%" className="bg-white/10" />
                          <Bar w="45%" />
                        </div>
                      )}
                      <span className="num absolute top-1 left-1 rounded-xs bg-black/60 px-1 text-[9px] font-semibold text-white">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-auto flex flex-col gap-2 rounded-md bg-white/3 p-3">
                  <Bar w="80%" />
                  <Bar w="60%" />
                  <Bar w="40%" />
                </div>
              </Panel>
            </div>

            {/* 时间轴 */}
            <div className="relative flex h-24 shrink-0 flex-col gap-2 border-t border-white/6 px-5 pt-2.5">
              <div className="num flex justify-between text-[10px] text-fg-3">
                {RULER.map((r) => (
                  <span key={r}>{r}</span>
                ))}
              </div>
              <div className="flex h-6 gap-1">
                {TRACK.map((t, i) => (
                  <span
                    key={i}
                    className={`rounded-xs ${t.c}`}
                    style={{ width: t.w }}
                  />
                ))}
              </div>
              <div className="flex h-6 items-center gap-0.5">
                {WAVE.map((h, i) => (
                  <span
                    key={i}
                    className="flex-1 rounded-full bg-white/15"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <span className="absolute top-2 bottom-2 left-[38%] w-px bg-accent-hover">
                <span className="absolute -top-0.5 left-1/2 size-2 -translate-x-1/2 rounded-full bg-accent-hover" />
              </span>
            </div>
          </div>
        </div>
      </Scaled>
    </Window>
  )
}

/* ------------------------------------------------------------------ */
/* 爆款拆解                                                            */
/* ------------------------------------------------------------------ */

const METRICS = [
  { k: "完播率", v: "68.2%", d: "+21%" },
  { k: "互动率", v: "12.4%", d: "+8.6%" },
  { k: "转化率", v: "5.1%", d: "+3.2%" },
]
const SEGMENTS = [
  {
    t: "0–3s",
    k: "钩子",
    c: "bg-accent/15 text-accent-hover",
    text: "痛点提问 · 制造悬念",
  },
  {
    t: "3–12s",
    k: "卖点",
    c: "bg-blue/15 text-blue",
    text: "场景演示 · 成分特写",
  },
  {
    t: "12–21s",
    k: "转化",
    c: "bg-pink/15 text-pink",
    text: "限时福利 · 引导下单",
  },
]
const CURVE =
  "M0 52 C 30 10, 60 14, 90 30 S 150 58, 190 34 S 250 6, 300 22 S 360 46, 400 18"

export function BreakdownShot() {
  return (
    <Window
      url="tovid.ai/toolbox/breakdown"
      label="爆款拆解界面示意：视频爆款指数、核心数据、情绪节奏曲线与分段结构"
    >
      <Scaled w={720} h={440}>
        <div className="flex size-full gap-4 p-5 text-fg">
          <div className="relative w-50 shrink-0 overflow-hidden rounded-lg bg-white/4">
            <img
              src={still(PHOTOS.a, 400, 720)}
              alt=""
              loading="lazy"
              className="size-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/30" />
            <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <TrendingUp size={12} className="text-success" />
              爆款指数 <span className="num">92</span>
            </span>
            <span className="absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md">
              <Play size={20} className="translate-x-px" />
            </span>
            <div className="absolute inset-x-3 bottom-3 flex flex-col gap-1.5">
              <span className="h-0.5 overflow-hidden rounded-full bg-white/25">
                <span className="block h-full w-1/3 bg-white" />
              </span>
              <span className="num text-[10px] text-white/80">
                00:07 / 00:21
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold">拉片报告</span>
              <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">
                已完成
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {METRICS.map((m) => (
                <Panel key={m.k} className="p-3">
                  <span className="text-[11px] text-fg-3">{m.k}</span>
                  <span className="num mt-1 block text-[20px] font-bold tracking-tight">
                    {m.v}
                  </span>
                  <span className="num text-[10px] font-medium text-success">
                    {m.d}
                  </span>
                </Panel>
              ))}
            </div>
            <Panel className="p-3">
              <span className="text-[11px] text-fg-3">情绪节奏曲线</span>
              <svg
                viewBox="0 0 400 64"
                className="mt-2 h-16 w-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="lp-curve" x1="0" x2="0" y1="0" y2="1">
                    <stop
                      offset="0"
                      stopColor="var(--accent)"
                      stopOpacity="0.35"
                    />
                    <stop
                      offset="1"
                      stopColor="var(--accent)"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                <path d={`${CURVE} L 400 64 L 0 64 Z`} fill="url(#lp-curve)" />
                <path
                  d={CURVE}
                  fill="none"
                  stroke="var(--accent-hover)"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </Panel>
            <div className="flex flex-col gap-1.5">
              {SEGMENTS.map((s) => (
                <div
                  key={s.k}
                  className="flex items-center gap-3 rounded-md bg-white/3 px-3 py-2 text-[12px]"
                >
                  <span className="num w-12 text-fg-3">{s.t}</span>
                  <span
                    className={`rounded-xs px-1.5 py-0.5 text-[10px] font-semibold ${s.c}`}
                  >
                    {s.k}
                  </span>
                  <span className="text-fg-2">{s.text}</span>
                </div>
              ))}
            </div>
            <span className="mt-auto flex items-center gap-1.5 self-start rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[11px] font-medium text-accent-hover">
              <Sparkles size={12} />
              已生成 12 条复刻提示词
            </span>
          </div>
        </div>
      </Scaled>
    </Window>
  )
}

/* ------------------------------------------------------------------ */
/* 智能复刻                                                            */
/* ------------------------------------------------------------------ */

const SWAPS = [
  { k: "商品", from: "旧款面霜", to: "新品精华" },
  { k: "场景", from: "室内梳妆台", to: "户外露营" },
  { k: "人物", from: "原片达人", to: "数字人小悠" },
]

function Clip({
  src,
  label,
  accent,
}: {
  src: string
  label: string
  accent?: boolean
}) {
  return (
    <div
      className={`relative aspect-video flex-1 overflow-hidden rounded-lg ${
        accent ? "ring-1 ring-accent/60" : "ring-1 ring-white/8"
      }`}
    >
      <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
      <span
        className={`absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium backdrop-blur-md ${
          accent ? "bg-accent/70 text-white" : "bg-black/50 text-white/85"
        }`}
      >
        {accent && <Sparkles size={11} />}
        {label}
      </span>
    </div>
  )
}

export function ReplicateShot() {
  return (
    <Window
      url="tovid.ai/smart-create/element"
      label="智能复刻界面示意：原片与 AI 复刻成片对比、元素替换与生成进度"
    >
      <Scaled w={720} h={440}>
        <div className="flex size-full flex-col gap-4 p-5 text-fg">
          <div className="flex items-center gap-3">
            <Clip src={still(PHOTOS.b, 640, 360)} label="原片" />
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-fg-2">
              <ArrowRight size={14} />
            </span>
            <Clip
              src={still(PHOTOS.c, 640, 360)}
              label="复刻成片 · AI 生成"
              accent
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SWAPS.map((s) => (
              <Panel key={s.k} className="p-3">
                <span className="text-[11px] text-fg-3">替换{s.k}</span>
                <div className="mt-1.5 flex items-center gap-1.5 text-[12px]">
                  <span className="text-fg-3 line-through decoration-white/20">
                    {s.from}
                  </span>
                  <ArrowRight size={11} className="text-fg-3" />
                  <span className="font-semibold text-fg">{s.to}</span>
                </div>
              </Panel>
            ))}
          </div>
          <Panel className="mt-auto flex flex-col gap-2.5 p-3.5">
            <div className="flex items-center text-[12px]">
              <span className="font-semibold">正在批量生成成片</span>
              <span className="num ml-auto font-semibold text-accent-hover">
                78%
              </span>
            </div>
            <span className="h-1.5 overflow-hidden rounded-full bg-white/8">
              <span className="block h-full w-[78%] rounded-full bg-linear-to-r from-accent to-blue" />
            </span>
            <span className="text-[11px] text-fg-3">
              共 12 条 · 已完成 9 条 · 预计 1 分钟
            </span>
          </Panel>
        </div>
      </Scaled>
    </Window>
  )
}
