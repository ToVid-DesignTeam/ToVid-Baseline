/**
 * 元素工坊步骤 · 数据模型（演示数据由「选择爆款」的拆解结果派生；接入接口后替换 buildWorkshop / 生成逻辑）。
 * 幕 = 片段（Segment）；可替换元素由各片段的创作空间汇总去重；生成片段按幕独立记录。
 */
import { fmtSec, type Segment, type VideoSource } from './analyze'
import { DEFAULT_VIDEO_MODEL } from '@/app/videoModels'

export type Act = {
  id: string
  no: number
  name: string
  start: number
  end: number
  cover?: string
  /** 画面描述 */
  desc: string
  /** 场景描述 */
  scene: string
  /** 原口播 */
  voice: string
  /** 原视频片段地址（本地视频为媒体片段 #t=start,end） */
  clip?: string
  /** 所含分镜（分镜拆解表） */
  shots: Segment['shots']
}

export type ElType = 'voice' | 'character' | 'product' | 'scene'
export const EL_NAME: Record<ElType, string> = { voice: '口播', character: '人物', product: '商品', scene: '场景' }

/** 选中的替换素材 */
export type Material = { name: string; thumb?: string }

export type Element = {
  id: string
  type: ElType
  typeName: string
  /** 原内容 */
  original: string
  desc: string
  /** 出现的幕 id */
  acts: string[]
  /** 替换结果；口播为 AI 批量生成后的商品名 */
  result?: Material
}

export type OpType = 'replace' | 'add' | 'remove'
export const OP_NAME: Record<OpType, string> = { replace: '替换', add: '新增', remove: '消除' }
export type ElementOp = {
  id: string
  type: OpType
  /** 目标描述：替换 / 消除的对象，或新增的位置 */
  target: string
  material?: Material
  /** 素材描述 */
  materialDesc: string
  /** 由左栏批量替换产生时为来源元素 id */
  source?: string
}

export type GenClip = {
  id: string
  src: string
  cover: string
  duration: number
  /** 生成 N */
  label: string
  createdAt: number
  model: string
  res: string
  voiceSnap: string
  opsSnap: ElementOp[]
}

/** 每幕的编辑与生成状态；selected 为 'orig'（原视频）或生成片段 id */
export type ActState = { voice: string; ops: ElementOp[]; clips: GenClip[]; selected: string; generating: boolean }

let seq = 0
export const oid = (p = 'op') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`

const SPACE_TYPE: Record<string, ElType> = { 人物: 'character', 产品: 'product', 背景: 'scene' }
const EL_DESC: Record<ElType, string> = {
  voice: '原视频口播文案，可根据商品信息批量重新生成',
  character: '画面中出镜的人物形象，可替换为数字人',
  product: '画面中展示的商品，可替换为你的商品图',
  scene: '画面所处的背景场景，可替换为新的场景图',
}
const SCENE_FALLBACK = ['室内 · 柔和自然光', '纯色棚拍背景', '居家生活场景', '城市街头外景']

/** 由拆解结果构建幕列表与可替换元素（只保留含有已选分镜的片段） */
export function buildWorkshop(video: VideoSource, segments: Segment[], sel: Set<number>): { acts: Act[]; elements: Element[] } {
  const segs = segments.filter((g) => g.shots.some((s) => sel.has(s.no)))
  const acts: Act[] = segs.map((g, i) => ({
    id: g.id,
    no: i + 1,
    name: g.name,
    start: g.start,
    end: g.end,
    cover: g.shots[0]?.frame,
    desc: g.shots.map((s) => s.desc).join('；'),
    scene: g.space.背景 ?? SCENE_FALLBACK[i % SCENE_FALLBACK.length],
    voice: g.shots.map((s) => s.voice).join(''),
    clip: video.file ? `${video.file}#t=${g.start},${g.end}` : g.shots[0]?.clip,
    shots: g.shots,
  }))
  const map = new Map<string, Element>()
  segs.forEach((g) =>
    Object.entries(g.space).forEach(([k, v]) => {
      const type = SPACE_TYPE[k]
      if (!type || !v) return
      const key = `${type}:${v}`
      const el = map.get(key) ?? { id: `el-${map.size + 1}`, type, typeName: EL_NAME[type], original: v, desc: EL_DESC[type], acts: [] }
      el.acts.push(g.id)
      map.set(key, el)
    }),
  )
  const voice: Element = { id: 'el-voice', type: 'voice', typeName: EL_NAME.voice, original: '原视频口播文案', desc: EL_DESC.voice, acts: acts.map((a) => a.id) }
  const order: ElType[] = ['character', 'product', 'scene']
  return { acts, elements: [voice, ...[...map.values()].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))] }
}

/** AI 批量生成口播（演示：按片段叙事位置套用话术模板） */
const VOICE_TPL = [
  (n: string, d: string) => `还在为选不到好用的${d || '好物'}发愁吗？今天给你推荐${n}。`,
  (n: string) => `试过很多同类产品，直到用上${n}，才发现差距这么大。`,
  (n: string, d: string) => `${n}${d ? `，${d}` : ''}，细节做工一眼就能看出来。`,
  (n: string) => `日常随手就能用，${n}让每一天都更省心。`,
  (n: string) => `身边朋友用过都说好，${n}已经成为回购清单常客。`,
  (n: string) => `现在下单${n}还有专属优惠，库存有限，先到先得！`,
]
export function aiVoice(act: Act, total: number, name: string, desc: string) {
  const i = act.no === total ? VOICE_TPL.length - 1 : Math.min(act.no - 1, VOICE_TPL.length - 2)
  return VOICE_TPL[i](name.trim(), desc.trim().slice(0, 24))
}

/** 生成片段（演示：返回示例片段与封面） */
export const GEN_CLIPS = [
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
]
export const GEN_COVERS = ['photo-1590886157883-2c3fafa47223', 'photo-1560769629-975ec94e6a86', 'photo-1600185365483-26d7a4cc7519', 'photo-1525966222134-fcfa99b8ae77', 'photo-1615900119312-2acd3a71f3aa', 'photo-1631883958724-4aebab11b6a9']
export const GEN_MODEL = DEFAULT_VIDEO_MODEL.name
/** 单次生成消耗影豆：按片段时长计 */
export const genCost = (act: Act) => Math.max(10, Math.ceil(act.end - act.start) * 6)
let gen = 0
export function makeClip(act: Act, n: number, res: string, voice: string, ops: ElementOp[], model: string = GEN_MODEL): GenClip {
  const k = gen++
  return {
    id: oid('clip'),
    src: GEN_CLIPS[k % GEN_CLIPS.length],
    cover: `https://images.unsplash.com/${GEN_COVERS[(k + act.no) % GEN_COVERS.length]}?auto=format&fit=crop&w=480&h=640&q=70`,
    duration: act.end - act.start,
    label: `生成 ${n}`,
    createdAt: Date.now(),
    model,
    res,
    voiceSnap: voice,
    opsSnap: ops.map((o) => ({ ...o })),
  }
}

export const fmtStamp = (t: number) => {
  const d = new Date(t)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}  ${p(d.getHours())}:${p(d.getMinutes())}`
}
export const fmtRange = (a: { start: number; end: number }) => `${fmtSec(a.start)} - ${fmtSec(a.end)}`
