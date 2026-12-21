import { useEffect, useState } from 'react'
import { Btn, Ring, Search, TriangleAlert } from '@/aurora-kit'
import { fmtClock } from './data'
import { queryLabel } from './discovery'
import type { SearchTask } from './SearchTasks'

function Elapsed({ started }: { started: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return <span className="num tabular-nums">{fmtClock(Math.max(0, Math.floor((now - started) / 1000)))}</span>
}

export default function SearchStatus({ task, onEdit, onRetry }: {
  task: SearchTask
  onEdit: () => void
  onRetry: () => void
}) {
  const pending = task.state === 'pending'
  const failed = task.state === 'failed'
  return (
    <section aria-label="视频检索" className="relative flex flex-col items-center justify-center px-6 pt-10 pb-32 text-center">
      <div className="anim-fade-up flex w-full max-w-xl flex-col items-center">
        <div aria-hidden className="relative mb-8 grid size-24 place-items-center rounded-full bg-surface shadow-[var(--shadow-card)]">
          {pending && (
            <>
              <span className="absolute -inset-4 rounded-full bg-accent-soft motion-safe:animate-pulse" />
              <span className="absolute inset-0 motion-reduce:[&>svg]:animate-none"><Ring size={96} stroke={4} /></span>
            </>
          )}
          {failed ? <TriangleAlert size={40} className="text-danger" /> : <Search size={40} className="text-accent" />}
        </div>
        <div role="status" className="w-full">
          <div role="heading" aria-level={1} className="text-2xl font-bold tracking-tight break-words">
            {pending ? '正在检索' : failed ? '检索失败' : '未找到相关视频'}
            {pending && <span className="text-accent">「{queryLabel(task)}」</span>}
          </div>
          <p className="mt-3 text-sm leading-6 break-words text-fg-2">
            {pending ? '检索完成后将自动显示结果' : failed
              ? `暂时无法检索「${queryLabel(task)}」，请检查网络后重试。`
              : `没有符合当前条件的「${queryLabel(task)}」视频，试试放宽筛选条件或更换关键词。`}
          </p>
        </div>
        {pending && (
          <p role="timer" className="mt-2 text-sm text-fg-2">已用时 <Elapsed started={task.started} /></p>
        )}
        <div className="mt-8 flex items-center gap-3">
          {failed && <Btn onClick={onRetry}>重新检索</Btn>}
          <Btn v={pending || failed ? 'secondary' : 'primary'} onClick={onEdit}>
            {pending ? '取消检索' : '修改检索条件'}
          </Btn>
        </div>
      </div>
    </section>
  )
}
