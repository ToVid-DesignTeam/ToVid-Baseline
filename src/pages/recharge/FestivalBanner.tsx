import { useEffect, useState } from 'react'
import { Btn, ChevronRight, Clock, Gift, IconBtn, Modal, ModalBody, TitleHead, useCompact } from '@/aurora-kit'
import artwork from './assets/double-festival.webp'
import { FESTIVAL_DATES_LONG, FESTIVAL_DATES_SHORT, FESTIVAL_END, FESTIVAL_PERCENT } from '@/app/festival'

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

  const label = ended ? '活动倒计时已结束' : '距活动结束'
  const seconds = Math.max(0, Math.ceil((FESTIVAL_END - now) / 1000))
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
          <img alt="" src={artwork} className="absolute top-0 left-[65%] h-full w-auto max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,black_27%,black_73%,transparent)]" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 font-bold text-accent-press">
              <Gift size={16} variant="solid" />双旦会员礼遇
            </span>
            <span className="num text-base font-semibold" aria-label={`活动日期：${FESTIVAL_DATES_LONG}`}>{FESTIVAL_DATES_SHORT}</span>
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
      <Modal open={rules} onClose={() => setRules(false)} width={580} label="双旦会员礼遇活动规则">
        <TitleHead title="双旦会员礼遇 · 活动规则" right={<IconBtn n="x" label="关闭" onClick={() => setRules(false)} />} />
        <ModalBody className="h-[500px] flex-initial! space-y-5 pt-5 text-sm leading-6 text-fg-2 [&_strong]:font-semibold [&_strong]:text-fg [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_li::marker]:text-fg-2">
          <blockquote className="border-s-2 border-line-2 ps-3">
            本活动为平台双旦专属会员促销，所有参与本活动的用户，即表示已阅读、理解并同意本活动全部规则，活动最终解释权归平台所有。
          </blockquote>
          <section className="space-y-2">
            <h3 className="text-base font-semibold text-fg">一、活动时间</h3>
            <p>活动周期：<strong>{FESTIVAL_DATES_LONG.replace('至 ', ' 00:00 — ').replace('（北京时间）', ' 23:59:59（北京时间）')}</strong>。以订单实际支付成功时间为准；支付时间不在该时间段内，不享受本次活动赠豆及附加权益。本活动内的文本生成限免权益为<strong>双旦活动期间限时权益</strong>，活动周期届满后，该限免权益自动失效，相关文本生成功能将恢复平台原有消耗规则。</p>
          </section>
          <section className="space-y-2">
            <h3 className="text-base font-semibold text-fg">二、参与对象</h3>
            <p>活动期间，在平台完成<strong>新购、续费、升级</strong>标准版、创作者版、团队版、旗舰版会员套餐的账号均可参与本活动；定制采购、单独加购席位不参与本次赠豆活动。</p>
            <blockquote className="border-s-2 border-line-2 ps-3">升级定义：指从更低会员等级升级至更高等级，按升级后所选套餐参与活动。月付会员：不参与本次双旦赠豆活动，可享受本次活动两项附加权益；季付、年付会员可同时享受赠豆 + 两项附加权益。</blockquote>
          </section>
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-fg">三、活动权益内容</h3>
            <div className="space-y-2">
              <h4 className="font-semibold text-fg">3.1 赠影豆规则</h4>
              <ol>
                <li>活动期内购买季付套餐，赠送<strong>{quarter}% 比例影豆</strong>；购买年付套餐，赠送<strong>{year}% 比例影豆</strong>。赠豆基数为该套餐周期内本身包含的月度影豆总和。</li>
                <li><strong>赠送影豆发放方式：所有赠送影豆，平均分摊至本次会员周期内每个自然月发放至账户</strong>，每月对应时间自动到账，可查看发放记录。</li>
                <li>套餐本身自带的基础影豆，按照原有会员规则正常发放，不受本次活动影响。</li>
              </ol>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-fg">3.2 随单附加通用权益（活动期内有效）</h4>
              <p>本次活动期间，符合条件的会员均可解锁以下两项权益：</p>
              <ol>
                <li><strong>全功能解锁：</strong>开放全部创作模型、功能模块、模板资源；</li>
                <li><strong>文本生成不限量：</strong>分镜脚本、字幕、口播文案等文本类生成任务免影豆消耗、不限次数使用；视频生成、图片生成等多媒体生成任务，仍按平台原有规则正常扣减影豆。</li>
              </ol>
              <blockquote className="border-s-2 border-line-2 ps-3">特别说明：上述两项附加权益为双旦期间限时权益，权益有效期与本次活动时间保持一致，活动结束后自动失效，恢复对应会员等级常态权限与消耗规则，不受会员本身到期时间影响。</blockquote>
            </div>
          </section>
          <section className="space-y-2">
            <h3 className="text-base font-semibold text-fg">四、重要限制与特殊说明</h3>
            <ol>
              <li><strong>优惠互斥：</strong>本活动赠豆及附加权益，<strong>不可与其他会员优惠、优惠券、其他赠豆活动叠加使用</strong>；一笔订单仅可享受一类促销福利。</li>
              <li><strong>权益绑定账号：</strong>本次活动赠送影豆、附加权益仅限下单支付的账号使用，<strong>不可转让、不可拆分、不可折现、不可提现，不支持跨账号转移。</strong></li>
              <li><strong>退款规则：</strong>本次活动订单一经支付成功，不支持退款。</li>
              <li><strong>影豆有效期：</strong>本次活动赠送影豆有效期与本次会员套餐周期保持一致，<strong>会员到期，未使用完毕的赠送影豆自动清零，不予结转至下一周期、不予补发</strong>；基础套餐影豆遵循原有会员协议有效期。</li>
              <li><strong>异常情形处理：</strong>如系统延迟导致赠豆未按时发放，请耐心等待；严禁刷单、恶意套利、多账号批量薅取活动福利，一经核实平台有权收回全部活动权益，限制账号功能。</li>
              <li><strong>活动变更：</strong>如遇系统故障、不可抗力，平台有权对活动规则做调整，调整会在活动页面进行公示，不影响已经支付完成订单的权益。</li>
            </ol>
          </section>
        </ModalBody>
      </Modal>
    </>
  )
}
