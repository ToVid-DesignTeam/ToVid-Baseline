import { useSyncExternalStore } from 'react'
import { toast } from '@/aurora-kit'
import { type Box } from '@/pages/smart-create/element/editor/EraseModal'
import { CLIPS, uid, type Clip, type Status } from '../hd/store'

/* ================= 消除字幕 · 数据与任务模拟 ================= */

/** 去除模式：普通（纯色、虚化等简单背景）/ 深度（人物、纹理、运动等复杂画面） */
export type Mode = 'standard' | 'deep'
/** 选择方式：智能识别字幕位置 / 手动框选（仅深度去除支持） */
export type Method = 'auto' | 'manual'

/** 待处理视频：每个视频独立设置去除模式与选择方式；box 为手动框选区域（画面百分比），切回智能选择时保留以便重新框选 */
export type Item = { id: string; clip: Clip; mode: Mode; method: Method; box?: Box }

export type Task = {
  id: string
  at: number
  clip: Clip
  mode: Mode
  method: Method
  box?: Box
  cost: number
  status: Status
  progress: number
  error?: string
}

/** 每 10 秒素材的影豆单价 */
export const RATE: Record<Mode, number> = { standard: 3, deep: 5 }
export const MODE_NAME: Record<Mode, string> = { standard: '普通', deep: '深度' }
export const costOf = (duration: number, mode: Mode) => Math.max(1, Math.ceil(duration / 10)) * RATE[mode]
/** 处理模式文案：如「深度 - 手动框选」「普通 - 智能识别」 */
export const modeText = (t: Pick<Task, 'mode' | 'method'>) => `${MODE_NAME[t.mode]} - ${t.method === 'manual' ? '手动框选' : '智能识别'}`

export const newItem = (clip: Clip): Item => ({ id: uid('e'), clip, mode: 'standard', method: 'auto' })

/* ---------- 模拟历史数据 ---------- */

const PLAY = Object.values(CLIPS)
const NAMES = [
  '口播带货_字幕版.mp4', '剧情短片_第3集.mp4', '新品讲解_竖版.mp4', '直播切片_0618.mp4', '品牌宣传片_中字.mov', '达人测评_双语字幕.mp4',
  '课程片段_带字幕.mp4', '海外素材_英字.mp4', '探店Vlog_第5期.mp4', '采访合集_字幕.mp4', '综艺片段_花字.mp4', '产品教程_步骤字幕.mp4',
]
const SRC: [number, number][] = [[1280, 720], [720, 1280], [1920, 1080], [1080, 1920], [960, 540]]
const ERRORS = ['未识别到字幕区域，请尝试深度去除并手动框选', '源文件解码失败，请检查视频编码', '视频时长超过 10 分钟上限']
const POSTERS = [
  'photo-1534528741775-53994a69daeb', 'photo-1659356576362-b5d6ace37de0', 'photo-1687298703924-0d11be697d8b', 'photo-1616639943825-e0fbad20a3d3',
  'photo-1604904612715-47bf9d9bc670', 'photo-1695757002354-8bca71d087c7', 'photo-1645633094375-f5c829cd33d3', 'photo-1767127209423-2ac69b95971c',
  'photo-1758110560366-5c6aec4c9afb', 'photo-1600185365483-26d7a4cc7519', 'photo-1772191399367-91ed8d95664b', 'photo-1718490953028-021d352b14fd',
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=240&h=136&q=70`)

function seed(): Task[] {
  const out: Task[] = []
  let at = Date.now() - 6 * 60_000
  for (let i = 0; i < 46; i++) {
    const [w, h] = SRC[(i * 3) % SRC.length]
    const duration = 12 + ((i * 29) % 150)
    const clip: Clip = { id: `erase-c${i}`, name: NAMES[i % NAMES.length], file: PLAY[(i + 2) % PLAY.length], poster: POSTERS[(i * 7) % POSTERS.length], w, h, duration, fps: 30, sizeMB: duration * (0.3 + ((i * 11) % 10) / 20) }
    const mode: Mode = i % 3 === 1 ? 'deep' : 'standard'
    const method: Method = mode === 'deep' && i % 2 ? 'manual' : 'auto'
    const status: Status = i === 0 ? 'running' : i === 4 || i === 15 || i === 31 ? 'failed' : 'done'
    out.push({
      id: `erase-${i}`, at, clip, mode, method, cost: costOf(duration, mode), status,
      box: method === 'manual' ? { x: 10, y: 72, w: 80, h: 12 } : undefined,
      progress: status === 'running' ? 46 : status === 'done' ? 100 : 0,
      error: status === 'failed' ? ERRORS[i % ERRORS.length] : undefined,
    })
    at -= (25 + ((i * 47) % 180)) * 60_000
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
  const next: Task[] = items.map((it, i) => ({
    id: uid('et'), at: now + i, clip: it.clip, mode: it.mode, method: it.method, box: it.method === 'manual' ? it.box : undefined,
    cost: costOf(it.clip.duration, it.mode), status: 'queued', progress: 0,
  }))
  set([...next.reverse(), ...tasks])
  return next.map((t) => t.id)
}

export function retry(id: string) {
  set(tasks.map((t) => (t.id === id ? { ...t, status: 'queued', progress: 0, error: undefined, at: Date.now() } : t)))
}

export function removeTask(id: string) {
  set(tasks.filter((t) => t.id !== id))
}

/** 最多 2 个任务并行，其余排队（先到先处理）；深度去除处理更慢 */
const PARALLEL = 2
let timer: ReturnType<typeof setInterval> | null = null
function step() {
  let running = tasks.filter((t) => t.status === 'running').length
  const done: Task[] = []
  const order = [...tasks].sort((a, b) => a.at - b.at)
  const patch = new Map<string, Task>()
  for (const t of order) {
    if (t.status !== 'running') continue
    const speed = (t.mode === 'deep' ? 4 : 7) * (60 / Math.max(10, t.clip.duration))
    const p = Math.min(100, t.progress + 1.5 + Math.random() * speed)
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
  done.forEach((t) => toast.success(`「${t.clip.name}」字幕已清除`))
  if (!tasks.some((t) => t.status === 'running' || t.status === 'queued')) (clearInterval(timer!), (timer = null))
}
function tick() {
  if (!timer && tasks.some((t) => t.status === 'running' || t.status === 'queued')) timer = setInterval(step, 700)
}
