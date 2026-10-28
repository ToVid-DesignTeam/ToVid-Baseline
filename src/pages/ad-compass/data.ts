import { useSyncExternalStore } from 'react'
import { CHART_COLORS, fmtDay, type DateRange } from '@/aurora-kit'

/* ================= 账户与授权状态 ================= */
export type Account = { id: string; name: string; aid: string; scale: number; seed: number }
/** 千川广告账户（示例）：scale 为投放体量，0 表示暂无投放数据 */
export const ACCOUNTS: Account[] = [
  { id: 'qc-1', name: '万象官方旗舰店', aid: '1781203455667788', scale: 1, seed: 11 },
  { id: 'qc-2', name: '万象美妆专营店', aid: '1781203499001122', scale: 0.56, seed: 29 },
  { id: 'qc-3', name: '万象新品测试户', aid: '1781203512345670', scale: 0, seed: 47 },
  { id: 'qc-4', name: '万象数码旗舰店', aid: '1781203527788990', scale: 0.82, seed: 53 },
  { id: 'qc-5', name: '万象母婴专营店', aid: '1781203531122334', scale: 0.44, seed: 61 },
  { id: 'qc-6', name: '万象服饰直播间', aid: '1781203546677881', scale: 0.71, seed: 67 },
  { id: 'qc-7', name: '万象家居生活馆', aid: '1781203550099442', scale: 0.38, seed: 73 },
  { id: 'qc-8', name: '万象食品专营店', aid: '1781203568811223', scale: 0.63, seed: 79 },
  { id: 'qc-9', name: '万象运动户外店', aid: '1781203573344556', scale: 0.49, seed: 83 },
  { id: 'qc-10', name: '万象宠物生活店', aid: '1781203589900117', scale: 0.27, seed: 89 },
  { id: 'qc-11', name: '万象珠宝饰品店', aid: '1781203592255668', scale: 0.33, seed: 97 },
  { id: 'qc-12', name: '万象个护测试户', aid: '1781203604477889', scale: 0, seed: 101 },
]

type State = {
  bound: boolean
  authorizing: boolean
  syncing: boolean
  /** 同步版本：每次同步后当日数据刷新 */
  ver: number
  lastSync: number
  /** 素材 id → 关联作品 */
  links: Record<string, { id: string; name: string } | undefined>
}
let state: State = {
  bound: false,
  authorizing: false,
  syncing: false,
  ver: 0,
  lastSync: Date.now() - 47 * 60_000,
  links: { 'mt-01': { id: 'demo-1', name: '玫瑰果油 · 种草口播' }, 'mt-04': { id: 'demo-2', name: '精华滴管 · 元素合成' }, 'mt-07': { id: 'demo-3', name: '跑鞋复刻 · 版本 B' } },
}
const subs = new Set<() => void>()
const set = (p: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof p === 'function' ? p(state) : p) }
  subs.forEach((f) => f())
}
export const useCompass = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state)

/**
 * 千川授权：真实环境在此跳转巨量千川 OAuth 页面，回调后由服务端换取 token；
 * 原型中模拟授权页往返，完成后看板自动刷新。
 */
export function startAuth(onDone: () => void) {
  if (state.authorizing) return
  set({ authorizing: true })
  setTimeout(() => {
    set({ authorizing: false, bound: true, lastSync: Date.now() })
    onDone()
  }, 1800)
}

/** 退出登录：解除千川授权，回到拦截态（进行中的同步一并取消展示） */
export function logout() {
  set({ bound: false, authorizing: false, syncing: false })
}

/** 同步数据：完成后更新时间戳 */
export function syncData(onDone: () => void) {
  if (state.syncing) return
  set({ syncing: true })
  setTimeout(() => {
    set((s) => ({ syncing: false, ver: s.ver + 1, lastSync: Date.now() }))
    onDone()
  }, 2200)
}

export const linkWork = (mid: string, w: { id: string; name: string } | undefined) => set((s) => ({ links: { ...s.links, [mid]: w } }))

/* ================= 格式化 ================= */
const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
export const fmtStamp = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const fmtDate = (t: number) => fmtStamp(t).slice(0, 10)
export const fmtInt = (n: number) => Math.round(n).toLocaleString('zh-CN')
export const fmtMoney = (n: number) => n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** 大额金额：≥ 1 万时以「万」为单位 */
export const fmtWan = (n: number) => (Math.abs(n) >= 1e4 ? `${(n / 1e4).toFixed(2)}万` : fmtMoney(n))
export const fmtCount = (n: number) => (Math.abs(n) >= 1e4 ? `${(n / 1e4).toFixed(1)}万` : fmtInt(n))
/** 秒 → 00:00.0 */
export const fmtSec = (s: number, dec = 1) => `${pad(s / 60)}:${(s % 60).toFixed(dec).padStart(dec ? 3 + dec : 2, '0')}`

/* ================= 示例数据生成（确定性） ================= */
function rng(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483646 || 1
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

export type Day = { n: number; cost: number; gmv: number; orders: number; paid: number; coupon: number; subsidy: number; shows: number; clicks: number }

function dayOf(acc: Account, n: number, ver: number, today: number): Day {
  const r = rng(n * 977 + acc.seed * 131)
  r()
  const k = acc.scale * (n === today ? 1 + ver * 0.035 : 1)
  const cost = k * (42000 + 9000 * Math.sin(n / 3) + r() * 14000)
  const roi = 2.3 + 0.55 * Math.sin(n / 4.5 + acc.seed) + r() * 0.6
  const gmv = cost * roi
  const orders = gmv / (118 + r() * 36)
  const shows = cost * (52 + r() * 14)
  return { n, cost, gmv, orders, paid: gmv * (0.84 + r() * 0.04), coupon: gmv * (0.045 + r() * 0.02), subsidy: gmv * (0.03 + r() * 0.015), shows, clicks: shows * (0.021 + r() * 0.008) }
}

export const daysOf = (acc: Account, range: DateRange, ver: number, today: number): Day[] => (acc.scale ? Array.from({ length: range.to - range.from + 1 }, (_, i) => dayOf(acc, range.from + i, ver, today)) : [])

const sum = (ds: Day[], f: (d: Day) => number) => ds.reduce((a, d) => a + f(d), 0)

/* ---------- 8 项核心指标 ---------- */
export type KpiKey = 'cost' | 'roi' | 'gmv' | 'orders' | 'orderCost' | 'paid' | 'coupon' | 'subsidy'
/** good：上涨是否为正向（订单成本上涨为负向） */
export const KPIS: { key: KpiKey; name: string; unit: '¥' | '' | '%'; good: 1 | -1; f: (ds: Day[]) => number; day: (d: Day) => number }[] = [
  { key: 'cost', name: '整体消耗', unit: '¥', good: 1, f: (ds) => sum(ds, (d) => d.cost), day: (d) => d.cost },
  { key: 'roi', name: '支付 ROI（千川）', unit: '', good: 1, f: (ds) => sum(ds, (d) => d.gmv) / (sum(ds, (d) => d.cost) || 1), day: (d) => d.gmv / d.cost },
  { key: 'gmv', name: '整体成交金额', unit: '¥', good: 1, f: (ds) => sum(ds, (d) => d.gmv), day: (d) => d.gmv },
  { key: 'orders', name: '整体成交订单数', unit: '', good: 1, f: (ds) => sum(ds, (d) => d.orders), day: (d) => d.orders },
  { key: 'orderCost', name: '整体成交订单成本', unit: '¥', good: -1, f: (ds) => sum(ds, (d) => d.cost) / (sum(ds, (d) => d.orders) || 1), day: (d) => d.cost / d.orders },
  { key: 'paid', name: '用户实际支付金额', unit: '¥', good: 1, f: (ds) => sum(ds, (d) => d.paid), day: (d) => d.paid },
  { key: 'coupon', name: '智能优惠金额', unit: '¥', good: 1, f: (ds) => sum(ds, (d) => d.coupon), day: (d) => d.coupon },
  { key: 'subsidy', name: '电商平台补贴金额', unit: '¥', good: 1, f: (ds) => sum(ds, (d) => d.subsidy), day: (d) => d.subsidy },
]
export const fmtKpi = (key: KpiKey, v: number) => (key === 'roi' ? v.toFixed(2) : key === 'orders' ? fmtInt(v) : key === 'orderCost' ? fmtMoney(v) : fmtWan(v))

export const dayLabels = (ds: Day[]) => ds.map((d) => fmtDay(d.n))

/* ---------- 投放计划 ---------- */
export const PLANS = ['618 大促 · 全域推广', '新品精华 · 直播引流', '跑鞋爆款 · 短视频带货', '品牌词 · 搜索推广', '老客复购 · 定向人群']
export const PLAN_COLORS = CHART_COLORS.slice(0, 5)
/** 每日各计划消耗（按计划拆分当日总消耗） */
export const planCosts = (acc: Account, ds: Day[]) =>
  ds.map((d) => {
    const r = rng(d.n * 31 + acc.seed)
    const w = [0.32, 0.24, 0.19, 0.14, 0.11].map((x) => x * (0.8 + r() * 0.4))
    const t = w.reduce((a, b) => a + b, 0)
    return w.map((x) => (d.cost * x) / t)
  })
export function planRows(acc: Account, ds: Day[]) {
  const pc = planCosts(acc, ds)
  return PLANS.map((name, i) => {
    const cost = pc.reduce((a, d) => a + d[i], 0)
    const roi = (sum(ds, (d) => d.gmv) / (sum(ds, (d) => d.cost) || 1)) * [1.08, 0.94, 1.18, 1.32, 0.76][i]
    return { id: `p${i}`, name, cost, roi, gmv: cost * roi }
  })
}

/* ---------- 素材 ---------- */
const VIDEOS: [string, number][] = [
  ['https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 10],
  ['https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4', 10],
  ['https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 10],
  ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 5],
  ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4', 6],
]
export const SOURCES_QC = ['万象智作', '切片裂变', '批量复刻', '本地上传', '素材库'] as const
const NAMES = ['玫瑰果油 · 种草口播', '跑鞋 360° 卖点展示', '城市夜景 · 品牌氛围', '精华滴管 · 质地特写', '街头穿搭 · 换装卡点', '洗护套装 · 场景种草', '跑鞋复刻 · 版本 B', '琥珀精油 · 开箱测评', '618 预热 · 福利口播', '美妆精华 · 对比实验', '夜景切片 · 车流转场', '新品发布 · 达人混剪', '直播高光 · 限时秒杀', '护肤步骤 · 教程向']

export type Material = {
  id: string
  qcId: string
  name: string
  video: string
  duration: number
  createdAt: number
  updatedAt: number
  source: (typeof SOURCES_QC)[number]
  w: number
  h: number
  /** 消耗占比权重 / ROI 系数 */
  weight: number
  roiK: number
}

export const MATERIALS: Material[] = NAMES.map((name, i) => {
  const r = rng(i * 53 + 7)
  const [video, duration] = VIDEOS[i % VIDEOS.length]
  const createdAt = Date.now() - (3 + i * 2.6 + r() * 2) * 864e5
  return {
    id: `mt-${pad(i + 1)}`,
    qcId: `7${String(Math.floor(1e14 + r() * 8.9e14))}`,
    name,
    video,
    duration,
    createdAt,
    updatedAt: createdAt + r() * 2 * 864e5,
    source: SOURCES_QC[i % SOURCES_QC.length],
    w: 1280,
    h: 720,
    weight: Math.pow(0.78, i) * (0.7 + r() * 0.6),
    roiK: 0.55 + r() * 0.95,
  }
})

export type MaterialRow = Material & { cost: number; roi: number; gmv: number; paid: number; orders: number; orderCost: number; shows: number; clicks: number }

export function materialRows(ds: Day[]): MaterialRow[] {
  if (!ds.length) return []
  const total = { cost: sum(ds, (d) => d.cost), roi: sum(ds, (d) => d.gmv) / sum(ds, (d) => d.cost), shows: sum(ds, (d) => d.shows), clicks: sum(ds, (d) => d.clicks) }
  const tw = MATERIALS.reduce((a, m) => a + m.weight, 0)
  return MATERIALS.map((m) => {
    const share = m.weight / tw
    const cost = total.cost * share
    const roi = total.roi * m.roiK
    const gmv = cost * roi
    const orders = gmv / 132
    return { ...m, cost, roi, gmv, paid: gmv * 0.86, orders, orderCost: cost / orders, shows: total.shows * share, clicks: total.clicks * share * (0.6 + m.roiK * 0.4) }
  })
}

/* ---------- 素材分析：逐秒互动曲线（当前周期 vs 上一周期） ---------- */
export const INTERACT = [
  { key: 'click', name: '点击率', unit: '%' },
  { key: 'churn', name: '流失率', unit: '%' },
  { key: 'like', name: '互动率', unit: '%' },
  { key: 'convert', name: '转化率', unit: '%' },
] as const
export type InteractKey = (typeof INTERACT)[number]['key']

export function interactCurve(m: Material, key: InteractKey, range: DateRange, duration: number, prev = false) {
  const steps = Math.max(6, Math.round(duration * 2))
  const r = rng(m.id.length * 97 + range.from * 7 + range.to + key.length * 13 + (prev ? 5 : 0))
  const peak = (0.35 + (m.roiK % 0.3)) * steps
  const base = { click: 3.2, churn: 6, like: 1.8, convert: 1.1 }[key] * (prev ? 0.86 : 1)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const bump = Math.exp(-((i - peak) ** 2) / (steps * 0.9))
    const v = key === 'churn' ? base * (1.6 - i / steps) + r() * 1.2 - bump * 2 : base * (0.6 + bump * 1.4) + r() * base * 0.25
    return Math.max(0.1, v)
  })
}

/** 素材在所选日期内的 12 项指标 */
export function materialStats(m: Material, ds: Day[]) {
  const row = materialRows(ds).find((x) => x.id === m.id)
  if (!row) return null
  const conv = row.orders
  return [
    ['消耗', `¥${fmtMoney(row.cost)}`],
    ['展示数', fmtInt(row.shows)],
    ['点击数', fmtInt(row.clicks)],
    ['成交金额', `¥${fmtMoney(row.paid)}`],
    ['总成交金额', `¥${fmtMoney(row.gmv)}`],
    ['智能优惠券', `¥${fmtMoney(row.gmv * 0.052)}`],
    ['电商平台补贴金额', `¥${fmtMoney(row.gmv * 0.036)}`],
    ['转化数', fmtInt(conv)],
    ['ROI', row.roi.toFixed(2)],
    ['转化率', `${((conv / (row.clicks || 1)) * 100).toFixed(2)}%`],
    ['转化成本', `¥${fmtMoney(row.cost / (conv || 1))}`],
    ['千次展现费用', `¥${fmtMoney((row.cost / (row.shows || 1)) * 1000)}`],
  ] as [string, string][]
}
