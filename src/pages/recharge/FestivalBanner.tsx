import { useEffect, useState } from 'react'
import { Btn, ChevronRight, Clock, Gift, IconBtn, Modal, ModalBody, TitleHead, useCompact } from '@/aurora-kit'
import artwork from './assets/double-festival.webp'
import { FESTIVAL_END, FESTIVAL_PERCENT, FESTIVAL_START } from '@/app/festival'

const { quarter, year } = FESTIVAL_PERCENT
const highlight = 'num mx-1.5 inline-block -skew-x-8 bg-linear-to-b from-white via-[color-mix(in_srgb,var(--warning)_42%,var(--color-white))] to-warning bg-clip-text text-5xl leading-none font-bold text-transparent'

function Countdown() {
  const [now, setNow] = useState(Date.now)
  const ended = now >= FESTIVAL_END
  useEffect(() => {
    if (ended) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [ended])

  const upcoming = now < FESTIVAL_START
  const label = ended ? '活动倒计时已结束' : upcoming ? '距活动开始' : '距活动结束'
  const seconds = Math.max(0, Math.ceil(((upcoming ? FESTIVAL_START : FESTIVAL_END) - now) / 1000))
  const parts = [
    { unit: '天', value: Math.floor(seconds / 86400) },
    { unit: '时', value: Math.floor(seconds / 3600) % 24 },
    { unit: '分', value: Math.floor(seconds / 60) % 60 },
    { unit: '秒', value: seconds % 60 },
  ]

  return (
    <div className="flex max-w-full flex-col gap-2">
      <div className="flex items-center gap-2 self-center text-sm font-medium">
        <Clock size={16} aria-hidden />{label}
      </div>
      {!ended && (
        <div role="timer" aria-label={label} className="flex flex-wrap gap-2">
          {parts.map(({ unit, value }) => (
            <div key={unit} className="flex min-w-12 flex-col items-center gap-1 rounded-md bg-black/45 px-2 py-2">
              <span className="num text-3xl leading-none font-bold">{String(value).padStart(2, '0')}</span>
              <span className="text-xs font-medium">{unit}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function FestivalBanner() {
  const [rules, setRules] = useState(false)
  const compact = useCompact()
  return (
    <>
      <div className={`relative isolate mx-auto flex min-h-40 w-full max-w-7xl flex-wrap items-center justify-between gap-4 overflow-hidden rounded-xl py-5 text-white ${compact ? 'px-6' : 'px-10'}`}>
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-linear-to-r from-accent-press via-[color-mix(in_srgb,var(--accent-press)_24%,var(--color-black))] via-60% to-[color-mix(in_srgb,var(--blue)_55%,var(--color-black))]">
          <div className="absolute -bottom-full -left-1/4 h-[160%] w-2/3 rounded-full bg-violet/70 blur-3xl" />
          <div className="absolute -top-1/2 -right-12 h-full w-1/4 rounded-full bg-accent/55 blur-3xl" />
          <img alt="" src={artwork} className="absolute top-0 left-[72%] h-full w-auto max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,black_27%,black_73%,transparent)]" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 font-bold text-accent-press">
              <Gift size={16} variant="solid" />双旦会员礼遇
            </span>
            <span className="num text-base font-semibold" aria-label="活动日期：12 月 24 日至 1 月 15 日，北京时间">12.24 — 01.15</span>
            <span aria-hidden className="h-3 w-px bg-white/35" />
            <Btn v="ghost" s="sm" onClick={() => setRules(true)} className="-mx-2 gap-0.5! rounded-full! px-2! text-sm! font-medium! text-white/90! hover:bg-white/15!">
              活动规则<ChevronRight size={16} />
            </Btn>
          </div>
          <div role="heading" aria-level={2} className={`my-2 flex flex-wrap items-baseline gap-x-5 gap-y-1 font-extrabold tracking-tight ${compact ? 'text-3xl' : 'text-4xl'}`}>
            <span>季付加赠<span className={highlight}>{quarter}%</span></span>
            <span>年付加赠<span className={highlight}>{year}%</span>影豆</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-medium text-white/90">
            <span>新购、续费、升级同享</span><span aria-hidden className="h-3.5 w-px bg-white/40" /><span>全功能解锁，文案免费畅写不限量</span>
          </div>
        </div>
        <Countdown />
      </div>
      <Modal open={rules} onClose={() => setRules(false)} size="md" label="双旦会员礼遇活动规则">
        <TitleHead title="双旦会员礼遇 · 活动规则" right={<IconBtn n="x" label="关闭" onClick={() => setRules(false)} />} />
        <ModalBody className="space-y-5 pt-5 text-sm leading-6 text-fg-2">
          <div>
            <p className="mb-1 font-semibold text-fg">活动时间与适用套餐</p>
            <p>活动时间：2026 年 12 月 24 日至 2027 年 1 月 15 日（北京时间）。</p>
            新购、续费或升级标准版、创作者版、团队版、旗舰版的月付、季付或年付套餐，均可享双旦权益。定制采购及单独加购席位不参加。
          </div>
          <div>
            <p className="mb-1 font-semibold text-fg">季付加赠 {quarter}%，年付加赠 {year}%</p>
            仅季付和年付加赠影豆，月付不加赠。赠送影豆在原套餐每月额度上额外增加，分摊至订阅期的每个月。首月影豆在付款后立即到账，之后每月随套餐发放，当月有效，不累计。
          </div>
          <div>
            <p className="mb-1 font-semibold text-fg">订阅期内再享两项权益</p>
            解锁全部创作功能、模型与模板。分镜脚本、字幕、口播文案等文本生成不限量，不消耗影豆；生成视频、图片等仍按正常标准消耗影豆。
          </div>
        </ModalBody>
      </Modal>
    </>
  )
}
