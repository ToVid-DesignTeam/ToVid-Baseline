import { useMemo, useSyncExternalStore } from 'react'
import type { SourceId } from '@/pages/works/store'
import { useKnowledgeKey } from '@/pages/knowledge/store'
import type { Brief } from './free/SelectScript'

/** 第一步「选择爆款」的拆解状态：running 拆解中；done 完成；failed 失败 */
export type Analysis = 'running' | 'done' | 'failed'
/** 万象智作任务（项目）：cover 为最近一次生成内容的缩略图；尚未生成内容的任务没有 cover，显示缺省缩略图 */
export type Project = { id: string; name: string; source: SourceId; createdAt: number; updatedAt: number; cover?: string; /** 所属文件夹；null 为全部项目根目录 */ folderId: string | null; /** 爆款拆解状态（仅元素工坊、逆向工坊、批量复刻） */ analysis?: Analysis; script?: { space: string; brief: Brief } }
/** 第一步需要拆解爆款视频的来源 */
const ANALYZED: SourceId[] = ['element', 'reverse', 'batch', 'reverse-batch']
/** 任务是否处于「选择爆款 - 拆解中」 */
export const isAnalyzing = (p: Project) => ANALYZED.includes(p.source) && p.analysis === 'running'
/** 项目文件夹：规则同万象画布 —— 只有一级，文件夹内不能再建文件夹 */
export type Folder = { id: string; name: string; createdAt: number; updatedAt?: number }
type State = { projects: Project[]; folders: Folder[] }

const H = 3600_000
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=360&q=75`

/* ================= 示例数据 ================= */
function seed(): State {
  const now = Date.now()
  const folders: Folder[] = [
    { id: 'sf-618', name: '618 大促', createdAt: now - 18 * 24 * H },
    { id: 'sf-beauty', name: '美妆个护', createdAt: now - 26 * 24 * H },
  ]
  // 拆解中的示例项目（按行序号）
  const running = new Set([1, 2, 3])
  // 放入文件夹的示例项目（按行序号）
  const inFolder: Record<number, string> = { 2: 'sf-618', 11: 'sf-618', 1: 'sf-beauty', 6: 'sf-beauty', 12: 'sf-beauty' }
  const rows: [string, SourceId, number, string?][] = [
    // [任务名称, 来源, 距今小时数, 缩略图]
    ['玫瑰果油 · 种草口播', 'free', 0.4, 'photo-1779228900994-5b055597a0ec'],
    ['精华液产品元素合成', 'element', 2],
    ['618 跑鞋爆款复刻', 'batch', 5, 'photo-1560769629-975ec94e6a86'],
    ['街头穿搭 · 逆向拆解', 'reverse', 9, 'photo-1590886157883-2c3fafa47223'],
    ['城市夜景长视频切片', 'slice', 20, 'photo-1679212839469-fb16a48919ce'],
    ['夏季防晒横评脚本', 'free', 26],
    ['洗护套装 · 场景替换', 'element', 31, 'photo-1766142167641-507c80e35eb9'],
    ['美妆精华多版本复刻', 'batch', 46, 'photo-1773567844398-debd18f215b4'],
    ['复古球鞋开箱 · 逆向复刻', 'reverse', 52],
    ['琥珀精油 · 氛围短片', 'free', 70, 'photo-1617800553712-2db4ebd9d908'],
    ['街拍合集切片', 'slice', 96, 'photo-1632570866116-c999906df7bf'],
    ['帆布鞋 · 种草口播', 'free', 120, 'photo-1525966222134-fcfa99b8ae77'],
    ['香氛蜡烛静物合成', 'element', 150],
    ['城市黄金时刻 · 品牌片', 'free', 200, 'photo-1507752533523-5186b0bc4c43'],
    ['涂鸦墙穿搭 · 逆向复刻', 'reverse', 260, 'photo-1760050516416-5013f983b941'],
    ['直播回放切片', 'slice', 330],
  ]
  // 示例创建时间：更新时间之前 0.5 – 6 天
  const projects = rows.map(([name, source, h, cover], i): Project => ({ id: `p${i}`, name, source, createdAt: now - h * H - (12 + ((i * 29) % 132)) * H, updatedAt: now - h * H, cover: cover && img(cover), folderId: inFolder[i] ?? null, ...(running.has(i) && { analysis: 'running' as const }) }))
  return { projects, folders }
}

/* ================= 状态 ================= */
let state: State = seed()
let seq = 0
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`
const subs = new Set<() => void>()
const set = (next: State) => {
  state = next
  subs.forEach((s) => s())
}
export function useSmartStore() {
  const space = useKnowledgeKey()
  const data = useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state)
  return useMemo(() => ({ ...data, projects: data.projects.filter(p => !p.script || p.script.space === space) }), [space, data])
}

const patch = (id: string, p: Partial<Project>) => set({ ...state, projects: state.projects.map((x) => (x.id === id ? { ...x, ...p, updatedAt: Date.now() } : x)) })
export function saveScriptProject(space: string, brief: Brief, id?: string) {
  const script = { space, brief }
  if (id && state.projects.some(p => p.id === id && p.script?.space === space)) {
    patch(id, { script })
    return id
  }
  const now = Date.now()
  const project: Project = {
    id: uid('script'), name: `${brief.productName || '商品营销'} · 营销脚本`, source: 'free',
    createdAt: now, updatedAt: now, folderId: null, script,
  }
  set({ ...state, projects: [project, ...state.projects] })
  return project.id
}
export const renameProject = (id: string, name: string) => patch(id, { name })
export const moveProject = (id: string, folderId: string | null) => patch(id, { folderId })
export const deleteProject = (id: string) => set({ ...state, projects: state.projects.filter((p) => p.id !== id) })
/** 拆解结束：完成或失败，更新时间刷新为结束时刻 */
export const finishAnalysis = (id: string, ok: boolean) => patch(id, { analysis: ok ? 'done' : 'failed' })

// 示例：模拟拆解结束 —— 元素工坊任务完成、批量复刻任务失败，逆向工坊任务保持拆解中
setTimeout(() => finishAnalysis('p1', true), 15_000)
setTimeout(() => finishAnalysis('p2', false), 25_000)

/** 新建文件夹：名称自动编号避免重名，返回 id（列表随即进入行内重命名） */
export function createFolder() {
  const names = new Set(state.folders.map((f) => f.name))
  let name = '新建文件夹'
  for (let i = 2; names.has(name); i++) name = `新建文件夹 ${i}`
  const f: Folder = { id: uid('sf'), name, createdAt: Date.now() }
  set({ ...state, folders: [f, ...state.folders] })
  return f.id
}
export const renameFolder = (id: string, name: string) => set({ ...state, folders: state.folders.map((f) => (f.id === id ? { ...f, name, updatedAt: Date.now() } : f)) })
/** 删除文件夹：其中的项目移回全部项目 */
export const deleteFolder = (id: string) => set({ folders: state.folders.filter((f) => f.id !== id), projects: state.projects.map((p) => (p.folderId === id ? { ...p, folderId: null } : p)) })
