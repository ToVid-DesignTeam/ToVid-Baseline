import { useSyncExternalStore } from 'react'
import { HUMAN_IMAGES } from '@/pages/assets/humans'

/** 任务来源功能（任务队列的下划线选项卡分类） */
export const TASK_KINDS = ['视频生成', '视频拆解', '爆款复刻', '切片裂变', '数字人'] as const
export type TaskKind = (typeof TASK_KINDS)[number]

export type TaskStatus = 'waiting' | 'running' | 'done' | 'failed'
export const STATUS_NAME: Record<TaskStatus, string> = { waiting: '未开始', running: '进行中', done: '已完成', failed: '失败' }

export type QueueTask = {
  id: string
  name: string
  kind: TaskKind
  status: TaskStatus
  /** 进度 0–100 */
  progress: number
  thumb?: string
  createdAt: number
  /** 预计消耗影豆 */
  cost: number
  /** 失败原因 */
  error?: string
  /** 示例：运行到该进度时失败（重新开始后清除） */
  failAt?: number
}

/** 同时进行中的任务数：其余按队列顺序排队 */
export const MAX_RUNNING = 2

const img = (key: string) => HUMAN_IMAGES.find((h) => h.key === key)?.src
const ago = (min: number) => Date.now() - min * 60_000

let tasks: QueueTask[] = [
  { id: 'T1', name: '夏日防晒喷雾种草口播 · 15s', kind: '视频生成', status: 'running', progress: 62, thumb: img('an'), createdAt: ago(18), cost: 120 },
  { id: 'T2', name: '竞品爆款拆解：保温杯开箱测评', kind: '视频拆解', status: 'running', progress: 24, createdAt: ago(16), cost: 40 },
  { id: 'T3', name: '复刻：健身餐 7 天挑战 Vlog', kind: '爆款复刻', status: 'waiting', progress: 0, thumb: img('feng'), createdAt: ago(14), cost: 160 },
  { id: 'T4', name: '直播切片裂变 · 618 专场（12 条）', kind: '切片裂变', status: 'waiting', progress: 0, createdAt: ago(12), cost: 240 },
  { id: 'T5', name: '数字人播报：新品发布会开场致辞', kind: '数字人', status: 'waiting', progress: 0, thumb: img('yan'), createdAt: ago(11), cost: 80 },
  { id: 'T6', name: '秋冬新款风衣 · 9:16 商品展示', kind: '视频生成', status: 'waiting', progress: 0, thumb: img('lan'), createdAt: ago(9), cost: 120 },
  { id: 'T7', name: '拆解：美妆博主爆款脚本结构', kind: '视频拆解', status: 'waiting', progress: 0, createdAt: ago(7), cost: 40, failAt: 70 },
  { id: 'T8', name: '萌宠用品中秋节营销短片', kind: '视频生成', status: 'failed', progress: 46, thumb: img('pumpkin'), createdAt: ago(95), cost: 120, error: '参考素材分辨率过低，建议替换后重试' },
  { id: 'T9', name: '数字人口播：瑜伽私教课推广', kind: '数字人', status: 'failed', progress: 81, thumb: img('sha'), createdAt: ago(130), cost: 80, error: '音频与口型对齐失败' },
  { id: 'T10', name: '拆解：数码测评开箱节奏分析', kind: '视频拆解', status: 'done', progress: 100, thumb: img('ye'), createdAt: ago(180), cost: 40 },
  { id: 'T11', name: '复刻：英伦风穿搭改造挑战', kind: '爆款复刻', status: 'done', progress: 100, thumb: img('dou'), createdAt: ago(240), cost: 160 },
  { id: 'T12', name: '二次元游戏新角色 PV · 30s', kind: '视频生成', status: 'done', progress: 100, thumb: img('night'), createdAt: ago(320), cost: 200 },
]

const subs = new Set<() => void>()
const set = (next: QueueTask[]) => {
  tasks = next
  subs.forEach((f) => f())
}

export function useQueue() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => tasks,
  )
}

/** 补位：进行中不足 MAX_RUNNING 时，按队列顺序启动未开始的任务 */
const fill = (list: QueueTask[]) => {
  let slots = MAX_RUNNING - list.filter((t) => t.status === 'running').length
  return list.map((t) => (slots > 0 && t.status === 'waiting' ? (slots--, { ...t, status: 'running' as const }) : t))
}

let seq = 100
/** 加入队列（供各功能提交生成 / 拆解等任务时调用） */
export function enqueue(t: Pick<QueueTask, 'name' | 'kind' | 'cost' | 'thumb'>) {
  set(fill([...tasks, { ...t, id: `T${seq++}`, status: 'waiting', progress: 0, createdAt: Date.now() }]))
}

/** 将 id 移到 target 之前 / 之后 */
export function reorder(id: string, target: string, after: boolean) {
  if (id === target) return
  const item = tasks.find((t) => t.id === id)
  if (!item) return
  const rest = tasks.filter((t) => t.id !== id)
  const i = rest.findIndex((t) => t.id === target)
  if (i < 0) return
  rest.splice(after ? i + 1 : i, 0, item)
  set(rest)
}

/** 置顶 / 置底（相对整个队列） */
export function moveToEdge(id: string, edge: 'top' | 'bottom') {
  const item = tasks.find((t) => t.id === id)
  if (!item) return
  const rest = tasks.filter((t) => t.id !== id)
  set(edge === 'top' ? [item, ...rest] : [...rest, item])
}

/** 重新开始：清零进度后回到队列排队（有空位时立即开始） */
export function restart(id: string) {
  set(fill(tasks.map((t) => (t.id === id ? { ...t, status: 'waiting' as const, progress: 0, error: undefined, failAt: undefined } : t))))
}

/** 取消：移出队列 */
export function cancel(id: string) {
  set(fill(tasks.filter((t) => t.id !== id)))
}

export function clearDone() {
  set(tasks.filter((t) => t.status !== 'done'))
}

/** 推进进行中任务的进度（示例模拟；接入任务服务后由服务端推送替换） */
export function tick() {
  if (!tasks.some((t) => t.status === 'running')) return
  const next = tasks.map((t) => {
    if (t.status !== 'running') return t
    const p = Math.min(100, t.progress + 2 + Math.random() * 5)
    if (t.failAt != null && p >= t.failAt) return { ...t, progress: t.failAt, status: 'failed' as const, error: '源视频链接已失效，请重新上传', failAt: undefined }
    return p >= 100 ? { ...t, progress: 100, status: 'done' as const } : { ...t, progress: p }
  })
  set(fill(next))
}
