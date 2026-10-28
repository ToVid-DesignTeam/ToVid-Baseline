import { useMemo, useState } from 'react'
import { ActionBtn, AutoGrid, Breadcrumb, FolderPlus, SearchAction, TopBar, SortAction } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { AdvancedFilter, MEDIA_DIMS, VIDEO_TYPES, activeCount, demoPick, matchMeta, type FilterDim, type FilterValue, type MediaMeta } from '@/components/AdvancedFilter'
import { sorter } from '@/components/sort'
import { Empty } from '@/pages/canvas/CanvasHome'
import { SOURCES, sourceOf } from '@/pages/works/store'
import { FolderCard, ProjectCard } from './ProjectCard'
import { createFolder, useSmartStore, type Folder, type Project } from './store'

const DIMS: FilterDim[] = [{ key: 'source', label: '作品来源', options: SOURCES.map((s) => s.name) }, ...MEDIA_DIMS]
const SIZES: [number, number][] = [[1080, 1920], [1920, 1080], [720, 1280], [1080, 1080], [1440, 1920], [2160, 3840], [1080, 1440], [480, 854]]
const DURS = [9, 14, 18, 25, 32, 48, 72]
/** 项目的筛选元数据：来源为真实字段；示例数据未记录产出视频参数，已生成内容（有封面）的项目按 id 稳定映射，未生成内容的项目只参与来源筛选 */
const metaOf = (p: Project): MediaMeta => {
  const source = sourceOf(p.source).name
  if (!p.cover) return { source }
  const [w, h] = demoPick(p.id, SIZES)
  return { source, w, h, dur: demoPick(p.id, DURS, 3), type: demoPick(p.id, VIDEO_TYPES, 5) }
}

/**
 * 万象智作 · 全部项目（二级页面），文件夹规则同万象画布：
 * 根目录显示文件夹 + 未放入文件夹的项目（文件夹在前）；folderId 存在时为文件夹目录（三级），不可再建子文件夹。
 * 顶栏下方为多行高级筛选，只作用于项目；有筛选条件时隐藏文件夹。
 */
export default function ProjectList({ folderId }: { folderId?: string }) {
  const { projects, folders } = useSmartStore()
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState<FilterValue>({})
  const [sort, setSort] = useState('更新时间')
  const [dir, setDir] = useState('倒序')
  const [editing, setEditing] = useState<string | null>(null)
  const folder = folders.find((f) => f.id === folderId)

  const kw = q.trim().toLowerCase()
  const hit = (name: string) => !kw || name.toLowerCase().includes(kw)
  const filtering = activeCount(filters) > 0
  // 有筛选条件时隐藏文件夹，只看符合条件的项目
  const shownFolders = useMemo(() => (folder || filtering ? [] : folders.filter((f) => hit(f.name) || f.id === editing).sort(sorter<Folder>(sort, dir))), [folders, folder, kw, filtering, sort, dir, editing]) // eslint-disable-line react-hooks/exhaustive-deps
  const shownProjects = useMemo(() => {
    // 类型：按项目来源顺序（自主创作 → 元素工坊 → 逆向工坊 → 批量复刻 → 切片裂变）
    const cmp = sorter<Project>(sort, dir, (p) => SOURCES.findIndex((s) => s.id === p.source))
    return projects.filter((p) => (folder ? p.folderId === folder.id : !p.folderId) && hit(p.name) && matchMeta(filters, metaOf(p))).sort(cmp)
  }, [projects, folder, kw, filters, sort, dir]) // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => new Map(folders.map((f) => [f.id, projects.filter((p) => p.folderId === f.id).length])), [folders, projects])

  const path = folder ? ['万象智作', '全部项目', folder.name] : ['万象智作', '全部项目']
  const empty = !shownFolders.length && !shownProjects.length

  return (
    <div className="g-sec content-start pb-10">
      <TopBar
        left={<Breadcrumb path={path} onGo={(d) => navigate(d === 0 ? 'smart-create' : 'smart-create/all')} />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <SearchAction value={q} onChange={setQ} placeholder={folder ? '搜索文件夹内项目' : '搜索项目 / 文件夹'} />
            <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
            {!folder && (
              <ActionBtn icon={<FolderPlus size={16} />} onClick={() => (setQ(''), setFilters({}), setEditing(createFolder()))}>
                新建文件夹
              </ActionBtn>
            )}
          </div>
        }
      />
      <AdvancedFilter dims={DIMS} value={filters} onChange={setFilters} total={shownFolders.length + shownProjects.length} unit={folder || filtering ? '项目' : '项目和文件夹'} />
      {empty ? (
        <Empty>{kw ? `没有找到与「${q.trim()}」相关的${folder ? '项目' : '项目或文件夹'}` : filtering ? '没有符合筛选条件的项目' : folder ? '文件夹还是空的，可在项目的更多操作中选择「移动至文件夹」' : '还没有项目，从万象智作入口开始创作'}</Empty>
      ) : (
        // 自适应列数（最多 5 列），不按 24 列切分
        <AutoGrid>
          {shownFolders.map((f) => (
            <FolderCard key={f.id} f={f} count={counts.get(f.id) ?? 0} editing={editing === f.id} onEdited={() => setEditing(null)} />
          ))}
          {shownProjects.map((p) => (
            <ProjectCard key={p.id} p={p} />
          ))}
        </AutoGrid>
      )}
    </div>
  )
}
