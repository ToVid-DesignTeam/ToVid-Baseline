import { useCallback, useEffect, useRef, useState } from 'react'
import { dismiss, notify, toast } from '@/aurora-kit'
import { formatCount, type Plan } from './plan'
import { advance, checkSources, createBatch, finish, hasIssue, pending, type Batch } from './tasks'

export default function useBatches(onOpen: (batch: Batch) => void, canNotify: boolean) {
  const [batches, setBatches] = useState<Batch[]>([])
  const [submitting, setSubmitting] = useState(false)
  const seq = useRef(0)
  const request = useRef<number | null>(null)
  const notices = useRef(new Map<number, number>())
  const active = batches.find((b) => b.status === 'running')

  const markRead = useCallback((id?: number) => {
    for (const [key, notice] of notices.current) {
      if (id !== undefined && id !== key) continue
      dismiss(notice)
      notices.current.delete(key)
    }
    setBatches((list) => list.map((b) => b.unread && (id === undefined || id === b.id) ? { ...b, unread: false } : b))
  }, [])

  useEffect(() => {
    const ids = notices.current
    return () => {
      if (request.current !== null) window.clearTimeout(request.current)
      ids.forEach((id) => dismiss(id))
      ids.clear()
    }
  }, [])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const sources = checkSources(active, controller.signal)
    const timer = window.setTimeout(async () => {
      const missing = await sources
      if (controller.signal.aborted) return
      const completed = finish(active, missing)
      const now = Date.now()
      setBatches((list) => advance(list.map((b) => b === active ? completed : b), now))
    }, active.started + active.duration - Date.now())
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [active])

  useEffect(() => {
    if (!canNotify) return
    for (const batch of batches) {
      if (!batch.unread || notices.current.has(batch.id)) continue
      const issue = hasIssue(batch)
      const count = formatCount(batch.result?.total ?? 0n)
      const notice = notify({
        title: issue ? (batch.result ? '智能混剪部分完成' : '智能混剪失败') : '智能混剪已完成',
        tone: issue ? (batch.result ? 'warning' : 'error') : 'success',
        desc: `「${batch.title}」${batch.result ? `已生成 ${count} 条视频` : '无法读取素材，请检查后重试'}`,
        action: {
          label: batch.result ? '查看成片' : '查看记录',
          onClick: () => { markRead(batch.id); onOpen(batch) },
        },
      })
      notices.current.set(batch.id, notice)
    }
  }, [batches, canNotify, markRead, onOpen])

  const submit = (plan: Plan, limit: number, onAccepted: () => void) => {
    if (!plan.total || request.current !== null || batches.some((b) => b.plan === plan && pending(b))) return
    setSubmitting(true)
    request.current = window.setTimeout(() => {
      request.current = null
      setSubmitting(false)
      const now = Date.now()
      const batch = createBatch(++seq.current, plan, limit, now)
      setBatches((list) => advance([batch, ...list], now))
      onAccepted()
    }, 850)
  }

  const manage = (batch: Batch, action: 'cancel' | 'delete' | 'retry') => {
    markRead(batch.id)
    const now = Date.now()
    setBatches((list) => {
      const b = list.find((item) => item.id === batch.id)
      if (!b) return list
      const rest = list.filter((item) => item !== b)
      if (action === 'delete' && !pending(b)) return rest
      if (action === 'retry' && hasIssue(b)) return advance([{ ...b, status: 'queued', created: now }, ...rest], now)
      if (action === 'cancel' && pending(b)) return advance(list.map((item) => item === b ? { ...b, status: 'cancelled' } : item), now)
      return list
    })
    if (action === 'retry') toast.info('已提交重试任务')
  }
  return { batches, submitting, submit, manage, markRead }
}
