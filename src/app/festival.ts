export const FESTIVAL_PERCENT = { month: 0, quarter: 15, year: 25 }
// 北京时间；活动日期只约束登录弹窗，不控制充值中心活动版的可见性。
const startDate = '2026-12-22'
const lastDate = '2027-01-15'
const shortDate = (date: string) => date.slice(5).replace('-', '.')
const longDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  return `${year} 年 ${month} 月 ${day} 日`
}
export const FESTIVAL_DATES_SHORT = `${shortDate(startDate)} — ${shortDate(lastDate)}`
export const FESTIVAL_DATES_LONG = `${longDate(startDate)}至 ${longDate(lastDate)}（北京时间）`
const FESTIVAL_START = Date.parse(`${startDate}T00:00:00+08:00`)
export const FESTIVAL_END = Date.parse(`${lastDate}T00:00:00+08:00`) + 86_400_000

export function isFestivalActive(now = Date.now()) {
  return now >= FESTIVAL_START && now < FESTIVAL_END
}
