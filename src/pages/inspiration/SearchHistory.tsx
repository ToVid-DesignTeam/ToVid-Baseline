import { useEffect, useState } from 'react'
import {
  ArrowRight, Btn, CheckCircle2, ConfirmModal, History, RefreshCw, Ring, Search,
  Tag, TriangleAlert, X,
} from '@/aurora-kit'
import { fmtClock } from './data'
import { useSearchTasks, type SearchTask } from './SearchTasks'

function Waiting({ started }: { started: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.floor((now - started) / 1000))
  return (
    <span>
      已等待 <span className="num">{fmtClock(seconds)}</span>
      {seconds >= 1200 ? ' · 耗时比平时久，仍在检索中' : ' · 可能需要十几分钟'}
      ，可离开此页，完成后会通知你
    </span>
  )
}

type Props = {
  tasks: SearchTask[]
  onView: (task: SearchTask) => void
  onEdit: (keyword: string) => void
  onBrowse: () => void
}

export default function SearchHistory({ tasks, onView, onEdit, onBrowse }: Props) {
  const { remove, start } = useSearchTasks()
  const [target, setTarget] = useState<string>()
  const removing = tasks.find(t => `${t.id}:${t.state}` === target)
  const cancel = removing?.state === 'pending'
  const [expanded, setExpanded] = useState(false)
  if (!tasks.length) return null
  return (
    <section className="anim-fade-up rounded-lg bg-surface px-5" aria-label="抖音检索记录">
      <div className="flex items-center gap-2 pt-4 pb-1 text-sm font-semibold">
        <History size={16} className="text-fg-2" />抖音检索记录
        <span className="num text-fg-3">{tasks.length}</span>
        {tasks.length > 3 && (
          <Btn className="ml-auto" s="sm" v="ghost" onClick={() => setExpanded(!expanded)}>{expanded ? '收起' : '查看全部'}</Btn>
        )}
      </div>
      <div className="divide-y divide-line">
        {(expanded ? tasks : tasks.slice(0, 3)).map(task => {
          const { state, keyword, started, id } = task
          const pending = state === 'pending'
          const ready = state === 'ready'
          const failed = state === 'failed'
          const date = new Date(started).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
          return (
            <div key={id} className="flex flex-wrap items-center gap-3 py-4">
              <div className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-2">
                {pending ? <Ring size={20} /> : ready ? <CheckCircle2 size={20} className="text-success" /> :
                  failed ? <TriangleAlert size={20} className="text-danger" /> : <Search size={20} className="text-fg-3" />}
              </div>
              <div className="min-w-0 flex-1 basis-60">
                <div className="flex items-center gap-2 text-sm">
                  <span className="truncate font-semibold" title={keyword}>{keyword}</span>
                  <Tag tone={pending ? 'accent' : ready ? 'success' : failed ? 'danger' : 'neutral'}>
                    {pending ? '检索中' : ready ? `${task.ids.length} 个视频` : failed ? '检索失败' : '无结果'}
                  </Tag>
                  <span className="num shrink-0 text-xs text-fg-3">{date}</span>
                </div>
                <div className="mt-1 text-xs leading-5 text-fg-2">
                  {pending ? <Waiting started={started} /> : ready ? '检索完成，可预览视频并设置订阅。' :
                    failed ? '网络连接异常，请检查网络后重试。' : '未找到相关抖音视频，试试更短或更宽泛的关键词。'}
                </div>
              </div>
              <div className="ml-auto flex items-center gap-2">
                {pending ? (
                  <>
                    <Btn s="sm" v="ghost" onClick={() => setTarget(`${id}:${state}`)}>取消检索</Btn>
                    <Btn s="sm" v="secondary" onClick={onBrowse}>先看推荐<ArrowRight size={16} /></Btn>
                  </>
                ) : (
                  <>
                    {ready ? <Btn s="sm" v={task.seen ? 'secondary' : 'primary'} onClick={() => onView(task)}>查看结果<ArrowRight size={16} /></Btn> :
                      failed ? <Btn s="sm" v="secondary" onClick={() => start(keyword)}><RefreshCw size={16} />重试</Btn> :
                        <Btn s="sm" v="secondary" onClick={() => onEdit(keyword)}>修改关键词</Btn>}
                    <Btn v="ghost" s="sm" className="w-8 px-0!" aria-label={`移除「${keyword}」检索记录`} onClick={() => setTarget(`${id}:${state}`)}><X size={16} /></Btn>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {removing && (
        <ConfirmModal
          open
          title={cancel ? '取消检索？' : '移除检索记录？'}
          desc={cancel ? `将停止检索「${removing.keyword}」，不再接收本次结果。` : `移除「${removing.keyword}」的检索结果，不影响已创建的订阅。`}
          confirm={cancel ? '取消检索' : '移除记录'} cancel={cancel ? '继续检索' : '保留记录'}
          onClose={() => setTarget(undefined)}
          onConfirm={() => { remove(removing.id); setTarget(undefined) }}
        />
      )}
    </section>
  )
}
