import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { dismiss, notify } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useSpaceId, useUser } from '@/app/user'
import { DOUYIN_SAMPLE, TODAY } from './data'
import { defaults, queryLabel, selectVideos, type SearchQuery } from './discovery'

// 压缩原型等待时间；接入后台后以任务 ID 查询状态和结果，不用时间推算进度。
const DEMO_WAIT = 15000
export type SearchTask = SearchQuery & {
  id: string
  started: number
  state: 'pending' | 'ready' | 'empty' | 'failed'
  ids: string[]
  seen: boolean
}

function readTask(key: string): SearchTask | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    // 旧版按最新在前保存多条检索，只恢复第一条有效记录。
    if (!Array.isArray(saved)) return
    const task = saved.find(t => typeof t?.id === 'string' &&
      typeof t.keyword === 'string' && Number.isFinite(t.started) && Array.isArray(t.ids) &&
      ['pending', 'ready', 'empty', 'failed'].includes(t.state))
    if (task) return { ...defaults, ...task }
  } catch {
    // 禁用浏览器存储时仍可在当前应用内切换页面。
  }
}

function finish(task: SearchTask): SearchTask {
  if (!navigator.onLine) return { ...task, state: 'failed' }
  const ids = selectVideos(DOUYIN_SAMPLE, TODAY, task.keyword, task).map(v => v.id)
  return { ...task, ids, state: ids.length ? 'ready' : 'empty' }
}

const TaskContext = createContext<{
  task?: SearchTask
  start: (query: SearchQuery) => void
  cancel: () => void
  markSeen: () => void
} | null>(null)

export const useSearchTasks = () => useContext(TaskContext)!

/** 挂在页面路由之外，切换创作工具时不丢失任务或完成提醒。 */
export default function SearchTasks({ children }: { children: ReactNode }) {
  const key = `inspiration:search:v1:${useUser().id}:${useSpaceId()}`
  const [task, setTask] = useState(() => readTask(key))
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(task ? [task] : []))
    } catch {
      // 仅保留内存中的任务。
    }
    if (task?.state !== 'pending') return
    const timer = window.setTimeout(() => {
      const result = finish(task)
      setTask(current => current === task ? result : current)
    }, Math.max(0, task.started + DEMO_WAIT - Date.now()))
    return () => window.clearTimeout(timer)
  }, [task, key])

  useEffect(() => {
    if (!task || task.seen || task.state === 'pending') return
    // 检索页会自动展示结果，仅在用户离开时提醒。
    if (/^#\/?inspiration\/(subscriptions|search)(\/|$)/.test(window.location.hash)) return
    const ready = task.state === 'ready'
    const failed = task.state === 'failed'
    const id = notify({
      title: failed ? '抖音检索失败' : '视频检索完成',
      desc: `「${queryLabel(task)}」${failed ? '请检查网络后重试' : ready ? `找到 ${task.ids.length} 个视频` : '暂无相关视频'}`,
      tone: failed ? 'error' : ready ? 'success' : 'info',
      action: {
        label: failed ? '查看详情' : '查看结果',
        onClick: () => navigate(`inspiration/search/${task.id}`),
      },
    })
    return () => { dismiss(id) }
  }, [task])

  const start = ({ keyword, category, period, videoTag, order }: SearchQuery) => {
    const started = Date.now()
    setTask({ id: String(started), keyword, category, period, videoTag, order, started, state: 'pending', ids: [], seen: false })
    navigate(`inspiration/search/${started}`)
  }
  const cancel = () => setTask(undefined)
  const markSeen = () => setTask(current => current && !current.seen ? { ...current, seen: true } : current)
  return <TaskContext.Provider value={{ task, start, cancel, markSeen }}>{children}</TaskContext.Provider>
}
