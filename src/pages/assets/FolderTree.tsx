import { useMemo, type ReactNode } from 'react'
import { ASSET_TONE, Btn, Eye, Folder, FolderInput, FolderOpen, MoreMenu, Pin, TreeGroup, TreeRow, WxCopy, WxCut, WxDelete, WxMove, WxNewFolder, WxPaste, WxRename, type CardAction } from '@/aurora-kit'
import { InlineName } from '@/pages/canvas/Cards'
import { ancestors, foldersOf, pinFirst, rootOf, type Asset, type RootId } from './store'
import { useAssetDragState, useDropTarget, type DropTarget } from './drag'

export type Loc = { root: RootId; folder: string | null }

const norm = (v: string) => v.trim().toLowerCase()

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword) return <>{text}</>
  const index = text.toLowerCase().indexOf(keyword)
  if (index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-xs bg-accent/25 text-fg">{text.slice(index, index + keyword.length)}</mark>
      {text.slice(index + keyword.length)}
    </>
  )
}

/**
 * 目录行放置区域。拖拽进行中：可放置的行保持常态，不可放置的行降为 40% 透明度；
 * 光标所在的可放置行抬起高亮（accent-soft + 聚焦光环）并在右侧显示「移到这里」；放置完成后短暂闪烁确认。
 */
function TreeDropZone({ id, children, ...target }: DropTarget & { id: string; children: ReactNode }) {
  useDropTarget(id, target)
  const drag = useAssetDragState()
  const over = drag.over === id
  const disabled = !!drag.id && !over && !!target.block(drag.id)
  const flash = drag.flash === id
  return (
    <div
      data-asset-drop={id}
      className={`relative rounded-sm transition-[opacity,box-shadow] duration-200 ease-[var(--ease-ui8)] ${disabled ? 'opacity-40' : ''} ${
        over ? 'z-[1] [&>[role=treeitem]]:!bg-accent-soft [&>[role=treeitem]]:!text-fg' : flash ? '[&>[role=treeitem]]:!bg-accent-soft' : ''
      }`}
    >
      {children}
      {over && <span aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-sm ring-2 ring-inset ring-accent" />}
      {over && (
        <span className="anim-fade-up pointer-events-none absolute top-1/2 right-1.5 z-20 flex h-6 -translate-y-1/2 items-center gap-1 rounded-full bg-accent px-2 text-[11px] font-semibold text-white shadow-[var(--shadow-glow)]">
          <FolderInput size={16} />
          移到这里
        </span>
      )}
    </div>
  )
}

/** 当前资产库的文件夹菜单：根节点代表全部资产，子文件夹使用 Aurora Kit 目录树样式。 */
export default function FolderTree({
  items,
  loc,
  open,
  q,
  renaming,
  onGo,
  onToggle,
  onNewFolder,
  onRenamed,
  onDetail,
  onCopy,
  onCut,
  onPaste,
  onMove,
  onRename,
  onDelete,
  canDelete,
  canPaste,
  dropBlock,
  onDrop,
}: {
  items: Asset[]
  loc: Loc
  open: Set<string>
  q: string
  renaming: string | null
  onGo: (l: Loc) => void
  onToggle: (id: string, on?: boolean) => void
  onNewFolder: (parent: string | null) => void
  onRenamed: (id: string, name: string | null) => void
  onDetail: (folder: Asset) => void
  onCopy: (folder: Asset) => void
  onCut: (folder: Asset) => void
  onPaste: (folder: Asset | null) => void
  onMove: (folder: Asset) => void
  onRename: (folder: Asset) => void
  onDelete: (folder: Asset) => void
  /** 是否有权删除该文件夹（企业创作者不能删除含他人内容的文件夹） */
  canDelete: (folder: Asset) => boolean
  canPaste: boolean
  /** 返回不可放置原因，空字符串表示可以放置 */
  dropBlock: (dragId: string, to: Loc) => string
  onDrop: (dragId: string, to: Loc) => void
}) {
  const root = rootOf(loc.root)
  const tone = ASSET_TONE[loc.root].text
  const keyword = norm(q)
  const hits = useMemo(() => {
    if (!keyword) return null
    const keep = new Set<string>()
    items
      .filter((a) => a.root === loc.root && a.kind === 'folder' && !a.deletedAt && norm(a.name).includes(keyword))
      .forEach((folder) => ancestors(items, folder.id).forEach((item) => keep.add(item.id)))
    return keep
  }, [items, keyword, loc.root])

  const children = (parent: string | null) => foldersOf(items, loc.root, parent).filter((folder) => !hits || hits.has(folder.id))
  const rootOpen = children(null).length > 0 && (!!hits || open.has(loc.root))
  const zone = (to: Loc, row: ReactNode, label: string, open?: () => void) => (
    <TreeDropZone id={`tree:${to.root}:${to.folder ?? ''}`} label={label} block={(id) => dropBlock(id, to)} drop={(id) => onDrop(id, to)} open={open}>
      {row}
    </TreeDropZone>
  )
  const branch = (parent: string | null, depth: number): ReactNode =>
    children(parent)
      .sort((a, b) => b.createdAt - a.createdAt || pinFirst(a, b) || a.name.localeCompare(b.name, 'zh'))
      .map((folder) => {
        const hasChildren = children(folder.id).length > 0
        const expanded = hasChildren && (!!hits || open.has(folder.id))
        const selected = loc.folder === folder.id
        const Icon = expanded || selected ? FolderOpen : Folder
        const icon = (node: ReactNode) => <span className="text-fg-3">{node}</span>
        const actions: CardAction[] = folder.locked
          ? [
              { label: '查看详情', icon: icon(<Eye size={16} />), group: 'view', onSelect: () => onDetail(folder) },
              { label: '复制', icon: icon(<WxCopy size={16} />), group: 'clip', onSelect: () => onCopy(folder) },
              ...(canPaste ? [{ label: '粘贴到此文件夹', icon: icon(<WxPaste size={16} />), group: 'clip', onSelect: () => onPaste(folder) }] : []),
            ]
          : [
              { label: '查看详情', icon: icon(<Eye size={16} />), group: 'view', onSelect: () => onDetail(folder) },
              { label: '新建子文件夹', icon: icon(<WxNewFolder size={16} />), group: 'create', onSelect: () => onNewFolder(folder.id) },
              { label: '复制', icon: icon(<WxCopy size={16} />), group: 'clip', onSelect: () => onCopy(folder) },
              { label: '剪切', icon: icon(<WxCut size={16} />), group: 'clip', onSelect: () => onCut(folder) },
              ...(canPaste ? [{ label: '粘贴到此文件夹', icon: icon(<WxPaste size={16} />), group: 'clip', onSelect: () => onPaste(folder) }] : []),
              { label: '移动到', icon: icon(<WxMove size={16} />), group: 'organize', onSelect: () => onMove(folder) },
              { label: '重命名', icon: icon(<WxRename size={16} />), group: 'organize', onSelect: () => onRename(folder) },
              ...(canDelete(folder) ? [{ label: '删除', icon: <WxDelete size={16} />, danger: true, group: 'danger', onSelect: () => onDelete(folder) }] : []),
            ]
        return (
          <div key={folder.id} className="group/c">
            {zone(
              { root: loc.root, folder: folder.id },
              <TreeRow
                depth={depth}
                open={expanded}
                expandable={hasChildren}
                selected={selected}
                icon={<Icon size={16} className={tone} />}
                tail={<MoreMenu title={folder.name} actions={actions} width={168} />}
                onToggle={hits ? undefined : () => onToggle(folder.id)}
                onClick={() => {
                  if (renaming === folder.id) return
                  onGo({ root: loc.root, folder: folder.id })
                  if (hasChildren && !hits) onToggle(folder.id, selected ? !expanded : true)
                }}
              >
                {renaming === folder.id ? <InlineName value={folder.name} onDone={(name) => onRenamed(folder.id, name)} className="text-[14px] font-medium" /> : <Highlight text={folder.name} keyword={keyword} />}
                {folder.locked && <Pin size={12} aria-label="置顶" className="ml-1.5 inline-block align-[-1px] text-fg-3" />}
              </TreeRow>,
              folder.name,
              hasChildren && !expanded && !hits ? () => onToggle(folder.id, true) : undefined,
            )}
            {expanded && <TreeGroup depth={depth}>{branch(folder.id, depth + 1)}</TreeGroup>}
          </div>
        )
      })

  return (
    <div role="tree" aria-label={`${root.name}文件夹`} className="min-h-0 overflow-y-auto">
      {zone(
        { root: loc.root, folder: null },
        <TreeRow
          depth={0}
          open={rootOpen}
          expandable={children(null).length > 0}
          selected={loc.folder === null}
          icon={<root.icon size={16} variant="solid" className={tone} />}
          tail={
            <span className="flex items-center">
              {canPaste && (
                <Btn
                  v="ghost"
                  s="sm"
                  className="!size-7 !p-0"
                  aria-label="粘贴到根目录"
                  title="粘贴到根目录"
                  onClick={(event) => {
                    event.stopPropagation()
                    onPaste(null)
                  }}
                >
                  <WxPaste size={16} />
                </Btn>
              )}
              <Btn
                v="ghost"
                s="sm"
                className="group/tip relative !size-7 !p-0"
                aria-label="新建文件夹"
                onClick={(event) => {
                  event.stopPropagation()
                  onNewFolder(null)
                }}
              >
                <WxNewFolder size={16} />
                <span role="tooltip" className="pointer-events-none invisible absolute top-full right-0 z-30 mt-1.5 translate-y-1 rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-visible/tip:visible group-focus-visible/tip:translate-y-0 group-focus-visible/tip:opacity-100">
                  新建文件夹
                </span>
              </Btn>
            </span>
          }
          onToggle={hits ? undefined : () => onToggle(loc.root)}
          onClick={() => {
            onGo({ root: loc.root, folder: null })
            if (!hits) onToggle(loc.root, true)
          }}
        >
          <span className="font-semibold">全部{root.item}</span>
        </TreeRow>,
        `全部${root.item}`,
        children(null).length > 0 && !rootOpen && !hits ? () => onToggle(loc.root, true) : undefined,
      )}
      {rootOpen && <TreeGroup depth={0}>{branch(null, 1)}</TreeGroup>}
      {hits?.size === 0 && <div className="px-3 py-6 text-center text-[12px] text-fg-3">没有匹配的文件夹</div>}
    </div>
  )
}
