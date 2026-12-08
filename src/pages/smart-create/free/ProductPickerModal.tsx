import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { ASSET_TONE, Box, Btn, Eye, Folder, FolderOpen, MasonryGrid, MediaCard, Modal, SortAction, Tag, TreeGroup, TreeRow, X } from '@/aurora-kit'
import { DirSearch, PickerEmpty, useTreeOpen } from '@/components/MaterialPicker'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { ASSET_CARD_EXTRA, cardRatio } from '@/pages/assets/AssetItem'
import { CardTagBar } from '@/pages/assets/AssetTagDrawer'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from '@/pages/assets/AssetTagFilter'
import InlineSearch from '@/pages/assets/InlineSearch'
import { PreviewModal } from '@/pages/assets/Modals'
import { ancestors, countFiles, foldersOf, isWithin, pinFirst, rootOf, useAssets, type Asset } from '@/pages/assets/store'
import { useValidTagNames } from '@/pages/profile/tagStore'

const productSubOf = (a: Asset) => {
  const head = [a.brand, a.category?.[1] ?? '未分类', a.price != null ? `¥${a.price}` : null].filter(Boolean).join(' · ')
  return `${head} | ${a.photos?.length ?? a.pics ?? 1} 张图`
}

/**
 * 自主创作 · 选择商品弹窗：
 * - 左侧目录树：「商品库」（全部商品）+ 各级文件夹 + 底部「未归档商品」菜单，支持目录搜索
 * - 右侧内容区：不显示文件夹，直接平铺当前目录（全部 / 指定文件夹及其子文件夹 / 未归档）的商品卡片
 * - 支持标签过滤（TagFilterBtn + TagFilterPanel + AppliedTagBar）、关键词搜索、排序、悬停预览商品详情、双击快速确认
 */
export function ProductPickerModal({
  open,
  value,
  onClose,
  onPick,
}: {
  open: boolean
  value: Asset | null
  onClose: () => void
  onPick: (p: Asset) => void
}) {
  const [preview, setPreview] = useState<Asset | null>(null)

  return (
    <>
      <Modal open={open} onClose={onClose} variant="media" dismissible={!preview} label="选择商品">
        {open && <PickerBody initial={value} onClose={onClose} onPick={onPick} onPreview={setPreview} />}
      </Modal>
      <PreviewModal a={preview} onClose={() => setPreview(null)} />
    </>
  )
}

function PickerBody({
  initial,
  onClose,
  onPick,
  onPreview,
}: {
  initial: Asset | null
  onClose: () => void
  onPick: (p: Asset) => void
  onPreview: (a: Asset) => void
}) {
  const { items } = useAssets()
  const validTagNames = useValidTagNames()
  // loc: null = 全部商品；其余 = 文件夹 id
  const [loc, setLoc] = useState<string | null>(null)
  const tree = useTreeOpen(['product'])
  const [dirQ, setDirQ] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [tagOpen, setTagOpen] = useState(false)
  const [tagFilters, setTagFilters] = useState<string[]>([])
  const [tagMode, setTagMode] = useState<TagMatchMode>('any')
  const [pickedId, setPickedId] = useState<string | null>(initial?.id ?? null)

  // 当前选中的文件夹被删除时回到「商品库」全部商品
  useEffect(() => {
    if (loc && !items.some((a) => a.id === loc && !a.deletedAt)) setLoc(null)
  }, [items, loc])

  const go = (id: string | null) => {
    setLoc(id)
    setQ('')
    if (id) {
      tree.reveal(
        ancestors(items, id)
          .slice(0, -1)
          .map((a) => a.id),
      )
    }
  }

  const trail = loc ? ancestors(items, loc) : []
  const kw = q.trim().toLowerCase()
  const tagFiltering = tagFilters.length > 0

  // 全库有效商品（排除已删除及位于已删除文件夹内的商品）
  const allProducts = useMemo(
    () =>
      items.filter(
        (a) =>
          !a.deletedAt &&
          a.root === 'product' &&
          a.kind === 'product' &&
          ancestors(items, a.parent).every((x) => !x.deletedAt),
      ),
    [items],
  )

  // 右侧展示的商品列表（不显示文件夹）：
  // - 全部商品（loc === null）：显示全部商品（含文件夹内）
  // - 指定文件夹：显示该文件夹及子文件夹下的全部商品
  const products = useMemo(() => {
    const cmp = sorter<Asset>(sort, dir, () => 0)
    const base = loc ? allProducts.filter((a) => isWithin(items, a.parent, loc)) : allProducts
    return base
      .filter((a) => {
        if (kw) {
          const hay = [a.name, a.brand, a.category?.join(' '), a.crowd, ...(a.tags ?? [])].filter(Boolean).join(' ').toLowerCase()
          if (!hay.includes(kw)) return false
        }
        if (tagFiltering) {
          return tagMode === 'all' ? tagFilters.every((t) => a.tags?.includes(t)) : !!a.tags?.some((t) => tagFilters.includes(t))
        }
        return true
      })
      .sort((a, b) => pinFirst(a, b) || cmp(a, b))
  }, [items, allProducts, loc, kw, tagFiltering, tagFilters, tagMode, sort, dir])

  const path = ['全部商品', ...trail.map((a) => a.name)]
  const picked = pickedId ? (allProducts.find((a) => a.id === pickedId) ?? null) : null
  const curLabel = path[path.length - 1]

  const confirm = (target: Asset | null = picked) => {
    if (!target) return
    onPick(target)
    onClose()
  }

  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-6 py-4">
        <h3 className="text-[16px] font-bold tracking-[-0.015em]">选择商品</h3>
        <div className="flex shrink-0 items-center gap-2">
          <InlineSearch size="md" surface="inset" value={q} onChange={setQ} placeholder={`搜索${curLabel}`} />
          <TagFilterBtn open={tagOpen} count={tagFilters.length} onClick={() => setTagOpen((o) => !o)} />
          <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
          <span className="mx-1 h-5 w-px bg-line-2" />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* 左侧目录树：商品库（全部）+ 文件夹分支 + 底部「未归档商品」 */}
        <aside className="flex w-60 shrink-0 flex-col gap-3 border-r border-line bg-surface py-4 pr-4 pl-6">
          <DirSearch value={dirQ} onChange={setDirQ} />
          <div className="scroll-hover -mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
            <ProductDirTree
              items={items}
              loc={loc}
              allCount={allProducts.length}
              open={tree.open}
              q={dirQ}
              onGo={go}
              onToggle={tree.toggle}
            />
          </div>
        </aside>

        {/* 右侧：仅展示商品（不显示文件夹），支持标签筛选、排序与悬浮预览 */}
        <main className="scroll-hover flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-bg px-6 py-4">
          <TagFilterPanel
            open={tagOpen}
            applied={tagFilters}
            mode={tagMode}
            heightClass="h-[312px]"
            confirmLeave
            readOnly
            onApply={(tags, m) => {
              setTagFilters(tags)
              setTagMode(m)
              setTagOpen(false)
            }}
            onClose={() => setTagOpen(false)}
          />

          <AppliedTagBar
            tags={tagFilters}
            mode={tagMode}
            total={products.length}
            onModeChange={setTagMode}
            onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
            onClear={() => setTagFilters([])}
          />

          {products.length ? (
            <MasonryGrid
              items={products}
              keyOf={(a) => a.id}
              ratio={cardRatio}
              extra={ASSET_CARD_EXTRA}
              min={176}
              max={4}
              gap={16}
              render={(a) => {
                const selected = pickedId === a.id
                const isCurrent = initial?.id === a.id
                const cardTags = (a.tags ?? []).filter((t) => validTagNames.has(t))
                const sub = productSubOf(a)
                return (
                  <div
                    onDoubleClick={() => confirm(a)}
                    className={`group/c relative -m-2 min-w-0 p-2 transition-[background-color,box-shadow] duration-300 ease-[var(--ease-ui8)] [&>article]:!m-0 [&>article]:!p-0 [&>article]:hover:!bg-transparent [&>article>div:first-child]:aspect-[var(--ar)] ${
                      selected
                        ? 'rounded-lg bg-surface shadow-[var(--shadow-card)]'
                        : 'rounded-xl hover:bg-surface/80'
                    }`}
                    style={{ '--ar': cardRatio(a) } as CSSProperties}
                  >
                    <MediaCard
                      bare
                      media={
                        a.src ? (
                          <img
                            src={a.src}
                            alt={a.name}
                            loading="lazy"
                            draggable={false}
                            className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]"
                          />
                        ) : null
                      }
                      title={
                        <>
                          <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold">
                            {isCurrent && (
                              <span className="flex shrink-0">
                                <Tag tone="accent">当前</Tag>
                              </span>
                            )}
                            <span className="truncate">{a.name}</span>
                          </span>
                          <p className="num mt-0.5 truncate text-[12px] text-fg-3" title={sub}>
                            {sub}
                          </p>
                          {cardTags.length > 0 && <CardTagBar tags={cardTags} rows={2} align="start" />}
                        </>
                      }
                      moreTitle={a.name}
                      onOpen={() => setPickedId(a.id)}
                    />
                    <span
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute top-3 left-3 z-[1] grid size-7 place-items-center rounded-xs bg-surface-2 [transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${selected ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100'}`}
                    >
                      <Box on={selected} onClick={() => setPickedId(selected ? null : a.id)} />
                    </span>
                    <button
                      type="button"
                      aria-label={`查看「${a.name}」商品详情`}
                      title="查看商品详情"
                      onClick={(e) => {
                        e.stopPropagation()
                        onPreview(a)
                      }}
                      className="absolute top-3 right-3 z-[1] grid size-7 place-items-center rounded-xs bg-surface-2 text-fg-2 opacity-0 shadow-[var(--shadow-1)] transition-[opacity,color,background-color] duration-200 group-hover/c:opacity-100 hover:bg-surface-3 hover:text-fg focus-visible:opacity-100"
                    >
                      <Eye size={15} />
                    </button>
                  </div>
                )
              }}
            />
          ) : (
            <PickerEmpty>
              {kw || tagFiltering ? '没有找到符合条件的商品' : '这个文件夹里还没有商品'}
            </PickerEmpty>
          )}
        </main>
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-line bg-surface px-6 py-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {picked ? (
            <>
              {picked.src && <img src={picked.src} alt="" draggable={false} className="size-8 shrink-0 rounded-sm bg-surface-2 object-cover ring-1 ring-line" />}
              <span className="min-w-0 truncate text-[13px] text-fg-3">
                已选择：<span className="font-medium text-fg">{picked.name}</span>
                <span className="ml-2">{productSubOf(picked)}</span>
              </span>
            </>
          ) : (
            <span className="truncate text-[13px] text-fg-3">请选择一个商品（支持双击卡片快速确认）</span>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Btn v="ghost" onClick={onClose}>
            取消
          </Btn>
          <Btn disabled={!picked} onClick={() => confirm(picked)}>
            确定
          </Btn>
        </div>
      </footer>
    </>
  )
}

/** 左侧商品库目录树：「全部商品」+ 文件夹分支 */
function ProductDirTree({
  items,
  loc,
  allCount,
  open,
  q,
  onGo,
  onToggle,
}: {
  items: Asset[]
  loc: string | null
  allCount: number
  open: Set<string>
  q: string
  onGo: (id: string | null) => void
  onToggle: (id: string, on?: boolean) => void
}) {
  const kw = q.trim().toLowerCase()
  const hits = useMemo(() => {
    if (!kw) return null
    const keep = new Set<string>()
    items
      .filter((a) => a.root === 'product' && a.kind === 'folder' && !a.deletedAt && a.name.toLowerCase().includes(kw))
      .forEach((f) => ancestors(items, f.id).forEach((x) => keep.add(x.id)))
    return keep
  }, [items, kw])

  const kids = (parent: string | null) => foldersOf(items, 'product', parent).filter((f) => !hits || hits.has(f.id))
  const tone = ASSET_TONE.product.text
  const countTail = (n: number) => <span className="num text-[11px] text-fg-3">{n}</span>

  const branch = (parent: string | null, depth: number): ReactNode =>
    kids(parent)
      .sort((a, b) => pinFirst(a, b) || a.name.localeCompare(b.name, 'zh'))
      .map((f) => {
        const has = kids(f.id).length > 0
        const expanded = has && (!!hits || open.has(f.id))
        const on = loc === f.id
        const Icon = expanded || on ? FolderOpen : Folder
        return (
          <div key={f.id}>
            <TreeRow
              depth={depth}
              open={expanded}
              expandable={has}
              selected={on}
              icon={<Icon size={16} className={tone} />}
              tail={countTail(countFiles(items, f))}
              onToggle={hits ? undefined : () => onToggle(f.id)}
              onClick={() => (onGo(f.id), has && !hits && onToggle(f.id, on ? !expanded : true))}
            >
              {f.name}
            </TreeRow>
            {expanded && <TreeGroup depth={depth}>{branch(f.id, depth + 1)}</TreeGroup>}
          </div>
        )
      })

  const root = rootOf('product')
  const rootOpen = kids(null).length > 0 && (!!hits || open.has('product'))

  return (
    <div role="tree" aria-label="商品库目录" className="space-y-1">
      <TreeRow
        depth={0}
        open={rootOpen}
        expandable={kids(null).length > 0}
        selected={loc === null}
        icon={<root.icon size={16} variant="solid" className={tone} />}
        tail={countTail(allCount)}
        onToggle={hits ? undefined : () => onToggle('product')}
        onClick={() => onGo(null)}
      >
        <span className="font-semibold text-fg">全部商品</span>
      </TreeRow>
      {rootOpen && <TreeGroup depth={0}>{branch(null, 1)}</TreeGroup>}
      {hits && hits.size === 0 && (
        <div className="px-2 pt-2 text-[12px] text-fg-3">没有匹配「{q.trim()}」的目录</div>
      )}
    </div>
  )
}
