import { useSyncExternalStore } from 'react'
import avatarImg from '@/assets/avatar.png'

/** 会员等级 */
export const TIERS = ['免费体验', '个人', '创作者', '团队', '旗舰'] as const
export type Tier = (typeof TIERS)[number]
/** 企业套餐（团队版 / 旗舰版）：开通企业空间，按席位计费 */
export const isEntTier = (t: Tier) => t === '团队' || t === '旗舰'

const pad2 = (n: number) => String(n).padStart(2, '0')
/** 时间戳 → YYYY-MM-DD（本地日期） */
export const ymd = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 当前用户（临时数据，接入账户体系后替换） */
export type User = typeof INITIAL
const INITIAL = {
  name: '林深见鹿',
  id: 'WX20240817',
  tier: '团队' as Tier,
  /** 演示：月付已使用 15 天、剩余 15 天，用于展示加购席位按剩余天数计费 */
  expire: ymd(Date.now() + 14 * 864e5),
  period: 'month' as 'month' | 'quarter' | 'year',
  /** 团队版 / 旗舰版当前席位数（含管理员） */
  seats: 3,
  avatar: avatarImg as string | undefined,
  phone: '138****6624',
  email: 'linshen@wanxiang.studio',
  company: '杭州万象拓影文化传媒有限公司',
}

let user: User = INITIAL
const userSubs = new Set<() => void>()

export function useUser() {
  return useSyncExternalStore(
    (f) => (userSubs.add(f), () => void userSubs.delete(f)),
    () => user,
  )
}

/** 更新个人信息（个人中心修改后导航用户卡片同步） */
export function updateUser(patch: Partial<User>) {
  user = { ...user, ...patch }
  userSubs.forEach((f) => f())
}

/** 距会员到期天数（按本地日期） */
export const daysToExpire = () => Math.max(0, Math.ceil((new Date(`${user.expire}T23:59:59`).getTime() - Date.now()) / 864e5))

/** 个人中心栏目：用户卡片入口与个人中心左侧菜单共用，栏目切换不改路由（避免子路径收起主导航） */
export type ProfileSection = 'info' | 'orders' | 'beans' | 'team' | 'queue' | 'tags' | 'feedback'

let section: ProfileSection = 'info'
const subs = new Set<() => void>()

export function useProfileSection() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => section,
  )
}

export function setProfileSection(s: ProfileSection) {
  if (s === section) return
  section = s
  subs.forEach((f) => f())
}

/* ================= 空间：个人 / 企业（用户菜单切换，左下角用户卡片标识与页面内容随之刷新） ================= */
export type Space = 'personal' | 'enterprise'
/** 当前用户已加入企业（拥有企业空间）：演示数据，接入账户体系后替换 */
export const HAS_ENTERPRISE = true
export const SPACE_NAME: Record<Space, string> = { personal: '个人空间', enterprise: '企业空间' }
let space: Space = 'personal'
/** 切换中：页面内容显示骨架屏 */
let switching = false
const spaceSubs = new Set<() => void>()
const emitSpace = () => spaceSubs.forEach((f) => f())
const subSpace = (f: () => void) => (spaceSubs.add(f), () => void spaceSubs.delete(f))
export const useSpace = () => useSyncExternalStore(subSpace, () => space)
export const useSpaceSwitching = () => useSyncExternalStore(subSpace, () => switching)
let timer = 0
/** 切换空间：立即更新标识，页面内容骨架屏过渡后按新空间重新挂载 */
export function setSpace(s: Space, onDone?: () => void) {
  if (s === space) return
  space = s
  switching = true
  emitSpace()
  clearTimeout(timer)
  timer = window.setTimeout(() => ((switching = false), emitSpace(), onDone?.()), 700)
}
