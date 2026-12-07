import { useMemo, useSyncExternalStore } from 'react'
import { useSpace } from '@/app/user'

/* ================= 标签管理 · 数据与规则模拟 ================= */

export type ManualScope = 'public' | 'personal'
export type TagTab = ManualScope | 'data'

export const UNGROUPED = '__ungrouped'

export type TagItem = {
  id: string
  name: string
  groupId: string
  usage: number
}

export type TagGroup = {
  id: string
  name: string
}

export type TagSpace = {
  groups: TagGroup[]
  tags: TagItem[]
}

let seq = 0
export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${(seq++).toString(36)}`

function buildSpace(defs: [string, [string, number][]][], ungrouped: [string, number][]): TagSpace {
  const groups: TagGroup[] = []
  const tags: TagItem[] = []
  for (const [groupName, items] of defs) {
    const id = uid('g')
    groups.push({ id, name: groupName })
    for (const [name, usage] of items) tags.push({ id: uid('t'), name, groupId: id, usage })
  }
  for (const [name, usage] of ungrouped) tags.push({ id: uid('t'), name, groupId: UNGROUPED, usage })
  return { groups, tags }
}

const INITIAL_SPACES: Record<ManualScope, TagSpace> = {
  public: buildSpace(
    [
      ['卖点', [['修护屏障', 4], ['成分浓度', 1], ['即刻上妆', 1], ['显白', 1], ['控油', 1]]],
      ['前 3 秒钩子', [['痛点直击', 3], ['反常识', 2], ['价格对比', 1], ['悬念提问', 2]]],
      ['内容形式', [['口播', 3], ['剧情', 2], ['纯展示', 5], ['测评', 1]]],
      ['场景', [['浴室', 2], ['卧室', 2], ['办公室', 4], ['户外', 3]]],
      ['情绪', [['焦虑', 3], ['轻松', 3], ['惊喜', 4]]],
      ['投放渠道', [['千川', 5], ['抖音自然流', 2], ['小红书', 1]]],
      ['效果分层', [['高', 3], ['中', 3], ['低', 2]]],
      ['授权状态', [['已授权', 6], ['授权中', 2], ['已过期', 1]]],
      ['肖像权', [['已签约', 4], ['未签约', 1]]],
      ['使用范围', [['全渠道', 3], ['仅站内', 2]]],
      ['直播间类型', [['店播', 2], ['达人播', 3]]],
    ],
    [['新品首发', 0]],
  ),
  personal: buildSpace(
    [
      ['身体状态', [['矮个子', 1], ['坏成绩', 0]]],
      ['病症', [['流鼻涕', 2], ['咳嗽', 1], ['肚子疼', 0], ['头疼', 3], ['过敏', 1], ['气喘', 0], ['发烧', 2]]],
    ],
    [['待剪辑', 12], ['优质素材', 5]],
  ),
}

/* ---------------- 数据标签 ---------------- */

export type Metric = 'impressions' | 'clicks' | 'roi'

export const METRICS: Record<Metric, { label: string; unit: string; desc: string; step: number; decimals: number }> = {
  impressions: { label: '整体展示次数', unit: '次', desc: '素材在所有渠道的累计曝光次数', step: 100, decimals: 0 },
  clicks: { label: '整体点击次数', unit: '次', desc: '素材累计被点击的次数', step: 10, decimals: 0 },
  roi: { label: '整体支付 ROI', unit: '', desc: '支付金额 ÷ 消耗金额', step: 0.1, decimals: 2 },
}

export const METRIC_ORDER: Metric[] = ['impressions', 'clicks', 'roi']

export type RuleTone = 'danger' | 'warning' | 'accent' | 'success' | 'blue'

export const RULE_TONES: { id: RuleTone; label: string; dot: string; text: string; bar: string }[] = [
  { id: 'danger', label: '热力红', dot: 'bg-danger', text: 'text-danger', bar: 'bg-danger' },
  { id: 'warning', label: '琥珀橙', dot: 'bg-warning', text: 'text-warning', bar: 'bg-warning' },
  { id: 'accent', label: '品牌紫', dot: 'bg-accent', text: 'text-accent', bar: 'bg-accent' },
  { id: 'success', label: '翡翠绿', dot: 'bg-success', text: 'text-success', bar: 'bg-success' },
  { id: 'blue', label: '海蔚蓝', dot: 'bg-blue', text: 'text-blue', bar: 'bg-blue' },
]
export const toneMeta = (t: RuleTone) => RULE_TONES.find((x) => x.id === t) ?? RULE_TONES[0]

export type Condition = {
  metric: Metric
  enabled: boolean
  /** 起始数值（≥ min）；为空表示不限下限 */
  min?: number
  /** 终止数值（≤ max）；为空表示不限上限 */
  max?: number
}

export type DataRule = {
  id: string
  name: string
  tone: RuleTone
  enabled: boolean
  logic: 'any' | 'all'
  conditions: Condition[]
  updatedAt: string
}

const INITIAL_RULES: DataRule[] = [
  {
    id: uid('r'),
    name: '爆款',
    tone: 'danger',
    enabled: true,
    logic: 'all',
    conditions: [{ metric: 'impressions', enabled: true, min: 1000 }],
    updatedAt: '2025-06-12 14:20',
  },
  {
    id: uid('r'),
    name: '高转化',
    tone: 'success',
    enabled: true,
    logic: 'all',
    conditions: [{ metric: 'roi', enabled: true, min: 3.5 }],
    updatedAt: '2025-06-11 18:30',
  },
]

/** 获取数据标签绑定的唯一阈值条件 */
export const activeConditionOf = (rule: Pick<DataRule, 'conditions'>): Condition | undefined =>
  rule.conditions.find((c) => c.enabled) ?? rule.conditions[0]

export type SampleAsset = {
  id: string
  name: string
  channel: string
  impressions: number
  clicks: number
  roi: number
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20250612)
const PRODUCTS = ['修护精华', '控油散粉', '焕亮面霜', '防晒喷雾', '卸妆膏', '氨基酸洁面', '持妆粉底', '润唇膏']
const FORMATS = ['口播', '剧情', '测评', '纯展示', '开箱']
const CHANNELS = ['千川', '抖音自然流', '小红书']

/** 模拟素材库（480 条），用于实时计算规则命中情况 */
export const SAMPLE_ASSETS: SampleAsset[] = Array.from({ length: 480 }, (_, i) => {
  const impressions = Math.round(10 ** (1.5 + rand() ** 1.8 * 3))
  const ctr = 0.005 + rand() * 0.045
  return {
    id: `a${i}`,
    name: `${PRODUCTS[i % PRODUCTS.length]} · ${FORMATS[Math.floor(rand() * FORMATS.length)]} #${String(i + 1).padStart(3, '0')}`,
    channel: CHANNELS[Math.floor(rand() * CHANNELS.length)],
    impressions,
    clicks: Math.round(impressions * ctr),
    roi: Math.round((0.2 + rand() ** 3 * 6) * 100) / 100,
  }
})

export const meets = (c: Condition, a: SampleAsset) => {
  const v = a[c.metric]
  if (c.min !== undefined && v < c.min) return false
  if (c.max !== undefined && v > c.max) return false
  return c.min !== undefined || c.max !== undefined
}

export function evaluate(rule: Pick<DataRule, 'logic' | 'conditions'>, a: SampleAsset) {
  const active = rule.conditions.filter((c) => c.enabled)
  if (active.length === 0) return false
  return rule.logic === 'any' ? active.some((c) => meets(c, a)) : active.every((c) => meets(c, a))
}

export const hitsOf = (rule: Pick<DataRule, 'logic' | 'conditions'>) => SAMPLE_ASSETS.filter((a) => evaluate(rule, a))

export function formatMetric(metric: Metric, v: number) {
  const d = METRICS[metric].decimals
  return v.toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d })
}

/** 格式化条件数值范围：同时设置起始与终止时展示 `min ~ max`，仅起始时展示 `≥ min`，仅终止时展示 `≤ max` */
export function formatConditionRange(c: Condition) {
  const hasMin = c.min !== undefined && !Number.isNaN(c.min)
  const hasMax = c.max !== undefined && !Number.isNaN(c.max)
  if (hasMin && hasMax) return `${formatMetric(c.metric, c.min!)} ~ ${formatMetric(c.metric, c.max!)}`
  if (hasMin) return `≥ ${formatMetric(c.metric, c.min!)}`
  if (hasMax) return `≤ ${formatMetric(c.metric, c.max!)}`
  return '—'
}

export function nowString() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/* ---------------- 模块级状态仓库 ---------------- */

type TagState = {
  spaces: Record<ManualScope, TagSpace>
  rules: DataRule[]
}

let state: TagState = {
  spaces: INITIAL_SPACES,
  rules: INITIAL_RULES,
}

const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export function useTagState() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => state,
  )
}

/* ---------------- 按空间区分的可用标签范围 ---------------- */
const ENT_SCOPES: ManualScope[] = ['public', 'personal']
const PERSONAL_SCOPES: ManualScope[] = ['personal']
export const SCOPE_NAME: Record<ManualScope, string> = { public: '公共标签', personal: '个人标签' }
/** 当前空间可用的手动标签范围：个人空间只有个人标签；企业空间有公共标签 + 个人标签（数据标签不受影响） */
export function useTagScopes(): ManualScope[] {
  return useSpace() === 'enterprise' ? ENT_SCOPES : PERSONAL_SCOPES
}
/** 当前空间可用（未被删除）的手动标签名称：卡片 / 详情回显时据此过滤 */
export function useValidTagNames() {
  const { spaces } = useTagState()
  const scopes = useTagScopes()
  return useMemo(() => new Set(scopes.flatMap((sc) => spaces[sc].tags.map((t) => t.name))), [spaces, scopes])
}
/** 可用标签库的描述文案：「公共标签与个人标签」/「个人标签」 */
export const scopeText = (scopes: ManualScope[]) => scopes.map((s) => SCOPE_NAME[s]).join('与')

export function updateSpace(scope: ManualScope, fn: (s: TagSpace) => TagSpace) {
  state = { ...state, spaces: { ...state.spaces, [scope]: fn(state.spaces[scope]) } }
  emit()
}

export function updateRules(fn: (rs: DataRule[]) => DataRule[]) {
  state = { ...state, rules: fn(state.rules) }
  emit()
}
