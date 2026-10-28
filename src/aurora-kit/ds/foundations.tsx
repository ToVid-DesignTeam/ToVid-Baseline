import { useState } from "react"
import {
  colorGroups,
  gradients,
  motion,
  radii,
  shadows,
  spacing,
  typeScale,
} from "./tokens"
import { Icon, Mono, Panel, Tag, copyText } from "./ui"
import { cols, nn, useCompact } from "./layout"
import { GlowMatrix } from "./glow"

/* ---------------- Overview ---------------- */
export function Overview() {
  const compact = useCompact()
  const principles = [
    {
      icon: "eye",
      title: "内容即主角",
      en: "Content first",
      text: "界面退居幕后，近黑的中性表面让 UI Kit、插画、3D 预览图成为页面上饱和度最高的元素。",
    },
    {
      icon: "sparkle",
      title: "唯一强调色",
      en: "One accent",
      text: "紫罗兰 #8261FF 只用于主行动、选中态和会员标识；紫→蓝渐变仅在品牌时刻出现。",
    },
    {
      icon: "grid",
      title: "高密度网格",
      en: "Dense grid",
      text: "4px 网格、紧凑卡片、12–13px 元信息，单屏展示尽可能多的资源，适合浏览与比较。",
    },
    {
      icon: "bolt",
      title: "克制的动效",
      en: "Quiet motion",
      text: "200ms ease-out 为默认节奏；悬停只做轻微抬升与描边提亮，从不打断浏览。",
    },
  ]
  const stats = [
    ["主题", "深色优先"],
    ["字族", "思源黑体"],
    ["间距单位", "4 px"],
    ["栅格", "24 列 · 16 px"],
    ["面板圆角", "16 px"],
    ["默认时长", "200 ms"],
    ["强调色", "#8261FF"],
    ["分隔方式", "层级优先"],
    ["滚动条", "默认隐藏"],
  ]
  return (
    <div className="g-sec">
      <div
        className="relative isolate overflow-hidden rounded-xl p-8 shadow-[var(--shadow-card)]"
        style={{ background: "var(--surface)" }}
      >
        {/* 背景渐变漂移：沿用动效规范 Aurora drift 的三色团 */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {[
            {
              c: "#8261FF",
              size: "55%",
              top: "-30%",
              left: "40%",
              anim: "aurora-a",
              dur: 18,
            },
            {
              c: "#3D7BFF",
              size: "45%",
              top: "20%",
              left: "65%",
              anim: "aurora-b",
              dur: 22,
            },
            {
              c: "#FF5FA2",
              size: "30%",
              top: "45%",
              left: "20%",
              anim: "aurora-c",
              dur: 26,
            },
          ].map((b) => (
            <span
              key={b.c}
              className="aurora-blob"
              style={{
                width: b.size,
                aspectRatio: "1",
                top: b.top,
                left: b.left,
                background: b.c,
                opacity: 0.4,
                animationName: b.anim,
                animationDuration: `${b.dur / 6}s`,
              }}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(100deg, var(--surface) 15%, color-mix(in srgb, var(--surface) 40%, transparent) 70%, color-mix(in srgb, var(--surface) 60%, transparent) 100%)",
            }}
          />
        </div>
        <Tag tone="accent">视觉基调</Tag>
        <h2 className="mt-3 max-w-2xl text-[40px] leading-[1.08] font-extrabold tracking-[-0.035em]">
          深色、柔和、带一点{" "}
          <span
            className="bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(90deg,#FF5FA2,#8261FF 50%,#3D7BFF)",
            }}
          >
            紫色的科技感
          </span>
        </h2>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-fg-2">
          Aurora UI 整体以近黑 <b className="text-fg">#0A0A0F</b> 为画布，以面板{" "}
          <b className="text-fg">#141420</b> → 悬停{" "}
          <b className="text-fg">#1A1A28</b> → 激活{" "}
          <b className="text-fg">#1F1F30</b>{" "}
          的表面亮度建立层级，区块以间距、圆角与柔和阴影分隔，细分割线只用于表格、长列表等内容密集处。布局基于
          24 列栅格与 4px
          间距单位；科技感来自紫→蓝渐变光晕与玻璃拟态浮层。紫罗兰是唯一强调色，强调色边框只出现在聚焦与选中态。
        </p>
        <div className="mt-6" style={{ ...cols(9, 3, compact), gap: 8 }}>
          {stats.map(([k, v]) => (
            <div
              key={k}
              className="rounded-sm bg-[var(--glass)] px-3 py-2 backdrop-blur-md"
            >
              <div className="text-[10px] font-semibold tracking-[0.06em] text-fg-3 uppercase">
                {k}
              </div>
              <div className="mt-0.5 text-[13px] font-semibold">{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="g-row" style={nn(6, 12, compact)}>
        {principles.map((p, i) => (
          <div
            key={p.title}
            className="group rounded-lg bg-surface p-4 transition-all duration-300 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[var(--shadow-3)]"
          >
            <div className="flex items-center justify-between">
              <div className="grid size-9 place-items-center rounded-sm bg-accent-soft text-accent transition-transform duration-300 group-hover:scale-110">
                <Icon name={p.icon} size={18} />
              </div>
              <span className="mono text-[11px] text-fg-3">0{i + 1}</span>
            </div>
            <div className="mt-4 text-[15px] font-semibold tracking-[-0.01em]">
              {p.title}
            </div>
            <div className="text-[11px] font-semibold tracking-[0.06em] text-fg-3 uppercase">
              {p.en}
            </div>
            <p className="mt-2 text-[12.5px] leading-[1.55] text-fg-2">
              {p.text}
            </p>
          </div>
        ))}
      </div>

      <div className="g-row" style={nn(8, 8, compact)}>
        <Panel title="信息密度" meta="高">
          <div className="space-y-2">
            {[
              ["卡片列数 @1440", "4–5"],
              ["卡片间距", "16–24px"],
              ["元信息字号", "12px"],
              ["导航高度", "64px"],
            ].map(([a, b]) => (
              <div key={a} className="flex justify-between text-[12.5px]">
                <span className="text-fg-2">{a}</span>
                <span className="mono text-fg">{b}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="科技感程度" meta="7 / 10">
          <div className="flex h-2 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full w-[70%] rounded-full"
              style={{ background: "linear-gradient(90deg,#8261FF,#3D7BFF)" }}
            />
          </div>
          <p className="mt-3 text-[12.5px] leading-[1.55] text-fg-2">
            来源：深色画布、渐变光晕、毛玻璃导航、几何图标。避免：霓虹描边、扫描线、过度发光。
          </p>
        </Panel>
        <Panel title="紫 / 蓝 色调运用" meta="80 : 20">
          <div className="flex h-8 overflow-hidden rounded-sm">
            <div className="flex w-[80%] items-center bg-[#8261FF] px-2 text-[11px] font-semibold text-white">
              紫罗兰 · 行动与品牌
            </div>
            <div className="flex w-[20%] items-center bg-[#3D7BFF] px-2 text-[11px] font-semibold text-white">
              蓝
            </div>
          </div>
          <p className="mt-3 text-[12.5px] leading-[1.55] text-fg-2">
            紫色承担所有交互语义；蓝色从不单独作为按钮色，只在渐变终点与信息提示中出现。
          </p>
        </Panel>
      </div>
    </div>
  )
}

/* ---------------- Colors ---------------- */
function SwatchTile({
  hex,
  name,
  use,
  token,
  dark,
}: {
  hex: string
  name: string
  use: string
  token: string
  dark: boolean
}) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => {
        copyText(hex)
        setCopied(true)
        setTimeout(() => setCopied(false), 1200)
      }}
      className="group text-left"
      title={`点击复制 ${hex}`}
    >
      <div
        className={`relative h-16 overflow-hidden rounded-md border transition-all duration-200 ease-[var(--ease-ui8)] group-hover:-translate-y-0.5 group-hover:shadow-[var(--shadow-3)] ${
          dark ? "border-white/10" : "border-black/10"
        }`}
        style={{ background: hex }}
      >
        <div className="absolute inset-0 grid place-items-center bg-black/35 opacity-0 backdrop-blur-[2px] transition-opacity duration-150 group-hover:opacity-100">
          <span className="flex items-center gap-1 rounded-xs bg-black/60 px-2 py-1 text-[11px] font-semibold text-white">
            <Icon name={copied ? "check" : "copy"} size={12} />
            {copied ? "已复制" : "复制 Hex"}
          </span>
        </div>
      </div>
      <div
        className={`mt-1.5 text-[12px] font-semibold ${
          dark ? "text-white" : "text-[#0E0E11]"
        }`}
      >
        {name}
      </div>
      <div
        className={`mono text-[11px] ${
          dark ? "text-[#A3A3AD]" : "text-[#5B5B66]"
        }`}
      >
        {hex}
      </div>
      <div
        className={`text-[11px] leading-snug ${
          dark ? "text-[#6C6C76]" : "text-[#8E8E99]"
        }`}
      >
        {use}
      </div>
      <div
        className={`mono mt-0.5 text-[10px] ${
          dark ? "text-[#6C6C76]" : "text-[#8E8E99]"
        }`}
      >
        {token}
      </div>
    </button>
  )
}

export function Colors() {
  const compact = useCompact()
  return (
    <div className="g-row" style={nn(12, 12, compact)}>
      {(["dark", "light"] as const).map((mode) => (
        <div
          key={mode}
          className="rounded-lg border p-4"
          style={{
            background: mode === "dark" ? "#0E0E11" : "#F6F6F8",
            borderColor: mode === "dark" ? "#2A2A31" : "#E4E4EA",
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <div
              className={`flex items-center gap-2 text-[13px] font-semibold ${
                mode === "dark" ? "text-white" : "text-[#0E0E11]"
              }`}
            >
              <Icon name={mode === "dark" ? "moon" : "sun"} size={14} />
              {mode === "dark" ? "深色主题 · Dark (默认)" : "浅色主题 · Light"}
            </div>
            <span
              className={`mono text-[11px] ${
                mode === "dark" ? "text-[#6C6C76]" : "text-[#8E8E99]"
              }`}
            >
              [data-theme="{mode}"]
            </span>
          </div>
          <div className="space-y-4">
            {colorGroups.map((g) => (
              <div key={g.group}>
                <div
                  className={`mb-2 text-[10px] font-semibold tracking-[0.06em] uppercase ${
                    mode === "dark" ? "text-[#6C6C76]" : "text-[#8E8E99]"
                  }`}
                >
                  {g.group}
                </div>
                <div className="grid grid-cols-5 gap-3">
                  {g.items.map((s) => (
                    <SwatchTile
                      key={s.token}
                      hex={mode === "dark" ? s.dark : s.light}
                      name={s.name}
                      use={s.use}
                      token={s.token}
                      dark={mode === "dark"}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------------- Typography ---------------- */
export function Typography() {
  const compact = useCompact()
  const [sample, setSample] = useState("精选优质设计资源 Design")
  return (
    <div className="g-sec">
      <div className="g-row" style={nn(8, 8, compact)}>
        <Panel title="字族 · Primary" meta="界面 / 标题">
          <div className="text-[36px] leading-none font-bold tracking-[-0.03em]">
            思源黑体
          </div>
          <div className="mt-2 text-[12px] text-fg-2">
            Source Han Sans SC · 400 – 900
          </div>
          <div className="mono mt-1 text-[11px] text-fg-3">
            'Noto Sans SC', 'Source Han Sans SC', sans-serif
          </div>
        </Panel>
        <Panel title="字族 · Mono" meta="代码 / 令牌">
          <div className="mono text-[34px] leading-none font-medium">
            Aa 0x8261
          </div>
          <div className="mt-2 text-[12px] text-fg-2">400 · 500</div>
          <div className="mono mt-1 text-[11px] text-fg-3">
            'JetBrains Mono', monospace
          </div>
        </Panel>
        <Panel title="字族 · Numeric" meta="数据 / 数字">
          <div className="num text-[40px] leading-none font-bold">
            1,280.64<span className="ml-1 text-[20px] text-fg-2">%</span>
          </div>
          <div className="mt-2 text-[12px] text-fg-2">D-DIN PRO · 400 – 700 · 仅用于凸显数字</div>
          <div className="mono mt-1 text-[11px] text-fg-3">
            .num → 'D-DIN PRO', 'Barlow', sans-serif
          </div>
        </Panel>
        <Panel title="规则" meta="规范">
          <ul className="space-y-1.5 text-[12.5px] text-fg-2">
            <li>• 字号 ≥ 20px 使用负字距 (-0.015 ~ -0.035em)</li>
            <li>• 正文默认 500，避免 400 在深色背景发虚</li>
            <li>• 大写标签 11px / 600 / +0.06em</li>
            <li>• 中英文统一使用思源黑体，回退 PingFang SC</li>
            <li>• 指标、金额、百分比等凸显数字使用 D-DIN PRO（.num），正文中的数字仍用思源黑体</li>
          </ul>
        </Panel>
      </div>
      <Panel
        title="字阶 · Type Scale"
        meta={
          <input
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            className="mono w-56 rounded-sm bg-surface-2 px-2 py-1 text-[11px] text-fg outline-none focus:border-accent"
            placeholder="输入预览文字"
          />
        }
        pad={false}
      >
        <div className="divide-y divide-line">
          {typeScale.map((t) => (
            <div
              key={t.px}
              className="grid grid-cols-[88px_1fr_auto] items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2"
            >
              <div>
                <div className="text-[12px] font-semibold">{t.name}</div>
                <div className="mono text-[11px] text-accent">{t.px}px</div>
              </div>
              <div
                className="truncate"
                style={{
                  fontSize: t.px,
                  fontWeight: t.weight,
                  lineHeight: t.lh,
                  letterSpacing: t.ls,
                  textTransform:
                    t.name === "Overline" ? "uppercase" : undefined,
                }}
              >
                {sample || "精选优质设计资源 Design"}
              </div>
              <div className="grid grid-cols-[repeat(3,auto)] gap-x-3 text-right">
                <Mono>W {t.weight}</Mono>
                <Mono>LH {t.lh}</Mono>
                <Mono>LS {t.ls}</Mono>
                <div className="col-span-3 text-[11px] text-fg-2">{t.use}</div>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

/* ---------------- Spacing ---------------- */
export function Spacing() {
  const compact = useCompact()
  const [hover, setHover] = useState<number | null>(null)
  return (
    <div className="g-sec">
      <Panel title="间距阶梯" meta="基础单位 = 4px">
        <div className="flex items-end gap-3 overflow-x-auto pb-1">
          {spacing.map((s) => (
            <div
              key={s}
              className="flex shrink-0 flex-col items-center gap-2"
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(null)}
            >
              <div
                className={`rounded-[3px] transition-all duration-200 ${
                  hover === s ? "bg-accent" : "bg-accent/40"
                }`}
                style={{ width: s, height: s }}
              />
              <div className="mono text-[11px] font-medium">{s}</div>
              <div className="mono text-[10px] text-fg-3">{s / 4}u</div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="g-row" style={nn(12, 12, compact)}>
        <Panel title="水平条形对照" pad={false}>
          <div className="space-y-1 p-2">
            {spacing.map((s) => (
              <div
                key={s}
                className={`flex items-center gap-3 rounded-sm px-2 py-1.5 transition-colors duration-150 ${
                  hover === s ? "bg-surface-2" : ""
                }`}
                onMouseEnter={() => setHover(s)}
                onMouseLeave={() => setHover(null)}
              >
                <span className="mono w-14 text-[11px] text-fg-2">
                  space-{s / 4}
                </span>
                <div
                  className="h-3 rounded-xs bg-gradient-to-r from-[#8261FF] to-[#3D7BFF]"
                  style={{ width: s * 3 }}
                />
                <span className="mono ml-auto text-[11px]">{s}px</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="使用示例 · 资源卡片内部">
          <div className="relative mx-auto w-64 rounded-md bg-surface-2 p-3 shadow-[var(--shadow-card)]">
            <span className="mono absolute -top-2 left-3 rounded-xs bg-accent-soft px-1 text-[10px] text-accent">
              内边距 12
            </span>
            <div
              className="h-32 rounded-md"
              style={{ background: "linear-gradient(135deg,#8261FF,#3D7BFF)" }}
            />
            <div className="relative mt-3">
              <span className="mono absolute -top-3 right-0 text-[10px] text-accent">
                间距 12
              </span>
              <div className="h-3 w-40 rounded-xs bg-surface-3" />
              <div className="mt-2 h-2.5 w-24 rounded-xs bg-surface-3" />
              <span className="mono absolute top-3 right-0 text-[10px] text-accent">
                间距 8
              </span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
            {[
              ["组件内", "4 · 8 · 12"],
              ["组件间", "16 · 20 · 24"],
              ["区块间", "32 – 80"],
            ].map(([a, b]) => (
              <div key={a} className="rounded-sm bg-surface-2 py-2">
                <div className="text-fg-3">{a}</div>
                <div className="mono mt-0.5 font-medium">{b}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* ---------------- Radius ---------------- */
export function Radius() {
  const compact = useCompact()
  return (
    <div className="g-sec">
      <div className="g-row" style={nn(4, 6, compact)}>
        {radii.map((r) => (
          <button
            key={r.name}
            onClick={() =>
              copyText(`border-radius: ${r.v === 999 ? "999px" : r.v + "px"};`)
            }
            className="group rounded-lg bg-surface p-3 text-left transition-colors hover:border-line-2"
          >
            <div className="grid h-24 place-items-center rounded-md bg-surface-2">
              <div
                className="size-16 border-2 border-accent bg-accent-soft transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-110"
                style={{ borderRadius: r.v }}
              />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-[13px] font-semibold">{r.name}</span>
              <span className="mono text-[11px] text-accent">
                {r.v === 999 ? "999" : r.v}px
              </span>
            </div>
            <div className="text-[11px] text-fg-2">{r.use}</div>
          </button>
        ))}
      </div>
      <Panel title="组件映射">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-xs bg-pink px-1.5 py-0.5 text-[10px] font-bold text-white">
            新品 · 4
          </span>
          <span className="rounded-xs bg-surface-3 px-2.5 py-1 text-[12px] font-medium">
            标签 · 4
          </span>
          <button className="h-8 rounded-xs bg-surface-3 px-3 text-[12px] font-semibold">
            小按钮 · 4
          </button>
          <button className="h-10 rounded-sm bg-accent px-4 text-[13px] font-semibold text-white">
            按钮 · 8
          </button>
          <div className="flex h-10 w-48 items-center rounded-sm border border-line-2 bg-surface-2 px-3 text-[13px] text-fg-3">
            输入框 · 8
          </div>
          <div className="grid h-16 w-28 place-items-center rounded-md bg-surface-2 text-[12px]">
            卡片 · 12
          </div>
          <div className="grid h-16 w-28 place-items-center rounded-lg bg-surface-2 text-[12px]">
            弹窗 · 16
          </div>
          <div className="grid h-16 w-32 place-items-center rounded-xl bg-surface-2 text-[12px]">
            Hero · 20
          </div>
          <div className="flex h-10 items-center gap-1 rounded-full bg-surface-2 p-1 text-[12px]">
            <span className="rounded-full bg-surface-3 px-3 py-1.5 font-semibold">
              导航
            </span>
            <span className="px-3 text-fg-2">胶囊 · 999</span>
          </div>
        </div>
      </Panel>
    </div>
  )
}

/* ---------------- Shadows ---------------- */
export function Shadows() {
  const compact = useCompact()
  const [lift, setLift] = useState(false)
  return (
    <div className="g-sec">
      <div className="rounded-xl bg-bg p-6" style={cols(6, 3, compact)}>
        {shadows.map((s) => (
          <button
            key={s.name}
            onClick={() =>
              copyText(
                `box-shadow: ${getComputedStyle(document.documentElement).getPropertyValue(s.css.slice(4, -1)) || s.css};`,
              )
            }
            className="group text-left"
          >
            <div
              className="grid h-28 place-items-center rounded-md bg-surface transition-all duration-300 ease-[var(--ease-ui8)] group-hover:-translate-y-1"
              style={{ boxShadow: s.css }}
            >
              <span className="text-[12px] font-semibold">{s.name}</span>
            </div>
            <div className="mono mt-2 text-[10.5px] text-accent">{s.css}</div>
            <div className="text-[11px] text-fg-2">{s.use}</div>
          </button>
        ))}
      </div>
      <div className="g-row" style={nn(12, 12, compact)}>
        <Panel title="悬停抬升" meta="translateY(-4px) + Level 3 · 300ms">
          <div className="grid h-44 place-items-center rounded-xl bg-bg">
            <div
              onMouseEnter={() => setLift(true)}
              onMouseLeave={() => setLift(false)}
              className="w-52 rounded-md border bg-surface p-3 transition-all duration-300 ease-[var(--ease-ui8)]"
              style={{
                transform: lift ? "translateY(-4px)" : "none",
                boxShadow: lift ? "var(--shadow-3)" : "none",
                borderColor: lift ? "var(--line-2)" : "var(--line)",
              }}
            >
              <div
                className="h-16 rounded-sm"
                style={{
                  background: "linear-gradient(135deg,#8261FF,#3D7BFF)",
                }}
              />
              <div className="mt-2 text-[12px] font-semibold">悬停我</div>
              <div className="text-[11px] text-fg-2">
                {lift ? "悬停 · 抬升" : "静止 · 平铺"}
              </div>
            </div>
          </div>
        </Panel>
        <Panel title="玻璃拟态 · Glass" meta="模糊 20 · 背景 62% · 1px 描边">
          <div
            className="relative grid h-44 place-items-center overflow-hidden rounded-xl"
            style={{ background: "#0E0E11" }}
          >
            <div className="absolute -top-6 left-10 size-28 rounded-full bg-[#8261FF] blur-xl" />
            <div className="absolute right-10 -bottom-8 size-28 rounded-full bg-[#3D7BFF] blur-xl" />
            <div className="absolute top-12 right-28 size-14 rounded-full bg-[#FF5FA2] blur-lg" />
            <div
              className="relative w-60 rounded-lg p-[1px]"
              style={{
                background:
                  "linear-gradient(135deg,rgba(255,255,255,.22),rgba(255,255,255,.03))",
              }}
            >
              <div
                className="rounded-lg px-4 py-3 backdrop-blur-xl"
                style={{ background: "rgba(22,22,26,.55)" }}
              >
                <div className="text-[13px] font-semibold text-white">
                  全站会员通行证
                </div>
                <div className="text-[11px] text-white/60">
                  backdrop-filter: blur(20px)
                </div>
                <div className="mt-2 flex gap-1">
                  <Tag tone="accent">专业版</Tag>
                  <Tag>玻璃</Tag>
                </div>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* ---------------- Gradients ---------------- */
export function Gradients() {
  const compact = useCompact()
  const [copied, setCopied] = useState<string | null>(null)
  return (
    <div className="g-sec">
      <div className="g-row" style={nn(6, 12, compact)}>
        {gradients.map((g) => (
          <button
            key={g.name}
            onClick={() => {
              copyText(`background: ${g.css};`, "已复制 CSS")
              setCopied(g.name)
              setTimeout(() => setCopied(null), 1200)
            }}
            className="group overflow-hidden rounded-md bg-surface text-left transition-all duration-300 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-3)]"
          >
            <div className="relative h-28" style={{ background: g.css }}>
              <span className="absolute top-2 right-2 flex items-center gap-1 rounded-xs bg-black/50 px-1.5 py-1 text-[10px] font-semibold text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                <Icon name={copied === g.name ? "check" : "copy"} size={11} />
                {copied === g.name ? "已复制" : "复制 CSS"}
              </span>
              <span className="mono absolute bottom-2 left-2 rounded-xs bg-black/40 px-1.5 py-0.5 text-[10px] text-white">
                {g.angle}
              </span>
            </div>
            <div className="p-3">
              <div className="text-[13px] font-semibold">{g.name}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {g.stops.map((c) => (
                  <span
                    key={c}
                    className="mono flex items-center gap-1 rounded-xs bg-surface-2 px-1 py-0.5 text-[10px] text-fg-2"
                  >
                    <i
                      className="size-2 rounded-full"
                      style={{ background: c }}
                    />
                    {c}
                  </span>
                ))}
              </div>
              <div className="mt-1.5 text-[11px] text-fg-3">{g.use}</div>
            </div>
          </button>
        ))}
      </div>
      <div className="g-row" style={nn(8, 8, compact)}>
        <Panel title="文字渐变" meta="background-clip: text">
          <button
            onClick={() =>
              copyText(
                "background: linear-gradient(90deg,#FF5FA2,#8261FF 50%,#3D7BFF); -webkit-background-clip: text; color: transparent;",
                "已复制 CSS",
              )
            }
            className="text-left"
          >
            <div
              className="bg-clip-text text-[34px] leading-tight font-extrabold tracking-[-0.03em] text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(90deg,#FF5FA2,#8261FF 50%,#3D7BFF)",
              }}
            >
              更快地设计。
            </div>
            <div className="mt-1 text-[11px] text-fg-3">
              点击复制 · 仅用于 Hero 与会员标题
            </div>
          </button>
        </Panel>
        <Panel title="按钮渐变" meta="180° + 内高光">
          <div className="flex gap-2">
            <button
              className="h-10 rounded-sm px-5 text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25)] transition-all duration-200 hover:shadow-[var(--shadow-glow)] active:scale-[.97]"
              style={{ background: "linear-gradient(180deg,#9479FF,#7650FF)" }}
            >
              开通全站会员
            </button>
            <button
              className="h-10 rounded-sm px-5 text-[13px] font-semibold text-white transition-all duration-200 hover:brightness-110 active:scale-[.97]"
              style={{ background: "linear-gradient(135deg,#8261FF,#3D7BFF)" }}
            >
              升级
            </button>
          </div>
        </Panel>
        <Panel title="渐变描边" meta="1px 内边距遮罩">
          <div
            className="rounded-lg p-[1px]"
            style={{
              background: "linear-gradient(135deg,#FF5FA2,#8261FF,#3D7BFF)",
            }}
          >
            <div className="rounded-[15px] bg-surface px-4 py-3">
              <div className="text-[13px] font-semibold">精选商品</div>
              <div className="text-[11px] text-fg-2">
                用于精选 / 会员专享卡片
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* ---------------- Motion ---------------- */
function Curve({ ease }: { ease: string }) {
  const m = ease.match(/[\d.-]+/g)?.map(Number) ?? [0.25, 0.8, 0.25, 1]
  const [x1, y1, x2, y2] = m
  const s = 40
  return (
    <svg
      width={s}
      height={s}
      viewBox="-2 -12 44 64"
      className="overflow-visible"
    >
      <path
        d={`M0 40 C ${x1 * 40} ${40 - y1 * 40}, ${x2 * 40} ${40 - y2 * 40}, 40 0`}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <path d="M0 40 L40 0" stroke="var(--line-2)" strokeDasharray="2 3" />
    </svg>
  )
}

/* Reconstructed from ui8.net visual language (site blocks automated fetching) */
const auroraCss = `.aurora { position: relative; overflow: hidden; background: #0E0E11; }
.aurora-blob { position: absolute; border-radius: 9999px; filter: blur(60px); opacity: .45;
  animation: aurora-a 18s cubic-bezier(.45,0,.55,1) infinite; }
/* 色团：#8261FF 18s · #3D7BFF 22s · #FF5FA2 26s（不同路径） */`
const borderCss = `@property --angle { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
@keyframes border-spin { to { --angle: 360deg; } }
.sweep { padding: 1px; border-radius: 8px;
  background: conic-gradient(from var(--angle), transparent, #8261FF 60deg, #3D7BFF 120deg, #FF5FA2 180deg, transparent 240deg), #393941;
  animation: border-spin 4s linear infinite; }
.sweep:focus-within { animation-duration: 1.6s; box-shadow: 0 0 0 4px rgba(130,97,255,.18); }`

function RunToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return (
    <button
      onClick={() => set(!on)}
      className="flex h-6 items-center gap-1 rounded-xs bg-surface-3 px-2 text-[10.5px] font-semibold text-fg-2 transition-colors hover:text-fg"
    >
      <span
        className={`size-1.5 rounded-full ${on ? "bg-success" : "bg-fg-3"}`}
      />
      {on ? "运行中" : "已暂停"}
    </button>
  )
}

function SpecGrid({ rows }: { rows: [string, string][] }) {
  return (
    <div className="grid grid-cols-3 gap-2 text-[11px]">
      {rows.map(([a, b]) => (
        <div key={a} className="rounded-sm bg-surface-2 px-2 py-1.5">
          <div className="text-fg-3">{a}</div>
          <div className="mono">{b}</div>
        </div>
      ))}
    </div>
  )
}

function AuroraDrift() {
  const [on, setOn] = useState(true)
  const [speed, setSpeed] = useState(1)
  const blobs = [
    {
      c: "#8261FF",
      size: "55%",
      top: "-20%",
      left: "5%",
      anim: "aurora-a",
      dur: 18,
    },
    {
      c: "#3D7BFF",
      size: "45%",
      top: "10%",
      left: "50%",
      anim: "aurora-b",
      dur: 22,
    },
    {
      c: "#FF5FA2",
      size: "30%",
      top: "40%",
      left: "25%",
      anim: "aurora-c",
      dur: 26,
    },
  ]
  return (
    <Panel
      title="背景渐变漂移 · Aurora drift"
      meta={<RunToggle on={on} set={setOn} />}
      pad={false}
    >
      <div
        className={`relative h-56 overflow-hidden ${on ? "" : "aurora-paused"}`}
        style={{ background: "#0E0E11" }}
      >
        {blobs.map((b) => (
          <span
            key={b.c}
            className="aurora-blob"
            style={{
              width: b.size,
              aspectRatio: "1",
              top: b.top,
              left: b.left,
              background: b.c,
              opacity: 0.45,
              animationName: b.anim,
              animationDuration: `${b.dur / speed}s`,
            }}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(14,14,17,.7) 0%, rgba(14,14,17,.2) 55%, rgba(14,14,17,.7) 100%)",
          }}
        />
        <div className="relative flex h-full flex-col justify-end p-5 text-white">
          <Tag tone="accent">通用背景</Tag>
          <div className="mt-2 text-[22px] leading-tight font-bold tracking-[-0.02em]">
            发现上万款精选设计资源
          </div>
          <div className="mt-1 text-[12.5px] text-white/60">
            适用于 Hero 区块、会员横幅、底栏、空状态等大面积深色区域
          </div>
        </div>
      </div>
      <div className="space-y-2 border-t border-line p-4">
        <SpecGrid
          rows={[
            ["时长", `${(18 / speed).toFixed(0)}–${(26 / speed).toFixed(0)}s`],
            ["缓动", "ease-in-out"],
            ["循环", "infinite"],
          ]}
        />
        <p className="text-[11.5px] leading-relaxed text-fg-2">
          三个模糊色团（紫 / 蓝 / 粉，blur 60px，透明度
          45%）以互不相同的周期沿不同路径位移、缩放，周期错开让画面不出现明显重复；上层叠加深色遮罩保证文字对比度。
        </p>
        <div className="flex items-center gap-2 text-[11px] text-fg-3">
          演示倍速
          {[1, 3, 6].map((v) => (
            <button
              key={v}
              onClick={() => setSpeed(v)}
              className={`mono rounded-xs px-1.5 py-0.5 ${
                speed === v ? "bg-accent text-white" : "bg-surface-3 text-fg-2"
              }`}
            >
              {v}×
            </button>
          ))}
          <button
            onClick={() => copyText(auroraCss, "已复制 CSS")}
            className="ml-auto flex items-center gap-1 text-accent hover:underline"
          >
            <Icon name="copy" size={12} />
            复制 CSS
          </button>
        </div>
      </div>
    </Panel>
  )
}

function BorderSweep() {
  const [on, setOn] = useState(true)
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  return (
    <Panel
      title="描边流光 · Border sweep"
      meta={<RunToggle on={on} set={setOn} />}
      pad={false}
    >
      <div
        className="grid h-56 place-items-center px-6"
        style={{
          background:
            "radial-gradient(70% 90% at 50% 0%, rgba(130,97,255,.16), transparent 70%), var(--bg)",
        }}
      >
        <div className="w-full max-w-sm">
          <div className="text-[15px] font-bold tracking-[-0.01em]">
            订阅更新
          </div>
          <div className="mb-3 text-[12px] text-fg-2">
            每周精选新资源与独家折扣，随时可退订
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (email.includes("@")) setSent(true)
            }}
            className={`spin-border ${on ? "" : "is-paused"}`}
          >
            <div className="flex h-11 items-center gap-2 rounded-[7px] bg-surface pr-1 pl-3">
              <input
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setSent(false)
                }}
                placeholder="输入你的邮箱地址"
                className="flex-1 bg-transparent text-[13px] font-medium text-fg outline-none placeholder:text-fg-3"
              />
              <button className="flex h-9 items-center gap-1 rounded-xs bg-accent px-3 text-[12px] font-semibold text-white transition-all duration-200 hover:bg-accent-hover active:scale-95">
                {sent && <Icon name="check" size={13} stroke={2.6} />}
                {sent ? "已订阅" : "订阅"}
              </button>
            </div>
          </form>
          <div className="mt-2 text-[11px] text-fg-3">
            同样适用于搜索框、精选卡片、会员按钮等需要吸引注意的元素
          </div>
        </div>
      </div>
      <div className="space-y-2 border-t border-line p-4">
        <SpecGrid
          rows={[
            ["默认", "4s / 圈"],
            ["聚焦", "1.6s + 光环"],
            ["缓动", "linear"],
          ]}
        />
        <p className="text-[11.5px] leading-relaxed text-fg-2">
          1px 描边由紫→蓝→粉的锥形渐变组成，通过{" "}
          <span className="mono">@property</span>{" "}
          注册的角度变量匀速旋转，形成沿边框流动的光带；聚焦后转速加快，并出现
          4px 紫色柔光环。
        </p>
        <div className="flex items-center gap-2 text-[11px] text-fg-3">
          点击输入框体验聚焦加速
          <button
            onClick={() => copyText(borderCss, "已复制 CSS")}
            className="ml-auto flex items-center gap-1 text-accent hover:underline"
          >
            <Icon name="copy" size={12} />
            复制 CSS
          </button>
        </div>
      </div>
    </Panel>
  )
}

export function Motion() {
  const compact = useCompact()
  const [run, setRun] = useState<Record<string, boolean>>({})
  const [liked, setLiked] = useState(false)
  const [likeKey, setLikeKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState(0)
  const [pressed, setPressed] = useState(false)
  const views = ["UI 套件", "插画", "3D 素材"]

  return (
    <div className="g-sec">
      <Panel title="时长与缓动 · 点击轨道播放" pad={false}>
        <div className="divide-y divide-line">
          {motion.map((m) => (
            <button
              key={m.name}
              onClick={() => setRun((r) => ({ ...r, [m.name]: !r[m.name] }))}
              className="grid w-full grid-cols-[120px_48px_1fr_auto] items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-surface-2"
            >
              <div>
                <div className="text-[13px] font-semibold">{m.name}</div>
                <div className="mono text-[11px] text-accent">{m.ms}ms</div>
              </div>
              <Curve ease={m.ease} />
              <div className="relative h-8 rounded-sm bg-surface-2">
                <div
                  className="absolute top-1 size-6 rounded-xs bg-accent shadow-[var(--shadow-glow)]"
                  style={{
                    left: run[m.name] ? "calc(100% - 28px)" : "4px",
                    transition: `left ${m.ms * 2.5}ms ${m.ease}`,
                  }}
                />
              </div>
              <div className="text-right">
                <div className="mono text-[10.5px] text-fg-3">{m.ease}</div>
                <div className="text-[11px] text-fg-2">{m.use}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="border-t border-line px-4 py-2 text-[11px] text-fg-3">
          演示轨道放慢 2.5× 以便观察曲线形态
        </div>
      </Panel>

      <div className="g-row" style={nn(6, 12, compact)}>
        <Panel title="悬停 · Hover" meta="200ms ease-ui8">
          <div className="grid h-32 place-items-center">
            <div className="group w-36 cursor-pointer rounded-md bg-surface-2 p-2 transition-all duration-200 ease-[var(--ease-ui8)] hover:-translate-y-1 hover:border-accent/60 hover:shadow-[var(--shadow-glow)]">
              <div
                className="h-12 rounded-sm transition-transform duration-300 group-hover:scale-[1.03]"
                style={{
                  background: "linear-gradient(135deg,#8261FF,#3D7BFF)",
                }}
              />
              <div className="mt-1.5 text-[11px] font-semibold">悬停我</div>
            </div>
          </div>
        </Panel>
        <Panel title="点击 · Press" meta="100ms · scale .96">
          <div className="grid h-32 place-items-center gap-2">
            <button
              onPointerDown={() => setPressed(true)}
              onPointerUp={() => setPressed(false)}
              onPointerLeave={() => setPressed(false)}
              className="h-10 rounded-sm bg-accent px-5 text-[13px] font-semibold text-white transition-transform duration-100"
              style={{ transform: pressed ? "scale(.96)" : "scale(1)" }}
            >
              按住我
            </button>
            <button
              onClick={() => {
                setLiked((l) => !l)
                setLikeKey((k) => k + 1)
              }}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                liked ? "bg-pink/15 text-pink" : "bg-surface-2 text-fg-2"
              }`}
            >
              <span
                key={likeKey}
                style={{
                  animation: likeKey
                    ? "pop .4s cubic-bezier(.34,1.56,.64,1)"
                    : undefined,
                }}
              >
                <Icon
                  name="heart"
                  size={14}
                  className={liked ? "fill-current" : ""}
                />
              </span>
              {liked ? 129 : 128}
            </button>
          </div>
        </Panel>
        <Panel title="加载 · Loading" meta="spin 700ms linear">
          <div className="grid h-32 place-items-center">
            <div className="flex items-center gap-4">
              <span
                className="size-5 rounded-full border-2 border-accent/25 border-t-accent"
                style={{ animation: "spin .7s linear infinite" }}
              />
              <span className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <i
                    key={i}
                    className="size-1.5 rounded-full bg-accent"
                    style={{
                      animation: `dots 1.2s ${i * 0.16}s infinite ease-in-out`,
                    }}
                  />
                ))}
              </span>
            </div>
            <button
              onClick={() => {
                setLoading(true)
                setTimeout(() => setLoading(false), 1800)
              }}
              className="flex h-9 min-w-28 items-center justify-center gap-2 rounded-sm bg-surface-3 px-4 text-[12px] font-semibold transition-colors hover:bg-line-2"
            >
              {loading ? (
                <span
                  className="size-3.5 rounded-full border-2 border-fg/25 border-t-fg"
                  style={{ animation: "spin .7s linear infinite" }}
                />
              ) : (
                <Icon name="download" size={14} />
              )}
              {loading ? "下载中" : "下载"}
            </button>
          </div>
        </Panel>
        <Panel title="页面切换 · Page" meta="320ms fade-up 8px">
          <div className="flex gap-1 rounded-full bg-surface-2 p-1">
            {views.map((v, i) => (
              <button
                key={v}
                onClick={() => setView(i)}
                className={`flex-1 rounded-full py-1 text-[11px] font-semibold transition-colors duration-200 ${
                  view === i
                    ? "bg-surface-3 text-fg"
                    : "text-fg-3 hover:text-fg-2"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <div
            key={view}
            className="anim-fade-up mt-2 grid grid-cols-3 gap-1.5"
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-9 rounded-xs"
                style={{
                  background: [
                    "linear-gradient(135deg,#8261FF,#3D7BFF)",
                    "linear-gradient(120deg,#FFB547,#FF5FA2)",
                    "linear-gradient(135deg,#2FC77E,#3D7BFF)",
                  ][view],
                  opacity: 1 - i * 0.12,
                  animationDelay: `${i * 30}ms`,
                }}
              />
            ))}
          </div>
        </Panel>
      </div>

      <div className="g-row" style={nn(12, 12, compact)}>
        <AuroraDrift />
        <BorderSweep />
      </div>

      <Panel title="骨架屏 · Skeleton" meta="shimmer 1.4s linear">
        <div style={cols(4, 2, compact)}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <div className="skeleton h-24 rounded-md" />
              <div className="skeleton mt-2 h-3 w-3/4 rounded-xs" />
              <div className="skeleton mt-1.5 h-2.5 w-1/2 rounded-xs" />
            </div>
          ))}
        </div>
      </Panel>
      <GlowMatrix />
    </div>
  )
}
