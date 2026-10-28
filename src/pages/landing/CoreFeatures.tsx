import { ArrowRight, Btn } from "@/aurora-kit"
import { navigate } from "@/app/router"
import Reveal from "./Reveal"
import { FEATURES, type Feature } from "./data"
import { useScreen } from "./hooks"
import { BreakdownShot, ReplicateShot, WorkbenchShot } from "./shots"

/** 玻璃质感按钮：半透明底 + 背景模糊 + 极细白边（叠加在 Btn outline 之上） */
export const GLASS_BTN =
  "!rounded-full !px-7 bg-white/6 shadow-[var(--shadow-lg)] backdrop-blur-md hover:!bg-white/12"

/** 内容区统一宽度与左右边距：标题区、工作台大图、图文行共用，保证两侧对齐 */
export const useFrame = () => {
  const { lg } = useScreen()
  return `mx-auto w-full max-w-300 ${lg ? "px-12" : "px-6"}`
}

/** 核心功能：居中标题区 → 工作台大图 → 两组左右交替图文行 */
export default function CoreFeatures() {
  const { md, lg, xl } = useScreen()
  const frame = useFrame()
  return (
    <section
      aria-labelledby="lp-features-title"
      className={`relative ${
        lg ? "pt-40 pb-40" : md ? "pt-32 pb-32" : "pt-24 pb-24"
      }`}
    >
      <div className={frame}>
        <Reveal className="flex snap-start flex-col items-center pt-4 text-center">
          <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[13px] font-medium tracking-[0.2em] text-fg-2 backdrop-blur-md">
            核心功能
          </span>
          <h2
            id="lp-features-title"
            className={`mt-8 font-black tracking-[-0.04em] text-fg leading-[1.1] ${
              xl
                ? "text-[72px]"
                : lg
                  ? "text-[60px]"
                  : md
                    ? "text-[44px]"
                    : "text-[32px]"
            }`}
          >
            从爆款到成片，{!lg && <br />}一站式创作闭环
          </h2>
          <p
            className={`mt-6 max-w-xl leading-[1.6] text-fg-2 ${
              lg ? "text-[18px]" : "text-[16px]"
            }`}
          >
            拆解、复刻、生成，在同一个工作台完成从灵感到成片的全部环节。
          </p>
        </Reveal>

        {/* 核心工作台大图：微弱发光边界 */}
        <Reveal
          delay={150}
          className={`relative mx-auto max-w-275 ${lg ? "mt-24" : "mt-16"}`}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[10%] -inset-y-8 -z-10 rounded-full bg-accent/12 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-px z-10 rounded-xl ring-1 ring-accent/25"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[15%] -top-px z-10 h-px bg-linear-to-r from-transparent via-accent-hover/80 to-transparent"
          />
          <WorkbenchShot />
        </Reveal>

        {/* 图文交替行：同一 frame + 同一网格，左右边距、宽度与行距完全一致 */}
        <div
          className={`flex flex-col ${
            lg ? "mt-40 gap-40" : md ? "mt-32 gap-32" : "mt-24 gap-24"
          }`}
        >
          {FEATURES.map((f, i) => (
            <FeatureRow key={f.id} f={f} flip={i % 2 === 1} />
          ))}
        </div>
      </div>
    </section>
  )
}

function FeatureRow({ f, flip }: { f: Feature; flip: boolean }) {
  const { md, lg } = useScreen()
  const Shot = f.id === "breakdown" ? BreakdownShot : ReplicateShot
  return (
    <Reveal
      className={`grid snap-center items-center ${
        md ? "grid-cols-2" : "grid-cols-1"
      } ${lg ? "gap-20" : md ? "gap-12" : "gap-10"}`}
    >
      <div
        className={`flex flex-col items-start ${md && flip ? "order-2" : ""}`}
      >
        <h3
          className={`font-extrabold tracking-[-0.03em] text-fg leading-[1.15] ${
            lg ? "text-[40px]" : md ? "text-[32px]" : "text-[28px]"
          }`}
        >
          {f.mainTitle}
        </h3>
        <p
          className={`mt-4 font-medium text-accent-hover ${
            lg ? "text-[18px]" : "text-[16px]"
          }`}
        >
          {f.subTitle}
        </p>
        <p className="mt-5 max-w-120 text-[15px] leading-[1.6] text-fg-2">
          {f.desc}
        </p>
        <Btn
          v="outline"
          s="lg"
          onClick={() => navigate(f.route)}
          className={`mt-10 ${GLASS_BTN}`}
        >
          {f.btnText}
          <ArrowRight size={16} />
        </Btn>
      </div>
      <div className={md && flip ? "order-1" : ""}>
        <Shot />
      </div>
    </Reveal>
  )
}
