import { useSyncExternalStore } from 'react'
import { toast } from '@/aurora-kit'
import { useSpaceId, useUser } from '@/app/user'
import { classify, extract, GENERAL_BASE_IDS, isGeneralBase, isText, normalize, readDocument, seedBases, seedExtraBases, uid, withExampleCreators, withFormatExamples, type Base, type Doc, type KnowledgeCreator, type KnowledgeImage, type Point } from './model'

const imageExamples: Record<string, { doc: string; title: string; content: string; image: KnowledgeImage }> = {
  brand: {
    doc: '商品事实表（SKU 卖点表）.xlsx', title: '轻羽防晒衣 · 面料成分',
    content: '轻羽防晒衣采用 88% 锦纶和 12% 氨纶，袖口设有拇指孔。',
    image: { id: 'sleeve', alt: '轻羽防晒衣原型与袖口拇指孔细节示意' },
  },
  creative: {
    doc: '爆款公式与标杆脚本.docx', title: '商品演示脚本结构',
    content: '前 3 秒提出使用困扰，中段用特写演示细节，结尾引导查看规格。',
    image: { id: 'storyboard', alt: '短视频三段式分镜：使用困扰、细节特写、查看规格' },
  },
}

/** 只补充未改动的内置示例，不恢复被删除的知识点。 */
function withImageExamples(bases: Base[]): Base[] {
  let changed = false
  const next = bases.map(base => {
    const example = imageExamples[base.id]
    if (!example) return base
    const docs = base.docs.map(doc => {
      if (doc.name !== example.doc || doc.sizeBytes !== undefined || doc.simulated) return doc
      const matches = (row: Doc['source'][number]) => !row.image && row.title === example.title && row.content === example.content
      const attach = <T extends Doc['source'][number]>(row: T): T => ({ ...row, title: '', image: example.image })
      const source = doc.source.map(row => matches(row) ? attach(row) : row)
      const points = doc.points.map(point => !point.edited && !point.manual && matches(point) ? attach(point) : point)
      if (!source.some((row, i) => row !== doc.source[i]) && !points.some((row, i) => row !== doc.points[i])) return doc
      changed = true
      return { ...doc, source, points }
    })
    return docs.some((doc, i) => doc !== base.docs[i]) ? { ...base, docs } : base
  })
  return changed ? next : bases
}

// 本地演示：解析任务属于空间，切换页面不会中断，也不会写入另一个空间。
function restore(key: string, legacyKey: string): Base[] {
  const examplesKey = `${key}:format-examples-v1`
  try {
    const saved = localStorage.getItem(key)
    const data = JSON.parse(saved ?? localStorage.getItem(legacyKey) ?? 'null') as Base[] | null
    if (Array.isArray(data) && data.every(b => typeof b?.name === 'string' && Array.isArray(b.docs))) {
      // 旧版开关不再生效，保留原有知识点和内容。
      for (const base of data) {
        for (const doc of base.docs) {
          for (const point of doc.points) delete (point as Point & { enabled?: boolean }).enabled
        }
      }
      if (saved === null) {
        // 仅首次升级时补充新示例，不覆盖已有知识库，也不恢复旧版已删除的示例。
        data.push(...seedExtraBases().filter(example => !data.some(b =>
          b.id === example.id || normalize(b.name) === normalize(example.name))))
        try { localStorage.setItem(key, JSON.stringify(data)) } catch { /* 保留已读取的数据 */ }
      }
      for (const base of data) {
        for (const doc of base.docs) {
          if (doc.state === '待解析' || doc.state === '解析中') {
            doc.state = '解析失败'
            doc.error = '解析被刷新中断，请重新解析。'
          }
        }
      }
      const hasExamples = localStorage.getItem(examplesKey)
      const attributed = withExampleCreators(data)
      const examples = hasExamples ? attributed : withFormatExamples(attributed)
      const missing = GENERAL_BASE_IDS.filter(id => !examples.some(base => base.id === id))
      const presets = missing.length ? seedBases().filter(base => missing.includes(base.id)) : []
      const updated = withImageExamples(presets.length ? [...examples, ...presets] : examples)
      try {
        if (updated !== data) localStorage.setItem(key, JSON.stringify(updated))
        if (!hasExamples) localStorage.setItem(examplesKey, '1')
      } catch { /* 浏览器存储不可用时仍展示本次补齐的示例 */ }
      return updated
    }
  } catch {
    // 本地缓存不可用时仍可在内存中完成演示。
  }
  const seeded = withImageExamples(seedBases())
  try {
    localStorage.setItem(key, JSON.stringify(seeded))
    localStorage.setItem(examplesKey, '1')
  } catch { /* 浏览器存储不可用时保留内存中的示例 */ }
  return seeded
}

function createStore(key: string, legacyKey: string) {
  let bases = restore(key, legacyKey)
  let warned = false
  const listeners = new Set<() => void>()
  function commit(next: Base[]) {
    bases = next
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      if (!warned) toast.warning('浏览器存储不可用，本次变更仅在当前页面保留')
      warned = true
    }
    listeners.forEach(f => f())
  }
  function update(id: string, fn: (b: Base) => Base) {
    if (isGeneralBase(id)) return
    commit(bases.map(b => b.id === id ? { ...fn(b), updated: Date.now() } : b))
  }
  function patchDoc(baseId: string, docId: string, fn: (d: Doc) => Doc) {
    if (!bases.find(b => b.id === baseId)?.docs.some(d => d.id === docId)) return
    update(baseId, b => ({ ...b, docs: b.docs.map(d => d.id === docId ? fn(d) : d) }))
  }
  async function parse(baseId: string, doc: Doc, file?: File) {
    const delay = new Promise(resolve => setTimeout(resolve, 700))
    let source = doc.source
    let error = ''
    try {
      if (file) source = await readDocument(file)
      if (!source.length) error = '未识别到文本，请检查文件内容或使用 UTF-8 编码后重新上传。'
    } catch (reason) {
      error = reason instanceof RangeError ? '文本过长，请拆分为每份不超过 2,000 行、每行不超过 5,000 字的文档。' : '无法读取文件，请重新选择文件上传。'
    }
    await delay
    patchDoc(baseId, doc.id, d => ({ ...d, state: '解析中', source }))
    await new Promise(resolve => setTimeout(resolve, 2200))
    patchDoc(baseId, doc.id, d => ({
      ...d, state: error ? '解析失败' : '已完成', source, error,
      points: [
        ...d.points.filter(point => point.manual),
        ...(error ? [] : extract(source.filter(s => !d.deletedPointLocations?.includes(s.location)), Date.now())),
      ],
    }))
  }
  return {
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    snapshot: () => bases,
    saveBase(info: Pick<Base, 'name' | 'englishName' | 'description' | 'scope'>, id?: string) {
      if (id && isGeneralBase(id)) return
      if (id) {
        update(id, b => ({ ...b, ...info }))
        return id
      }
      const created = { ...info, id: uid(), updated: Date.now(), docs: [] }
      commit([created, ...bases])
      return created.id
    },
    deleteBase: (id: string) => {
      if (!isGeneralBase(id)) commit(bases.filter(b => b.id !== id))
    },
    upload(id: string, files: File[], creator: KnowledgeCreator) {
      if (isGeneralBase(id)) return
      const docs: Doc[] = files.map(file => ({
        id: uid(), name: file.name, sizeBytes: file.size, uploaded: Date.now(), creator, state: '待解析', points: [], source: [], simulated: !isText(file.name),
      }))
      update(id, b => ({ ...b, docs: [...docs, ...b.docs] }))
      docs.forEach((doc, i) => void parse(id, doc, files[i]))
    },
    retry(id: string, doc: Doc) {
      if (isGeneralBase(id)) return
      patchDoc(id, doc.id, d => ({ ...d, state: '待解析', points: d.points.filter(point => point.manual), error: undefined }))
      void parse(id, doc)
    },
    deleteDoc: (id: string, docId: string) => update(id, b => ({ ...b, docs: b.docs.filter(d => d.id !== docId) })),
    createPoint(id: string, docId: string, fields: Pick<Point, 'title' | 'content'>, creator: KnowledgeCreator) {
      const title = fields.title.trim()
      const content = fields.content.trim()
      if (isGeneralBase(id) || !title || !content || !bases.find(b => b.id === id)?.docs.some(d => d.id === docId)) return
      const point: Point = { title, content, creator, kind: classify(`${title} ${content}`), id: uid(), location: '手动新增', updated: Date.now(), manual: true }
      patchDoc(id, docId, doc => ({ ...doc, points: [point, ...doc.points] }))
      return point
    },
    savePoint(id: string, docId: string, point: Point) {
      patchDoc(id, docId, d => ({ ...d, points: d.points.map(p => p.id === point.id
        ? { ...point, kind: p.manual ? classify(`${point.title} ${point.content}`) : p.kind, edited: true, updated: Date.now() } : p) }))
    },
    deletePoint(id: string, docId: string, pointId: string) {
      patchDoc(id, docId, doc => {
        const point = doc.points.find(p => p.id === pointId)
        if (!point) return doc
        return {
          ...doc,
          points: doc.points.filter(p => p.id !== pointId),
          deletedPointLocations: point.manual ? doc.deletedPointLocations : [...(doc.deletedPointLocations ?? []), point.location],
        }
      })
    },
  }
}

const spaces = new Map<string, ReturnType<typeof createStore>>()
export const useKnowledgeKey = () => `${useUser().id}:${useSpaceId()}`

export function useKnowledge() {
  const key = useKnowledgeKey()
  if (!spaces.has(key)) spaces.set(key, createStore(`wx:knowledge:v2:${key}`, `wx:knowledge:v1:${key}`))
  const store = spaces.get(key)!
  const bases = useSyncExternalStore(store.subscribe, store.snapshot)
  return { key, bases, store }
}
