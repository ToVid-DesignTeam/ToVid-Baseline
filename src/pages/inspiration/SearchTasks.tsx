import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { dismiss, notify } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useSpaceId, useUser } from '@/app/user'
import { DOUYIN_SAMPLE, TODAY } from './data'
import { defaults, queryKey, queryLabel, selectVideos, type SearchQuery } from './discovery'

// 压缩原型等待时间；接入后台后以任务 ID 查询状态和结果，不用时间推算进度。
const DEMO_WAIT = 15000
export type SearchTask = SearchQuery & {
  id: string
  started: number
  state: 'pending' | 'ready' | 'empty' | 'failed'
  ids: string[]
  seen: boolean
}

function readTasks(key: string): SearchTask[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) return saved.filter(t => typeof t?.id === 'string' &&
      typeof t.keyword === 'string' && Number.isFinite(t.started) && Array.isArray(t.ids) &&
      ['pending', 'ready', 'empty', 'failed'].includes(t.state))
  } catch {
    // 禁用浏览器存储时仍可在当前应用内切换页面。
  }
  return []
}

function finish(task: SearchTask): SearchTask {
  if (!navigator.onLine) return { ...task, state: 'failed' }
  const ids = selectVideos(DOUYIN_SAMPLE, TODAY, task.keyword, { ...defaults, category: task.category }).map(v => v.id)
  return { ...task, ids, state: ids.length ? 'ready' : 'empty' }
}

const TaskContext = createContext<{
  tasks: SearchTask[]
  start: (query: SearchQuery) => void
  remove: (id: string) => void
  markSeen: (id: string) => void
} | null>(null)

export const useSearchTasks = () => useContext(TaskContext)!

/** 挂在页面路由之外，切换创作工具时不丢失任务或完成提醒。 */
export default function SearchTasks({ children }: { children: ReactNode }) {
  const key = `inspiration:search:v1:${useUser().id}:${useSpaceId()}`
  const [tasks, setTasks] = useState(() => readTasks(key))
  const [notices] = useState(() => new Set<number>())
  useEffect(() => () => notices.forEach(dismiss), [notices])
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(tasks))
    } catch {
      // 仅保留内存中的任务。
    }
    const next = [...tasks].reverse().find(t => t.state === 'pending')
    if (!next) return
    const timer = window.setTimeout(() => {
      const result = finish(next)
      setTasks(items => items.map(t => t.id === next.id ? result : t))
      const ready = result.state === 'ready'
      const failed = result.state === 'failed'
      const id = notify({
        title: failed ? '抖音检索失败' : '视频检索完成',
        desc: `「${queryLabel(result)}」${failed ? '请检查网络后重试' : ready ? `找到 ${result.ids.length} 个视频` : '暂无相关视频'}`,
        tone: failed ? 'error' : ready ? 'success' : 'info',
        action: {
          label: ready ? '查看结果' : '查看任务',
          onClick: () => navigate(`inspiration/search/${result.id}`),
        },
      })
      notices.add(id)
      window.setTimeout(() => notices.delete(id), 6000)
    }, Math.max(0, next.started + DEMO_WAIT - Date.now()))
    return () => window.clearTimeout(timer)
  }, [tasks, key, notices])

  const start = ({ keyword, category }: SearchQuery) => {
    const started = Date.now()
    const task: SearchTask = { id: String(started), keyword, category, started, state: 'pending', ids: [], seen: false }
    setTasks(items => {
      const others = items.filter(t => queryKey(t) !== queryKey(task))
      return [task, ...others]
    })
  }
  const remove = (id: string) => setTasks(items => items.filter(t => t.id !== id))
  const markSeen = (id: string) => setTasks(items => items.map(t => t.id === id ? { ...t, seen: true } : t))
  return <TaskContext.Provider value={{ tasks, start, remove, markSeen }}>{children}</TaskContext.Provider>
}
