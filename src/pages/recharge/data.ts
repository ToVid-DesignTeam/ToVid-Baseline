import { Crown, Gift, Sparkles, Star, TrendingUp, User, Users, Zap, type LucideIcon } from '@/aurora-kit'
import type { Tier } from '@/app/user'
import bean199 from './assets/bean-199.webp'
import bean599 from './assets/bean-599.webp'
import bean1999 from './assets/bean-1999.webp'
import bean9999 from './assets/bean-9999.webp'
import bean19999 from './assets/bean-19999.webp'

/* ---------------- 会员套餐 ---------------- */

export type Period = 'month' | 'quarter' | 'year'
/** 付费周期：季付 9 折、年付 7.5 折 */
export const PERIODS: { k: Period; name: string; unit: string; months: number; rate: number }[] = [
  { k: 'month', name: '月付', unit: '月', months: 1, rate: 1 },
  { k: 'quarter', name: '季付', unit: '季', months: 3, rate: 0.9 },
  { k: 'year', name: '年付', unit: '年', months: 12, rate: 0.75 },
]

export type Perk = { text: string; on: boolean }
export type Plan = { tier: Tier; name: string; desc: string; icon: LucideIcon; monthly: number; beans: number; recommended?: boolean; perks: Perk[] }

/** 权益矩阵：同一行在各套餐中对应同一项能力，便于横向对比 */
const perks = (beans: string, res: string, jobs: number, flags: [boolean, boolean, boolean, boolean, boolean], seats?: string): Perk[] => [
  { text: beans, on: true },
  { text: `最高 ${res} 导出`, on: true },
  { text: `${jobs} 个任务并发`, on: true },
  { text: '爆款拆解与复刻', on: true },
  { text: '万象智作全部模式', on: flags[0] },
  { text: '无水印导出', on: flags[1] },
  { text: '商用版权授权', on: flags[2] },
  { text: '数字人形象定制', on: flags[3] },
  { text: seats ?? '团队协作空间', on: !!seats },
  { text: '专属客户经理', on: flags[4] },
]

export const PLANS: Plan[] = [
  { tier: '免费体验', name: '免费体验', desc: '零门槛体验核心 AI 创作能力', icon: Star, monthly: 0, beans: 0, perks: perks('注册赠送 1,000 影豆', '720P', 1, [false, false, false, false, false]) },
  { tier: '个人', name: '个人版', desc: '适合个人博主日常更新短视频', icon: User, monthly: 68, beans: 3000, perks: perks('每月 3,000 影豆', '1080P', 2, [true, true, false, false, false]) },
  { tier: '创作者', name: '创作者版', desc: '高频创作与商业接单的最优解', icon: Zap, monthly: 199, beans: 8000, recommended: true, perks: perks('每月 8,000 影豆', '2K', 5, [true, true, true, true, false]) },
  { tier: '团队', name: '团队版', desc: '内容团队协同生产、统一管理素材', icon: Users, monthly: 499, beans: 25000, perks: perks('每月 25,000 影豆', '4K', 10, [true, true, true, true, false], '团队协作 · 5 个席位') },
  { tier: '旗舰', name: '旗舰版', desc: '品牌与机构规模化投放，专人服务', icon: Crown, monthly: 1299, beans: 70000, perks: perks('每月 70,000 影豆', '4K', 20, [true, true, true, true, true], '团队协作 · 20 个席位') },
]

export const periodOf = (k: Period) => PERIODS.find((p) => p.k === k)!
/** 周期应付金额（取整到元）与原价 */
export const planPrice = (plan: Plan, k: Period) => {
  const p = periodOf(k)
  return { pay: Math.round(plan.monthly * p.months * p.rate), original: plan.monthly * p.months }
}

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
  kind: 'vip' | 'beans'
  /** 与「我的订单」类型一致 */
  type: '充值' | '续费' | '升级'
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
  /** 团队版 / 旗舰版：需要企业空间（先填写企业名称） */
  enterprise?: boolean
}

/** 已有企业空间名称（演示：当前为团队 / 旗舰会员时视为已有企业空间，升级或续费时自动带出） */
export const DEFAULT_ENT_NAME = '逆向工坊的企业'

/** 订单编号：OD + 年月日时分秒（与「我的订单」格式一致） */
export function orderId(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `OD${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export const money = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
