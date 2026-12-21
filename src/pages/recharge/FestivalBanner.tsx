import { useState } from 'react'
import { Btn, ChevronRight, Gift, IconBtn, Modal, ModalBody, TitleHead, useCompact } from '@/aurora-kit'
import artwork from './assets/double-festival.webp'
import { FESTIVAL_PERCENT } from '@/app/festival'

const { quarter, year } = FESTIVAL_PERCENT
const highlight = 'num mx-1.5 inline-block -skew-x-8 bg-linear-to-b from-white via-[color-mix(in_srgb,var(--warning)_42%,var(--color-white))] to-warning bg-clip-text text-5xl leading-none font-bold text-transparent'

export default function FestivalBanner() {
  const [rules, setRules] = useState(false)
  const compact = useCompact()
  return (
    <>
      <div className={`relative isolate mx-auto flex min-h-40 w-full max-w-7xl items-center justify-between overflow-hidden rounded-xl py-5 text-white ${compact ? 'px-8' : 'px-10'}`}>
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-linear-to-r from-accent-press via-[color-mix(in_srgb,var(--accent-press)_24%,var(--color-black))] via-60% to-[color-mix(in_srgb,var(--blue)_55%,var(--color-black))]">
          <div className="absolute -bottom-full -left-1/4 h-[160%] w-2/3 rounded-full bg-violet/70 blur-3xl" />
          <div className="absolute -top-1/2 -right-12 h-full w-1/4 rounded-full bg-accent/55 blur-3xl" />
          <img alt="" src={artwork} className="absolute top-0 left-[72%] h-full w-auto max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,black_27%,black_73%,transparent)]" />
        </div>
        <div>
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 font-bold text-accent-press">
              <Gift size={16} variant="solid" />双旦会员礼遇
            </span>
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
      </div>
      <Modal open={rules} onClose={() => setRules(false)} size="md" label="双旦会员礼遇活动规则">
        <TitleHead title="双旦会员礼遇 · 活动规则" right={<IconBtn n="x" label="关闭" onClick={() => setRules(false)} />} />
        <ModalBody className="space-y-5 pt-5 text-sm leading-6 text-fg-2">
          <div>
            <p className="mb-1 font-semibold text-fg">适用套餐</p>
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
