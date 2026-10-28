/** 列表排序（资产库 / 万象智作 / 万象画布 / 我的作品共用）：排序规则 + 分割线下方的排序方向 */
export { SORT_KEYS, SORT_DIRS } from '@/aurora-kit'
export const DEFAULT_SORT = { key: '创建时间', dir: '倒序' }

type Sortable = { name: string; createdAt: number; updatedAt?: number }
/** 未修改过的条目，更新时间即创建时间 */
export const updatedOf = (x: Sortable) => x.updatedAt ?? x.createdAt

/**
 * 正序：名称 A–Z / 时间由早到晚 / 类型按各列表的类型顺序；倒序反之。
 * 类型由页面传入 typeRank（数值越小越靠前），同类型内按名称 A–Z。
 */
export function sorter<T extends Sortable>(key: string, dir: string, typeRank?: (it: T) => number) {
  const sign = dir === '倒序' ? -1 : 1
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, 'zh')
  return (a: T, b: T) => {
    if (key === '名称') return sign * byName(a, b)
    if (key === '更新时间') return sign * (updatedOf(a) - updatedOf(b))
    if (key === '类型') return sign * ((typeRank?.(a) ?? 0) - (typeRank?.(b) ?? 0)) || byName(a, b)
    return sign * (a.createdAt - b.createdAt)
  }
}
