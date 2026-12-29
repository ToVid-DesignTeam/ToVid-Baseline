import type { Clip } from '../hd/store'

// 时长配置、分段边界和组合计算共用整数毫秒；不按缩略图显示精度取整。
export type Segment = { id: string; name: string; min: number; max: number; clips: Clip[] }
export const ms = (seconds: number) => Math.round(seconds * 1000)
export const seconds = (value: number) => String(value / 1000)
export const rangeText = ({ min, max }: Segment) =>
  min === max ? `${seconds(max)}s` : `${seconds(min)}–${seconds(max)}s`
export const clipMs = (clip: Clip) => ms(clip.duration)
export const formatCount = (value: bigint) => value.toLocaleString('zh-CN')

export function segment(min: number, max: number, clips: Clip[] = [], name = ''): Segment {
  return { id: crypto.randomUUID(), name, min, max, clips }
}

// 按素材条数和总时长合并子集，再乘以阶乘。相同时长的不同素材仍各自计数。
function count(clips: Clip[], min: number, max: number) {
  const bySize = [new Map([[0, 1n]])]
  for (const clip of clips) {
    const duration = clipMs(clip)
    if (duration > max) continue
    for (let k = bySize.length - 1; k >= 0; k--) {
      for (const [time, ways] of bySize[k]) {
        const next = time + duration
        if (next > max) continue
        const row = (bySize[k + 1] ??= new Map())
        row.set(next, (row.get(next) ?? 0n) + ways)
      }
    }
  }
  let total = 0n
  let orders = 1n
  for (let k = 0; k < bySize.length; k++) {
    if (k) orders *= BigInt(k)
    for (const [time, ways] of bySize[k]) {
      if (time >= min) total += ways * orders
    }
  }
  return total
}

export function makePlan(segments: Segment[], limit: number) {
  const min = segments.reduce((sum, s) => sum + s.min, 0)
  const max = segments.reduce((sum, s) => sum + s.max, 0)
  const counts = segments.map((s) => count(s.clips, Math.max(1, s.min), s.max))
  const total = segments.length && max <= limit ? counts.reduce((a, b) => a * b, 1n) : 0n
  return { segments, counts, total, min, max }
}

export type Plan = ReturnType<typeof makePlan>

// 按前缀跳过整组排列，直接读取第 n 条，无需预先展开所有成片。
function sequence(clips: Clip[], min: number, max: number, n: bigint): Clip[] {
  if (min <= 0) {
    if (n === 0n) return []
    n--
  }
  for (const [i, clip] of clips.entries()) {
    const duration = clipMs(clip)
    if (duration > max) continue
    const rest = clips.filter((_, j) => j !== i)
    const size = count(rest, min - duration, max - duration)
    if (n < size) return [clip, ...sequence(rest, min - duration, max - duration, n)]
    n -= size
  }
  throw new RangeError('无可用排列')
}

export function version(plan: Plan, index: bigint) {
  if (index < 0n || index >= plan.total) throw new RangeError('成片序号超出范围')
  return plan.segments.map((s, i) => {
    const n = index % plan.counts[i]
    index /= plan.counts[i]
    return sequence(s.clips, Math.max(1, s.min), s.max, n)
  })
}
