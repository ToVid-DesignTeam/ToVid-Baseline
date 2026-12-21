import { Crown, Gift, Sparkles, Star, TrendingUp, User, Users, Zap, type LucideIcon } from '@/aurora-kit'
import type { EditionEmblemKind } from '@/app/TierEmblem'
import type { Tier } from '@/app/user'
import type { FestivalOffer } from './festival'
import bean199 from './assets/bean-199.webp'
import bean599 from './assets/bean-599.webp'
import bean1999 from './assets/bean-1999.webp'
import bean9999 from './assets/bean-9999.webp'
import bean19999 from './assets/bean-19999.webp'

/* ---------------- 会员套餐 ---------------- */

export type Period = 'month' | 'quarter' | 'year'
/** 会员套餐付费周期与折扣 */
export const PERIODS: { k: Period; name: string; unit: string; months: number; rate: number }[] = [
  { k: 'month', name: '月付', unit: '月', months: 1, rate: 1 },
  { k: 'quarter', name: '季付', unit: '季', months: 3, rate: 0.9 },
  { k: 'year', name: '年付', unit: '年', months: 12, rate: 0.8 },
]

/** 会员卡片的空间权益，未配置知识库容量表示不包含。 */
type SpacePerks = { storage: string; knowledge?: string }
/** 影豆额度区块：发放方式 + 单位 + 有效期说明 */
export type Quota = { label: string; unit: string; note: string }
/** 席位：默认内含席位（含管理员）、可自助购买的上限、加购单价（元 / 席 / 月，随周期折扣） */
export type Seats = { base: number; max: number; price: number }
export type Plan = SpacePerks & { tier: Tier; name: string; desc: string; icon: LucideIcon; monthly: number; beans: number; quota: Quota; resolution: string; jobs: number; seats?: Seats; recommended?: boolean }

const MONTHLY: Quota = { label: '每月发放', unit: '影豆 / 月', note: '有效期一个月，不累计' }

export const PLANS: Plan[] = [
  { tier: '免费体验', name: '体验版', desc: '注册审核通过即开通', icon: Star, monthly: 0, beans: 200, quota: { label: '一次性发放', unit: '影豆', note: '有效期 7 天，不创建企业' }, resolution: '720P', jobs: 1, storage: '1 GB', knowledge: '60 MB' },
  { tier: '个人', name: '个人版', desc: '独立电商达人', icon: User, monthly: 180, beans: 900, quota: MONTHLY, resolution: '1080P', jobs: 2, storage: '5 GB' },
  { tier: '创作者', name: '创作者版', desc: '专业内容创作者', icon: Zap, monthly: 360, beans: 1900, quota: MONTHLY, recommended: true, resolution: '2K', jobs: 5, storage: '50 GB' },
  { tier: '团队', name: '团队版', desc: 'MCN / 品牌团队', icon: Users, monthly: 1600, beans: 8000, quota: MONTHLY, seats: { base: 3, max: 5, price: 500 }, resolution: '4K', jobs: 10, storage: '1 TB', knowledge: '1 GB' },
  { tier: '旗舰', name: '旗舰版', desc: 'MCN / 品牌机构', icon: Crown, monthly: 3750, beans: 20000, quota: MONTHLY, recommended: true, seats: { base: 8, max: 15, price: 450 }, resolution: '4K', jobs: 20, storage: '10 TB', knowledge: '2 GB' },
]

export const periodOf = (k: Period) => PERIODS.find((p) => p.k === k)!
export const periodDiscount = (k: Period) => `${periodOf(k).rate * 10} 折`
/** 周期应付金额（取整到元）与原价；团队版 / 旗舰版按席位总数计，超出默认席位的部分按加购单价计 */
export const planPrice = (plan: Plan, k: Period, seats = plan.seats?.base ?? 0) => {
  const p = periodOf(k)
  const monthly = plan.monthly + (plan.seats ? Math.max(0, seats - plan.seats.base) * plan.seats.price : 0)
  return { pay: Math.round(monthly * p.months * p.rate), original: monthly * p.months }
}
/** 加购席位折合月单价（已含周期折扣） */
export const seatMonthly = (plan: Plan, k: Period) => (plan.seats?.price ?? 0) * periodOf(k).rate
/** 已购套餐加购席位：按当前周期剩余天数折算（每月按 30 天计），保留两位小数 */
export const seatAddPrice = (plan: Plan, k: Period, add: number, days: number) => Math.round(((seatMonthly(plan, k) * add * days) / 30) * 100) / 100

/* ---------------- 定制采购（年度签约，联系销售开通） ---------------- */

/** 企业年度方案：price 为万元 / 年，beans 为年度影豆（万），bonus 为充值权益 [充值（万元）, 得影豆（万）] */
export type Edition = SpacePerks & { name: string; desc: string; emblem: EditionEmblemKind; price: number; beans: number; monthly: string; seats: Seats; bonus: [number, number][] }

export const EDITIONS: Edition[] = [
  {
    name: '企业启航版',
    desc: '成长型企业 / 小型 MCN',
    emblem: 'launch',
    price: 9.8,
    beans: 62,
    monthly: '5 万+',
    storage: '100 TB',
    knowledge: '5 GB',
    seats: { base: 16, max: 31, price: 199 },
    bonus: [[10, 57.2], [30, 182], [50, 317]],
  },
  {
    name: '企业领航版',
    desc: '中大型企业 / 中型 MCN',
    emblem: 'navigator',
    price: 29.8,
    beans: 196,
    monthly: '16 万+',
    storage: '200 TB',
    knowledge: '8 GB',
    seats: { base: 40, max: 79, price: 199 },
    bonus: [[10, 58.9], [30, 188], [50, 329]],
  },
  {
    name: '企业定制版',
    desc: '头部客户 / 战略合作',
    emblem: 'custom',
    price: 50,
    beans: 340,
    monthly: '28 万+',
    storage: '400 TB',
    knowledge: '16 GB',
    seats: { base: 100, max: 199, price: 199 },
    bonus: [[10, 62.5], [30, 194], [50, 340]],
  },
]

/* ---------------- 影豆充值 ---------------- */

export type BadgeTone = 'hot' | 'value' | 'gift' | 'best'
/** 影豆包：原价按 1 元 = 10 影豆计，bonus 为额外赠送；图片与卡片从左到右一一对应 */
export type Pack = { price: number; beans: number; bonus: number; img: string; badge?: { text: string; icon: LucideIcon; tone: BadgeTone } }

export const PACKS: Pack[] = [
  { price: 199, beans: 2000, bonus: 0, img: bean199, badge: { text: '新人首选', icon: Sparkles, tone: 'value' } },
  { price: 599, beans: 6000, bonus: 0, img: bean599, badge: { text: '热门', icon: TrendingUp, tone: 'hot' } },
  { price: 1999, beans: 20000, bonus: 1000, img: bean1999, badge: { text: '加赠 5%', icon: Gift, tone: 'gift' } },
  { price: 9999, beans: 100000, bonus: 8000, img: bean9999, badge: { text: '加赠 8%', icon: Gift, tone: 'gift' } },
  { price: 19999, beans: 200000, bonus: 20000, img: bean19999, badge: { text: '最划算', icon: Crown, tone: 'best' } },
]

/* ---------------- 订单 ---------------- */

export type OrderDraft = {
  id: string
  kind: 'vip' | 'beans' | 'seats'
  /** 与「我的订单」类型一致 */
  type: '充值' | '续费' | '升级' | '购买'
  /** 订单类型展示文案，如「会员升级 · 团队版 · 年付」 */
  label: string
  /** 写入「我的订单」的内容描述 */
  content: string
  beans: number
  /** 到账影豆补充说明，如「每月发放 8,000 × 12 个月」「含赠送 1,000」 */
  beansNote?: string
  original: number
  pay: number
  /** 会员订单：目标会员等级、购买方案（周期）、开通当月影豆 */
  tier?: Tier
  plan?: string
  period?: string
  monthBeans?: number
  offer?: FestivalOffer
  /** 团队版 / 旗舰版：需要企业空间（先填写企业名称） */
  enterprise?: boolean
  /** 团队版 / 旗舰版：购买后的席位总数（含管理员）；periodKey 为购买周期 */
  seats?: number
  periodKey?: Period
  /** 已购套餐加购席位：原席位 → 新席位、计费剩余天数、折合月单价 */
  seatAdd?: { from: number; to: number; days: number; unit: number }
}

/** 已有企业空间名称（演示：当前为团队 / 旗舰会员时视为已有企业空间，升级或续费时自动带出） */
export const DEFAULT_ENT_NAME = '逆向工坊的企业'

/** 订单编号：OD + 年月日时分秒（与「我的订单」格式一致） */
export function orderId(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `OD${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export const money = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
