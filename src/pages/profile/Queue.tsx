import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Btn, Clock, ConfirmModal, G, MediaBlank, MoreMenu, Panel, UnderlineTabs, WxBatchReplicate, WxBean, WxCancel, WxDigitalHuman, WxHitBreakdown, WxRestart, WxSliceFission, WxVideoGen, toast, useCompact } from '@/aurora-kit'
import { StatusText, fmtTime, type StatusTone } from './parts'
import { STATUS_NAME, TASK_KINDS, cancel, moveToEdge, reorder, restart, tick, useQueue, type QueueTask, type TaskKind, type TaskStatus } from './queueStore'

const KIND_ICON: Record<TaskKind, ReactNode> = {
  视频生成: <WxVideoGen size={16} />,
  视频拆解: <WxHitBreakdown size={16} />,
  爆款复刻: <WxBatchReplicate size={16} />,
  切片裂变: <WxSliceFission size={16} />,
  数字人: <WxDigitalHuman size={16} />,
}
const STATUS_TONE: Record<TaskStatus, StatusTone> = { waiting: 'muted', running: 'accent', done: 'success', failed: 'danger' }
const sq = '!w-8 !px-0'

/**
 * 任务队列：各功能提交的生成 / 拆解等任务统一排队，最多同时进行 MAX_RUNNING（2）个，其余按队列顺序依次开始。
 * 下划线选项卡按来源功能分类；排序支持上移 / 下移、置顶 / 置底，以及拖动手柄快速拖动（手柄聚焦时可用 ↑ / ↓ 键）。
 */
export default function QueueSection() {
  const compact = useCompact()
  const list = useQueue()
  const [tab, setTab] = useState(0)
  const [armed, setArmed] = useState<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<{ id: string; after: boolean } | null>(null)
  const [canceling, setCanceling] = useState<QueueTask | null>(null)

  useEffect(() => {
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])

  const kind = tab === 0 ? null : TASK_KINDS[tab - 1]
  const shown = useMemo(() => (kind ? list.filter((t) => t.kind === kind) : list), [list, kind])
  const waitingOrder = list.filter((t) => t.status === 'waiting').map((t) => t.id)
  const tabs = ['全部', ...TASK_KINDS].map((k, i) => `${k} ${i === 0 ? list.length : list.filter((t) => t.kind === k).length}`)

  /** 在当前分类内与相邻任务交换位置 */
  const step = (t: QueueTask, dir: -1 | 1) => {
    const i = shown.findIndex((x) => x.id === t.id)
    const n = shown[i + dir]
    if (n) reorder(t.id, n.id, dir === 1)
  }
  const endDrag = () => {
    setArmed(null)
    setDragId(null)
    setOver(null)
  }
  const onRestart = (t: QueueTask) => {
    restart(t.id)
    toast.success(t.status === 'running' ? `「${t.name}」已从头开始` : `「${t.name}」已重新加入队列`)
  }

  return (
    <>
      <div className="border-b border-line">
        <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
      </div>
      <Panel pad={false}>
        {shown.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-fg-3">该分类暂无任务</div>
        ) : (
          <ul aria-label="任务列表" onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}>
            {shown.map((t, i) => {
              const running = t.status === 'running'
              const pos = waitingOrder.indexOf(t.id) + 1
              return (
                <li
                  key={t.id}
                  draggable={armed === t.id}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', t.id)
                    setDragId(t.id)
                  }}
                  onDragOver={(e) => {
                    if (!dragId) return
                    e.preventDefault()
                    const r = e.currentTarget.getBoundingClientRect()
                    const after = e.clientY > r.top + r.height / 2
                    if (over?.id !== t.id || over.after !== after) setOver({ id: t.id, after })
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (dragId && over) reorder(dragId, over.id, over.after)
                    endDrag()
                  }}
                  onDragEnd={endDrag}
                  className={`relative flex items-center gap-3 px-3 py-3 transition-[background-color,opacity] duration-150 hover:bg-surface-2 ${i > 0 ? 'border-t border-line' : ''} ${dragId === t.id ? 'opacity-40' : ''}`}
                >
                  {over?.id === t.id && dragId !== t.id && <span aria-hidden className={`pointer-events-none absolute inset-x-3 z-[1] h-0.5 rounded-full bg-accent ${over.after ? '-bottom-px' : '-top-px'}`} />}
                  <button
                    type="button"
                    aria-label={`拖动排序：${t.name}（可用上下方向键移动）`}
                    title="拖动排序"
                    onPointerDown={() => setArmed(t.id)}
                    onPointerUp={() => !dragId && setArmed(null)}
                    onKeyDown={(e) => {
                      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                      e.preventDefault()
                      step(t, e.key === 'ArrowUp' ? -1 : 1)
                    }}
                    className="grid h-10 w-6 shrink-0 cursor-grab place-items-center rounded-xs text-fg-3 transition-colors outline-none hover:bg-surface-3 hover:text-fg focus-visible:ring-4 focus-visible:ring-accent/25 active:cursor-grabbing"
                  >
                    <G n="drag" size={16} />
                  </button>
                  <span className="num w-5 shrink-0 text-center text-[12px] text-fg-3">{list.indexOf(t) + 1}</span>

                  <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-sm bg-surface-2">
                    {t.thumb ? <img src={t.thumb} alt="" draggable={false} className="size-full object-cover object-left" /> : <MediaBlank size={24} />}
                    <span className="absolute bottom-1 left-1 grid size-6 place-items-center rounded-xs bg-black/55 text-white" title={t.kind}>
                      <span className="grid scale-75 place-items-center">{KIND_ICON[t.kind]}</span>
                    </span>
                    {running && (
                      <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-black/40">
                        <span className="block h-full bg-accent transition-[width] duration-700 ease-linear" style={{ width: `${t.progress}%` }} />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-fg" title={t.name}>
                      {t.name}
                    </div>
                    <div className="mt-1 flex min-w-0 items-center gap-x-2 text-[12px] whitespace-nowrap text-fg-3">
                      <span className="flex items-center gap-1 text-fg-2">
                        <span className="grid size-4 scale-75 place-items-center">{KIND_ICON[t.kind]}</span>
                        {t.kind}
                      </span>
                      <span aria-hidden className="h-2.5 w-px bg-line-2" />
                      <span className="num">{fmtTime(t.createdAt)}</span>
                      {!compact && (
                        <>
                          <span aria-hidden className="h-2.5 w-px bg-line-2" />
                          <span className="flex items-center gap-1" title="预计消耗影豆">
                            <WxBean size={16} className="scale-75" />
                            <span className="num">{t.cost}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="w-40 shrink-0" aria-live="polite">
                    <div className="flex items-center justify-between gap-2">
                      <StatusText tone={STATUS_TONE[t.status]} icon={t.status === 'waiting' ? <Clock size={16} /> : undefined}>
                        {STATUS_NAME[t.status]}
                      </StatusText>
                      {running && <span className="num text-[12px] text-fg-2">{Math.floor(t.progress)}%</span>}
                      {t.status === 'waiting' && <span className="text-[12px] text-fg-3">排队第 {pos} 位</span>}
                    </div>
                    {running && (
                      <div role="progressbar" aria-label={`${t.name}进度`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(t.progress)} className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
                        <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-linear" style={{ width: `${t.progress}%` }} />
                      </div>
                    )}
                    {t.status === 'failed' && (
                      <p className="mt-1 truncate text-[12px] text-fg-3" title={t.error}>
                        {t.error}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <Btn v="ghost" s="sm" className={sq} aria-label="上移" title="上移" disabled={i === 0} onClick={() => step(t, -1)}>
                      <ArrowUp size={16} />
                    </Btn>
                    <Btn v="ghost" s="sm" className={sq} aria-label="下移" title="下移" disabled={i === shown.length - 1} onClick={() => step(t, 1)}>
                      <ArrowDown size={16} />
                    </Btn>
                    <Btn v="ghost" s="sm" className={sq} aria-label="重新开始" title="重新开始" disabled={t.status === 'waiting'} onClick={() => onRestart(t)}>
                      <WxRestart size={16} />
                    </Btn>
                    <Btn v="ghost" s="sm" className={`${sq} hover:!bg-danger/15 hover:!text-danger`} aria-label="取消任务" title={t.status === 'done' ? '已完成的任务无需取消' : '取消任务'} disabled={t.status === 'done'} onClick={() => setCanceling(t)}>
                      <WxCancel size={16} />
                    </Btn>
                    <MoreMenu
                      title={t.name}
                      actions={[
                        { label: '置顶', icon: <ArrowUp size={16} />, onSelect: () => moveToEdge(t.id, 'top') },
                        { label: '置底', icon: <ArrowDown size={16} />, onSelect: () => moveToEdge(t.id, 'bottom') },
                      ]}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      <ConfirmModal
        open={!!canceling}
        onClose={() => setCanceling(null)}
        title="取消该任务？"
        desc={canceling ? (canceling.status === 'failed' ? `「${canceling.name}」将移出队列。` : `「${canceling.name}」将停止并移出队列，预扣的 ${canceling.cost} 影豆将退回账户。`) : undefined}
        confirm="取消任务"
        cancel="保留"
        onConfirm={() => {
          if (!canceling) return
          cancel(canceling.id)
          toast.success('任务已取消')
        }}
      />
    </>
  )
}
