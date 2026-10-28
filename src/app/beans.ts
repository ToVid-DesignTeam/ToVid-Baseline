import { useSyncExternalStore } from 'react'

/** 影豆余额（临时数据，接入账户体系后替换）：按来源分账，total 为本周期获得的影豆总数 */
export type Beans = { total: number; member: number; recharge: number; gift: number }

let beans: Beans = { total: 20000, member: 8000, recharge: 3860, gift: 1000 }
const subs = new Set<() => void>()

export const beansLeft = (b: Beans = beans) => b.member + b.recharge + b.gift

export function useBeans() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => beans,
  )
}

/** 发放赠送影豆（如新人福利）：计入赠送余额与本周期总数 */
export function grantBeans(n: number) {
  if (n <= 0) return
  beans = { ...beans, gift: beans.gift + n, total: beans.total + n }
  subs.forEach((f) => f())
}

/** 扣除影豆：依次消耗 赠送 → 会员 → 充值；余额不足时不扣除并返回 false */
export function spendBeans(n: number) {
  if (n <= 0) return true
  if (beansLeft() < n) return false
  let rest = n
  const next = { ...beans }
  for (const k of ['gift', 'member', 'recharge'] as const) {
    const d = Math.min(next[k], rest)
    next[k] -= d
    rest -= d
  }
  beans = next
  subs.forEach((f) => f())
  return true
}
