import { makePlan, type Plan } from './plan'

export type Batch = {
  id: number
  title: string
  plan: Plan
  limit: number
  created: number
  started: number
  duration: number
  status: 'queued' | 'running' | 'done' | 'partial' | 'failed' | 'cancelled'
  result?: Plan
  missing: string[]
  unread: boolean
}

export const pending = (batch: Batch) => batch.status === 'running' || batch.status === 'queued'
export const hasIssue = (batch: Batch) => batch.status === 'failed' || batch.status === 'partial'

export function createBatch(id: number, plan: Plan, limit: number, now: number): Batch {
  const clips = plan.segments.flatMap((s) => s.clips)
  const first = clips.find((c) => !c.id.startsWith('sample-'))
  const name = first ? first.name.replace(/\.[^.]+$/, '') : '海岸旅行'
  return {
    id, title: `${name} · 混剪 ${String(id).padStart(2, '0')}`, plan, limit, created: now, started: 0,
    // 页面内模拟处理时间，不把大批次的所有排列展开到内存里。
    duration: 9000 + Math.min(Number(plan.total) * 300, 171000),
    status: 'queued', missing: [], unread: false,
  }
}

// 记录按最新提交在前排列，队尾的任务先开始。
export function advance(batches: Batch[], now: number): Batch[] {
  if (batches.some((b) => b.status === 'running')) return batches
  const next = [...batches].reverse().find((b) => b.status === 'queued')
  return next ? batches.map((b) => b === next ? { ...b, status: 'running', started: now } : b) : batches
}

export function progress(batch: Batch, now: number) {
  const percent = Math.max(0, Math.min(99, Math.floor((now - batch.started) / batch.duration * 100)))
  const previous = batch.result?.total ?? 0n
  return { percent, generated: previous + (batch.plan.total - previous) * BigInt(percent) / 100n }
}

export function finish(batch: Batch, missing: string[]): Batch {
  const result = missing.length ? makePlan(batch.plan.segments.map((s) => ({
    ...s, clips: s.clips.filter((c) => !missing.includes(c.file)),
  })), batch.limit) : batch.plan
  const status = !result.total ? 'failed' : result.total < batch.plan.total ? 'partial' : 'done'
  return { ...batch, status, missing, result: result.total ? result : undefined, unread: true }
}

function readable(file: string, signal: AbortSignal) {
  return new Promise<boolean>((resolve) => {
    const video = document.createElement('video')
    const end = (ok: boolean) => {
      window.clearTimeout(timeout)
      signal.removeEventListener('abort', fail)
      video.onloadedmetadata = video.onerror = null
      video.removeAttribute('src')
      video.load()
      resolve(ok)
    }
    const fail = () => end(false)
    const timeout = window.setTimeout(fail, 10000)
    signal.addEventListener('abort', fail, { once: true })
    video.onloadedmetadata = () => end(video.videoWidth > 0)
    video.onerror = fail
    video.preload = 'metadata'
    video.src = file
  })
}

/** 仅检查本页素材可读性；重试时不重新处理已成功的部分。 */
export async function checkSources(batch: Batch, signal: AbortSignal) {
  const files = batch.missing.length ? batch.missing : [...new Set(batch.plan.segments.flatMap((s) => s.clips.map((c) => c.file)))]
  const missing: string[] = []
  for (const file of files) {
    if (signal.aborted) break
    if (!(await readable(file, signal))) missing.push(file)
  }
  return missing
}
