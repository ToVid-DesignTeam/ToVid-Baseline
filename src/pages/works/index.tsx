import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BatchBar, Breadcrumb, ChevronDown, ConfirmModal, MasonryGrid, Menu, MenuItem, PageTitle, SearchAction, TopBar, WxDelete, WxEdit, WxExport, lastDays, todayNo, toast, SortAction } from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import { OTHERS_DELETE_TIP, useCanManageAll, useCurrentSpace, useUser } from '@/app/user'
import { MEDIA_DIMS, activeCount, demoPick, durOf, ratioOf, resOf, type FilterDim, type FilterValue, type MediaMeta } from '@/components/AdvancedFilter'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import AnalysisDrawer from '@/pages/ad-compass/Analysis'
import { ACCOUNTS, daysOf, materialRows, useCompass, type MaterialRow } from '@/pages/ad-compass/data'
import { displayedDataRule } from '@/pages/assets/AssetTagDrawer'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from '@/pages/assets/AssetTagFilter'
import { ME, MEMBERS } from '@/pages/assets/store'
import { useTagState } from '@/pages/profile/tagStore'
import { ProjectCard, ProjectHeader, WORK_CARD_EXTRA, WorkCard, WorkDetail, WorksTrash, workRatio } from './Parts'
import { SOURCES, childrenOf, ownsRemoval, remove, rename, sourceOf, useWorks, type Work } from './store'
import { downloadWorks } from './watermark'

type WorkFilterDim = FilterDim & { single?: boolean }

export const WORK_VIDEO_TYPES = [
  '痛点暴击型', '福利钩子型', '带货 · 对比反差型', '沉浸式种草型', '剧情故事型', '测评开箱型',
  '清单合集型', '教程教学型', '快切爆点型', '慢镜头氛围感型', '递进加速型', '循环钩子型',
  '问题-解决型', '产品演示型', '故事叙事型', '生活片段型', '广告 · 对比反差型', '悬念反转型',
  '证言口碑型', '名人代言型', '蒙太奇快剪型', '纪录片式结构', '概念隐喻型', '幽默喜剧型',
]

/** 一级列表筛选维度：来源（含剪辑合成 / 一键梦工厂产出）+ 通用视频维度（本页将「视频比例 / 视频类型」简写为「比例 / 类型」） */
const WORK_DIM_LABEL: Record<string, string> = { ratio: '比例', type: '类型' }
const FREE_SOURCE = sourceOf('free').name
const DREAM_SOURCE = '一键梦工厂'
const typeSourceOf = (value: FilterValue) => {
  const source = value.source?.[0]
  return value.source?.length === 1 && (source === FREE_SOURCE || source === DREAM_SOURCE) ? source : undefined
}
const DIMS: FilterDim[] = [
  { key: 'source', label: '来源', single: true, options: [...SOURCES.map((s) => s.name), '剪辑合成', DREAM_SOURCE] },
  ...MEDIA_DIMS.map((d) => {
    if (d.key === 'type') return { ...d, label: WORK_DIM_LABEL.type, options: WORK_VIDEO_TYPES }
    return WORK_DIM_LABEL[d.key] ? { ...d, label: WORK_DIM_LABEL[d.key] } : d
  }),
]
/** 视频的筛选元数据：时长 / 分辨率 / 比例取自作品本身，视频类型暂按示例映射 */
const metaOf = (w: Work) => ({ source: sourceOf(w.source).name, dur: w.duration, w: w.w, h: w.h, type: demoPick(w.id, WORK_VIDEO_TYPES) })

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

/** 标签筛选状态：在页面层统一保存，进入项目时保留（筛选后进入项目，只看命中的视频） */
type TagFilter = { tags: string[]; dataIds: string[]; mode: TagMatchMode; open: boolean }
type ProjectFilters = { id: string; q: string; filters: FilterValue }

/**
 * 我的作品：
 * #/works        一级：独立作品（单独保存的视频）与项目作品（批量复刻 / 切片裂变 / 批量克隆的一组视频）在同一瀑布流中展示；
 *                独立作品按视频原始比例，项目为 4:3 封面拼图卡
 * #/works/<id>   项目详情：顶部项目信息 + 项目内视频瀑布流
 * 标签筛选面板默认展开，状态进入项目时保留。
 */
export default function WorksPage() {
  const [sub] = useSubPath()
  const list = useWorks()
  const [tag, setTag] = useState<TagFilter>({ tags: [], dataIds: [], mode: 'any', open: true })
  const [projectFilters, setProjectFilters] = useState<ProjectFilters | null>(null)
  // 旧地址 #/works/projects 视为一级列表
  const folder = sub && sub !== 'projects' ? list.find((w) => w.id === sub && w.kind === 'folder' && !w.deletedAt) : undefined
  const missing = !!sub && sub !== 'projects' && !folder
  // 从数据标签结果进入项目时，一并带入组合条件；其他跳转保持现有行为。
  return <WorksList key={folder?.id ?? (missing ? 'missing' : 'root')} folder={folder} missing={missing} list={list} tag={tag} setTag={setTag}
    initialFilters={folder && projectFilters?.id === folder.id ? projectFilters : undefined} onOpenProject={setProjectFilters} />
}

function WorksList({ folder, missing, list, tag, setTag, initialFilters, onOpenProject }: {
  folder?: Work; missing: boolean; list: Work[]; tag: TagFilter; setTag: (f: (t: TagFilter) => TagFilter) => void
  initialFilters?: ProjectFilters; onOpenProject: (value: ProjectFilters | null) => void
}) {
  const currentSpace = useCurrentSpace()
  const user = useUser()
  const isEntAdmin = currentSpace.kind === 'enterprise' && currentSpace.role === '管理员'
  const worksTitle = isEntAdmin ? '所有作品' : '我的作品'
  const [q, setQ] = useState(initialFilters?.q ?? '')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [filters, setFilters] = useState<FilterValue>(initialFilters?.filters ?? {})
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
  const [preview, setPreview] = useState<Work | null>(null)
  const [deleting, setDeleting] = useState<string[] | null>(null)
  const [trash, setTrash] = useState(false)
  // 删除权限：企业创作者只能删除自己创建的作品（项目需其中视频也都是自己的）
  const canManageAll = useCanManageAll()
  const canDelete = (ids: string[]) => canManageAll || ownsRemoval(list, ids)
  const askDelete = (ids: string[]) => (canDelete(ids) ? setDeleting(ids) : toast.warning(OTHERS_DELETE_TIP))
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

  // 企业空间管理员：在筛选栏首位增加「人员」单选选择器（默认全部，可按人员名称切换筛选）
  const creatorList = useMemo(() => [{ id: ME, name: user.name }, ...Object.entries(MEMBERS).map(([id, name]) => ({ id, name }))], [user.name])
  const typeSource = typeSourceOf(filters)
  const dims: WorkFilterDim[] = [
    ...(isEntAdmin ? [{ key: 'creator', label: '人员', options: creatorList.map((c) => c.name), single: true }] : []),
    ...DIMS.filter((d) => d.key !== 'type' || typeSource !== undefined),
  ]
  const changeFilters = (next: FilterValue) => {
    if (typeSource && typeSourceOf(next) === typeSource) {
      setFilters(next)
      return
    }
    const visible = { ...next }
    delete visible.type
    setFilters(visible)
  }
  const tagFilters = tag.tags
  const tagMatchMode = tag.mode
  const { rules } = useTagState()
  const { dataOptions, dataIdByWork } = useMemo(() => {
    const usage = new Map<string, number>()
    const dataIdByWork = new Map<string, string>()
    for (const w of list) {
      if (w.deletedAt || w.kind === 'folder') continue
      const rule = displayedDataRule(w.name, rules)
      if (!rule) continue
      dataIdByWork.set(w.id, rule.id)
      usage.set(rule.id, (usage.get(rule.id) ?? 0) + 1)
    }
    return {
      dataIdByWork,
      dataOptions: rules.filter((r) => r.enabled).map((r) => ({ id: r.id, name: r.name || '未命名', usage: usage.get(r.id) ?? 0 })),
    }
  }, [list, rules])
  const enabledDataIds = useMemo(() => new Set(rules.filter((r) => r.enabled).map((r) => r.id)), [rules])
  const dataFilters = useMemo(() => {
    return tag.dataIds.filter((id) => enabledDataIds.has(id))
  }, [enabledDataIds, tag.dataIds])
  useEffect(() => {
    if (dataFilters.length !== tag.dataIds.length) {
      setTag((t) => ({ ...t, dataIds: t.dataIds.filter((id) => enabledDataIds.has(id)) }))
    }
  }, [dataFilters, enabledDataIds, tag.dataIds, setTag])
  const setTagFilters = (f: string[] | ((p: string[]) => string[])) => setTag((t) => ({ ...t, tags: typeof f === 'function' ? f(t.tags) : f }))
  const setTagMatchMode = (mode: TagMatchMode) => setTag((t) => ({ ...t, mode }))
  const setTagFilterOpen = (f: (o: boolean) => boolean) => setTag((t) => ({ ...t, open: f(t.open) }))

  const kw = q.trim().toLowerCase()
  const filtering = activeCount(filters) > 0
  const dataFiltering = dataFilters.length > 0
  const tagFiltering = tagFilters.length > 0 || dataFiltering
  const anyFiltering = tagFiltering || filtering
  const { shown, matchedCounts } = useMemo(() => {
    const selectedData = new Set(dataFilters)
    const hitTags = (w: Work) => {
      if (!tagFiltering) return true
      const dataId = dataIdByWork.get(w.id)
      if (tagMatchMode === 'all') {
        return tagFilters.every((name) => w.tags?.includes(name)) && dataFilters.every((id) => id === dataId)
      }
      return tagFilters.some((name) => w.tags?.includes(name)) || (dataId !== undefined && selectedData.has(dataId))
    }
    // 人员独立筛选；类型是当前来源的细分条件，其余媒体字段仍按「任意满足」匹配。
    const pickedCreatorNames = isEntAdmin ? (filters.creator ?? []) : []
    const pickedCreatorIds = pickedCreatorNames
      .map((name) => creatorList.find((c) => c.name === name)?.id)
      .filter((id): id is string => !!id)
    const hitCreator = (w: Work) => {
      if (!pickedCreatorIds.length) return true
      if (pickedCreatorIds.includes(w.by ?? ME)) return true
      return w.kind === 'folder' && childrenOf(list, w.id).some((c) => pickedCreatorIds.includes(c.by ?? ME))
    }
    const types = typeSource ? (filters.type ?? []) : []
    const sysPairs = DIMS
      .filter((d) => d.key !== 'type' && (!types.length || d.key !== 'source'))
      .flatMap((d) => (filters[d.key] ?? []).map((opt) => [d.key, opt] as const))
    const hitMedia = (v: Work) => {
      const meta = metaOf(v)
      if (types.length && (meta.source !== typeSource || !types.some((type) => matchSysTag(meta, 'type', type)))) return false
      return !sysPairs.length || sysPairs.some(([k, opt]) => matchSysTag(meta, k, opt))
    }
    const hitDropdown = (w: Work) => {
      if (!sysPairs.length && !types.length) return true
      if (w.kind === 'folder') {
        const selfSource = sourceOf(w.source).name
        if (sysPairs.some(([k, opt]) => k === 'source' && opt === selfSource)) return true
        return childrenOf(list, w.id).some(hitMedia)
      }
      return hitMedia(w)
    }
    const hitName = (w: Work) => !kw || w.name.toLowerCase().includes(kw) || w.id === renaming
    const hitCombined = (w: Work, parent?: Work) =>
      (hitName(w) || (!!parent && hitName(parent))) &&
      (!pickedCreatorIds.length || pickedCreatorIds.includes(w.by ?? ME) || (!!parent && pickedCreatorIds.includes(parent.by ?? ME))) &&
      (hitMedia(w) || (!!parent && sysPairs.some(([k, opt]) => k === 'source' && opt === sourceOf(parent.source).name))) &&
      hitTags(w)
    const matchedCounts = new Map<string, number>()
    const base = childrenOf(list, folder?.id ?? null)
    const shown = base
      .filter((w) => {
        if (dataFiltering) {
          if (w.kind !== 'folder') return hitCombined(w, initialFilters ? folder : undefined)
          const count = childrenOf(list, w.id).filter((child) => hitCombined(child, w)).length
          matchedCounts.set(w.id, count)
          return count > 0
        }
        if (!hitName(w)) return false
        if (!hitCreator(w)) return false
        if (!hitDropdown(w)) return false
        if (!tagFiltering) return true
        if (w.kind !== 'folder') return hitTags(w)
        const count = childrenOf(list, w.id).filter(hitTags).length
        matchedCounts.set(w.id, count)
        return count > 0
      })
      // 类型：项目在前、独立作品在后，同类按来源顺序
      .sort(sorter<Work>(sort, dir, (w) => (w.kind === 'folder' ? 0 : 10) + SOURCES.findIndex((s) => s.id === w.source)))
    return { shown, matchedCounts }
  }, [list, folder, initialFilters, isEntAdmin, creatorList, kw, filters, typeSource, tagFiltering, dataFiltering, dataFilters, dataIdByWork, sort, dir, renaming, tagFilters, tagMatchMode])
  const picked = shown.filter((w) => sel.has(w.id)).map((w) => w.id)
  const selecting = picked.length > 0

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
    // 项目展开为项目内视频；所有下载的视频均写入万象拓影水印
    const videos = list.filter((w) => ids.includes(w.id)).flatMap((w) => (w.kind === 'folder' ? childrenOf(list, w.id) : [w]))
    void downloadWorks(videos)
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
      open: () => {
        if (w.kind !== 'folder') return setPreview(w)
        onOpenProject(dataFiltering ? { id: w.id, q, filters } : null)
        navigate(`works/${w.id}`)
      },
      rename: () => setRenaming(w.id),
      download: () => dl([w.id]),
      remove: canDelete([w.id]) ? () => setDeleting([w.id]) : undefined,
      analyze: () => openAnalysis(w),
    },
  })

  return (
    <div className="g-sec content-start pb-10">
      <TopBar
        left={
          folder ? (
            <Breadcrumb path={[worksTitle, folder.name]} onGo={() => navigate('works')} />
          ) : (
            <PageTitle name={worksTitle} />
          )
        }
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={folder ? `搜索${folder.name}` : '搜索作品'} />
            <TagFilterBtn open={tag.open} count={tagFilters.length + dataFilters.length} onClick={() => setTagFilterOpen((o) => !o)} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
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
        dataTags={{
          options: dataOptions,
          applied: dataFilters,
          onApply: (tags, mode, dataIds) => setTag((t) => ({ ...t, tags, mode, dataIds })),
        }}
      />
      <AppliedTagBar
        tags={tagFilters}
        mode={tagMatchMode}
        total={shown.length}
        onModeChange={setTagMatchMode}
        onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
        dataTags={dataOptions.filter((r) => dataFilters.includes(r.id))}
        onRemoveData={(id) => setTag((t) => ({ ...t, dataIds: t.dataIds.filter((x) => x !== id) }))}
        onClear={() => setTag((t) => ({ ...t, tags: [], dataIds: [] }))}
      />

      {!missing && (!folder || (initialFilters && activeCount(initialFilters.filters) > 0)) && (
        <WorkFilterBar dims={dims} value={filters} onChange={changeFilters} total={shown.length} unit={folder ? '个视频' : '个作品'} />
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
              { label: '删除', icon: <WxDelete size={16} />, danger: true, onClick: () => askDelete(picked) },
            ]}
          />
        </div>
      )}

      {missing ? (
        <Empty>
          项目不存在或已被删除 ·{' '}
          <a href="#/works" className="text-accent hover:underline">
            返回{worksTitle}
          </a>
        </Empty>
      ) : shown.length ? (
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold">{tagFiltering ? '筛选结果' : folder ? '项目视频' : '全部作品'}</span>
            <span className="num text-[12px] text-fg-3">{shown.length}</span>
          </div>
          {/* 瀑布流：卡片宽度一致；独立作品缩略图按视频原始比例，项目为 4:3 封面拼图卡（样式不变） */}
          <MasonryGrid
            items={shown}
            keyOf={(w) => w.id}
            ratio={(w) => (w.kind === 'folder' ? 4 / 3 : workRatio(w))}
            extra={WORK_CARD_EXTRA}
            min={232}
            max={5}
            gap={16}
            render={(w) => (w.kind === 'folder' ? <ProjectCard {...cardProps(w)} matched={matchedCounts.get(w.id)} /> : <WorkCard {...cardProps(w)} />)}
          />
        </section>
      ) : (
        <Empty>
          {tagFiltering ? '没有包含所选标签的作品' : anyFiltering || kw ? '没有找到符合条件的作品' : folder ? '项目内还没有视频' : '还没有作品，去万象智作开始创作吧'}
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
          if (!canDelete(deleting!)) return void toast.warning(OTHERS_DELETE_TIP)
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
export function WorkFilterBar({
  dims,
  value,
  onChange,
  total,
  unit,
  label = '作品筛选',
}: {
  dims: WorkFilterDim[]
  value: FilterValue
  onChange: (v: FilterValue) => void
  total: number
  /** 计数单位：个作品 / 个项目 */
  unit: string
  label?: string
}) {
  const active = activeCount(value) > 0
  return (
    <section aria-label={label} className="flex min-h-12 min-w-0 flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2">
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
  d: WorkFilterDim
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
    if (d.single) {
      onChange(sel.includes(o) ? [] : [o])
      setOpen(false)
      return
    }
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
          <div role="listbox" aria-label={d.label} aria-multiselectable={!d.single || undefined}>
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
