import { useEffect, useState } from 'react'
import { AlertTriangle, Btn, CheckCircle2, Hourglass, Loader2, Panel, Plus, Sparkles } from '@/aurora-kit'
import { formatCount } from './plan'
import { hasIssue, pending, progress, type Batch } from './tasks'

export function BatchProgress({ batch }: { batch: Batch }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 300)
    return () => window.clearInterval(timer)
  }, [])
  const { percent, generated } = progress(batch, now)
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-xs text-fg-2">
        <span className="min-w-0 wrap-anywhere">已生成 <b className="num text-sm text-fg">{formatCount(generated)}</b> / <span className="num">{formatCount(batch.plan.total)}</span> 条</span>
        <span className="num text-sm font-semibold text-accent">{percent}%</span>
      </div>
      <div role="progressbar" aria-label={`${batch.title}进度`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-fg/10">
        <div className="h-full overflow-hidden rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${percent}%` }}>
          <div className="h-full w-1/3 bg-linear-to-r from-transparent via-fg/45 to-transparent motion-safe:animate-[load-indet_1.8s_linear_infinite]" />
        </div>
      </div>
    </div>
  )
}

export default function BatchStatus({ batch, onOpen, onNew }: {
  batch: Batch; onOpen: () => void; onNew: () => void
}) {
  const queued = batch.status === 'queued'
  const busy = pending(batch)
  const clips = batch.plan.segments.map((s) => s.clips[0])
  const Icon = queued ? Hourglass : busy ? Loader2 : hasIssue(batch) ? AlertTriangle : CheckCircle2
  const heading = {
    running: '正在智能混剪', queued: '已加入混剪队列', done: '智能混剪已完成',
    partial: '部分成片已完成', failed: '混剪失败', cancelled: '任务已取消',
  }[batch.status]
  const count = formatCount(batch.plan.total)
  return (
    <Panel pad={false} className="anim-fade-down @container/batch relative overflow-hidden bg-linear-to-r from-accent/15 via-accent/5 to-blue/10">
      <div className="flex flex-wrap items-center gap-5 px-6 py-5 @max-xl/batch:gap-3 @max-xl/batch:p-4">
        <div aria-hidden className="relative my-1 h-16 w-28 shrink-0 @max-xl/batch:hidden">
          {[2, 1, 0].map((i) => (
            <img key={i} alt="" src={clips[i % clips.length].poster}
              className={`absolute h-14 w-20 rounded-sm bg-surface-3 object-cover p-0.5 shadow-[var(--shadow-2)] ${['top-2 left-3', 'top-1 left-7 rotate-12', 'top-1 -rotate-12'][i]} ${busy && i ? 'motion-safe:animate-[login-drift_3s_ease-in-out_infinite_alternate]' : ''}`}
              style={{ animationDelay: `${-i * 2}s` }} />
          ))}
          <span className="absolute -right-1 -bottom-2 grid size-8 place-items-center rounded-full bg-accent text-white shadow-[var(--shadow-glow)]">
            <Sparkles size={20} className={busy ? 'motion-safe:animate-pulse' : ''} />
          </span>
        </div>
        <div className="min-w-0 flex-1 @max-xl/batch:basis-full">
          <div className="flex flex-wrap items-center gap-2" role="status">
            <Icon size={20} className={busy ? `text-accent ${queued ? '' : 'motion-safe:animate-spin'}` : hasIssue(batch) ? 'text-warning' : 'text-success'} />
            <h2 className="text-base font-bold">{heading}</h2>
            <span className="min-w-0 truncate text-[13px] text-fg-2">{batch.title}</span>
          </div>
          <p className="mt-1.5 text-[13px] leading-5 wrap-anywhere text-fg-2">
            {busy ? '处理可能需要几分钟，完成后会通知你。可在「混剪记录」查看进度和成片。'
              : hasIssue(batch) ? '部分素材无法读取，请在「混剪记录」中查看详情或重试。'
              : `已生成 ${count} 条视频，可在「混剪记录」中查看和下载。`}
          </p>
        </div>
        {batch.status === 'running' && <div className="w-1/4 max-w-80 @max-4xl/batch:order-last @max-4xl/batch:w-full @max-4xl/batch:max-w-none"><BatchProgress batch={batch} /></div>}
        <div className="flex flex-wrap gap-2">
          <Btn v="secondary" onClick={onOpen}>{busy ? '查看进度' : hasIssue(batch) ? '查看记录' : '查看成片'}</Btn>
          <Btn onClick={onNew}><Plus size={16} />继续混剪</Btn>
        </div>
      </div>
    </Panel>
  )
}
