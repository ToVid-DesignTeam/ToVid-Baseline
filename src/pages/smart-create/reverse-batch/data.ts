import { ELEMENT_TONE } from '@/aurora-kit'
import type { Asset } from '@/pages/assets/store'
import { fmtSec, type Segment, type Shot, type VideoSource } from '../element/analyze'
import { costPerSec, type Resolution } from '../element/Picker'
import { GEN_CLIPS, GEN_COVERS, oid, type Act } from '../element/workshopData'

export const RB_STEPS = ['选择爆款', '批量生成', '生成结果'] as const
export const RB_STEP = { select: 0, config: 1, result: 2 } as const
export const ANALYZE_COST = 50
export const MIN_TRIM_SEC = 4
export const MAX_TRIM_SEC = 15
export const MAX_EL_MATS = 9
export const MAX_BATCH_COMBOS = 30
export const RB_CONCURRENCY = 2

export const pad2 = (n: number) => String(n).padStart(2, '0')
export const comboNoName = (no: number) => `组合 ${pad2(no)}`

/** 本会话内已拆解过的原视频 id 集合（原视频拆解过，再次截取或重选均不扣豆） */
const analyzedVideoIds = new Set<string>()

export function isVideoAlreadyAnalyzed(v: VideoSource | null): boolean {
  if (!v) return false
  return !!v.analyzed || analyzedVideoIds.has(v.id)
}

export function markVideoAnalyzed(v: VideoSource) {
  analyzedVideoIds.add(v.id)
}

/** 根据原视频总时长计算初始截取区间（4–15s；大于 15s 默认截取前 15s） */
export function defaultTrimRange(duration: number): [number, number] {
  const total = Math.max(1, Math.round(duration || 12))
  if (total <= MAX_TRIM_SEC) return [0, total]
  return [0, MAX_TRIM_SEC]
}

const DEMO_FRAMES = [
  'photo-1590886157883-2c3fafa47223',
  'photo-1560769629-975ec94e6a86',
  'photo-1600185365483-26d7a4cc7519',
  'photo-1773567844398-debd18f215b4',
  'photo-1766142167641-507c80e35eb9',
  'photo-1525966222134-fcfa99b8ae77',
  'photo-1507752533523-5186b0bc4c43',
  'photo-1615900119312-2acd3a71f3aa',
]

const SHOT_DESCS = [
  '人物自然出镜走向主体场景，清晨柔和光线勾勒轮廓，吸引观众停留',
  '手部拿起主推商品近距离展示，材质光泽与包装细节清晰可见',
  '人物使用商品搭配随身道具互动，动作连贯自然，呈现真实生活感',
  '微距特写商品核心结构与卖点细节，背景柔和虚化突出质感',
  '中景展现人物在场景中的满意反馈，传递轻松愉悦的使用体验',
  '人物手持商品面向镜头微笑收尾，画面构图稳定，引导行动转化',
]

const SHOT_VOICES = [
  '早八通勤出门，最怕的就是状态拉胯又来不及收拾。',
  '直到我换上了这款随身好物，颜值和实用度直接拉满。',
  '搭配日常随手用的小配件，三秒钟就能进入最佳状态。',
  '你看这个细节质感，上手一试就知道和普通款完全不同。',
  '现在每天出门包里都少不了它，同事见了都在问链接。',
  '趁着活动赶紧入手试试，真的会回来感谢我的！',
]

const SHOT_CAMERAS = ['近景 · 推镜', '特写 · 缓摇', '中景 · 跟随', '微距 · 固定机位', '中近景 · 横移', '近景 · 定格收尾']
const SHOT_ACTIONS = ['人物出镜', '商品特写', '手部互动', '细节展示', '场景体验', '定格号召']
const SHOT_RHYTHMS = ['快切 · 强钩子', '中速 · 展示', '中速 · 连贯', '慢 · 特写停留', '平稳叙述', '慢 · 收尾']

const frameUrl = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=360&q=75`

async function extractLocalFrames(file: string, shots: Shot[]): Promise<(string | undefined)[]> {
  const v = document.createElement('video')
  v.muted = true
  v.preload = 'auto'
  v.src = file
  await new Promise((ok) => {
    v.onloadeddata = ok
    v.onerror = ok
  })
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 360
  const g = c.getContext('2d')
  const out: (string | undefined)[] = []
  for (const s of shots) {
    try {
      await new Promise<void>((ok, fail) => {
        v.onseeked = () => ok()
        v.onerror = () => fail()
        v.currentTime = Math.min(s.start + 0.1, Math.max(0, (v.duration || s.end) - 0.1))
      })
      const r = Math.max(c.width / (v.videoWidth || 640), c.height / (v.videoHeight || 360))
      const w = (v.videoWidth || 640) * r
      const h = (v.videoHeight || 360) * r
      g?.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h)
      out.push(c.toDataURL('image/jpeg', 0.75))
    } catch {
      out.push(undefined)
    }
  }
  return out
}

/**
 * 针对截取的那唯一一段视频 [trimStart, trimEnd]，拆解为「单片段 · 多个分镜」
 * （修正原型中出现 3 个片段的问题：此处严格只有 1 个片段，内含多个分镜 S01..S0N）
 */
export async function analyzeTrimmedClip(
  video: VideoSource,
  trimStart: number,
  trimEnd: number,
): Promise<Segment[]> {
  const wait = new Promise((ok) => setTimeout(ok, 1600))
  const s0 = Math.max(0, Math.round(trimStart))
  const s1 = Math.max(s0 + 1, Math.round(trimEnd))
  const clipLen = s1 - s0

  // 按截取时长切分为 3 ~ 6 个分镜（保证哪怕 4~5 秒也能拆出 3~4 个分镜）
  const count = Math.min(6, Math.max(3, Math.round(clipLen / 2.2)))
  const cuts: [number, number][] = []
  for (let i = 0; i < count; i++) {
    const a = s0 + Math.round((clipLen * i) / count)
    const b = i === count - 1 ? s1 : Math.max(a + 1, s0 + Math.round((clipLen * (i + 1)) / count))
    if (b > a) cuts.push([a, Math.min(s1, b)])
  }
  if (cuts.length && cuts[cuts.length - 1][1] < s1) {
    cuts[cuts.length - 1][1] = s1
  }

  const seed = [...video.id].reduce((n, ch) => n + ch.charCodeAt(0), 0) + s0 * 7
  const shots: Shot[] = cuts.map(([a, b], i) => ({
    no: i + 1,
    start: a,
    end: b,
    desc: SHOT_DESCS[i % SHOT_DESCS.length],
    voice: SHOT_VOICES[i % SHOT_VOICES.length],
    camera: SHOT_CAMERAS[i % SHOT_CAMERAS.length],
    action: SHOT_ACTIONS[i % SHOT_ACTIONS.length],
    rhythm: SHOT_RHYTHMS[i % SHOT_RHYTHMS.length],
    clip: GEN_CLIPS[(seed + i) % GEN_CLIPS.length],
    frame: i === 0 && video.thumb ? video.thumb : frameUrl(DEMO_FRAMES[(seed + i * 3) % DEMO_FRAMES.length]),
  }))

  if (video.file && video.from === 'local') {
    const [frames] = await Promise.all([extractLocalFrames(video.file, shots), wait])
    shots.forEach((sh, i) => {
      if (frames[i]) sh.frame = frames[i]
    })
  } else {
    await wait
  }

  markVideoAnalyzed(video)

  const singleSegment: Segment = {
    id: 'seg-trim-1',
    name: `截取片段（${fmtSec(s0)} - ${fmtSec(s1)}）`,
    start: s0,
    end: s1,
    shots,
    space: {
      人物: '出镜主播',
      产品: '主推商品',
      背景: '实景空间',
      口播: '卖点口播',
    },
  }
  return [singleSegment]
}

/* ================= Step 2：全局元素、组合生成与单段可编辑脚本 ================= */

/** 逆向批量生成的四类全局元素：颜色严格读取 ELEMENT_TONE */
export type RBElType = 'character' | 'product' | 'prop' | 'scene'

export const RB_EL_META: Record<
  RBElType,
  { tone: (typeof ELEMENT_TONE)[RBElType]['tone']; name: string; text: string; tint: string; chip: string }
> = {
  character: ELEMENT_TONE.character,
  product: ELEMENT_TONE.product,
  prop: ELEMENT_TONE.prop,
  scene: ELEMENT_TONE.scene,
}

export interface RBMat {
  id: string
  asset: Asset
}

export interface RBElement {
  id: string
  type: RBElType
  name: string
  original: string
  mats: RBMat[]
}

export interface RBDepthVideo {
  id: string
  name: string
  desc: string
  poster?: string
  src?: string
  duration: number
  w?: number
  h?: number
  assetId?: string
  extracting?: boolean
}

export interface RBLine {
  id: string
  label: string
  text: string
}

export interface RBShotScript {
  no: number
  title: string
  start: number
  end: number
  camera: string
  desc: string
  line: RBLine
}

export interface RBComboPick {
  elId: string
  elName: string
  type: RBElType
  mat: RBMat
}

export interface RBCombo {
  id: string
  /** 组合号（1 起始，对应「组合 01」「组合 02」…） */
  no: number
  /** 每个全局元素在该组合中选用的素材（未绑定素材的元素不在 picks 中，保留原片默认） */
  picks: RBComboPick[]
  isBaseline?: boolean
}

export type RBTaskStatus = 'queued' | 'running' | 'done' | 'failed'

export const RB_STATUS_NAME: Record<RBTaskStatus, string> = {
  queued: '排队中',
  running: '生成中',
  done: '已完成',
  failed: '生成失败',
}

export const RB_STATUS_TONE = {
  queued: 'neutral',
  running: 'accent',
  done: 'success',
  failed: 'danger',
} as const

export interface RBTask {
  id: string
  /** 提交队列序号（FIFO 排序用） */
  no: number
  /** 组合号（生成结果卡片标题：组合 01、组合 02…） */
  comboNo: number
  /** 视频显示标题：首次为「组合 02」，编辑重生成按层级递增为「组合 02-1」「组合 02-2」「组合 02-1-1」等 */
  title: string
  /** 提交批次 */
  batch: number
  /** 来源组合 id（用于从结果页点击编辑视频跳回上一步对应组合与脚本详情抽屉） */
  comboId: string
  /** 当前任务绑定的各元素素材（可在结果页二级编辑中单独替换） */
  picks: RBComboPick[]
  /** 当前任务使用的分镜脚本（可在结果页二级编辑中单独修改） */
  script: RBShotScript[]
  modelId: string
  model: string
  res: Resolution
  duration: number
  cost: number
  status: RBTaskStatus
  progress: number
  willFail: boolean
  error?: string
  src?: string
  cover?: string
  voiceSnap: string
  scriptSummary: string
  /** 二级编辑重新生成次数 */
  regenCount: number
  createdAt: number
  finishedAt?: number
}

export interface RBTrimAnalysis {
  video: VideoSource
  trim: [number, number]
  segment: Segment
  sel: Set<number>
  model: string
  res: Resolution
}

/** 由拆解后的唯一片段与选中分镜，初始化 4 个全局元素与唯一一段可编辑分镜脚本 */
export function buildInitialBatchData(
  data: RBTrimAnalysis,
  libraryAssets: Asset[],
): { elements: RBElement[]; script: RBShotScript[]; baseAct: Act } {
  const selectedShots = data.segment.shots.filter((s) => data.sel.has(s.no))
  const activeShots = selectedShots.length ? selectedShots : data.segment.shots

  // 默认从资产库预选一组真实素材（2 个人物 × 1 个商品 × 2 个道具/图片 × 1 个场景 = 4 条初始组合），用户可随时增删重选
  const humans = libraryAssets.filter((a) => a.kind === 'human' && !a.deletedAt && a.src).slice(0, 2)
  const products = libraryAssets.filter((a) => a.kind === 'product' && !a.deletedAt && a.src).slice(0, 1)
  const images = libraryAssets.filter((a) => a.kind === 'image' && !a.deletedAt && !a.gen && a.src)
  const props = images.slice(0, 2)
  const scenes = images.slice(2, 3)

  const toMats = (elId: string, list: Asset[]): RBMat[] =>
    list.map((asset) => ({ id: `${elId}:${asset.id}`, asset }))

  const elements: RBElement[] = [
    {
      id: 'rb-el-char',
      type: 'character',
      name: '出镜人物',
      original: '出镜人物',
      mats: toMats('rb-el-char', humans),
    },
    {
      id: 'rb-el-prod',
      type: 'product',
      name: '主推商品',
      original: '主推商品',
      mats: toMats('rb-el-prod', products),
    },
    {
      id: 'rb-el-prop',
      type: 'prop',
      name: '搭配道具',
      original: '搭配道具',
      mats: toMats('rb-el-prop', props),
    },
    {
      id: 'rb-el-scene',
      type: 'scene',
      name: '实景背景',
      original: '实景背景',
      mats: toMats('rb-el-scene', scenes),
    },
  ]

  // 将各分镜相对时间归零到截取片段起点，构成唯一的一段连续分镜脚本
  const offset = activeShots[0]?.start ?? data.trim[0]
  const script: RBShotScript[] = activeShots.map((s, idx) => {
    const lineNo = idx + 1
    const focusTarget = idx % 2 === 0 ? '出镜人物' : '主推商品'
    const baseDesc =
      idx === 0
        ? '实景背景中，出镜人物自然入画展示状态'
        : idx === 1
          ? '手持主推商品近景展示材质与细节纹理，光线通透'
          : idx === 2
            ? '出镜人物将主推商品与搭配道具配合使用，动作流畅自然'
            : '实景背景虚化，出镜人物展示主推商品使用效果'
    return {
      no: idx + 1,
      title: s.action || SHOT_ACTIONS[idx % SHOT_ACTIONS.length],
      start: Math.max(0, s.start - offset),
      end: Math.max(1, s.end - offset),
      camera: `${s.camera}，聚焦${focusTarget}`,
      desc: baseDesc,
      line: {
        id: `rb-line-${idx + 1}`,
        label: `台词${lineNo}`,
        text: s.voice,
      },
    }
  })

  const totalDur = Math.max(1, data.trim[1] - data.trim[0])
  const baseAct: Act = {
    id: data.segment.id,
    no: 1,
    name: data.video.name,
    start: data.trim[0],
    end: Math.max(data.trim[0] + 1, data.trim[0] + totalDur),
    cover: activeShots[0]?.frame ?? data.video.thumb,
    desc: script.map((s) => s.desc).join('；'),
    scene: '实景背景',
    voice: script.map((s) => s.line.text).join(''),
    clip: data.video.file
      ? `${data.video.file}#t=${data.trim[0]},${data.trim[1]}`
      : activeShots[0]?.clip,
    shots: activeShots,
  }

  return { elements, script, baseAct }
}

/** 笛卡尔积生成组合列表；若全部元素均未绑定素材，则保留 1 条原片基准组合以便直接按编辑后脚本生成 */
export function computeRBCombos(elements: RBElement[]): RBCombo[] {
  const activeEls = elements.filter((e) => e.mats.length > 0)
  if (!activeEls.length) {
    return [{ id: 'baseline-default', no: 1, picks: [], isBaseline: true }]
  }
  let rows: RBCombo['picks'][] = [[]]
  for (const el of activeEls) {
    rows = rows.flatMap((prev) =>
      el.mats.map((mat) => [...prev, { elId: el.id, elName: el.name, type: el.type, mat }]),
    )
  }
  return rows.map((picks, idx) => ({
    id: picks.map((p) => p.mat.id).join('|'),
    no: idx + 1,
    picks,
  }))
}

export function comboTitleOf(combo: { picks: RBComboPick[]; isBaseline?: boolean }): string {
  if (combo.isBaseline || !combo.picks.length) return '原视频默认元素'
  return combo.picks.map((p) => p.mat.asset.name).join(' · ')
}

export function cloneScript(script: RBShotScript[]): RBShotScript[] {
  return script.map((s) => ({ ...s, line: { ...s.line } }))
}

export function scriptDurationOf(script: RBShotScript[]): number {
  return Math.max(1, script.reduce((sum, s) => sum + Math.max(1, s.end - s.start), 0))
}

/** 单条视频生成消耗影豆：截取片段选中分镜总时长 × 模型每秒单价 */
export function singleComboCost(script: RBShotScript[], modelId: string, res: string): number {
  const totalSec = scriptDurationOf(script)
  return Math.max(6, Math.round(totalSec * costPerSec(modelId, res)))
}

export function resolveTaskScriptText(
  picks: RBComboPick[],
  script: RBShotScript[],
): { voiceSnap: string; scriptSummary: string } {
  const replaceWithCombo = (raw: string) => {
    let text = raw
    for (const p of picks) {
      if (p.elName) text = text.split(p.elName).join(p.mat.asset.name)
    }
    return text
  }
  return {
    voiceSnap: script.map((s) => replaceWithCombo(s.line.text)).join(''),
    scriptSummary: script
      .map((s) => `[镜${pad2(s.no)} ${replaceWithCombo(s.camera)}] ${replaceWithCombo(s.desc)}`)
      .join(' '),
  }
}

const TASK_ERRORS = [
  '素材画面与截取片段主体差异过大，合成失败',
  '生成服务繁忙，请稍后重试或调整分镜脚本',
  '素材清晰度不足，建议替换元素素材后重新生成',
]

let taskOutSeq = 0

/** 创建批量生成任务（默认进入排队，由 tickRBTasks 按并发度自动拉起执行） */
export function makeRBTask(params: {
  no: number
  title?: string
  batch: number
  combo: RBCombo
  script: RBShotScript[]
  modelId: string
  modelName: string
  res: Resolution
  fallbackPoster?: string
}): RBTask {
  const scriptCopy = cloneScript(params.script)
  const picksCopy = params.combo.picks.map((p) => ({ ...p }))
  const duration = scriptDurationOf(scriptCopy)
  const cost = singleComboCost(scriptCopy, params.modelId, params.res)
  const { voiceSnap, scriptSummary } = resolveTaskScriptText(picksCopy, scriptCopy)
  return {
    id: oid('rbtask'),
    no: params.no,
    comboNo: params.combo.no,
    title: params.title ?? comboNoName(params.combo.no),
    batch: params.batch,
    comboId: params.combo.id,
    picks: picksCopy,
    script: scriptCopy,
    modelId: params.modelId,
    model: params.modelName,
    res: params.res,
    duration,
    cost,
    status: 'queued',
    progress: 0,
    willFail: false,
    cover: params.fallbackPoster,
    voiceSnap,
    scriptSummary,
    regenCount: 0,
    createdAt: Date.now(),
  }
}

/** 失败任务重试 */
export function retryRBTask(t: RBTask): RBTask {
  return {
    ...t,
    status: 'queued',
    progress: 0,
    error: undefined,
    willFail: false,
    finishedAt: undefined,
  }
}

/** 二级编辑后重新生成该任务（替换素材、修改脚本、可选调整模型/分辨率） */
export function regenRBTask(
  t: RBTask,
  patch: {
    picks: RBComboPick[]
    script: RBShotScript[]
    modelId: string
    modelName: string
    res: Resolution
  },
): RBTask {
  const scriptCopy = cloneScript(patch.script)
  const picksCopy = patch.picks.map((p) => ({ ...p }))
  const duration = scriptDurationOf(scriptCopy)
  const cost = singleComboCost(scriptCopy, patch.modelId, patch.res)
  const { voiceSnap, scriptSummary } = resolveTaskScriptText(picksCopy, scriptCopy)
  return {
    ...t,
    picks: picksCopy,
    script: scriptCopy,
    modelId: patch.modelId,
    model: patch.modelName,
    res: patch.res,
    duration,
    cost,
    voiceSnap,
    scriptSummary,
    status: 'queued',
    progress: 0,
    error: undefined,
    willFail: false,
    regenCount: t.regenCount + 1,
    finishedAt: undefined,
  }
}

/** 推进任务队列：生成中的任务推进进度并结算封面/视频，空闲并发位按序号拉起排队中的任务 */
export function tickRBTasks(list: RBTask[]): RBTask[] {
  const advanced = list.map((t): RBTask => {
    if (t.status !== 'running') return t
    const nextP = Math.min(100, t.progress + 7 + Math.random() * 9)
    if (t.willFail && nextP >= 62) {
      return {
        ...t,
        status: 'failed',
        progress: nextP,
        error: TASK_ERRORS[t.no % TASK_ERRORS.length],
        finishedAt: Date.now(),
      }
    }
    if (nextP < 100) return { ...t, progress: nextP }
    const idx = taskOutSeq++
    const cover =
      t.picks.find((p) => p.type === 'character' && p.mat.asset.src)?.mat.asset.src ??
      t.picks.find((p) => p.mat.asset.src)?.mat.asset.src ??
      t.cover ??
      `https://images.unsplash.com/${GEN_COVERS[idx % GEN_COVERS.length]}?auto=format&fit=crop&w=640&h=360&q=75`
    return {
      ...t,
      status: 'done',
      progress: 100,
      src: GEN_CLIPS[idx % GEN_CLIPS.length],
      cover,
      finishedAt: Date.now(),
    }
  })

  let freeSlots = RB_CONCURRENCY - advanced.filter((t) => t.status === 'running').length
  const queuedToStart = new Set<string>()
  for (const t of [...advanced].sort((a, b) => a.no - b.no)) {
    if (freeSlots > 0 && t.status === 'queued') {
      queuedToStart.add(t.id)
      freeSlots--
    }
  }
  return advanced.map((t) =>
    queuedToStart.has(t.id) ? { ...t, status: 'running', progress: 2 } : t,
  )
}
