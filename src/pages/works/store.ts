import { useSyncExternalStore } from 'react'
import { WxBatchReplicate, WxElementLab, WxFission, WxFreeCreate, WxReverseLab, WxSliceFission, type LucideIcon } from '@/aurora-kit'
import { ME } from '@/pages/assets/store'

/* ================= 类型 ================= */
export type SourceId = 'free' | 'element' | 'reverse' | 'batch' | 'slice' | 'reverse-batch'
type Tone = 'accent' | 'pink' | 'warning' | 'violet' | 'blue' | 'success'
/** 作品来源（与万象智作入口一致）；批量复刻 / 切片裂变一次产出多个视频，以文件夹形式保存 */
export const SOURCES: { id: SourceId; name: string; tone: Tone; icon: LucideIcon; multi: boolean }[] = [
  { id: 'free', name: '自主创作', tone: 'accent', icon: WxFreeCreate, multi: false },
  { id: 'element', name: '元素工坊', tone: 'pink', icon: WxElementLab, multi: false },
  { id: 'reverse', name: '逆向工坊', tone: 'warning', icon: WxReverseLab, multi: false },
  { id: 'batch', name: '批量复刻', tone: 'violet', icon: WxBatchReplicate, multi: true },
  { id: 'slice', name: '切片裂变', tone: 'blue', icon: WxSliceFission, multi: true },
  { id: 'reverse-batch', name: '批量克隆', tone: 'success', icon: WxFission, multi: true },
]
export const sourceOf = (id: SourceId) => SOURCES.find((s) => s.id === id)!

export type Work = {
  id: string
  kind: 'video' | 'folder'
  source: SourceId
  /** 所属任务文件夹（批量复刻 / 切片裂变）；null 为一级列表 */
  parent: string | null
  name: string
  createdAt: number
  /** 最近修改时间（重命名）；未修改时取 createdAt */
  updatedAt?: number
  src?: string
  w?: number
  h?: number
  duration?: number
  deletedAt?: number
  /** 已在投放罗盘中关联千川投放数据的素材（缩略图右下角显示千川角标） */
  qianchuan?: boolean
  /** 作品标签（与个人中心 · 标签管理中的公共标签 / 个人标签同步） */
  tags?: string[]
  /** 创建者 ID（'me' 为当前账号，其余为企业成员；缺省视为 'me'） */
  by?: string
}

/* ================= 示例数据 ================= */
const ROTA = [ME, 'm2', ME, 'm3', ME, 'm4', 'm2']
const v916 = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=360&h=640&q=75`
const v169 = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=360&q=75`
const H = 3600_000
let seq = 0
const uid = () => `w${Date.now().toString(36)}${(seq++).toString(36)}`

function seed(): Work[] {
  const now = Date.now()
  let t = 0
  const at = () => now - ++t * 7 * H
  // 示例更新时间：部分作品在创建后被修改过
  const upd = (c: number) => Math.min(now, c + ((t * 5) % 4) * 11 * H)
  const stamp = () => {
    const createdAt = at()
    return { createdAt, updatedAt: upd(createdAt) }
  }
  const v = (source: SourceId, name: string, img: string, duration: number, parent: string | null = null, wide = false): Work => ({ id: uid(), kind: 'video', source, parent, name, ...stamp(), src: wide ? v169(img) : v916(img), w: wide ? 1920 : 1080, h: wide ? 1080 : 1920, duration })
  const f = (id: string, source: SourceId, name: string): Work => ({ id, kind: 'folder', source, parent: null, name, ...stamp() })
  // 已在投放罗盘关联千川数据的示例作品
  const qc = new Set(['玫瑰果油 · 种草口播', '跑鞋复刻 · 版本 A', '跑鞋复刻 · 版本 C', '精华滴管 · 元素合成', '城市黄金时刻 · 品牌片', '精华复刻 · 版本 B'])
  const initTags: Record<string, string[]> = {
    '玫瑰果油 · 种草口播': ['修护屏障', '痛点直击', '口播'],
    '精华滴管 · 元素合成': ['成分浓度', '测评'],
    '街头穿搭 · 逆向复刻': ['户外', '抖音自然流'],
  }
  const list = [
    v('free', '玫瑰果油 · 种草口播', 'photo-1779228900994-5b055597a0ec', 32),
    f('wb-618', 'batch', '618 跑鞋爆款复刻'),
    v('batch', '跑鞋复刻 · 版本 A', 'photo-1560769629-975ec94e6a86', 15, 'wb-618'),
    v('batch', '跑鞋复刻 · 版本 B', 'photo-1600185365483-26d7a4cc7519', 15, 'wb-618'),
    v('batch', '跑鞋复刻 · 版本 C', 'photo-1525966222134-fcfa99b8ae77', 16, 'wb-618'),
    v('batch', '跑鞋复刻 · 版本 D', 'photo-1631883958724-4aebab11b6a9', 14, 'wb-618'),
    v('element', '精华滴管 · 元素合成', 'photo-1764694187721-a5035d777fdf', 12),
    v('reverse', '街头穿搭 · 逆向复刻', 'photo-1590886157883-2c3fafa47223', 21),
    f('ws-city', 'slice', '城市夜景长视频切片'),
    v('slice', '夜景切片 01 · 开场', 'photo-1679212839469-fb16a48919ce', 18, 'ws-city', true),
    v('slice', '夜景切片 02 · 车流', 'photo-1603793510575-a8cf24361baa', 22, 'ws-city', true),
    v('slice', '夜景切片 03 · 高楼', 'photo-1535391879778-3bae11d29a24', 19, 'ws-city', true),
    v('free', '城市黄金时刻 · 品牌片', 'photo-1507752533523-5186b0bc4c43', 45, null, true),
    v('element', '洗护套装 · 场景替换', 'photo-1766142167641-507c80e35eb9', 10),
    f('wb-beauty', 'batch', '美妆精华多版本复刻'),
    v('batch', '精华复刻 · 版本 A', 'photo-1773567844398-debd18f215b4', 12, 'wb-beauty'),
    v('batch', '精华复刻 · 版本 B', 'photo-1615900119312-2acd3a71f3aa', 13, 'wb-beauty'),
    v('reverse', '涂鸦墙穿搭 · 逆向复刻', 'photo-1760050516416-5013f983b941', 18),
    f('ws-street', 'slice', '街拍合集切片'),
    v('slice', '街拍切片 01', 'photo-1632570866116-c999906df7bf', 9, 'ws-street'),
    v('slice', '街拍切片 02', 'photo-1669901165514-e30072ec8dc9', 11, 'ws-street'),
    v('free', '琥珀精油 · 氛围短片', 'photo-1617800553712-2db4ebd9d908', 24),
  ]
  let topIdx = 0
  const folderBy = new Map<string, string>()
  for (const w of list) {
    if (w.parent === null) {
      const by = ROTA[topIdx++ % ROTA.length]
      if (w.kind === 'folder') folderBy.set(w.id, by)
    }
  }
  topIdx = 0
  return list.map((w) => {
    const by = w.parent === null ? ROTA[topIdx++ % ROTA.length] : (folderBy.get(w.parent) ?? ME)
    return {
      ...w,
      by,
      ...(qc.has(w.name) ? { qianchuan: true } : {}),
      ...(initTags[w.name] ? { tags: initTags[w.name] } : {}),
    }
  })
}

/* ================= 状态 ================= */
let state: Work[] = seed()
const subs = new Set<() => void>()
const set = (f: (s: Work[]) => Work[]) => {
  state = f(state)
  subs.forEach((s) => s())
}
export const useWorks = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state)

export const childrenOf = (list: Work[], parent: string | null) => list.filter((w) => !w.deletedAt && w.parent === parent)
export const countVideos = (list: Work[], folder: string) => childrenOf(list, folder).length
export const rename = (id: string, name: string) => set((s) => s.map((w) => (w.id === id ? { ...w, name, updatedAt: Date.now() } : w)))
export const patchWork = (id: string, p: Partial<Omit<Work, 'id'>>) =>
  set((s) => s.map((w) => (w.id === id ? { ...w, ...p, updatedAt: Date.now() } : w)))
export const renameTagAcrossWorks = (oldName: string, newName: string) =>
  set((s) => s.map((w) => (w.tags?.includes(oldName) ? { ...w, tags: w.tags.map((t) => (t === oldName ? newName : t)) } : w)))
export const removeTagsAcrossWorks = (names: string[]) => {
  const rm = new Set(names)
  set((s) => s.map((w) => (w.tags?.some((t) => rm.has(t)) ? { ...w, tags: w.tags.filter((t) => !rm.has(t)) } : w)))
}
/** 是否全部由当前账号创建：删除项目会一并移除其中的视频，项目内视频也须是自己的 */
export const ownsRemoval = (list: Work[], ids: string[]) =>
  list.every((w) => !(ids.includes(w.id) || (w.parent && ids.includes(w.parent))) || (w.by ?? ME) === ME)
/** 删除：移入回收站（文件夹内视频随文件夹一起隐藏） */
export const remove = (ids: string[]) => set((s) => s.map((w) => (ids.includes(w.id) ? { ...w, deletedAt: Date.now() } : w)))
/** 恢复：所在文件夹已删除时恢复到一级列表 */
export const restore = (id: string) =>
  set((s) => {
    const it = s.find((w) => w.id === id)!
    const ok = !it.parent || s.some((w) => w.id === it.parent && !w.deletedAt)
    return s.map((w) => (w.id === id ? { ...w, deletedAt: undefined, parent: ok ? w.parent : null } : w))
  })
export const purge = (ids: string[]) => set((s) => s.filter((w) => !ids.includes(w.id) && !(w.parent && ids.includes(w.parent))))
export const trashOf = (list: Work[]) => list.filter((w) => w.deletedAt).sort((a, b) => b.deletedAt! - a.deletedAt!)
