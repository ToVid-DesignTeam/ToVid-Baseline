import { useEffect, useMemo, useRef, useState } from 'react'
import { ASSET_TONE, useAssetDrag, ActionBtn, AutoGrid, BatchBar, Breadcrumb, ChevronDown, ConfirmModal, Field, FilterAction, Menu, MenuItem, Mic, PageTitle, Plus, SearchAction, SpaceAction, TagIcon, TopBar, Trash2, WxAiImage, WxCopy, WxCut, WxDelete, WxDigitalHuman, WxEdit, WxMaterialLibrary, WxMove, WxNewFolder, WxPaste, WxProductLibrary, WxUploadAsset, X, toast, SortAction } from '@/aurora-kit'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import VoiceFilterBar, { matchVoice, voiceFiltering as isVoiceFiltering, type VoiceFilter } from './VoiceFilterBar'
import AiImageModal from './AiImageModal'
import RecordModal from './RecordModal'
import AssetItem from './AssetItem'
import { BatchTagDrawer } from './AssetTagDrawer'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from './AssetTagFilter'
import CreateHumanModal, { RegenHumanModal } from './CreateHumanModal'
import FolderTree, { type Loc } from './FolderTree'
import HumanFamilyModal from './HumanFamilyModal'
import { CreateProductModal } from './CreateProductModal'
import { EditModal, MoveModal, PreviewModal, TrashDrawer, downloadAsset } from './Modals'
import { UploadMaterialModal } from './UploadMaterialModal'
import { ancestors, childrenOf, clearCut, createFolder, derivedOf, isWithin, move, paste, pinFirst, remove, rename, rootOf, setClip, useAssets, type Asset, type Kind, type RootId } from './store'

const TYPES: Record<string, Kind> = { 文件夹: 'folder', 视频: 'video', 图片: 'image', 音频: 'audio', 音色: 'voice' }
/** 「类型」排序顺序 */
const KIND_ORDER: Kind[] = ['folder', 'video', 'image', 'audio', 'voice', 'human', 'product']


/**
 * 资产库（一级页面）：左侧资产目录树 + 右侧文件 / 文件夹列表。
 * 不套用 24 列栅格（只保留页面外边距 24）；卡片列表用 AutoGrid 自适应：1440 宽导航展开 4 列、收起 5 列。
 */
/** 全部资产顶栏「创建」下拉菜单：创建商品 / 数字人 / 素材库 */
function CreateAssetMenu({ onProduct, onHuman, onMaterial }: { onProduct: () => void; onHuman: () => void; onMaterial: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div ref={ref} className="relative">
      <ActionBtn primary="accent" icon={<Plus size={16} />} onClick={() => setOpen((o) => !o)}>
        创建
        <ChevronDown size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </ActionBtn>
      {open && (
        <Menu className="right-0">
          <MenuItem onClick={() => (setOpen(false), onProduct())}>
            <WxProductLibrary size={16} className={ASSET_TONE.product.text} />
            商品
          </MenuItem>
          <MenuItem onClick={() => (setOpen(false), onHuman())}>
            <WxDigitalHuman size={16} className={ASSET_TONE.human.text} />
            数字人
          </MenuItem>
          <MenuItem onClick={() => (setOpen(false), onMaterial())}>
            <WxMaterialLibrary size={16} className={ASSET_TONE.material.text} />
            素材库
          </MenuItem>
        </Menu>
      )}
    </div>
  )
}

export default function AssetsPage() {
  const { items, clip } = useAssets()
  const [loc, setLoc] = useState<Loc>({ root: 'all', folder: null })
  const [open, setOpen] = useState<Set<string>>(() => new Set(['product', 'human', 'material', 'motion']))
  const [q, setQ] = useState('')
  const [dirQ, setDirQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [types, setTypes] = useState<string[]>([])
  const [voiceFilters, setVoiceFilters] = useState<VoiceFilter>({})
  // 标签过滤器：面板展开态 + 已生效过滤标签
  const [tagFilterOpen, setTagFilterOpen] = useState(false)
  const [tagFilters, setTagFilters] = useState<string[]>([])
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
  const [moving, setMoving] = useState<string[] | null>(null)
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [preview, setPreview] = useState<Asset | null>(null)
  const [editing, setEditing] = useState<Asset | null>(null)
  const [trash, setTrash] = useState(false)
  const [creating, setCreating] = useState(false)
  // AI生图弹窗：null 关闭；from 为「重新生成」的来源图片
  const [aiImage, setAiImage] = useState<{ from?: Asset } | null>(null)
  const [recording, setRecording] = useState(false)
  // 新建数字人（全屏弹窗）：入口模式 + 衍生基底；重新生成为独立弹窗
  const [human, setHuman] = useState<{ mode: 'text' | 'derive'; base?: Asset } | null>(null)
  const [regen, setRegen] = useState<Asset | null>(null)
  // 带衍生形象的数字人详情（超大弹窗 + 衍生关系画布）
  const [family, setFamily] = useState<Asset | null>(null)
  const [uploading, setUploading] = useState(false)
  // 批量打标签抽屉
  const [batchTagging, setBatchTagging] = useState<Asset[] | null>(null)

  const root = rootOf(loc.root)
  const trail = ancestors(items, loc.folder)

  const toggle = (id: string, on?: boolean) =>
    setOpen((s) => {
      const x = new Set(s)
      ;(on ?? !x.has(id)) ? x.add(id) : x.delete(id)
      return x
    })
  const go = (l: Loc) => {
    setLoc(l)
    setSel(new Set())
    setQ('')
    setTypes([])
    setVoiceFilters({})
    setRenaming(null)
    // 展开所在位置的祖先目录
    setOpen((s) => new Set([...s, l.root, ...ancestors(items, l.folder).slice(0, -1).map((a) => a.id)]))
  }
  // 当前文件夹被删除 / 移走后回到根目录
  useEffect(() => {
    if (loc.folder && !items.some((a) => a.id === loc.folder && !a.deletedAt)) go({ root: loc.root, folder: null })
  }, [items]) // eslint-disable-line react-hooks/exhaustive-deps

  const kw = q.trim().toLowerCase()
  const tagFiltering = tagFilters.length > 0
  // 素材库顶部「筛选 · 类型」选中「音色」后显示音色筛选栏（任意目录）
  const voiceDir = loc.root === 'material' && types.includes('音色')
  // 有筛选条件时隐藏文件夹，只看符合条件的音色（同全部项目）
  const voiceFiltering = voiceDir && isVoiceFiltering(voiceFilters)
  const list = useMemo(() => {
    const kinds = types.map((t) => TYPES[t])
    const cmp = sorter<Asset>(sort, dir, (a) => KIND_ORDER.indexOf(a.kind))
    const base =
      loc.root === 'all'
        ? items.filter((a) => !a.deletedAt && (kw || tagFiltering ? a.kind !== 'folder' || a.parent === null : a.parent === null))
        : tagFiltering && loc.folder === null
          ? items.filter((a) => !a.deletedAt && a.root === loc.root && a.kind !== 'folder')
        : childrenOf(items, loc.root, loc.folder)
    return base
      // 衍生形象收纳在基底数字人卡片内，不单独展示
      // 音色筛选只作用于音色；同时选中其他类型时，其他类型照常显示
      .filter(
        (a) =>
          !a.base &&
          (!kw || a.name.toLowerCase().includes(kw) || a.id === renaming) &&
          (!kinds.length || kinds.includes(a.kind)) &&
          (!voiceFiltering || a.kind !== 'voice' || matchVoice(voiceFilters, a)) &&
          (!tagFiltering ||
            (a.kind !== 'folder' &&
              (tagMatchMode === 'all'
                ? tagFilters.every((t) => a.tags?.includes(t))
                : !!a.tags?.some((t) => tagFilters.includes(t))))),
      )
      .sort((a, b) => pinFirst(a, b) || Number(b.kind === 'folder') - Number(a.kind === 'folder') || cmp(a, b))
  }, [items, loc, kw, types, sort, dir, renaming, voiceFiltering, voiceFilters, tagFiltering, tagFilters, tagMatchMode])
  // 选中项只保留当前列表中可见的
  const picked = list.filter((a) => sel.has(a.id)).map((a) => a.id)
  // 选中项中的非文件夹资产（用于批量打标签）
  const pickedAssets = list.filter((a) => sel.has(a.id) && a.kind !== 'folder')
  // AI 生图中的卡片不参与选择
  const selectable = list.filter((a) => !a.gen)
  const selecting = picked.length > 0
  // 选中项含系统文件夹（爆点切片）时，不可批量移动 / 剪切 / 删除 / 重命名
  const pickedLocked = picked.some((id) => list.find((a) => a.id === id)?.locked)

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
    const targetRoot = loc.root === 'all' ? (items.find((a) => a.id === ids[0])?.root ?? 'material') : loc.root
    setClip(mode, ids, targetRoot)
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
  const newFolder = () => {
    if (loc.root === 'all') return
    clearCut()
    setQ('')
    setTypes([])
    setVoiceFilters({})
    setRenaming(createFolder(loc.root, loc.folder))
  }
  // 拖拽移动：拖动已选中的卡片时整组移动，否则只移动该卡片
  const drag = useAssetDrag()
  // 系统文件夹不可拖动，整组拖动时自动排除
  const dragIds = (id: string) => (picked.includes(id) ? picked : [id]).filter((x) => !items.find((a) => a.id === x)?.locked)
  const dimGroup = drag.id && picked.includes(drag.id) ? picked : []
  const canDropTo = (id: string, target: string | null, root: RootId) => {
    const ids = dragIds(id)
    const list = items.filter((a) => ids.includes(a.id))
    return list.length > 0 && list.every((a) => a.root === root && a.id !== target && !isWithin(items, target, a.id)) && list.some((a) => a.parent !== target)
  }
  const dropTo = (id: string, target: string | null, root: RootId) => {
    if (!canDropTo(id, target, root)) return
    const ids = dragIds(id).filter((x) => items.find((a) => a.id === x)?.parent !== target)
    clearCut()
    move(ids, target)
    setSel(new Set())
    toast.success(`已移动 ${ids.length} 项至「${target ? items.find((a) => a.id === target)?.name : rootOf(root).name}」`)
  }

  const canPaste = loc.root !== 'all' && !!clip && clip.root === loc.root && clip.ids.some((id) => items.some((a) => a.id === id && !a.deletedAt))
  const cutIds = clip?.mode === 'cut' ? clip.ids : []

  const path = [root.name, ...trail.map((a) => a.name)]
  const material = loc.root === 'material'
  const isAll = loc.root === 'all'
  const isGen = loc.root === 'motion'
  const moveRoot: RootId = loc.root === 'all' ? (items.find((a) => a.id === moving?.[0])?.root ?? 'material') : loc.root

  return (
    <div className="flex min-w-0 flex-col gap-4 pb-6" style={{ gridColumn: '1 / -1' }}>
      <TopBar
        // 根目录（无路径层级）只显示页面标题（16px）；进入文件夹后为面包屑
        left={path.length > 1 ? <Breadcrumb path={path} onGo={(d) => go({ root: loc.root, folder: d === 0 ? null : trail[d - 1].id })} /> : <PageTitle name={path[0]} />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={`搜索${path[path.length - 1]}`} />
            <TagFilterBtn open={tagFilterOpen} count={tagFilters.length} onClick={() => setTagFilterOpen((o) => !o)} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            {/* 取消「音色」类型时一并清空音色筛选 */}
            {material && <FilterAction groups={{ 类型: Object.keys(TYPES) }} value={types} onChange={(t) => (setTypes(t), !t.includes('音色') && setVoiceFilters({}))} />}
            {canPaste && (
              <ActionBtn active icon={<WxPaste size={16} />} onClick={() => doPaste(loc.folder)}>
                粘贴
              </ActionBtn>
            )}
            <ActionBtn icon={<Trash2 size={16} />} onClick={() => setTrash(true)}>
              回收站
            </ActionBtn>
            {isAll ? (
              <CreateAssetMenu
                onProduct={interrupt(() => setCreating(true))}
                onHuman={interrupt(() => setHuman({ mode: 'text' }))}
                onMaterial={interrupt(() => setUploading(true))}
              />
            ) : isGen ? null : (
              <>
                <ActionBtn icon={<WxNewFolder size={16} />} onClick={newFolder}>
                  新建文件夹
                </ActionBtn>
                {/* 主操作：主按钮样式，颜色取当前资产库主题色 */}
                {material ? (
                  <>
                    <ActionBtn icon={<Mic size={16} />} onClick={interrupt(() => setRecording(true))}>
                      在线录音
                    </ActionBtn>
                    <ActionBtn icon={<WxAiImage size={16} />} onClick={interrupt(() => setAiImage({}))}>
                      AI生图
                    </ActionBtn>
                    <ActionBtn primary={ASSET_TONE.material.primary} icon={<WxUploadAsset size={16} />} onClick={() => setUploading(true)}>
                      上传素材
                    </ActionBtn>
                  </>
                ) : (
                  <ActionBtn primary={ASSET_TONE[loc.root as RootId].primary} icon={<Plus size={16} />} onClick={interrupt(() => (loc.root === 'human' ? setHuman({ mode: 'text' }) : setCreating(true)))}>
                    新建{root.item}
                  </ActionBtn>
                )}
              </>
            )}
            <span className="mx-1 h-5 w-px bg-line-2" />
            <SpaceAction />
          </div>
        }
      />

      <div className="flex min-w-0 items-start gap-6">
        {/* 左侧：资产目录树（无底色，右侧纵向分割线与列表区分；吸顶，高度占满视口剩余空间） */}
        <aside className="sticky top-[72px] flex h-[calc(var(--app-vh)-110px)] w-60 shrink-0 flex-col gap-3 border-r border-line pr-4">
          <Field
            layout="icon"
            icon="search"
            placeholder="搜索目录"
            value={dirQ}
            onChange={setDirQ}
            className="shrink-0"
            suffix={
              dirQ && (
                <button onClick={() => setDirQ('')} aria-label="清除" className="mr-2 grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg">
                  <X size={16} />
                </button>
              )
            }
          />
          {/* 手风琴卷轴：折叠的根目录贴紧上下两端，当前根目录在中间展开并独立滚动 */}
          <div className="flex min-h-0 flex-1 flex-col">
            <FolderTree items={items} loc={loc} open={open} q={dirQ} onGo={go} onToggle={toggle} canDrop={(id, l) => canDropTo(id, l.folder, l.root)} onDrop={(id, l) => dropTo(id, l.folder, l.root)} />
          </div>
        </aside>

        {/* 右侧：文件 / 文件夹列表 */}
        <main className="flex min-w-0 flex-1 flex-col gap-3">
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
            total={list.length}
            onModeChange={setTagMatchMode}
            onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
            onClear={() => setTagFilters([])}
          />
          {voiceDir && <VoiceFilterBar value={voiceFilters} onChange={setVoiceFilters} total={list.filter((a) => a.kind === 'voice').length} />}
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
                  { label: '复制', icon: <WxCopy size={16} />, onClick: () => doClip('copy', picked) },
                  { label: '剪切', icon: <WxCut size={16} />, disabled: pickedLocked, onClick: () => doClip('cut', picked) },
                  { label: '删除', icon: <WxDelete size={16} />, danger: true, disabled: pickedLocked, onClick: interrupt(() => setDeleting(picked)) },
                ]}
              />
            </div>
          )}
          {list.length ? (
            // 卡片自带 8px 内边距（选中背景范围），网格外扩 8px 使缩略图与页面边缘对齐
            <AutoGrid min={196} max={8} gap={8} className="-mx-2">
              {list.map((a) => (
                <AssetItem
                  key={a.id}
                  a={a}
                  items={items}
                  selected={sel.has(a.id)}
                  selecting={selecting}
                  renaming={renaming === a.id}
                  onSelect={(on) => pick(a.id, on)}
                  onRenamed={(v) => (setRenaming(null), v && rename(a.id, v))}
                  drag={{
                    count: dragIds(a.id).length,
                    // 拖拽同组卡片 / 已剪切待粘贴的卡片：50% 透明度
                    dimmed: dimGroup.includes(a.id) || cutIds.includes(a.id),
                    canDrop: (id) => canDropTo(id, a.id, a.root),
                    onDropIn: (id) => dropTo(id, a.id, a.root),
                  }}
                  ops={{
                    open: () => (a.kind === 'folder' ? go({ root: a.root, folder: a.id }) : a.kind === 'human' && derivedOf(items, a.id).length ? setFamily(a) : setPreview(a)),
                    edit: () => editItem(a),
                    move: interrupt(() => setMoving([a.id])),
                    copy: () => doClip('copy', [a.id]),
                    cut: () => doClip('cut', [a.id]),
                    // 文件夹：粘贴到该文件夹内；文件：粘贴到当前目录
                    paste: canPaste ? () => doPaste(a.kind === 'folder' ? a.id : loc.folder) : undefined,
                    download: a.root === 'material' && a.kind !== 'folder' ? () => downloadAsset(a) : undefined,
                    derive: a.kind === 'human' ? interrupt(() => setHuman({ mode: 'derive', base: a })) : undefined,
                    regen: a.kind === 'human' ? interrupt(() => setRegen(a)) : a.root === 'material' && a.kind === 'image' && a.src ? interrupt(() => setAiImage({ from: a })) : undefined,
                    remove: interrupt(() => setDeleting([a.id])),
                  }}
                />
              ))}
            </AutoGrid>
          ) : (
            <div className="grid h-60 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">
              {tagFiltering ? `没有包含所选标签的${root.item}` : voiceFiltering ? '没有符合筛选条件的音色' : kw || types.length ? `没有找到符合条件的${root.item}` : loc.root === 'motion' ? '这里还是空的，可以新建文件夹' : `这里还是空的，可以新建文件夹或${material ? '上传素材' : `新建${root.item}`}`}
            </div>
          )}
        </main>
      </div>

      <MoveModal root={moveRoot} ids={moving} onClose={() => (setMoving(null), setSel(new Set()))} />
      <PreviewModal a={preview} onClose={() => setPreview(null)} />
      <EditModal a={editing} onClose={() => setEditing(null)} />
      <TrashDrawer root={loc.root} open={trash} onClose={() => setTrash(false)} />
      <CreateProductModal parent={loc.root === 'product' ? loc.folder : null} open={creating} onClose={() => setCreating(false)} />
      {/* 生成卡片落在当前目录；清空搜索 / 类型筛选，确保新卡片可见 */}
      <UploadMaterialModal open={uploading} parent={material ? loc.folder : null} place={material ? path.join(' / ') : '素材库'} onClose={() => setUploading(false)} onDone={() => (clearCut(), setQ(''), setTypes([]), setVoiceFilters({}))} />
      {material && <AiImageModal open={!!aiImage} from={aiImage?.from} parent={loc.folder} place={path.join(' / ')} onClose={() => setAiImage(null)} onStart={() => (setQ(''), setTypes([]), setVoiceFilters({}))} />}
      {material && <RecordModal open={recording} parent={loc.folder} place={path.join(' / ')} onClose={() => setRecording(false)} onSaved={() => (setQ(''), setTypes([]), setVoiceFilters({}))} />}
      <CreateHumanModal open={!!human} mode={human?.mode} base={human?.base} parent={loc.root === 'human' ? loc.folder : null} onClose={() => setHuman(null)} />
      <RegenHumanModal open={!!regen} target={regen} onClose={() => setRegen(null)} />
      <HumanFamilyModal human={family} onClose={() => setFamily(null)} />
      <BatchTagDrawer assets={batchTagging} open={!!batchTagging?.length} onClose={() => setBatchTagging(null)} onDone={() => setSel(new Set())} />
      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="移至回收站？"
        desc={deleting && deleting.length > 1 ? `选中的 ${deleting.length} 项将移至回收站，可在回收站中恢复。` : `「${items.find((a) => a.id === deleting?.[0])?.name ?? ''}」将移至回收站，可在回收站中恢复。`}
        confirm="删除"
        onConfirm={() => {
          remove(deleting!)
          setSel(new Set())
          toast.success(`已将 ${deleting!.length} 项移至回收站`)
        }}
      />
    </div>
  )
}
