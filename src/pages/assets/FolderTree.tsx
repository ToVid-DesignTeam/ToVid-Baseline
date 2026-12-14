import { useMemo, type ReactNode } from 'react'
import { ASSET_TONE, Btn, DropZone, Folder, FolderOpen, Pin, TreeGroup, TreeRow, WxNewFolder } from '@/aurora-kit'
import { ancestors, foldersOf, pinFirst, rootOf, type Asset, type RootId } from './store'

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
  onGo,
  onToggle,
  onNewFolder,
  canDrop,
  onDrop,
}: {
  items: Asset[]
  loc: Loc
  open: Set<string>
  q: string
  onGo: (l: Loc) => void
  onToggle: (id: string, on?: boolean) => void
  onNewFolder: () => void
  canDrop: (dragId: string, to: Loc) => boolean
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
  const zone = (to: Loc, row: ReactNode) => (
    <DropZone id={`tree:${to.root}:${to.folder ?? ''}`} accept={(id) => canDrop(id, to)} onDrop={(id) => onDrop(id, to)}>
      {row}
    </DropZone>
  )
  const branch = (parent: string | null, depth: number): ReactNode =>
    children(parent)
      .sort((a, b) => b.createdAt - a.createdAt || pinFirst(a, b) || a.name.localeCompare(b.name, 'zh'))
      .map((folder) => {
        const hasChildren = children(folder.id).length > 0
        const expanded = hasChildren && (!!hits || open.has(folder.id))
        const selected = loc.folder === folder.id
        const Icon = expanded || selected ? FolderOpen : Folder
        return (
          <div key={folder.id}>
            {zone(
              { root: loc.root, folder: folder.id },
              <TreeRow
                depth={depth}
                open={expanded}
                expandable={hasChildren}
                selected={selected}
                icon={<Icon size={16} className={tone} />}
                onToggle={hits ? undefined : () => onToggle(folder.id)}
                onClick={() => {
                  onGo({ root: loc.root, folder: folder.id })
                  if (hasChildren && !hits) onToggle(folder.id, selected ? !expanded : true)
                }}
              >
                <Highlight text={folder.name} keyword={keyword} />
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
            <Btn
              v="ghost"
              s="sm"
              className="!size-7 !p-0"
              aria-label="新建文件夹"
              title="新建文件夹"
              onClick={(event) => {
                event.stopPropagation()
                onNewFolder()
              }}
            >
              <WxNewFolder size={16} />
            </Btn>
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
