import { useSyncExternalStore } from 'react'
import { toast } from '@/aurora-kit'

/* ================= 一键高清 · 数据与任务模拟 ================= */

export type Tier = '480P' | '720P' | '1080P' | '2K' | '4K'
export type Res = Exclude<Tier, '480P'>

/** 输出档位：短边像素 + 每 10 秒素材的影豆单价 */
export const RES: Record<Res, { short: number; rate: number }> = {
  '720P': { short: 720, rate: 1 },
  '1080P': { short: 1080, rate: 2 },
  '2K': { short: 1440, rate: 4 },
  '4K': { short: 2160, rate: 8 },
}

/** 固定高清规则：按原视频清晰度自动提升一档，用户不可选择；4K 已是最高档 */
export const RULES: Record<Exclude<Tier, '4K'>, Res> = { '480P': '720P', '720P': '1080P', '1080P': '2K', '2K': '4K' }

/** 待处理视频（工作台确认列表中的一项） */
export type Clip = {
  id: string
  name: string
  /** 播放地址 */
  file: string
  /** 封面；缺省时缩略图直接取视频首帧 */
  poster?: string
  w: number
  h: number
  /** 秒 */
  duration: number
  fps: number
  sizeMB: number
  /** 视频来源（工作台添加时记录，如智能配乐列表中的来源标签） */
  source?: ClipSource
}
export type ClipSource = '本地上传' | '素材库' | '我的作品'

export type Status = 'queued' | 'running' | 'done' | 'failed'

export type Task = {
  id: string
  at: number
  clip: Clip
  res: Res
  cost: number
  status: Status
  progress: number
  /** 实际处理耗时（秒） */
  spent?: number
  error?: string
}


/** 公开测试视频，作为示例与模拟结果的播放源 */
export const CLIPS = {
  flower: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  friday: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  jellyfish: 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  bunny: 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  sintel: 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
}
const PLAY = Object.values(CLIPS)

/* ---------- 工具函数 ---------- */

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2)

/** 源视频清晰度档位（按短边；720 以下均按 480P 档处理） */
export function tierOf(w: number, h: number): Tier {
  const s = Math.min(w, h)
  if (s >= 2160) return '4K'
  if (s >= 1440) return '2K'
  if (s >= 1080) return '1080P'
  if (s >= 720) return '720P'
  return '480P'
}

/** 按固定规则得到目标档位；4K 源返回 null（无需处理） */
export const targetOf = (c: Pick<Clip, 'w' | 'h'>): Res | null => {
  const t = tierOf(c.w, c.h)
  return t === '4K' ? null : RULES[t]
}

/** 按短边等比放大到目标档位；源已高于目标时保持原尺寸 */
export function outSize(w: number, h: number, res: Res) {
  const short = Math.min(w, h)
  const k = RES[res].short / short
  if (k <= 1) return { w, h, up: false }
  // 接近 16:9 的源（如 854×480）对齐到标准尺寸，避免出现 1922×1080 这类非标输出
  const ratio = Math.max(w, h) / short
  const long = Math.abs(ratio - 16 / 9) < 0.02 ? Math.round((RES[res].short * 16) / 9) : even(Math.max(w, h) * k)
  return w >= h ? { w: long, h: RES[res].short, up: true } : { w: RES[res].short, h: long, up: true }
}

export function costOf(c: Pick<Clip, 'duration' | 'w' | 'h'>) {
  const res = targetOf(c)
  return res ? Math.max(1, Math.ceil(c.duration / 10)) * RES[res].rate : 0
}

export const dur = (s: number) => {
  const t = Math.round(s)
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
export const sizeText = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(mb < 10 ? 1 : 0)} MB`)
export const timeText = (at: number) => {
  const d = new Date(at)
  const p = (n: number) => String(n).padStart(2, '0')
  return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` }
}

let seq = 0
export const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`

/* ---------- 模拟历史数据 ---------- */

const NAMES = [
  '夏季新品口播_v3.mp4', '门店探访实拍.mov', '直播切片_0612.mp4', '产品开箱_横版.mp4', '品牌TVC_30s.mp4', '达人种草_竖版.mp4',
  '护肤成分讲解.mp4', '工厂溯源纪录.mov', '618大促预热.mp4', '用户证言合集.mp4', '新品发布会回放.mp4', '穿搭分享_竖版.mp4',
  '咖啡制作教程.mov', '旅行Vlog_第2期.mp4', '探店美食合集.mp4', '健身课程片段.mp4',
]
const SRC: [number, number, number][] = [[1280, 720, 30], [720, 1280, 30], [960, 540, 25], [1920, 1080, 30], [854, 480, 24], [540, 960, 30]]
const ERRORS = ['源文件解码失败，请检查视频编码', '视频时长超过 10 分钟上限', '源文件已损坏或不完整']
/** 模拟封面：复用精选页已有的 Unsplash 图片 */
const POSTERS = [
  'photo-1534528741775-53994a69daeb', 'photo-1659356576362-b5d6ace37de0', 'photo-1687298703924-0d11be697d8b', 'photo-1616639943825-e0fbad20a3d3',
  'photo-1604904612715-47bf9d9bc670', 'photo-1695757002354-8bca71d087c7', 'photo-1645633094375-f5c829cd33d3', 'photo-1767127209423-2ac69b95971c',
  'photo-1758110560366-5c6aec4c9afb', 'photo-1600185365483-26d7a4cc7519', 'photo-1772191399367-91ed8d95664b', 'photo-1718490953028-021d352b14fd',
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=240&h=136&q=70`)

function seed(): Task[] {
  const out: Task[] = []
  let at = Date.now() - 4 * 60_000
  for (let i = 0; i < 72; i++) {
    const [w, h, fps] = SRC[(i * 7) % SRC.length]
    const duration = 8 + ((i * 37) % 170)
    const clip: Clip = { id: `seed-c${i}`, name: NAMES[i % NAMES.length], file: PLAY[i % PLAY.length], poster: POSTERS[(i * 5) % POSTERS.length], w, h, duration, fps, sizeMB: duration * (0.35 + ((i * 13) % 10) / 20) }
    const res = targetOf(clip)!
    const status: Status = i === 0 ? 'running' : i === 1 ? 'queued' : i === 5 || i === 17 || i === 40 ? 'failed' : 'done'
    out.push({
      id: `seed-${i}`, at, clip, res, cost: costOf(clip), status,
      progress: status === 'running' ? 38 : status === 'done' ? 100 : 0,
      spent: status === 'done' ? duration * (2.4 + (i % 4) * 0.6) : undefined,
      error: status === 'failed' ? ERRORS[i % ERRORS.length] : undefined,
    })
    at -= (18 + ((i * 53) % 160)) * 60_000
  }
  return out
}

/* ---------- 任务仓库（模块级：离开页面再回来时保留） ---------- */

let tasks: Task[] = seed()
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const set = (next: Task[]) => ((tasks = next), emit(), tick())

export function useTasks() {
  return useSyncExternalStore(
    // 首次进入页面才启动模拟，避免应用启动时就在其他页面弹出完成提示
    (f) => (subs.add(f), tick(), () => void subs.delete(f)),
    () => tasks,
  )
}

/** 提交：4K 源无需处理，自动跳过 */
export function submit(clips: Clip[]) {
  const now = Date.now()
  const next: Task[] = clips.flatMap((clip, i) => {
    const res = targetOf(clip)
    return res ? [{ id: uid('t'), at: now + i, clip, res, cost: costOf(clip), status: 'queued' as const, progress: 0 }] : []
  })
  set([...next.reverse(), ...tasks])
  return next.map((t) => t.id)
}

export function retry(id: string) {
  set(tasks.map((t) => (t.id === id ? { ...t, status: 'queued', progress: 0, error: undefined, at: Date.now() } : t)))
}

export function removeTask(id: string) {
  set(tasks.filter((t) => t.id !== id))
}

/** 最多 2 个任务并行，其余排队；完成时提示 */
const PARALLEL = 2
let timer: ReturnType<typeof setInterval> | null = null
function step() {
  let running = tasks.filter((t) => t.status === 'running').length
  const done: Task[] = []
  // 先到先处理：从最早提交的排队任务开始
  const order = [...tasks].sort((a, b) => a.at - b.at)
  const patch = new Map<string, Task>()
  for (const t of order) {
    if (t.status === 'running') {
      const p = Math.min(100, t.progress + 2 + Math.random() * (60 / Math.max(10, t.clip.duration)) * 6)
      if (p >= 100) {
        const d: Task = { ...t, status: 'done', progress: 100, spent: t.clip.duration * (2 + Math.random() * 1.5) }
        patch.set(t.id, d)
        done.push(d)
        running--
      } else patch.set(t.id, { ...t, progress: p })
    }
  }
  for (const t of order) {
    if (running >= PARALLEL) break
    if (t.status !== 'queued') continue
    patch.set(t.id, { ...t, status: 'running', progress: 1 })
    running++
  }
  tasks = tasks.map((t) => patch.get(t.id) ?? t)
  emit()
  done.forEach((t) => toast.success(`「${t.clip.name}」已处理为 ${t.res}`))
  if (!tasks.some((t) => t.status === 'running' || t.status === 'queued')) (clearInterval(timer!), (timer = null))
}
function tick() {
  if (!timer && tasks.some((t) => t.status === 'running' || t.status === 'queued')) timer = setInterval(step, 700)
}
