import { useEffect, useState } from 'react'
import { Btn, Check, ConfirmModal, ExternalLink, Folder as FolderIcon, FolderInput, MediaBlank, MediaCard, Modal, ModalBody, ModalFoot, Pencil, Tag, TitleHead, Trash2, toast, type CardAction } from '@/aurora-kit'
import { navigate } from '@/app/router'
import folderIcon from '@/pages/canvas/folder.svg'
import { InlineName } from '@/pages/canvas/Cards'
import { fmtTime } from '@/pages/canvas/store'
import { sourceOf } from '@/pages/works/store'
import { deleteFolder, deleteProject, isAnalyzing, moveProject, renameFolder, renameProject, useSmartStore, type Folder, type Project } from './store'

const ico = (I: typeof Pencil) => <I size={16} className="text-fg-3" />

/** 任务卡片（与万象画布卡片同规格）：缩略图（左上角来源标签）+ 任务名称 + 更新时间（爆款拆解中时替换为运行状态），标题行右侧悬浮显示更多操作 */
export function ProjectCard({ p }: { p: Project }) {
  const [renaming, setRenaming] = useState(false)
  const [moving, setMoving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const s = sourceOf(p.source)
  // TODO：各创作工具上线后进入对应任务
  const open = () => toast.info(`${s.name} 即将上线`)
  const actions: CardAction[] = [
    { label: '打开', icon: ico(ExternalLink), onSelect: open },
    { label: '移动至文件夹', icon: ico(FolderInput), onSelect: () => setMoving(true) },
    { label: '重命名', icon: ico(Pencil), onSelect: () => setRenaming(true) },
    { label: '删除', icon: <Trash2 size={16} />, danger: true, onSelect: () => setDeleting(true) },
  ]
  return (
    <>
      <MediaCard
        bare
        onOpen={renaming ? undefined : open}
        media={p.cover ? <img src={p.cover} alt="" loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]" /> : <MediaBlank />}
        badge={<Tag tone={s.tone}>{s.name}</Tag>}
        title={renaming ? <InlineName value={p.name} className="text-[14px] font-semibold" onDone={(v) => (setRenaming(false), v && renameProject(p.id, v))} /> : p.name}
        moreTitle={p.name}
        sub={
          isAnalyzing(p) ? (
            <span role="status" className="flex items-center gap-1.5 whitespace-nowrap text-accent">
              <span aria-hidden className="size-1.5 shrink-0 animate-pulse rounded-full bg-accent" />
              正在拆解爆款视频...
            </span>
          ) : (
            `更新于 ${fmtTime(p.updatedAt)}`
          )
        }
        actions={actions}
      />
      <MoveModal open={moving} p={p} onClose={() => setMoving(false)} />
      <ConfirmModal
        open={deleting}
        onClose={() => setDeleting(false)}
        title="删除项目？"
        desc={`「${p.name}」及其中的生成记录将被删除，此操作无法撤销。`}
        onConfirm={() => {
          deleteProject(p.id)
          toast.success('已删除项目')
        }}
      />
    </>
  )
}

/** 文件夹卡片（同万象画布）：与项目卡片等大；新建时直接进入行内重命名 */
export function FolderCard({ f, count, editing, onEdited }: { f: Folder; count: number; editing: boolean; onEdited: () => void }) {
  const [renaming, setRenaming] = useState(editing)
  const [deleting, setDeleting] = useState(false)
  useEffect(() => setRenaming(editing), [editing])
  const open = () => navigate(`smart-create/all/${f.id}`)
  const actions: CardAction[] = [
    { label: '打开', icon: ico(ExternalLink), onSelect: open },
    { label: '重命名', icon: ico(Pencil), onSelect: () => setRenaming(true) },
    { label: '删除', icon: <Trash2 size={16} />, danger: true, onSelect: () => setDeleting(true) },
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
        badge={<Tag tone="accent">{count} 个项目</Tag>}
        title={renaming ? <InlineName value={f.name} className="text-[14px] font-semibold" onDone={(v) => (setRenaming(false), onEdited(), v && renameFolder(f.id, v))} /> : f.name}
        moreTitle={f.name}
        sub={`创建于 ${fmtTime(f.createdAt)}`}
        actions={actions}
      />
      <ConfirmModal
        open={deleting}
        onClose={() => setDeleting(false)}
        title="删除文件夹？"
        desc={count ? `「${f.name}」将被删除，文件夹内的 ${count} 个项目会移回全部项目。` : `「${f.name}」将被删除，此操作无法撤销。`}
        onConfirm={() => {
          deleteFolder(f.id)
          toast.success('已删除文件夹')
        }}
      />
    </>
  )
}

/** 移动至文件夹（同万象画布） */
function MoveModal({ open, p, onClose }: { open: boolean; p: Project; onClose: () => void }) {
  const { folders } = useSmartStore()
  const [to, setTo] = useState<string | null>(p.folderId)
  useEffect(() => setTo(p.folderId), [open, p.folderId])
  const opts: { id: string | null; name: string }[] = [{ id: null, name: '全部项目（不放入文件夹）' }, ...folders]
  return (
    <Modal open={open} onClose={onClose} size="sm" label="移动至文件夹">
      <TitleHead title="移动至文件夹" />
      <ModalBody>
        <div className="space-y-1">
          {opts.map((o) => (
            <button key={o.id ?? 'root'} onClick={() => setTo(o.id)} className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-[14px] transition-colors ${to === o.id ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
              <FolderIcon size={16} className={to === o.id ? 'text-accent' : 'text-fg-3'} />
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              <span className="pointer-events-none">
                <Check radio on={to === o.id} label="" />
              </span>
            </button>
          ))}
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          disabled={to === p.folderId}
          onClick={() => {
            moveProject(p.id, to)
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
