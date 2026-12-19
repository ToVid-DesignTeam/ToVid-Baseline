import { useEffect, useState } from 'react'
import {
  ArrowRight, Btn, CheckCircle2, ConfirmModal, Drawer, Field, History, ModalBody,
  RefreshCw, Ring, Search, Tag, TitleHead, TriangleAlert, X, useGrid,
} from '@/aurora-kit'
import { fmtClock } from './data'
import { normalize, queryLabel, type SearchQuery } from './discovery'
import { useSearchTasks, type SearchTask } from './SearchTasks'

export function Elapsed({ started }: { started: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.floor((now - started) / 1000))
  return <span className="num">{fmtClock(seconds)}</span>
}

type Props = {
  open: boolean
  onClose: () => void
  onView: (task: SearchTask) => void
  onEdit: (query: SearchQuery) => void
  onBrowse: () => void
}

export default function SearchHistory({ open, onClose, onView, onEdit, onBrowse }: Props) {
  const { tasks, remove, start, markSeen } = useSearchTasks()
  const { W } = useGrid()
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState<string>()
  const removing = tasks.find(t => `${t.id}:${t.state}` === target)
  const cancel = removing?.state === 'pending'
  const term = normalize(query)
  const matches = term ? tasks.filter(t => normalize(t.keyword).includes(term)) : tasks
  const pending = matches.filter(t => t.state === 'pending')
  const past = matches.filter(t => t.state !== 'pending')

  useEffect(() => {
    if (!open) {
      setTarget(undefined)
      setQuery('')
      return
    }
    // 结果需实际打开才算已读；无结果和失败的详情直接展示在面板中。
    for (const task of tasks) {
      if (!task.seen && (task.state === 'failed' || task.state === 'empty') && normalize(task.keyword).includes(term)) {
        markSeen(task.id)
      }
    }
  }, [open, tasks, term, markSeen])

  return (
    <>
      <Drawer open={open} side={W < 560 ? 'bottom' : 'right'} width={500} label="检索记录" onClose={() => {
        if (!removing) onClose()
      }}>
        <TitleHead title={`检索记录${tasks.length ? ` (${tasks.length})` : ''}`} right={
          <Btn autoFocus v="ghost" s="sm" className="w-8 px-0!" aria-label="关闭检索记录" onClick={onClose}><X size={20} /></Btn>
        } />
        {(tasks.length > 5 || query) && (
          <div className="px-6 pt-4">
            <Field layout="icon" icon="search" placeholder="搜索检索关键词" value={query} onChange={setQuery} autoComplete="off"
              suffix={query && <Btn v="ghost" s="sm" className="w-8 px-0!" aria-label="清空筛选" onClick={() => setQuery('')}><X size={16} /></Btn>}
            />
          </div>
        )}
        <ModalBody>
          {!matches.length && (
            <div className="flex flex-col items-center gap-2 py-16 text-center" role="status">
              <div className="mb-2 grid size-14 place-items-center rounded-full bg-surface-2 text-fg-3">
                {term ? <Search size={24} /> : <History size={24} />}
              </div>
              <p className="text-sm font-semibold">{term ? '没有匹配的记录' : '暂无检索记录'}</p>
              <p className="text-xs text-fg-2">{term ? '试试其他关键词' : '检索视频后，可以在这里查看进度和结果。'}</p>
            </div>
          )}
          {pending.length > 0 && (
            <div className="mb-5 rounded-md bg-accent-soft p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-accent">
                <Ring size={16} />检索中 ({pending.length})
                <Btn s="sm" v="ghost" className="ml-auto gap-1! px-1! text-accent!" onClick={onBrowse}>先看推荐<ArrowRight size={16} /></Btn>
              </div>
              <p className="text-xs leading-5 text-fg-2">可以离开此页，检索完成后会通知你。</p>
              <div className="divide-y divide-line">
                {pending.map(task => (
                  <div key={task.id} className="flex items-center gap-3 pt-3 not-last:pb-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" title={queryLabel(task)}>{queryLabel(task)}</p>
                      <p className="mt-1 text-xs text-fg-2">已等待 <Elapsed started={task.started} /></p>
                    </div>
                    <Btn s="sm" v="ghost" onClick={() => setTarget(`${task.id}:pending`)}>取消检索</Btn>
                  </div>
                ))}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div className="divide-y divide-line">
              <p className="pb-3 text-xs font-semibold text-fg-2">{term ? '匹配记录' : '最近检索'}</p>
              {past.map(task => {
                const { state, started, id } = task
                const label = queryLabel(task)
                const ready = state === 'ready'
                const failed = state === 'failed'
                const date = new Date(started).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
                return (
                  <div key={id} className="flex flex-wrap items-center gap-3 py-4">
                    <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-sm bg-surface-2">
                        {ready ? <CheckCircle2 size={20} className="text-success" /> :
                          failed ? <TriangleAlert size={20} className="text-danger" /> : <Search size={20} className="text-fg-3" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold" title={label}>{label}</span>
                          {ready && !task.seen && <Tag tone="accent">未读</Tag>}
                        </div>
                        <p className="mt-1 text-xs text-fg-2">
                          <span className="num">{date}</span> · {ready ? `${task.ids.length} 个视频` : failed ? '网络异常' : '暂无相关视频'}
                        </p>
                      </div>
                    </div>
                    <div className="ml-auto flex items-center gap-1">
                      {ready ? <Btn s="sm" v={task.seen ? 'secondary' : 'primary'} onClick={() => onView(task)}>查看结果<ArrowRight size={16} /></Btn> :
                        failed ? <Btn s="sm" v="secondary" onClick={() => start(task)}><RefreshCw size={16} />重试</Btn> :
                          <Btn s="sm" v="secondary" onClick={() => onEdit(task)}>修改关键词</Btn>}
                      <Btn v="ghost" s="sm" className="w-8 px-0! hover:text-danger!" title="移除记录" aria-label={`移除「${label}」检索记录`} onClick={() => setTarget(`${id}:${state}`)}><X size={16} /></Btn>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ModalBody>
      </Drawer>
      {removing && (
        <ConfirmModal
          open
          title={cancel ? '取消检索？' : '移除检索记录？'}
          desc={cancel ? `将停止检索「${queryLabel(removing)}」，不再接收本次结果。` : `移除「${queryLabel(removing)}」的检索结果，不影响已创建的订阅。`}
          confirm={cancel ? '取消检索' : '移除记录'} cancel={cancel ? '继续检索' : '保留记录'}
          onClose={() => setTarget(undefined)}
          onConfirm={() => { remove(removing.id); setTarget(undefined) }}
        />
      )}
    </>
  )
}
