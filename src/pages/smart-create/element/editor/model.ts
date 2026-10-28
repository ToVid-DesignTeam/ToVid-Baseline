/**
 * 剪辑合成 · 数据模型与编辑运算（纯函数，模拟数据）。
 * Doc = 轨道 + 转场；所有编辑都返回新 Doc，并经 normalize() 重算转场位置、移除空轨道。
 * 时间单位均为秒；画面变换坐标为画布像素，x / y 为画面中心相对画布中心的偏移。
 */
import type { GenClip } from '../workshopData'
import { GEN_CLIPS, GEN_COVERS } from '../workshopData'

export type TrackType = 'video' | 'audio' | 'subtitle' | 'fancy' | 'image'
export type AssetCat = 'video' | 'audio' | 'image' | 'subtitle' | 'fancy' | 'transition' | 'sfx'
/** 文字类轨道 / 素材：字幕与花字（只有底色 + 文字，渲染与编辑方式相同） */
export const isText = (k: string) => k === 'subtitle' || k === 'fancy'

export type Transform = { x: number; y: number; w: number; h: number; scale: number; rotate: number; opacity: number }
export type SubEffect = 'plain' | 'title' | 'stroke' | 'gradient' | 'bounce' | 'box'
export type SubStyle = { font: string; size: number; color: string; bold: boolean; italic: boolean; underline: boolean; strike: boolean; align: 'left' | 'center' | 'right'; letter: number; line: number; effect: SubEffect }

export type Clip = {
  id: string
  kind: TrackType
  name: string
  cover?: string
  src?: string
  start: number
  duration: number
  /** 左侧被隐藏（裁掉）的素材时长 */
  srcOffset: number
  /** 素材原始总时长 */
  srcDuration: number
  speed: number
  /** 音量（dB）：0 为原声，-Infinity 为静音，最大 +20 */
  volume: number
  /** 视频自带、尚未剥离的声音 */
  hasAudio: boolean
  /** 音视频绑定组 */
  linkId?: string
  /** 来源素材（用于素材卡片「已使用」标识） */
  assetId?: string
  /** 来源生成片段 id（智能字幕取其口播） */
  ref?: string
  actNo?: number
  tf?: Transform
  text?: string
  sub?: SubStyle
  wave?: number[]
  busy?: 'strip' | 'erase'
  erased?: boolean
}
export type Track = { id: string; type: TrackType; clips: Clip[]; locked: boolean; hidden: boolean; muted: boolean; audioOf?: string }
export type Transition = { id: string; type: string; at: number; duration: number; track: string; a: string; b: string }
export type Doc = { tracks: Track[]; transitions: Transition[] }

export type Asset = {
  id: string
  cat: AssetCat
  name: string
  cover?: string
  src?: string
  duration?: number
  w?: number
  h?: number
  /** 爱心：元素工坊中为该片段选用的版本 */
  heart?: boolean
  /** 来源生成片段 id */
  ref?: string
  actNo?: number
  hasAudio?: boolean
  /** 生成片段：放入时自动生成配对的口播音频 */
  paired?: boolean
  /** 转场预览渐变（Tailwind 渐变类） */
  gradient?: string
  /** 字幕示例文字 */
  sample?: string
  sub?: Partial<SubStyle>
  /** 转场类型 */
  tr?: string
}

export type Sel = { kind: 'clip'; id: string } | { kind: 'tr'; id: string } | null

/* ---------------- 基础 ---------------- */

let seq = 0
const PREFIX = Math.random().toString(36).slice(2, 7)
/** 随机前缀 + 递增序号，避免多次进入 / 多实例时 id 重复 */
export const uid = (p: string) => `${PREFIX}${Math.random().toString(36).slice(2, 5)}-${p}${(seq++).toString(36)}`

export const EPS = 0.01
export const MIN_DUR = 0.3
export const MAX_TOTAL = 300
/** 变速范围（倍） / 音量范围（dB） */
export const SPEED_MIN = 0.1
export const SPEED_MAX = 60
export const VOL_MAX = 20
/** dB → 线性增益（-∞ dB 为 0） */
export const gainOf = (db: number) => (db === -Infinity ? 0 : 10 ** (db / 20))
export const end = (c: { start: number; duration: number }) => c.start + c.duration
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const pad = (n: number) => String(n).padStart(2, '0')
export const fmtClock = (t: number) => `${pad(Math.floor(Math.max(0, t) / 60))}:${pad(Math.floor(Math.max(0, t) % 60))}`
export const fmtDur = (t: number) => `${(Math.round(t * 10) / 10).toFixed(1)}s`

/** 素材是否有时长上限（视频 / 音频裁剪最长恢复到原始长度；图片、字幕不限） */
export const bounded = (c: Clip) => c.kind === 'video' || c.kind === 'audio'

export function parseRatio(r: string) {
  const [a, b] = r.split(':').map(Number)
  const ok = a > 0 && b > 0
  const rw = ok ? a : 9
  const rh = ok ? b : 16
  return rw >= rh ? { W: 1920, H: Math.round((1920 * rh) / rw) } : { W: Math.round((1920 * rw) / rh), H: 1920 }
}

export const CAT_TRACK: Record<AssetCat, TrackType | null> = { video: 'video', audio: 'audio', sfx: 'audio', image: 'image', subtitle: 'subtitle', fancy: 'fancy', transition: null }

/* ---------------- 模板与内置素材 ---------------- */

export const FONTS = ['思源黑体', '思源宋体', '楷体', '阿里巴巴普惠体']
export const FONT_FAMILY: Record<string, string> = { 思源黑体: "'Noto Sans SC', sans-serif", 思源宋体: "'Noto Serif SC', 'Songti SC', serif", 楷体: "KaiTi, STKaiti, 'Kaiti SC', serif", 阿里巴巴普惠体: "'Alibaba PuHuiTi', 'Noto Sans SC', sans-serif" }

export const SUB_BASE: SubStyle = { font: '思源黑体', size: 64, color: 'white', bold: true, italic: false, underline: false, strike: false, align: 'center', letter: 0, line: 1.3, effect: 'plain' }

export const SUB_TPL: Asset[] = [
  { id: 'sub-plain', cat: 'subtitle', name: '默认字幕', sample: '默认字幕', sub: {} },
  { id: 'sub-title', cat: 'subtitle', name: '标题字幕', sample: '标题字幕', sub: { size: 96, letter: 4, effect: 'title' } },
  { id: 'sub-box', cat: 'subtitle', name: '口播字幕', sample: '口播字幕', sub: { size: 56, bold: false, effect: 'box' } },
]

/** 花字：装饰性文字效果，放在独立的花字轨 */
export const FANCY_TPL: Asset[] = [
  { id: 'fancy-stroke', cat: 'fancy', name: '花字·描边', sample: '花字描边', sub: { size: 84, color: 'gold', effect: 'stroke' } },
  { id: 'fancy-gradient', cat: 'fancy', name: '花字·渐变', sample: '花字渐变', sub: { size: 84, color: 'gold', effect: 'gradient' } },
  { id: 'fancy-bounce', cat: 'fancy', name: '综艺弹跳', sample: '综艺弹跳', sub: { size: 88, color: 'hotpink', italic: true, effect: 'bounce' } },
  { id: 'fancy-aqua', cat: 'fancy', name: '花字·青描边', sample: '青色描边', sub: { size: 84, color: 'aqua', effect: 'stroke' } },
  { id: 'fancy-gold', cat: 'fancy', name: '金色大标题', sample: '金色标题', sub: { size: 96, color: 'gold', letter: 4, effect: 'title' } },
]

export const TR_TPL: Asset[] = [
  { id: 'tr-dissolve', cat: 'transition', name: '叠化', tr: '叠化', gradient: 'bg-linear-to-r from-accent to-blue' },
  { id: 'tr-black', cat: 'transition', name: '闪黑', tr: '闪黑', gradient: 'bg-linear-to-r from-accent via-black to-blue' },
  { id: 'tr-slide-x', cat: 'transition', name: '左右滑动', tr: '左右滑动', gradient: 'bg-linear-to-r from-accent from-50% to-blue to-50%' },
  { id: 'tr-slide-y', cat: 'transition', name: '上下滑动', tr: '上下滑动', gradient: 'bg-linear-to-b from-accent from-50% to-blue to-50%' },
  { id: 'tr-zoom', cat: 'transition', name: '缩放', tr: '缩放', gradient: 'bg-radial from-blue from-30% to-accent to-70%' },
  { id: 'tr-rotate', cat: 'transition', name: '旋转', tr: '旋转', gradient: 'bg-conic from-accent via-blue to-accent' },
  { id: 'tr-glitch', cat: 'transition', name: '故障', tr: '故障', gradient: 'bg-linear-to-b from-pink via-accent to-blue' },
  { id: 'tr-page', cat: 'transition', name: '翻页', tr: '翻页', gradient: 'bg-linear-to-br from-accent from-55% to-blue to-55%' },
]
export const TR_TYPES = TR_TPL.map((t) => t.tr!)

export const SFX: Asset[] = [
  ['转场 Whoosh', 1.2],
  ['叮咚提示', 0.8],
  ['打字机', 2.4],
  ['掌声', 3.6],
  ['爆点鼓声', 1.0],
  ['气泡弹出', 0.5],
  ['翻页', 0.9],
  ['欢呼', 2.8],
].map(([name, d], i) => ({ id: `sfx-${i}`, cat: 'sfx' as const, name: name as string, duration: d as number }))

/** 波形示意（确定性伪随机，避免每次渲染跳动） */
export function waveOf(seed: string, n = 48) {
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return Array.from({ length: n }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0
    return 0.25 + ((h >>> 16) % 1000) / 1000 * 0.75 * (0.6 + 0.4 * Math.sin(i / 3))
  })
}

/* ---------------- 上一步生成片段 → 视频素材 ---------------- */

export type ActSnap = { id: string; no: number; name: string; voice: string; cover?: string; clips: GenClip[]; selected: string }

const cover = (k: number) => `https://images.unsplash.com/${GEN_COVERS[k % GEN_COVERS.length]}?auto=format&fit=crop&w=480&h=640&q=70`
const vLabel = (i: number) => `#${pad(i + 1)}`

type Version = { id: string; src?: string; cover?: string; duration: number }
/**
 * 视频素材：每个片段的所有版本平铺列出（每个版本一个素材，名称「片段N · #01」）。
 * 有生成记录时取生成的版本，否则模拟 1–3 个版本（每个 5–8 秒）；爱心标记沿用上一步的选择。
 */
export function videoAssets(acts: ActSnap[]): Asset[] {
  return acts.flatMap((a) => {
    let list: Version[]
    let heart: number
    if (a.clips.length) {
      list = a.clips.map((c) => ({ id: c.id, src: c.src, cover: c.cover, duration: Math.max(1, c.duration) }))
      heart = Math.max(0, a.clips.findIndex((c) => c.id === a.selected))
    } else {
      const n = 1 + ((a.no * 7) % 3)
      list = Array.from({ length: n }, (_, k) => ({ id: `${a.id}-m${k}`, src: GEN_CLIPS[(a.no + k) % GEN_CLIPS.length], cover: cover(a.no + k), duration: 5 + ((a.no * 3 + k * 5) % 4) }))
      heart = a.no % n
    }
    return list.map<Asset>((v, i) => ({ id: `act-${a.id}-${v.id}`, cat: 'video', name: `片段${a.no} · ${vLabel(i)}`, actNo: a.no, ref: v.id, heart: i === heart, cover: v.cover, src: v.src, duration: v.duration, hasAudio: true, paired: true }))
  })
}

/* ---------------- 片段创建 ---------------- */

const fitTf = (W: number, H: number, w?: number, h?: number): Transform => {
  const r = w && h ? w / h : W / H
  const cw = r > W / H ? W : H * r
  const ch = r > W / H ? W / r : H
  return { x: 0, y: 0, w: Math.round(cw), h: Math.round(ch), scale: 100, rotate: 0, opacity: 100 }
}

const LONG = 3600

export function clipFromAsset(a: Asset, start: number, W: number, H: number): Clip {
  const kind = CAT_TRACK[a.cat]!
  const base = { id: uid('c'), kind, name: a.name, start, speed: 1, volume: 0, srcOffset: 0, assetId: a.id }
  if (a.cat === 'video') {
    const d = a.duration ?? 5
    return { ...base, cover: a.cover, src: a.src, duration: d, srcDuration: d, hasAudio: !!a.hasAudio && !a.paired, ref: a.ref, actNo: a.actNo, tf: fitTf(W, H, a.w, a.h) }
  }
  if (a.cat === 'image') return { ...base, cover: a.cover, duration: 3, srcDuration: LONG, hasAudio: false, tf: fitTf(W, H, a.w, a.h) }
  // 字幕默认在画面下方，花字默认在画面中上方
  if (isText(a.cat))
    return { ...base, name: a.name, duration: 3, srcDuration: LONG, hasAudio: false, text: a.sample ?? '字幕', sub: { ...SUB_BASE, ...a.sub }, tf: { x: 0, y: Math.round(H * (a.cat === 'fancy' ? -0.16 : 0.28)), w: 0, h: 0, scale: 100, rotate: 0, opacity: 100 } }
  const d = a.duration ?? 3
  return { ...base, src: a.src, duration: d, srcDuration: d, hasAudio: true, wave: waveOf(a.id) }
}

const newTrack = (type: TrackType, clips: Clip[] = [], audioOf?: string): Track => ({ id: uid('t'), type, clips, locked: false, hidden: false, muted: false, audioOf })

/** 视频的配对音轨片段（与视频同起点、同时长，互为绑定组） */
function pairAudio(v: Clip, name: string): Clip {
  return { id: uid('c'), kind: 'audio', name, start: v.start, duration: v.duration, srcOffset: v.srcOffset, srcDuration: v.srcDuration, speed: v.speed, volume: 0, hasAudio: true, linkId: v.linkId, wave: waveOf(v.id) }
}

/** 初始时间线：视频轨按片段顺序放入爱心版本，生成片段自带口播 → 自动生成配对音轨 */
export function initialDoc(all: Asset[], W: number, H: number): Doc {
  const assets = all.filter((a) => a.heart)
  const vt = newTrack('video')
  const at = newTrack('audio', [], vt.id)
  let t = 0
  for (const a of assets) {
    const c = clipFromAsset(a, t, W, H)
    if (a.paired) {
      c.linkId = uid('l')
      at.clips.push(pairAudio(c, `${a.name} 口播`))
    }
    vt.clips.push(c)
    t = end(c)
  }
  return normalize({ tracks: at.clips.length ? [vt, at] : [vt], transitions: [] })
}

/* ---------------- 查询 ---------------- */

export function findClip(doc: Doc, id: string) {
  for (const t of doc.tracks) {
    const c = t.clips.find((x) => x.id === id)
    if (c) return { track: t, clip: c }
  }
  return null
}
export function partnerOf(doc: Doc, c: Clip) {
  if (!c.linkId) return null
  for (const t of doc.tracks) {
    const p = t.clips.find((x) => x.linkId === c.linkId && x.id !== c.id)
    if (p) return { track: t, clip: p }
  }
  return null
}
export const contentEnd = (doc: Doc) => Math.max(0, ...doc.tracks.flatMap((t) => t.clips.map(end)))
const sorted = (cs: Clip[]) => [...cs].sort((a, b) => a.start - b.start)

/** 片段在 [s, s+d) 内是否与轨道上其他片段重叠 */
export function free(track: Track, s: number, d: number, exclude?: string) {
  return s >= -EPS && track.clips.every((c) => c.id === exclude || end(c) <= s + EPS || c.start >= s + d - EPS)
}

/**
 * 放入轨道的落点：8px 内吸附相邻片段；正落在片段上 → 贴到它后面；空隙放不下 → 前挪到能放下的位置；仍放不下返回 null（调用方在上方新建轨道）。
 */
export function fitInto(track: Track, start: number, d: number, snap: number, exclude?: string): number | null {
  const cs = sorted(track.clips.filter((c) => c.id !== exclude))
  let s = Math.max(0, start)
  if (s <= snap) s = 0
  for (const c of cs) {
    if (Math.abs(s - end(c)) <= snap) s = end(c)
    else if (Math.abs(s + d - c.start) <= snap) s = c.start - d
  }
  s = Math.max(0, s)
  const on = cs.find((c) => s >= c.start - EPS && s < end(c) - EPS)
  if (on) s = end(on)
  const hit = cs.find((c) => c.start < s + d - EPS && end(c) > s + EPS)
  if (!hit) return s
  const prevEnd = Math.max(0, ...cs.filter((c) => end(c) <= hit.start + EPS && c.id !== hit.id).map(end))
  const back = hit.start - d
  return back >= prevEnd - EPS && back >= 0 ? back : null
}

/* ---------------- 规范化 ---------------- */

/** 转场重算 at（仍相邻才保留）；移除空轨道 */
export function normalize(doc: Doc): Doc {
  const transitions = doc.transitions.flatMap((tr) => {
    const t = doc.tracks.find((x) => x.id === tr.track)
    const a = t?.clips.find((c) => c.id === tr.a)
    const b = t?.clips.find((c) => c.id === tr.b)
    if (!a || !b || Math.abs(end(a) - b.start) > EPS * 2) return []
    return [{ ...tr, at: end(a), duration: Math.min(tr.duration, a.duration / 2, b.duration / 2) }]
  })
  return { tracks: doc.tracks.filter((t) => t.clips.length > 0), transitions }
}

const mapClips = (doc: Doc, f: (c: Clip, t: Track) => Clip): Doc => ({ ...doc, tracks: doc.tracks.map((t) => ({ ...t, clips: t.clips.map((c) => f(c, t)) })) })
export const patchClip = (doc: Doc, id: string, p: Partial<Clip> | ((c: Clip) => Partial<Clip>)) => mapClips(doc, (c) => (c.id === id ? { ...c, ...(typeof p === 'function' ? p(c) : p) } : c))
export const patchTrack = (doc: Doc, id: string, p: Partial<Track>): Doc => ({ ...doc, tracks: doc.tracks.map((t) => (t.id === id ? { ...t, ...p } : t)) })
export const patchTr = (doc: Doc, id: string, p: Partial<Transition>): Doc => normalize({ ...doc, transitions: doc.transitions.map((t) => (t.id === id ? { ...t, ...p } : t)) })

/* ---------------- 落点 ---------------- */

export type Drop = { kind: 'into'; track: string; start: number } | { kind: 'new'; index: number; start: number }

function insertTrack(doc: Doc, index: number, t: Track): Doc {
  const tracks = [...doc.tracks]
  tracks.splice(clamp(index, 0, tracks.length), 0, t)
  return { ...doc, tracks }
}
function put(doc: Doc, drop: Drop, c: Clip): { doc: Doc; track: string } {
  if (drop.kind === 'into') return { doc: { ...doc, tracks: doc.tracks.map((t) => (t.id === drop.track ? { ...t, clips: [...t.clips, { ...c, start: drop.start }] } : t)) }, track: drop.track }
  const t = newTrack(c.kind, [{ ...c, start: drop.start }])
  return { doc: insertTrack(doc, drop.index, t), track: t.id }
}

/** 把片段放到轨道上（不吸附）：放不下则在 ref 轨道旁新建同类轨道 */
function placeNear(doc: Doc, c: Clip, refTrack: string, below: boolean, audioOf?: string): Doc {
  const t = doc.tracks.find((x) => x.id === refTrack)
  if (t && t.type === c.kind && !t.locked && free(t, c.start, c.duration)) return patchTrack(doc, t.id, { clips: [...t.clips, c] })
  const i = doc.tracks.findIndex((x) => x.id === refTrack)
  return insertTrack(doc, i < 0 ? doc.tracks.length : below ? i + 1 : i, newTrack(c.kind, [c], audioOf ?? t?.audioOf))
}

/** 视频的音轨落位：已有对应音频轨且放得下就放进去，否则在其下方新建一条 */
function placeAudioFor(doc: Doc, videoTrack: string, a: Clip): Doc {
  const own = doc.tracks.filter((t) => t.type === 'audio' && t.audioOf === videoTrack && !t.locked)
  const fit = own.find((t) => free(t, a.start, a.duration))
  if (fit) return patchTrack(doc, fit.id, { clips: [...fit.clips, a] })
  const ref = own.length ? own[own.length - 1].id : videoTrack
  const i = doc.tracks.findIndex((t) => t.id === ref)
  return insertTrack(doc, i + 1, newTrack('audio', [a], videoTrack))
}

export function addAsset(doc: Doc, a: Asset, drop: Drop, W: number, H: number): { doc: Doc; id: string } {
  const c = clipFromAsset(a, drop.start, W, H)
  if (a.paired) c.linkId = uid('l')
  const r = put(doc, drop, c)
  let next = r.doc
  if (a.paired) next = placeAudioFor(next, r.track, pairAudio({ ...c, start: drop.start }, `${a.name} 口播`))
  return { doc: normalize(next), id: c.id }
}

/** 移动片段（绑定的片段按相同位移联动；联动片段放不下时在其轨道旁新建轨道） */
export function moveClip(doc: Doc, id: string, drop: Drop): Doc {
  const f = findClip(doc, id)
  if (!f) return doc
  const p = partnerOf(doc, f.clip)
  const delta = drop.start - f.clip.start
  let next: Doc = { ...doc, tracks: doc.tracks.map((t) => ({ ...t, clips: t.clips.filter((c) => c.id !== id && c.id !== p?.clip.id) })) }
  next = put(next, drop, f.clip).doc
  if (p) {
    const moved = { ...p.clip, start: Math.max(0, p.clip.start + delta) }
    next = placeNear(next, moved, p.track.id, p.track.type === 'audio')
  }
  return normalize(next)
}

/* ---------------- 转场 ---------------- */

export type Junction = { track: string; a: string; b: string; at: number }
export function junctions(doc: Doc): Junction[] {
  return doc.tracks
    .filter((t) => t.type === 'video' && !t.locked)
    .flatMap((t) => {
      const cs = sorted(t.clips)
      return cs.slice(1).flatMap((b, i) => (Math.abs(end(cs[i]) - b.start) <= EPS * 2 ? [{ track: t.id, a: cs[i].id, b: b.id, at: b.start }] : []))
    })
}
export function addTransition(doc: Doc, j: Junction, type: string): { doc: Doc; id: string } {
  const old = doc.transitions.find((t) => t.a === j.a && t.b === j.b)
  if (old) return { doc: patchTr(doc, old.id, { type }), id: old.id }
  const id = uid('tr')
  return { doc: normalize({ ...doc, transitions: [...doc.transitions, { id, type, at: j.at, duration: 1, track: j.track, a: j.a, b: j.b }] }), id }
}

/* ---------------- 裁剪 / 分割 / 删除 ---------------- */

/** 拖拽边缘的可调范围（同时满足绑定片段的限制） */
export function trimRange(doc: Doc, id: string, side: 'l' | 'r'): [number, number] {
  const f = findClip(doc, id)
  if (!f) return [0, 0]
  const one = (c: Clip, t: Track): [number, number] => {
    const others = t.clips.filter((x) => x.id !== c.id)
    if (side === 'l') {
      const prevEnd = Math.max(0, ...others.filter((x) => end(x) <= c.start + EPS).map(end))
      return [Math.max(prevEnd - c.start, bounded(c) ? -c.srcOffset / c.speed : -Infinity, -c.start), c.duration - MIN_DUR]
    }
    const nextStart = Math.min(Infinity, ...others.filter((x) => x.start >= end(c) - EPS).map((x) => x.start))
    return [MIN_DUR - c.duration, Math.min(nextStart - end(c), bounded(c) ? (c.srcDuration - c.srcOffset) / c.speed - c.duration : Infinity)]
  }
  const r = one(f.clip, f.track)
  const p = partnerOf(doc, f.clip)
  if (!p) return r
  const q = one(p.clip, p.track)
  return [Math.max(r[0], q[0]), Math.min(r[1], q[1])]
}
const trimOne = (c: Clip, side: 'l' | 'r', d: number): Clip => (side === 'l' ? { ...c, start: c.start + d, duration: c.duration - d, srcOffset: c.srcOffset + d * c.speed } : { ...c, duration: c.duration + d })
export function trimClip(doc: Doc, id: string, side: 'l' | 'r', d: number): Doc {
  const f = findClip(doc, id)
  if (!f) return doc
  const link = f.clip.linkId
  return normalize(mapClips(doc, (c) => (c.id === id || (link && c.linkId === link) ? trimOne(c, side, d) : c)))
}

/**
 * 转场交接处的联动裁剪（δ 为片段时长变化量）：
 * side 'r' 调整前一段的出点，'l' 调整后一段的入点；片段（及绑定片段）起点不变，
 * 交接点之后的片段（含绑定片段所在轨道）整体随之平移，转场与相邻片段始终衔接。
 */
function ripplePlan(doc: Doc, id: string) {
  const f = findClip(doc, id)
  if (!f) return null
  const p = partnerOf(doc, f.clip)
  const trimmed = new Set([f.clip.id, ...(p ? [p.clip.id] : [])])
  const pivot = end(f.clip)
  const affected = new Set([f.track.id, ...(p ? [p.track.id] : [])])
  const moving = new Set<string>()
  // 闭包：平移片段的绑定片段所在轨道也一并平移，保持音画同步
  for (let grew = true; grew; ) {
    grew = false
    for (const t of doc.tracks)
      if (affected.has(t.id))
        for (const c of t.clips)
          if (!trimmed.has(c.id) && !moving.has(c.id) && c.start >= pivot - EPS) {
            moving.add(c.id)
            const q = partnerOf(doc, c)
            if (q && !affected.has(q.track.id)) (affected.add(q.track.id), (grew = true))
          }
  }
  return { trimmed, moving, affected }
}
export function rippleRange(doc: Doc, id: string, side: 'l' | 'r'): [number, number] {
  const plan = ripplePlan(doc, id)
  if (!plan) return [0, 0]
  let lo = -Infinity
  let hi = Infinity
  for (const t of doc.tracks)
    for (const c of t.clips) {
      if (plan.trimmed.has(c.id)) {
        lo = Math.max(lo, MIN_DUR - c.duration)
        if (bounded(c)) hi = Math.min(hi, side === 'r' ? (c.srcDuration - c.srcOffset) / c.speed - c.duration : c.srcOffset / c.speed)
      } else if (plan.moving.has(c.id)) {
        // 向左平移时不能压到前方静止的片段
        const prevEnd = Math.max(0, ...t.clips.filter((x) => !plan.moving.has(x.id) && !plan.trimmed.has(x.id) && end(x) <= c.start + EPS).map(end))
        lo = Math.max(lo, prevEnd - c.start)
      }
    }
  return [Math.min(lo, 0), Math.max(hi, 0)]
}
export function rippleTrim(doc: Doc, id: string, side: 'l' | 'r', d: number): Doc {
  const plan = ripplePlan(doc, id)
  if (!plan) return doc
  return normalize(
    mapClips(doc, (c) => {
      if (plan.trimmed.has(c.id)) return side === 'r' ? { ...c, duration: c.duration + d } : { ...c, duration: c.duration + d, srcOffset: c.srcOffset - d * c.speed }
      return plan.moving.has(c.id) ? { ...c, start: c.start + d } : c
    }),
  )
}

/** 播放头处可切：片段在 (start, end) 内 */
export const cuttable = (c: Clip | undefined, t: number) => !!c && t > c.start + MIN_DUR / 2 && t < end(c) - MIN_DUR / 2

export function splitAt(doc: Doc, id: string, t: number): Doc {
  const f = findClip(doc, id)
  if (!f || !cuttable(f.clip, t)) return doc
  const link = f.clip.linkId
  const link2 = link ? uid('l') : undefined
  const map = new Map<string, string>()
  const tracks = doc.tracks.map((tr) => ({
    ...tr,
    clips: tr.clips.flatMap((c) => {
      if (c.id !== id && !(link && c.linkId === link)) return [c]
      const d = t - c.start
      const right: Clip = { ...c, id: uid('c'), start: t, duration: c.duration - d, srcOffset: c.srcOffset + d * c.speed, linkId: link2 }
      map.set(c.id, right.id)
      return [{ ...c, duration: d }, right]
    }),
  }))
  // 以右半段为起点的转场改挂到新片段
  const transitions = doc.transitions.map((tr) => (map.has(tr.a) ? { ...tr, a: map.get(tr.a)! } : tr))
  return normalize({ tracks, transitions })
}

/** 向左裁剪：去掉播放头左侧；向右裁剪：去掉播放头右侧（裁掉部分仅隐藏，可拖回） */
export function cutTo(doc: Doc, id: string, t: number, side: 'l' | 'r'): Doc {
  const f = findClip(doc, id)
  if (!f || !cuttable(f.clip, t)) return doc
  return side === 'l' ? trimClip(doc, id, 'l', t - f.clip.start) : trimClip(doc, id, 'r', t - end(f.clip))
}

export function removeSel(doc: Doc, sel: Sel): Doc {
  if (!sel) return doc
  if (sel.kind === 'tr') return { ...doc, transitions: doc.transitions.filter((t) => t.id !== sel.id) }
  const f = findClip(doc, sel.id)
  if (!f) return doc
  const link = f.clip.linkId
  // 删除视频时一并删除绑定音轨；单独删除音轨时解除绑定
  const both = f.clip.kind === 'video'
  return normalize(
    mapClips({ ...doc, tracks: doc.tracks.map((t) => ({ ...t, clips: t.clips.filter((c) => c.id !== sel.id && !(both && link && c.linkId === link)) })) }, (c) => (link && c.linkId === link ? { ...c, linkId: undefined } : c)),
  )
}

/** 删除整条轨道：与删除片段一致，视频轨连同绑定音轨片段一起删除，其余轨道仅解除绑定 */
export function removeTrack(doc: Doc, id: string): Doc {
  const t = doc.tracks.find((x) => x.id === id)
  if (!t) return doc
  const links = new Set(t.clips.map((c) => c.linkId).filter(Boolean))
  const both = t.type === 'video'
  const tracks = doc.tracks
    .filter((x) => x.id !== id)
    .map((x) => ({ ...x, audioOf: x.audioOf === id ? undefined : x.audioOf, clips: x.clips.filter((c) => !(both && c.linkId && links.has(c.linkId))).map((c) => (c.linkId && links.has(c.linkId) ? { ...c, linkId: undefined } : c)) }))
  return normalize({ ...doc, tracks })
}

/* ---------------- 时长变化（变速 / 切换版本）：后续片段整体前后挪动 ---------------- */

function retime(doc: Doc, id: string, f: (c: Clip) => Partial<Clip>): Doc {
  const hit = findClip(doc, id)
  if (!hit) return doc
  const link = hit.clip.linkId
  const changed = new Set(doc.tracks.flatMap((t) => t.clips.filter((c) => c.id === id || (link && c.linkId === link)).map((c) => c.id)))
  const shift = new Map<string, number>()
  let next = doc
  for (const t of doc.tracks)
    for (const c of t.clips) {
      if (!changed.has(c.id)) continue
      const n = { ...c, ...f(c) }
      const delta = end(n) - end(c)
      next = patchClip(next, c.id, n)
      if (Math.abs(delta) < EPS) continue
      for (const o of t.clips)
        if (!changed.has(o.id) && o.start >= end(c) - EPS) {
          shift.set(o.id, delta)
          if (o.linkId) for (const tt of doc.tracks) for (const q of tt.clips) if (q.linkId === o.linkId && q.id !== o.id && !changed.has(q.id)) shift.set(q.id, delta)
        }
    }
  next = mapClips(next, (c) => (shift.has(c.id) ? { ...c, start: Math.max(0, c.start + shift.get(c.id)!) } : c))
  return normalize(next)
}

export const setSpeed = (doc: Doc, id: string, speed: number) => retime(doc, id, (c) => ({ speed, duration: Math.max(MIN_DUR, (c.duration * c.speed) / speed) }))

/** 剥离音轨：生成绑定的音频片段，视频本身的声音由音轨承担 */
export function stripAudio(doc: Doc, id: string): Doc {
  const f = findClip(doc, id)
  if (!f || f.clip.kind !== 'video') return doc
  const linkId = uid('l')
  const v = { ...f.clip, hasAudio: false, linkId, busy: undefined }
  let next = patchClip(doc, id, v)
  next = placeAudioFor(next, f.track.id, { ...pairAudio(v, `${v.name} 音频`), volume: f.clip.volume })
  return normalize(next)
}

/* ---------------- 智能字幕 ---------------- */

const sentences = (s: string) => s.split(/[，。！？；、,.!?;\s]+/).filter(Boolean)

/** 为视频轨整体识别语音：每条约 3 秒，末尾不足 1 秒并入上一条；生成一条字幕轨放在最上方 */
export function autoSubtitles(doc: Doc, videoTrack: string, voiceOf: (c: Clip) => string, W: number, H: number): Doc {
  const t = doc.tracks.find((x) => x.id === videoTrack)
  if (!t) return doc
  const subs: Clip[] = []
  for (const c of sorted(t.clips)) {
    const words = sentences(voiceOf(c))
    const spans: [number, number][] = []
    for (let s = c.start; s < end(c) - EPS; s += 3) spans.push([s, Math.min(end(c), s + 3)])
    if (spans.length > 1 && spans[spans.length - 1][1] - spans[spans.length - 1][0] < 1) spans[spans.length - 2][1] = spans.pop()![1]
    spans.forEach(([s, e], i) => {
      // 口播按句均分到各条字幕；句子少于字幕条数时按序循环
      const from = Math.floor((i * words.length) / spans.length)
      const to = Math.max(Math.floor(((i + 1) * words.length) / spans.length), from + 1)
      const text = words.length ? words.slice(from, to).join('，') || words[i % words.length] : '（未识别到语音）'
      const a = clipFromAsset(SUB_TPL.find((x) => x.id === 'sub-box')!, s, W, H)
      subs.push({ ...a, name: '智能字幕', text, duration: e - s })
    })
  }
  return normalize(insertTrack(doc, 0, newTrack('subtitle', subs)))
}
