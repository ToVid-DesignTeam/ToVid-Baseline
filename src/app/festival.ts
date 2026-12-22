export const FESTIVAL_PERCENT = { month: 0, quarter: 15, year: 25 }
// 北京时间；仅用于展示活动时间，不控制活动版的可见性。
export const FESTIVAL_START = Date.parse('2026-12-24T00:00:00+08:00')
export const FESTIVAL_END = Date.parse('2027-01-16T00:00:00+08:00')

// 活动默认展示；首登弹窗仍按演示账户及活动去重。
const seen = new Set<string>()
export function takeFestivalOnLogin(userId: string) {
  const key = `recharge.festivalShown:double-festival-2026:${userId}`
  if (seen.has(key)) return false
  seen.add(key)
  try {
    // 兼容旧版已经展示过的弹窗记录，不用日期决定活动是否展示。
    const previous = `recharge.festivalShown:${FESTIVAL_START}`
    if (localStorage.getItem(key) ||
      localStorage.getItem(`${previous}:live:${userId}`) ||
      localStorage.getItem(`${previous}:upcoming:${userId}`)) return false
    localStorage.setItem(key, '1')
  } catch {
    // 存储不可用时，当前页面内仍只展示一次。
  }
  return true
}
