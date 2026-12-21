import type { Capacity, Plan, Seats } from './data'

/** 充值中心展示名，不改变账户等级和空间标识。 */
export function planTitle(plan: Plan) {
  if (plan.tier === '免费体验') return '免费体验版'
  if (plan.tier === '个人') return '标准版'
  return plan.name
}

export type BenefitValue = boolean | Capacity | Seats | 'pending'
export type Benefit = { name: string; value: (plan: Plan) => BenefitValue }

const all = () => true
const enterprise = (p: Plan) => !!p.seats
const trialOrEnterprise = (p: Plan) => p.tier === '免费体验' || enterprise(p)
const advanced = (p: Plan) => trialOrEnterprise(p) || p.tier === '创作者'
export const paid = (p: Plan) => p.tier !== '免费体验'

export const assets: Benefit[] = [
  { name: '灵感中心', value: all },
  { name: '精选作品', value: all },
  { name: '我的作品', value: all },
  { name: '资产库', value: all },
  { name: '存储空间', value: p => p.storage },
  { name: '知识库空间', value: p => p.knowledge ?? false },
  { name: '可去除水印', value: paid },
]

// 体验版在 7 天内开放全部创作工具，不能按价格或会员等级推断权限。
export const tools: Benefit[] = [
  { name: '编导产线', value: advanced },
  { name: '万象制作 · 自主创作', value: all },
  { name: '万象制作 · 元素工坊', value: all },
  { name: '万象制作 · 逆向工坊', value: all },
  { name: '万象制作 · 批量复刻', value: trialOrEnterprise },
  { name: '万象制作 · 批量克隆', value: trialOrEnterprise },
  { name: '万象制作 · 切片裂变', value: trialOrEnterprise },
  { name: '万象画布', value: advanced },
  { name: '一键梦工厂', value: trialOrEnterprise },
  { name: '百宝箱 · 爆款拆解', value: all },
  { name: '百宝箱 · 一键高清', value: advanced },
  { name: '百宝箱 · 消除字幕', value: advanced },
  { name: '百宝箱 · AI 生图', value: all },
  { name: '百宝箱 · 动作复刻', value: advanced },
  { name: '百宝箱 · 智能配乐', value: advanced },
  { name: '百宝箱 · 剪辑合成', value: all },
  { name: '爆款公式', value: advanced },
]

export const operations: Benefit[] = [
  { name: '投放罗盘', value: enterprise },
  { name: '驾驶舱', value: p => p.tier === '创作者' ? 'pending' : enterprise(p) },
  { name: '团队管理', value: enterprise },
  { name: '增加席位', value: p => p.seats ?? false },
]
