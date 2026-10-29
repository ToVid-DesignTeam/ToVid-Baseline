import { useSyncExternalStore } from 'react'
import { toast } from '@/aurora-kit'
import { CLIPS, uid } from '../hd/store'

/* ================= 爆款拆解 · 数据与任务模拟 ================= */

/** 视频来源：链接（三大平台）/ 本地上传 / 素材库 */
export type Platform = 'douyin' | 'kuaishou' | 'xhs'
export type Origin = Platform | 'local' | 'asset' | 'work'

export const ORIGIN: Record<Origin, { name: string; tone: 'neutral' | 'pink' | 'warning' | 'danger' | 'accent' }> = {
  douyin: { name: '抖音', tone: 'pink' },
  kuaishou: { name: '快手', tone: 'warning' },
  xhs: { name: '小红书', tone: 'danger' },
  local: { name: '本地上传', tone: 'neutral' },
  asset: { name: '素材库', tone: 'accent' },
  work: { name: '我的作品', tone: 'accent' },
}

/** 待拆解视频 */
export type Video = {
  id: string
  origin: Origin
  name: string
  /** 链接来源的原始地址 */
  url?: string
  /** 播放地址（本地 / 素材库） */
  file?: string
  poster?: string
  /** 秒；本地文件无法读取元数据时为空 */
  duration?: number
  sizeMB?: number
  /** 本地上传时填写的视频描述（选填） */
  desc?: string
  /** 本地上传时选择的有无口播 */
  speech?: boolean
}

export type Status = 'queued' | 'running' | 'done' | 'failed'

export type Task = { id: string; at: number; video: Video; status: Status; progress: number; error?: string }

/* ---------- 上传限制 ---------- */

export const LIMIT = { exts: ['mp4', 'mov', 'avi'], maxMB: 500, minSec: 5, maxSec: 600 }
export const LIMIT_TEXT = '支持上传格式：MP4、MOV、AVI | 单文件大小上限：≤500MB | 视频时长范围：5秒-10分钟'

/* ---------- 链接识别 ---------- */

const HOSTS: [RegExp, Platform][] = [
  [/(^|\.)(douyin|iesdouyin)\.com$/, 'douyin'],
  [/(^|\.)(kuaishou|chenzhongtech|gifshow)\.com$/, 'kuaishou'],
  [/(^|\.)(xiaohongshu\.com|xhslink\.com)$/, 'xhs'],
]

/**
 * 从粘贴内容中提取视频链接：兼容 App「分享口令」（一段文案中夹带短链）。
 * 返回 null 表示没有网址；platform 为 null 表示网址不属于支持的平台。
 */
export function parseLink(text: string): { url: string; platform: Platform | null } | null {
  const m = text.match(/https?:\/\/[^\s，。！？、"'<>]+/i)
  if (!m) return null
  try {
    const host = new URL(m[0]).hostname.toLowerCase()
    return { url: m[0], platform: HOSTS.find(([re]) => re.test(host))?.[1] ?? null }
  } catch {
    return null
  }
}

/* ---------- 模拟数据 ---------- */

const POSTERS = [
  'photo-1534528741775-53994a69daeb', 'photo-1659356576362-b5d6ace37de0', 'photo-1687298703924-0d11be697d8b', 'photo-1616639943825-e0fbad20a3d3',
  'photo-1604904612715-47bf9d9bc670', 'photo-1695757002354-8bca71d087c7', 'photo-1645633094375-f5c829cd33d3', 'photo-1767127209423-2ac69b95971c',
  'photo-1758110560366-5c6aec4c9afb', 'photo-1600185365483-26d7a4cc7519', 'photo-1772191399367-91ed8d95664b', 'photo-1718490953028-021d352b14fd',
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=320&h=180&q=70`)

const TITLES = [
  '3 秒抓住眼球的开箱口播', '夏日穿搭一周不重样', '打工人的 5 分钟早餐', '这支防晒到底值不值', '新手也能拍的探店运镜',
  '百万播放的护肤教程', '直播间爆单话术拆解', '一镜到底的产品展示', '宿舍改造前后对比', '咖啡拉花的治愈瞬间',
]
const ERRORS = ['视频链接已失效或作品已删除', '视频时长超过 10 分钟上限', '源文件解码失败，请检查视频编码']

let n = 0
/** 链接解析（模拟）：根据平台生成作品信息 */
export function videoFromLink(url: string, platform: Platform): Video {
  const i = n++
  const play = Object.values(CLIPS)
  return { id: uid('v'), origin: platform, url, name: `${TITLES[(i * 3) % TITLES.length]}`, file: play[i % play.length], poster: POSTERS[(i * 5 + 2) % POSTERS.length], duration: 15 + ((i * 3) % 16) }
}

function seed(): Task[] {
  const out: Task[] = []
  const origins: Origin[] = ['douyin', 'douyin', 'xhs', 'local', 'kuaishou', 'asset']
  let at = Date.now() - 3 * 60_000
  for (let i = 0; i < 48; i++) {
    const origin = origins[(i * 5) % origins.length]
    const link = origin !== 'local' && origin !== 'asset'
    const duration = 12 + ((i * 37) % 200)
    const video: Video = {
      id: `seed-v${i}`,
      origin,
      name: link ? TITLES[i % TITLES.length] : `${TITLES[i % TITLES.length]}.mp4`,
      url: link ? `https://${origin === 'douyin' ? 'v.douyin.com' : origin === 'xhs' ? 'xhslink.com' : 'v.kuaishou.com'}/${(1e6 + i * 7919).toString(36)}` : undefined,
      file: link ? undefined : Object.values(CLIPS)[i % 5],
      poster: POSTERS[(i * 7) % POSTERS.length],
      duration,
      sizeMB: link ? undefined : duration * 0.6,
    }
    const status: Status = i === 0 ? 'running' : i === 4 || i === 19 || i === 33 ? 'failed' : 'done'
    out.push({ id: `seed-${i}`, at, video, status, progress: status === 'running' ? 46 : status === 'done' ? 100 : 0, error: status === 'failed' ? ERRORS[i % ERRORS.length] : undefined })
    at -= (25 + ((i * 61) % 180)) * 60_000
  }
  return out
}

/* ---------- 任务仓库（模块级：离开页面再回来时保留，任务继续在后台推进） ---------- */

let tasks: Task[] = seed()
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const set = (next: Task[]) => ((tasks = next), emit(), tick())

export function useTasks() {
  return useSyncExternalStore(
    (f) => (subs.add(f), tick(), () => void subs.delete(f)),
    () => tasks,
  )
}

/** 创建拆解任务：插入到记录第一行并排队 */
export function submit(video: Video) {
  const t: Task = { id: uid('bd'), at: Date.now(), video, status: 'queued', progress: 0 }
  set([t, ...tasks])
  return t.id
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
  const patch = new Map<string, Task>()
  const order = [...tasks].sort((a, b) => a.at - b.at)
  for (const t of order) {
    if (t.status !== 'running') continue
    const p = Math.min(100, t.progress + 3 + Math.random() * 6)
    if (p < 100) patch.set(t.id, { ...t, progress: p })
    else {
      const d: Task = { ...t, status: 'done', progress: 100 }
      patch.set(t.id, d)
      done.push(d)
      running--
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
  done.forEach((t) => toast.success(`「${t.video.name}」拆解完成，可查看报告`))
  if (!tasks.some((t) => t.status === 'running' || t.status === 'queued')) (clearInterval(timer!), (timer = null))
}
function tick() {
  if (!timer && tasks.some((t) => t.status === 'running' || t.status === 'queued')) timer = setInterval(step, 700)
}
