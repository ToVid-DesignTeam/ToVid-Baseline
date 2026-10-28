/**
 * 批量复刻 · 数据模型（演示数据由「选择爆款」的拆解结果派生；接入接口后替换 buildElements / 生成逻辑）。
 * 元素 = 可替换的人物 / 商品 / 场景；每个元素可选多个素材，素材间做笛卡尔积得到生成组合，每个组合生成一条复刻视频。
 */
import type { Asset } from '@/pages/assets/store'
import { EL_NAME, GEN_CLIPS, GEN_COVERS, buildWorkshop, genCost, oid, type Act } from '../element/workshopData'
import type { Analysis } from '../element/Workshop'

export type BatchType = 'character' | 'product' | 'scene'
export const BATCH_TYPES: BatchType[] = ['character', 'product', 'scene']
export { EL_NAME }

/** 元素可用的素材来源：kind / root 对应资产库选择器参数 */
export type MatSource = { id: 'human' | 'product' | 'image'; label: string; kind: 'human' | 'product' | 'image'; root: 'human' | 'product' | 'material' }
export const SOURCES: Record<MatSource['id'], MatSource> = {
  human: { id: 'human', label: '数字人', kind: 'human', root: 'human' },
  product: { id: 'product', label: '商品', kind: 'product', root: 'product' },
  image: { id: 'image', label: '图片', kind: 'image', root: 'material' },
}
/** 各类元素可选的素材来源（首项为主来源） */
export const SOURCES_OF: Record<BatchType, MatSource[]> = {
  character: [SOURCES.human, SOURCES.image],
  product: [SOURCES.product, SOURCES.image],
  scene: [SOURCES.image],
}

/** 元素已选素材：保留资产引用用于预览 */
export type BatchMat = { id: string; source: MatSource['id']; asset: Asset }

export type BatchEl = {
  id: string
  type: BatchType
  name: string
  /** 元素描述：生成时用于定位画面中的元素，不能为空 */
  desc: string
  /** 出现的片段 id；手动新增的元素为空（作用于全部片段） */
  acts: string[]
  custom?: boolean
  mats: BatchMat[]
}

/** 单个元素最多选择的素材数 */
export const MAX_MATS = 9
/** 单次最多提交的生成组合数 */
export const MAX_BATCH = 50

const DESC: Record<BatchType, (name: string) => string> = {
  character: (n) => `画面中出镜的${n}，保留原视频的动作与走位，替换为所选数字人形象`,
  product: (n) => `画面中展示的${n}，保持原视频的摆放位置与镜头运动，替换为所选商品`,
  scene: (n) => `画面所处的${n}，保留人物与商品的相对位置，替换为所选场景图`,
}

/** 由拆解结果构建片段与可替换元素（不含口播；批量复刻沿用原视频口播节奏） */
export function buildElements(data: Analysis): { acts: Act[]; els: BatchEl[] } {
  const { acts, elements } = buildWorkshop(data.video, data.segments, data.sel)
  const els: BatchEl[] = []
  for (const e of elements) if (e.type !== 'voice') els.push({ id: e.id, type: e.type, name: e.original, desc: DESC[e.type](e.original), acts: e.acts, mats: [] })
  return { acts, els }
}

export const newElement = (type: BatchType, name: string, desc: string): BatchEl => ({ id: oid('bel'), type, name, desc, acts: [], custom: true, mats: [] })

/** 生成组合：参与组合的元素（已选素材）各取一个素材 */
export type Combo = { id: string; picks: { el: string; mat: BatchMat }[] }

/** 笛卡尔积；未选择素材的元素保留原视频内容，不参与组合 */
export function combosOf(els: BatchEl[]): Combo[] {
  const used = els.filter((e) => e.mats.length > 0)
  if (!used.length) return []
  let out: Combo['picks'][] = [[]]
  for (const e of used) out = out.flatMap((p) => e.mats.map((m) => [...p, { el: e.id, mat: m }]))
  return out.map((picks) => ({ id: picks.map((p) => p.mat.id).join('|'), picks }))
}

/** 单条复刻视频消耗：按所选片段时长合计 */
export const costOf = (acts: Act[]) => acts.reduce((n, a) => n + genCost(a), 0)
export const durationOf = (acts: Act[]) => acts.reduce((n, a) => n + (a.end - a.start), 0)

/* ---------- 生成任务 ---------- */
export type TaskStatus = 'queued' | 'running' | 'done' | 'failed'
export const STATUS_NAME: Record<TaskStatus, string> = { queued: '排队中', running: '生成中', done: '已完成', failed: '生成失败' }
export const STATUS_TONE = { queued: 'neutral', running: 'accent', done: 'success', failed: 'danger' } as const

export type Task = {
  id: string
  /** 全局序号（复刻 #N） */
  no: number
  /** 提交批次 */
  batch: number
  combo: Combo
  /** 任务副标题；不传时取组合素材名（切片裂变传脚本名） */
  label?: string
  /** 完成后的封面；不传时取组合素材图 / 演示封面 */
  poster?: string
  model: string
  res: string
  duration: number
  cost: number
  status: TaskStatus
  progress: number
  /** 演示：本次执行是否失败（创建 / 重试时随机确定） */
  willFail: boolean
  error?: string
  src?: string
  cover?: string
  createdAt: number
  finishedAt?: number
}

/** 同时生成的任务数，其余排队 */
export const CONCURRENCY = 2
const FAIL_RATE = 0.15
const ERRORS = ['素材画面与原视频主体差异过大，合成失败', '生成服务繁忙，请稍后重试', '素材分辨率过低，无法完成替换']

export const makeTask = (no: number, batch: number, combo: Combo, model: string, res: string, duration: number, cost: number): Task => ({ id: oid('task'), no, batch, combo, model, res, duration, cost, status: 'queued', progress: 0, willFail: Math.random() < FAIL_RATE, createdAt: Date.now() })
export const retryTask = (t: Task): Task => ({ ...t, status: 'queued', progress: 0, error: undefined, willFail: Math.random() < FAIL_RATE / 2, finishedAt: undefined })

let k = 0
/** 推进一次：生成中的任务增加进度并结算，空闲槽位按序号拉起排队任务 */
export function tick(list: Task[]): Task[] {
  const next = list.map((t): Task => {
    if (t.status !== 'running') return t
    const p = Math.min(100, t.progress + 3 + Math.random() * 6)
    if (t.willFail && p >= 60) return { ...t, status: 'failed', progress: p, error: ERRORS[t.no % ERRORS.length], finishedAt: Date.now() }
    if (p < 100) return { ...t, progress: p }
    const i = k++
    const cover = t.combo.picks.find((x) => x.mat.asset.src)?.mat.asset.src ?? t.poster ?? `https://images.unsplash.com/${GEN_COVERS[i % GEN_COVERS.length]}?auto=format&fit=crop&w=480&h=640&q=70`
    return { ...t, status: 'done', progress: 100, src: GEN_CLIPS[i % GEN_CLIPS.length], cover, finishedAt: Date.now() }
  })
  let free = CONCURRENCY - next.filter((t) => t.status === 'running').length
  return [...next]
    .sort((a, b) => a.no - b.no)
    .map((t): Task => (free > 0 && t.status === 'queued' ? (free--, { ...t, status: 'running', progress: 1 }) : t))
}

export const pad2 = (n: number) => String(n).padStart(2, '0')
export const comboLabel = (c: Combo) => c.picks.map((p) => p.mat.asset.name).join(' · ')
