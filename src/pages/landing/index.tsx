import { useRef, useState, type UIEvent } from "react"
import { Btn, ChevronDown, WxLogoFullLight } from "@/aurora-kit"
import { navigate } from "@/app/router"
import Closing from "./Closing"
import CoreFeatures from "./CoreFeatures"
import HeroCarousel from "./HeroCarousel"
import { useBob, useDarkOnly, useScreen } from "./hooks"

/** 深空背景：近黑微紫底色 + 两处极大范围、极低浓度的径向光晕 */
const SPACE_BG = {
  backgroundColor: "color-mix(in oklab, var(--bg) 94%, var(--violet))",
  backgroundImage: [
    "radial-gradient(70% 28% at 50% 10%, color-mix(in oklab, var(--accent) 9%, transparent), transparent 70%)",
    "radial-gradient(60% 22% at 50% 88%, color-mix(in oklab, var(--violet) 7%, transparent), transparent 70%)",
  ].join(","),
}

/** 极淡星点：多层不同尺寸平铺，错开周期避免重复感 */
const STARS = {
  backgroundImage: [
    "radial-gradient(1px 1px at 12% 18%, color-mix(in oklab, var(--fg) 70%, transparent) 50%, transparent)",
    "radial-gradient(1px 1px at 68% 42%, color-mix(in oklab, var(--fg) 50%, transparent) 50%, transparent)",
    "radial-gradient(1.5px 1.5px at 34% 76%, color-mix(in oklab, var(--accent-hover) 60%, transparent) 50%, transparent)",
    "radial-gradient(1px 1px at 86% 88%, color-mix(in oklab, var(--fg) 40%, transparent) 50%, transparent)",
    "radial-gradient(1px 1px at 52% 8%, color-mix(in oklab, var(--fg) 35%, transparent) 50%, transparent)",
  ].join(","),
  backgroundSize:
    "320px 320px, 260px 260px, 410px 410px, 190px 190px, 530px 530px",
}

/**
 * 落地页：全屏独立页面（见 routes 的 FULLSCREEN）。
 * 首屏为整屏轮播，之后的核心功能与收尾内容按自然高度排布（超过一屏），
 * 因此使用 proximity 吸附：靠近标题区 / 图文行时轻吸附，不会截断或跳过长内容。
 */
export default function LandingPage() {
  useDarkOnly()
  const { md } = useScreen()
  const [onHero, setOnHero] = useState(true)
  const containerRef = useRef<HTMLElement>(null)

  const handleScroll = (e: UIEvent<HTMLElement>) => {
    const { scrollTop, clientHeight } = e.currentTarget
    const next = scrollTop < clientHeight / 2
    if (next !== onHero) setOnHero(next)
  }

  const scrollPastHero = () => {
    const el = containerRef.current
    if (el) el.scrollTo({ top: el.clientHeight, behavior: "smooth" })
  }

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-bg text-fg">
      <h1 className="sr-only">万象拓影 ToVid · AI 电商视频创作平台</h1>

      {/* 固定顶栏 */}
      <header
        className={`fixed top-0 left-0 z-50 flex w-full items-center justify-between py-6 ${
          md ? "px-12" : "px-6"
        }`}
      >
        <WxLogoFullLight
          size={md ? 36 : 32}
          role="img"
          aria-label="万象拓影 ToVid"
        />
        <Btn
          v="outline"
          onClick={() => navigate("login")}
          className="!rounded-full !px-6 bg-black/40 backdrop-blur-md"
        >
          进入系统
        </Btn>
      </header>

      {/* 滚动容器（滚动条由全局样式隐藏） */}
      <main
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full snap-y snap-proximity overflow-y-auto"
      >
        {/* 首屏：视频轮播 */}
        <section
          aria-label="产品亮点"
          aria-roledescription="轮播"
          className="relative h-dvh w-full shrink-0 snap-start"
        >
          <HeroCarousel />
        </section>

        {/* 核心功能 + 收尾 CTA + 页脚：共用深空背景 */}
        <div className="relative isolate" style={SPACE_BG}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 opacity-50"
            style={STARS}
          />
          <CoreFeatures />
          <Closing />
        </div>
      </main>

      {/* 向下滚动提示：仅首屏显示 */}
      <ScrollHint hidden={!onHero} onClick={scrollPastHero} />
    </div>
  )
}

/** 向下滚动提示：鼠标轮廓 + 呼吸下移箭头 */
function ScrollHint({
  hidden,
  onClick,
}: {
  hidden: boolean
  onClick: () => void
}) {
  const bob = useBob<HTMLSpanElement>()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="向下滚动"
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={`fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-1 text-fg/50 transition-[color,opacity] duration-300 outline-none hover:text-fg/90 focus-visible:text-fg/90 ${
        hidden ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <MouseGlyph />
      <span ref={bob} className="block">
        <ChevronDown size={20} strokeWidth={2} />
      </span>
    </button>
  )
}

/** 鼠标轮廓（kit 无对应图标，用令牌样式绘制）：24 × 24 区域内 14 × 20 的圆角机身 + 滚轮 */
function MouseGlyph() {
  return (
    <span aria-hidden className="flex size-6 items-center justify-center">
      <span className="relative block h-5 w-3.5 rounded-full border-[1.5px] border-current">
        <span className="absolute top-0.5 left-1/2 h-1 w-0.5 -translate-x-1/2 rounded-full bg-current" />
      </span>
    </span>
  )
}
