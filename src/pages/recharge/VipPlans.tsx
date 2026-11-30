import { useState } from 'react'
import { AutoGrid, Btn, CheckIcon, Headphones, Plus, Sparkles, Switch, Tag, WxBean, X, toast, useCompact } from '@/aurora-kit'
import { grantBeans } from '@/app/beans'
import { TIERS, daysToExpire, isEntTier, useUser, type Tier } from '@/app/user'
import { useGrid } from '@/aurora-kit/grid-kit'
import TierEmblem from '@/app/TierEmblem'
import AddSeatModal from './AddSeatModal'
import Editions, { EDITION_BAND } from './Editions'
import SalesModal, { type SalesTopic } from './SalesModal'
import SeatStepper from './SeatStepper'
import { PERIODS, PLANS, orderId, periodOf, planPrice, seatAddPrice, seatMonthly, type OrderDraft, type Period, type Plan } from './data'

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

/** 套餐分组：个人版（免费体验 / 个人 / 创作者）· 企业版（团队 / 旗舰） */
type Group = 'personal' | 'ent'
/** 会员卡片最大宽度：页面过宽时个人 / 企业会员卡片均不超过 432 */
const CARD_MAX = 432

/**
 * 会员套餐：顶部居中为付费周期切换，左侧为「团队版」开关（开启显示团队 / 旗舰，关闭显示个人套餐）；默认展示当前套餐所在分组。
 * 个人版 3 张卡片铺满；企业版 2 张卡片居中，卡片宽度与个人版一致，切换时不跳变（窄屏按宽度自动降列）。
 * 卡片内容按「名称 → 价格 → 席位配置 → 影豆额度 → 操作 → 权益」分区，各区块用子网格跨卡片对齐，便于横向对比。
 */
export default function VipPlans({ onBuy }: { onBuy: (d: OrderDraft) => void }) {
  const { tier } = useUser()
  const compact = useCompact()
  const { navOpen } = useGrid()
  const [period, setPeriod] = useState<Period>('month')
  const [group, setGroup] = useState<Group>(isEntTier(tier) ? 'ent' : 'personal')
  const [sales, setSales] = useState<SalesTopic | null>(null)
  const plans = PLANS.filter((p) => isEntTier(p.tier) === (group === 'ent'))
  const withEditions = group === 'ent' && period === 'year'
  const cards = (min: number) => (
    <AutoGrid min={min} max={plans.length} gap={16} className="pt-3">
      {plans.map((p) => (
        <PlanCard key={p.tier} plan={p} status={statusOf(p.tier, tier)} period={period} onBuy={onBuy} onSales={() => setSales(seatSales(p))} />
      ))}
    </AutoGrid>
  )
  return (
    <>
      {/* 与个人会员卡片组同宽居中：左侧「团队版」开关与体验版卡片左对齐，中间为付费周期 */}
      <div className="mx-auto mb-5 grid w-full grid-cols-[1fr_auto_1fr] items-center gap-4" style={{ maxWidth: CARD_MAX * 3 + 32 }}>
        {/* 开启显示团队（企业）会员套餐，关闭显示个人会员套餐 */}
        <label className="flex cursor-pointer items-center gap-2 justify-self-start text-[13px] font-semibold text-fg select-none">
          <Switch on={group === 'ent'} onChange={(v) => setGroup(v ? 'ent' : 'personal')} />
          团队版
        </label>
        <PeriodSwitch value={period} onChange={setPeriod} />
        <span aria-hidden />
      </div>
      {withEditions ? (
        // 团队版 · 年付：团队版 / 旗舰版与「企业年度方案」大卡片同排，宽度自适应；左栏宽度按 5 张卡片等宽分配（大卡片含内边距与外框），
        // 大卡片顶部色块条向上让出，内容与左侧卡片顶对齐；紧凑密度下上下排列
        <div
          key="ent-year"
          className="anim-fade-up mx-auto grid items-start gap-4"
          style={{ maxWidth: CARD_MAX * 5 + EDITION_GUTTER, paddingTop: compact ? 0 : EDITION_BAND - 12, gridTemplateColumns: compact ? 'minmax(0, 1fr)' : `calc((100% - ${EDITION_GUTTER}px) * 0.4 + 16px) minmax(0, 1fr)` }}
        >
          {cards(176)}
          <div style={compact ? undefined : { marginTop: 12 - EDITION_BAND }}>
            <Editions onSales={(e) => setSales({ text: `${e.name}为年度签约方案，暂不支持在线购买。请扫码添加企业顾问，获取方案详情与报价。`, sub: '顾问将协助你签约开通' })} />
          </div>
        </div>
      ) : (
        // 顶部留白给推荐卡片的悬浮角标；卡片最宽 432 并整体居中；企业版左侧菜单展开时固定按 432 计，收起时宽度 = 个人版两列 + 一个间距
        <div key={group} className="anim-fade-up mx-auto" style={{ maxWidth: group !== 'ent' ? CARD_MAX * 3 + 32 : navOpen || compact ? CARD_MAX * 2 + 16 : `min(${CARD_MAX * 2 + 16}px, calc((100% - 32px) / 3 * 2 + 16px))` }}>
          {cards(208)}
        </div>
      )}
      <SalesModal topic={sales} onClose={() => setSales(null)} />
    </>
  )
}

/** 团队版 · 年付同排布局中，除 5 张卡片宽度外的固定宽度：左右栏间距 16 + 左栏卡片间距 16 + 大卡片内边距 32、卡片间距 24、外框 2 */
const EDITION_GUTTER = 16 + 16 + 32 + 24 + 2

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
    <div role="radiogroup" aria-label="付费周期" className="flex h-10 items-center gap-0.5 rounded-full bg-surface-2/60 p-1 backdrop-blur-md">
      {/* 展示顺序：年付 → 季付 → 月付 */}
      {[...PERIODS].reverse().map((o) => {
        const on = o.k === value
        return (
          <Btn key={o.k} role="radio" aria-checked={on} v="ghost" s="sm" onClick={() => onChange(o.k)} className={`!h-8 gap-1.5 !rounded-full !px-5 ${on ? '!bg-accent/25 !text-fg shadow-[var(--shadow-glow)]' : 'bg-transparent'}`}>
            {o.name}
            {o.rate < 1 && <span className={`num text-[11px] font-bold ${o.k === 'year' ? 'text-danger' : 'text-success'}`}>{o.rate * 10} 折</span>}
          </Btn>
        )
      })}
    </div>
  )
}

function PlanCard({ plan, status, period, onBuy, onSales }: { plan: Plan; status: Status; period: Period; onBuy: (d: OrderDraft) => void; onSales: () => void }) {
  const user = useUser()
  const free = plan.monthly === 0
  const p = periodOf(period)
  const s = plan.seats
  const isCur = status === 'current'
  // 已购席位（当前套餐）；新购时选择席位总数，已购时选择本次加购数量
  const owned = isCur && s ? Math.max(user.seats, s.base) : 0
  const [pick, setPick] = useState(s?.base ?? 0)
  const [claimed, setClaimed] = useState(false)
  // 已购套餐：添加席位弹窗
  const [adding, setAdding] = useState(false)
  // 新购超过可自助购买的上限：引导联系销售
  const over = !!s && !isCur && pick > s.max

  const base = planPrice(plan, period, isCur ? owned : undefined)
  const total = planPrice(plan, period, pick)
  const yearSave = (() => {
    const y = planPrice(plan, 'year', isCur ? owned : undefined)
    return y.original - y.pay
  })()

  const buy = () => {
    const seats = s ? (isCur ? owned : pick) : undefined
    const { pay, original } = planPrice(plan, period, seats)
    const fromFree = user.tier === '免费体验'
    const up = status === 'upgrade' || (status === 'open' && fromFree)
    const verb = isCur ? '续费' : status === 'upgrade' ? '升级' : '开通'
    const seatTxt = seats ? ` · ${seats} 席` : ''
    onBuy({
      id: orderId(),
      kind: 'vip',
      type: isCur ? '续费' : up ? '升级' : '购买',
      label: `会员${verb} · ${plan.name} · ${p.name}${seatTxt}`,
      content: isCur ? `${plan.tier}会员 · ${p.name}续费${seatTxt}` : up ? `${user.tier}会员升级${plan.tier}会员 · ${p.name}${seatTxt}` : `开通${plan.tier}会员 · ${p.name}`,
      beans: plan.beans * p.months,
      beansNote: p.months > 1 ? `每月发放 ${plan.beans.toLocaleString()} × ${p.months} 个月` : '开通后立即到账',
      original,
      pay,
      tier: plan.tier,
      plan: plan.name,
      period: p.name,
      periodKey: period,
      monthBeans: plan.beans,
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

  const label = status === 'upgrade' ? '升级' : '开通'
  // 按钮层级：当前套餐为紫色续费 + 次要「添加席位」（弹窗内选择席位）→ 已包含不可购买 → 超出席位上限联系销售 → 免费领取 / 开通 / 升级统一为紫色主按钮
  const action = isCur ? (
    free ? (
      <Btn v="ghost" disabled className="w-full text-fg-3">
        当前套餐
      </Btn>
    ) : (
      <div className="flex flex-col gap-2">
        <Btn onClick={buy} className="w-full">
          续费（当前套餐）
        </Btn>
        {s && (
          <Btn v="secondary" onClick={() => setAdding(true)} className="w-full gap-1.5">
            <Plus size={16} />
            添加席位
          </Btn>
        )}
      </div>
    )
  ) : status === 'included' ? (
    <Btn v="outline" disabled className="w-full">
      已包含在当前套餐
    </Btn>
  ) : status === 'claim' ? (
    <Btn onClick={claim} disabled={claimed} className="w-full">
      {claimed ? '已领取' : '免费领取'}
    </Btn>
  ) : over ? (
    <Btn onClick={onSales} className="w-full gap-1.5">
      <Headphones size={16} />
      联系销售支持
    </Btn>
  ) : (
    <Btn onClick={buy} className="w-full">
      {label}
    </Btn>
  )

  return (
    <article
      aria-label={`${plan.name}${plan.recommended ? '（推荐）' : ''}${isCur ? '（当前套餐）' : ''}`}
      className={`relative row-span-6 grid grid-rows-subgrid gap-y-0 rounded-lg border bg-[var(--glass)] p-5 backdrop-blur-xl transition-[border-color,box-shadow] duration-300 ease-[var(--ease-ui8)] ${plan.recommended ? 'border-accent/70 shadow-[var(--shadow-glow)]' : 'border-line-2 hover:border-[var(--border-strong)]'}`}
    >
      {plan.recommended && (
        <span className="absolute -top-3 left-1/2 inline-flex h-6 -translate-x-1/2 items-center gap-0.5 rounded-full bg-linear-to-r from-accent to-blue pr-3 pl-2 text-[12px] font-semibold text-white shadow-[var(--shadow-glow)]">
          <Sparkles size={16} className="scale-75" />
          推荐
        </span>
      )}

      {/* ① 名称 + 定位 */}
      <div>
        <div className="flex items-center gap-2.5">
          <TierEmblem tier={plan.tier} size={48} className="-my-2 -ml-1" />
          <span className="min-w-0 flex-1 truncate text-[16px] font-bold text-fg">{plan.name}</span>
          {isCur && <Tag tone="success">当前</Tag>}
        </div>
        <p className="mt-2 text-[12px] leading-5 text-fg-3">{plan.desc}</p>
      </div>

      {/* ② 价格：周期价 + 折扣对比（月付提示年付优惠） */}
      <div className="mt-4">
        <div className="flex items-baseline gap-1">
          <span className="text-[16px] font-bold text-fg">¥</span>
          <span className="num text-[36px] leading-none font-bold text-fg">{base.pay.toLocaleString()}</span>
          {!free && <span className="text-[12px] text-fg-3">/{p.unit}</span>}
        </div>
        <div className="mt-2 flex min-h-5 flex-wrap items-center gap-x-1.5 text-[12px] leading-5 text-fg-3">
          {free ? (
            '永久免费 · 无需订阅'
          ) : p.months > 1 ? (
            <>
              <span className="num line-through">¥{base.original.toLocaleString()}</span>
              <span className="text-success">立省 ¥{(base.original - base.pay).toLocaleString()}</span>
            </>
          ) : (
            <span>
              年付享 7.5 折，立省 <span className="num">¥{yearSave.toLocaleString()}</span>
            </span>
          )}
          {isCur && s && owned > s.base && <span>· 含 {owned} 席</span>}
        </div>
      </div>

      {/* ③ 席位配置：仅团队版 / 旗舰版；个人套餐为空行（不占间距），保证下方区块跨卡片对齐 */}
      <div className={s ? 'mt-4' : ''}>
        {s && (
          <section aria-label={`${plan.name}席位`} className="rounded-md bg-surface-2/60 p-3">
            {status === 'included' || isCur ? (
              <p className="text-[12px] leading-5 text-fg-3">
                {isCur ? `当前 ${owned} 个席位，含管理员` : `内含 ${s.base} 个席位，含管理员`}
                <br />
                最多 {s.max} 席{isCur && owned < s.max ? ' · 可随时添加席位' : ''}
              </p>
            ) : (
              <>
                <SeatStepper value={pick} min={s.base} max={s.max} onChange={setPick} label={plan.name} />
                <p className={`mt-2.5 text-[12px] leading-5 ${over ? 'text-warning' : 'text-fg-3'}`}>
                  {over ? (
                    <>
                      超过 {s.max} 个席位
                      <br />
                      请联系销售支持
                    </>
                  ) : (
                    <>
                      内含 {s.base} 个席位，含管理员
                      <br />
                      最多 {s.max} 席 · 加购 ¥{yuan(seatMonthly(plan, period))}/席/月
                    </>
                  )}
                </p>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-[12px] text-fg-3">合计</span>
                  {over ? (
                    <span className="text-[13px] font-semibold text-warning">联系销售报价</span>
                  ) : (
                    <span className="num text-[16px] font-bold text-fg">¥{yuan(total.pay)}</span>
                  )}
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* ④ 影豆额度 */}
      <div className="mt-3 rounded-md bg-surface-2/60 p-3.5">
        <div className="text-[12px] text-fg-3">{plan.quota.label}</div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <WxBean size={16} />
          <span className="num text-[24px] leading-none font-bold text-fg">{plan.beans.toLocaleString()}</span>
          <span className="text-[12px] text-fg-2">{plan.quota.unit}</span>
        </div>
        <div className="mt-1.5 text-[12px] leading-5 text-fg-3">{plan.quota.note}</div>
      </div>

      {/* ⑤ 操作 */}
      <div className="mt-5">{action}</div>

      {/* ⑥ 权益：拥有项主题色细线对勾，未拥有项低透明度叉号 + 文字降噪 */}
      <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
        {plan.perks.map((k) => (
          <li key={k.text} className={`flex items-start gap-2 text-[13px] leading-5 ${k.on ? 'text-fg-2' : 'text-fg-3 opacity-60'}`}>
            {k.on ? <CheckIcon size={16} className="mt-0.5 shrink-0 text-accent" /> : <X size={16} className="mt-0.5 shrink-0 opacity-60" />}
            <span className="sr-only">{k.on ? '包含：' : '不包含：'}</span>
            <span>{k.text}</span>
          </li>
        ))}
      </ul>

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
    </article>
  )
}
