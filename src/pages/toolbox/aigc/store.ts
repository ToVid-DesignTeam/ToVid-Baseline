import { useSyncExternalStore } from 'react'

/**
 * AI 生图 · 对话存储（模块级，切换页面后保留本次会话的对话与任务）。
 * 生成为演示实现：约 3 秒后返回示例图片；接入生图接口后替换 run()。
 * 失败演示：提示词含「超时」时首次生成超时（重试成功）；含敏感词时判定违规。
 */

export const MODELS = [
  { v: '万象 Image 3.0', desc: '通用写实，商品与人像表现稳定' },
  { v: 'Seedream 4.0', desc: '电影感光影，氛围与构图出众' },
  { v: 'Flux Pro', desc: '3D 与材质渲染，细节锐利' },
  { v: 'Illustrious XL', desc: '插画与艺术风格' },
] as const
export type Model = (typeof MODELS)[number]['v']
/** AI 生图默认模型的底层名称，与历史任务中的模型值分开。 */
export const DEFAULT_IMAGE_MODEL_LABEL = 'GPT image 2.0'
export const imageModelLabel = (model: Model) =>
  model === '万象 Image 3.0' ? DEFAULT_IMAGE_MODEL_LABEL : model
/** 单张基础消耗影豆（按 1K 计） */
const BASE_COST = 4
/** 清晰度：短边像素与消耗倍率（16:9 · 1K = 1920 × 1080） */
export const RESOLUTIONS = [
  { v: '1K', short: 1080, rate: 1 },
  { v: '2K', short: 1440, rate: 1.5 },
  { v: '4K', short: 2160, rate: 2 },
] as const
export type Res = (typeof RESOLUTIONS)[number]['v']
export const RATIOS = ['1:1', '9:16', '16:9', '3:4', '4:3'] as const
export type Ratio = (typeof RATIOS)[number]
export const ratioOf = (r: Ratio) => {
  const [w, h] = (RATIOS.includes(r) ? r : '16:9').split(':').map(Number)
  return { w, h }
}
export const COUNTS = [1, 2, 3, 4] as const
export type Count = (typeof COUNTS)[number]
/** 参考图上限 */
export const MAX_REFS = 4

/** 尺寸像素范围（手动输入分辨率时失焦校正） */
export const SIZE_MIN = 256
export const SIZE_MAX = 4096
/** 比例 + 清晰度 → 宽高像素（短边取清晰度像素） */
export function dims(r: Ratio, res: Res) {
  const { w, h } = ratioOf(r)
  const short = (RESOLUTIONS.find((x) => x.v === res) ?? RESOLUTIONS[0]).short
  return w >= h ? { w: Math.round((short * w) / h), h: short } : { w: short, h: Math.round((short * h) / w) }
}
/**
 * 参数：比例 / 清晰度 / 分辨率（宽 × 高像素）/ 生成数量。选择比例与清晰度时分辨率自动回显；
 * 手动修改宽或高后比例与清晰度取消选择（为 null，按自定义尺寸生成）。
 */
export type Draft = { prompt: string; refs: string[]; model: Model; ratio: Ratio | null; res: Res | null; w: number; h: number; count: Count }
/** 模型不在界面中选择，固定使用默认模型 */
export const EMPTY_DRAFT: Draft = { prompt: '', refs: [], model: '万象 Image 3.0', ratio: '16:9', res: '1K', ...dims('16:9', '1K'), count: 1 }
/** 从任务中取回草稿字段（引用 / 再次生成） */
export const draftOf = (t: Draft): Draft => ({ prompt: t.prompt, refs: [...t.refs], model: t.model, ratio: t.ratio, res: t.res, w: t.w, h: t.h, count: t.count })

export type FailReason = 'timeout' | 'violation'
export type Task = Draft & {
  id: string
  createdAt: number
  status: 'running' | 'done' | 'failed'
  images: string[]
  error?: FailReason
  /** 已尝试次数（重试累加） */
  tries: number
}

/** 参数查找：取值不在当前选项中时（如旧版本参数、热更新保留的旧状态）回退到默认项，避免渲染崩溃 */
/** 消耗倍率：选择清晰度时取其倍率；自定义尺寸按像素面积相对 1K（1920 × 1080）折算（1–2 倍，0.5 一档） */
const rateOf = (d: Pick<Draft, 'res' | 'w' | 'h'>) => {
  const r = RESOLUTIONS.find((x) => x.v === d.res)
  if (r) return r.rate
  return Math.min(2, Math.max(1, Math.round(Math.sqrt((d.w * d.h) / (1920 * 1080)) * 2) / 2))
}
export const costOf = (d: Pick<Draft, 'res' | 'w' | 'h' | 'count'>) => Math.ceil(BASE_COST * rateOf(d)) * (d.count || 1)

/** 示例图片池：按模型擅长的风格 */
const POOLS: Record<Model, string[]> = {
  '万象 Image 3.0': ['photo-1586495777744-4413f21062fa', 'photo-1654973433534-1238e06f6b38', 'photo-1700342394076-9adfc158c279', 'photo-1724749127402-7e646d794873', 'photo-1761845047498-56827f416735', 'photo-1790864238245-757867ad1f05', 'photo-1700342390961-51ae04f4de02', 'photo-1700342390964-2702b77d09b9'],
  'Seedream 4.0': ['photo-1652201837148-edf8032ae8c1', 'photo-1725397438618-6bbdfbfba26b', 'photo-1635615907382-9bee0f68ba57', 'photo-1726591466875-8868a42b4e10', 'photo-1732639310013-a3a58d5dbaf8', 'photo-1647014475010-77094d39fadd', 'photo-1635615907408-b7c194858608', 'photo-1594079086342-f5673525012a'],
  'Flux Pro': ['photo-1622547748225-3fc4abd2cca0', 'photo-1634618948828-aa7b3d0724fd', 'photo-1627037558426-c2d07beda3af', 'photo-1629192819661-6669f030b20f', 'photo-1732006358505-e2f6a623adc2', 'photo-1688025950970-2ffb840b8f64', 'photo-1685350854473-3f7822f1633a', 'photo-1740175541716-ba5561127a72'],
  'Illustrious XL': ['photo-1615184697985-c9bde1b07da7', 'photo-1580566176138-daa588058b59', 'photo-1625277546131-df7a27a6a345', 'photo-1533158326339-7f3cf2404354', 'photo-1532640331846-d2da5987c3ee', 'photo-1739476478915-8646a5f88d0d', 'photo-1536759078151-61c8b6f156a8', 'photo-1599503613556-0f18b122d281'],
}
const BANNED = ['暴力', '血腥', '色情', '违规']

/** 按比例裁切示例图片（长边 1280） */
export function imageUrl(id: string, w: number, h: number, long = 1280) {
  const W = w >= h ? long : Math.round((long * w) / h)
  const H = w >= h ? Math.round((long * h) / w) : long
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${W}&h=${H}&q=80`
}
export const sizeOf = (t: Pick<Draft, 'w' | 'h'>) => ({ w: t.w, h: t.h })

/** 对话：一个独立任务，内含多轮生成（批次按时间正序）；不同对话之间内容互不相关 */
export type Chat = { id: string; title: string; createdAt: number; updatedAt: number; /** 置顶时间，未置顶为 undefined */ pinnedAt?: number; tasks: Task[] }
export const NEW_CHAT_TITLE = '新对话'

let seq = 0
let pick = 0
const DAY = 86400000

/** 演示数据：分布在今天 / 昨天 / 七天内 / 更早，便于查看分组 */
function seed(): Chat[] {
  const now = Date.now()
  const rows: [string, number, Partial<Draft>, string[]][] = [
    ['玫瑰金香水产品图', 2 * 3600e3, { ratio: '3:4', count: 2 }, ['一瓶玫瑰金香水置于大理石台面，柔和侧光，背景是虚化的粉色花瓣，商业产品摄影', '同样的香水，换成清晨窗边的自然光，加入水珠质感']],
    ['夏日海边度假海报', DAY + 5 * 3600e3, { ratio: '9:16', model: 'Seedream 4.0' }, ['夏日海边度假海报，椰树与落日，电影感暖色调，留出顶部标题区域']],
    ['赛博朋克城市夜景', 3 * DAY, { ratio: '16:9', model: 'Seedream 4.0', count: 2 }, ['赛博朋克风格的城市夜景，霓虹灯倒映在雨后的街道上，俯视视角']],
    ['国潮插画风茶饮包装', 5 * DAY, { ratio: '1:1', model: 'Illustrious XL' }, ['国潮插画风格的茶饮包装设计，祥云与仙鹤元素，朱红与青绿配色', '保留构图，配色改为莫兰迪色系']],
    ['极简家居客厅渲染', 16 * DAY, { ratio: '4:3', model: 'Flux Pro' }, ['极简风格的客厅三维渲染，奶油色沙发，落地窗与午后阳光，细腻材质']],
  ]
  return rows.map(([title, ago, p, prompts]) => {
    const at = now - ago
    const tasks = prompts.map((prompt, i): Task => {
      const base = { ...EMPTY_DRAFT, ...p, prompt }
      const d = { ...base, ...dims(base.ratio ?? '16:9', base.res ?? '1K') }
      const pool = POOLS[d.model]
      return { ...d, id: `t${++seq}`, createdAt: at - (prompts.length - 1 - i) * 600e3, status: 'done', images: Array.from({ length: d.count }, () => imageUrl(pool[pick++ % pool.length], d.w, d.h)), tries: 1 }
    })
    return { id: `c${++seq}`, title, createdAt: tasks[0].createdAt, updatedAt: at, tasks }
  })
}

let state: Chat[] = seed()
const subs = new Set<() => void>()
const set = (f: (s: Chat[]) => Chat[]) => ((state = f(state)), subs.forEach((x) => x()))
const patchChat = (id: string, p: Partial<Chat> | ((c: Chat) => Partial<Chat>)) => set((s) => s.map((c) => (c.id === id ? { ...c, ...(typeof p === 'function' ? p(c) : p) } : c)))
const patch = (id: string, p: Partial<Task>) => set((s) => s.map((c) => (c.tasks.some((t) => t.id === id) ? { ...c, tasks: c.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) } : c)))

/** 全部对话（模块级，切换页面后保留） */
export const useChats = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state)

function run(t: Task) {
  const tries = t.tries + 1
  patch(t.id, { status: 'running', error: undefined, tries })
  setTimeout(
    () => {
      if (BANNED.some((w) => t.prompt.includes(w))) return patch(t.id, { status: 'failed', error: 'violation' })
      if (t.prompt.includes('超时') && tries === 1) return patch(t.id, { status: 'failed', error: 'timeout' })
      const pool = POOLS[t.model] ?? POOLS['万象 Image 3.0']
      const images = Array.from({ length: t.count }, () => imageUrl(pool[pick++ % pool.length], t.w, t.h))
      patch(t.id, { status: 'done', images })
    },
    2400 + t.count * 300,
  )
}

/** 开启新对话：已有空白对话时直接复用，避免列表堆积多个空对话 */
export function newChat() {
  const empty = state.find((c) => !c.tasks.length)
  if (empty) return empty.id
  const now = Date.now()
  const c: Chat = { id: `c${++seq}`, title: NEW_CHAT_TITLE, createdAt: now, updatedAt: now, tasks: [] }
  set((s) => [c, ...s])
  return c.id
}

/** 在对话中提交生成：追加一个批次，并刷新对话更新时间；首轮生成时以提示词命名对话 */
export function generate(chatId: string, d: Draft) {
  const t: Task = { ...draftOf(d), id: `t${++seq}`, createdAt: Date.now(), status: 'running', images: [], tries: 0 }
  patchChat(chatId, (c) => ({ tasks: [...c.tasks, t], updatedAt: t.createdAt, title: !c.tasks.length && c.title === NEW_CHAT_TITLE ? (d.prompt.trim().slice(0, 24) || '参考图生成') : c.title }))
  run(t)
  return t.id
}
export const retry = (id: string) => {
  const t = state.flatMap((c) => c.tasks).find((x) => x.id === id)
  if (t) run(t)
}
export const renameChat = (id: string, title: string) => patchChat(id, { title })
export const togglePin = (id: string) => patchChat(id, (c) => ({ pinnedAt: c.pinnedAt ? undefined : Date.now() }))
export const removeChat = (id: string) => set((s) => s.filter((c) => c.id !== id))

/** 对话分组：置顶（按置顶时间倒序）独立一组；其余按更新时间分为 今天 / 昨天 / 七天内 / 更早 */
export function groupChats(list: Chat[], now = Date.now()) {
  const today = new Date(now).setHours(0, 0, 0, 0)
  const groups: { label: string; items: Chat[] }[] = [
    { label: '置顶', items: list.filter((c) => c.pinnedAt).sort((a, b) => b.pinnedAt! - a.pinnedAt!) },
    { label: '今天', items: [] },
    { label: '昨天', items: [] },
    { label: '七天内', items: [] },
    { label: '更早', items: [] },
  ]
  for (const c of [...list].filter((c) => !c.pinnedAt).sort((a, b) => b.updatedAt - a.updatedAt)) {
    const g = c.updatedAt >= today ? 1 : c.updatedAt >= today - DAY ? 2 : c.updatedAt >= today - 6 * DAY ? 3 : 4
    groups[g].items.push(c)
  }
  return groups.filter((g) => g.items.length)
}
export const fmtClock = (ts: number) => {
  const d = new Date(ts)
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return d.toDateString() === new Date().toDateString() ? `今天 ${hm}` : `${d.getMonth() + 1}-${d.getDate()} ${hm}`
}
