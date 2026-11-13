import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ActionBtn, AutoGrid, BatchBar, Breadcrumb, ConfirmModal, PageTitle, SearchAction, SpaceAction, TopBar, Trash2, WxDelete, WxEdit, WxExport, lastDays, todayNo, toast, SortAction } from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import { MEDIA_DIMS, VIDEO_TYPES, activeCount, demoPick, durOf, ratioOf, resOf, type FilterDim, type FilterValue, type MediaMeta } from '@/components/AdvancedFilter'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import AnalysisDrawer from '@/pages/ad-compass/Analysis'
import { ACCOUNTS, daysOf, materialRows, useCompass, type MaterialRow } from '@/pages/ad-compass/data'
import { AppliedTagBar, TagFilterBtn, TagFilterPanel, type TagMatchMode } from '@/pages/assets/AssetTagFilter'
import { download } from '@/pages/assets/Modals'
import { WorkCard, WorkDetail, WorksTrash } from './Parts'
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
 * 卡片与详情弹窗与资产库视频一致；列表用 AutoGrid 自适应（1440 导航展开 4 列、收起 5 列）。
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
  const [tagFilterOpen, setTagFilterOpen] = useState(false)
  const [tagFilters, setTagFilters] = useState<string[]>([])
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any')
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

  const kw = q.trim().toLowerCase()
  const sysCount = activeCount(filters)
  const filtering = sysCount > 0
  const tagFiltering = tagFilters.length > 0
  const anyFiltering = tagFiltering || filtering
  const shown = useMemo(() => {
    const sysPairs = DIMS.flatMap((d) => (filters[d.key] ?? []).map((opt) => [d.key, opt] as const))
    const base =
      anyFiltering && !folder
        ? list.filter((w) => !w.deletedAt && w.kind !== 'folder')
        : childrenOf(list, folder?.id ?? null)
    return base
      .filter((w) => {
        if (kw && !w.name.toLowerCase().includes(kw) && w.id !== renaming) return false
        if (!anyFiltering) return true
        if (w.kind === 'folder') return false
        const m = metaOf(w)
        const results = [
          ...tagFilters.map((t) => Boolean(w.tags?.includes(t))),
          ...sysPairs.map(([k, opt]) => matchSysTag(m, k, opt)),
        ]
        return tagMatchMode === 'all' ? results.every(Boolean) : results.some(Boolean)
      })
      // 类型：任务文件夹在前、单个视频在后，同类按来源顺序
      .sort(sorter<Work>(sort, dir, (w) => (w.kind === 'folder' ? 0 : 10) + SOURCES.findIndex((s) => s.id === w.source)))
  }, [list, folder, kw, filters, anyFiltering, sort, dir, renaming, tagFilters, tagMatchMode])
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
    const items = list.filter((w) => ids.includes(w.id))
    if (items.length === 1 && items[0].kind === 'video' && items[0].src) return download(items[0].src, items[0].name)
    const n = items.reduce((c, w) => c + (w.kind === 'folder' ? childrenOf(list, w.id).length : 1), 0)
    toast.success(`已开始下载 ${n} 个视频`)
  }

  return (
    <div className="g-sec content-start pb-10">
      <TopBar
        left={folder ? <Breadcrumb path={['我的作品', folder.name]} onGo={() => navigate('works')} /> : <PageTitle name="我的作品" />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={folder ? `搜索${folder.name}` : '搜索作品'} />
            <TagFilterBtn open={tagFilterOpen} count={tagFilters.length + sysCount} onClick={() => setTagFilterOpen((o) => !o)} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            <ActionBtn icon={<Trash2 size={16} />} onClick={() => setTrash(true)}>
              回收站
            </ActionBtn>
            <span className="mx-1 h-5 w-px bg-line-2" />
            <SpaceAction />
          </div>
        }
      />

      <TagFilterPanel
        open={tagFilterOpen}
        applied={tagFilters}
        mode={tagMatchMode}
        onApply={(tags, m) => (setTagFilters(tags), setTagMatchMode(m))}
        onClose={() => setTagFilterOpen(false)}
        systemDims={DIMS}
        systemApplied={filters}
        onSystemApply={setFilters}
      />
      <AppliedTagBar
        tags={tagFilters}
        mode={tagMatchMode}
        total={shown.length}
        onModeChange={setTagMatchMode}
        onRemove={(t) => setTagFilters((prev) => prev.filter((x) => x !== t))}
        onClear={() => {
          setTagFilters([])
          setFilters({})
        }}
        systemDims={DIMS}
        systemValue={filters}
        onSystemRemove={(dimKey, option) =>
          setFilters((prev) => ({
            ...prev,
            [dimKey]: (prev[dimKey] ?? []).filter((x) => x !== option),
          }))
        }
      />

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
        // 卡片自带 8px 内边距，网格外扩 8px 使缩略图与页面边缘对齐
        <AutoGrid min={248} max={8} gap={8} className="-mx-2">
          {shown.map((w) => (
            <WorkCard
              key={w.id}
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
          ))}
        </AutoGrid>
      ) : (
        <Empty>{anyFiltering ? '没有包含所选标签的作品' : kw ? '没有找到符合条件的作品' : folder ? '文件夹内还没有视频' : '还没有作品，去万象智作开始创作吧'}</Empty>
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
