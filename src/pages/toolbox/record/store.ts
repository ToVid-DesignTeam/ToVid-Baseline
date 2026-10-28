import { useSyncExternalStore } from 'react'
import { uid } from '../hd/store'

/* ================= 在线录音 · 录音文本与记录仓库 ================= */

/** 录音文本（固定一段，约 30 秒） */
export const SCRIPT = '清晨的阳光透过窗帘洒进房间，我泡上一杯热茶，打开电脑开始新一天的创作。好的内容从来不是一蹴而就的，它需要观察、思考，也需要一点点灵感。今天想和你分享一个小方法：先把想法说出来，再把它写下来，你会发现，表达其实没有那么难。'

/** 正常语速（字 / 秒，标点计作短暂停顿） */
export const CPS = 4.2
/** 单行最多字数：保证 KTV 字幕每行单行显示 */
const LINE_MAX = 16

/** 按标点切分为字幕行：优先在标点处断行，合并短句，超长分句硬切 */
export function toLines(text: string) {
  const parts = text.match(/[^，。！？；：、]+[，。！？；：、]?/g) ?? [text]
  const out: string[] = []
  let cur = ''
  for (const p of parts) {
    if (cur && cur.length + p.length > LINE_MAX) (out.push(cur), (cur = ''))
    if (p.length > LINE_MAX) {
      for (let i = 0; i < p.length; i += LINE_MAX) out.push(p.slice(i, i + LINE_MAX))
      continue
    }
    cur += p
  }
  if (cur) out.push(cur)
  return out
}

export type Rec = {
  id: string
  at: number
  name: string
  /** 录音文本（表格中显示摘要） */
  text: string
  duration: number
  /** 录音文件地址（本地录制为 blob URL；演示数据无文件，试听为模拟播放） */
  file?: string
  /** 文件扩展名：webm / m4a */
  ext: string
  /** 波形（0–1） */
  wave: number[]
}

/** 一次录音的结果（确认前暂存在工作台） */
export type Take = { file?: string; ext: string; duration: number; wave: number[]; text: string; /** 用户在确认前修改的名称 */ name?: string }

export const waveOf = (seed: number, n = 48) => Array.from({ length: n }, (_, i) => 0.2 + 0.8 * Math.abs(Math.sin(i * 0.61 + seed) * Math.cos(i * 0.19 + seed * 1.7)))

/* ---------- 模拟历史数据（无录音文件：试听为模拟播放，不可下载） ---------- */

const NAMES = ['晨间分享 · 自然', '直播口播 · 热情', '知识讲解 · 沉稳', '品牌旁白', '新品介绍 · 轻快', '课程讲解', '探店解说', '温柔叙述']

function seed(): Rec[] {
  const out: Rec[] = []
  let at = Date.now() - 4 * 60_000
  for (let i = 0; i < 26; i++) {
    out.push({ id: `rec-${i}`, at, name: NAMES[i % NAMES.length], text: SCRIPT, duration: 24 + ((i * 17) % 28), ext: 'webm', wave: waveOf(i + 1) })
    at -= (40 + ((i * 53) % 240)) * 60_000
  }
  return out
}

/* ---------- 记录仓库（模块级：离开页面再回来时保留） ---------- */

let recs: Rec[] = seed()
let seq = 0
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export function useRecs() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => recs,
  )
}

/** 新录音默认名称：我的录音 01、02… */
export const nextName = () => `我的录音 ${String(seq + 1).padStart(2, '0')}`

/** 保存录音：插入到记录第一行，立即可试听 / 下载 */
export function addRec(t: Take) {
  const r: Rec = { id: uid('rec'), at: Date.now(), name: t.name ?? nextName(), text: t.text, duration: t.duration, file: t.file, ext: t.ext, wave: t.wave }
  seq++
  recs = [r, ...recs]
  emit()
  return r
}

export function renameRec(id: string, name: string) {
  recs = recs.map((r) => (r.id === id ? { ...r, name } : r))
  emit()
}

export function removeRec(id: string) {
  const r = recs.find((x) => x.id === id)
  if (r?.file?.startsWith('blob:')) URL.revokeObjectURL(r.file)
  recs = recs.filter((x) => x.id !== id)
  emit()
}
