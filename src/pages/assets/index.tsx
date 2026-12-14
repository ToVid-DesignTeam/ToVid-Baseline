import { useEffect, useMemo, useRef, useState } from 'react'
import { ASSET_TONE, ActionBtn, ArrowUp, Btn, Building2, ChevronDown, FolderInput, MasonryGrid, BatchBar, ConfirmModal, Menu, MenuItem, Mic, Plus, TagIcon, TopBar, UnderlineTabs, WxAiImage, WxCopy, WxCut, WxDelete, WxEdit, WxMove, WxUploadAsset, toast, SortAction } from '@/aurora-kit'
import AssetDragLayer from './AssetDragLayer'
import { useAssetDragState } from './drag'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { STORAGE_FULL_TIP, useStorage } from '@/app/storage'
import VoiceFilterBar, { matchVoice, voiceFiltering as isVoiceFiltering, type VoiceFilter } from './VoiceFilterBar'
import AiImageModal from './AiImageModal'
import RecordModal from './RecordModal'
import AssetItem, { ASSET_CARD_EXTRA, cardRatio } from './AssetItem'
import { EmptyAssets } from './EmptyStates'
import InlineSearch from './InlineSearch'
import FolderTree from './FolderTree'
import { BatchTagDrawer } from './AssetTagDrawer'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from './AssetTagFilter'
import CreateHumanModal, { RegenHumanModal } from './CreateHumanModal'
import HumanFamilyModal from './HumanFamilyModal'
import { CreateProductModal } from './CreateProductModal'
import { HAS_ENTERPRISE, OTHERS_DELETE_TIP, useCanManageAll, useCurrentSpace, useUser } from '@/app/user'
import { EditModal, MigrateModal, MoveModal, PreviewModal, downloadAsset } from './Modals'
import { UploadMaterialModal } from './UploadMaterialModal'
import { ME, MEMBERS, ancestors, childrenOf, clearCut, createFolder, derivedOf, isWithin, move, ownsRemoval, paste, pinFirst, remove, rename, rootOf, setClip, useAssets, type Asset, type Kind, type RootId } from './store'
import CreatorFilterAction, { type CreatorOption } from './CreatorFilterAction'

const TYPES: Record<string, Kind> = { 视频: 'video', 图片: 'image', 音频: 'audio', 音色: 'voice' }
const MATERIAL_TYPE_TABS = ['全部', ...Object.keys(TYPES)]
/** 「类型」排序顺序 */
const KIND_ORDER: Kind[] = ['folder', 'video', 'image', 'audio', 'voice', 'human', 'product']
const ROOTS: RootId[] = ['material', 'product', 'human']
const ROOT_TABS = ROOTS.map((id) => rootOf(id).name)
type Loc = { root: RootId; folder: string | null }
/** 未设置标签筛选时的稳定空数组（避免每次渲染生成新数组导致列表重算） */
const NO_TAGS: string[] = []


/**
 * 资产库（一级页面）：顶部分库视图 + 单行文件夹带 + 当前目录资产。
 * 文件夹保持一行横向滚动，资产使用任务卡片结构的瀑布流（宽度一致，高度按资产原始比例）。
 */
export default function AssetsPage() {
  const pageRef = useRef<HTMLDivElement>(null)
  const scrollHost = useRef<HTMLElement | null>(null)
  const [showBackTop, setShowBackTop] = useState(false)
  const createMaterialRef = useRef<HTMLDivElement>(null)
  const [createMaterialOpen, setCreateMaterialOpen] = useState(false)
  const { items, clip } = useAssets()
  const [loc, setLoc] = useState<Loc>({ root: 'material', folder: null })
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [types, setTypes] = useState<string[]>([])
  const [creatorIds, setCreatorIds] = useState<string[]>([])
  const [voiceFilters, setVoiceFilters] = useState<VoiceFilter>({})
  // 标签过滤器：面板展开态 + 各资产库分别记忆的已生效过滤标签与匹配方式（切换资产库不清空，切回时恢复）
  // 标签筛选面板：进入资产库默认展开，可收起
  const [tagFilterOpen, setTagFilterOpen] = useState(true)
  const [tagFilterMap, setTagFilterMap] = useState<Partial<Record<Loc['root'], { tags: string[]; mode: TagMatchMode }>>>({})
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
  const [dirQ, setDirQ] = useState('')
  const [treeOpen, setTreeOpen] = useState<Set<string>>(() => new Set(ROOTS))
  const [moving, setMoving] = useState<string[] | null>(null)
  // 迁移到企业空间：仅个人空间下、且已加入企业时可用
  const [migrating, setMigrating] = useState<string[] | null>(null)
  const currentSpace = useCurrentSpace()
  const user = useUser()
  const enterprise = currentSpace.kind === 'enterprise'
  const canMigrate = !enterprise && HAS_ENTERPRISE
  const creators: CreatorOption[] = useMemo(
    () => [{ id: ME, name: user.name, avatar: user.avatar }, ...Object.entries(MEMBERS).map(([id, name]) => ({ id, name }))],
    [user.name, user.avatar],
  )
  // 存储空间已满：上传 / 生成 / 录音 / 新建前提醒清理不需要的内容
  const storageFull = useStorage().level === 'full'
  const withSpace = (f: () => void) => () => (storageFull ? toast.warning(STORAGE_FULL_TIP) : f())
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [preview, setPreview] = useState<Asset | null>(null)
  const [editing, setEditing] = useState<Asset | null>(null)
  const [creating, setCreating] = useState(false)
  // AI生图弹窗：null 关闭；from 为「重新生成」的来源图片
  const [aiImage, setAiImage] = useState<{ from?: Asset } | null>(null)
  const [recording, setRecording] = useState(false)
  // 新建数字人（全屏弹窗）：入口模式 + 衍生基底；重新生成为独立弹窗
  const [human, setHuman] = useState<{ mode: 'image' | 'derive'; base?: Asset } | null>(null)
  const [regen, setRegen] = useState<Asset | null>(null)
  // 带衍生形象的数字人详情（超大弹窗 + 衍生关系画布）
  const [family, setFamily] = useState<Asset | null>(null)
  const [uploading, setUploading] = useState(false)
  // 批量打标签抽屉
  const [batchTagging, setBatchTagging] = useState<Asset[] | null>(null)

  // GridLayout owns the vertical scroller; reveal the shortcut after one viewport.
  useEffect(() => {
    let node = pageRef.current?.parentElement ?? null
    while (node && !['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) node = node.parentElement
    if (!node) return
    const scroller = node
    scrollHost.current = scroller
    const update = () => setShowBackTop(scroller.scrollTop > scroller.clientHeight)
    scroller.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      scroller.removeEventListener('scroll', update)
      if (scrollHost.current === scroller) scrollHost.current = null
    }
  }, [])

  useEffect(() => {
    if (!createMaterialOpen) return
    const close = (e: MouseEvent) => !createMaterialRef.current?.contains(e.target as Node) && setCreateMaterialOpen(false)
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setCreateMaterialOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [createMaterialOpen])

  const root = rootOf(loc.root)
  const trail = ancestors(items, loc.folder)

  const go = (l: Loc) => {
    setTreeOpen((open) => new Set([...open, l.root, ...ancestors(items, l.folder).map((a) => a.id)]))
    setLoc(l)
    setSel(new Set())
    setQ('')
    setTypes([])
    setVoiceFilters({})
    setRenaming(null)
  }
  const toggleTree = (id: string, on?: boolean) =>
    setTreeOpen((open) => {
      const next = new Set(open)
      ;(on ?? !next.has(id)) ? next.add(id) : next.delete(id)
      return next
    })
  // 当前文件夹被删除 / 移走后回到根目录
  useEffect(() => {
    if (loc.folder && !items.some((a) => a.id === loc.folder && !a.deletedAt)) go({ root: loc.root, folder: null })
  }, [items]) // eslint-disable-line react-hooks/exhaustive-deps

  const kw = q.trim().toLowerCase()
  const material = loc.root === 'material'
  const tagState = tagFilterMap[loc.root]
  const tagFilters = tagState?.tags ?? NO_TAGS
  const tagMatchMode = tagState?.mode ?? 'any'
  const patchTagFilter = (p: (cur: { tags: string[]; mode: TagMatchMode }) => Partial<{ tags: string[]; mode: TagMatchMode }>) =>
    setTagFilterMap((m) => {
      const cur = m[loc.root] ?? { tags: [], mode: 'any' as TagMatchMode }
      return { ...m, [loc.root]: { ...cur, ...p(cur) } }
    })
  const setTagFilters = (f: string[] | ((prev: string[]) => string[])) => patchTagFilter((cur) => ({ tags: typeof f === 'function' ? f(cur.tags) : f }))
  const setTagMatchMode = (mode: TagMatchMode) => patchTagFilter(() => ({ mode }))
  const tagFiltering = tagFilters.length > 0
  const creatorFiltering = enterprise && creatorIds.length > 0
  // 素材库顶部「筛选 · 类型」选中「音色」后显示音色筛选栏（任意目录）
  const voiceDir = material && types.includes('音色')
  // 有筛选条件时隐藏文件夹，只看符合条件的音色（同全部项目）
  const voiceFiltering = voiceDir && isVoiceFiltering(voiceFilters)
  const list = useMemo(() => {
    const kinds = types.map((t) => TYPES[t])
    const cmp = sorter<Asset>(sort, dir, (a) => KIND_ORDER.indexOf(a.kind))
    // 顶部搜索与标签筛选覆盖当前页面下的全部层级，不含已删除文件夹内的内容。
    const base =
      tagFiltering || kw || loc.folder === null
        ? items.filter((a) => !a.deletedAt && a.root === loc.root && (loc.folder === null || isWithin(items, a.parent, loc.folder)) && ancestors(items, a.parent).every((x) => !x.deletedAt))
        : childrenOf(items, loc.root, loc.folder)
    return base
      // 衍生形象收纳在基底数字人卡片内，不单独展示
      // 音色筛选只作用于音色；同时选中其他类型时，其他类型照常显示
      .filter(
        (a) =>
          a.kind !== 'folder' &&
          !a.base &&
          (!kw || a.name.toLowerCase().includes(kw) || a.id === renaming) &&
          (!creatorFiltering || creatorIds.includes(a.by ?? ME)) &&
          (!kinds.length || kinds.includes(a.kind)) &&
          (!voiceFiltering || a.kind !== 'voice' || matchVoice(voiceFilters, a)) &&
          (!tagFiltering ||
            (a.kind !== 'folder' &&
              (tagMatchMode === 'all'
                ? tagFilters.every((t) => a.tags?.includes(t))
                : !!a.tags?.some((t) => tagFilters.includes(t))))),
      )
      .sort((a, b) => pinFirst(a, b) || Number(b.kind === 'folder') - Number(a.kind === 'folder') || cmp(a, b))
  }, [items, loc, kw, types, creatorFiltering, creatorIds, sort, dir, renaming, voiceFiltering, voiceFilters, tagFiltering, tagFilters, tagMatchMode])
  // 选中项只保留当前列表中可见的
  const picked = list.filter((a) => sel.has(a.id)).map((a) => a.id)
  // 选中项中的非文件夹资产（用于批量打标签）
  const pickedAssets = list.filter((a) => sel.has(a.id) && a.kind !== 'folder')
  // AI 生图中的卡片不参与选择
  const selectable = list.filter((a) => !a.gen)
  const assets = list
  const selecting = picked.length > 0
  // 选中项含系统文件夹（爆点切片）时，不可批量移动 / 剪切 / 删除 / 重命名
  const pickedLocked = picked.some((id) => list.find((a) => a.id === id)?.locked)
  // 删除权限：企业创作者只能删除自己创建的内容（含文件夹内全部内容、数字人衍生形象）
  const canManageAll = useCanManageAll()
  const canDelete = (ids: string[]) => canManageAll || ownsRemoval(items, ids)
  const askDelete = (ids: string[]) => (canDelete(ids) ? interrupt(() => setDeleting(ids))() : toast.warning(OTHERS_DELETE_TIP))
  const deletingItems = deleting ? items.filter((a) => deleting.includes(a.id)) : []
  const deletingFolder = deletingItems.some((a) => a.kind === 'folder')
  const deletingDesc = !deleting
    ? ''
    : deleting.length > 1
      ? deletingFolder
        ? `选中的 ${deleting.length} 项及文件夹内的所有内容都将被永久删除，删除后无法恢复。`
        : `选中的 ${deleting.length} 项都将被永久删除，删除后无法恢复。`
      : deletingFolder
        ? `文件夹「${deletingItems[0]?.name ?? ''}」及其中的所有内容都将被永久删除，删除后无法恢复。`
        : `「${deletingItems[0]?.name ?? ''}」将被永久删除，删除后无法恢复。`

  useEffect(() => {
    if (!selecting) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[aria-modal="true"]') && setSel(new Set())
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [selecting])

  const pick = (id: string, on: boolean) =>
    setSel((s) => {
      const x = new Set(s)
      on ? x.add(id) : x.delete(id)
      return x
    })
  const doClip = (mode: 'copy' | 'cut', ids: string[]) => {
    setClip(mode, ids, loc.root)
    toast.success(`已${mode === 'copy' ? '复制' : '剪切'} ${ids.length} 项，可在目标位置点击「粘贴」`)
    setSel(new Set())
  }
  /** 剪切后执行了其它操作（移动、复制、删除、编辑、新建、上传等），剪切状态失效 */
  const interrupt = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => {
    clearCut()
    f(...a)
  }
  /** 编辑：素材库文件为表单弹窗；文件夹为行内重命名；数字人 / 商品暂为行内重命名（编辑弹窗后续补充） */
  const editItem = interrupt((a: Asset) => (a.locked ? undefined : a.root === 'material' && a.kind !== 'folder' ? setEditing(a) : setRenaming(a.id)))
  const doPaste = (parent: string | null) => toast.success(`已粘贴 ${paste(parent)} 项`)
  const newFolder = (parent: string | null = null) => {
    clearCut()
    setQ('')
    setDirQ('')
    setTypes([])
    setVoiceFilters({})
    const id = createFolder(loc.root, parent)
    setTreeOpen((open) => new Set([...open, loc.root, ...(parent ? [parent] : [])]))
    go({ root: loc.root, folder: parent })
    setRenaming(id)
  }
  /** 当前资产库的主操作：素材库上传素材；商品库 / 数字人新建（存储空间已满时拦截） */
  const primaryAction = withSpace(material ? () => setUploading(true) : interrupt(() => (loc.root === 'human' ? setHuman({ mode: 'image' }) : setCreating(true))))
  // 拖拽移动：拖动已选中的卡片时整组移动，否则只移动该卡片
  const drag = useAssetDragState()
  // 系统文件夹不可拖动，整组拖动时自动排除
  const dragIds = (id: string) => (picked.includes(id) ? picked : [id]).filter((x) => !items.find((a) => a.id === x)?.locked)
  const dimGroup = drag.id && picked.includes(drag.id) ? picked : []
  /** 不可放置原因：空字符串表示可以放置 */
  const dropBlock = (id: string, target: string | null, root: RootId) => {
    const ids = dragIds(id)
    const list = items.filter((a) => ids.includes(a.id))
    if (!list.length) return '无法移动'
    if (list.some((a) => a.root !== root)) return '不能跨资产库移动'
    if (list.some((a) => a.id === target || isWithin(items, target, a.id))) return '不能移入自身'
    if (list.every((a) => a.parent === target)) return '已在此文件夹中'
    return ''
  }
  const canDropTo = (id: string, target: string | null, root: RootId) => !dropBlock(id, target, root)
  const dropTo = (id: string, target: string | null, root: RootId) => {
    if (!canDropTo(id, target, root)) return
    const ids = dragIds(id).filter((x) => items.find((a) => a.id === x)?.parent !== target)
    clearCut()
    move(ids, target)
    setSel(new Set())
    toast.success(`已移动 ${ids.length} 项至「${target ? items.find((a) => a.id === target)?.name : rootOf(root).name}」`)
  }

  const canPaste = !!clip && clip.root === loc.root && clip.ids.some((id) => items.some((a) => a.id === id && !a.deletedAt))
  const cutIds = clip?.mode === 'cut' ? clip.ids : []

  const path = [root.name, ...trail.map((a) => a.name)]

  return (
    <div ref={pageRef} className="flex min-w-0 flex-col gap-4 pb-6" style={{ gridColumn: '1 / -1' }}>
      <TopBar
        left={<UnderlineTabs tabs={ROOT_TABS} value={ROOTS.indexOf(loc.root)} onChange={(i) => go({ root: ROOTS[i], folder: null })} />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <InlineSearch size="md" surface="card" value={q} onChange={setQ} placeholder={`搜索${root.item}`} />
            {enterprise && <CreatorFilterAction members={creators} value={creatorIds} onChange={setCreatorIds} />}
            <TagFilterBtn open={tagFilterOpen} count={tagFilters.length} onClick={() => setTagFilterOpen((o) => !o)} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            {/* 主操作：主按钮样式，颜色取当前资产库主题色 */}
            {material ? (
              <div ref={createMaterialRef} className="relative">
                <ActionBtn primary="accent" icon={<Plus size={16} />} onClick={() => setCreateMaterialOpen((open) => !open)}>
                  新建素材
                  <ChevronDown size={16} className={`transition-transform duration-200 ${createMaterialOpen ? 'rotate-180' : ''}`} />
                </ActionBtn>
                {createMaterialOpen && (
                  <Menu className="right-0">
                    <MenuItem onClick={() => (setCreateMaterialOpen(false), withSpace(() => setUploading(true))())}>
                      <WxUploadAsset size={16} />
                      上传素材
                    </MenuItem>
                    <MenuItem onClick={() => (setCreateMaterialOpen(false), withSpace(interrupt(() => setAiImage({})))())}>
                      <WxAiImage size={16} />
                      AI生图
                    </MenuItem>
                    <MenuItem onClick={() => (setCreateMaterialOpen(false), withSpace(interrupt(() => setRecording(true)))())}>
                      <Mic size={16} />
                      在线录音
                    </MenuItem>
                  </Menu>
                )}
              </div>
            ) : (
              <ActionBtn primary={ASSET_TONE[loc.root].primary} icon={<Plus size={16} />} onClick={withSpace(interrupt(() => (loc.root === 'human' ? setHuman({ mode: 'image' }) : setCreating(true))))}>
                新建{root.item}
              </ActionBtn>
            )}
          </div>
        }
      />

      <main className="grid min-w-0 grid-cols-[240px_minmax(0,1fr)] items-start gap-4">
        <aside className={`sticky top-20 flex h-[calc(100dvh-6.5rem)] min-h-96 min-w-0 flex-col overflow-hidden rounded-lg bg-surface transition-shadow duration-300 ease-[var(--ease-ui8)] ${drag.id ? 'shadow-[var(--shadow-focus)]' : 'shadow-[var(--shadow-card)]'}`}>
          <div className="shrink-0 px-3 pt-3 pb-2">
            <InlineSearch value={dirQ} onChange={setDirQ} placeholder="搜索文件夹" className="!w-full" />
          </div>
          {/* 拖拽进行中：提示放置方式，目录面板以聚焦光环标出可放置区域 */}
          {drag.id && (
            <div role="status" className="anim-fade-down mx-3 mb-2 flex shrink-0 items-start gap-2 rounded-sm bg-accent-soft px-3 py-2 text-[12px] leading-5 text-fg-2">
              <FolderInput size={16} className="mt-0.5 shrink-0 text-accent" />
              <span>
                拖到目标文件夹上松开，移动 <span className="num font-semibold text-fg">{drag.count}</span> 项
                <span className="block text-fg-3">悬停可展开子文件夹 · Esc 取消</span>
              </span>
            </div>
          )}
          <nav data-asset-drop-scroll aria-label={`${root.name}文件夹菜单`} className="scroll-hover min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            <FolderTree
              items={items}
              loc={loc}
              open={treeOpen}
              q={dirQ}
              renaming={renaming}
              onGo={go}
              onToggle={toggleTree}
              onNewFolder={newFolder}
              onRenamed={(id, name) => (setRenaming(null), name && rename(id, name))}
              onDetail={(folder) => setPreview(folder)}
              onCopy={(folder) => doClip('copy', [folder.id])}
              onCut={(folder) => doClip('cut', [folder.id])}
              onPaste={(folder) => doPaste(folder?.id ?? null)}
              onMove={(folder) => interrupt(() => setMoving([folder.id]))()}
              onRename={(folder) => interrupt(() => setRenaming(folder.id))()}
              onDelete={(folder) => askDelete([folder.id])}
              canDelete={(folder) => canDelete([folder.id])}
              canPaste={canPaste}
              dropBlock={(id, to) => dropBlock(id, to.folder, to.root)}
              onDrop={(id, to) => dropTo(id, to.folder, to.root)}
            />
          </nav>
        </aside>
        <div className="flex min-w-0 flex-col gap-6">
          {/* 标签筛选位于文件夹上方：筛选结果为当前页面下的全部资产（含文件夹内） */}
          <TagFilterPanel
            open={tagFilterOpen}
            applied={tagFilters}
            mode={tagMatchMode}
            onApply={(tags, m) => (setTagFilters(tags), setTagMatchMode(m))}
            onClose={() => setTagFilterOpen(false)}
          />
          <AppliedTagBar
            tags={tagFilters}
            mode={tagMatchMode}
            total={assets.length}
            onModeChange={setTagMatchMode}
            onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
            onClear={() => setTagFilters([])}
          />

          {selecting && (
            <div className="sticky top-[72px] z-20">
              <BatchBar
                count={picked.length}
                total={selectable.length}
                onAll={(on) => setSel(new Set(on ? selectable.map((a) => a.id) : []))}
                onInvert={() => setSel(new Set(selectable.filter((a) => !sel.has(a.id)).map((a) => a.id)))}
                onClear={() => setSel(new Set())}
                actions={[
                  { label: '打标签', icon: <TagIcon size={16} />, disabled: !pickedAssets.length, onClick: () => setBatchTagging(pickedAssets) },
                  { label: '编辑', icon: <WxEdit size={16} />, disabled: picked.length > 1 || pickedLocked, onClick: () => (editItem(list.find((a) => a.id === picked[0])!), setSel(new Set())) },
                  { label: '移动', icon: <WxMove size={16} />, disabled: pickedLocked, onClick: interrupt(() => setMoving(picked)) },
                  ...(canMigrate ? [{ label: '迁移到企业空间', icon: <Building2 size={16} />, disabled: pickedLocked, onClick: interrupt(() => setMigrating(picked)) }] : []),
                  { label: '复制', icon: <WxCopy size={16} />, onClick: () => doClip('copy', picked) },
                  { label: '剪切', icon: <WxCut size={16} />, disabled: pickedLocked, onClick: () => doClip('cut', picked) },
                  { label: '删除', icon: <WxDelete size={16} />, danger: true, disabled: pickedLocked, onClick: () => askDelete(picked) },
                ]}
              />
            </div>
          )}

          <section className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold">
                {tagFiltering || creatorFiltering ? '筛选结果' : kw ? `匹配${root.item}` : loc.folder ? items.find((a) => a.id === loc.folder)?.name ?? '文件夹内容' : `全部${root.item}`}
              </span>
              <span className="num text-[12px] text-fg-3">{assets.length}</span>
            </div>
          {material && (
            <div role="tablist" aria-label="素材类型" className="flex flex-wrap items-center gap-2">
              {MATERIAL_TYPE_TABS.map((type) => {
                const selected = type === '全部' ? types.length === 0 : types[0] === type
                return (
                  <Btn
                    key={type}
                    role="tab"
                    aria-selected={selected}
                    v={selected ? 'primary' : 'secondary'}
                    s="sm"
                    className="min-w-14 !rounded-full"
                    onClick={() => {
                      setTypes(type === '全部' ? [] : [type])
                      if (type !== '音色') setVoiceFilters({})
                    }}
                  >
                    {type}
                  </Btn>
                )
              })}
            </div>
          )}
          {voiceDir && <VoiceFilterBar value={voiceFilters} onChange={setVoiceFilters} total={assets.filter((a) => a.kind === 'voice').length} />}
          {assets.length ? (
            // 瀑布流：卡片宽度一致，缩略图按资产原始比例适应高度（列数规则同 AutoGrid）
            <MasonryGrid
              items={assets}
              keyOf={(a) => a.id}
              ratio={cardRatio}
              extra={ASSET_CARD_EXTRA}
              min={232}
              max={5}
              gap={16}
              render={(a) => (
                <AssetItem
                  a={a}
                  items={items}
                  view="task"
                  selected={sel.has(a.id)}
                  selecting={selecting}
                  renaming={renaming === a.id}
                  onSelect={(on) => pick(a.id, on)}
                  onRenamed={(v) => (setRenaming(null), v && rename(a.id, v))}
                  drag={{
                    count: dragIds(a.id).length,
                    // 拖拽同组卡片 / 已剪切待粘贴的卡片：50% 透明度
                    dimmed: dimGroup.includes(a.id) || cutIds.includes(a.id),
                    canDrop: () => false,
                    onDropIn: () => {},
                  }}
                  ops={{
                    open: () => (a.kind === 'human' && derivedOf(items, a.id).length ? setFamily(a) : setPreview(a)),
                    edit: () => editItem(a),
                    move: interrupt(() => setMoving([a.id])),
                    migrate: canMigrate ? interrupt(() => setMigrating([a.id])) : undefined,
                    copy: () => doClip('copy', [a.id]),
                    cut: () => doClip('cut', [a.id]),
                    paste: canPaste ? () => doPaste(loc.folder) : undefined,
                    download: a.root === 'material' && a.kind !== 'folder' ? () => downloadAsset(a) : undefined,
                    derive: a.kind === 'human' ? interrupt(() => setHuman({ mode: 'derive', base: a })) : undefined,
                    regen: a.kind === 'human' ? interrupt(() => setRegen(a)) : a.root === 'material' && a.kind === 'image' && a.src ? interrupt(() => setAiImage({ from: a })) : undefined,
                    remove: canDelete([a.id]) ? interrupt(() => setDeleting([a.id])) : undefined,
                  }}
                />
              )}
            />
          ) : tagFiltering || creatorFiltering || voiceFiltering || kw || types.length ? (
            <div className="grid h-60 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">
              {tagFiltering ? `没有包含所选标签的${root.item}` : voiceFiltering ? '没有符合筛选条件的音色' : `没有找到符合条件的${root.item}`}
            </div>
          ) : (
            <EmptyAssets root={loc.root} inFolder={!!loc.folder} onAction={primaryAction} />
          )}
          </section>
        </div>
      </main>

      <AssetDragLayer />

      <Btn
        v="secondary"
        s="md"
        type="button"
        onClick={() => scrollHost.current?.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="回到顶部"
        title="回到顶部"
        tabIndex={showBackTop ? 0 : -1}
        aria-hidden={!showBackTop}
        className={`fixed right-6 bottom-10 z-30 !size-11 !rounded-full !p-0 shadow-[var(--shadow-3)] transition-all ${
          showBackTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <ArrowUp size={20} />
      </Btn>

      <MoveModal root={loc.root} ids={moving} onClose={() => (setMoving(null), setSel(new Set()))} />
      <MigrateModal root={loc.root} ids={migrating} onClose={() => (setMigrating(null), setSel(new Set()))} />
      <PreviewModal a={preview} onClose={() => setPreview(null)} />
      <EditModal a={editing} onClose={() => setEditing(null)} />
      <CreateProductModal parent={loc.folder} open={creating} onClose={() => setCreating(false)} />
      {/* 生成卡片落在当前目录；清空搜索 / 类型筛选，确保新卡片可见 */}
      {material && <UploadMaterialModal open={uploading} parent={loc.folder} place={path.join(' / ')} onClose={() => setUploading(false)} onDone={() => (clearCut(), setQ(''), setTypes([]), setVoiceFilters({}))} />}
      {material && <AiImageModal open={!!aiImage} from={aiImage?.from} parent={loc.folder} place={path.join(' / ')} onClose={() => setAiImage(null)} onStart={() => (setQ(''), setTypes([]), setVoiceFilters({}))} />}
      {material && <RecordModal open={recording} parent={loc.folder} place={path.join(' / ')} onClose={() => setRecording(false)} onSaved={() => (setQ(''), setTypes([]), setVoiceFilters({}))} />}
      <CreateHumanModal open={!!human} mode={human?.mode} base={human?.base} parent={loc.folder} onClose={() => setHuman(null)} />
      <RegenHumanModal open={!!regen} target={regen} onClose={() => setRegen(null)} />
      <HumanFamilyModal human={family} onClose={() => setFamily(null)} />
      <BatchTagDrawer assets={batchTagging} open={!!batchTagging?.length} onClose={() => setBatchTagging(null)} onDone={() => setSel(new Set())} />
      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="确定删除吗？"
        desc={deletingDesc}
        confirm="删除"
        onConfirm={() => {
          if (!canDelete(deleting!)) return void toast.warning(OTHERS_DELETE_TIP)
          remove(deleting!)
          setSel(new Set())
          toast.success(deleting!.length > 1 ? `已删除 ${deleting!.length} 项` : '已删除')
        }}
      />
    </div>
  )
}
