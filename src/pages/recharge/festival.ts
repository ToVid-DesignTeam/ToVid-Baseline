import { FESTIVAL_PERCENT } from '@/app/festival'
import { periodOf, type Period, type Plan } from './data'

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
