import { ArrowRightCircle, Bot, GitBranch, GitMerge, Shuffle, Zap, type LucideIcon } from '@/aurora-kit'
import { NodeAudio, NodeAvatar, NodeImage, NodeScript, NodeText, NodeVideo } from './icons'
import { DEFAULT_VIDEO_MODEL, VIDEO_MODELS } from '@/app/videoModels'
import { HUMAN_AGES, humanAgeOf } from '@/components/humanOptions'

/* ================= 数据模型 ================= */
export type NodeType = 'text' | 'script' | 'image' | 'audio' | 'video' | 'avatar' | 'trigger' | 'agent' | 'condition' | 'transform' | 'output' | 'merge'
export type PortKind = 'text' | 'image' | 'video' | 'audio' | 'data' | 'any'
export type Port = { id: string; label: string; kind: PortKind }
export type Status = 'idle' | 'running' | 'success' | 'error' | 'disabled'

export type Content =
  /** text 为纯文本（供下游引用 / 生成）；html 为富文本格式（加粗 / 斜体 / 下划线），缺省时按纯文本显示 */
  | { kind: 'text'; text: string; html?: string }
  | { kind: 'image'; url: string; w: number; h: number; name?: string }
  | { kind: 'audio'; url?: string; duration: number; wave: number[]; name?: string }
  | { kind: 'video'; url?: string; poster?: string; w: number; h: number; duration: number; name?: string }

export type CNode = {
  id: string
  type: NodeType
  x: number
  y: number
  name: string
  status: Status
  error?: string
  collapsed?: boolean
  /** 文本 / 脚本节点：仅点击「手动编辑内容」（或双击内容）后进入富文本编辑，失焦后退出 */
  editing?: boolean
  content?: Content
  /** 「提取动作」节点（尚未提取）：原视频与截取范围；提取完成后清除，节点即为普通视频节点 */
  extract?: { src: VideoContent; range: [number, number] }
  prompt: string
  params: Record<string, string>
}
export type VideoContent = Extract<Content, { kind: 'video' }>
export type CEdge = { id: string; from: string; fp: string; to: string; tp: string; label?: string }

/** 编组：仅记录成员，容器范围按成员节点实时计算 */
export type CGroup = { id: string; name: string; ids: string[] }

/** 画布统一节点预设参数（新建对应节点时默认套用） */
export type NodePresets = {
  image: { ratio: string; clarity: string }
  audio: { lang: string; rate: string; format: string }
  video: { duration: string; ratio: string; clarity: string; model: string }
  avatar: { gender: string; age: string; humanType: string }
}

export const DEFAULT_NODE_PRESETS: NodePresets = {
  image: { ratio: '1:1', clarity: '1K' },
  audio: { lang: '中文', rate: '16 kHz', format: 'MP3' },
  video: { duration: '5 秒', ratio: '9:16', clarity: '1080p', model: DEFAULT_VIDEO_MODEL.name },
  avatar: { gender: '女', age: '成年', humanType: '真人' },
}

/** 为旧画布补齐后来新增的预设字段。 */
export function normalizePresets(p?: NodePresets): NodePresets {
  return {
    image: { ...DEFAULT_NODE_PRESETS.image, ...p?.image },
    audio: { ...DEFAULT_NODE_PRESETS.audio, ...p?.audio },
    video: { ...DEFAULT_NODE_PRESETS.video, ...p?.video, model: p?.video?.model || DEFAULT_NODE_PRESETS.video.model },
    avatar: { ...DEFAULT_NODE_PRESETS.avatar, ...p?.avatar, age: humanAgeOf(p?.avatar?.age) },
  }
}

export function presetsEqual(a: NodePresets, b: NodePresets): boolean {
  const x = normalizePresets(a)
  const y = normalizePresets(b)
  return (
    x.image.ratio === y.image.ratio &&
    x.image.clarity === y.image.clarity &&
    x.audio.lang === y.audio.lang &&
    x.audio.rate === y.audio.rate &&
    x.audio.format === y.audio.format &&
    x.video.duration === y.video.duration &&
    x.video.ratio === y.video.ratio &&
    x.video.clarity === y.video.clarity &&
    x.video.model === y.video.model &&
    x.avatar.gender === y.avatar.gender &&
    x.avatar.age === y.avatar.age &&
    x.avatar.humanType === y.avatar.humanType
  )
}

export type CanvasDoc = { id: string; name: string; createdAt: number; /** 最近修改时间（重命名 / 移动 / 编辑内容）；未修改时取 createdAt */ updatedAt?: number; folderId: string | null; nodes: CNode[]; edges: CEdge[]; groups?: CGroup[]; presets?: NodePresets }
export type Folder = { id: string; name: string; createdAt: number; updatedAt?: number }

/* ================= 节点类型 ================= */
type Param = { key: string; label: string; options?: string[]; input?: boolean }
export type TypeDef = {
  label: string
  en: string
  icon: LucideIcon
  /** 类型色：仅取 6 种功能色令牌（info / pink / success / violet / warning / accent），其余为中性色 */
  color: string
  tint: boolean
  ins: Port[]
  outs: Port[]
  /** 可在 AI 对话框中生成 */
  gen: boolean
  cost: number
  models: string[]
  params: Param[]
  empty?: string
  /** 生成方式（AI 对话框中切换） */
  modes?: { id: string; label: string }[]
}

/** 连接桩只区分输入 / 输出：任何内容可互连、数量不限；输入节点自动成为可 @ 引用的参考 */
const IN: Port[] = [{ id: 'in', label: '输入', kind: 'any' }]
const OUT: Port[] = [{ id: 'out', label: '输出', kind: 'any' }]

const textModels = ['万象文心 Pro', '万象文心 Lite', 'DeepSeek-V3']

export const TYPES: Record<NodeType, TypeDef> = {
  text: {
    label: '文本', en: 'Text', icon: NodeText, color: 'var(--info)', tint: true, gen: true, cost: 2, empty: '还没有内容',
    ins: IN, outs: OUT,
    models: textModels,
    params: [],
  },
  script: {
    label: '脚本', en: 'Script', icon: NodeScript, color: 'var(--info)', tint: true, gen: true, cost: 4, empty: '还没有脚本',
    ins: IN, outs: OUT,
    models: textModels,
    params: [],
  },
  image: {
    label: '图片', en: 'Image', icon: NodeImage, color: 'var(--pink)', tint: true, gen: true, cost: 8, empty: '还没有图片',
    ins: IN, outs: OUT,
    models: ['万象绘影 2.0', 'Flux Pro', 'SDXL'],
    modes: [{ id: 't2i', label: '文生图' }, { id: 'i2i', label: '图生图' }],
    params: [{ key: 'clarity', label: '清晰度', options: ['1K', '2K', '4K'] }, { key: 'ratio', label: '宽高比例', options: ['1:1', '3:4', '4:3', '9:16', '16:9'] }],
  },
  audio: {
    label: '音频', en: 'Audio', icon: NodeAudio, color: 'var(--success)', tint: true, gen: true, cost: 6, empty: '还没有音频',
    ins: IN, outs: OUT,
    models: ['温柔女声', '活力男声', '知性播报'],
    params: [{ key: 'lang', label: '语种', options: ['中文', '英语', '粤语', '日语'] }, { key: 'rate', label: '采样率', options: ['16 kHz', '24 kHz', '44.1 kHz', '48 kHz'] }, { key: 'format', label: '输出格式', options: ['MP3', 'WAV', 'AAC'] }],
  },
  video: {
    label: '视频', en: 'Video', icon: NodeVideo, color: 'var(--violet)', tint: true, gen: true, cost: 30, empty: '还没有视频',
    ins: IN, outs: OUT,
    models: VIDEO_MODELS.map((m) => m.name),
    params: [{ key: 'duration', label: '时长', options: ['5 秒', '10 秒', '15 秒'] }, { key: 'clarity', label: '清晰度', options: ['720p', '1080p'] }, { key: 'ratio', label: '宽高比例', options: ['9:16', '16:9', '1:1'] }],
  },
  avatar: {
    label: '数字人', en: 'Avatar', icon: NodeAvatar, color: 'var(--accent)', tint: true, gen: true, cost: 20, empty: '还没有数字人形象',
    ins: IN, outs: OUT,
    models: ['万象数字人 2.0', '万象数字人 Lite'],
    modes: [{ id: 't2a', label: '文字生成' }, { id: 'i2a', label: '图片生成' }, { id: 'derive', label: '形象衍生' }],
    params: [
      { key: 'gender', label: '性别', options: ['女', '男'] },
      { key: 'age', label: '年龄段', options: [...HUMAN_AGES] },
      { key: 'humanType', label: '类型', options: ['真人', '动漫角色', '动物', '其他'] },
    ],
  },
  trigger: { label: '触发器', en: 'Trigger', icon: Zap, color: 'var(--warning)', tint: true, gen: false, cost: 0, ins: [], outs: OUT, models: [], params: [] },
  agent: {
    label: 'AI 智能体', en: 'Agent', icon: Bot, color: 'var(--accent)', tint: true, gen: true, cost: 4, empty: '还没有输出',
    ins: IN, outs: OUT, models: textModels, params: [],
  },
  condition: { label: '条件判断', en: 'Condition', icon: GitBranch, color: 'var(--warning)', tint: true, gen: false, cost: 0, ins: IN, outs: OUT, models: [], params: [] },
  transform: { label: '数据转换', en: 'Transform', icon: Shuffle, color: 'var(--success)', tint: true, gen: false, cost: 0, ins: IN, outs: OUT, models: [], params: [] },
  output: { label: '输出', en: 'Output', icon: ArrowRightCircle, color: 'var(--text-secondary)', tint: false, gen: false, cost: 0, ins: IN, outs: [], models: [], params: [] },
  merge: { label: '合并', en: 'Merge', icon: GitMerge, color: 'var(--info)', tint: true, gen: false, cost: 0, ins: IN, outs: OUT, models: [], params: [] },
}

/** 连接桩类型色 */
export const PORT_COLOR: Record<PortKind, string> = { text: 'var(--info)', image: 'var(--pink)', video: 'var(--accent)', audio: 'var(--success)', data: 'var(--success)', any: 'var(--accent)' }

/** 节点默认参数 */
export function defaultParams(type: NodeType, presets: NodePresets = DEFAULT_NODE_PRESETS): Record<string, string> {
  const t = TYPES[type]
  const p: Record<string, string> = {}
  if (t.models[0]) p.model = t.models[0]
  t.params.forEach((x) => (p[x.key] = x.options ? x.options[0] : ''))
  if (type === 'image') {
    p.ratio = presets.image.ratio
    p.clarity = presets.image.clarity
  } else if (type === 'audio') {
    p.lang = presets.audio.lang
    p.rate = presets.audio.rate
    p.format = presets.audio.format
  } else if (type === 'video') {
    p.duration = presets.video.duration
    p.ratio = presets.video.ratio
    p.clarity = presets.video.clarity
    p.model = presets.video.model || TYPES.video.models[0]
  } else if (type === 'avatar') {
    Object.assign(p, normalizePresets(presets).avatar)
  }
  if (t.modes) p.mode = t.modes[0].id
  return p
}

const RATIO: Record<string, [number, number]> = { '1:1': [1024, 1024], '3:4': [768, 1024], '4:3': [1024, 768], '9:16': [576, 1024], '16:9': [1024, 576] }
export const ratioSize = (r = '1:1') => RATIO[r] ?? RATIO['1:1']

export const fmtDur = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`

/** 信息栏右侧规格标签 */
export function specLabel(n: CNode): string | undefined {
  const c = n.content
  if ((n.type === 'image' || n.type === 'avatar') && c?.kind === 'image') return `${c.w} × ${c.h}`
  if (n.type === 'audio' && c?.kind === 'audio') return fmtDur(c.duration)
  if (n.type === 'video' && c?.kind === 'video') return `${c.h >= 1080 || c.w >= 1080 ? '1080p' : c.h >= 720 || c.w >= 720 ? '720p' : `${Math.min(c.w, c.h)}p`} · ${fmtDur(c.duration)}`
  if (!c && !n.extract) {
    if (n.type === 'image') return `${n.params.ratio ?? '1:1'} · ${n.params.clarity ?? '1K'}`
    if (n.type === 'audio') return `${n.params.lang ?? '中文'} · ${n.params.format ?? 'MP3'}`
    if (n.type === 'video') return `${n.params.ratio ?? '9:16'} · ${n.params.clarity ?? '1080p'} · ${n.params.duration ?? '5 秒'}`
  }
  return undefined
}

export const uid = (p = 'n') => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function makeNode(type: NodeType, x: number, y: number, patch: Partial<CNode> = {}, presets?: NodePresets): CNode {
  const baseParams = defaultParams(type, presets)
  return {
    id: uid(),
    type,
    x,
    y,
    name: TYPES[type].label,
    status: 'idle',
    prompt: '',
    ...patch,
    params: patch.params ? { ...baseParams, ...patch.params } : baseParams,
  }
}
