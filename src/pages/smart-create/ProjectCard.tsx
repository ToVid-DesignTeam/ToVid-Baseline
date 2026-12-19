import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Btn, Check, ConfirmModal, ExternalLink, Folder as FolderIcon, FolderInput, MediaBlank, MediaCard, Modal, ModalBody, ModalFoot, MoreMenu, Pencil, Tag, TitleHead, Trash2, toast, type CardAction } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { resOf } from '@/components/AdvancedFilter'
import { fullTime, relTime } from '@/pages/assets/creator'
import { fmtDur } from '@/pages/assets/store'
import folderIcon from '@/pages/canvas/folder.svg'
import { InlineName } from '@/pages/canvas/Cards'
import { fmtTime } from '@/pages/canvas/store'
import { sourceOf } from '@/pages/works/store'
import { deleteFolder, deleteProject, isAnalyzing, moveProject, renameFolder, renameProject, useSmartStore, type Folder, type Project } from './store'

const ico = (I: typeof Pencil) => <I size={16} className="text-fg-3" />

function ListCardFrame({ ratio, name, actions, children }: { ratio: number; name: string; actions: CardAction[]; children: ReactNode }) {
  return (
    <div className="group/c relative min-w-0 rounded-xl [&>article>div:first-child]:aspect-[var(--ar)]" style={{ '--ar': ratio } as CSSProperties}>
      {children}
      <div className="absolute top-1 right-1 z-[1]">
        <MoreMenu place="left" title={name} actions={actions} width={168} />
      </div>
    </div>
  )
}

/** 全部项目采用作品列表样式，智作首页的最近项目保留原样式。 */
export function ProjectCard({ p, listLayout }: { p: Project; listLayout?: { ratio: number; spec?: { w: number; h: number; dur: number } } }) {
  const [renaming, setRenaming] = useState(false)
  const [moving, setMoving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const s = sourceOf(p.source)
  const open = () => p.script ? navigate(`smart-create/free/project/${p.id}`) : toast.info(`${s.name} 即将上线`)
  const actions: CardAction[] = [
    { label: '打开', icon: ico(ExternalLink), group: listLayout ? 'view' : undefined, onSelect: open },
    { label: '移动至文件夹', icon: ico(FolderInput), group: listLayout ? 'edit' : undefined, onSelect: () => setMoving(true) },
    { label: '重命名', icon: ico(Pencil), group: listLayout ? 'edit' : undefined, onSelect: () => setRenaming(true) },
    { label: '删除', icon: <Trash2 size={16} />, danger: true, group: listLayout ? 'danger' : undefined, onSelect: () => setDeleting(true) },
  ]
  const name = renaming ? <InlineName value={p.name} className="text-sm font-semibold" onDone={(v) => (setRenaming(false), v && renameProject(p.id, v))} /> : p.name
  const running = isAnalyzing(p)
  const status = (
    <span role="status" className="flex min-w-0 items-center gap-1.5 text-accent">
      <span aria-hidden className="size-1.5 shrink-0 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
      <span className="truncate">正在拆解爆款视频...</span>
    </span>
  )
  const spec = listLayout?.spec
  const card = (
    <MediaCard
      bare
      onOpen={renaming ? undefined : open}
      media={p.cover ? <ProjectCover src={p.cover} /> : <MediaBlank />}
      badge={listLayout ? undefined : <Tag tone={s.tone}>{s.name}</Tag>}
      title={listLayout ? (
        <>
          {renaming ? name : (
            <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
              <span className="flex shrink-0"><Tag tone={s.tone}>{s.name}</Tag></span>
              <span className="truncate">{name}</span>
            </span>
          )}
          <div className="mt-0.5 flex min-w-0 items-center justify-between gap-3 text-xs text-fg-3">
            {running ? status : <span className="num shrink-0" title={`更新于 ${fullTime(p.updatedAt)}`}>{relTime(p.updatedAt)}</span>}
            {spec && <span className="num truncate">{resOf(spec.w, spec.h)} | {fmtDur(spec.dur)}</span>}
          </div>
        </>
      ) : name}
      moreTitle={p.name}
      sub={listLayout ? undefined : running ? status : `更新于 ${fmtTime(p.updatedAt)}`}
      actions={listLayout ? undefined : actions}
    />
  )
  return (
    <>
      {listLayout ? <ListCardFrame ratio={listLayout.ratio} name={p.name} actions={actions}>{card}</ListCardFrame> : card}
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

function ProjectCover({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <MediaBlank />
  return <img src={src} alt="" loading="lazy" draggable={false} onError={() => setFailed(true)} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none" />
}

/** 仅为选中的两个文件夹启用作品项目卡片式封面。 */
const collageFolderIds = new Set(['sf-618', 'sf-beauty'])

function FolderCover({ covers, count }: { covers: (Project & { cover: string })[]; count: number }) {
  return (
    <>
      {covers.length ? (
        <div className={`grid size-full grid-rows-2 gap-0.5 bg-surface ${covers.length > 1 ? 'grid-cols-[2fr_1fr]' : 'grid-cols-1'}`}>
          {covers.slice(0, 3).map((project, i) => (
            <div key={project.id} className={`relative min-h-0 overflow-hidden ${i === 0 || covers.length === 2 ? 'row-span-2' : ''}`}>
              <ProjectCover src={project.cover} />
              {i === 2 && covers.length > 3 && (
                <span className="num absolute inset-0 grid place-items-center bg-bg/80 text-base font-semibold text-fg">+{covers.length - 3}</span>
              )}
            </div>
          ))}
        </div>
      ) : <MediaBlank />}
      <span className="num absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-xs bg-surface px-1.5 py-0.5 text-xs font-medium text-fg shadow-[var(--shadow-1)]">
        <FolderIcon size={16} aria-hidden />
        {count} 个项目
      </span>
    </>
  )
}

export function FolderCard({ f, count, editing, onEdited }: { f: Folder; count: number; editing: boolean; onEdited: () => void }) {
  const [renaming, setRenaming] = useState(editing)
  const [deleting, setDeleting] = useState(false)
  const { projects } = useSmartStore()
  const collage = collageFolderIds.has(f.id)
  const covers = collage ? projects.filter((p): p is Project & { cover: string } => p.folderId === f.id && !!p.cover) : []
  useEffect(() => setRenaming(editing), [editing])
  const open = () => navigate(`smart-create/all/${f.id}`)
  const actions: CardAction[] = [
    { label: '打开', icon: ico(ExternalLink), onSelect: open },
    { label: '重命名', icon: ico(Pencil), onSelect: () => setRenaming(true) },
    { label: '删除', icon: <Trash2 size={16} />, danger: true, onSelect: () => setDeleting(true) },
  ]
  return (
    <>
      <ListCardFrame ratio={4 / 3} name={f.name} actions={actions}>
        <MediaCard
          bare
          onOpen={renaming ? undefined : open}
          media={collage ? <FolderCover covers={covers} count={count} /> : (
            <div className="grid size-full place-items-center bg-surface">
              <img src={folderIcon} alt="" draggable={false} className="size-20 transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/c:-translate-y-1 motion-reduce:transform-none motion-reduce:transition-none" />
            </div>
          )}
          badge={collage ? undefined : <Tag tone="accent">{count} 个项目</Tag>}
          title={renaming ? <InlineName value={f.name} className="text-sm font-semibold" onDone={(v) => (setRenaming(false), onEdited(), v && renameFolder(f.id, v))} /> : collage ? (
            <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
              <span className="flex shrink-0"><Tag>项目文件夹</Tag></span>
              <span className="truncate">{f.name}</span>
            </span>
          ) : f.name}
          moreTitle={f.name}
          sub={collage ? <span className="num" title={`创建于 ${fullTime(f.createdAt)}`}>{relTime(f.createdAt)}</span> : `创建于 ${fmtTime(f.createdAt)}`}
        />
      </ListCardFrame>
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
