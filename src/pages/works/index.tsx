import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ActionBtn, AutoGrid, BatchBar, Breadcrumb, ChevronDown, ConfirmModal, MasonryGrid, Menu, MenuItem, SearchAction, TopBar, Trash2, UnderlineTabs, WxDelete, WxEdit, WxExport, lastDays, todayNo, toast, SortAction } from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import { MEDIA_DIMS, VIDEO_TYPES, activeCount, demoPick, durOf, ratioOf, resOf, type FilterDim, type FilterValue, type MediaMeta } from '@/components/AdvancedFilter'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import AnalysisDrawer from '@/pages/ad-compass/Analysis'
import { ACCOUNTS, daysOf, materialRows, useCompass, type MaterialRow } from '@/pages/ad-compass/data'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from '@/pages/assets/AssetTagFilter'
import { download } from '@/pages/assets/Modals'
import { ProjectCard, ProjectHeader, WORK_CARD_EXTRA, WorkCard, WorkDetail, WorksTrash, workRatio } from './Parts'
import { SOURCES, childrenOf, remove, rename, sourceOf, useWorks, type Work } from './store'

/** 选项卡：独立作品（单独保存的视频）/ 项目作品（批量复刻、切片裂变、批量克隆一次产出的一组视频） */
type View = 'single' | 'projects'
const TABS = ['独立作品', '项目作品']
/** 筛选维度「作品来源」按选项卡区分：独立作品为单条创作来源（含画布 / 一键梦工厂），项目作品为批量产出来源；其余为通用视频维度 */
const DIMS: Record<View, FilterDim[]> = {
  single: [{ key: 'source', label: '作品来源', options: [...SOURCES.filter((s) => !s.multi).map((s) => s.name), '画布', '一键梦工厂'] }, ...MEDIA_DIMS],
  projects: [{ key: 'source', label: '作品来源', options: SOURCES.filter((s) => s.multi).map((s) => s.name) }, ...MEDIA_DIMS],
}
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

/** 标签筛选状态：在页面层统一保存，切换选项卡 / 进入项目时保留（在项目作品中筛选后进入项目，只看命中的视频） */
type TagFilter = { tags: string[]; mode: TagMatchMode; open: boolean }

/**
 * 我的作品：
 * #/works            独立作品（默认）：单独保存的视频，按原始比例瀑布流
 * #/works/projects   项目作品：批量复刻 / 切片裂变 / 批量克隆的项目，封面拼图卡等高网格
 * #/works/<id>       项目详情：顶部项目信息 + 项目内视频瀑布流
 * 顶栏左侧为「独立作品 / 项目作品」选项卡（项目详情为面包屑）；标签筛选面板默认展开，状态跨选项卡保留。
 */
export default function WorksPage() {
  const [sub] = useSubPath()
  const list = useWorks()
  const [tag, setTag] = useState<TagFilter>({ tags: [], mode: 'any', open: true })
  const view: View = sub === 'projects' ? 'projects' : 'single'
  const folder = sub && sub !== 'projects' ? list.find((w) => w.id === sub && w.kind === 'folder' && !w.deletedAt) : undefined
  const missing = !!sub && sub !== 'projects' && !folder
  // 切换选项卡 / 层级时重置列表状态（搜索、筛选、选择）；标签筛选保留
  return <WorksList key={folder?.id ?? (missing ? 'missing' : view)} view={view} folder={folder} missing={missing} list={list} tag={tag} setTag={setTag} />
}

function WorksList({ view, folder, missing, list, tag, setTag }: { view: View; folder?: Work; missing: boolean; list: Work[]; tag: TagFilter; setTag: (f: (t: TagFilter) => TagFilter) => void }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [filters, setFilters] = useState<FilterValue>({})
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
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

  // 项目作品列表（不含项目详情）：卡片为项目
  const projects = view === 'projects' && !folder && !missing
  const dims = DIMS[projects ? 'projects' : 'single']
  const tagFilters = tag.tags
  const tagMatchMode = tag.mode
  const setTagFilters = (f: string[] | ((p: string[]) => string[])) => setTag((t) => ({ ...t, tags: typeof f === 'function' ? f(t.tags) : f }))
  const setTagMatchMode = (mode: TagMatchMode) => setTag((t) => ({ ...t, mode }))
  const setTagFilterOpen = (f: (o: boolean) => boolean) => setTag((t) => ({ ...t, open: f(t.open) }))

  const kw = q.trim().toLowerCase()
  const filtering = activeCount(filters) > 0
  const tagFiltering = tagFilters.length > 0
  const anyFiltering = tagFiltering || filtering
  const hitTags = (w: Work) => (tagMatchMode === 'all' ? tagFilters.every((t) => w.tags?.includes(t)) : Boolean(w.tags?.some((t) => tagFilters.includes(t))))
  // 标签筛选时项目内命中的视频数（项目作品列表）
  const matchedOf = (p: Work) => childrenOf(list, p.id).filter(hitTags).length
  const shown = useMemo(() => {
    // 页面顶部下拉字段筛选：无「同时满足」，所选下拉条件按「任意满足」生效；项目内任一视频符合即保留项目
    const sysPairs = dims.flatMap((d) => (filters[d.key] ?? []).map((opt) => [d.key, opt] as const))
    const hitDropdown = (w: Work) => {
      if (!filtering) return true
      if (w.kind === 'folder') {
        const selfSource = sourceOf(w.source).name
        if (sysPairs.some(([k, opt]) => k === 'source' && opt === selfSource)) return true
        return childrenOf(list, w.id).some((c) => sysPairs.some(([k, opt]) => matchSysTag(metaOf(c), k, opt)))
      }
      return sysPairs.some(([k, opt]) => matchSysTag(metaOf(w), k, opt))
    }
    // 项目详情：项目内视频；独立作品：一级视频；项目作品：一级项目（标签筛选时项目内有视频命中即保留）
    const base = folder ? childrenOf(list, folder.id) : childrenOf(list, null).filter((w) => (projects ? w.kind === 'folder' : w.kind !== 'folder'))
    return base
      .filter((w) => {
        if (kw && !w.name.toLowerCase().includes(kw) && w.id !== renaming) return false
        if (!hitDropdown(w)) return false
        if (!tagFiltering) return true
        return w.kind === 'folder' ? childrenOf(list, w.id).some(hitTags) : hitTags(w)
      })
      .sort(sorter<Work>(sort, dir, (w) => SOURCES.findIndex((s) => s.id === w.source)))
  }, [list, folder, projects, dims, kw, filters, filtering, tagFiltering, sort, dir, renaming, tagFilters, tagMatchMode]) // eslint-disable-line react-hooks/exhaustive-deps
  const picked = shown.filter((w) => sel.has(w.id)).map((w) => w.id)
  const selecting = picked.length > 0
  const unit = projects ? '个项目' : '个作品'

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
  const cardProps = (w: Work) => ({
    w,
    list,
    selected: sel.has(w.id),
    selecting,
    renaming: renaming === w.id,
    onSelect: (on: boolean) => pick(w.id, on),
    onRenamed: (v: string | null) => (setRenaming(null), v && rename(w.id, v)),
    ops: {
      open: () => (w.kind === 'folder' ? navigate(`works/${w.id}`) : setPreview(w)),
      rename: () => setRenaming(w.id),
      download: () => dl([w.id]),
      remove: () => setDeleting([w.id]),
      analyze: () => openAnalysis(w),
    },
  })

  return (
    <div className="g-sec content-start pb-10">
      <TopBar
        left={
          folder ? (
            <Breadcrumb path={['项目作品', folder.name]} onGo={() => navigate('works/projects')} />
          ) : (
            // 一级页面以选项卡代替标题（与资产库一致）
            <UnderlineTabs tabs={TABS} value={view === 'projects' ? 1 : 0} onChange={(i) => navigate(i ? 'works/projects' : 'works')} />
          )
        }
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={folder ? `搜索${folder.name}` : projects ? '搜索项目' : '搜索作品'} />
            <TagFilterBtn open={tag.open} count={tagFilters.length} onClick={() => setTagFilterOpen((o) => !o)} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            <ActionBtn icon={<Trash2 size={16} />} onClick={() => setTrash(true)}>
              回收站
            </ActionBtn>
          </div>
        }
      />

      {/* 项目详情：顶部项目信息 */}
      {folder && <ProjectHeader w={folder} list={list} onDownload={() => dl([folder.id])} />}

      <TagFilterPanel
        open={tag.open}
        applied={tagFilters}
        mode={tagMatchMode}
        onApply={(tags, m) => (setTagFilters(tags), setTagMatchMode(m))}
        onClose={() => setTagFilterOpen(() => false)}
      />
      <AppliedTagBar
        tags={tagFilters}
        mode={tagMatchMode}
        total={shown.length}
        onModeChange={setTagMatchMode}
        onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
        onClear={() => setTagFilters([])}
      />

      {/* 选项卡一级列表顶部下拉筛选栏（无「同时满足」，所选条件统一按「任意满足」筛选） */}
      {!folder && !missing && <WorkFilterBar dims={dims} value={filters} onChange={setFilters} total={shown.length} unit={unit} />}

      {selecting && (
        <div className="sticky top-[72px] z-20">
          <BatchBar
            count={picked.length}
            total={shown.length}
            onAll={(on) => setSel(new Set(on ? shown.map((w) => w.id) : []))}
            onInvert={() => setSel(new Set(shown.filter((w) => !sel.has(w.id)).map((w) => w.id)))}
            onClear={() => setSel(new Set())}
            actions={[
              { label: projects ? '重命名' : '编辑', icon: <WxEdit size={16} />, disabled: picked.length > 1, onClick: () => (setRenaming(picked[0]), setSel(new Set())) },
              { label: projects ? '下载全部视频' : '下载', icon: <WxExport size={16} />, onClick: () => dl(picked) },
              { label: '删除', icon: <WxDelete size={16} />, danger: true, onClick: () => setDeleting(picked) },
            ]}
          />
        </div>
      )}

      {missing ? (
        <Empty>
          项目不存在或已被删除 ·{' '}
          <a href="#/works/projects" className="text-accent hover:underline">
            返回项目作品
          </a>
        </Empty>
      ) : shown.length ? (
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold">{tagFiltering ? '筛选结果' : folder ? '项目视频' : TABS[projects ? 1 : 0]}</span>
            <span className="num text-[12px] text-fg-3">{shown.length}</span>
          </div>
          {projects ? (
            // 项目作品：封面拼图卡等高网格，列规则与瀑布流一致（每列 ≥ 232、最多 5 列、间距 16）
            <AutoGrid min={232} max={5} gap={16}>
              {shown.map((w) => (
                <ProjectCard key={w.id} {...cardProps(w)} matched={tagFiltering ? matchedOf(w) : undefined} />
              ))}
            </AutoGrid>
          ) : (
            // 独立作品 / 项目视频：瀑布流，卡片宽度一致，缩略图按视频原始比例适应高度
            <MasonryGrid items={shown} keyOf={(w) => w.id} ratio={workRatio} extra={WORK_CARD_EXTRA} min={232} max={5} gap={16} render={(w) => <WorkCard {...cardProps(w)} />} />
          )}
        </section>
      ) : (
        <Empty>
          {tagFiltering
            ? `没有包含所选标签的${projects ? '项目' : '作品'}`
            : anyFiltering || kw
              ? `没有找到符合条件的${projects ? '项目' : '作品'}`
              : folder
                ? '项目内还没有视频'
                : projects
                  ? '还没有项目作品，批量复刻、切片裂变或批量克隆的产出会保存在这里'
                  : '还没有独立作品，去万象智作开始创作吧'}
        </Empty>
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
  unit,
}: {
  dims: FilterDim[]
  value: FilterValue
  onChange: (v: FilterValue) => void
  total: number
  /** 计数单位：个作品 / 个项目 */
  unit: string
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
            已筛选出 <span className="num font-semibold text-fg">{total}</span> {unit}
          </>
        ) : (
          <>
            共 <span className="num text-fg">{total}</span> {unit}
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
