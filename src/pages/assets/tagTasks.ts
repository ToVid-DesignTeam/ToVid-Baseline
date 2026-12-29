import { useSyncExternalStore } from 'react'
import type { TagItem } from '@/pages/profile/tagStore'

// 与资产库同一会话生命周期。任务按空间、素材保存，不依赖窗口或批量选择的顺序。
export type TagTask = {
  status: 'queued' | 'running' | 'pending' | 'reviewed'
  round: number
  suggestions: string[]
  selected: string[]
  applied: string[]
}

let tasks = new Map<string, TagTask>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export const useTagTasks = () => useSyncExternalStore(subscribe, () => tasks)
export const useTagTask = (key: string) => useSyncExternalStore(subscribe, () => tasks.get(key))
export const isBusy = (task?: TagTask) => task?.status === 'running' || task?.status === 'queued'

function publish(next: Map<string, TagTask>) {
  tasks = next
  listeners.forEach((listener) => listener())
}

function update(key: string, patch: Partial<TagTask>) {
  const task = tasks.get(key)
  if (task) publish(new Map(tasks).set(key, { ...task, ...patch }))
}

export function selectSuggestions(key: string, ids: string[]) {
  if (tasks.get(key)?.status === 'pending') update(key, { selected: ids })
}

// 保留原型的模拟推荐。存储标签 ID，改名后仍能定位，已删除的标签不再参与保存。
function recommend(text: string, pool: TagItem[], round: number) {
  const seed = [...`${text}:${round}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 23)
  return pool.map((tag, i) => ({
    id: tag.id,
    score: ((seed ^ ((i + 1) * 2654435761)) >>> 0) % 997 - (text.includes(tag.name) ? 1000 : 0),
  })).sort((a, b) => a.score - b.score).slice(0, 4).map((tag) => tag.id)
}

type Request = { key: string; text: string; existing: string[] }

export function startRecognition(requests: Request[], pool: TagItem[], rerun: boolean, onFinish: () => void) {
  const queue = requests.filter(({ key }) => !isBusy(tasks.get(key)) && (rerun || !tasks.has(key)))
  if (!queue.length || !pool.length) return
  const next = new Map(tasks)
  for (const { key, text, existing } of queue) {
    const previous = tasks.get(key)
    const round = (previous?.round ?? 0) + 1
    const suggestions = recommend(text, pool.filter((t) => !existing.includes(t.name)), round)
    next.set(key, { status: 'queued', round, suggestions, selected: suggestions, applied: previous?.applied ?? [] })
  }
  publish(next)
  function run(index: number) {
    const { key } = queue[index]
    update(key, { status: 'running' })
    window.setTimeout(() => {
      update(key, { status: 'pending' })
      if (index + 1 < queue.length) run(index + 1)
      else onFinish()
    }, queue.length > 1 ? 650 : 1800)
  }
  run(0)
}

// 仅明确确认的推荐计入 AI 来源。手动编辑不消费待确认任务。
export function recordTags(key: string, retained: string[], accepted?: string[]) {
  const task = tasks.get(key)
  if (!task) return
  const applied = task.applied.filter((id) => retained.includes(id))
  if (accepted && task.status === 'pending') {
    update(key, { applied: [...new Set([...applied, ...accepted])], status: 'reviewed', selected: [], suggestions: [] })
  } else if (applied.length !== task.applied.length) {
    update(key, { applied })
  }
}
