import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BarChart3,
  Btn,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  Cpu,
  Database,
  Globe,
  GlowGrid,
  GlowLayers,
  Layers,
  Mic,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "@/aurora-kit";
import { navigate } from "@/app/router";
import enterpriseQr from "@/assets/landing/enterprise-qr.png";
import BrandLogo from "@/components/BrandLogo";
import AuroraCard, { type AuroraCardVariant } from "./AuroraCard";
import HeroLoopIllustration from "./HeroLoopIllustration";
import {
  CLOSED_LOOP_STEPS,
  CORE_METRICS,
  DATA_ASSETS,
  FOOTER_GROUPS,
  PRODUCT_MODULES,
  SYSTEM_PILLARS,
  type DataAssetItem,
  type NavAnchor,
  type SystemPillar,
} from "./data";
import type { Viewport } from "./hooks";

const assetPathPrefix = `${import.meta.env.BASE_URL}assets`;
const imgTidakTidur = `${assetPathPrefix}/f33db.png`;
const imgCaseStudyPhoto = `${assetPathPrefix}/41117.png`;
const imgCaseStudyMask = `${assetPathPrefix}/55b7b.svg`;

interface ActionHandlers {
  onLogin: () => void;
  onScrollTo: (id: NavAnchor["id"]) => void;
}

/** 统一的模块双行主标题排版：第一行纯色稳重锚定，第二行套用组件库 .text-brand 渐变强调 */
function SectionHeader({
  id,
  kicker,
  line1,
  line2,
  desc,
  mobile,
}: {
  id: string;
  kicker: string;
  line1: string;
  line2: string;
  desc: string;
  mobile: boolean;
}) {
  return (
    <div>
      <div className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.06em] text-accent">
        <span aria-hidden className="h-px w-4 bg-accent" />
        <span>{kicker}</span>
      </div>
      <h2
        id={id}
        className={`mt-3 font-black tracking-[-0.03em] ${
          mobile ? "text-[26px] leading-[1.26]" : "text-[38px] leading-[1.22]"
        }`}
      >
        <span className="block text-fg">{line1}</span>
        <span className="text-brand mt-1.5 block w-fit">{line2}</span>
      </h2>
      <p
        className={`mt-4 text-[14px] leading-[1.7] text-fg-2 ${mobile ? "" : "overflow-x-auto whitespace-nowrap"}`}
      >
        {desc}
      </p>
    </div>
  );
}

/* =====================================================================
 * 2. 首屏 Hero + 全链路产线运转示意面板
 * ===================================================================== */
export function HeroSection({
  vp,
  isDark,
  onLogin,
}: {
  vp: Viewport;
  isDark: boolean;
  onLogin: () => void;
}) {
  return (
    <section
      aria-labelledby="hero-heading"
      className={`relative isolate overflow-hidden bg-transparent ${vp.mobile ? "px-5 pt-14 pb-12" : "pt-20 pr-10 pb-16 pl-10"}`}
    >
      <div className="mx-auto mt-16 max-w-7xl">
        {/* 首屏 Banner：左侧主叙事区 + 右侧五流程闭环插图（移动端上下堆叠） */}
        <div
          className={
            vp.mobile
              ? "flex flex-col gap-10"
              : "grid grid-cols-12 items-center gap-8"
          }
        >
          {/* 左对齐主叙事区 */}
          <div
            className={`flex min-w-0 flex-col items-start text-left ${vp.mobile ? "" : "col-span-5"}`}
          >
            <span
              aria-label="万象拓影 与 TidakTidur 联合标识"
              className={`m-0 inline-flex items-center rounded-full bg-transparent p-0 ${
                vp.mobile ? "h-10 gap-3" : "h-11 gap-3.5"
              }`}
            >
              <BrandLogo onDark={isDark} height={vp.mobile ? 22 : 25} />
              <span aria-hidden className="h-4 w-px shrink-0 bg-fg-3/35" />
              <span className="inline-flex shrink-0 items-center gap-1 select-none">
                <img
                  src={imgTidakTidur}
                  alt=""
                  draggable={false}
                  className={`pointer-events-none shrink-0 object-contain ${vp.mobile ? "size-[26px]" : "size-[30px]"}`}
                />
                <span
                  className={`font-['Inter:Bold'] font-bold leading-[normal] not-italic whitespace-nowrap text-fg ${
                    vp.mobile ? "text-[13px]" : "text-[15px]"
                  }`}
                >
                  TidakTidur
                </span>
              </span>
            </span>

            <h1
              id="hero-heading"
              className={`mt-5 font-black tracking-[-0.035em] text-fg ${
                vp.mobile
                  ? "text-[34px] leading-[1.16]"
                  : vp.wide
                    ? "text-[48px] leading-[1.12] whitespace-nowrap"
                    : "text-[38px] leading-[1.16]"
              }`}
            >
              让天下没有<span className="text-accent">难带的货</span>
            </h1>

            <p
              className={`mt-4 max-w-2xl font-normal text-fg-2 ${vp.mobile ? "text-[16px] leading-[1.6]" : "text-[20px] leading-[1.55]"}`}
            >
              把 AI 内容生产能力，从“人身上”搬到“组织里”
            </p>

            <div
              className={`mt-8 flex gap-3 ${vp.mobile ? "w-full flex-col" : "flex-row items-center justify-start"}`}
            >
              <Btn
                v="primary"
                s="lg"
                onClick={onLogin}
                className={vp.mobile ? "w-full justify-center" : "px-7"}
              >
                免费领取积分
                <ArrowRight size={16} />
              </Btn>
              <DemoQrTrigger
                isDark={isDark}
                className={vp.mobile ? "w-full" : ""}
              >
                <Btn
                  v="secondary"
                  s="lg"
                  type="button"
                  className={vp.mobile ? "w-full justify-center" : "px-7"}
                >
                  预约演示
                </Btn>
              </DemoQrTrigger>
            </div>
          </div>

          {/* 右侧插图：左五链路卡片经虚线汇聚至右侧万象拓影真实工作台视窗 */}
          <div className={vp.mobile ? "w-full" : "col-span-7 min-w-0 pl-2"}>
            <HeroLoopIllustration
              compact={vp.mobile}
              isDark={isDark}
              wide={vp.wide}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
 * 3. 核心成果量化指标大卡片（Aurora 品牌渐变光效卡片）
 * ===================================================================== */
const TILE_TINTS: string[] = [
  "radial-gradient(95% 95% at 0% 0%, color-mix(in srgb, var(--pink) 18%, transparent) 0%, transparent 72%)",
  "radial-gradient(95% 95% at 100% 0%, color-mix(in srgb, var(--accent) 20%, transparent) 0%, transparent 72%)",
  "radial-gradient(95% 95% at 0% 100%, color-mix(in srgb, var(--blue) 24%, transparent) 0%, color-mix(in srgb, var(--accent) 12%, transparent) 55%, transparent 80%)",
  "radial-gradient(95% 95% at 100% 0%, color-mix(in srgb, var(--accent) 24%, transparent) 0%, color-mix(in srgb, var(--blue) 14%, transparent) 55%, transparent 80%)",
  "radial-gradient(95% 95% at 0% 0%, color-mix(in srgb, var(--blue) 18%, transparent) 0%, transparent 72%)",
  "radial-gradient(95% 95% at 100% 100%, color-mix(in srgb, var(--pink) 16%, transparent) 0%, color-mix(in srgb, var(--accent) 12%, transparent) 55%, transparent 78%)",
];

export function TrustSection({ vp }: { vp: Viewport }) {
  return (
    <section
      id="results"
      aria-label="客户成果与核心指标"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? "px-5 py-6" : "px-10 py-8"}`}
    >
      <div className="relative mx-auto max-w-7xl">
        {/* 卡片左上角外溢柔和品牌渐变环境光晕（对应参考图左上弥散背光） */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-8 -left-6 h-52 w-80 rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(closest-side, color-mix(in srgb, var(--pink) 28%, transparent), color-mix(in srgb, var(--accent) 22%, transparent) 55%, transparent)",
          }}
        />

        <AuroraCard
          variant="pink-violet"
          radius="xl"
          className={vp.mobile ? "p-5" : "px-8 py-10"}
        >
          {/* 6 项核心指标：流光矩阵玻璃子格 */}
          <GlowGrid
            className={`grid gap-3 ${vp.mobile ? "grid-cols-2" : "grid-cols-6"}`}
          >
            {CORE_METRICS.map((m, idx) => (
              <div
                key={m.label}
                data-glow
                className={`group/t relative flex flex-col items-center justify-center overflow-hidden rounded-lg bg-surface-2/55 text-center backdrop-blur-sm transition-colors duration-200 hover:bg-surface-2/85 ${
                  vp.mobile ? "px-3 py-5" : "px-3 py-6"
                }`}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{ background: TILE_TINTS[idx % TILE_TINTS.length] }}
                />
                <GlowLayers />
                <div
                  className={`relative z-10 flex items-baseline gap-0.5 ${
                    m.highlight
                      ? "bg-linear-135 from-accent-hover via-accent to-blue bg-clip-text text-transparent"
                      : "text-fg"
                  }`}
                >
                  <span
                    className={`num font-bold tracking-tight ${vp.mobile ? "text-[32px] leading-none" : vp.wide ? "text-[40px] leading-none" : "text-[34px] leading-none"}`}
                  >
                    {Number(m.value).toLocaleString("zh-CN")}
                  </span>
                  <span
                    className={`num font-bold ${vp.mobile ? "text-[20px]" : "text-[24px]"}`}
                  >
                    {m.unit}
                  </span>
                </div>
                <div className="relative z-10 mt-2.5 text-[13px] font-medium whitespace-nowrap text-fg-2">
                  {m.label}
                </div>
              </div>
            ))}
          </GlowGrid>
        </AuroraCard>
      </div>
    </section>
  );
}

/* =====================================================================
 * 4. 产品核心能力：五个模块一条链路（交互式非对称 Bento 分栏）
 * ===================================================================== */
export function CapabilitiesSection({ vp }: { vp: Viewport }) {
  const [selected, setSelected] = useState(0);
  const mod = PRODUCT_MODULES[selected];

  return (
    <section
      id="scenes"
      aria-labelledby="scenes-heading"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? "px-5 py-16" : "px-10 py-24"}`}
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          id="scenes-heading"
          kicker="核心场景 · 产品能力"
          line1="五个模块一条链路"
          line2="每个模块都有能落地的产出"
          desc="告别零散工具拼凑，按「洞察选题 → 产品卖点 → 内容创作 → 投放运营 → 数据归因」串成工业化流水线，上一环节的标准产出直接作为下一环节的输入。"
          mobile={vp.mobile}
        />

        {vp.mobile ? (
          /* 移动端 390px：单行横向滚动模块切换器 + 全宽交付详情面板 */
          <div className="mt-7">
            <div
              role="tablist"
              aria-label="核心能力模块"
              className="flex gap-2 overflow-x-auto pb-3"
            >
              {PRODUCT_MODULES.map((m, i) => {
                const on = i === selected;
                return (
                  <button
                    key={m.index}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setSelected(i)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                      on
                        ? "bg-accent text-white shadow-[var(--shadow-1)]"
                        : "bg-surface/75 text-fg-2"
                    }`}
                  >
                    <span className="num">{m.index}</span>
                    <span>{m.shortTitle}</span>
                  </button>
                );
              })}
            </div>

            <ModuleDetailCard mod={mod} mobile />
          </div>
        ) : (
          /* 桌面端 1440px：左 5 列模块导航 + 右 7 列落地交付详情面板 */
          <div className="mt-12 grid grid-cols-12 items-stretch gap-6">
            <div
              role="tablist"
              aria-label="核心能力模块"
              className="col-span-5 flex flex-col justify-between gap-2.5"
            >
              {PRODUCT_MODULES.map((m, i) => {
                const on = i === selected;
                if (on) {
                  return (
                    <AuroraCard
                      key={m.index}
                      variant="pink-violet"
                      radius="lg"
                      dots={false}
                      className="w-full"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected
                        onClick={() => setSelected(i)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <span className="num mt-0.5 grid size-7 shrink-0 place-items-center rounded-xs bg-accent text-[13px] font-bold text-white">
                            {m.index}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[16px] font-bold text-fg">
                              {m.title}
                            </div>
                            <div className="mt-1 truncate text-[12px] text-fg-2">
                              {m.positioning}
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          size={16}
                          className="shrink-0 text-accent"
                        />
                      </button>
                    </AuroraCard>
                  );
                }
                return (
                  <button
                    key={m.index}
                    type="button"
                    role="tab"
                    aria-selected={false}
                    onClick={() => setSelected(i)}
                    className="flex w-full items-center justify-between gap-4 rounded-lg bg-surface/45 px-5 py-4 text-left ring-1 ring-line transition-all duration-200 hover:bg-surface/75"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="num mt-0.5 grid size-7 shrink-0 place-items-center rounded-xs bg-surface-2 text-[13px] font-bold text-fg-3">
                        {m.index}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[16px] font-bold text-fg-2">
                          {m.title}
                        </div>
                        <div className="mt-1 truncate text-[12px] text-fg-3">
                          {m.positioning}
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={16} className="shrink-0 text-fg-3" />
                  </button>
                );
              })}
            </div>

            <div className="col-span-7 flex">
              <ModuleDetailCard mod={mod} mobile={false} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ModuleDetailCard({
  mod,
  mobile,
}: {
  mod: (typeof PRODUCT_MODULES)[number];
  mobile: boolean;
}) {
  return (
    <AuroraCard
      variant="violet-blue"
      radius="xl"
      className={`flex w-full flex-col justify-between ${mobile ? "p-5" : "p-8"}`}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="num text-[13px] font-bold text-accent">
            模块 {mod.index} / 05
          </span>
          <span className="text-[12px] text-fg-3">{mod.downstream}</span>
        </div>

        <h3
          className={`mt-2 font-bold text-fg ${mobile ? "text-[20px]" : "text-[24px]"}`}
        >
          {mod.title}
        </h3>
        <p className="mt-1.5 text-[14px] text-fg-2">{mod.positioning}</p>

        {/* 上游输入与标准交付物色阶块（无嵌套描边） */}
        <div
          className={`mt-6 grid gap-3 ${mobile ? "grid-cols-1" : "grid-cols-2"}`}
        >
          <div className="rounded-md bg-surface-2/70 p-4">
            <div className="text-[11px] text-fg-3">输入原料</div>
            <div className="mt-1 text-[13px] font-semibold text-fg">
              {mod.upstream}
            </div>
          </div>
          <div className="rounded-md bg-accent-soft p-4">
            <div className="text-[11px] text-accent">本模块标准交付物</div>
            <div className="mt-1 text-[13px] font-bold text-fg">
              {mod.deliverable}
            </div>
          </div>
        </div>

        {/* 核心落地能力清单 */}
        <ul className="mt-6 space-y-3">
          {mod.points.map((pt) => (
            <li
              key={pt}
              className="flex items-start gap-2.5 text-[14px] leading-relaxed text-fg-2"
            >
              <CheckCircle2 size={16} className="mt-1 shrink-0 text-accent" />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 border-t border-line pt-5 text-[12px] text-fg-3">
        {mod.metaLine}
      </div>
    </AuroraCard>
  );
}

/* =====================================================================
 * 5. 交付闭环与系统底座（四段闭环 算·做·存·调 + 三大系统底座等高卡）
 * ===================================================================== */
const LOOP_CARD_VARIANTS: AuroraCardVariant[] = [
  "pink-violet",
  "blue-violet",
  "violet-blue",
  "pink-violet",
];
const PILLAR_VARIANTS: AuroraCardVariant[] = [
  "blue-violet",
  "pink-violet",
  "violet-blue",
];

export function ClosedLoopSection({ vp }: { vp: Viewport }) {
  const pillarIcon = (kind: SystemPillar["icon"]) => {
    if (kind === "arch") return <Cpu size={20} />;
    if (kind === "fde") return <Users size={20} />;
    return <ShieldCheck size={20} />;
  };

  return (
    <section
      id="loop"
      aria-labelledby="loop-heading"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? "px-5 py-16" : "px-10 py-24"}`}
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          id="loop-heading"
          kicker="能力闭环 · 系统底座"
          line1="我们交付的不是工具"
          line2="是一条能自己转的闭环"
          desc="工具只解决单一环节，真正建立壁垒的是让「算 · 做 · 存 · 调」咬合成持续进化的组织循环，并由自研三层架构与前线工程师驻场护航。"
          mobile={vp.mobile}
        />

        {/* 上半部分：算 → 做 → 存 → 调 四段闭环卡片 */}
        <GlowGrid
          className={`mt-10 grid gap-4 ${vp.mobile ? "grid-cols-1" : "grid-cols-4"}`}
        >
          {CLOSED_LOOP_STEPS.map((st, idx) => (
            <AuroraCard
              key={st.step}
              glow
              variant={LOOP_CARD_VARIANTS[idx % LOOP_CARD_VARIANTS.length]}
              radius="lg"
              className="flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="num text-[12px] font-bold text-fg-3">
                    STEP {st.step}
                  </span>
                  {idx < CLOSED_LOOP_STEPS.length - 1 ? (
                    <ArrowRight size={16} className="text-accent" />
                  ) : (
                    <RefreshCw size={16} className="text-accent" />
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-[32px] leading-none font-black tracking-tight text-fg">
                    {st.char}
                  </span>
                  <span className="text-[13px] font-semibold text-accent">
                    · {st.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-[15px] font-bold text-fg">
                  {st.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-fg-2">
                  {st.desc}
                </p>
              </div>
              <div className="mt-5 border-t border-line pt-3 text-[12px] font-medium text-fg-3">
                {st.verdict}
              </div>
            </AuroraCard>
          ))}
        </GlowGrid>

        {/* 闭环回流说明横条 */}
        <AuroraCard
          variant="blue-violet"
          radius="lg"
          dots={false}
          className={`mt-4 flex items-center justify-between gap-3 px-5 py-3.5 text-fg ${
            vp.mobile ? "flex-col items-start" : ""
          }`}
        >
          <div className="flex items-center gap-2.5 text-[13px] font-semibold">
            <RefreshCw size={16} className="shrink-0 text-accent" />
            <span>
              闭环回流机制：这一圈跑出来的真实投放与成交归因，自动喂回下一圈的「算」
            </span>
          </div>
          <span className="text-[12px] text-fg-2">
            以 GMV 增长与 ROI 可归因为核心持续进化
          </span>
        </AuroraCard>

        {/* 下半部分：3 个等高卡片概括技术架构、FDE 交付、企业合规与集成 */}
        <GlowGrid
          className={`mt-6 grid gap-5 ${vp.mobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {SYSTEM_PILLARS.map((item, idx) => (
            <AuroraCard
              key={item.title}
              glow
              variant={PILLAR_VARIANTS[idx % PILLAR_VARIANTS.length]}
              radius="xl"
              className="flex flex-col justify-between p-6"
            >
              <div>
                <span className="grid size-10 place-items-center rounded-sm bg-accent-soft text-accent">
                  {pillarIcon(item.icon)}
                </span>
                <h3 className="mt-5 text-[17px] font-bold text-fg">
                  {item.title}
                </h3>
                <div className="mt-1 text-[12px] font-medium text-accent">
                  {item.sub}
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-fg-2">
                  {item.desc}
                </p>
              </div>
              <div className="mt-6 border-t border-line pt-3.5 text-[12px] text-fg-3">
                {item.meta}
              </div>
            </AuroraCard>
          ))}
        </GlowGrid>
      </div>
    </section>
  );
}

/* =====================================================================
 * 5B. 数据资产板块：这台机器的燃料 / 是我们接入的数据
 * ===================================================================== */
const ASSET_CARD_VARIANTS: AuroraCardVariant[] = [
  "pink-violet",
  "blue-violet",
  "violet-blue",
  "blue-violet",
  "violet-blue",
  "pink-violet",
];

/** 各数据流的实时写入步长区间（模拟真实产线不同数据通道的写入速率） */
const STREAM_RANGES: [number, number][] = [
  [8, 26],
  [4, 15],
  [18, 54],
  [2, 9],
  [1, 6],
  [1, 4],
];

/** 平滑插值滚动数字：每次目标值更新时按 rAF 缓动过渡到最新整数，配合 .num 等宽数字不抖动 */
function RollingNumber({
  value,
  duration = 620,
}: {
  value: number;
  duration?: number;
}) {
  const [display, setDisplay] = useState(value);
  const curRef = useRef(value);

  useEffect(() => {
    const from = curRef.current;
    const to = value;
    if (from === to) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      curRef.current = to;
      setDisplay(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - (1 - p) ** 3;
      const next = Math.round(from + (to - from) * eased);
      curRef.current = next;
      setDisplay(next);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{display.toLocaleString("zh-CN")}</>;
}

function dataAssetIcon(kind: DataAssetItem["icon"]) {
  switch (kind) {
    case "product":
      return <Package size={20} />;
    case "viral":
      return <Sparkles size={20} />;
    case "roi":
      return <BarChart3 size={20} />;
    case "works":
      return <Clapperboard size={20} />;
    case "creator":
      return <Mic size={20} />;
    case "skill":
      return <Layers size={20} />;
  }
}

export function DataAssetsSection({ vp }: { vp: Viewport }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [counts, setCounts] = useState<number[]>(() =>
    DATA_ASSETS.map((d) => d.count),
  );
  const [deltas, setDeltas] = useState<number[]>(() =>
    DATA_ASSETS.map(() => 0),
  );
  const [tickSeq, setTickSeq] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = false;
    const el = sectionRef.current;
    const io =
      el &&
      new IntersectionObserver(
        ([entry]) => {
          active = entry.isIntersecting;
        },
        { threshold: 0.08 },
      );
    if (el && io) io.observe(el);

    let cursor = 0;
    const timer = window.setInterval(() => {
      if (document.hidden || (io && !active)) return;
      const a = cursor % DATA_ASSETS.length;
      const b = (cursor + 2) % DATA_ASSETS.length;
      cursor += 1;
      const nextDeltas = DATA_ASSETS.map((_, idx) => {
        if (idx !== a && idx !== b) return 0;
        const [lo, hi] = STREAM_RANGES[idx];
        return lo + Math.floor(Math.random() * (hi - lo + 1));
      });
      setCounts((prev) => prev.map((v, idx) => v + nextDeltas[idx]));
      setDeltas(nextDeltas);
      setTickSeq((s) => s + 1);
    }, 1600);

    return () => {
      window.clearInterval(timer);
      io?.disconnect();
    };
  }, []);

  const totalCount = counts.reduce((sum, n) => sum + n, 0);
  const totalDelta = deltas.reduce((sum, n) => sum + n, 0);

  return (
    <section
      ref={sectionRef}
      id="data-assets"
      aria-labelledby="data-assets-heading"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? "px-5 py-16" : "px-10 py-24"}`}
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          id="data-assets-heading"
          kicker="数据资产"
          line1="这台机器的燃料"
          line2="是我们接入的数据"
          desc="模型能算得准，是因为喂进去的数据够多也够准。平台已接入以下几类电商内容数据 —— 每一类都直接对应「洞察选题、产品卖点、内容创作、投放运营、数据归因」中的一环。"
          mobile={vp.mobile}
        />

        {/* 六大类电商内容数据卡片矩阵 */}
        <GlowGrid
          className={`mt-10 grid gap-5 ${vp.mobile ? "grid-cols-1" : "grid-cols-3"}`}
        >
          {DATA_ASSETS.map((item, idx) => (
            <AuroraCard
              key={item.code}
              glow
              variant={ASSET_CARD_VARIANTS[idx % ASSET_CARD_VARIANTS.length]}
              radius="xl"
              className="flex flex-col justify-between p-6"
            >
              <div>
                <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
                  {dataAssetIcon(item.icon)}
                </span>

                <h3 className="mt-5 text-[17px] font-bold text-fg">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-fg-2">
                  {item.desc}
                </p>
              </div>

              {/* 底部数据规模读数与微光量级条 */}
              <div className="mt-6 border-t border-line pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="num text-[26px] leading-none font-bold tracking-tight text-fg">
                      <RollingNumber value={counts[idx]} />
                    </span>
                    <span className="text-[12px] font-medium text-fg-3">
                      条
                    </span>
                    {deltas[idx] > 0 && (
                      <span
                        key={`${tickSeq}-${idx}`}
                        className="anim-fade-up num ml-1 text-[11px] font-semibold text-success"
                      >
                        +{deltas[idx]}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-fg-3">
                    <span
                      aria-hidden
                      className="rec-dot size-1.5 rounded-full bg-success"
                    />
                    <span>实时沉淀中</span>
                  </span>
                </div>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-accent to-blue"
                    style={{ width: `${item.ratio}%` }}
                  />
                </div>
              </div>
            </AuroraCard>
          ))}
        </GlowGrid>

        {/* 底部累计接入数据量汇总横卡（替代原粗框黑条，保持规范色渐变高光一致性） */}
        <AuroraCard
          variant="violet-blue"
          radius="xl"
          className={`mt-5 flex items-center justify-between gap-6 ${
            vp.mobile ? "flex-col items-start p-6" : "px-8 py-6"
          }`}
        >
          <div
            className={`flex items-center gap-4 ${vp.mobile ? "flex-wrap" : ""}`}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
              <Database size={20} />
            </span>
            <span className="text-[14px] font-semibold text-fg-2">
              累计接入数据量
            </span>
            <div className="flex items-baseline gap-1.5">
              <span
                className={`text-brand num leading-none font-black tracking-tight ${
                  vp.mobile ? "text-[28px]" : "text-[34px]"
                }`}
              >
                <RollingNumber value={totalCount} />
              </span>
              <span className="text-[13px] font-medium text-fg-2">条</span>
              {totalDelta > 0 && (
                <span
                  key={`total-${tickSeq}`}
                  className="anim-fade-up num ml-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-semibold text-success"
                >
                  +{totalDelta}
                </span>
              )}
            </div>
          </div>

          <p className="text-[13px] font-medium text-fg-2">
            数据规模决定模型的判断边界，边界决定了产线的产出上限
          </p>
        </AuroraCard>
      </div>
    </section>
  );
}

/* =====================================================================
 * 6. 关于团队（科研院所深度 + 13年电商实战双基因）
 * ===================================================================== */
export function ValidationTeamSection({ vp }: { vp: Viewport }) {
  return (
    <section
      id="team"
      aria-labelledby="team-heading"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? "px-5 py-16" : "px-10 py-24"}`}
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          id="team-heading"
          kicker="关于团队 · 核心基因"
          line1="中科院 + 西北工业大学"
          line2="叠加 13 年电商实战基因"
          desc="科研院所的算法深度、一线大厂的并发工程纪律，叠加 13 年全渠道电商经营体感——国内少有的三重基因合一团队。"
          mobile={vp.mobile}
        />

        {/* 双基因对照卡片 */}
        <GlowGrid
          className={`mt-10 grid gap-5 ${vp.mobile ? "grid-cols-1" : "grid-cols-2"}`}
        >
          {/* 科研与工程基因 */}
          <AuroraCard
            glow
            variant="blue-violet"
            radius="xl"
            className="flex flex-col justify-between p-7"
          >
            <div>
              <div className="flex items-center gap-2.5 text-[13px] font-semibold text-accent">
                <Building2 size={16} />
                <span>科研与算法工程底座</span>
              </div>
              <h3 className="mt-2.5 text-[22px] font-bold tracking-tight text-fg">
                中科院 + 西北工业大学
              </h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-fg-2">
                核心成员来自中国科学院、西北工业大学等科研院所及一线大厂 AI
                团队，核心算法岗 100% 硕士以上，主导过千万级并发 AI
                商用服务重构。
              </p>
            </div>

            <div
              className={`mt-6 grid gap-3 ${vp.mobile ? "grid-cols-2" : "grid-cols-3"}`}
            >
              <div className="rounded-md bg-surface-2/70 p-3.5">
                <div className="num text-[24px] font-bold text-fg">&gt;64%</div>
                <div className="mt-0.5 text-[12px] text-fg-3">团队硕博占比</div>
              </div>
              <div className="rounded-md bg-surface-2/70 p-3.5">
                <div className="num text-[24px] font-bold text-fg">100%</div>
                <div className="mt-0.5 text-[12px] text-fg-3">
                  核心算法岗硕博
                </div>
              </div>
              <div
                className={`rounded-md bg-surface-2/70 p-3.5 ${vp.mobile ? "col-span-2" : ""}`}
              >
                <div className="num text-[24px] font-bold text-fg">18 年</div>
                <div className="mt-0.5 text-[12px] text-fg-3">
                  高并发架构实战经验
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-3.5 text-[12px] text-fg-3">
              博士 20% · 硕士 44% · 多模态可控生成 · 电商大模型定向训练
            </div>
          </AuroraCard>

          {/* 13 年电商实战基因 */}
          <AuroraCard
            glow
            variant="violet-blue"
            radius="xl"
            className="flex flex-col justify-between p-7"
          >
            <div>
              <div className="flex items-center gap-2.5 text-[13px] font-semibold text-accent">
                <TrendingUp size={16} />
                <span>全渠道商业落地护航</span>
              </div>
              <h3 className="mt-2.5 text-[22px] font-bold tracking-tight text-fg">
                13 年电商实战经营沉淀
              </h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-fg-2">
                深耕母婴、大健康双核心赛道（仅大健康单赛道即操盘 230+
                产品），真正懂电商流量结构、卖点转化与投流算账逻辑。
              </p>
            </div>

            <div
              className={`mt-6 grid gap-3 ${vp.mobile ? "grid-cols-2" : "grid-cols-3"}`}
            >
              <div className="rounded-md bg-surface-2/70 p-3.5">
                <div className="num text-[24px] font-bold text-fg">70,000+</div>
                <div className="mt-0.5 text-[12px] text-fg-3">累计服务商家</div>
              </div>
              <div className="rounded-md bg-surface-2/70 p-3.5">
                <div className="num text-[24px] font-bold text-fg">
                  500,000+
                </div>
                <div className="mt-0.5 text-[12px] text-fg-3">覆盖电商商品</div>
              </div>
              <div
                className={`rounded-md bg-surface-2/70 p-3.5 ${vp.mobile ? "col-span-2" : ""}`}
              >
                <div className="num text-[24px] font-bold text-fg">200万+</div>
                <div className="mt-0.5 text-[12px] text-fg-3">
                  合作带货达人网络
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-3.5 text-[12px] text-fg-3">
              天猫 · 京东 · 拼多多 · 抖音 · 快手 · 小红书全渠道覆盖
            </div>
          </AuroraCard>
        </GlowGrid>
      </div>
    </section>
  );
}

/* =====================================================================
 * 6B. 独立标杆案例板块：印尼 TidakTidur × 万象拓影 本地化内容产线
 * ===================================================================== */
const CASE_PHASES = [
  { step: "01", title: "从零建线", desc: "驻场梳理本土品类卖点与口播规范" },
  { step: "02", title: "本地化运营", desc: "印尼语种、音色与数字人审美适配" },
  { step: "03", title: "持续迭代", desc: "真实投流数据回流反哺脚本模型" },
];

export function CaseShowcaseSection({
  vp,
  isDark,
}: {
  vp: Viewport;
  isDark: boolean;
}) {
  return (
    <section
      id="case"
      aria-labelledby="case-heading"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? "px-5 py-16" : "px-10 py-24"}`}
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          id="case-heading"
          kicker="标杆实践 · 海外建线"
          line1="不是演示，是已经在跑"
          line2="海外本地化内容产线联合落地"
          desc="从国内成熟品牌到东南亚印尼本土商户，万象拓影把端到端 AI 内容产线直接部署进真实经营现场并持续稳定运转。"
          mobile={vp.mobile}
        />

        <AuroraCard
          variant="pink-violet"
          radius="xl"
          className={`mt-10 ${vp.mobile ? "p-5" : "p-8"}`}
        >
          {/* 顶部联合品牌标识栏 + 运行状态徽标 */}
          <div
            className={`flex items-center justify-between gap-4 border-b border-line pb-6 ${vp.mobile ? "flex-col items-start" : ""}`}
          >
            <div className="flex items-center gap-3.5">
              <BrandLogo onDark={isDark} height={vp.mobile ? 22 : 26} />
              <span className="text-[14px] font-semibold text-fg-3">×</span>
              <span className="inline-flex shrink-0 items-center gap-1 select-none">
                <img
                  src={imgTidakTidur}
                  alt=""
                  draggable={false}
                  className={`pointer-events-none shrink-0 object-contain ${vp.mobile ? "size-[26px]" : "size-[30px]"}`}
                />
                <span
                  className={`font-['Inter:Bold'] font-bold leading-[normal] not-italic whitespace-nowrap text-fg ${
                    vp.mobile ? "text-[13px]" : "text-[15px]"
                  }`}
                >
                  TidakTidur
                </span>
              </span>
            </div>

            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-success/15 px-3 text-[12px] font-semibold whitespace-nowrap text-success">
              <Globe size={16} />
              <span>已落地运行 · Jakarta, Indonesia</span>
            </span>
          </div>

          {/* 主体双栏重排：左叙事与三阶段建线里程碑 + 右内嵌实景摄影视窗 */}
          <div
            className={`mt-7 grid items-center gap-8 ${vp.mobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            {vp.mobile && <CasePhoto />}

            <div
              className={`flex flex-col justify-between ${vp.mobile ? "" : "col-span-6"}`}
            >
              <div>
                <h3
                  className={`font-bold tracking-tight text-fg ${vp.mobile ? "text-[20px]" : "text-[26px] leading-[1.25]"}`}
                >
                  自主落地的「海外市场电商内容产线」
                </h3>

                <p className="mt-3 text-[14px] leading-relaxed text-fg-2">
                  面向东南亚印尼本地商户构建端到端 AI
                  内容生产系统，打通多语种卖点提炼、本土审美数字人形象口播与日常短视频高频出片链路，将内容产能沉淀为本地团队可直接接管的标准化基础设施。
                </p>

                {/* 三阶段落地路径色阶格（无嵌套描边） */}
                <div
                  className={`mt-6 grid gap-3 ${vp.mobile ? "grid-cols-1" : "grid-cols-3"}`}
                >
                  {CASE_PHASES.map((ph) => (
                    <div
                      key={ph.step}
                      className="rounded-md bg-surface-2/70 p-3.5"
                    >
                      <div className="num text-[11px] font-bold text-accent">
                        STAGE {ph.step}
                      </div>
                      <div className="mt-1 text-[14px] font-bold text-fg">
                        {ph.title}
                      </div>
                      <div className="mt-1 text-[12px] leading-snug text-fg-3">
                        {ph.desc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-7 border-t border-line pt-4 text-[12px] text-fg-3">
                端到端产线部署 · 本地团队独立接管 · 全链路持续投产
              </div>
            </div>

            {!vp.mobile && (
              <div className="col-span-6">
                <CasePhoto />
              </div>
            )}
          </div>
        </AuroraCard>
      </div>
    </section>
  );
}

function CasePhoto() {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-surface-2 shadow-[var(--shadow-2)]">
      <div
        className="size-full mask-alpha mask-no-repeat"
        style={{
          WebkitMaskImage: `url("${imgCaseStudyMask}")`,
          maskImage: `url("${imgCaseStudyMask}")`,
          WebkitMaskSize: "100% 100%",
          maskSize: "100% 100%",
        }}
      >
        <img
          src={imgCaseStudyPhoto}
          alt="印尼 TidakTidur 与万象拓影本地化电商内容产线实景"
          loading="lazy"
          className="pointer-events-none size-full object-cover object-right transition-transform duration-500 group-hover/t:scale-[1.02]"
        />
      </div>
    </div>
  );
}

/* =====================================================================
 * 7. 底部转化 CTA 与极简页脚（随深浅主题自适应）
 * ===================================================================== */
export function ClosingFooterSection({
  vp,
  isDark,
  onLogin,
  onScrollTo,
}: {
  vp: Viewport;
  isDark: boolean;
} & ActionHandlers) {
  return (
    <div className="bg-transparent text-fg">
      {/* 无外框开放式收口区：底部居中紫色径向渐变 + 点矩阵光域 */}
      <section
        aria-labelledby="closing-heading"
        className={`relative isolate overflow-hidden ${vp.mobile ? "px-5 pt-20 pb-24" : "px-10 pt-24 pb-36"}`}
      >
        {/* 底部中央向上晕染的紫色渐变光晕 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: [
              "radial-gradient(48% 60% at 50% 100%, color-mix(in srgb, var(--accent) 18%, transparent) 0%, color-mix(in srgb, var(--violet) 9%, transparent) 46%, transparent 78%)",
              "radial-gradient(24% 28% at 50% 100%, color-mix(in srgb, var(--accent-hover) 12%, transparent) 0%, transparent 100%)",
            ].join(","),
          }}
        />

        {/* 底部中央点矩阵肌理（仅在紫色渐变光域内显现并向四周自然消隐） */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-55"
          style={{
            backgroundImage:
              "radial-gradient(circle, color-mix(in srgb, var(--accent-hover) 34%, transparent) 0.55px, transparent 0.8px)",
            backgroundSize: "6px 6px",
            WebkitMaskImage:
              "radial-gradient(42% 58% at 50% 100%, black 0%, transparent 76%)",
            maskImage:
              "radial-gradient(42% 58% at 50% 100%, black 0%, transparent 76%)",
          }}
        />

        {/* 底部与页脚交界处的居中紫色微高光地平线 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent 20%, color-mix(in srgb, var(--accent-hover) 24%, transparent) 50%, transparent 80%)",
          }}
        />

        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <h2
            id="closing-heading"
            className={`font-black tracking-[-0.03em] text-fg ${
              vp.mobile
                ? "text-[28px] leading-[1.22]"
                : "text-[42px] leading-[1.18]"
            }`}
          >
            万象拓影，不会给你不选择我们的理由
          </h2>
          <p
            className={`mt-4 text-[15px] leading-relaxed text-fg-2 ${vp.mobile ? "" : "whitespace-nowrap"}`}
          >
            在内容产能比流量更贵的时代，真正的竞争优势来自每一条片子的效率与可复用的组织资产。
          </p>

          <div
            className={`mt-9 flex gap-3 ${vp.mobile ? "w-full flex-col" : "flex-row items-center justify-center"}`}
          >
            <Btn
              v="primary"
              s="lg"
              onClick={onLogin}
              className={vp.mobile ? "w-full justify-center" : "px-8"}
            >
              免费领取积分
              <ArrowRight size={16} />
            </Btn>
            <DemoQrTrigger
              isDark={isDark}
              className={vp.mobile ? "w-full" : ""}
            >
              <Btn
                v="secondary"
                s="lg"
                type="button"
                className={vp.mobile ? "w-full justify-center" : "px-8"}
              >
                预约演示
              </Btn>
            </DemoQrTrigger>
          </div>
        </div>
      </section>

      {/* 极简页脚：以通栏细线承接上方紫色点阵光域 */}
      <footer
        className={`border-t border-line bg-transparent ${vp.mobile ? "px-5 pt-12 pb-10" : "px-10 pt-14 pb-12"}`}
      >
        <div className="mx-auto max-w-7xl">
          <div
            className={`grid gap-10 ${vp.mobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            <div className={vp.mobile ? "" : "col-span-5 pr-8"}>
              <BrandLogo onDark={isDark} height={30} />
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-fg-2">
                面向电商企业的 AI
                内容超算中心。打通洞察选题、产品卖点、批量出片、投放运营与数据归因全链路，让好内容成为确定性的增长基础设施。
              </p>
            </div>

            <div
              className={`grid ${vp.mobile ? "grid-cols-3 gap-4" : "col-span-7 grid-cols-3 gap-8"}`}
            >
              {FOOTER_GROUPS.map((grp) => (
                <nav key={grp.title} aria-label={grp.title}>
                  <h3 className="text-[13px] font-semibold text-fg">
                    {grp.title}
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {grp.links.map((item) => (
                      <li key={item.label}>
                        {item.action === "demo" ? (
                          <DemoQrTrigger isDark={isDark}>
                            <button
                              type="button"
                              className="text-left text-[13px] whitespace-nowrap text-fg-2 transition-colors hover:text-fg"
                            >
                              {item.label}
                            </button>
                          </DemoQrTrigger>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (item.anchor) onScrollTo(item.anchor);
                              else if (item.route)
                                navigate(`login/${item.route}`);
                            }}
                            className="text-left text-[13px] whitespace-nowrap text-fg-2 transition-colors hover:text-fg"
                          >
                            {item.label}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>

          <div
            className={`mt-12 flex items-center justify-between gap-4 border-t border-line pt-6 text-[12px] text-fg-3 ${vp.mobile ? "flex-col items-start" : ""}`}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>© 2026 万象拓影 ToVid</span>
              <a
                href="https://beian.miit.gov.cn/"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-fg-2"
              >
                粤ICP备2026118182号-1
              </a>
            </div>
            <span>企业级 AI 电商内容生产基础设施</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* =====================================================================
 * 预约演示悬停企业账号二维码浮窗（鼠标移入按钮即浮现，移动端支持点击切换）
 * ===================================================================== */
function EnterpriseQrCode() {
  return (
    <div className="overflow-hidden rounded-md bg-white p-1.5 shadow-[var(--shadow-1)]">
      <img
        src={enterpriseQr}
        alt="万象拓影企业账号二维码"
        draggable={false}
        className="block size-40 object-contain select-none"
      />
    </div>
  );
}

function DemoQrTrigger({
  isDark,
  className = "",
  children,
}: {
  isDark: boolean;
  className?: string;
  children: ReactNode;
}) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    above: boolean;
  } | null>(null);

  const clearTimer = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const openPopover = () => {
    clearTimer();
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const above = window.innerHeight - r.bottom < 290 && r.top > 290;
    const halfW = 124;
    const left = Math.min(
      Math.max(r.left + r.width / 2, halfW + 12),
      window.innerWidth - halfW - 12,
    );
    setPos({
      left,
      top: above ? r.top - 10 : r.bottom + 10,
      above,
    });
  };

  const scheduleClose = () => {
    clearTimer();
    closeTimer.current = window.setTimeout(() => setPos(null), 140);
  };

  useEffect(() => {
    if (!pos) return;
    const closeNow = () => setPos(null);
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !wrapRef.current?.contains(target) &&
        !popRef.current?.contains(target)
      )
        closeNow();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeNow();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", closeNow, true);
    window.addEventListener("resize", closeNow);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", closeNow, true);
      window.removeEventListener("resize", closeNow);
    };
  }, [pos]);

  useEffect(() => clearTimer, []);

  return (
    <>
      <span
        ref={wrapRef}
        onMouseEnter={openPopover}
        onMouseLeave={scheduleClose}
        onFocus={openPopover}
        onBlur={scheduleClose}
        onClick={() => (pos ? setPos(null) : openPopover())}
        className={`inline-flex ${className}`}
      >
        {children}
      </span>

      {pos &&
        createPortal(
          <div
            ref={popRef}
            role="tooltip"
            data-theme={isDark ? "dark" : "light"}
            onMouseEnter={clearTimer}
            onMouseLeave={scheduleClose}
            style={{ left: pos.left, top: pos.top }}
            className={`fixed z-[1100] w-60 -translate-x-1/2 ${pos.above ? "-translate-y-full" : ""}`}
          >
            <AuroraCard
              variant="violet-blue"
              radius="lg"
              className="anim-fade-up flex flex-col items-center p-4 text-center shadow-[var(--shadow-4)]"
            >
              <div className="mb-3 flex w-full items-center justify-between text-[12px]">
                <span className="font-bold text-fg">万象拓影 · 企业账号</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                  <span
                    aria-hidden
                    className="rec-dot size-1.5 rounded-full bg-success"
                  />
                  <span>在线响应</span>
                </span>
              </div>

              <EnterpriseQrCode />

              <div className="mt-3 text-[13px] font-semibold text-fg">
                微信扫码添加企业顾问
              </div>
              <div className="mt-0.5 text-[11px] text-fg-3">
                1 对 1 预约产品演示与建线咨询
              </div>
            </AuroraCard>
          </div>,
          document.body,
        )}
    </>
  );
}
