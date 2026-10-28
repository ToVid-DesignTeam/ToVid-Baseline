import { useEffect, useRef, useState } from 'react'
import { Btn, ConfirmModal, Loader2, MessageSquare, MoreMenu, PanelLeft, Pin, Plus, Trash2, WxHistory, WxRename, toast, type CardAction } from '@/aurora-kit'
import { groupChats, removeChat, renameChat, togglePin, type Chat } from './store'

const iconBtn = 'grid size-8 shrink-0 place-items-center rounded-sm text-fg-2 transition-colors duration-200 hover:bg-surface-2 hover:text-fg'

/**
 * 左侧历史对话栏（.ai-history）：与 AI 对话产品一致，每个对话是一个独立任务，可包含多轮生成。
 * 标题行右侧折叠 / 展开；「开启新对话」创建空白对话；列表按 置顶 / 今天 / 昨天 / 七天内 / 更早 分组，悬浮节点显示更多操作。
 */
export function HistoryRail({ chats, active, onPick, onNew }: { chats: Chat[]; active: string | null; onPick: (id: string) => void; onNew: () => void }) {
  const [folded, setFolded] = useState(false)
  const [deleting, setDeleting] = useState<Chat | null>(null)
  const groups = groupChats(chats)
  // 列表中只显示有内容的对话；当前选中的空白新对话也显示，便于确认位置
  const shown = groups.map((g) => ({ ...g, items: g.items.filter((c) => c.tasks.length || c.id === active) })).filter((g) => g.items.length)

  return (
    <aside aria-label="历史对话" className={`ai-history flex shrink-0 flex-col overflow-hidden rounded-lg bg-surface transition-[width] duration-300 ease-[var(--ease-ui8)] ${folded ? 'w-14' : 'w-[264px]'}`}>
      {folded ? (
        <div className="anim-fade-up flex flex-col items-center gap-2 py-3">
          <button onClick={() => setFolded(false)} aria-label="展开历史对话" title="展开历史对话" aria-expanded={false} className={iconBtn}>
            <PanelLeft size={16} />
          </button>
          <button onClick={onNew} aria-label="开启新对话" title="开启新对话" className={`${iconBtn} bg-accent-soft text-accent hover:bg-accent/20 hover:text-accent`}>
            <Plus size={16} />
          </button>
        </div>
      ) : (
        <>
          <header className="flex h-[52px] shrink-0 items-center gap-2 pr-2.5 pl-4">
            <h2 className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-semibold text-fg">
              <WxHistory size={16} className="text-fg-2" />
              历史对话
            </h2>
            <button onClick={() => setFolded(true)} aria-label="收起历史对话" title="收起历史对话" aria-expanded className={iconBtn}>
              <PanelLeft size={16} />
            </button>
          </header>
          <div className="shrink-0 px-3 pb-3">
            <Btn v="secondary" s="sm" onClick={onNew} className="w-full gap-1.5">
              <Plus size={16} />
              开启新对话
            </Btn>
          </div>

          {shown.length ? (
            <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-2 pb-2">
              {shown.map((g) => (
                <section key={g.label} aria-label={g.label} className="mb-3 last:mb-0">
                  <h3 className="px-2.5 pt-1 pb-1.5 text-[11px] font-medium text-fg-3">{g.label}</h3>
                  <ul className="space-y-0.5">
                    {g.items.map((c) => (
                      <ChatRow key={c.id} c={c} on={c.id === active} onPick={() => onPick(c.id)} onDelete={() => setDeleting(c)} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-fg-3">
                <MessageSquare size={20} />
              </span>
              <p className="mt-3 text-[13px] text-fg-2">暂无历史对话</p>
              <p className="mt-1 text-[12px] leading-relaxed text-fg-3">每个对话都会保存在这里，点击即可继续创作</p>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="删除对话？"
        desc={`「${deleting?.title ?? ''}」及其中的全部生成记录将被删除，此操作无法撤销。`}
        confirm="删除"
        onConfirm={() => {
          removeChat(deleting!.id)
          toast.success('已删除对话')
        }}
      />
    </aside>
  )
}

const ico = (I: typeof Pin) => <I size={16} className="text-fg-3" />

/** 对话节点：单击切换；悬浮时右侧滑入更多操作（置顶 / 重命名 / 删除）；重命名为行内编辑 */
function ChatRow({ c, on, onPick, onDelete }: { c: Chat; on: boolean; onPick: () => void; onDelete: () => void }) {
  const [renaming, setRenaming] = useState(false)
  const running = c.tasks.some((t) => t.status === 'running')
  const actions: CardAction[] = [
    { label: c.pinnedAt ? '取消置顶' : '置顶', icon: ico(Pin), group: 'a', onSelect: () => (togglePin(c.id), toast.success(c.pinnedAt ? '已取消置顶' : '已置顶')) },
    { label: '重命名', icon: ico(WxRename), group: 'a', onSelect: () => setRenaming(true) },
    { label: '删除', icon: <Trash2 size={16} />, danger: true, group: 'b', onSelect: onDelete },
  ]
  return (
    <li className={`group/c anim-fade-up flex h-9 items-center gap-1 rounded-sm pr-1 transition-colors duration-200 ${on ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
      {renaming ? (
        <div className="min-w-0 flex-1 pl-2.5">
          <InlineName value={c.title} onDone={(v) => (setRenaming(false), v && v !== c.title && (renameChat(c.id, v), toast.success('已重命名')))} />
        </div>
      ) : (
        <button onClick={onPick} aria-current={on || undefined} title={c.title} className={`flex h-full min-w-0 flex-1 items-center gap-2 pl-2.5 text-left text-[13px] transition-colors ${on ? 'font-medium text-fg' : 'text-fg-2 hover:text-fg'}`}>
          {running && <Loader2 size={16} className="shrink-0 animate-spin text-accent" />}
          <span className="truncate">{c.title}</span>
        </button>
      )}
      {!renaming && <MoreMenu title={c.title} actions={actions} />}
    </li>
  )
}

/** 行内重命名：自动全选，回车 / 失焦保存，Esc 取消 */
function InlineName({ value, onDone }: { value: string; onDone: (v: string | null) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [v, setV] = useState(value)
  const done = useRef(false)
  useEffect(() => (ref.current?.focus(), ref.current?.select()), [])
  const finish = (val: string | null) => {
    if (done.current) return
    done.current = true
    onDone(val === null ? null : val.trim() || value)
  }
  return (
    <input
      ref={ref}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => (e.key === 'Enter' ? finish(v) : e.key === 'Escape' && finish(null))}
      onBlur={() => finish(v)}
      maxLength={40}
      aria-label="对话名称"
      className="block h-7 w-full rounded-xs border border-accent bg-surface-2 px-1.5 text-[13px] text-fg shadow-[var(--glow-accent)] outline-none"
    />
  )
}
