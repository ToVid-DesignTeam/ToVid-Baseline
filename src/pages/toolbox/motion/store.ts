import { useSyncExternalStore } from 'react'
import { toast } from '@/aurora-kit'
import { CLIPS, type Clip, type Status } from '../hd/store'

/* ================= 提取动作 · 数据与任务模拟 ================= */

export type Task = {
  id: string
  at: number
  /** 原片（待提取动作的源视频） */
  src: Clip
  /** 提取出的动作参考视频 */
  motion: Clip
  cost: number
  status: Status
  progress: number
  error?: string
}

const PLAY = Object.values(CLIPS)

const SRC_NAMES = [
  '街舞卡点教学_横版.mp4',
  '穿搭博主转身展示.mp4',
  '健身教练拳击示范.mov',
  '芭蕾独舞旋转片段.mp4',
  '现代舞连续律动_v2.mp4',
  '双人趣味互动挑战.mp4',
  '主播站姿口播走位.mp4',
  '户外跑步跟拍镜头.mov',
  '居家拉伸动作分解.mp4',
  '国风舞蹈水袖片段.mp4',
  '滑板起跳腾空特写.mp4',
  '产品手持展示走位.mp4',
]

const MOTION_ITEMS: { name: string; photo: string }[] = [
  { name: '剪影 · 律动摆臂.mp4', photo: 'photo-1744895584588-20b29e9ecdf1' },
  { name: '白模 · 转身展示.mp4', photo: 'photo-1526896254544-bf0a1cb47c1f' },
  { name: '骨骼线框 · 出拳.mp4', photo: 'photo-1790746517190-68a00de25e0d' },
  { name: '芭蕾 · 单足旋转.mp4', photo: 'photo-1647687516149-78e68706f67d' },
  { name: '现代舞 · 连续动作.mp4', photo: 'photo-1530234332485-f2c7355bd1ef' },
  { name: '火柴人 · 互动嬉戏.mp4', photo: 'photo-1752606300994-3393177bc0aa' },
  { name: '白模 · 站姿展示.mp4', photo: 'photo-1772390831250-0b77fe612611' },
  { name: '剪影 · 腾空跳跃.mp4', photo: 'photo-1564217797005-9f83d4949356' },
  { name: '骨骼 · 多姿态对比.mp4', photo: 'photo-1781755294527-cd761e8d6b8b' },
  { name: '剪影 · 帘后走位.mp4', photo: 'photo-1625619543035-964d8584cd87' },
  { name: '剪影 · 原地起跳.mp4', photo: 'photo-1604605577999-ae46d9261bdc' },
  { name: '3D 白模 · 半身转体.mp4', photo: 'photo-1650081221669-fccab00c76a0' },
]

const SRC_POSTERS = [
  'photo-1534528741775-53994a69daeb',
  'photo-1659356576362-b5d6ace37de0',
  'photo-1687298703924-0d11be697d8b',
  'photo-1616639943825-e0fbad20a3d3',
  'photo-1604904612715-47bf9d9bc670',
  'photo-1695757002354-8bca71d087c7',
  'photo-1645633094375-f5c829cd33d3',
  'photo-1767127209423-2ac69b95971c',
  'photo-1758110560366-5c6aec4c9afb',
  'photo-1600185365483-26d7a4cc7519',
  'photo-1772191399367-91ed8d95664b',
  'photo-1718490953028-021d352b14fd',
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=240&h=136&q=70`)

const grayPoster = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=240&h=136&q=70&sat=-100`

const SIZES: [number, number, number][] = [
  [1920, 1080, 30],
  [1080, 1920, 30],
  [1280, 720, 30],
  [1080, 1080, 30],
  [720, 1280, 25],
  [1440, 1080, 30],
]

const ERRORS = ['未检测到清晰的人体骨骼主体，请更换全身或半身镜头', '视频画面遮挡过多，动作轨迹提取失败', '源文件解码失败，请检查视频编码']

export const costOf = (duration: number) => Math.max(2, Math.ceil(duration / 5) * 2)

function seed(): Task[] {
  const out: Task[] = []
  let at = Date.now() - 3 * 60_000
  for (let i = 0; i < 28; i++) {
    const [w, h, fps] = SIZES[i % SIZES.length]
    const duration = 5 + ((i * 11) % 24)
    const sizeMB = +(duration * (0.42 + ((i * 7) % 8) / 20)).toFixed(1)
    const m = MOTION_ITEMS[i % MOTION_ITEMS.length]
    const src: Clip = {
      id: `mo-src-${i}`,
      name: SRC_NAMES[i % SRC_NAMES.length],
      file: PLAY[i % PLAY.length],
      poster: SRC_POSTERS[i % SRC_POSTERS.length],
      w,
      h,
      duration,
      fps,
      sizeMB,
    }
    const motion: Clip = {
      id: `mo-ref-${i}`,
      name: m.name,
      file: PLAY[(i + 2) % PLAY.length],
      poster: grayPoster(m.photo),
      w,
      h,
      duration,
      fps,
      sizeMB: +(sizeMB * 0.65).toFixed(1),
    }
    const status: Status = i === 3 ? 'running' : i === 4 ? 'queued' : i === 7 || i === 19 ? 'failed' : 'done'
    out.push({
      id: `mo-${i}`,
      at,
      src,
      motion,
      cost: costOf(duration),
      status,
      progress: status === 'running' ? 62 : status === 'done' ? 100 : 0,
      error: status === 'failed' ? ERRORS[i % ERRORS.length] : undefined,
    })
    at -= (15 + ((i * 41) % 120)) * 60_000
  }
  return out
}

let tasks: Task[] = seed()
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const set = (next: Task[]) => ((tasks = next), emit(), tick())

export function useTasks() {
  return useSyncExternalStore(
    (f) => (subs.add(f), tick(), () => void subs.delete(f)),
    () => tasks,
    () => tasks,
  )
}

export function removeTask(id: string) {
  set(tasks.filter((t) => t.id !== id))
}

export function retry(id: string) {
  set(tasks.map((t) => (t.id === id ? { ...t, status: 'queued', progress: 0, error: undefined, at: Date.now() } : t)))
}

const PARALLEL = 2
let timer: ReturnType<typeof setInterval> | null = null
function step() {
  let running = tasks.filter((t) => t.status === 'running').length
  const done: Task[] = []
  const order = [...tasks].sort((a, b) => a.at - b.at)
  const patch = new Map<string, Task>()
  for (const t of order) {
    if (t.status === 'running') {
      const p = Math.min(100, t.progress + 3 + Math.random() * 8)
      if (p >= 100) {
        const d: Task = { ...t, status: 'done', progress: 100 }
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
  done.forEach((t) => toast.success(`「${t.src.name}」动作提取已完成`))
  if (!tasks.some((t) => t.status === 'running' || t.status === 'queued')) (clearInterval(timer!), (timer = null))
}
function tick() {
  if (!timer && tasks.some((t) => t.status === 'running' || t.status === 'queued')) timer = setInterval(step, 800)
}
