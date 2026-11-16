import { useSyncExternalStore } from 'react'
import { uid, type RootId } from './store'

/**
 * 企业空间资产库目录（演示数据：接入企业空间接口后替换）。仅记录文件夹结构，供「迁移到企业空间」选择目标目录、新建文件夹；
 * 迁移进来的素材计入对应目录的数量。
 */
export type EntFolder = { id: string; root: RootId; parent: string | null; name: string; count: number }
const SEED: EntFolder[] = [
  { id: 'e-p-1', root: 'product', parent: null, name: '2025 春季新品', count: 12 },
  { id: 'e-p-2', root: 'product', parent: null, name: '主推爆款', count: 8 },
  { id: 'e-p-3', root: 'product', parent: 'e-p-1', name: '美妆护肤', count: 5 },
  { id: 'e-h-1', root: 'human', parent: null, name: '品牌主播', count: 6 },
  { id: 'e-h-2', root: 'human', parent: null, name: '达人合作', count: 4 },
  { id: 'e-m-1', root: 'material', parent: null, name: '品牌视觉', count: 32 },
  { id: 'e-m-2', root: 'material', parent: 'e-m-1', name: 'LOGO 与 VI', count: 9 },
  { id: 'e-m-3', root: 'material', parent: null, name: '投放素材', count: 57 },
  { id: 'e-m-4', root: 'material', parent: 'e-m-3', name: '千川', count: 21 },
]
let folders = SEED
const subs = new Set<() => void>()
const set = (next: EntFolder[]) => ((folders = next), subs.forEach((f) => f()))
export const useEntFolders = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => folders)
export const entChildren = (list: EntFolder[], root: RootId, parent: string | null) => list.filter((f) => f.root === root && f.parent === parent).sort((a, b) => a.name.localeCompare(b.name, 'zh'))
export const entPath = (list: EntFolder[], id: string | null): EntFolder[] => {
  const out: EntFolder[] = []
  for (let f = list.find((x) => x.id === id); f; f = list.find((x) => x.id === f!.parent)) out.unshift(f)
  return out
}
/** 在目标目录下新建文件夹（同名自动追加序号），返回新文件夹 id */
export function entCreate(root: RootId, parent: string | null, name: string) {
  const base = name.trim() || '新建文件夹'
  const taken = new Set(entChildren(folders, root, parent).map((f) => f.name))
  let n = base
  for (let i = 2; taken.has(n); i++) n = `${base} (${i})`
  const f: EntFolder = { id: uid('e'), root, parent, name: n, count: 0 }
  set([...folders, f])
  return f.id
}
/** 迁移完成：目标目录数量增加（演示） */
export const entReceive = (id: string | null, n: number) => id && set(folders.map((f) => (f.id === id ? { ...f, count: f.count + n } : f)))
