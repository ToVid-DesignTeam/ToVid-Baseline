import { navigate } from './router'

/** 充值中心入口：会员套餐 / 企业订阅 / 影豆充值 / 双旦活动版会员套餐 */
export type RechargeFocus = 'vip' | 'enterprise' | 'beans' | 'festival'

let focus: RechargeFocus = 'vip'
const subs = new Set<(f: RechargeFocus) => void>()

/** 进入充值中心并定位到指定区块（已在充值中心时直接滚动定位） */
export function goRecharge(f: RechargeFocus = 'vip') {
  focus = f
  navigate('recharge')
  subs.forEach((fn) => fn(f))
}

/** 充值中心挂载时读取一次待定位的区块，读取后复位 */
export function takeRechargeFocus() {
  const f = focus
  focus = 'vip'
  return f
}

export function onRechargeFocus(fn: (f: RechargeFocus) => void) {
  subs.add(fn)
  return () => void subs.delete(fn)
}
