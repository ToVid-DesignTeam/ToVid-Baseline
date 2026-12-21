import { periodOf, type Period, type Plan } from './data'

// 北京时间，1 月 15 日全天可参加。
export const FESTIVAL_START = Date.parse('2026-12-24T00:00:00+08:00')
export const FESTIVAL_END = Date.parse('2027-01-16T00:00:00+08:00')
export const FESTIVAL_PERCENT = { month: 0, quarter: 15, year: 25 }

export function festivalPhase(now: number) {
  if (now < FESTIVAL_START) return 'upcoming'
  return now < FESTIVAL_END ? 'live' : 'ended'
}

/** 按当前套餐月额度计算，加赠随每个月的基础额度一起发放，不受席位数影响。 */
export function festivalOffer(plan: Plan, period: Period) {
  const percent = FESTIVAL_PERCENT[period]
  if (!plan.monthly || !percent) return
  const monthlyGift = Math.round(plan.beans * percent / 100)
  const monthly = plan.beans + monthlyGift
  const months = periodOf(period).months
  return { percent, monthlyGift, monthly, totalGift: monthlyGift * months, total: monthly * months }
}

export type FestivalOffer = NonNullable<ReturnType<typeof festivalOffer>>
