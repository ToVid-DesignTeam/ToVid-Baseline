import { useState } from 'react'
import {
  Btn, ChevronDown, ConfirmModal, Field, History, MessageSquare, Modal, ModalBody, ModalFoot, MoreMenu, PageTitle,
  Panel, Pencil, Plus, TopBar, Trash2, WxHitBreakdown, nn, toast, useCompact,
} from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import { useKnowledge } from '../knowledge/store'
import { uid } from '../knowledge/model'
import type { Tool } from './Composer'
import Conversation from './Conversation'
import KnowledgeSetup from './KnowledgeSetup'
import type { Task } from './script'

// 和万象智作的演示项目一样，离开页面后仍可回到本次会话，账号和空间之间不共享。
const histories = new Map<string, Task[]>()
const home = 'director-workflow'
const taskPath = (id: string) => `${home}/task/${id}`
const day = (time: number) => {
  const today = new Date()
  const date = new Date(time)
  if (date.toDateString() === today.toDateString()) return '今天'
  today.setDate(today.getDate() - 1)
  return date.toDateString() === today.toDateString() ? '昨天' : date.toLocaleDateString('zh-CN')
}

function TaskModal({ task, action, close, change }: {
  task: Task; action: 'rename' | 'delete'; close: () => void; change: (task: Task | null) => void
}) {
  const [name, setName] = useState(task.title)
  if (action === 'delete') return (
    <ConfirmModal open title="删除任务？" desc={`「${task.title || '新建任务'}」的对话和脚本版本将被删除，已创建的万象智作项目不受影响。`}
      onClose={close} onConfirm={() => { change(null); toast.success('任务已删除') }} />
  )
  return (
    <Modal open label="重命名任务" width={460} onClose={close}>
      <ModalBody><Field label="任务名称" value={name} required max={40} onChange={setName} /></ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={close}>取消</Btn>
        <Btn disabled={!name.trim()} onClick={() => { change({ ...task, title: name.trim() }); close() }}>保存</Btn>
      </ModalFoot>
    </Modal>
  )
}

export default function DirectorPage() {
  const { bases, key } = useKnowledge()
  const [from, id] = useSubPath()
  const compact = useCompact()
  const [tasks, setTasks] = useState(() => histories.get(key) ?? [])
  const [fresh, setFresh] = useState(0)
  const [tool, select] = useState<Tool>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [modal, show] = useState<{ task: Task; action: 'rename' | 'delete' } | null>(null)
  const current = from === 'task' ? tasks.find(t => t.id === id) : undefined
  function commit(next: Task[]) {
    histories.set(key, next)
    setTasks(next)
  }
  function save(task: Task) {
    commit([task, ...tasks.filter(t => t.id !== task.id)].sort((a, b) => b.updated - a.updated))
    if (!current) navigate(taskPath(task.id))
  }
  function start() {
    select(null)
    setHistoryOpen(false)
    setFresh(n => n + 1)
    navigate(home)
  }
  const panel = 'min-h-0 overflow-hidden [&>div]:h-full'
  return (
    <div className="g-sec @container/director">
    <div className="g-row h-(--app-vh) min-h-120 grid-rows-[minmax(0,1fr)] py-6 @max-3xl/director:grid-rows-[auto_minmax(0,1fr)] @max-3xl/director:gap-y-2 @max-3xl/director:py-3">
      <div style={nn(5, 6, compact)} className="min-h-0 @max-3xl/director:col-span-full!">
        <Panel pad={false} className={`${panel} h-full`}>
          <div className="flex h-full flex-col px-3 pb-3 @max-3xl/director:px-2 @max-3xl/director:py-2">
            <TopBar className="mt-0! px-2 @max-3xl/director:hidden" left={<div className="flex items-center gap-2"><History size={16} /><PageTitle name="任务列表" /></div>} />
            <div className="flex flex-col gap-2 @max-3xl/director:flex-row @max-3xl/director:flex-wrap @max-3xl/director:gap-1 @max-3xl/director:[&>button]:min-h-11 @max-3xl/director:[&>button]:px-2!">
              <Btn v="ghost" className="hidden gap-1! @max-3xl/director:inline-flex" aria-expanded={historyOpen}
                aria-controls="director-history" onClick={() => { select(null); setHistoryOpen(open => !open) }}>
                <History size={16} />任务<span className="sr-only">列表</span><ChevronDown size={16} className={historyOpen ? 'rotate-180' : ''} />
              </Btn>
              <Btn v="secondary" s="sm" className="h-9! bg-surface-2! text-sm! hover:bg-surface-3!" onClick={start}><Plus size={16} />新建任务</Btn>
              <Btn v="secondary" s="sm" className="h-9! bg-surface-2! text-sm! hover:bg-surface-3!" onClick={() => {
                if (from === 'knowledge') navigate(home)
                setHistoryOpen(false)
                select('skills')
              }}><WxHitBreakdown size={16} />技能</Btn>
            </div>
            <div id="director-history" className={`flex min-h-0 flex-1 flex-col @max-3xl/director:max-h-36 ${historyOpen ? '' : '@max-3xl/director:hidden'}`}>
            {tasks.length ? (
              <div className="scroll-hover mt-3 min-h-0 flex-1 overflow-y-auto">
                {tasks.map((t, i) => (
                  <div key={t.id}>
                    {(!i || day(tasks[i - 1].updated) !== day(t.updated)) && <p className="px-2 pt-2 pb-1 text-xs font-medium text-fg-3">{day(t.updated)}</p>}
                    <div className={`group/c flex items-center rounded-sm pr-1 ${current === t ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
                      <Btn v="ghost" className={`min-w-0 flex-1 shrink! justify-start! px-2! text-sm! font-medium! hover:bg-transparent! ${current === t ? 'text-accent!' : ''}`}
                        title={t.title || '新建任务'} aria-current={current === t ? 'page' : undefined} onClick={() => { setHistoryOpen(false); select(null); navigate(taskPath(t.id)) }}>
                        <span className="truncate">{t.title || '新建任务'}</span>
                      </Btn>
                      <MoreMenu title={t.title || '新建任务'} actions={[
                        { label: '重命名', icon: <Pencil size={16} />, onSelect: () => show({ task: t, action: 'rename' }) },
                        { label: '删除任务', icon: <Trash2 size={16} />, danger: true, onSelect: () => show({ task: t, action: 'delete' }) },
                      ]} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-3 text-center">
                <span className="mb-3 grid size-12 place-items-center rounded-full bg-surface-2 text-fg-3"><MessageSquare size={20} /></span>
                <p className="text-sm font-medium text-fg-2">暂无任务</p>
                <p className="mt-1 text-xs leading-5 text-fg-3">新建的任务会保存在这里，点击即可查看</p>
              </div>
            )}
            </div>
          </div>
        </Panel>
      </div>
      <div style={nn(19, 18, compact)} className="min-h-0 @max-3xl/director:col-span-full!">
        <Panel pad={false} className={`${panel} h-full`}>
          {from === 'knowledge' ? (
            <KnowledgeSetup key={id ?? 'all'} bases={bases} initial={id} close={start}
              onStart={(title, scope) => save({ id: uid(), title, scope, updated: Date.now(), turns: [] })} />
          ) : (
            <Conversation key={current?.id ?? `${fresh}:${from}:${id}`} task={current} bases={bases}
              skill={from === 'skill' ? id : undefined} tool={tool} select={select} save={save} />
          )}
        </Panel>
      </div>
      {modal && <TaskModal {...modal} close={() => show(null)} change={t => {
        commit(t ? tasks.map(row => row.id === t.id ? t : row) : tasks.filter(row => row.id !== modal.task.id))
        if (!t && modal.task.id === current?.id) start()
      }} />}
    </div>
    </div>
  )
}
