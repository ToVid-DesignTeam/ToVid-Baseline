import { useEffect, useState } from 'react'
import {
  Btn, ConfirmModal, Drawer, Film, History as HistoryIcon, Loader2, ModalBody, Play, RotateCcw,
  Tag, TitleHead, Trash2, UnderlineTabs, X,
} from '@/aurora-kit'
import { BatchProgress } from './BatchStatus'
import { formatCount } from './plan'
import { hasIssue, pending, type Batch } from './tasks'

const states = {
  running: ['混剪中', 'accent'], queued: ['排队中', 'neutral'], done: ['已完成', 'success'],
  partial: ['部分完成', 'warning'], failed: ['混剪失败', 'danger'], cancelled: ['已取消', 'neutral'],
} as const

function dateLabel(time: number) {
  const date = new Date(time)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return '今天'
  today.setDate(today.getDate() - 1)
  return date.toDateString() === today.toDateString() ? '昨天' : date.toLocaleDateString('zh-CN')
}

type Props = {
  open: boolean
  batches: Batch[]
  onClose: () => void
  onView: (batch: Batch) => void
  onReuse: (batch: Batch) => void
  onManage: (batch: Batch, action: 'cancel' | 'delete' | 'retry') => void
  viewing: boolean
  draft: boolean
}

export default function History({ open, batches, onClose, onView, onReuse, onManage, viewing, draft }: Props) {
  const [filter, setFilter] = useState(0)
  const [request, setRequest] = useState<{ id: number; action: 'cancel' | 'delete' | 'reuse' } | null>(null)
  const target = batches.find((b) => b.id === request?.id)
  useEffect(() => { if (open) setFilter(0) }, [open])
  useEffect(() => {
    if (request?.action === 'cancel' && target && !pending(target)) setRequest(null)
  }, [request, target])
  const groups = [batches, batches.filter(pending), batches.filter((b) => b.status === 'done'), batches.filter(hasIssue)]
  const labels = ['全部', '进行中', '已完成', '异常']
  const visible = groups[filter]
  const prompt = request && {
    cancel: ['取消混剪任务？', '取消后将停止本次处理，仍可沿用该任务的配置重新混剪。', '取消任务'],
    delete: ['删除混剪记录？', '删除后将无法再查看该批次的成片，不影响已下载的视频和当前编排。', '删除记录'],
    reuse: ['沿用此任务的配置？', '将替换正在编辑的片段、素材和时长设置，已提交的任务不会受到影响。', '替换并编辑'],
  }[request.action]
  return (
    <Drawer open={open} side="right" width={504} label="混剪记录" onClose={() => { if (!request && !viewing) onClose() }}>
      <TitleHead title="混剪记录" right={<Btn v="ghost" s="sm" className="w-8" aria-label="关闭混剪记录" onClick={onClose}><X size={20} /></Btn>} />
      <div className="mt-4 shrink-0 overflow-x-auto border-b border-line px-6">
        <UnderlineTabs tabs={labels.map((s, i) => `${s} ${groups[i].length}`)} value={filter} onChange={setFilter} />
      </div>
      <ModalBody key={filter} className="@container/history">
        {!visible.length && (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
            <span className="grid size-16 place-items-center rounded-lg bg-accent-soft text-accent"><HistoryIcon size={32} /></span>
            <p className="text-sm font-semibold">{filter ? `暂无${labels[filter]}的任务` : '还没有混剪记录'}</p>
            {filter === 0 && <p className="text-[13px] text-fg-2">点击「开始混剪」后，可在这里查看进度和成片。</p>}
            <Btn v="secondary" s="sm" onClick={filter ? () => setFilter(0) : onClose}>{filter ? '查看全部' : '返回编排'}</Btn>
          </div>
        )}
        {visible.map((batch, i) => {
          const [label, tone] = states[batch.status]
          const { segments, total } = batch.plan
          const busy = pending(batch)
          const day = dateLabel(batch.created)
          const failed = total - (batch.result?.total ?? 0n)
          const time = new Date(batch.created).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })
          const reuse = () => draft ? setRequest({ id: batch.id, action: 'reuse' }) : onReuse(batch)
          return (
            <div key={batch.id}>
              {(!i || day !== dateLabel(visible[i - 1].created)) && <h3 className="mb-3 text-[13px] font-medium text-fg-2">{day}</h3>}
              <article className="mb-3 rounded-md bg-surface-2 p-4">
                <div className="flex items-center gap-3">
                  <img src={segments[0].clips[0].poster} alt="" className="h-16 w-24 shrink-0 rounded-sm object-cover @max-xs/history:hidden" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="truncate text-sm font-semibold" title={batch.title}>{batch.title}</h4>
                      <div className="shrink-0">
                        <Tag tone={tone}>{batch.status === 'running' && <Loader2 size={16} className="motion-safe:animate-spin" />}<span className="text-xs font-medium">{label}</span></Tag>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-fg-2">{segments.length} 个片段 · {segments.reduce((n, s) => n + s.clips.length, 0)} 个素材</p>
                    <p className="mt-1 text-xs text-fg-2"><span className="num">{time}</span> 提交</p>
                  </div>
                </div>
                <div className="mt-4 text-[13px] leading-5 wrap-anywhere">
                  {batch.status === 'running' ? <BatchProgress batch={batch} />
                    : batch.status === 'queued' ? <span className="text-fg-2">正在等待前面的任务完成，预计生成 {formatCount(total)} 条视频</span>
                    : hasIssue(batch) ? <p className={batch.result ? 'text-warning' : 'text-danger'}>
                      {batch.result && `已完成 ${formatCount(batch.result.total)} 条。`}{batch.missing.length} 个素材无法读取，{formatCount(failed)} 条生成失败。请重试或更换素材。
                    </p>
                    : batch.status === 'done' && <div className="flex items-center gap-1.5"><Film size={16} className="text-fg-2" />已生成 <b className="num text-base">{formatCount(total)}</b> 条视频</div>}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  {!busy && <Btn v="ghost" s="sm" className="mr-auto w-8 hover:text-danger!" title="删除记录" aria-label={`删除${batch.title}`} onClick={() => setRequest({ id: batch.id, action: 'delete' })}><Trash2 size={16} /></Btn>}
                  <Btn v="secondary" s="sm" onClick={reuse}>{busy || hasIssue(batch) ? '沿用配置' : '再次混剪'}</Btn>
                  {busy && <Btn v="ghost" s="sm" onClick={() => setRequest({ id: batch.id, action: 'cancel' })}>取消任务</Btn>}
                  {hasIssue(batch) && <Btn s="sm" v={batch.result ? 'secondary' : 'primary'} onClick={() => onManage(batch, 'retry')}><RotateCcw size={16} />{batch.result ? '重试失败部分' : '重新混剪'}</Btn>}
                  {!busy && batch.result && <Btn s="sm" onClick={() => onView(batch)}><Play size={16} />查看成片</Btn>}
                </div>
              </article>
            </div>
          )
        })}
      </ModalBody>
      <p className="shrink-0 px-6 py-4 text-xs leading-5 text-fg-2">当前为模拟任务，仅在本页运行。离开或刷新前请下载需要的成片。</p>
      {target && request && prompt && <ConfirmModal open onClose={() => setRequest(null)}
        title={prompt[0]} desc={prompt[1]} confirm={prompt[2]} cancel={request.action === 'cancel' ? '继续处理' : '返回'}
        tone={request.action === 'reuse' ? 'info' : 'danger'}
        onConfirm={() => {
          if (request.action === 'reuse') onReuse(target)
          else onManage(target, request.action)
        }} />}
    </Drawer>
  )
}
