import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ActionBtn, BatchBar, Breadcrumb, Btn, ChevronDown, ChevronUp, ConfirmModal, MasonryGrid, Menu, MenuItem, PageTitle, SearchAction, TopBar, Trash2, WxDelete, WxEdit, WxExport, lastDays, todayNo, toast, SortAction } from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import { MEDIA_DIMS, VIDEO_TYPES, activeCount, demoPick, durOf, ratioOf, resOf, type FilterDim, type FilterValue, type MediaMeta } from '@/components/AdvancedFilter'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import AnalysisDrawer from '@/pages/ad-compass/Analysis'
import { ACCOUNTS, daysOf, materialRows, useCompass, type MaterialRow } from '@/pages/ad-compass/data'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from '@/pages/assets/AssetTagFilter'
import FolderSearch from '@/pages/assets/FolderSearch'
import { download } from '@/pages/assets/Modals'
import { WORK_CARD_EXTRA, WorkCard, WorkDetail, WorksTrash, workRatio } from './Parts'
import { SOURCES, childrenOf, remove, rename, sourceOf, useWorks, type Work } from './store'

/** 一级列表筛选维度：作品来源（含画布 / 一键梦工厂产出）+ 通用视频维度 */
const DIMS: FilterDim[] = [{ key: 'source', label: '作品来源', options: [...SOURCES.map((s) => s.name), '画布', '一键梦工厂'] }, ...MEDIA_DIMS]
/** 视频的筛选元数据：时长 / 分辨率 / 比例取自作品本身，视频类型暂按示例映射 */
const metaOf = (w: Work) => ({ source: sourceOf(w.source).name, dur: w.duration, w: w.w, h: w.h, type: demoPick(w.id, VIDEO_TYPES) })

function matchSysTag(m: MediaMeta, key: string, opt: string): boolean {
  switch (key) {
    case 'source':
      return m.source === opt
    case 'dur':
      return m.dur !== undefined && durOf(m.dur) === opt
    case 'res':
      return Boolean(m.w && m.h && resOf(m.w, m.h) === opt)
    case 'ratio':
      return Boolean(m.w && m.h && ratioOf(m.w, m.h) === opt)
    case 'type':
      return m.type === opt
    default:
      return false
  }
}

/**
 * 我的作品：
 * #/works          一级：视频 + 任务文件夹（批量复刻 / 切片裂变产出多个视频）
 * #/works/<id>     二级：文件夹内视频列表（无筛选）；一级列表上方为多行高级筛选，任务文件夹内任一视频符合即保留
 * 卡片与详情弹窗与资产库一致：任务文件夹单独一栏（默认一行，可展开 / 搜索），视频为按原始比例的瀑布流（1440 导航展开 4 列、收起 5 列）。
 */
export default function WorksPage() {
  const [sub] = useSubPath()
  const list = useWorks()
  const folder = sub ? list.find((w) => w.id === sub && w.kind === 'folder' && !w.deletedAt) : undefined
  // 切换层级时重置列表状态
  return <WorksList key={folder?.id ?? 'root'} folder={folder} missing={!!sub && !folder} list={list} />
}

function WorksList({ folder, missing, list }: { folder?: Work; missing: boolean; list: Work[] }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [filters, setFilters] = useState<FilterValue>({})
  // 标签筛选面板：与资产库一致，进入页面默认展开，可收起
  const [tagFilterOpen, setTagFilterOpen] = useState(true)
  const [tagFilters, setTagFilters] = useState<string[]>([])
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
  // 任务文件夹区：与资产库一致，默认只显示一行（可展开全部）+ 按名称搜索；按容器宽度计算一行可放的数量
  const [foldersOpen, setFoldersOpen] = useState(false)
  const [folderQ, setFolderQ] = useState('')
  const [folderW, setFolderW] = useState(0)
  const folderRo = useRef<ResizeObserver | null>(null)
  const folderBox = useCallback((el: HTMLElement | null) => {
    folderRo.current?.disconnect()
    if (!el) return
    const measure = () => setFolderW(el.clientWidth)
    folderRo.current = new ResizeObserver(measure)
    folderRo.current.observe(el)
    measure()
  }, [])
  const [preview, setPreview] = useState<Work | null>(null)
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [trash, setTrash] = useState(false)
  // 素材分析：复用投放罗盘的素材分析抽屉（演示：取默认千川账户近 7 天数据，按作品名称稳定对应一条素材）
  const compass = useCompass()
  const today = todayNo()
  const [analyze, setAnalyze] = useState<MaterialRow | null>(null)
  const openAnalysis = (w: Work) => {
    const rows = materialRows(daysOf(ACCOUNTS[0], lastDays(7), compass.ver, today))
    if (!rows.length) return void toast.info('暂无千川投放数据')
    const k = [...w.name].reduce((a, c) => a + c.charCodeAt(0), 0) % rows.length
    setAnalyze({ ...rows[k], name: w.name })
  }

  const kw = q.trim().toLowerCase()
  const sysCount = activeCount(filters)
  const filtering = sysCount > 0
  const tagFiltering = tagFilters.length > 0
  const anyFiltering = tagFiltering || filtering
  const shown = useMemo(() => {
    // 页面顶部下拉字段筛选：无「同时满足」，所选下拉条件按「任意满足」生效
    const sysPairs = DIMS.flatMap((d) => (filters[d.key] ?? []).map((opt) => [d.key, opt] as const))
    const hitDropdown = (w: Work) => {
      if (!filtering) return true
      if (w.kind === 'folder') {
        const selfSource = sourceOf(w.source).name
        if (sysPairs.some(([k, opt]) => k === 'source' && opt === selfSource)) return true
        return childrenOf(list, w.id).some((c) => sysPairs.some(([k, opt]) => matchSysTag(metaOf(c), k, opt)))
      }
      const m = metaOf(w)
      return sysPairs.some(([k, opt]) => matchSysTag(m, k, opt))
    }
    // 标签筛选：一级为全部作品（含任务文件夹内的视频，不含已删除文件夹内的），文件夹内为该文件夹下的视频
    const base =
      tagFiltering && !folder
        ? list.filter((w) => !w.deletedAt && w.kind !== 'folder' && (!w.parent || list.some((p) => p.id === w.parent && !p.deletedAt)))
        : childrenOf(list, folder?.id ?? null)
    return base
      .filter((w) => {
        if (kw && !w.name.toLowerCase().includes(kw) && w.id !== renaming) return false
        if (!hitDropdown(w)) return false
        if (!tagFiltering) return true
        if (w.kind === 'folder') return false
        return tagMatchMode === 'all'
          ? tagFilters.every((t) => w.tags?.includes(t))
          : Boolean(w.tags?.some((t) => tagFilters.includes(t)))
      })
      // 类型：任务文件夹在前、单个视频在后，同类按来源顺序
      .sort(sorter<Work>(sort, dir, (w) => (w.kind === 'folder' ? 0 : 10) + SOURCES.findIndex((s) => s.id === w.source)))
  }, [list, folder, kw, filters, filtering, tagFiltering, sort, dir, renaming, tagFilters, tagMatchMode])
  const picked = shown.filter((w) => sel.has(w.id)).map((w) => w.id)
  const selecting = picked.length > 0
  // 任务文件夹与视频分区展示（与资产库一致）
  const workFolders = shown.filter((w) => w.kind === 'folder')
  const videos = shown.filter((w) => w.kind !== 'folder')
  const fq = folderQ.trim().toLowerCase()
  const shownFolders = fq ? workFolders.filter((w) => w.name.toLowerCase().includes(fq)) : workFolders
  // 一行的文件夹数：与作品瀑布流同一分列规则（每列 ≥ 232、最多 5 列、间距 16），文件夹与作品卡片列宽一致
  const perRow = folderW ? Math.max(1, Math.min(5, Math.floor((folderW + 16) / 248))) : 4
  const folderOverflow = shownFolders.length > perRow
  // 正在重命名的文件夹不在第一行时自动展开；搜索时显示全部匹配结果
  const renamingHidden = !!renaming && shownFolders.findIndex((w) => w.id === renaming) >= perRow
  const foldersExpanded = foldersOpen || !!fq || renamingHidden
  const visibleFolders = foldersExpanded ? shownFolders : shownFolders.slice(0, perRow)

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
  const dl = (ids: string[]) => {
    const items = list.filter((w) => ids.includes(w.id))
    if (items.length === 1 && items[0].kind === 'video' && items[0].src) return download(items[0].src, items[0].name)
    const n = items.reduce((c, w) => c + (w.kind === 'folder' ? childrenOf(list, w.id).length : 1), 0)
    toast.success(`已开始下载 ${n} 个视频`)
  }
  /** 作品 / 任务文件夹卡片（两个分区共用） */
  const card = (w: Work) => (
    <WorkCard
      w={w}
      list={list}
      selected={sel.has(w.id)}
      selecting={selecting}
      renaming={renaming === w.id}
      onSelect={(on) => pick(w.id, on)}
      onRenamed={(v) => (setRenaming(null), v && rename(w.id, v))}
      ops={{
        open: () => (w.kind === 'folder' ? navigate(`works/${w.id}`) : setPreview(w)),
        rename: () => setRenaming(w.id),
        download: () => dl([w.id]),
        remove: () => setDeleting([w.id]),
        analyze: () => openAnalysis(w),
      }}
    />
  )

  return (
    <div className="g-sec content-start pb-10">
      <TopBar
        left={folder ? <Breadcrumb path={['我的作品', folder.name]} onGo={() => navigate('works')} /> : <PageTitle name="我的作品" />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={folder ? `搜索${folder.name}` : '搜索作品'} />
            <TagFilterBtn open={tagFilterOpen} count={tagFilters.length} onClick={() => setTagFilterOpen((o) => !o)} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            <ActionBtn icon={<Trash2 size={16} />} onClick={() => setTrash(true)}>
              回收站
            </ActionBtn>
          </div>
        }
      />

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
        total={shown.length}
        onModeChange={setTagMatchMode}
        onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
        onClear={() => setTagFilters([])}
      />

      {/* 一级列表顶部下拉筛选栏（无「同时满足」，所选条件统一按「任意满足」筛选） */}
      {!folder && !missing && (
        <WorkFilterBar dims={DIMS} value={filters} onChange={setFilters} total={shown.length} />
      )}

      {selecting && (
        <div className="sticky top-[72px] z-20">
          <BatchBar
            count={picked.length}
            total={shown.length}
            onAll={(on) => setSel(new Set(on ? shown.map((w) => w.id) : []))}
            onInvert={() => setSel(new Set(shown.filter((w) => !sel.has(w.id)).map((w) => w.id)))}
            onClear={() => setSel(new Set())}
            actions={[
              { label: '编辑', icon: <WxEdit size={16} />, disabled: picked.length > 1, onClick: () => (setRenaming(picked[0]), setSel(new Set())) },
              { label: '下载', icon: <WxExport size={16} />, onClick: () => dl(picked) },
              { label: '删除', icon: <WxDelete size={16} />, danger: true, onClick: () => setDeleting(picked) },
            ]}
          />
        </div>
      )}

      {missing ? (
        <Empty>
          文件夹不存在或已被删除 ·{' '}
          <a href="#/works" className="text-accent hover:underline">
            返回我的作品
          </a>
        </Empty>
      ) : shown.length ? (
        <>
          {workFolders.length > 0 && (
            <section ref={folderBox} className="flex min-w-0 flex-col gap-3">
              {/* 左侧标题 + 数量；右侧文件夹搜索（仅图标）+ 展开 / 收起（超出一行时显示） */}
              <div className="flex h-9 items-center gap-2">
                <span className="text-[14px] font-semibold">任务文件夹</span>
                <span className="num text-[12px] text-fg-3">{fq ? `${shownFolders.length} / ${workFolders.length}` : workFolders.length}</span>
                <div className="ml-auto flex items-center gap-1">
                  <FolderSearch value={folderQ} onChange={setFolderQ} />
                  {folderOverflow && !fq && (
                    <Btn v="ghost" s="sm" aria-expanded={foldersExpanded} onClick={() => setFoldersOpen((o) => !o)}>
                      {foldersExpanded ? '收起' : '展开'}
                      {foldersExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </Btn>
                  )}
                </div>
              </div>
              {shownFolders.length ? (
                <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
                  {visibleFolders.map((w) => (
                    <div key={w.id} className="min-w-0">
                      {card(w)}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid h-28 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">没有找到包含「{folderQ.trim()}」的文件夹</div>
              )}
            </section>
          )}
          {videos.length > 0 && (
            <section className="flex min-w-0 flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold">{tagFiltering ? '筛选结果' : folder ? '文件夹内容' : '作品'}</span>
                <span className="num text-[12px] text-fg-3">{videos.length}</span>
              </div>
              {/* 瀑布流：卡片宽度一致，缩略图按视频原始比例适应高度（与资产库一致） */}
              <MasonryGrid items={videos} keyOf={(w) => w.id} ratio={workRatio} extra={WORK_CARD_EXTRA} min={232} max={5} gap={16} render={card} />
            </section>
          )}
        </>
      ) : (
        <Empty>{tagFiltering ? '没有包含所选标签的作品' : anyFiltering || kw ? '没有找到符合条件的作品' : folder ? '文件夹内还没有视频' : '还没有作品，去万象智作开始创作吧'}</Empty>
      )}

      <WorkDetail w={preview} onClose={() => setPreview(null)} />
      <AnalysisDrawer m={analyze} acc={ACCOUNTS[0]} ver={compass.ver} today={today} onClose={() => setAnalyze(null)} />
      <WorksTrash open={trash} onClose={() => setTrash(false)} />
      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="移至回收站？"
        desc={deleting && deleting.length > 1 ? `选中的 ${deleting.length} 项将移至回收站，可在回收站中恢复。` : `「${list.find((w) => w.id === deleting?.[0])?.name ?? ''}」将移至回收站，可在回收站中恢复。`}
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

function Empty({ children }: { children: ReactNode }) {
  return <div className="grid h-60 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">{children}</div>
}

/** 页面顶部下拉字段筛选栏：作品来源 / 时长 / 分辨率 / 视频比例 / 视频类型（任意满足） */
function WorkFilterBar({
  dims,
  value,
  onChange,
  total,
}: {
  dims: FilterDim[]
  value: FilterValue
  onChange: (v: FilterValue) => void
  total: number
}) {
  const active = activeCount(value) > 0
  return (
    <section aria-label="作品筛选" className="flex min-h-12 min-w-0 flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2">
      <span className="mr-1 shrink-0 text-[13px] text-fg-3">筛选：</span>
      {dims.map((d) => (
        <WorkDimPicker
          key={d.key}
          d={d}
          sel={value[d.key] ?? []}
          onChange={(xs) => onChange({ ...value, [d.key]: xs })}
        />
      ))}
      <span className="ml-auto shrink-0 text-[13px] text-fg-3">
        {active ? (
          <>
            已筛选出 <span className="num font-semibold text-fg">{total}</span> 个作品
          </>
        ) : (
          <>
            共 <span className="num text-fg">{total}</span> 个作品
          </>
        )}
      </span>
      <span className="mx-2 h-3 w-px shrink-0 bg-line-2" />
      <button
        type="button"
        onClick={() => onChange({})}
        disabled={!active}
        className="shrink-0 text-[13px] text-fg-2 transition-colors hover:text-accent disabled:cursor-not-allowed disabled:text-fg-3 disabled:hover:text-fg-3"
      >
        清除筛选
      </button>
    </section>
  )
}

function WorkDimPicker({
  d,
  sel,
  onChange,
}: {
  d: FilterDim
  sel: string[]
  onChange: (xs: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const on = sel.length > 0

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

  const pick = (o: string) => {
    // 按选项顺序保存，多选时保持下拉展开，任意满足
    onChange(d.options.filter((x) => (x === o ? !sel.includes(o) : sel.includes(x))))
  }
  const clear = () => {
    onChange([])
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`flex h-8 max-w-56 items-center gap-1 rounded-sm border px-3 text-[13px] transition-colors ${
          on
            ? 'border-accent bg-accent-soft text-accent'
            : `border-transparent text-fg-2 hover:text-fg ${open ? 'bg-surface-3 text-fg' : 'bg-surface-2 hover:bg-surface-3'}`
        }`}
      >
        <span className={on ? '' : 'text-fg-3'}>{d.label}：</span>
        <span className="min-w-0 truncate">{on ? sel.join('、') : '全部'}</span>
        <ChevronDown size={16} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <Menu className="scroll-hover left-0 max-h-72 min-w-40 overflow-y-auto">
          <div role="listbox" aria-label={d.label} aria-multiselectable>
            <MenuItem on={!on} onClick={clear}>
              全部
            </MenuItem>
            {d.options.map((o) => (
              <MenuItem key={o} on={sel.includes(o)} onClick={() => pick(o)}>
                {o}
              </MenuItem>
            ))}
          </div>
        </Menu>
      )}
    </div>
  )
}
