import { useEffect, useRef, useState } from 'react'
import { Btn, ChevronLeft, ChevronRight, X } from '@/aurora-kit'
import { FESTIVAL_PERCENT, useFestivalCountdown, useFestivalStatus } from '@/app/festival'
import { goRecharge } from '@/app/recharge'
import artwork from '@/pages/recharge/assets/double-festival.webp'
import { GiftGlyph } from './art'
import { WELFARE_BEANS, dismissBanner, openWelfare, useWelfare } from './store'

/** 点阵星点：[left %, top %, 延迟 s] */
const STARS = [
  [4, 28, 0],
  [11, 70, 1.3],
  [19, 24, 0.6],
  [27, 66, 2],
  [70, 30, 1.6],
  [78, 72, 0.3],
  [87, 26, 2.3],
  [95, 64, 1],
]

const highlight = 'num mx-1 text-lg leading-none font-bold text-[color-mix(in_srgb,var(--warning)_60%,var(--color-white))]'
const iconButton = 'size-7! rounded-full! p-0! text-white/85! hover:bg-white/15! hover:text-white! focus-visible:ring-white/50!'

function FestivalNotice({ upcoming }: { upcoming: boolean }) {
  const parts = useFestivalCountdown(upcoming)
  const label = upcoming ? '距活动开始' : '距活动结束'
  return (
    <>
      <span role="timer" aria-label={`${label} ${parts[0]} 天 ${parts[1]} 时 ${parts[2]} 分 ${parts[3]} 秒`} className="flex items-center gap-2 @max-3xl/notice:hidden">
        <span className="text-xs font-medium text-white/90 @max-4xl/notice:hidden">{label}</span>
        {parts.map((part, i) => (
          <span key={i} className="num relative grid h-6 min-w-6 place-items-center rounded-xs bg-white/90 px-1 text-base leading-none font-bold text-[color-mix(in_srgb,var(--accent-press)_45%,var(--color-black))]">
            {i > 0 && <span aria-hidden className="absolute -left-2 w-2 text-center text-white/75">:</span>}
            {part}
          </span>
        ))}
      </span>
      <span className="flex items-center gap-1">
        <img src={artwork} alt="" className="h-11 w-14 object-cover [mask-image:linear-gradient(to_right,transparent,black_24%,black_76%,transparent)] @max-2xl/notice:hidden" />
        <span className="font-bold">双旦<span className="@max-2xl/notice:hidden">会员礼遇</span></span>
      </span>
      <span className="ml-3 flex items-center font-semibold @max-2xl/notice:ml-1">
        季付<span className="@max-md/notice:hidden">加赠</span><span className={highlight}><span className="hidden @max-md/notice:inline">+</span>{FESTIVAL_PERCENT.quarter}%</span>
        <span className="mx-1 text-white/55">·</span>
        年付<span className="@max-md/notice:hidden">加赠</span><span className={highlight}><span className="hidden @max-md/notice:inline">+</span>{FESTIVAL_PERCENT.year}%</span>影豆
      </span>
      <span className="ml-4 flex items-center gap-4 text-white/90 @max-6xl/notice:hidden">
        <span aria-hidden className="h-3 w-px bg-white/35" />新购、续费、升级同享
      </span>
    </>
  )
}

function WelcomeNotice() {
  return (
    <>
      <GiftGlyph />
      <span className="ml-2 font-bold @max-xl/notice:hidden">新人专属福利</span>
      <span className="ml-3 flex items-center">
        完善信息立得<span className={highlight}>{WELFARE_BEANS}</span>影豆
      </span>
    </>
  )
}

/** 两条营销通知共用一个固定高度的栏位，切换时不挤压下方内容。 */
export default function WelfareBanner({ hidden }: { hidden?: boolean }) {
  const { banner, dismissed, claimed, open, festivalOpen } = useWelfare()
  const { active, upcoming } = useFestivalStatus()
  const [second, setSecond] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const welcome = banner && !claimed
  const show = !hidden && !dismissed && (active || welcome)
  const rotate = active && welcome
  const festival = active && (!welcome || !second)
  const switchNotice = () => setSecond(value => !value)

  useEffect(() => {
    if (!rotate) {
      setSecond(false)
      return
    }
    if (!show || open || festivalOpen || hovered || focused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setInterval(() => {
      if (!document.hidden) switchNotice()
    }, 5000)
    return () => window.clearInterval(t)
  }, [rotate, show, open, festivalOpen, hovered, focused, second])

  // 实时测量横幅占位高度写入 --banner-h（含展开 / 收起过渡中的每一帧），供页面以 --app-vh 定高
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const root = document.documentElement
    const ro = new ResizeObserver(() => root.style.setProperty('--banner-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--banner-h')
    }
  }, [])
  return (
    <div ref={box} inert={!show} className={`grid shrink-0 transition-[grid-template-rows] duration-500 ease-[var(--ease-ui8)] motion-reduce:transition-none ${show ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
      <div className="min-h-0 overflow-hidden">
        <section
          aria-label="活动通知"
          aria-roledescription={rotate ? '轮播' : undefined}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={event => setFocused(event.target.matches(':focus-visible'))}
          onBlur={() => setFocused(false)}
          className={`@container/notice relative isolate flex h-11 items-center justify-center overflow-hidden bg-linear-to-r from-[color-mix(in_srgb,var(--blue)_65%,var(--color-black))] via-[color-mix(in_srgb,var(--accent-press)_70%,var(--color-black))] to-[color-mix(in_srgb,var(--violet)_55%,var(--color-black))] transition-[translate,opacity] duration-500 ease-[var(--ease-ui8)] motion-reduce:transition-none ${show ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="wf-flow absolute inset-y-0 left-0 w-[200%]" />
            <div className="absolute -top-48 left-[8%] h-56 w-96 -rotate-12 rounded-full border border-white/15 bg-linear-to-t from-blue/30 to-transparent" />
            <div className="absolute -bottom-52 right-[12%] h-60 w-96 -rotate-12 rounded-full border border-white/20 bg-linear-to-b from-accent/50 to-transparent" />
            <div className="wf-dots absolute inset-0 opacity-35" />
            <div className="wf-sweep absolute inset-y-0 left-0 w-1/4" />
            {STARS.map(([x, y, d]) => (
              <span key={x} className="anim-star absolute size-0.5 rounded-full bg-white/70 motion-reduce:animate-none!" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
            ))}
          </div>

          <Btn
            v="ghost" s="sm" onClick={festival ? () => goRecharge('vip') : openWelfare}
            className="group h-full! w-full rounded-none! text-sm! font-medium! text-white! hover:bg-transparent! focus-visible:ring-inset active:scale-100! @max-5xl/notice:justify-start! @max-sm/notice:px-1!"
          >
            <span key={festival ? 'festival' : 'welcome'} className="anim-fade-up flex items-center motion-reduce:animate-none!">
              {show && (festival ? <FestivalNotice upcoming={upcoming} /> : <WelcomeNotice />)}
              <span className="ml-4 rounded-sm bg-white px-3 py-1.5 text-xs font-bold text-accent-press transition-colors group-hover:bg-white/90 @max-xl/notice:ml-2 @max-lg/notice:hidden">
                {festival ? (upcoming ? '查看活动' : '立即参与') : '立即领取'}
              </span>
            </span>
          </Btn>

          <div className="absolute right-3 flex items-center @max-3xl/notice:right-1">
            {rotate && (
              <>
                <Btn v="ghost" s="sm" className={iconButton} aria-label="上一条通知" onClick={switchNotice}><ChevronLeft size={16} /></Btn>
                <span className="num text-xs font-semibold text-white/85 @max-3xl/notice:hidden">{festival ? 1 : 2} / 2</span>
                <Btn v="ghost" s="sm" className={iconButton} aria-label="下一条通知" onClick={switchNotice}><ChevronRight size={16} /></Btn>
                <span aria-hidden className="mx-2 h-3 w-px bg-white/25 @max-3xl/notice:hidden" />
              </>
            )}
            <Btn v="ghost" s="sm" className={iconButton} aria-label="关闭活动通知栏" onClick={dismissBanner}><X size={16} /></Btn>
          </div>
        </section>
      </div>
    </div>
  )
}
