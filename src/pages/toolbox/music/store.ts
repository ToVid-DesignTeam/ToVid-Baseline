import { useSyncExternalStore } from 'react'
import { toast } from '@/aurora-kit'
import { CLIPS, uid, type Clip, type ClipSource, type Status } from '../hd/store'

/* ================= 智能配乐 · 数据与任务模拟 ================= */

/** 配乐模型 */
export const MODEL = '昆仑天工 Mureka'
/** 每个视频固定消耗的影豆，与视频时长无关 */
export const FIXED_COST = 10
/** 配乐提示词最大字数 */
export const PROMPT_MAX = 1024
/** 选片规则（同一键高清）：短边 ≥ 360，长边 ≤ 2160 */
export const MIN_SHORT = 360
export const MAX_LONG = 2160
export const sizeOk = (c: Pick<Clip, 'w' | 'h'>) => Math.min(c.w, c.h) >= MIN_SHORT && Math.max(c.w, c.h) <= MAX_LONG

/** 待配乐视频：每个视频单独填写配乐提示词（可选，互不影响） */
export type Item = { id: string; clip: Clip; prompt: string }

export type Task = {
  id: string
  at: number
  clip: Clip
  /** 配乐提示词；为空时由模型根据画面自动匹配 */
  prompt: string
  cost: number
  status: Status
  progress: number
  error?: string
}

export const newItem = (clip: Clip): Item => ({ id: uid('m'), clip, prompt: '' })

/* ---------- 模拟历史数据 ---------- */

const PLAY = Object.values(CLIPS)
const NAMES = [
  '门店探店片段.mp4', 'AI成片-咖啡店.mp4', '春季上新口播.mp4', '产品开箱_横版.mp4', '混剪-周末出游.mp4', '口播-护肤种草.mp4',
  '新品发布预热.mp4', '健身课程片段.mov', '美食制作教程.mp4', '城市夜景混剪.mp4', '亲子露营Vlog.mp4', '品牌故事_30s.mp4',
]
const PROMPTS = [
  '轻快都市感，吉他为主，适合门店探店氛围，避免低频鼓点过重；前 3 秒用清脆木吉他扫弦引入，中段加入轻柔电子节拍与电钢琴和弦烘托咖啡馆午后松弛感，整体音量控制在人声口播下方，结尾自然淡出。',
  '',
  '温暖治愈的钢琴与弦乐，节奏舒缓（约 76 BPM），适合护肤种草口播，不要盖过人声；在展示产品质地特写与上脸前后对比处加入细腻的风铃与竖琴点缀，突出通透水润感。',
  '动感电子与 Funk 贝斯律动，节奏明快，开箱瞬间有清脆鼓点重音配合画面卡点，中后段保持轻快推进感。',
  '',
  '清新民谣，口哨与尤克里里，阳光户外感',
  '史诗感管弦，逐渐推进，结尾有高潮',
  '',
]
const SOURCES: ClipSource[] = ['素材库', '我的作品', '本地上传']
const SRC: [number, number][] = [[720, 1280], [1080, 1920], [1920, 1080], [1280, 720], [1080, 1080]]
const ERRORS = ['画面无法识别有效节奏，请补充配乐提示词后重试', '源文件解码失败，请检查视频编码', '配乐服务繁忙，请稍后重试']
const POSTERS = [
  'photo-1534528741775-53994a69daeb', 'photo-1659356576362-b5d6ace37de0', 'photo-1687298703924-0d11be697d8b', 'photo-1616639943825-e0fbad20a3d3',
  'photo-1604904612715-47bf9d9bc670', 'photo-1695757002354-8bca71d087c7', 'photo-1645633094375-f5c829cd33d3', 'photo-1767127209423-2ac69b95971c',
  'photo-1758110560366-5c6aec4c9afb', 'photo-1600185365483-26d7a4cc7519', 'photo-1772191399367-91ed8d95664b', 'photo-1718490953028-021d352b14fd',
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=240&h=136&q=70`)

function seed(): Task[] {
  const out: Task[] = []
  let at = Date.now() - 5 * 60_000
  for (let i = 0; i < 28; i++) {
    const [w, h] = SRC[(i * 3) % SRC.length]
    const duration = 15 + ((i * 23) % 120)
    const clip: Clip = { id: `music-c${i}`, name: NAMES[i % NAMES.length], file: PLAY[(i + 1) % PLAY.length], poster: POSTERS[(i * 5) % POSTERS.length], w, h, duration, fps: 30, sizeMB: duration * (0.3 + ((i * 7) % 10) / 20), source: SOURCES[i % SOURCES.length] }
    const status: Status = i === 0 ? 'running' : i === 6 || i === 19 ? 'failed' : 'done'
    out.push({
      id: `music-${i}`, at, clip, prompt: PROMPTS[i % PROMPTS.length], cost: FIXED_COST, status,
      progress: status === 'running' ? 52 : status === 'done' ? 100 : 0,
      error: status === 'failed' ? ERRORS[i % ERRORS.length] : undefined,
    })
    at -= (30 + ((i * 41) % 200)) * 60_000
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

export function submit(items: Item[]) {
  const now = Date.now()
  const next: Task[] = items.map((it, i) => ({ id: uid('mt'), at: now + i, clip: it.clip, prompt: it.prompt.trim().slice(0, PROMPT_MAX), cost: FIXED_COST, status: 'queued', progress: 0 }))
  set([...next.reverse(), ...tasks])
  return next.map((t) => t.id)
}

export function retry(id: string) {
  set(tasks.map((t) => (t.id === id ? { ...t, status: 'queued', progress: 0, error: undefined, at: Date.now() } : t)))
}

export function removeTask(id: string) {
  set(tasks.filter((t) => t.id !== id))
}

/** 最多 2 个任务并行，其余排队（先到先处理） */
const PARALLEL = 2
let timer: ReturnType<typeof setInterval> | null = null
function step() {
  let running = tasks.filter((t) => t.status === 'running').length
  const done: Task[] = []
  const order = [...tasks].sort((a, b) => a.at - b.at)
  const patch = new Map<string, Task>()
  for (const t of order) {
    if (t.status !== 'running') continue
    const p = Math.min(100, t.progress + 3 + Math.random() * 8)
    if (p >= 100) {
      const d: Task = { ...t, status: 'done', progress: 100 }
      patch.set(t.id, d)
      done.push(d)
      running--
    } else patch.set(t.id, { ...t, progress: p })
  }
  for (const t of order) {
    if (running >= PARALLEL) break
    if (t.status !== 'queued') continue
    patch.set(t.id, { ...t, status: 'running', progress: 1 })
    running++
  }
  tasks = tasks.map((t) => patch.get(t.id) ?? t)
  emit()
  done.forEach((t) => toast.success(`「${t.clip.name}」已完成智能配乐`))
  if (!tasks.some((t) => t.status === 'running' || t.status === 'queued')) (clearInterval(timer!), (timer = null))
}
function tick() {
  if (!timer && tasks.some((t) => t.status === 'running' || t.status === 'queued')) timer = setInterval(step, 700)
}
