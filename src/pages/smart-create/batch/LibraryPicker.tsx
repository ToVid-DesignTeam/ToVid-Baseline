import { useMemo, useState } from 'react'
import { AssetCard, AutoGrid, Breadcrumb, Modal, SearchAction, SortAction } from '@/aurora-kit'
import { DirSearch, MaterialTree, PickerEmpty, PickerFrame, useTreeOpen } from '@/components/MaterialPicker'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { mediaOf, subOf } from '@/pages/assets/AssetItem'
import { ancestors, childrenOf, pinFirst, rootOf, useAssets, type Asset, type Kind, type RootId } from '@/pages/assets/store'

/** 展示的三个根目录（顺序同资产库）及各自可选的素材类型 */
export type PickRoot = Extract<RootId, 'product' | 'human' | 'material'>
const DIRS: PickRoot[] = ['product', 'human', 'material']
const KIND_OF: Record<PickRoot, Exclude<Kind, 'folder'>> = { product: 'product', human: 'human', material: 'image' }
const NOUN: Record<PickRoot, string> = { product: '商品', human: '数字人', material: '图片' }

/**
 * 批量替换元素 · 素材选择弹窗（同全站素材选择弹窗 MaterialPickerModal 的骨架与目录树）：
 * 左侧同时展示商品库 / 数字人 / 素材库三个目录，右侧浏览当前目录的商品 / 数字人 / 图片；可跨目录多选，最多 max 个。
 */
export function LibraryPickerModal({ open, onClose, onPick, title, root, max }: { open: boolean; onClose: () => void; onPick: (list: Asset[]) => void; title: string; /** 打开时默认所在目录 */ root: PickRoot; max: number }) {
  return (
    <Modal open={open} onClose={onClose} variant="media" label={title}>
      {open && <LibraryPicker title={title} root={root} max={max} onClose={onClose} onPick={onPick} />}
    </Modal>
  )
}

function LibraryPicker({ title, root: initRoot, max, onClose, onPick }: { title: string; root: PickRoot; max: number; onClose: () => void; onPick: (list: Asset[]) => void }) {
  const { items } = useAssets()
  const [root, setRoot] = useState<PickRoot>(initRoot)
  const [folder, setFolder] = useState<string | null>(null)
  const tree = useTreeOpen()
  const [dirQ, setDirQ] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [sel, setSel] = useState<string[]>([])

  const go = (r: PickRoot, id: string | null) => (setRoot(r), setFolder(id), setQ(''), tree.reveal(ancestors(items, id).slice(0, -1).map((a) => a.id)))
  const trail = ancestors(items, folder)
  const kind = KIND_OF[root]
  const kw = q.trim().toLowerCase()
  const list = useMemo(() => {
    const cmp = sorter<Asset>(sort, dir, (a) => (a.kind === 'folder' ? 0 : 1))
    return childrenOf(items, root, folder)
      // AI 生图中的图片尚无内容，不可选用
      .filter((a) => a.kind === 'folder' || (a.kind === kind && !a.gen))
      .filter((a) => !kw || a.name.toLowerCase().includes(kw))
      .sort((a, b) => pinFirst(a, b) || Number(b.kind === 'folder') - Number(a.kind === 'folder') || cmp(a, b))
  }, [items, root, folder, kind, kw, sort, dir])
  const path = [rootOf(root).name, ...trail.map((a) => a.name)]
  const noun = NOUN[root]

  const toggle = (id: string, on: boolean) => {
    if (on && sel.length >= max) return
    setSel((s) => (on ? [...s, id] : s.filter((x) => x !== id)))
  }
  const picked = sel.map((id) => items.find((a) => a.id === id)).filter((a): a is Asset => !!a)
  const note = (
    <>
      已选择 <span className="num font-medium text-fg">{sel.length}</span> / {max} 个{sel.length >= max && '（已达上限）'}
    </>
  )
  const tools = (
    <>
      <SearchAction value={q} onChange={setQ} placeholder={`搜索${path[path.length - 1]}`} />
      <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
    </>
  )

  return (
    <PickerFrame title={title} note={note} ok={picked.length > 0} onClose={onClose} onOk={() => onPick(picked)} tools={tools}>
      <aside className="flex w-60 shrink-0 flex-col gap-3 border-r border-line py-4 pr-4 pl-6">
        <DirSearch value={dirQ} onChange={setDirQ} />
        <div className="-mr-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-2">
          {DIRS.map((r) => (
            // 非当前根目录不标记选中（folder 传入不存在的 id）
            <MaterialTree key={r} root={r} items={items} folder={r === root ? folder : '-'} open={tree.open} q={dirQ} onGo={(id) => go(r, id)} onToggle={tree.toggle} />
          ))}
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-4">
        <Breadcrumb path={path} onGo={(d) => go(root, d === 0 ? null : trail[d - 1].id)} />
        {list.length ? (
          <AutoGrid min={180} max={8} gap={8} className="-mx-2">
            {list.map((a) =>
              a.kind === 'folder' ? (
                <AssetCard key={a.id} media={mediaOf(a)} title={a.name} sub={subOf(a, items)} onOpen={() => go(root, a.id)} />
              ) : (
                <AssetCard key={a.id} media={mediaOf(a)} title={a.name} sub={subOf(a, items)} selecting selected={sel.includes(a.id)} onSelect={(on) => toggle(a.id, on)} />
              ),
            )}
          </AutoGrid>
        ) : (
          <PickerEmpty>{kw ? `没有找到符合条件的${noun}` : `这个文件夹里还没有${noun}`}</PickerEmpty>
        )}
      </main>
    </PickerFrame>
  )
}
