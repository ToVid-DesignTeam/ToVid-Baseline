import { useSyncExternalStore } from 'react'
import { grantBeans } from '../beans'
import { isFestivalActive } from '../festival'

/** 新人福利（临时数据，接入账户体系与审核流程后替换） */
export const WELFARE_BEANS = 500
export const WELFARE_DAYS = 7

export type WelfareProfile = { role: string; company: string; industry: string; size: string; name: string; phone: string; channel: string }

/** banner 控制新人福利这一条，dismissed 表示用户主动关闭了整个通知栏。 */
type State = { claimed: boolean; banner: boolean; dismissed: boolean; open: boolean; festivalOpen: boolean; profile?: WelfareProfile }

let state: State = { claimed: false, banner: true, dismissed: false, open: false, festivalOpen: false }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}

export function useWelfare() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => state,
  )
}

export function showFestivalOnLogin() {
  const festivalOpen = isFestivalActive()
  if (festivalOpen) set({ open: false, festivalOpen })
  else if (state.festivalOpen) set({ festivalOpen })
}

export const closeFestival = () => set({ festivalOpen: false })

export const openWelfare = () => !state.claimed && !state.festivalOpen && set({ open: true })

/** 关闭弹窗（提交成功或直接关闭）：顶部横幅同时收起；未领取时入口保留在用户悬浮卡片 */
export const closeWelfare = () => set({ open: false, banner: false })

export const dismissBanner = () => set({ dismissed: true })

/** 提交资料并发放新人影豆（演示环境：提交即视为审核通过） */
export function claimWelfare(profile: WelfareProfile) {
  if (state.claimed) return
  grantBeans(WELFARE_BEANS)
  set({ claimed: true, profile })
}
