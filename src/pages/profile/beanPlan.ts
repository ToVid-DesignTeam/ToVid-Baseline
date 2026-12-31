import { initialBeans, type useBeanChanges } from '@/app/beans'
import { type Tier, type User } from '@/app/user'
import { periodOf, PLANS } from '@/pages/recharge/data'

export const sources = { gift: '赠送', member: '会员', recharge: '充值' } as const
export type Bucket = keyof typeof sources
export const buckets = Object.keys(sources) as Bucket[]
export const formatBeans = (n: number) => n.toLocaleString('zh-CN')
export const demoNow = Date.now()
export const hoursAgo = (n: number) => demoNow - n * 3600_000

/** 按原账单日计算每期边界，不把一个月当作 30 天，也不让短月改变后续账单日。 */
export function billingDate(anchor: number, months: number) {
  const d = new Date(anchor)
  const year = d.getFullYear()
  const month = d.getMonth() + months
  const last = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(d.getDate(), last)).getTime()
}

type FrozenPlan = { tier: Tier; balance: number; days: number; pending: number }

// 账户演示数据没有升级前的套餐快照。已发未用的余额与未发期数分开，不写入可用余额。
const frozenExamples: Partial<Record<Tier, FrozenPlan>> = {
  创作者: { tier: '个人', balance: 680, days: 26, pending: 2 },
  团队: { tier: '创作者', balance: 1280, days: 26, pending: 3 },
  旗舰: { tier: '团队', balance: 2280, days: 26, pending: 3 },
}

const quota = (tier: Tier) => PLANS.find((p) => p.tier === tier)!.beans

export function membershipPlan({ tier, expire, period }: User) {
  // 现有账户的 expire 为最后一个有效日；以次日 00:00 为结束边界推算演示账单周期。
  const end = new Date(`${expire}T00:00:00`)
  end.setDate(end.getDate() + 1)
  const once = tier === '免费体验'
  const count = once ? 1 : periodOf(period).months
  const periods = Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    at: once ? end.getTime() - 7 * 864e5 : billingDate(end.getTime(), i - count),
    until: billingDate(end.getTime(), i - count + 1),
  }))
  const current = periods.find((p) => p.at <= demoNow && demoNow < p.until)
  const future = periods.filter((p) => p.at > demoNow)
  const previous = frozenExamples[tier]
  return {
    tier, expire, once, periods, current, future,
    amount: quota(tier),
    frozen: current && previous ? { ...previous, amount: quota(previous.tier) } : undefined,
  }
}
export type MembershipPlan = ReturnType<typeof membershipPlan>

export type Batch = { bucket: Bucket; name: string; left: number; at: number; until?: number }

export const giftReward = { name: '创作活动奖励', at: hoursAgo(8), amount: 1480, until: hoursAgo(8) + 7 * 864e5 }

// 与影豆记录的演示充值订单共用同一批次时间。一年按日历计算，独立于会员升级与恢复。
export const recharges = [
  { name: '充值订单 OD20250112123008', at: hoursAgo(24 * 330), amount: 2000, left: initialBeans.recharge - 3000 },
  { name: '充值订单 OD20250425141806', at: hoursAgo(620), amount: 2000, left: 2000 },
  { name: '充值订单 OD20250530184510', at: hoursAgo(170), amount: 1000, left: 1000 },
].map((r) => ({ ...r, until: billingDate(r.at, 12) }))

const earliestFirst = (a: Batch, b: Batch) => (a.until ?? Infinity) - (b.until ?? Infinity)

export function availableBatches(plan: MembershipPlan, changes: ReturnType<typeof useBeanChanges>) {
  const batches: Batch[] = [
    { ...giftReward, bucket: 'gift', left: initialBeans.gift },
    { bucket: 'member', name: '本期会员发放', left: initialBeans.member, at: plan.current?.at ?? demoNow, until: plan.current?.until },
    ...recharges.map((r): Batch => ({ ...r, bucket: 'recharge' })),
  ]
  batches.sort(earliestFirst)
  // 余额仓库已按赠送、会员、充值拆账；这里只在同一来源内按到期顺序分摊。
  for (const { before, after, at } of [...changes].reverse()) {
    for (const bucket of buckets) {
      let spent = before[bucket] - after[bucket]
      if (spent < 0) batches.push({ bucket, name: `${sources[bucket]}到账`, left: -spent, at })
      if (spent <= 0) continue
      for (const batch of batches) {
        if (batch.bucket !== bucket) continue
        const used = Math.min(spent, batch.left)
        batch.left -= used
        spent -= used
        if (!spent) break
      }
    }
  }
  return batches.filter((b) => b.left > 0)
}
