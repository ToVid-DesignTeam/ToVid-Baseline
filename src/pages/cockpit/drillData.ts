import { fromDayNo } from '@/aurora-kit'
import { FUNCS, STAFF, WORK_POOL, assetsAt, type FnId, type Summary } from './data'

/* 数据下钻的派生数据：全部由驾驶舱同一份模拟数据（summarize）推导，保证弹窗与卡片口径一致；接入后替换为接口数据 */

const rng = (seed: number) => {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}
const total = (a: number[]) => a.reduce((x, y) => x + y, 0)

/* ================= 各类型投入产出明细 ================= */
/** 各功能的投放转化能力（支付 ROI 基准）与成交权重 */
const FN_ROI = [2.6, 2.1, 3.0, 1.7, 2.3, 3.4]
const FN_WEIGHT = [1, 1.2, 1.5, 0.6, 0.8, 1.9]
export type FnRow = { id: FnId | 'all'; name: string; works: number; beans: number; avg: number; spend: number; revenue: number; roi: number }

/** 成交为员工带来收益之和，按作品数 × 功能权重分摊到各功能；投放消耗 = 成交 ÷ 支付 ROI */
export function fnRows(sum: Summary): FnRow[] {
  const revenue = total(sum.all.map((r) => r.revenue))
  const w = FUNCS.map((_, f) => sum.fnWorks[f] * FN_WEIGHT[f])
  const sw = total(w) || 1
  const rows: FnRow[] = FUNCS.map((fn, f) => {
    const rev = (revenue * w[f]) / sw
    const roi = sum.fnWorks[f] ? FN_ROI[f] * (0.92 + ((sum.days * 7 + f * 13) % 17) / 100) : 0
    return { id: fn.id, name: fn.name, works: sum.fnWorks[f], beans: sum.fnBeans[f], avg: sum.fnWorks[f] ? sum.fnBeans[f] / sum.fnWorks[f] : 0, spend: roi ? rev / roi : 0, revenue: rev, roi }
  })
  const t = { works: total(rows.map((r) => r.works)), beans: total(rows.map((r) => r.beans)), spend: total(rows.map((r) => r.spend)), revenue: total(rows.map((r) => r.revenue)) }
  return [...rows, { id: 'all', name: '合计', ...t, avg: t.works ? t.beans / t.works : 0, roi: t.spend ? t.revenue / t.spend : 0 }]
}

/* ================= 近期作品（懒加载） ================= */
export type DrillWork = { id: string; title: string; thumb: string; fn: FnId; staff: string; dur: number; created: number }

/**
 * 近期作品流：按创建时间倒序，第 i 条确定性生成（同一区间、同一筛选结果稳定），总数与驾驶舱作品数一致；
 * 可按功能或员工筛选（第二层下钻）。
 */
export function workStream(sum: Summary, rangeTo: number, today: number, filter?: { fn?: FnId; staff?: string }) {
  const fi = filter?.fn ? FUNCS.findIndex((f) => f.id === filter.fn) : -1
  const si = filter?.staff ? STAFF.findIndex((s) => s.id === filter.staff) : -1
  const count = fi >= 0 ? sum.fnWorks[fi] : si >= 0 ? sum.all[si].works : sum.works
  const staffW = sum.all.map((r) => r.works)
  const fnW = si >= 0 ? STAFF[si].mix : sum.fnWorks
  const pick = (w: number[], x: number) => {
    let acc = x * (total(w) || 1)
    for (let i = 0; i < w.length; i++) if ((acc -= w[i]) < 0) return i
    return w.length - 1
  }
  const end = Math.min(rangeTo, today)
  const perDay = Math.max(1, count / Math.max(1, sum.days))
  const at = (i: number): DrillWork => {
    const r = rng(i * 2654435761 + (fi + 2) * 97 + (si + 2) * 7919 + end)
    const f = fi >= 0 ? fi : pick(fnW, r())
    const s = si >= 0 ? si : pick(staffW, r())
    const p = WORK_POOL[Math.floor(r() * WORK_POOL.length)]
    const day = end - Math.floor(i / perDay)
    const created = fromDayNo(day).getTime() + (23 - ((i % perDay) / perDay) * 14) * 3600_000
    return { id: `${filter?.fn ?? filter?.staff ?? 'w'}-${end}-${i}`, title: p.title, thumb: p.thumb, fn: FUNCS[f].id, staff: STAFF[s].id, dur: Math.round(FUNCS[f].dur * (0.75 + r() * 0.6)), created: Math.min(created, Date.now()) }
  }
  return { count, at }
}

/* ================= 资产 ================= */
/** 素材归属人：按员工产出系数分摊（示例口径） */
export function assetOwners(assets: { k: string; v: number }[]) {
  const all = total(assets.map((a) => a.v))
  const w = STAFF.map((s) => s.prod * (s.rate + 0.2))
  const sw = total(w)
  const out = STAFF.map((s, i) => ({ s, v: Math.round((all * w[i]) / sw) }))
  // 四舍五入的差额补到最后一人，保证与素材总数一致
  out[out.length - 1].v += all - total(out.map((o) => o.v))
  return out
}
export const ASSET_KIND_IDS = ['video', 'image', 'product', 'human', 'audio', 'voice'] as const
export const assetKinds = (d: number, today: number) => assetsAt(d, today).map((a, i) => ({ ...a, kind: ASSET_KIND_IDS[i] }))

/* ================= 任务 ================= */
export type TaskStatus = 'pending' | 'running' | 'done' | 'failed'
export const TASK_STATUS: { k: TaskStatus; name: string; tone: 'neutral' | 'accent' | 'success' | 'danger' }[] = [
  { k: 'pending', name: '未开始', tone: 'neutral' },
  { k: 'running', name: '进行中', tone: 'accent' },
  { k: 'done', name: '已完成', tone: 'success' },
  { k: 'failed', name: '失败', tone: 'danger' },
]
/** 各模块任务量与状态：已完成 = 作品数，失败按作品占比分摊；区间包含今天时有排队 / 运行中的任务 */
export function taskStats(sum: Summary, live: boolean) {
  const fails = total(sum.all.map((r) => r.fails))
  return FUNCS.map((fn, f) => {
    const done = sum.fnWorks[f]
    const failed = sum.works ? Math.round((fails * done) / sum.works) : 0
    const running = live && done ? Math.round(done * 0.02) + 2 : 0
    const pending = live && done ? Math.round(done * 0.012) + 1 : 0
    return { fn, done, failed, running, pending, total: done + failed + running + pending }
  })
}
export type TaskRow = { id: string; fn: FnId; title: string; staff: string; status: TaskStatus; created: number }
/** 某模块的任务列表（第二层下钻）：先列出运行中 / 未开始，再按时间倒序列出已完成与失败 */
export function taskStream(st: ReturnType<typeof taskStats>[number], sum: Summary, rangeTo: number, today: number) {
  const ws = workStream(sum, rangeTo, today, { fn: st.fn.id })
  const head: TaskStatus[] = [...Array(st.running).fill('running'), ...Array(st.pending).fill('pending')]
  const failEvery = st.failed ? Math.max(1, Math.round((st.done + st.failed) / st.failed)) : 0
  const at = (i: number): TaskRow => {
    // 运行中 / 未开始的任务取作品流之外的序号，避免与已完成作品重复
    const w = ws.at(i < head.length ? 100_000 + i : i - head.length)
    const status: TaskStatus = i < head.length ? head[i] : failEvery && (i - head.length) % failEvery === failEvery - 1 ? 'failed' : 'done'
    return { id: `t-${w.id}-${i}`, fn: st.fn.id, title: w.title, staff: w.staff, status, created: i < head.length ? Date.now() - i * 4 * 60_000 : w.created }
  }
  return { count: st.total, at }
}
