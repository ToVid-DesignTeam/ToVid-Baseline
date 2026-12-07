import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ASSET_TONE, ActionBtn, AssetCard, AssetThumb, Breadcrumb, Btn, ChevronDown, ChevronUp, Eye, LayoutGrid, Modal, Plus, SortAction, Tag, X } from '@/aurora-kit'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { CardTagBar } from '@/pages/assets/AssetTagDrawer'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from '@/pages/assets/AssetTagFilter'
import { CreateProductModal } from '@/pages/assets/CreateProductModal'
import GlassFolder from '@/pages/assets/GlassFolder'
import InlineSearch from '@/pages/assets/InlineSearch'
import { PreviewModal } from '@/pages/assets/Modals'
import { ancestors, childrenOf, countFiles, isWithin, pinFirst, useAssets, type Asset } from '@/pages/assets/store'
import { useValidTagNames } from '@/pages/profile/tagStore'

const productSubOf = (a: Asset) => {
  const head = [a.brand, a.category?.[1] ?? '未分类', a.price != null ? `¥${a.price}` : null].filter(Boolean).join(' · ')
  return `${head} | ${a.photos?.length ?? a.pics ?? 1} 张图`
}

/**
 * 自主创作 · 选择商品弹窗（对齐新版资产中心 · 商品库单栏交互，取消左侧目录树）：
 * - 顶部栏：标题 + 搜索（根目录跨全库搜索）+ 标签过滤开关 + 排序 + 新建商品 + 关闭
 * - 主体区（bg-bg 层次与商品库主页面一致）：可展开标签过滤面板 + 已生效标签栏 + 面包屑 + 毛玻璃文件夹带 + 商品单选网格
 * - 选品增强：卡片展示品牌/类目/价格/图数与已打标签；悬浮可快速预览全角度图文详情；支持双击确认；支持页内新建商品并立即选中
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
  const [creating, setCreating] = useState(false)
  const [preview, setPreview] = useState<Asset | null>(null)

  return (
    <>
      <Modal open={open} onClose={onClose} variant="media" dismissible={!creating && !preview} label="选择商品">
        {open && (
          <PickerBody
            initial={value}
            onClose={onClose}
            onPick={onPick}
            onPreview={setPreview}
            creating={creating}
            setCreating={setCreating}
          />
        )}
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
  creating,
  setCreating,
}: {
  initial: Asset | null
  onClose: () => void
  onPick: (p: Asset) => void
  onPreview: (a: Asset) => void
  creating: boolean
  setCreating: (on: boolean) => void
}) {
  const { items } = useAssets()
  const validTagNames = useValidTagNames()
  const [folder, setFolder] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  // 标签过滤面板：弹窗内默认收起，避免打开即遮挡商品；开启并点击「过滤」后自动收起并保留顶部已选标签条
  const [tagOpen, setTagOpen] = useState(false)
  const [tagFilters, setTagFilters] = useState<string[]>([])
  const [tagMode, setTagMode] = useState<TagMatchMode>('any')
  // 根目录快速切换：按文件夹浏览（仅显示未归档商品）或平铺显示全部商品
  const [showAllProducts, setShowAllProducts] = useState(false)
  const [pickedId, setPickedId] = useState<string | null>(initial?.id ?? null)

  // 文件夹区：同资产库「我的文件夹」——默认显示第一行（按弹窗宽度自适应），支持行内搜索与展开/收起
  const [foldersOpen, setFoldersOpen] = useState(false)
  const [folderQ, setFolderQ] = useState('')
  const [boxW, setBoxW] = useState(0)
  const boxRo = useRef<ResizeObserver | null>(null)
  const boxRef = useCallback((el: HTMLElement | null) => {
    boxRo.current?.disconnect()
    if (!el) return
    const measure = () => setBoxW(el.clientWidth)
    boxRo.current = new ResizeObserver(measure)
    boxRo.current.observe(el)
    measure()
  }, [])

  // 当前目录被删除时自动回到根目录
  useEffect(() => {
    if (folder && !items.some((a) => a.id === folder && !a.deletedAt)) setFolder(null)
  }, [items, folder])

  const go = (id: string | null) => {
    setFolder(id)
    setQ('')
    setFolderQ('')
    setFoldersOpen(false)
    if (id !== null) setShowAllProducts(false)
  }

  const trail = ancestors(items, folder)
  const kw = q.trim().toLowerCase()
  const tagFiltering = tagFilters.length > 0
  // 搜索词、标签筛选、或开启「平铺全部商品」时，跨当前目录及全部子文件夹检索商品并隐藏文件夹区
  const flatProducts = tagFiltering || !!kw || (folder === null && showAllProducts)

  const allValidProducts = useMemo(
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

  const list = useMemo(() => {
    const cmp = sorter<Asset>(sort, dir, (a) => (a.kind === 'folder' ? 0 : 1))
    const base = flatProducts
      ? allValidProducts.filter((a) => folder === null || isWithin(items, a.parent, folder))
      : childrenOf(items, 'product', folder).filter((a) => a.kind === 'folder' || a.kind === 'product')
    return base
      .filter((a) => {
        if (kw) {
          const hay = [a.name, a.brand, a.category?.join(' '), a.crowd, ...(a.tags ?? [])].filter(Boolean).join(' ').toLowerCase()
          if (!hay.includes(kw)) return false
        }
        if (tagFiltering) {
          if (a.kind === 'folder') return false
          return tagMode === 'all' ? tagFilters.every((t) => a.tags?.includes(t)) : !!a.tags?.some((t) => tagFilters.includes(t))
        }
        return true
      })
      .sort((a, b) => pinFirst(a, b) || Number(b.kind === 'folder') - Number(a.kind === 'folder') || cmp(a, b))
  }, [items, allValidProducts, flatProducts, folder, kw, tagFiltering, tagFilters, tagMode, sort, dir])

  const folders = useMemo(() => list.filter((a) => a.kind === 'folder'), [list])
  const products = useMemo(() => list.filter((a) => a.kind === 'product'), [list])

  const fq = folderQ.trim().toLowerCase()
  const shownFolders = fq ? folders.filter((a) => a.name.toLowerCase().includes(fq)) : folders
  // 文件夹网格：每列 >= 168px、最多 6 列、间距 16px，铺满弹窗宽度
  const folderPerRow = boxW ? Math.max(1, Math.min(6, Math.floor((boxW + 16) / 184))) : 5
  const folderOverflow = shownFolders.length > folderPerRow
  const foldersExpanded = foldersOpen || !!fq
  const visibleFolders = foldersExpanded ? shownFolders : shownFolders.slice(0, folderPerRow)
  // 商品网格：每列 >= 188px、最多 5 列、间距 16px
  const productPerRow = boxW ? Math.max(1, Math.min(5, Math.floor((boxW + 16) / 204))) : 5

  const picked = pickedId ? (items.find((a) => a.id === pickedId && !a.deletedAt && a.kind === 'product') ?? null) : null
  const pickedTrail = picked?.parent ? ancestors(items, picked.parent) : []
  const hasNestedProducts = folder === null && allValidProducts.length > products.length && !flatProducts
  const curDirName = trail.length ? trail[trail.length - 1].name : '全部商品'

  const confirm = (target: Asset | null = picked) => {
    if (!target) return
    onPick(target)
    onClose()
  }

  return (
    <>
      {/* 顶部栏：标题 + 搜索 + 标签过滤 + 排序 + 新建商品 + 关闭 */}
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-6 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <h3 className="text-[16px] font-bold tracking-[-0.015em]">选择商品</h3>
          <span className="num rounded-xs bg-surface-2 px-2 py-0.5 text-[12px] text-fg-3">
            共 {allValidProducts.length} 个商品
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <InlineSearch size="md" surface="inset" value={q} onChange={setQ} placeholder={`搜索${curDirName}（支持品牌 / 类目）`} />
          <TagFilterBtn open={tagOpen} count={tagFilters.length} onClick={() => setTagOpen((o) => !o)} />
          <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
          <ActionBtn
            primary={ASSET_TONE.product.primary}
            icon={<Plus size={16} />}
            onClick={() => setCreating(true)}
          >
            新建商品
          </ActionBtn>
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

      {/* 主体：使用 bg-bg 画布底色，保持与新版资产中心·商品库一致的明暗层次 */}
      <div ref={boxRef} className="scroll-hover min-h-0 flex-1 overflow-y-auto bg-bg px-6 py-4">
        <div className="flex min-w-0 flex-col gap-5">
          {folder && (
            <Breadcrumb path={['商品库', ...trail.map((a) => a.name)]} onGo={(d) => go(d === 0 ? null : trail[d - 1].id)} />
          )}

          <TagFilterPanel
            open={tagOpen}
            applied={tagFilters}
            mode={tagMode}
            heightClass="h-[312px]"
            confirmLeave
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

          {/* 文件夹区：无搜索 / 无标签筛选 / 未开启平铺全部时显示，沿用商品库毛玻璃文件夹 */}
          {!flatProducts && folders.length > 0 && (
            <section className="flex min-w-0 flex-col gap-3">
              <div className="flex h-8 items-center gap-2">
                <span className="text-[14px] font-semibold">{folder ? '子文件夹' : '商品文件夹'}</span>
                <span className="num text-[12px] text-fg-3">{fq ? `${shownFolders.length} / ${folders.length}` : folders.length}</span>
                <div className="ml-auto flex items-center gap-1">
                  <InlineSearch key={`f:${folder ?? ''}`} surface="card" value={folderQ} onChange={setFolderQ} placeholder="搜索文件夹" />
                  {folderOverflow && !fq && (
                    <Btn v="ghost" s="sm" aria-expanded={foldersExpanded} onClick={() => setFoldersOpen((o) => !o)}>
                      {foldersExpanded ? '收起' : '展开'}
                      {foldersExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </Btn>
                  )}
                </div>
              </div>
              {shownFolders.length ? (
                <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${folderPerRow}, minmax(0, 1fr))` }}>
                  {visibleFolders.map((a) => (
                    <div key={a.id} className="min-w-0">
                      <AssetCard
                        media={<GlassFolder a={a} items={items} />}
                        title={a.name}
                        sub={`${countFiles(items, a)} 个商品`}
                        ratio="5 / 4"
                        onOpen={() => go(a.id)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid h-24 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">
                  没有找到包含「{folderQ.trim()}」的文件夹
                </div>
              )}
            </section>
          )}

          {/* 商品区：单选卡片 + 关键选品信息 + 已打标签 + 悬浮详情预览 */}
          <section className="flex min-w-0 flex-col gap-3">
            <div className="flex h-8 items-center gap-2">
              <span className="text-[14px] font-semibold">
                {tagFiltering || kw ? '筛选结果' : showAllProducts && !folder ? '全部商品' : folder ? '文件夹内容' : '未归档商品'}
              </span>
              <span className="num text-[12px] text-fg-3">{products.length}</span>
              {folder === null && !tagFiltering && !kw && (hasNestedProducts || showAllProducts) && (
                <button
                  type="button"
                  onClick={() => setShowAllProducts((v) => !v)}
                  className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-[12px] font-medium text-fg-2 transition-colors hover:bg-surface hover:text-accent"
                >
                  <LayoutGrid size={14} />
                  {showAllProducts ? '按文件夹浏览' : `展开全部商品 (${allValidProducts.length})`}
                </button>
              )}
            </div>

            {products.length ? (
              <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${productPerRow}, minmax(0, 1fr))` }}>
                {products.map((a) => {
                  const selected = pickedId === a.id
                  const isCurrent = initial?.id === a.id
                  const cardTags = (a.tags ?? []).filter((t) => validTagNames.has(t))
                  const sub = productSubOf(a)
                  return (
                    <div
                      key={a.id}
                      onDoubleClick={() => confirm(a)}
                      className="group/pick relative min-w-0"
                    >
                      <AssetCard
                        media={<AssetThumb src={a.src} alt={a.name} ratio={a.w && a.h ? a.w / a.h : 1} />}
                        title={
                          <>
                            <h4 className="flex min-w-0 items-center justify-center gap-1.5 text-[14px] leading-5 font-semibold tracking-[-0.01em]">
                              {isCurrent && (
                                <span className="flex shrink-0">
                                  <Tag tone="accent">当前</Tag>
                                </span>
                              )}
                              <span className="truncate">{a.name}</span>
                            </h4>
                            <p className="num mt-0.5 truncate text-[12px] text-fg-3" title={sub}>
                              {sub}
                            </p>
                            {cardTags.length > 0 && <CardTagBar tags={cardTags} />}
                          </>
                        }
                        moreTitle={a.name}
                        selected={selected}
                        onSelect={(on) => setPickedId(on ? a.id : null)}
                        onOpen={() => setPickedId(a.id)}
                      />
                      {/* 右上角悬浮预览：可查看全部视角图片、卖点参数、类目与附件，不干扰点卡选中 */}
                      <button
                        type="button"
                        aria-label={`查看「${a.name}」商品详情`}
                        title="查看商品详情"
                        onClick={(e) => {
                          e.stopPropagation()
                          onPreview(a)
                        }}
                        className="absolute top-3 right-3 z-[2] grid size-7 place-items-center rounded-xs bg-surface-2 text-fg-2 opacity-0 shadow-[var(--shadow-1)] transition-[opacity,color,background-color] duration-200 group-hover/pick:opacity-100 hover:bg-surface-3 hover:text-fg focus-visible:opacity-100"
                      >
                        <Eye size={15} />
                      </button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg bg-surface px-6 text-center text-[13px] text-fg-3">
                <span>
                  {tagFiltering || kw
                    ? '没有找到符合当前筛选条件的商品'
                    : folder
                      ? '这个文件夹里还没有商品'
                      : '当前目录暂无未归档商品，可进入上方文件夹查看或切换为全部商品'}
                </span>
                {folder === null && !tagFiltering && !kw && allValidProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllProducts(true)}
                    className="text-[12px] font-medium text-accent hover:underline"
                  >
                    查看全部 {allValidProducts.length} 个商品
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* 底部栏：已选商品摘要（含所在目录快捷定位）+ 取消 / 确定 */}
      <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-line bg-surface px-6 py-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {picked ? (
            <>
              {picked.src && (
                <img src={picked.src} alt="" draggable={false} className="size-9 shrink-0 rounded-sm bg-surface-2 object-cover ring-1 ring-line" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-fg">已选：{picked.name}</span>
                  {pickedTrail.length > 0 && picked.parent !== folder && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllProducts(false)
                        go(picked.parent)
                      }}
                      className="shrink-0 text-[12px] text-accent hover:underline"
                    >
                      定位到「{pickedTrail.map((x) => x.name).join(' / ')}」
                    </button>
                  )}
                </div>
                <p className="num truncate text-[12px] text-fg-3">{productSubOf(picked)}</p>
              </div>
            </>
          ) : (
            <span className="truncate text-[13px] text-fg-3">点击商品卡片进行选择（支持双击快速确认）</span>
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

      <CreateProductModal
        parent={folder}
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(created) => {
          setPickedId(created.id)
          setCreating(false)
        }}
      />
    </>
  )
}
