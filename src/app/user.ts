import { useMemo, useSyncExternalStore } from 'react'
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
const demoExpiry = new Date()
demoExpiry.setDate(demoExpiry.getDate() + 6)
export type User = typeof INITIAL
const INITIAL = {
  name: '林深见鹿',
  id: 'WX20240817',
  tier: '团队' as Tier,
  /** 演示：当前自建企业套餐含今天剩余 7 天，到期日当天仍有效。 */
  expire: ymd(demoExpiry.getTime()),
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

/* ================= 空间：个人空间 + 已加入的企业（用户菜单切换，左下角用户卡片标识与页面内容随之刷新） ================= */
/**
 * 账号只有一份（昵称、头像、ID 在所有空间一致），空间只决定「在哪里工作」：
 * - 个人空间：个人会员，版本只有 体验版 / 个人版 / 创作者版；
 * - 企业空间：企业会员，版本只有 团队版 / 旗舰版；身份只有 管理员 / 创作者。
 */
export type Space = 'personal' | 'enterprise'
export type PersonalTier = Extract<Tier, '免费体验' | '个人' | '创作者'>
export type EntTier = Extract<Tier, '团队' | '旗舰'>
export type Role = '管理员' | '创作者'
export type SpaceInfo = {
  id: string
  kind: Space
  name: string
  tier: Tier
  expire: string
  /** 企业空间：当前账号在该企业的身份与企业成员数 */
  role?: Role
  members?: number
}
/** 个人空间 ID */
export const PERSONAL_ID = 'personal'
/** 当前账号自己创建的企业（与充值中心团队版 / 旗舰版套餐、席位同步） */
const OWN_ORG = 'own'
/** 个人空间会员（演示数据，接入账户体系后替换） */
const PERSONAL: { tier: PersonalTier; expire: string } = { tier: '创作者', expire: ymd(Date.now() + 128 * 864e5) }
/** 以成员身份加入的其他企业（演示数据：含一家已过期企业） */
const JOINED: SpaceInfo[] = [
  { id: 'xingye', kind: 'enterprise', name: '星野文化传媒', tier: '旗舰', role: '创作者', members: 12, expire: ymd(Date.now() + 216 * 864e5) },
  { id: 'shanhai', kind: 'enterprise', name: '山海互动', tier: '团队', role: '创作者', members: 5, expire: ymd(Date.now() + 320 * 864e5) },
  { id: 'yuntu', kind: 'enterprise', name: '云图广告', tier: '团队', role: '创作者', members: 4, expire: ymd(Date.now() - 20 * 864e5) },
]

/** 距指定日期到期的天数（按本地日期；已过期为负数） */
export const daysLeft = (expire: string) => Math.ceil((new Date(`${expire}T23:59:59`).getTime() - Date.now()) / 864e5)
/** 临期提醒阈值（天） */
export const EXPIRE_SOON = 15

/** 当前账号的全部空间：个人空间在前，其后为企业（自建企业在前） */
function spacesOf(u: User): SpaceInfo[] {
  return [
    { id: PERSONAL_ID, kind: 'personal', name: '个人空间', tier: PERSONAL.tier, expire: PERSONAL.expire },
    { id: OWN_ORG, kind: 'enterprise', name: u.company, tier: isEntTier(u.tier) ? u.tier : '团队', role: '管理员', members: u.seats, expire: u.expire },
    ...JOINED,
  ]
}
export function useSpaces() {
  const u = useUser()
  return useMemo(() => spacesOf(u), [u])
}

/** 当前用户已加入企业（拥有企业空间）：演示数据，接入账户体系后替换 */
export const HAS_ENTERPRISE = true
export const SPACE_NAME: Record<Space, string> = { personal: '个人空间', enterprise: '企业空间' }

/** 记忆上次使用的空间：下次进入直接回到该空间（已退出的企业回到个人空间）；已过期企业仍可进入，仅冻结功能与影豆 */
const STORE_KEY = 'wx.space'
const usable = (id: string | null) => !!id && spacesOf(user).some((s) => s.id === id)
let spaceId: string = (() => {
  try {
    const id = localStorage.getItem(STORE_KEY)
    return usable(id) ? id! : PERSONAL_ID
  } catch {
    return PERSONAL_ID
  }
})()
/** 最近一次使用的企业（setSpace('enterprise') 时回到该企业） */
let lastOrg = spaceId === PERSONAL_ID ? OWN_ORG : spaceId
/** 切换中：页面内容显示骨架屏 */
let switching = false
const spaceSubs = new Set<() => void>()
const emitSpace = () => spaceSubs.forEach((f) => f())
const subSpace = (f: () => void) => (spaceSubs.add(f), () => void spaceSubs.delete(f))
/** 当前空间类型：个人 / 企业 */
export const useSpace = () => useSyncExternalStore(subSpace, (): Space => (spaceId === PERSONAL_ID ? 'personal' : 'enterprise'))
/** 当前空间 ID（个人空间或具体企业；页面按它重新挂载） */
export const useSpaceId = () => useSyncExternalStore(subSpace, () => spaceId)
/** 当前空间详情 */
export function useCurrentSpace() {
  const id = useSpaceId()
  const list = useSpaces()
  return list.find((s) => s.id === id) ?? list[0]
}
/**
 * 内容管理权限：个人空间与企业管理员可删除全部内容；企业创作者只能删除自己创建的内容。
 * 资产库（素材 / 商品 / 数字人）与作品共用。
 */
export function useCanManageAll() {
  const s = useCurrentSpace()
  return s.kind !== 'enterprise' || s.role === '管理员'
}
export const OTHERS_DELETE_TIP = '仅管理员可删除其他成员上传的内容'
export const useSpaceSwitching = () => useSyncExternalStore(subSpace, () => switching)
let timer = 0
/**
 * 切换空间：立即更新标识，页面内容骨架屏过渡后按新空间重新挂载。
 * 传 'personal' / 'enterprise'（回到最近使用的企业）或具体空间 ID。
 */
export function setSpace(s: Space | string, onDone?: () => void) {
  const id = s === 'enterprise' ? lastOrg : s
  if (id === spaceId || !usable(id)) return
  spaceId = id
  if (id !== PERSONAL_ID) lastOrg = id
  try {
    localStorage.setItem(STORE_KEY, id)
  } catch {
    /* 隐私模式等无法写入时忽略 */
  }
  switching = true
  emitSpace()
  clearTimeout(timer)
  timer = window.setTimeout(() => ((switching = false), emitSpace(), onDone?.()), 700)
}
