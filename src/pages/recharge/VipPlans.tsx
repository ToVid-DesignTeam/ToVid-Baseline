import { useState } from 'react'
import { AutoGrid, Btn, CheckIcon, Sparkles, Tag, X } from '@/aurora-kit'
import { TIERS, useUser, type Tier } from '@/app/user'
import TierEmblem from '@/app/TierEmblem'
import { PERIODS, PLANS, orderId, periodOf, planPrice, type OrderDraft, type Period, type Plan } from './data'

/** 会员套餐：5 张深色毛玻璃卡片横向并排（窄屏按宽度自动降列） */
export default function VipPlans({ onBuy }: { onBuy: (d: OrderDraft) => void }) {
  const { tier } = useUser()
  const cur = TIERS.indexOf(tier)
  return (
    // 顶部留白给推荐卡片的悬浮角标
    <AutoGrid min={208} max={5} gap={16} className="pt-3">
      {PLANS.map((p) => (
        <PlanCard key={p.tier} plan={p} rel={Math.sign(TIERS.indexOf(p.tier) - cur)} current={tier} onBuy={onBuy} />
      ))}
    </AutoGrid>
  )
}

/** rel：相对当前套餐的等级（-1 低于 / 0 当前 / 1 高于） */
function PlanCard({ plan, rel, current, onBuy }: { plan: Plan; rel: number; current: Tier; onBuy: (d: OrderDraft) => void }) {
  const [period, setPeriod] = useState<Period>('month')
  const free = plan.monthly === 0
  const p = periodOf(period)
  const { pay, original } = planPrice(plan, period)
  const isCur = rel === 0

  const buy = () => {
    const renew = isCur
    onBuy({
      id: orderId(),
      kind: 'vip',
      type: renew ? '续费' : '升级',
      label: `${renew ? '会员续费' : current === '免费体验' ? '会员开通' : '会员升级'} · ${plan.name} · ${p.name}`,
      content: renew ? `${plan.tier}会员 · ${p.name}续费` : `${current}会员升级${plan.tier}会员 · ${p.name}`,
      beans: plan.beans * p.months,
      beansNote: p.months > 1 ? `每月发放 ${plan.beans.toLocaleString()} × ${p.months} 个月` : '开通后立即到账',
      original,
      pay,
      tier: plan.tier,
      plan: plan.name,
      period: p.name,
      monthBeans: plan.beans,
      enterprise: plan.tier === '团队' || plan.tier === '旗舰',
    })
  }

  // 按钮层级：当前套餐弱化为文字按钮 → 低于当前套餐不可购买 → 推荐卡片主按钮 → 其余次级毛玻璃描边按钮
  const action = isCur ? (
    <Btn v="ghost" onClick={buy} disabled={free} className="w-full text-fg-3">
      {free ? '当前套餐' : '续费（当前套餐）'}
    </Btn>
  ) : rel < 0 ? (
    <Btn v="outline" disabled className="w-full">
      已包含在当前套餐
    </Btn>
  ) : plan.recommended ? (
    <Btn onClick={buy} className="w-full">
      {current === '免费体验' ? '立即开通' : '立即升级'}
    </Btn>
  ) : (
    <Btn v="outline" onClick={buy} className="w-full bg-[var(--glass)] backdrop-blur-md">
      {current === '免费体验' ? '立即开通' : '立即升级'}
    </Btn>
  )

  return (
    <article
      aria-label={`${plan.name}${plan.recommended ? '（推荐）' : ''}${isCur ? '（当前套餐）' : ''}`}
      className={`relative flex flex-col rounded-lg border bg-[var(--glass)] p-5 backdrop-blur-xl transition-[border-color,box-shadow] duration-300 ease-[var(--ease-ui8)] ${plan.recommended ? 'border-accent/70 shadow-[var(--shadow-glow)]' : 'border-line-2 hover:border-[var(--border-strong)]'}`}
    >
      {plan.recommended && (
        <span className="absolute -top-3 left-1/2 inline-flex h-6 -translate-x-1/2 items-center gap-0.5 rounded-full bg-linear-to-r from-accent to-blue pr-3 pl-2 text-[12px] font-semibold text-white shadow-[var(--shadow-glow)]">
          <Sparkles size={16} className="scale-75" />
          推荐
        </span>
      )}

      {/* 名称 + 简介 */}
      <div className="flex items-center gap-2.5">
        <TierEmblem tier={plan.tier} size={48} className="-my-2 -ml-1" />
        <span className="min-w-0 flex-1 truncate text-[16px] font-bold text-fg">{plan.name}</span>
        {isCur && <Tag tone="success">当前</Tag>}
      </div>
      <p className="mt-2 min-h-10 text-[12px] leading-5 text-fg-3">{plan.desc}</p>

      {/* 周期切换：胶囊分段选择器，选中态带微弱背光 */}
      {free ? (
        <div className="mt-4 flex h-9 items-center justify-center rounded-full bg-surface-2/60 text-[12px] text-fg-3">永久免费 · 无需订阅</div>
      ) : (
        <div role="radiogroup" aria-label={`${plan.name}付费周期`} className="mt-4 flex h-9 items-center gap-0.5 rounded-full bg-surface-2/60 p-0.5">
          {PERIODS.map((o) => {
            const on = o.k === period
            return (
              <Btn key={o.k} role="radio" aria-checked={on} v="ghost" s="sm" onClick={() => setPeriod(o.k)} className={`!h-8 flex-1 !rounded-full !px-0 ${on ? '!bg-accent/25 !text-fg shadow-[var(--shadow-glow)]' : 'bg-transparent'}`}>
                {o.name}
              </Btn>
            )
          })}
        </div>
      )}

      {/* 价格 */}
      <div className="mt-5 flex items-baseline gap-1">
        <span className="text-[16px] font-bold text-fg">¥</span>
        <span className="num text-[36px] leading-none font-bold text-fg">{pay.toLocaleString()}</span>
        {!free && <span className="text-[12px] text-fg-3">/{p.unit}</span>}
      </div>
      <div className="mt-2 flex h-5 items-center gap-1.5 text-[12px] text-fg-3">
        {free ? (
          '基础功能免费使用'
        ) : p.months > 1 ? (
          <>
            <span className="num line-through">¥{original.toLocaleString()}</span>
            <span className="text-success">立省 ¥{(original - pay).toLocaleString()}</span>
          </>
        ) : (
          <span>
            每月发放 <span className="num">{plan.beans.toLocaleString()}</span> 影豆
          </span>
        )}
      </div>

      <div className="mt-5">{action}</div>

      {/* 权益：拥有项主题色细线对勾，未拥有项低透明度叉号 + 文字降噪 */}
      <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
        {plan.perks.map((k) => (
          <li key={k.text} className={`flex items-start gap-2 text-[13px] leading-5 ${k.on ? 'text-fg-2' : 'text-fg-3 opacity-60'}`}>
            {k.on ? <CheckIcon size={16} className="mt-0.5 shrink-0 text-accent" /> : <X size={16} className="mt-0.5 shrink-0 opacity-60" />}
            <span className="sr-only">{k.on ? '包含：' : '不包含：'}</span>
            <span>{k.text}</span>
          </li>
        ))}
      </ul>
    </article>
  )
}
