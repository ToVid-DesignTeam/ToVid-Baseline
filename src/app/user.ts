import { useSyncExternalStore } from 'react'
import avatarImg from '@/assets/avatar.png'

/** 会员等级 */
export const TIERS = ['免费体验', '个人', '创作者', '团队', '旗舰'] as const
export type Tier = (typeof TIERS)[number]

/** 当前用户（临时数据，接入账户体系后替换） */
export type User = typeof INITIAL
const INITIAL = {
  name: '林深见鹿',
  id: 'WX20240817',
  tier: '创作者' as Tier,
  expire: '2025-12-31',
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
