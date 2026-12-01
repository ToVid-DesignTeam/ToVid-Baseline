import { useSyncExternalStore } from 'react'
import { DEFAULT_NODE_PRESETS, makeNode, uid, type CEdge, type CNode, type CanvasDoc, type Content, type Folder, type CGroup, type NodePresets } from './types'

/* ================= 示例素材（生成结果 / 素材库） ================= */
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=720&q=75`
export const ASSET_IMAGES = [
  { name: '玫瑰果油', url: u('photo-1779228900994-5b055597a0ec'), w: 1024, h: 1024 },
  { name: '精华滴管瓶', url: u('photo-1764694187721-a5035d777fdf'), w: 768, h: 1024 },
  { name: '视黄醇精华', url: u('photo-1773567844398-debd18f215b4'), w: 1024, h: 1024 },
  { name: '彩色按压瓶', url: u('photo-1771519902689-0a5c7be8efe6'), w: 1024, h: 768 },
  { name: '白橙跑鞋', url: u('photo-1560769629-975ec94e6a86'), w: 768, h: 1024 },
  { name: '红白运动鞋', url: u('photo-1600185365483-26d7a4cc7519'), w: 1024, h: 768 },
  { name: '酒红帆布鞋', url: u('photo-1525966222134-fcfa99b8ae77'), w: 768, h: 1024 },
]
export const wave = (n = 48, seed = 1) => Array.from({ length: n }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.7 + seed) * Math.cos(i * 0.23 + seed * 2)))
export const ASSET_AUDIOS = [
  { name: '轻快带货 BGM', duration: 32, wave: wave(48, 1) },
  { name: '温柔女声口播', duration: 18, wave: wave(48, 3) },
  { name: '促销倒计时音效', duration: 6, wave: wave(48, 5) },
]
export const ASSET_VIDEOS = [
  { name: '跑鞋 360° 展示', poster: ASSET_IMAGES[5].url, w: 1080, h: 1920, duration: 15 },
  { name: '精华开箱特写', poster: ASSET_IMAGES[1].url, w: 1080, h: 1920, duration: 12 },
  { name: '护肤套装平铺', poster: ASSET_IMAGES[3].url, w: 1920, h: 1080, duration: 10 },
]

/* ================= 模板：快速入口 & 示例画布 ================= */
export type TemplateId = 't2i' | 'i2i' | 'video' | 'script' | 'audio' | 'avatar' | 'img2video' | 'script2film' | 'voiceover' | 'poster'
const img = (i: number): Content => ({ kind: 'image', ...ASSET_IMAGES[i] })

function build(id: TemplateId | 'blank', presets: NodePresets = DEFAULT_NODE_PRESETS): { nodes: CNode[]; edges: CEdge[] } {
  const e = (a: CNode, fp: string, b: CNode, tp: string, label?: string): CEdge => ({ id: uid('e'), from: a.id, fp: fp && 'out', to: b.id, tp: tp && 'in', label })
  if (id === 't2i') return { nodes: [makeNode('image', 0, 0, { name: '文生图', params: { mode: 't2i' } }, presets)], edges: [] }
  if (id === 'i2i') {
    const r = makeNode('image', 0, 0, { name: '参考图' }, presets)
    const g = makeNode('image', 420, 0, { name: '图生图' }, presets)
    g.params.mode = 'i2i'
    return { nodes: [r, g], edges: [e(r, 'image', g, 'ref')] }
  }
  if (id === 'video') return { nodes: [makeNode('video', 0, 0, { name: '视频生成' }, presets)], edges: [] }
  if (id === 'script') return { nodes: [makeNode('script', 0, 0, { name: '脚本生成' }, presets)], edges: [] }
  if (id === 'audio') return { nodes: [makeNode('audio', 0, 0, { name: '音频生成' }, presets)], edges: [] }
  if (id === 'avatar') return { nodes: [makeNode('avatar', 0, 0, { name: '数字人生成' }, presets)], edges: [] }
  if (id === 'img2video') {
    const a = makeNode('image', 0, 40, { name: '商品主图' }, presets)
    const s = makeNode('text', 0, 360, { name: '卖点文案' }, presets)
    const v = makeNode('video', 420, 120, { name: '带货短视频' }, presets)
    return { nodes: [a, s, v], edges: [e(a, 'image', v, 'image', '首帧'), e(s, 'text', v, 'prompt')] }
  }
  if (id === 'script2film') {
    const s = makeNode('script', 0, 80, { name: '分镜脚本' }, presets)
    const i = makeNode('image', 420, 0, { name: '分镜画面' }, presets)
    const a = makeNode('audio', 420, 420, { name: '旁白配音' }, presets)
    const v = makeNode('video', 840, 160, { name: '成片' }, presets)
    return { nodes: [s, i, a, v], edges: [e(s, 'script', i, 'prompt'), e(s, 'script', a, 'text'), e(i, 'image', v, 'image'), e(a, 'audio', v, 'audio', '配音')] }
  }
  if (id === 'voiceover') {
    const t = makeNode('text', 0, 60, { name: '口播文案' }, presets)
    const a = makeNode('audio', 420, 60, { name: '数字人配音' }, presets)
    return { nodes: [t, a], edges: [e(t, 'text', a, 'text')] }
  }
  if (id === 'poster') {
    const t = makeNode('text', 0, 60, { name: '主图卖点' }, presets)
    const i = makeNode('image', 420, 0, { name: '爆款主图' }, presets)
    return { nodes: [t, i], edges: [e(t, 'text', i, 'prompt')] }
  }
  return { nodes: [], edges: [] }
}
export const TEMPLATE_NAMES: Record<TemplateId, string> = { t2i: '文生图', i2i: '图生图', video: '视频生成', script: '脚本生成', audio: '音频生成', avatar: '数字人生成', img2video: '商品图生视频', script2film: '脚本一键成片', voiceover: '口播配音', poster: '爆款主图' }

/* ================= 状态 ================= */
type State = { canvases: CanvasDoc[]; folders: Folder[]; presets?: NodePresets }
const KEY = 'tovid.canvas.v1'
const H = 3600_000

function seed(): State {
  const now = Date.now()
  const f1: Folder = { id: 'f-618', name: '618 大促', createdAt: now - 20 * 24 * H }
  const f2: Folder = { id: 'f-beauty', name: '美妆个护', createdAt: now - 30 * 24 * H }
  const mk = (name: string, ago: number, t: TemplateId, folderId: string | null, fill?: (ns: CNode[]) => void): CanvasDoc => {
    const g = build(t)
    fill?.(g.nodes)
    // 示例更新时间：创建后编辑过一段时间（不晚于当前）
    return { id: uid('c'), name, createdAt: now - ago, updatedAt: Math.min(now, now - ago + (ago % (5 * H)) * 0.6), folderId, ...g }
  }
  const withImg = (i: number) => (ns: CNode[]) => {
    const n = ns.find((x) => x.type === 'image')
    if (n) n.content = img(i)
  }
  return {
    folders: [f1, f2],
    canvases: [
      mk('玫瑰果油种草短视频', 0.4 * H, 'img2video', null, withImg(0)),
      mk('跑鞋 618 主图', 3 * H, 'poster', f1.id, withImg(5)),
      mk('精华液开箱脚本成片', 26 * H, 'script2film', f2.id, withImg(1)),
      mk('护肤套装口播配音', 2 * 24 * H, 'voiceover', f2.id),
      mk('帆布鞋爆款复刻', 3 * 24 * H, 'img2video', null, withImg(6)),
      mk('视黄醇精华卖点海报', 5 * 24 * H, 'poster', f2.id, withImg(2)),
      mk('618 预热倒计时', 8 * 24 * H, 'script2film', f1.id),
      mk('按压瓶系列主图', 12 * 24 * H, 'poster', null, withImg(3)),
      mk('运动鞋上新口播', 16 * 24 * H, 'voiceover', null),
    ],
  }
}

/** 视频模型改名（只保留中文名称）：读取本地画布时把旧名称换成新名称，保留用户原先的选择 */
const RENAMED: Record<string, string> = {
  '全能版2.0（热门）': '全能版（热门）',
  '高阶版2.5': '高阶版',
  '轻快版Mini': '轻快版',
  '轻享版2.5flash': '轻享版',
  '质感版H': '质感版',
  '均衡版W': '均衡版',
}
const migrate = (n: CNode): CNode => {
  const m = n.params?.model
  return m && RENAMED[m] ? { ...n, params: { ...n.params, model: RENAMED[m] } } : n
}

function load(): State | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as State
    return { ...s, canvases: s.canvases.map((c) => ({ ...c, nodes: c.nodes.map(migrate) })) }
  } catch {
    return null
  }
}
// 本地上传 / 录音为临时 blob 地址，刷新后失效，不做持久化
const strip = (n: CNode): CNode => {
  const c = n.content
  const url = c && 'url' in c ? c.url : undefined
  return { ...n, status: n.status === 'disabled' ? 'disabled' : 'idle', content: url?.startsWith('blob:') ? undefined : c }
}

let state: State = load() ?? seed()
const subs = new Set<() => void>()
function set(next: State) {
  state = next
  subs.forEach((f) => f())
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...next, canvases: next.canvases.map((c) => ({ ...c, nodes: c.nodes.map(strip) })) }))
  } catch {
    /* 存储已满时忽略 */
  }
}

export function useCanvasStore() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  )
}
export const getCanvas = (id: string) => state.canvases.find((c) => c.id === id)

/* ================= 操作 ================= */
export function createCanvas({ folderId = null, template }: { folderId?: string | null; template?: TemplateId } = {}) {
  const presets = state.presets ?? DEFAULT_NODE_PRESETS
  const n = state.canvases.filter((c) => c.name.startsWith('未命名画布')).length
  const doc: CanvasDoc = { id: uid('c'), name: template ? TEMPLATE_NAMES[template] : `未命名画布 ${n + 1}`, createdAt: Date.now(), folderId, presets, ...build(template ?? 'blank', presets) }
  set({ ...state, canvases: [doc, ...state.canvases] })
  return doc.id
}
const patchCanvas = (id: string, p: Partial<CanvasDoc>) => set({ ...state, canvases: state.canvases.map((c) => (c.id === id ? { ...c, ...p, updatedAt: Date.now() } : c)) })
export const renameCanvas = (id: string, name: string) => patchCanvas(id, { name })
export const moveCanvas = (id: string, folderId: string | null) => patchCanvas(id, { folderId })
/** 保存画布统一节点默认参数（同步写入当前画布与全局偏好，后续新建节点与新建画布自动沿用） */
export const saveNodePresets = (id: string, presets: NodePresets) =>
  set({
    ...state,
    presets,
    canvases: state.canvases.map((c) => (c.id === id ? { ...c, presets, updatedAt: Date.now() } : c)),
  })
/** 编辑器自动保存：内容未变化时（如仅打开画布）不更新修改时间 */
export const saveCanvas = (id: string, nodes: CNode[], edges: CEdge[], groups: CGroup[] = []) => {
  const c = getCanvas(id)
  if (c && c.nodes === nodes && c.edges === edges && (c.groups === groups || (!c.groups?.length && !groups.length))) return
  patchCanvas(id, { nodes, edges, groups })
}
export const deleteCanvas = (id: string) => set({ ...state, canvases: state.canvases.filter((c) => c.id !== id) })

export function createFolder() {
  const f: Folder = { id: uid('f'), name: '新建文件夹', createdAt: Date.now() }
  set({ ...state, folders: [f, ...state.folders] })
  return f.id
}
export const renameFolder = (id: string, name: string) => set({ ...state, folders: state.folders.map((f) => (f.id === id ? { ...f, name, updatedAt: Date.now() } : f)) })
/** 删除文件夹：其中的画布移回全部画布 */
export const deleteFolder = (id: string) =>
  set({ folders: state.folders.filter((f) => f.id !== id), canvases: state.canvases.map((c) => (c.folderId === id ? { ...c, folderId: null } : c)) })

/* ================= 时间 ================= */
export function fmtTime(t: number) {
  const d = Date.now() - t
  if (d < 60_000) return '刚刚'
  if (d < H) return `${Math.floor(d / 60_000)} 分钟前`
  if (d < 24 * H) return `${Math.floor(d / H)} 小时前`
  if (d < 7 * 24 * H) return `${Math.floor(d / 24 / H)} 天前`
  const x = new Date(t)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
