import { useId, useState } from 'react'
import { AutoGrid, Btn, CheckIcon, Sparkles, Tag, X } from '@/aurora-kit'
import { TIERS, useUser, type Tier } from '@/app/user'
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
        <TierEmblem level={TIERS.indexOf(plan.tier)} />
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

/* ---------- 等级徽章：轮廓 + 材质 + 军衔条三重递进，一眼可辨高低 ---------- */

/** 盾形轮廓（32×32） */
const SHIELD = 'M16 2.5 27 6.6V15c0 7-4.7 12.3-11 14.5C9.7 27.3 5 22 5 15V6.6Z'
/** 金属材质：渐变上 → 下、描边、军衔条颜色 */
const METAL = [
  { from: '#EBB287', to: '#9C5A2B', edge: '#6E3A16', mark: '#5A2E10' }, // 铜
  { from: '#F4F7FB', to: '#98A5B7', edge: '#5F6B7D', mark: '#3C4757' }, // 银
  { from: '#FFE596', to: '#E09E18', edge: '#9A6200', mark: '#704500' }, // 金
]

/**
 * level 0–4 对应 免费体验 / 个人 / 创作者 / 团队 / 旗舰：
 * 灰色空白盾（无等级）→ 铜盾 1 条 → 银盾 2 条 → 金盾 3 条 → 黑金皇冠（突破盾形，最高级）。
 */
function TierEmblem({ level }: { level: number }) {
  const id = useId()
  if (level <= 0)
    return (
      <svg viewBox="0 0 32 32" className="size-8 shrink-0 text-fg-3" aria-hidden>
        <path d={SHIELD} fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.25} strokeLinejoin="round" />
      </svg>
    )
  if (level >= 4)
    return (
      <svg viewBox="0 0 32 32" className="size-8 shrink-0 drop-shadow-[0_2px_6px_rgba(245,184,46,0.45)]" aria-hidden>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3C4" />
            <stop offset="0.5" stopColor="#F5B82E" />
            <stop offset="1" stopColor="#B86F06" />
          </linearGradient>
        </defs>
        <path d="M3.5 10.5 10 16.2 16 5.5l6 10.7 6.5-5.7-2.6 15H6.1Z" fill={`url(#${id}g)`} stroke="#8A5300" strokeWidth={1} strokeLinejoin="round" />
        <rect x="6.1" y="23.4" width="19.8" height="3.6" rx="1" fill="#2A1F3D" stroke="#8A5300" strokeWidth={1} />
        <path d="M16 15.2 18.6 18.6 16 22l-2.6-3.4Z" fill="#2A1F3D" />
        {[
          [3.5, 10.5],
          [16, 5.5],
          [28.5, 10.5],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r={1.9} fill="#FFE596" stroke="#8A5300" strokeWidth={0.9} />
        ))}
      </svg>
    )
  const m = METAL[level - 1]
  // 军衔条在盾内垂直居中排列
  const ys = [[12.5], [10, 15.5], [8, 12.8, 17.6]][level - 1]
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={m.from} />
          <stop offset="1" stopColor={m.to} />
        </linearGradient>
      </defs>
      <path d={SHIELD} fill={`url(#${id}g)`} stroke={m.edge} strokeWidth={1} strokeLinejoin="round" />
      {ys.map((y) => (
        <path key={y} d={`M10.5 ${y}l5.5 3.8 5.5-3.8`} fill="none" stroke={m.mark} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}
