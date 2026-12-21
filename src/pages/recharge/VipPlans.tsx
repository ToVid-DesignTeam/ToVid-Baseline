import { useState, type KeyboardEvent } from 'react'
import { AutoGrid, Btn, Headphones, Plus, UnderlineTabs, toast } from '@/aurora-kit'
import { grantBeans } from '@/app/beans'
import { TIERS, daysToExpire, isEntTier, useUser, type Tier } from '@/app/user'
import AddSeatModal from './AddSeatModal'
import { EditionCard } from './Editions'
import { PerkDisclosure } from './PerkList'
import SalesModal, { type SalesTopic } from './SalesModal'
import PricingCard from './PricingCard'
import SeatStepper from './SeatStepper'
import { festivalOffer } from './festival'
import { EDITIONS, PERIODS, PLANS, orderId, periodDiscount, periodOf, planPrice, seatAddPrice, seatMonthly, type OrderDraft, type Period, type Plan } from './data'

/** 相对当前套餐的状态：当前 / 已包含（同类低等级）/ 升级 / 开通 / 免费领取 */
type Status = 'current' | 'included' | 'upgrade' | 'open' | 'claim'

/** 个人套餐（免费 / 个人 / 创作者）与企业套餐（团队 / 旗舰）分属不同空间：同类内比较等级，跨类可单独开通 */
function statusOf(plan: Tier, cur: Tier): Status {
  if (plan === cur) return 'current'
  const same = isEntTier(plan) === isEntTier(cur)
  if (same && TIERS.indexOf(plan) < TIERS.indexOf(cur)) return 'included'
  if (plan === '免费体验') return 'claim'
  return cur === '免费体验' || (isEntTier(cur) && !isEntTier(plan)) ? 'open' : 'upgrade'
}

const yuan = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })

const GROUPS = [
  { key: 'personal', label: '个人订阅' },
  { key: 'enterprise', label: '企业订阅' },
  { key: 'custom', label: '定制采购' },
] as const
export type PlanGroup = (typeof GROUPS)[number]['key']

type Props = {
  group: PlanGroup
  festival: boolean
  onGroupChange: (group: PlanGroup) => void
  onBuy: (draft: OrderDraft) => void
}

function navigateOptions(event: KeyboardEvent<HTMLDivElement>) {
  const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!direction) return
  const options = Array.from(event.currentTarget.querySelectorAll('button'))
  const index = options.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  event.preventDefault()
  const next = options[(index + direction + options.length) % options.length]
  next.focus()
  next.click()
}

/** 个人与企业订阅共用付费周期；定制采购始终为年度签约。 */
export default function VipPlans({ group, onGroupChange, onBuy, festival }: Props) {
  const { tier } = useUser()
  const [period, setPeriod] = useState<Period>('year')
  const [sales, setSales] = useState<SalesTopic | null>(null)
  const selected = GROUPS.findIndex((g) => g.key === group)
  const enterprise = group === 'enterprise'
  const custom = group === 'custom'
  const plans = PLANS.filter((p) => isEntTier(p.tier) === enterprise)

  return (
    <>
      <div onKeyDown={navigateOptions} className="flex justify-center [&_[role=tablist]]:gap-12 [&_[role=tab]]:text-[22px] [&_[role=tab]]:font-bold [&_[role=tab]>span]:hidden">
        <UnderlineTabs tabs={GROUPS.map((g) => g.label)} value={selected} onChange={(i) => onGroupChange(GROUPS[i].key)} />
      </div>
      {!custom && <PeriodSwitch value={period} onChange={setPeriod} />}
      <div key={group} role="tabpanel" aria-label={GROUPS[selected].label} className="anim-fade-up mt-6 motion-reduce:animate-none!">
        <PerkDisclosure>
          <AutoGrid min={280} max={custom ? EDITIONS.length : plans.length} className={`mx-auto ${enterprise ? 'max-w-4xl' : 'max-w-7xl'}`}>
            {custom
              ? EDITIONS.map((e) => (
                  <EditionCard key={e.name} e={e} onSales={() => setSales({ text: `${e.name}为年度签约方案，暂不支持在线购买。请扫码添加企业顾问，获取方案详情与报价。`, sub: '顾问将协助你签约开通' })} />
                ))
              : plans.map((p) => (
                  <PlanCard key={p.tier} plan={p} status={statusOf(p.tier, tier)} period={period} festival={festival} onBuy={onBuy} onSales={() => setSales(seatSales(p))} />
                ))}
          </AutoGrid>
        </PerkDisclosure>
      </div>
      <SalesModal topic={sales} onClose={() => setSales(null)} />
    </>
  )
}

/** 席位超出自助购买上限时的咨询说明 */
const seatSales = (p: Plan): SalesTopic => ({
  text: (
    <>
      {p.name}最多可自助购买 <span className="num font-semibold text-fg">{p.seats?.max}</span> 个席位。需要更多席位，请扫码添加销售顾问，为你定制企业方案与报价。
    </>
  ),
  sub: '顾问将协助你开通更多席位',
})

/** 付费周期：全部套餐共用一个切换，折扣直接标在选项上 */
function PeriodSwitch({ value, onChange }: { value: Period; onChange: (k: Period) => void }) {
  return (
    <div role="radiogroup" aria-label="付费周期" onKeyDown={navigateOptions} className="mx-auto mt-4 grid max-w-md grid-cols-3 rounded-full bg-surface/80 p-1 [[data-theme=light]_&]:bg-surface-2">
      {PERIODS.map((o) => {
        const on = o.k === value
        return (
          <Btn key={o.k} role="radio" aria-checked={on} tabIndex={on ? 0 : -1} v="ghost" s="sm" onClick={() => onChange(o.k)}
            className={`relative rounded-full! px-2! text-sm! after:absolute after:inset-x-0 after:-inset-y-1.5 ${on ? 'bg-surface-3! text-fg! shadow-[var(--shadow-2)] [[data-theme=light]_&]:bg-surface!' : 'hover:bg-surface/50!'}`}>
            {o.name}
            {o.rate < 1 && <span className={`text-sm font-medium ${on ? 'text-blue' : 'text-fg-3'}`}>{periodDiscount(o.k)}</span>}
          </Btn>
        )
      })}
    </div>
  )
}

function PlanCard({ plan, status, period, festival, onBuy, onSales }: { plan: Plan; status: Status; period: Period; festival: boolean; onBuy: (d: OrderDraft) => void; onSales: () => void }) {
  const user = useUser()
  const free = plan.monthly === 0
  const p = periodOf(period)
  const s = plan.seats
  const isCur = status === 'current'
  // 续费按已有席位数计费，加购由独立弹窗处理。
  const owned = isCur && s ? Math.max(user.seats, s.base) : 0
  const [pick, setPick] = useState(s?.base ?? 0)
  const [claimed, setClaimed] = useState(false)
  // 已购套餐：添加席位弹窗
  const [adding, setAdding] = useState(false)
  // 新购超过可自助购买的上限：引导联系销售
  const over = !!s && !isCur && pick > s.max

  const seats = s && !over ? (isCur ? owned : pick) : undefined
  const { pay, original } = planPrice(plan, period, seats)
  const annual = planPrice(plan, 'year', seats)
  const offer = festival ? festivalOffer(plan, period) : undefined
  const monthBeans = offer?.monthly ?? plan.beans
  const periodBeans = offer?.total ?? plan.beans * p.months
  const name = festival && plan.tier === '个人' ? '标准版' : plan.name

  const buy = () => {
    const fromFree = user.tier === '免费体验'
    const up = status === 'upgrade' || (status === 'open' && fromFree)
    const verb = isCur ? '续费' : status === 'upgrade' ? '升级' : '开通'
    const seatTxt = seats ? ` · ${seats} 席` : ''
    onBuy({
      id: orderId(),
      kind: 'vip',
      type: isCur ? '续费' : up ? '升级' : '购买',
      label: `会员${verb} · ${name} · ${p.name}${seatTxt}`,
      content: isCur ? `${plan.tier}会员 · ${p.name}续费${seatTxt}` : up ? `${user.tier}会员升级${plan.tier}会员 · ${p.name}${seatTxt}` : `开通${plan.tier}会员 · ${p.name}`,
      beans: periodBeans,
      beansNote: p.months > 1 ? `每月发放 ${monthBeans.toLocaleString()} × ${p.months} 个月` : '开通后立即到账',
      original,
      pay,
      tier: plan.tier,
      plan: name,
      period: p.name,
      periodKey: period,
      monthBeans,
      offer,
      enterprise: isEntTier(plan.tier),
      seats,
    })
  }

  const addSeats = (addN: number) => {
    if (!s) return
    const days = daysToExpire()
    const addPay = seatAddPrice(plan, user.period, addN, days)
    setAdding(false)
    onBuy({
      id: orderId(),
      kind: 'seats',
      type: '购买',
      label: `增加席位 · ${plan.name} · ${addN} 席`,
      content: `${plan.name} · 增加 ${addN} 个席位（${owned} → ${owned + addN} 席）`,
      beans: 0,
      original: addPay,
      pay: addPay,
      tier: plan.tier,
      plan: plan.name,
      seatAdd: { from: owned, to: owned + addN, days, unit: seatMonthly(plan, user.period) },
    })
  }

  const claim = () => {
    grantBeans(plan.beans)
    setClaimed(true)
    toast.success(`已领取${plan.name}，${plan.beans} 影豆已到账，7 天内有效`)
  }

  const labels: Record<Status, string> = {
    current: free ? '当前套餐' : `续费${name}`,
    included: '已包含在当前套餐',
    claim: claimed ? '已领取' : '免费领取',
    open: `开通${name}`,
    upgrade: `升级至${name}`,
  }
  const priceNote = free ? '免费体验 7 天 · 无需订阅'
    : over ? '基础套餐价格，更多席位请咨询销售'
    : p.months > 1 ? `折合 ¥${yuan(pay / p.months)} / 月`
    : `年付享 ${periodDiscount('year')}，立省 ¥${yuan(annual.original - annual.pay)}`

  const seatOptions = s && (
    <section aria-label={`${plan.name}席位`} className="mt-4 text-sm text-fg">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span>{isCur ? `当前 ${owned} 个席位` : `含 ${s.base} 个席位`}（含管理员）</span>
        {isCur ? (
          <Btn v="secondary" s="sm" onClick={() => setAdding(true)} className="gap-1 rounded-full!">
            <Plus size={16} />添加席位
          </Btn>
        ) : status !== 'included' && (
          <SeatStepper value={pick} min={s.base} max={s.max} onChange={setPick} label={plan.name} className="w-32" numClassName="" />
        )}
      </div>
      <p className={`mt-1 text-xs leading-5 ${over ? 'text-warning' : 'text-fg-2'}`}>
        {over ? `超过 ${s.max} 个席位，请联系销售支持`
          : `最多 ${s.max} 席${isCur || status === 'included' ? '' : ` · 加购 ¥${yuan(seatMonthly(plan, period))}/席/月`}`}
      </p>
    </section>
  )

  return (
    <>
      <PricingCard
        product={plan}
        offer={offer}
        periodBeans={periodBeans}
        festivalPerks={festival && !free}
        festivalPersonal={festival && !isEntTier(plan.tier)}
        current={isCur}
        price={pay}
        original={over ? undefined : original}
        unit={free ? undefined : p.unit}
        priceNote={priceNote}
        seats={seatOptions}
        action={over ? <><Headphones size={16} />联系销售支持</> : labels[status]}
        disabled={status === 'included' || (isCur && free) || claimed}
        onAction={over ? onSales : status === 'claim' ? claim : buy}
      />

      {isCur && s && (
        <AddSeatModal
          open={adding}
          plan={plan}
          owned={owned}
          onClose={() => setAdding(false)}
          onConfirm={addSeats}
          onSales={() => (setAdding(false), onSales())}
        />
      )}
    </>
  )
}
