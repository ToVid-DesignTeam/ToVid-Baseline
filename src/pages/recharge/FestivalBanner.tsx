import { useEffect, useState } from 'react'
import { Btn, ChevronRight, Clock, Eye, Gift, IconBtn, Modal, ModalBody, TitleHead, useCompact } from '@/aurora-kit'
import artwork from './assets/double-festival.webp'
import { FESTIVAL_END, FESTIVAL_PERCENT, FESTIVAL_START, festivalPhase } from './festival'

// 仅在设计预览中可提前查看活动版。发布后按活动日期切换，预览选择不影响访客。
export function useFestival() {
  const [phase, setPhase] = useState(() => festivalPhase(Date.now()))
  const [preview, setPreview] = useState(() => {
    if (!import.meta.env.DEV) return false
    try {
      return sessionStorage.getItem('recharge.festivalPreview') !== 'off'
    } catch {
      return true
    }
  })

  useEffect(() => {
    if (phase === 'ended') return
    const deadline = phase === 'upcoming' ? FESTIVAL_START : FESTIVAL_END
    let timer: number
    function sync() {
      const now = Date.now()
      setPhase(festivalPhase(now))
      // 分段等待，避免较长的预热期超出浏览器定时器上限。
      if (now < deadline) timer = window.setTimeout(sync, Math.min(deadline - now, 864e5))
    }
    sync()
    return () => window.clearTimeout(timer)
  }, [phase])

  const active = import.meta.env.DEV ? preview && phase !== 'ended' : phase === 'live'
  const toggle = () => {
    setPreview(!preview)
    try {
      sessionStorage.setItem('recharge.festivalPreview', preview ? 'off' : 'on')
    } catch {
      // 禁用存储时仍可在当前页面切换。
    }
  }
  const control = import.meta.env.DEV && phase !== 'ended' && (
    <Btn v="ghost" s="sm" onClick={toggle} title={active ? '切换至常规版' : '切换至双旦活动版'}>
      <Eye size={16} />{active ? '预览常规版' : '预览双旦活动版'}
    </Btn>
  )
  return { active, control, upcoming: phase === 'upcoming' }
}

function Countdown({ upcoming }: { upcoming: boolean }) {
  const deadline = upcoming ? FESTIVAL_START : FESTIVAL_END
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000))
  const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]

  return (
    <div className="shrink-0">
      <div className="mb-2.5 flex items-center justify-center gap-2 text-sm font-medium text-white/95">
        <span className="mr-1 h-px w-12 bg-linear-to-r from-transparent to-white/45" />
        <Clock size={16} />{upcoming ? '距活动开始' : '距活动结束'}
        <span className="ml-1 h-px w-12 bg-linear-to-l from-transparent to-white/45" />
      </div>
      <div role="timer" className="flex items-center gap-4">
        {['天', '时', '分', '秒'].map((unit, i) => (
          <div key={unit} className="relative flex h-19 min-w-14 flex-col items-center justify-center gap-1 rounded-md bg-linear-to-b from-white/23 to-white/10 px-2 backdrop-blur-md">
            {i !== 0 && <span aria-hidden className="num absolute -left-4 flex w-4 justify-center text-2xl font-bold text-white/65">:</span>}
            <span className="num text-4xl leading-none font-bold">{String(parts[i]).padStart(2, '0')}</span>
            <span className="text-xs font-medium text-white/80">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const { quarter, year } = FESTIVAL_PERCENT
const highlight = 'num mx-1.5 inline-block -skew-x-8 bg-linear-to-b from-white via-[color-mix(in_srgb,var(--warning)_42%,var(--color-white))] to-warning bg-clip-text text-5xl leading-none font-bold text-transparent'

export default function FestivalBanner({ upcoming }: { upcoming: boolean }) {
  const [rules, setRules] = useState(false)
  const compact = useCompact()
  return (
    <>
      <div className={`relative isolate mx-auto flex min-h-40 w-full max-w-7xl items-center justify-between overflow-hidden rounded-xl py-5 text-white ${compact ? 'px-8' : 'px-10'}`}>
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-linear-to-r from-accent-press via-[color-mix(in_srgb,var(--accent-press)_24%,var(--color-black))] via-60% to-[color-mix(in_srgb,var(--blue)_55%,var(--color-black))]">
          <div className="absolute -bottom-full -left-1/4 h-[160%] w-2/3 rounded-full bg-violet/70 blur-3xl" />
          <div className="absolute -top-1/2 -right-12 h-full w-1/4 rounded-full bg-accent/55 blur-3xl" />
          <img alt="" src={artwork} className="absolute top-0 left-[59%] h-full w-auto max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,black_27%,black_73%,transparent)]" />
        </div>
        <div>
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 font-bold text-accent-press">
              <Gift size={16} variant="solid" />双旦会员礼遇
            </span>
            <span className="num text-base font-semibold">12.24 — 01.15</span>
            <span aria-hidden className="h-3 w-px bg-white/35" />
            <Btn v="ghost" s="sm" onClick={() => setRules(true)} className="-mx-2 gap-0.5! rounded-full! px-2! text-sm! font-medium! text-white/90! hover:bg-white/15!">
              活动规则<ChevronRight size={16} />
            </Btn>
          </div>
          <div role="heading" aria-level={2} className={`my-2 flex items-baseline gap-5 font-extrabold tracking-tight ${compact ? 'text-3xl' : 'text-4xl'}`}>
            <span>季付加赠<span className={highlight}>{quarter}%</span></span>
            <span>年付加赠<span className={highlight}>{year}%</span>影豆</span>
          </div>
          <div className="flex items-center gap-3 text-base font-medium text-white/90">
            新购、续费、升级同享<span aria-hidden className="h-3.5 w-px bg-white/40" />全功能解锁，文案免费畅写不限量
          </div>
        </div>
        <Countdown upcoming={upcoming} />
      </div>
      <Modal open={rules} onClose={() => setRules(false)} size="md" label="双旦会员礼遇活动规则">
        <TitleHead title="双旦会员礼遇 · 活动规则" right={<IconBtn n="x" label="关闭" onClick={() => setRules(false)} />} />
        <ModalBody className="space-y-5 pt-5 text-sm leading-6 text-fg-2">
          <div>
            <p className="mb-1 font-semibold text-fg">活动时间与适用套餐</p>
            2026 年 12 月 24 日至 2027 年 1 月 15 日（北京时间），新购、续费或升级标准版、创作者版、团队版、旗舰版的季付或年付套餐均可参加。月付、定制采购及单独加购席位不参加。
          </div>
          <div>
            <p className="mb-1 font-semibold text-fg">季付加赠 {quarter}%，年付加赠 {year}%</p>
            赠送影豆在原套餐每月额度上额外增加，分摊至订阅期的每个月。首月影豆在付款后立即到账，之后每月随套餐发放，当月有效，不累计。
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
