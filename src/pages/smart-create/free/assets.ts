import type { Frame } from './data'
import { AVATAR } from './data'
import { ELEMENT_TONE } from '@/aurora-kit'

/**
 * 资产绑定（第四步）数据：
 * - 资产（BindAsset）：系统按分镜文案识别（只读）或用户手动新增（可编辑 / 删除），绑定数字人 / 商品 / 图片 / 音色 / 音频；
 * - 文案以纯文本存储：系统识别的元素为原文词语（绑定后显示为 @资产 胶囊），手动 @ 关联写入「@资产名称」。
 */
export type AssetType = 'product' | 'scene' | 'prop' | 'human' | 'narration' | 'anchor' | 'audio'
/** 新增资产弹窗的类型顺序 */
export const ASSET_TYPES: AssetType[] = ['product', 'scene', 'prop', 'human', 'narration', 'anchor', 'audio']
export const TYPE_NAME: Record<AssetType, string> = { product: '商品', scene: '场景', prop: '道具', human: '数字人', narration: '旁白', anchor: '锚定帧', audio: '音频' }
/** 类型主题色：Tag 色调 / 文案高亮 / @ 胶囊（极淡底色 + 主题色描边）。元素分类统一取 ELEMENT_TONE（数字人 → 人物，旁白 → 文案）；锚定帧 / 音频为非元素类型 */
export const TYPE_TONE = {
  product: ELEMENT_TONE.product.tone,
  scene: ELEMENT_TONE.scene.tone,
  prop: ELEMENT_TONE.prop.tone,
  human: ELEMENT_TONE.character.tone,
  narration: ELEMENT_TONE.copy.tone,
  anchor: 'accent',
  audio: 'neutral',
} as const satisfies Record<AssetType, string>
export const TYPE_TEXT: Record<AssetType, string> = {
  product: ELEMENT_TONE.product.text,
  scene: ELEMENT_TONE.scene.text,
  prop: ELEMENT_TONE.prop.text,
  human: ELEMENT_TONE.character.text,
  narration: ELEMENT_TONE.copy.text,
  anchor: 'text-accent',
  audio: 'text-fg-2',
}
export const TYPE_CHIP: Record<AssetType, string> = {
  product: ELEMENT_TONE.product.chip,
  scene: ELEMENT_TONE.scene.chip,
  prop: ELEMENT_TONE.prop.chip,
  human: ELEMENT_TONE.character.chip,
  narration: ELEMENT_TONE.copy.chip,
  anchor: 'border-accent/40 bg-accent-soft text-accent',
  audio: 'border-line-2 bg-surface-3 text-fg-2',
}
/** 占用的参考名额：画面类占图片，声音类占音频 */
export const SLOT: Record<AssetType, 'image' | 'audio'> = { product: 'image', scene: 'image', prop: 'image', human: 'image', anchor: 'image', narration: 'audio', audio: 'audio' }
export const SLOT_MAX = { image: 9, audio: 3 }

/** 绑定的元素：from 为来源；数字人额外保留形象与音色信息，供自主创作内预览和编辑 */
export type Binding = {
  name: string
  thumb?: string
  src?: string
  from: 'human' | 'product' | 'voice' | 'upload' | 'library' | 'ai'
  generating?: boolean
  desc?: string
  gender?: string
  age?: string
  look?: string
  voice?: string
  voiceId?: string
  voiceFile?: string
}
/** words：系统识别资产在文案中的原文写法（第一项即资产名称）；手动资产只通过 @资产名称 关联 */
export type BindAsset = { id: string; type: AssetType; name: string; sys: boolean; words: string[]; bind?: Binding }

/** 分镜文案（第四步可编辑）：画面剧情 + 各句台词内容；说话人与语气沿用分镜清单 */
export type FrameText = { plot: string; lines: string[] }
export const textOf = (f: Frame, edits: Record<string, FrameText>): FrameText => edits[f.id] ?? { plot: f.plot, lines: f.lines.map((l) => l.text) }
/** 参与识别 / 关联统计的全部文字：画面剧情 + 说话人 + 台词 + 音效 */
export const fullText = (f: Frame, t: FrameText) => [t.plot, ...f.lines.map((l, i) => `${l.who}\n${t.lines[i] ?? ''}`), f.sfx].join('\n')

/* 识别词表（演示）：按列表顺序（长词在前）取，被已识别长词包含的短词跳过 */
const SCENES = ['真实生活场景', '日常生活场景', '使用环境', '大理石台面', '客厅', '卧室', '厨房', '办公室', '街头', '海边']
const PROPS = ['赠品', '价格标签', '购物车', '小样']
const ANCHORS = ['画面定格']

/** 系统识别资产：数字人 / 商品 / 场景 / 道具 / 锚定帧 / 旁白（id 由类型 + 名称决定，分镜改动后绑定关系保持） */
export function recognize(frames: Frame[], product?: string): BindAsset[] {
  const text = frames.map((f) => fullText(f, textOf(f, {}))).join('\n')
  const out: BindAsset[] = []
  // 首个词即资产名称；任一写法出现在文案中即识别
  const add = (type: AssetType, words: string[]) => words.some((w) => text.includes(w)) && out.push({ id: `sys:${type}:${words[0]}`, type, name: words[0], sys: true, words })
  const each = (type: AssetType, list: string[]) => {
    const picked: string[] = []
    list.forEach((w) => text.includes(w) && !picked.some((p) => p.includes(w)) && (picked.push(w), add(type, [w])))
  }
  add('human', [AVATAR])
  add('product', product ? [product] : ['产品', '这款好物'])
  each('scene', SCENES)
  each('prop', PROPS)
  each('anchor', ANCHORS)
  add('narration', ['旁白'])
  // 音效中的 BGM：关联含背景音乐的分镜（音效说明不在本步文案中展示，仅参与识别与统计）
  add('audio', ['背景音乐', 'BGM'])
  return out
}

const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** 文案切分：@资产名称（任意资产）与系统识别词（原文）按最长优先匹配 */
export type Piece = { text: string; asset?: BindAsset; mention?: boolean }
export function tokenize(text: string, assets: BindAsset[]): Piece[] {
  const map = new Map<string, { asset: BindAsset; mention: boolean }>()
  assets.forEach((a) => {
    map.set(`@${a.name}`, { asset: a, mention: true })
    if (a.sys) a.words.forEach((w) => !map.has(w) && map.set(w, { asset: a, mention: false }))
  })
  const keys = [...map.keys()].filter((k) => k.replace('@', '')).sort((a, b) => b.length - a.length)
  if (!keys.length || !text) return [{ text }]
  const out: Piece[] = []
  let last = 0
  for (const m of text.matchAll(new RegExp(keys.map(escRe).join('|'), 'g'))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) })
    out.push({ text: m[0], ...map.get(m[0])! })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}
/** 文案中是否关联了该资产（@ 关联或系统识别原文） */
export const mentions = (text: string, a: BindAsset) => text.includes(`@${a.name}`) || (a.sys && a.words.some((w) => text.includes(w)))
/** 全部分镜文案中的 @old 改为 @to（to 为 null 时退回普通文字） */
export function renameMention(edits: Record<string, FrameText>, frames: Frame[], from: string, to: string | null): Record<string, FrameText> {
  const re = new RegExp(escRe(`@${from}`), 'g')
  const rep = (s: string) => s.replace(re, to === null ? from : `@${to}`)
  const next: Record<string, FrameText> = { ...edits }
  frames.forEach((f) => {
    const t = textOf(f, edits)
    if (fullText(f, t).includes(`@${from}`)) next[f.id] = { plot: rep(t.plot), lines: t.lines.map(rep) }
  })
  return next
}
