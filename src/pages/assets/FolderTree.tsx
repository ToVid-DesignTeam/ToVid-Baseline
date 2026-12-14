import { useMemo, useState, type DragEvent, type ReactNode } from 'react'
import { ASSET_TONE, Btn, DropZone, Eye, Folder, FolderOpen, MoreMenu, Pin, TreeGroup, TreeRow, WxCopy, WxCut, WxDelete, WxMove, WxNewFolder, WxPaste, WxRename, type CardAction } from '@/aurora-kit'
import { InlineName } from '@/pages/canvas/Cards'
import { ancestors, foldersOf, pinFirst, rootOf, type Asset, type RootId } from './store'
import { ASSET_DRAG_TYPE, getActiveAssetDrag } from './drag'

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
  canPaste,
  canDrop,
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
  canPaste: boolean
  canDrop: (dragId: string, to: Loc) => boolean
  onDrop: (dragId: string, to: Loc) => void
}) {
  const [nativeOver, setNativeOver] = useState<string | null>(null)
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
  const zone = (to: Loc, row: ReactNode) => {
    const zoneId = `tree:${to.root}:${to.folder ?? ''}`
    const dragId = (event: DragEvent) => event.dataTransfer.getData(ASSET_DRAG_TYPE) || getActiveAssetDrag()
    return (
      <div
        className={`rounded-sm transition-colors duration-150 ${nativeOver === zoneId ? 'bg-accent-soft' : ''}`}
        onDragOver={(event) => {
          const id = dragId(event)
          if (!id || !canDrop(id, to)) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
          setNativeOver(zoneId)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setNativeOver((current) => (current === zoneId ? null : current))
        }}
        onDrop={(event) => {
          const id = dragId(event)
          setNativeOver(null)
          if (!id || !canDrop(id, to)) return
          event.preventDefault()
          onDrop(id, to)
        }}
      >
        <DropZone id={zoneId} accept={(id) => canDrop(id, to)} onDrop={(id) => onDrop(id, to)}>
          {row}
        </DropZone>
      </div>
    )
  }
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
              { label: '删除', icon: <WxDelete size={16} />, danger: true, group: 'danger', onSelect: () => onDelete(folder) },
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
      )}
      {rootOpen && <TreeGroup depth={0}>{branch(null, 1)}</TreeGroup>}
      {hits?.size === 0 && <div className="px-3 py-6 text-center text-[12px] text-fg-3">没有匹配的文件夹</div>}
    </div>
  )
}
