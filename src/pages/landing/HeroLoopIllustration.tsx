import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Clapperboard,
  Lightbulb,
  Megaphone,
  MoreHorizontal,
  Package,
  type LucideIcon,
} from "@/aurora-kit";

const assetPathPrefix = `${import.meta.env.BASE_URL}assets`;
const showcaseDark = `${assetPathPrefix}/6f8dc.png`;
const showcaseLight = `${assetPathPrefix}/f7b3a.png`;

interface StageItem {
  step: string;
  title: string;
  sub: string;
  icon: LucideIcon;
  badgeCls: string;
  dotColor: string;
}

/** 左侧纵向排列的五个核心链路环节 */
const STAGES: StageItem[] = [
  {
    step: "01",
    title: "洞察选题",
    sub: "爆款拉片拆解",
    icon: Lightbulb,
    badgeCls: "bg-blue",
    dotColor: "var(--blue)",
  },
  {
    step: "02",
    title: "产品卖点",
    sub: "标准商品卖点卡",
    icon: Package,
    badgeCls: "bg-accent",
    dotColor: "var(--accent)",
  },
  {
    step: "03",
    title: "内容创作",
    sub: "多路径批量成片",
    icon: Clapperboard,
    badgeCls: "bg-success",
    dotColor: "var(--success)",
  },
  {
    step: "04",
    title: "投放运营",
    sub: "千川关联盯盘",
    icon: Megaphone,
    badgeCls: "bg-warning",
    dotColor: "var(--warning)",
  },
  {
    step: "05",
    title: "数据归因",
    sub: "ROI 复盘回流",
    icon: BarChart3,
    badgeCls: "bg-pink",
    dotColor: "var(--pink)",
  },
];

/**
 * 桌面端五条交织汇聚虚线曲线（viewBox 0 0 100 380）：
 * 左右两端对称留出 8% 视觉呼吸间距，起点对齐左侧 5 张卡片中心，交错汇聚进入右侧万象拓影统一工作台视窗。
 */
const DESKTOP_CURVES: string[] = [
  "M 8 34 C 50 34, 52 132, 92 132",
  "M 8 112 C 44 112, 54 92, 92 92",
  "M 8 190 C 48 190, 56 226, 92 226",
  "M 8 268 C 46 268, 54 298, 92 298",
  "M 8 346 C 48 346, 56 254, 92 254",
];

/**
 * 首屏右侧主视觉插图：
 * 参考图 1 立体分栏汇聚结构——左侧为微倾立体的 5 个全链路流程卡片，中间通过交织虚线曲线与箭头汇聚至右侧立体透视的万象拓影真实产品界面（图 2）。
 */
export default function HeroLoopIllustration({
  compact = false,
  isDark = true,
  wide = true,
}: {
  compact?: boolean;
  isDark?: boolean;
  wide?: boolean;
}) {
  const cardSurface = isDark
    ? "bg-surface-2 ring-1 ring-line-2"
    : "bg-surface ring-1 ring-line-2";
  const underDeck = isDark ? "bg-surface-3/70" : "bg-surface-2";
  const showcaseSrc = isDark ? showcaseDark : showcaseLight;

  /* 移动端 390px：上方五链路紧凑卡片 + 汇聚连线箭头 + 下方完整立体产品界面 */
  if (compact) {
    return (
      <div
        role="img"
        aria-label="洞察选题、产品卖点、内容创作、投放运营、数据归因五大流程汇聚至万象拓影电商带货Agent平台工作台"
        className="relative flex w-full flex-col items-center select-none"
      >
        <div className="grid w-full grid-cols-2 gap-2">
          {STAGES.map((st, idx) => {
            const Icon = st.icon;
            return (
              <div
                key={st.step}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 shadow-[var(--shadow-1)] ${cardSurface} ${
                  idx === STAGES.length - 1 ? "col-span-2" : ""
                }`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-sm text-white shadow-[var(--shadow-1)] ${st.badgeCls}`}
                >
                  <Icon size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-fg">
                    {st.title}
                  </span>
                  <span className="block truncate text-[11px] text-fg-3">
                    {st.sub}
                  </span>
                </span>
                <MoreHorizontal size={16} className="shrink-0 text-fg-3/60" />
              </div>
            );
          })}
        </div>

        {/* 纵向汇聚虚线与箭头 */}
        <div className="relative flex h-12 w-full items-center justify-center">
          <svg
            aria-hidden
            viewBox="0 0 280 48"
            className="absolute inset-0 size-full"
          >
            {[
              "M 44 4 C 44 26, 140 22, 140 44",
              "M 140 4 L 140 44",
              "M 236 4 C 236 26, 140 22, 140 44",
            ].map((d, idx) => (
              <g key={d}>
                <path
                  d={d}
                  fill="none"
                  style={{
                    stroke:
                      "color-mix(in srgb, var(--fg-3) 55%, var(--accent))",
                  }}
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
                <circle r={2.6} style={{ fill: STAGES[idx * 2].dotColor }}>
                  <animateMotion
                    dur="2.8s"
                    begin={`${idx * 0.4}s`}
                    repeatCount="indefinite"
                    path={d}
                  />
                </circle>
                <circle
                  r={2.3}
                  style={{ fill: STAGES[idx * 2].dotColor, opacity: 0.85 }}
                >
                  <animateMotion
                    dur="2.8s"
                    begin={`${idx * 0.4 + 1.4}s`}
                    repeatCount="indefinite"
                    path={d}
                  />
                </circle>
              </g>
            ))}
          </svg>
          <span className="relative z-10 grid size-7 place-items-center rounded-full bg-accent text-white shadow-[var(--shadow-glow)]">
            <ArrowDown size={16} />
          </span>
        </div>

        {/* 产品界面截图框 */}
        <div className="relative w-full">
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-3 -z-10 rounded-xl blur-xl"
            style={{
              background:
                "radial-gradient(closest-side, color-mix(in srgb, var(--blue) 26%, transparent), color-mix(in srgb, var(--accent) 18%, transparent) 60%, transparent)",
            }}
          />
          <div
            className={`rounded-xl p-1.5 shadow-[var(--shadow-3)] ${isDark ? "bg-surface-3/85 ring-1 ring-line-2" : "bg-surface ring-1 ring-line-2"}`}
          >
            <div className="aspect-[16/9.4] w-full overflow-hidden rounded-lg bg-bg ring-1 ring-line">
              <img
                src={showcaseSrc}
                alt="万象拓影 · 万象智作电商带货Agent平台界面"
                draggable={false}
                className="size-full object-cover object-left-top"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 桌面端 1440px：左 5 张立体流程卡片 + 中部交织汇聚虚线与箭头 + 右侧微倾立体产品工作台视窗 */
  return (
    <div
      role="img"
      aria-label="洞察选题、产品卖点、内容创作、投放运营、数据归因五大流程汇聚至万象拓影电商带货Agent平台工作台"
      className="relative flex w-full min-w-0 items-center justify-start gap-0 pt-0 pb-0 select-none"
    >
      {/* 右侧视窗背后的柔和蓝紫光晕 */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-4 right-0 bottom-4 left-[34%] -z-10 rounded-full blur-2xl"
        style={{
          background:
            "radial-gradient(ellipse at 52% 50%, color-mix(in srgb, var(--blue) 28%, transparent) 0%, color-mix(in srgb, var(--accent) 20%, transparent) 52%, transparent 80%)",
        }}
      />

      {/* 左栏：5 个微向内倾斜的立体流程卡片（以右侧边缘为旋转基点，与虚线左端保持恒定间距） */}
      <div
        className={`relative z-10 flex shrink-0 flex-col gap-3 ${wide ? "w-[174px]" : "w-[164px]"}`}
        style={{
          transform: "perspective(1000px) rotateY(11deg)",
          transformOrigin: "right center",
        }}
      >
        {STAGES.map((st) => {
          const Icon = st.icon;
          return (
            <div key={st.step} className="relative">
              {/* 卡片底部叠层厚度感 */}
              <span
                aria-hidden
                className={`pointer-events-none absolute right-2 -bottom-1 left-2 -z-10 h-3 rounded-md ${underDeck}`}
              />
              <div
                className={`relative isolate flex items-center gap-2.5 overflow-hidden rounded-md px-3 py-2.5 shadow-[var(--shadow-2)] transition-transform duration-200 hover:-translate-y-0.5 ${cardSurface}`}
                style={{
                  backgroundImage: `radial-gradient(95% 110% at 0% 0%, color-mix(in srgb, ${st.dotColor} 16%, transparent) 0%, transparent 72%)`,
                }}
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-sm text-white shadow-[var(--shadow-1)] ${st.badgeCls}`}
                >
                  <Icon size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] leading-tight font-bold text-fg">
                    {st.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] leading-tight text-fg-3">
                    {st.sub}
                  </span>
                </span>
                <MoreHorizontal size={16} className="shrink-0 text-fg-3/65" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 中栏：5 条交织虚线汇聚桥（两侧对称间距） + 中央主方向箭头 */}
      <div
        className={`relative z-0 shrink-0 self-stretch ${wide ? "w-[68px]" : "w-[54px]"}`}
      >
        <svg
          aria-hidden
          viewBox="0 0 100 380"
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          {DESKTOP_CURVES.map((d, idx) => (
            <g key={d}>
              <path
                d={d}
                fill="none"
                style={{
                  stroke: "color-mix(in srgb, var(--fg-3) 58%, var(--blue))",
                }}
                strokeWidth={1.75}
                strokeDasharray="5 5"
                strokeLinecap="round"
              />
              {/* 每条虚线上两个彩色光点错峰持续向右侧工作台流动 */}
              <circle r={3} style={{ fill: STAGES[idx].dotColor }}>
                <animateMotion
                  dur="3.6s"
                  begin={`${idx * 0.45}s`}
                  repeatCount="indefinite"
                  path={d}
                />
              </circle>
              <circle
                r={2.6}
                style={{ fill: STAGES[idx].dotColor, opacity: 0.85 }}
              >
                <animateMotion
                  dur="3.6s"
                  begin={`${idx * 0.45 + 1.8}s`}
                  repeatCount="indefinite"
                  path={d}
                />
              </circle>
            </g>
          ))}
        </svg>

        {/* 中央流向箭头（同图 1 蓝色引导箭头） */}
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-white shadow-[var(--shadow-glow)]"
        >
          <ArrowRight size={16} />
        </span>
      </div>

      {/* 右栏：立体微倾的万象拓影真实工作台视窗（以左侧边缘为旋转基点，与虚线右端保持与左侧完全一致的视觉距离） */}
      <div
        className="relative z-10 min-w-0 max-w-[540px] flex-1"
        style={{
          transform: "perspective(1150px) rotateY(-11deg) rotateX(1.5deg)",
          transformOrigin: "left center",
        }}
      >
        <div
          className={`w-full rounded-xl p-2 shadow-[var(--shadow-4)] backdrop-blur-md ${
            isDark
              ? "bg-surface-3/85 ring-1 ring-white/12"
              : "bg-surface/90 ring-1 ring-blue/20"
          }`}
        >
          <div className="aspect-[16/9.4] w-full overflow-hidden rounded-lg bg-bg ring-1 ring-line">
            <img
              src={showcaseSrc}
              alt="万象拓影 · 万象智作电商带货Agent平台界面"
              draggable={false}
              className="size-full object-cover object-left-top"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
