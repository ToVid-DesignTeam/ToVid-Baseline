import { useEffect, useRef, useState } from 'react'
import { Btn, Check, ConfirmModal, ExternalLink, Folder, FolderInput, MediaCard, Modal, ModalBody, ModalFoot, Pencil, Plus, Tag, TitleHead, Trash2, toast, type CardAction } from '@/aurora-kit'
import { navigate } from '@/app/router'
import folderIcon from './folder.svg'
import CanvasCover from './CanvasCover'
import { deleteCanvas, deleteFolder, fmtTime, moveCanvas, renameCanvas, renameFolder, useCanvasStore } from './store'
import type { CanvasDoc, Folder as FolderT } from './types'

/** 行内重命名：自动全选，回车 / 失焦保存，Esc 取消 */
export function InlineName({ value, onDone, className = 'text-[13.5px] font-semibold' }: { value: string; onDone: (v: string | null) => void; className?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [v, setV] = useState(value)
  const done = useRef(false)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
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
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') finish(v)
        if (e.key === 'Escape') finish(null)
      }}
      onBlur={() => finish(v)}
      maxLength={40}
      aria-label="名称"
      className={`-mx-1.5 -my-0.5 block w-[calc(100%+12px)] rounded-xs border border-accent bg-surface-2 px-1.5 py-0.5 tracking-[-0.01em] text-fg shadow-[var(--glow-accent)] outline-none ${className}`}
    />
  )
}

const ico = (I: typeof Folder) => <I size={14} className="text-fg-3" />

/** 画布卡片：缩略图 + 名称 + 创建时间，标题行右侧悬浮显示更多操作 */
export function CanvasCard({ c }: { c: CanvasDoc }) {
  const [renaming, setRenaming] = useState(false)
  const [moving, setMoving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const open = () => navigate(`canvas/edit/${c.id}`)
  const actions: CardAction[] = [
    { label: '打开', icon: ico(ExternalLink), onSelect: open },
    { label: '移动至文件夹', icon: ico(FolderInput), onSelect: () => setMoving(true) },
    { label: '重命名', icon: ico(Pencil), onSelect: () => setRenaming(true) },
    {
      label: '删除',
      icon: <Trash2 size={14} />,
      danger: true,
      onSelect: () => setDeleting(true),
    },
  ]
  return (
    <>
      <MediaCard
        bare
        onOpen={renaming ? undefined : open}
        media={<CanvasCover nodes={c.nodes} />}
        title={renaming ? <InlineName value={c.name} onDone={(v) => (setRenaming(false), v && renameCanvas(c.id, v))} /> : c.name}
        moreTitle={c.name}
        sub={`创建于 ${fmtTime(c.createdAt)}`}
        actions={actions}
      />
      <MoveModal open={moving} c={c} onClose={() => setMoving(false)} />
      <ConfirmModal
        open={deleting}
        onClose={() => setDeleting(false)}
        title="删除画布？"
        desc={`「${c.name}」及其中的全部节点将被删除，此操作无法撤销。`}
        onConfirm={() => {
          deleteCanvas(c.id)
          toast.success('已删除画布')
        }}
      />
    </>
  )
}

/** 文件夹卡片：与画布卡片等大；新建时直接进入行内重命名 */
export function FolderCard({ f, count, editing, onEdited }: { f: FolderT; count: number; editing: boolean; onEdited: () => void }) {
  const [renaming, setRenaming] = useState(editing)
  const [deleting, setDeleting] = useState(false)
  useEffect(() => setRenaming(editing), [editing])
  const open = () => navigate(`canvas/all/${f.id}`)
  const actions: CardAction[] = [
    { label: '打开', icon: ico(ExternalLink), onSelect: open },
    { label: '重命名', icon: ico(Pencil), onSelect: () => setRenaming(true) },
    {
      label: '删除',
      icon: <Trash2 size={14} />,
      danger: true,
      onSelect: () => setDeleting(true),
    },
  ]
  return (
    <>
    <MediaCard
      bare
      onOpen={renaming ? undefined : open}
      media={
        <div className="grid size-full place-items-center bg-surface">
          <img src={folderIcon} alt="" draggable={false} className="size-20 transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/c:-translate-y-1" />
        </div>
      }
      badge={<Tag tone="accent">{count} 个画布</Tag>}
      title={
        renaming ? (
          <InlineName value={f.name} onDone={(v) => (setRenaming(false), onEdited(), v && renameFolder(f.id, v))} />
        ) : (
          f.name
        )
      }
      moreTitle={f.name}
      sub={`创建于 ${fmtTime(f.createdAt)}`}
      actions={actions}
    />
      <ConfirmModal
        open={deleting}
        onClose={() => setDeleting(false)}
        title="删除文件夹？"
        desc={count ? `「${f.name}」将被删除，文件夹内的 ${count} 个画布会移回全部画布。` : `「${f.name}」将被删除，此操作无法撤销。`}
        onConfirm={() => {
          deleteFolder(f.id)
          toast.success('已删除文件夹')
        }}
      />
    </>
  )
}

/** 虚线卡片按钮：新建画布（与卡片等高） */
export function NewCanvasCard({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex h-full min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-2 text-fg-2 transition-all duration-200 ease-[var(--ease-ui8)] hover:border-accent hover:bg-accent-soft hover:text-accent">
      <span className="grid size-10 place-items-center rounded-full bg-surface-2 transition-colors group-hover:bg-accent group-hover:text-white">
        <Plus size={20} />
      </span>
      <span className="text-[13.5px] font-semibold">新建画布</span>
    </button>
  )
}

/** 移动至文件夹 */
function MoveModal({ open, c, onClose }: { open: boolean; c: CanvasDoc; onClose: () => void }) {
  const { folders } = useCanvasStore()
  const [to, setTo] = useState<string | null>(c.folderId)
  useEffect(() => setTo(c.folderId), [open, c.folderId])
  const opts: { id: string | null; name: string }[] = [{ id: null, name: '全部画布（不放入文件夹）' }, ...folders]
  return (
    <Modal open={open} onClose={onClose} size="sm" label="移动至文件夹">
      <TitleHead title="移动至文件夹" />
      <ModalBody>
        <div className="space-y-1">
          {opts.map((o) => (
            <button key={o.id ?? 'root'} onClick={() => setTo(o.id)} className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-[14px] transition-colors ${to === o.id ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
              <Folder size={16} className={to === o.id ? 'text-accent' : 'text-fg-3'} />
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              <span className="pointer-events-none">
                <Check radio on={to === o.id} label="" />
              </span>
            </button>
          ))}
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>取消</Btn>
        <Btn
          disabled={to === c.folderId}
          onClick={() => {
            moveCanvas(c.id, to)
            toast.success(`已移动至「${opts.find((o) => o.id === to)!.name.replace('（不放入文件夹）', '')}」`)
            onClose()
          }}
        >
          移动
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
