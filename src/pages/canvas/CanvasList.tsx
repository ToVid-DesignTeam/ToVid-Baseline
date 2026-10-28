import { useMemo, useState } from 'react'
import { ActionBtn, AutoGrid, Breadcrumb, FolderPlus, SearchAction, TopBar, SortAction } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { AdvancedFilter, MEDIA_DIMS, VIDEO_TYPES, activeCount, demoPick, matchMeta, type FilterValue, type MediaMeta } from '@/components/AdvancedFilter'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { CanvasCard, FolderCard, NewCanvasCard } from './Cards'
import { Empty } from './CanvasHome'
import { createCanvas, createFolder, useCanvasStore } from './store'
import type { CanvasDoc, Folder } from './types'

/** 画布的筛选元数据：取最近一个已生成的视频节点（时长 / 分辨率 / 比例为真实值）；无生成视频的画布不参与任何维度的匹配；视频类型暂按示例映射 */
const metaOf = (c: CanvasDoc): MediaMeta => {
  const v = [...c.nodes].reverse().find((n) => n.content?.kind === 'video')?.content
  return v?.kind === 'video' ? { dur: v.duration, w: v.w, h: v.h, type: demoPick(c.id, VIDEO_TYPES) } : {}
}

/** 「类型」排序：按画布封面内容 视频 → 图片 → 无生成内容（文件夹始终排在画布之前） */
const kindRank = (c: CanvasDoc) => {
  const k = [...c.nodes].reverse().map((n) => n.content?.kind).find((x) => x === 'image' || x === 'video')
  return k === 'video' ? 0 : k === 'image' ? 1 : 2
}

/** 全部画布（二级页面）；folderId 存在时为文件夹目录（三级），不可再建子文件夹 */
export default function CanvasList({ folderId }: { folderId?: string }) {
  const { canvases, folders } = useCanvasStore()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [editing, setEditing] = useState<string | null>(null)
  const [filters, setFilters] = useState<FilterValue>({})
  const folder = folders.find((f) => f.id === folderId)

  const kw = q.trim().toLowerCase()
  const hit = (name: string) => !kw || name.toLowerCase().includes(kw)
  const filtering = activeCount(filters) > 0
  // 有筛选条件时隐藏文件夹，只看符合条件的画布（同全部项目）
  const shownFolders = folder || filtering ? [] : folders.filter((f) => hit(f.name) || f.id === editing).sort(sorter<Folder>(sort, dir))
  const shownCanvases = canvases.filter((c) => (folder ? c.folderId === folder.id : !c.folderId) && hit(c.name) && (!filtering || matchMeta(filters, metaOf(c)))).sort(sorter<CanvasDoc>(sort, dir, kindRank))
  const counts = useMemo(() => new Map(folders.map((f) => [f.id, canvases.filter((c) => c.folderId === f.id).length])), [folders, canvases])

  const path = folder ? ['万象画布', '全部画布', folder.name] : ['万象画布', '全部画布']

  return (
    <div className="g-sec content-start pb-10">
      <TopBar
        left={<Breadcrumb path={path} onGo={(d) => navigate(d === 0 ? 'canvas' : 'canvas/all')} />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={folder ? '搜索文件夹内画布' : '搜索画布 / 文件夹'} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            {!folder && (
              <ActionBtn icon={<FolderPlus size={16} />} onClick={() => (setQ(''), setFilters({}), setEditing(createFolder()))}>
                新建文件夹
              </ActionBtn>
            )}
          </div>
        }
      />
      <AdvancedFilter dims={MEDIA_DIMS} value={filters} onChange={setFilters} total={shownFolders.length + shownCanvases.length} unit={folder || filtering ? '画布' : '画布和文件夹'} />
      {/* 自适应列数（最多 5 列），不按 24 列切分 */}
      <AutoGrid>
        <NewCanvasCard onClick={() => navigate(`canvas/edit/${createCanvas({ folderId: folder?.id ?? null })}`)} />
        {shownFolders.map((f) => (
          <FolderCard key={f.id} f={f} count={counts.get(f.id) ?? 0} editing={editing === f.id} onEdited={() => setEditing(null)} />
        ))}
        {shownCanvases.map((c) => (
          <CanvasCard key={c.id} c={c} />
        ))}
      </AutoGrid>
      {kw && !shownFolders.length && !shownCanvases.length && <Empty>没有找到与「{q.trim()}」相关的画布</Empty>}
      {!kw && filtering && !shownCanvases.length && <Empty>没有符合筛选条件的画布</Empty>}
      {!kw && !filtering && folder && !shownCanvases.length && <Empty>文件夹还是空的，可在画布的更多操作中选择「移动至文件夹」</Empty>}
    </div>
  )
}
