import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type DragEvent, type ReactNode } from 'react'
import { ActionBtn, ActionMenu, Btn, CheckIcon, ConfirmModal, Folder, FolderInput, History, Inbox, LayoutGrid, MoreHorizontal, Pencil, Plus, Search, TagIcon, Trash2, X, toast } from '@/aurora-kit'
import { useCurrentSpace } from '@/app/user'
import { removeTagsAcrossAssets, renameTagAcrossAssets } from '@/pages/assets/store'
import { DeleteGroupModal, GroupNameModal, MoveModal } from '@/pages/profile/Tags'
import { removeTagsAcrossWorks, renameTagAcrossWorks } from '@/pages/works/store'
import InlineSearch from './InlineSearch'
import ManageTagsLink, { NoTagsState } from './ManageTagsLink'
import { SCOPE_NAME, UNGROUPED, uid, updateSpace, useTagScopes, useTagState, useValidTagNames, type ManualScope, type TagItem } from '@/pages/profile/tagStore'

/** 拆分批量输入的标签名（支持逗号、顿号、换行），去重并过滤空值 */
const splitNames = (raw: string) =>
  Array.from(
    new Set(
      raw
        .split(/[,，、\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  )

export type TagMatchMode = 'any' | 'all'
type DataTagOption = { id: string; name: string }

export type TagHistoryEntry = {
  id: string
  tags: string[]
  mode: TagMatchMode
}

const MAX_HISTORY = 10
let histSeq = 1
let historyList: TagHistoryEntry[] = [
  { id: 'h-seed-1', tags: ['修护屏障', '成分浓度'], mode: 'any' },
  { id: 'h-seed-2', tags: ['痛点直击', '口播'], mode: 'all' },
  { id: 'h-seed-3', tags: ['户外', '抖音自然流'], mode: 'any' },
]
const histSubs = new Set<() => void>()
const emitHist = () => histSubs.forEach((f) => f())

function useTagHistory() {
  return useSyncExternalStore(
    (f) => (histSubs.add(f), () => void histSubs.delete(f)),
    () => historyList,
  )
}

function pushTagHistory(tags: string[], mode: TagMatchMode) {
  if (!tags.length) return
  const key = `${mode}:${[...tags].sort().join('|')}`
  const rest = historyList.filter((h) => `${h.mode}:${[...h.tags].sort().join('|')}` !== key)
  historyList = [{ id: `th-${histSeq++}`, tags: [...tags], mode }, ...rest].slice(0, MAX_HISTORY)
  emitHist()
}

function removeTagHistory(id: string) {
  historyList = historyList.filter((h) => h.id !== id)
  emitHist()
}

function clearTagHistory() {
  historyList = []
  emitHist()
}

/** 「任意满足 / 同时满足」切换按钮组 */
function MatchModeToggle({ value, onChange }: { value: TagMatchMode; onChange: (m: TagMatchMode) => void }) {
  return (
    <div role="radiogroup" aria-label="标签匹配关系" className="inline-flex shrink-0 items-center rounded-sm bg-surface-2 p-0.5">
      {(
        [
          ['any', '任意满足'],
          ['all', '同时满足'],
        ] as const
      ).map(([k, label]) => {
        const on = value === k
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(k)}
            className={`h-6 rounded-xs px-2 text-[12px] font-medium transition-colors ${
              on ? 'bg-accent text-white shadow-[var(--shadow-1)]' : 'text-fg-2 hover:text-fg'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

/** 公共标签 / 个人标签切换：背景色包裹的分段选项卡（选中项白底 + 浅阴影，数量选中时为主色） */
function ScopeTabs({ tabs, value, onChange, dataTab }: { tabs: [string, number][]; value: number; onChange: (i: number) => void; dataTab?: boolean }) {
  return (
    <div role="tablist" aria-label="标签类型" className={`inline-flex items-center gap-0.5 rounded-sm bg-surface-2 p-1 ${dataTab ? 'flex-wrap' : 'h-9 shrink-0'}`}>
      {tabs.map(([name, n], i) => {
        const on = value === i
        return (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(i)}
            onKeyDown={(e) => {
              const next = e.key === 'ArrowRight' ? (i + 1) % tabs.length
                : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
                : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null
              if (next === null) return
              e.preventDefault()
              e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
              onChange(next)
            }}
            className={`flex items-center gap-1.5 rounded-xs px-3 font-semibold transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-accent ${dataTab ? 'min-h-11 text-sm' : 'h-7 text-[13px]'} ${on ? 'bg-surface text-fg shadow-[var(--shadow-1)]' : 'text-fg-3 hover:text-fg-2'}`}
          >
            {name}
            <span className={`num text-[12px] font-medium ${on ? 'text-accent' : 'text-fg-3'}`}>{n}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * 历史检索（资产库版式）：收起为搜索框右侧的图标按钮，点击展开历史面板；
 * 面板内点击一条记录回填到已选标签与匹配方式，可删除单条或清空全部；点击外部 / Esc 关闭。
 */
function HistoryMenu({ onPick }: { onPick: (h: TagHistoryEntry) => void }) {
  // 只显示当前空间可用的标签（个人空间不显示公共标签）；过滤后为空的记录不显示
  const valid = useValidTagNames()
  const history = useTagHistory()
    .map((h) => ({ ...h, tags: h.tags.filter((t) => valid.has(t)) }))
    .filter((h) => h.tags.length > 0)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', down)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="历史检索"
        title="历史检索"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`grid size-8 place-items-center rounded-sm transition-colors ${open ? 'bg-accent-soft text-accent' : 'text-fg-2 hover:text-fg'}`}
      >
        <History size={16} />
      </button>
      {open && (
        <div role="dialog" aria-label="历史检索" className="anim-fade-down absolute top-full right-0 z-30 mt-1.5 w-80 rounded-md bg-surface-3 p-1.5 shadow-[var(--shadow-4)]">
          <div className="flex items-center justify-between px-2 pt-1 pb-1.5">
            <span className="text-[12px] font-semibold text-fg-3">
              历史检索 <span className="num font-normal">({history.length}/{MAX_HISTORY})</span>
            </span>
            {history.length > 0 && (
              <button type="button" onClick={clearTagHistory} className="inline-flex items-center gap-1 text-[12px] text-fg-3 transition-colors hover:text-danger">
                <Trash2 size={16} />
                清空
              </button>
            )}
          </div>
          {history.length ? (
            <div className="scroll-hover max-h-72 space-y-0.5 overflow-y-auto">
              {history.map((h) => (
                <div key={h.id} className="group/h flex items-center gap-1 rounded-sm transition-colors hover:bg-surface-2">
                  <button
                    type="button"
                    onClick={() => (onPick(h), setOpen(false))}
                    title={`点击回填：${h.mode === 'all' ? '同时满足' : '任意满足'} · ${h.tags.join('、')}`}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left"
                  >
                    <span className="shrink-0 rounded-xs bg-accent-soft px-1 text-[10px] leading-4 font-medium text-accent">{h.mode === 'all' ? '且' : '或'}</span>
                    <span className="min-w-0 truncate text-[13px] text-fg">{h.tags.join('、')}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="删除此条历史"
                    onClick={() => removeTagHistory(h.id)}
                    className="mr-1 grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 opacity-0 transition-[opacity,color] group-hover/h:opacity-100 hover:text-danger focus-visible:opacity-100"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5 py-6 text-fg-3">
              <History size={20} />
              <span className="text-[12px]">暂无历史检索，过滤后会自动记录</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * 顶栏右侧「标签」过滤触发按钮（位于搜索右侧）：
 * 默认展示「标签」（鼠标移入提示「标签过滤」）；展开或有已生效过滤标签时高亮并显示数量角标。
 */
export function TagFilterBtn({
  open,
  count,
  onClick,
}: {
  open: boolean
  count: number
  onClick: () => void
}) {
  const active = open || count > 0
  return (
    <span className="group/tip relative inline-flex">
      <ActionBtn
        active={active}
        icon={<TagIcon size={16} />}
        onClick={onClick}
      >
        标签
        {count > 0 && (
          <span className="num ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[11px] leading-none font-bold text-white">
            {count}
          </span>
        )}
      </ActionBtn>
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full left-1/2 z-30 mt-1.5 -translate-x-1/2 translate-y-1 rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100"
      >
        标签过滤
      </span>
    </span>
  )
}

/**
 * 标签过滤面板（资产库与我的作品共用，进入页面默认展开，可收起；固定高 400）：
 * 顶部为「公共标签 / 个人标签」分段选项卡（个人空间只有个人标签，不显示切换）+ 搜索 + 历史检索图标（点击展开历史面板）；
 * 主体左右分栏：左侧为不折叠的标签组菜单（默认选中「全部标签」），右侧「全部标签」按标签组分段展示，选中具体分组时平铺该组标签；
 * 常驻面板：点击「过滤」后保持展开，左下角按钮为「收起」。
 */
export function TagFilterPanel({
  open,
  applied,
  mode,
  onApply,
  onClose,
  heightClass = 'h-[400px]',
  confirmLeave = false,
  readOnly = false,
  dataTags,
}: {
  open: boolean
  applied: string[]
  mode: TagMatchMode
  onApply: (tags: string[], mode: TagMatchMode) => void
  onClose: () => void
  heightClass?: string
  confirmLeave?: boolean
  readOnly?: boolean
  dataTags?: { options: DataTagOption[]; applied: string[]; onApply: (tags: string[], mode: TagMatchMode, dataIds: string[]) => void }
}) {
  const { spaces } = useTagState()
  const curSpace = useCurrentSpace()
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<string[]>(applied)
  const [draftMode, setDraftMode] = useState<TagMatchMode>(mode)
  const appliedData = dataTags?.applied
  const [draftData, setDraftData] = useState<string[]>(appliedData ?? [])
  const [dataQuery, setDataQuery] = useState('')
  const [addingIn, setAddingIn] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<TagItem | null>(null)
  const [moving, setMoving] = useState<TagItem | null>(null)
  const [groupModal, setGroupModal] = useState<{ type: 'create' } | { type: 'rename' | 'delete'; groupId: string } | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)

  // 每次展开或外部已生效标签变化时同步草稿状态
  useEffect(() => {
    setDraft(applied)
    setDraftMode(mode)
  }, [applied, mode, open])
  useEffect(() => setDraftData(appliedData ?? []), [appliedData, open])

  // 切换公共标签 / 个人标签时重置左侧菜单选中到「全部标签」与行内编辑态
  useEffect(() => {
    setGroupFilter('all')
    setAddingIn(null)
    setRenaming(null)
    setMoving(null)
    setGroupModal(null)
  }, [tab])

  // 个人空间只有个人标签；企业空间为公共标签 + 个人标签
  const scopes = useTagScopes()
  const dataTab = !!dataTags && tab === scopes.length
  const dataOptions = dataTags?.options ?? []
  const selectedData = dataOptions.filter((t) => draftData.includes(t.id))
  const visibleData = dataOptions.filter((t) => t.name.toLowerCase().includes(dataQuery.trim().toLowerCase()))
  // 当前空间没有任何可用标签（如全部被删除）：显示暂无标签
  const noTags = scopes.every((sc) => !spaces[sc].tags.length)
  const scope: ManualScope = scopes[Math.min(tab, scopes.length - 1)]
  const space = spaces[scope]
  const kw = q.trim().toLowerCase()
  // 企业子账号（创作者）不可管理公共标签，仅可管理个人标签；个人空间与企业管理员均可管理
  const canManage = !readOnly && (scope === 'personal' || !(curSpace.kind === 'enterprise' && curSpace.role !== '管理员'))

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of space.tags) m.set(t.groupId, (m.get(t.groupId) ?? 0) + 1)
    return m
  }, [space.tags])

  // 右侧平铺标签列表：按标签组顺序排列，不显示标签组标题
  const visibleTags = useMemo(() => {
    const order = groupFilter === 'all' ? [...space.groups.map((g) => g.id), UNGROUPED] : [groupFilter]
    return order.flatMap((gid) =>
      space.tags.filter((t) => t.groupId === gid && (!kw || t.name.toLowerCase().includes(kw))),
    )
  }, [space, groupFilter, kw])

  // 「全部标签」：按标签组分段（组名 + 数量），末尾为未分组；搜索时只保留有匹配标签的分组（可管理且未搜索时保留空分组以便快速添加）
  const sections = useMemo(() => {
    if (groupFilter !== 'all') return null
    return [...space.groups.map((g) => ({ id: g.id, name: g.name })), { id: UNGROUPED, name: '未分组' }]
      .map((g) => ({ ...g, tags: space.tags.filter((t) => t.groupId === g.id && (!kw || t.name.toLowerCase().includes(kw))) }))
      .filter((g) => g.tags.length > 0 || (!kw && canManage && (g.id !== UNGROUPED || addingIn === UNGROUPED)))
  }, [space, groupFilter, kw, canManage, addingIn])

  if (!open) return null

  const toggle = (name: string) => {
    setDraft((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const ungroupedCount = counts.get(UNGROUPED) ?? 0
  const groupName = (gid: string) => (gid === UNGROUPED ? '未分组' : (space.groups.find((g) => g.id === gid)?.name ?? '未分组'))
  const tagExists = (name: string, exceptId?: string) => space.tags.some((t) => t.name === name && t.id !== exceptId)
  const groupExists = (name: string, exceptId?: string) => name === '未分组' || space.groups.some((g) => g.name === name && g.id !== exceptId)

  const moveTag = (tag: TagItem, gid: string) => {
    if (tag.groupId === gid) return
    updateSpace(scope, (s) => ({ ...s, tags: s.tags.map((t) => (t.id === tag.id ? { ...t, groupId: gid } : t)) }))
    toast.success(`已将「${tag.name}」移动到「${groupName(gid)}」`)
  }

  const dropProps = (gid: string) =>
    canManage
      ? {
          onDragOver: (e: DragEvent) => {
            if (!draggingId) return
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
            if (dropTarget !== gid) setDropTarget(gid)
          },
          onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropTarget((t) => (t === gid ? null : t))
          },
          onDrop: (e: DragEvent) => {
            e.preventDefault()
            const tag = space.tags.find((t) => t.id === draggingId)
            setDraggingId(null)
            setDropTarget(null)
            if (tag) moveTag(tag, gid)
          },
        }
      : {}

  const addTags = (names: string[], gid: string) => {
    const fresh = names.filter((n) => !tagExists(n))
    const dup = names.length - fresh.length
    if (fresh.length) {
      updateSpace(scope, (s) => ({
        ...s,
        tags: [...s.tags, ...fresh.map((name) => ({ id: uid('t'), name, groupId: gid, usage: 0 }))],
      }))
    }
    if (dup && fresh.length) toast.info(`已添加 ${fresh.length} 个标签，${dup} 个重名已跳过`)
    else if (dup) toast.warning(`标签「${names[0]}」已存在`)
    else if (fresh.length === 1) toast.success(`已添加标签「${fresh[0]}」到「${groupName(gid)}」`)
    else if (fresh.length > 1) toast.success(`已添加 ${fresh.length} 个标签到「${groupName(gid)}」`)
  }

  const renameTag = (tag: TagItem, nextName: string) => {
    setRenaming(null)
    const v = nextName.trim()
    if (!v || v === tag.name) return
    if (tagExists(v, tag.id)) return void toast.warning(`标签「${v}」已存在`)
    renameTagAcrossAssets(tag.name, v)
    renameTagAcrossWorks(tag.name, v)
    updateSpace(scope, (s) => ({ ...s, tags: s.tags.map((t) => (t.id === tag.id ? { ...t, name: v } : t)) }))
    setDraft((prev) => prev.map((x) => (x === tag.name ? v : x)))
    if (applied.includes(tag.name)) onApply(applied.map((x) => (x === tag.name ? v : x)), mode)
    toast.success('标签已重命名')
  }

  const deleteTag = (tag: TagItem) => {
    updateSpace(scope, (s) => ({ ...s, tags: s.tags.filter((t) => t.id !== tag.id) }))
    removeTagsAcrossAssets([tag.name])
    removeTagsAcrossWorks([tag.name])
    setDraft((prev) => prev.filter((x) => x !== tag.name))
    if (applied.includes(tag.name)) onApply(applied.filter((x) => x !== tag.name), mode)
    toast.success(`已删除标签「${tag.name}」`)
  }

  const addSlot = (gid: string, empty: boolean) =>
    canManage && !kw ? (
      addingIn === gid ? (
        <InlineFilterAdd onSubmit={(names) => addTags(names, gid)} onClose={() => setAddingIn(null)} />
      ) : (
        <button
          type="button"
          onClick={() => setAddingIn(gid)}
          className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-line-2 px-3 text-[12px] text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <Plus size={16} />
          {empty ? '添加标签' : '添加'}
        </button>
      )
    ) : null

  const tagChip = (t: TagItem) => (
    <FilterTagChip
      key={t.id}
      tag={t}
      selected={draft.includes(t.name)}
      canManage={canManage}
      renaming={renaming === t.id}
      dragging={draggingId === t.id}
      onToggle={() => toggle(t.name)}
      onRenameStart={() => setRenaming(t.id)}
      onRename={(v) => renameTag(t, v)}
      onRenameCancel={() => setRenaming(null)}
      onMove={() => setMoving(t)}
      onDelete={() => setDeleting(t)}
      onDragStart={(e) => {
        setDraggingId(t.id)
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', t.id)
      }}
      onDragEnd={() => {
        setDraggingId(null)
        setDropTarget(null)
      }}
    />
  )

  return (
    <section aria-label="标签过滤面板" className={`anim-fade-down flex ${heightClass} flex-col rounded-lg bg-surface p-4`}>
      {/* 面板头部：公共标签 / 个人标签切换 + 搜索 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex min-w-0 items-center gap-6">
          {scopes.length > 1 || dataTags ? (
            <ScopeTabs tabs={[
              ...scopes.map((sc): [string, number] => [SCOPE_NAME[sc], spaces[sc].tags.length]),
              ...(dataTags ? [['数据标签', dataOptions.length] as [string, number]] : []),
            ]} value={tab} onChange={setTab} dataTab={!!dataTags} />
          ) : (
            // 个人空间：只有个人标签，不显示切换，左上角为功能标题
            <h3 className="flex h-9 items-center text-[14px] font-semibold">标签过滤</h3>
          )}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-0 gap-y-2">
          {dataTab
            ? <InlineSearch value={dataQuery} onChange={setDataQuery} placeholder="搜索数据标签" className="min-h-11 max-w-full" />
            : <InlineSearch value={q} onChange={setQ} placeholder="搜索标签" className="mr-1.5 max-w-full" />}
          {!dataTab && !readOnly && (
            <HistoryMenu
              onPick={(h) => {
                setDraft(h.tags)
                setDraftMode(h.mode)
              }}
            />
          )}
          {!dataTab && !readOnly && <ManageTagsLink confirmLeave={confirmLeave} />}
        </div>
      </div>

      {/* 面板主体：左侧不折叠标签组菜单 + 右侧平铺标签区；没有可用标签时为暂无标签空状态 */}
      {dataTab ? (
        <div className="my-3 min-h-0 flex-1 overflow-y-auto" aria-label="可筛选的数据标签">
          <p className="mb-3 text-sm text-fg-2">按作品卡片上显示的数据标签筛选，选中任意一个即可匹配。</p>
          {visibleData.length ? (
            <div className="flex flex-wrap gap-2">
              {visibleData.map((item) => {
                const on = draftData.includes(item.id)
                return (
                  <Btn
                    key={item.id}
                    v="secondary"
                    aria-pressed={on}
                    className={`min-h-11 max-w-full text-sm focus-visible:outline-2 focus-visible:outline-accent ${on ? 'bg-accent-soft font-semibold' : ''}`}
                    onClick={() => setDraftData((ids) => on ? ids.filter((id) => id !== item.id) : [...ids, item.id])}
                  >
                    {on && <CheckIcon size={16} />}
                    <span className="truncate">{item.name}</span>
                  </Btn>
                )
              })}
            </div>
          ) : (
            <p role="status" className="py-4 text-sm text-fg-2">{dataOptions.length ? '没有找到符合条件的数据标签' : '暂无已启用的数据标签'}</p>
          )}
        </div>
      ) : noTags ? (
        readOnly ? (
          <div className="my-3 flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-fg-3">
            <TagIcon size={20} />
            <span className="text-[13px]">暂无可用标签</span>
          </div>
        ) : (
          <NoTagsState confirmLeave={confirmLeave} className="my-3 min-h-0 flex-1" />
        )
      ) : (
      <div className="my-3 flex min-h-0 flex-1 gap-4">
        {/* 左侧：与标签管理一致的轻量标签组列表（不折叠，默认选中「全部标签」） */}
        <aside
          aria-label="标签组导航"
          className="flex w-52 shrink-0 flex-col border-r border-line pr-3"
        >
          <button
            type="button"
            onClick={() => setGroupFilter('all')}
            className={`flex h-8 w-full shrink-0 items-center gap-2 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
              groupFilter === 'all' ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
            }`}
          >
            <LayoutGrid size={16} className={groupFilter === 'all' ? 'text-accent' : 'text-fg-3'} />
            <span className="flex-1 truncate">全部标签</span>
            <span className={`num text-[12px] ${groupFilter === 'all' ? 'text-accent' : 'text-fg-3'}`}>
              {space.tags.length}
            </span>
          </button>

          <div className="mt-2.5 mb-1 flex items-center justify-between pr-1 pl-2.5">
            <span className="text-[12px] font-semibold text-fg-3">
              标签组 · <span className="num">{space.groups.length}</span>
            </span>
            {canManage && (
              <button
                type="button"
                title="新建标签组"
                aria-label="新建标签组"
                onClick={() => setGroupModal({ type: 'create' })}
                className="grid size-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-accent-soft hover:text-accent"
              >
                <Plus size={16} />
              </button>
            )}
          </div>

          <div className="scroll-hover min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            {space.groups.map((g) => {
              const on = groupFilter === g.id
              const n = counts.get(g.id) ?? 0
              return (
                <FilterGroupItem
                  key={g.id}
                  icon={<Folder size={16} />}
                  label={g.name}
                  count={n}
                  active={on}
                  dropping={dropTarget === g.id}
                  onClick={() => setGroupFilter(g.id)}
                  menu={
                    canManage
                      ? [
                          { label: '在此组新增标签', icon: <Plus size={16} />, onClick: () => (setGroupFilter(g.id), setAddingIn(g.id)) },
                          { label: '重命名标签组', icon: <Pencil size={16} />, onClick: () => setGroupModal({ type: 'rename', groupId: g.id }) },
                          { label: '删除标签组', icon: <Trash2 size={16} />, danger: true, onClick: () => setGroupModal({ type: 'delete', groupId: g.id }) },
                        ]
                      : undefined
                  }
                  {...dropProps(g.id)}
                />
              )
            })}
          </div>

          {(ungroupedCount > 0 || groupFilter === UNGROUPED || (canManage && !!draggingId)) && (
            <div className="mt-1.5 shrink-0 border-t border-line pt-1.5">
              <FilterGroupItem
                icon={<Inbox size={16} />}
                label="未分组"
                count={ungroupedCount}
                active={groupFilter === UNGROUPED}
                dropping={dropTarget === UNGROUPED}
                onClick={() => setGroupFilter(UNGROUPED)}
                {...dropProps(UNGROUPED)}
              />
            </div>
          )}
        </aside>

        {/* 右侧：标签列表（支持快速添加、行内重命名与删除，样式与标签管理一致） */}
        <div className="scroll-hover min-h-0 flex-1 overflow-y-auto p-1">
          {visibleTags.length === 0 && !(canManage && !kw) ? (
            <div className="flex h-full min-h-36 flex-col items-center justify-center gap-2 text-fg-3">
              <Search size={20} />
              <span className="text-[13px]">{kw ? `没有找到包含「${q.trim()}」的标签` : '当前分组暂无可用标签'}</span>
              {kw && groupFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setGroupFilter('all')}
                  className="text-[12px] font-medium text-accent hover:underline"
                >
                  在全部标签中查看匹配结果
                </button>
              )}
            </div>
          ) : sections ? (
            // 「全部标签」：按标签组分段展示
            <div className="flex flex-col gap-1.5">
              {sections.map((g) => (
                <section
                  key={g.id}
                  aria-label={g.name}
                  {...dropProps(g.id)}
                  className={`rounded-md px-2.5 py-2 transition-colors ${dropTarget === g.id ? 'bg-accent-soft/60 ring-1 ring-inset ring-accent' : ''}`}
                >
                  <div className="group/sec mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-fg-3">
                    {g.id === UNGROUPED ? <Inbox size={16} /> : <Folder size={16} />}
                    {g.name}
                    <span className="num font-normal">{g.tags.length}</span>
                    {canManage && g.id !== UNGROUPED && (
                      <span className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover/sec:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          title="重命名标签组"
                          aria-label="重命名标签组"
                          onClick={() => setGroupModal({ type: 'rename', groupId: g.id })}
                          className="grid size-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          title="删除标签组"
                          aria-label="删除标签组"
                          onClick={() => setGroupModal({ type: 'delete', groupId: g.id })}
                          className="grid size-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-2 hover:text-danger"
                        >
                          <Trash2 size={16} />
                        </button>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap content-start items-start gap-2">
                    {g.tags.map(tagChip)}
                    {addSlot(g.id, g.tags.length === 0)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap content-start items-start gap-2">
              {visibleTags.map(tagChip)}
              {addSlot(groupFilter, visibleTags.length === 0)}
            </div>
          )}
        </div>
      </div>

      )}

      {deleting && (
        <ConfirmModal
          open
          tone="danger"
          onClose={() => setDeleting(null)}
          title="删除标签？"
          desc={`${scope === 'public' ? '公共标签删除后将同步影响企业所有成员，' : ''}已打在资产与作品上的标签「${deleting.name}」会被一并移除，此操作不可撤销。`}
          confirm="删除"
          onConfirm={() => {
            deleteTag(deleting)
            setDeleting(null)
          }}
        />
      )}

      {(groupModal?.type === 'create' || groupModal?.type === 'rename') && (
        <GroupNameModal
          initial={groupModal.type === 'rename' ? groupName(groupModal.groupId) : ''}
          mode={groupModal.type}
          exists={(n) => groupExists(n, groupModal.type === 'rename' ? groupModal.groupId : undefined)}
          onClose={() => setGroupModal(null)}
          onSubmit={(name) => {
            if (groupModal.type === 'create') {
              const id = uid('g')
              updateSpace(scope, (s) => ({ ...s, groups: [...s.groups, { id, name }] }))
              setGroupFilter(id)
              toast.success(`已创建标签组「${name}」`)
            } else {
              const id = groupModal.groupId
              updateSpace(scope, (s) => ({ ...s, groups: s.groups.map((g) => (g.id === id ? { ...g, name } : g)) }))
              toast.success('标签组已重命名')
            }
            setGroupModal(null)
          }}
        />
      )}

      {groupModal?.type === 'delete' && (
        <DeleteGroupModal
          name={groupName(groupModal.groupId)}
          count={counts.get(groupModal.groupId) ?? 0}
          isPublic={scope === 'public'}
          onClose={() => setGroupModal(null)}
          onSubmit={(delMode) => {
            const id = groupModal.groupId
            const name = groupName(id)
            if (delMode === 'delete') {
              const names = space.tags.filter((t) => t.groupId === id).map((t) => t.name)
              if (names.length) {
                removeTagsAcrossAssets(names)
                removeTagsAcrossWorks(names)
                setDraft((prev) => prev.filter((x) => !names.includes(x)))
                const nextApplied = applied.filter((x) => !names.includes(x))
                if (nextApplied.length !== applied.length) onApply(nextApplied, mode)
              }
            }
            updateSpace(scope, (s) => ({
              groups: s.groups.filter((g) => g.id !== id),
              tags: delMode === 'delete' ? s.tags.filter((t) => t.groupId !== id) : s.tags.map((t) => (t.groupId === id ? { ...t, groupId: UNGROUPED } : t)),
            }))
            if (groupFilter === id) setGroupFilter('all')
            toast.success(`已删除标签组「${name}」`)
            setGroupModal(null)
          }}
        />
      )}

      {moving && (
        <MoveModal
          tags={[moving]}
          groups={[...space.groups, { id: UNGROUPED, name: '未分组' }]}
          counts={counts}
          groupExists={(n) => groupExists(n)}
          onClose={() => setMoving(null)}
          onSubmit={(target) => {
            if (target.newName) {
              const id = uid('g')
              updateSpace(scope, (s) => ({
                groups: [...s.groups, { id, name: target.newName! }],
                tags: s.tags.map((t) => (t.id === moving.id ? { ...t, groupId: id } : t)),
              }))
              toast.success(`已新建标签组「${target.newName}」并移入「${moving.name}」`)
            } else {
              moveTag(moving, target.id)
            }
            setMoving(null)
          }}
        />
      )}

      {/* 面板底部：已勾选预览 + 重置 + 一键过滤按钮 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {dataTab ? (
            <>
              <span className="text-sm text-fg-2">已选 <span className="num font-semibold text-fg">{selectedData.length}</span> 个数据标签</span>
              {selectedData.length > 0 && <Btn v="ghost" s="sm" className="min-h-11 text-sm" onClick={() => setDraftData([])}>重置</Btn>}
            </>
          ) : (
            <>
          <span className="shrink-0 text-[12px] text-fg-3">
            已选 <span className="num font-semibold text-fg">{draft.length}</span> 个标签
          </span>
          {draft.length > 0 && (
            <>
              <MatchModeToggle value={draftMode} onChange={setDraftMode} />
              <span className="mx-1 h-3 w-px bg-line-2" />
              {draft.map((t) => (
                <span
                  key={t}
                  className="inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1 pl-2 text-[12px] font-medium text-accent"
                >
                  <span>{t}</span>
                  <button
                    type="button"
                    aria-label={`取消选择 ${t}`}
                    onClick={() => toggle(t)}
                    className="grid size-4 place-items-center rounded-full text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
                  >
                    <X size={16} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={() => setDraft([])}
                className="ml-1 text-[12px] text-fg-3 transition-colors hover:text-accent"
              >
                重置
              </button>
            </>
          )}
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Btn v="ghost" s="sm" className={dataTab ? 'min-h-11 text-sm' : ''} onClick={onClose}>
            收起
          </Btn>
          <Btn
            v="primary"
            s="sm"
            className={dataTab ? 'min-h-11 text-sm' : ''}
            onClick={() => {
              if (draft.length > 0 && !dataTab) pushTagHistory(draft, draftMode)
              if (dataTags) dataTags.onApply(draft, draftMode, selectedData.map((t) => t.id))
              else onApply(draft, draftMode)
            }}
          >
            过滤
          </Btn>
        </div>
      </div>
    </section>
  )
}

/**
 * 资产列表顶部的已生效过滤标签回显条（参考截图列表上方的 `标签 包含 "..." × 清空`）：
 * 支持切换「任意满足 / 同时满足」、移除单个过滤标签或一键「清空」全部过滤条件。
 */
export function AppliedTagBar({
  tags,
  mode,
  total,
  onModeChange,
  onRemove,
  onClear,
  dataTags = [],
  onRemoveData,
}: {
  tags: string[]
  mode: TagMatchMode
  total: number
  onModeChange: (m: TagMatchMode) => void
  onRemove: (name: string) => void
  onClear: () => void
  dataTags?: DataTagOption[]
  onRemoveData?: (id: string) => void
}) {
  if (!tags.length && !dataTags.length) return null
  return (
    <div className="anim-fade-down flex flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2.5">
      {tags.length > 0 && <>
      <span className="shrink-0 text-[12px] text-fg-3">标签包含：</span>
      <MatchModeToggle value={mode} onChange={onModeChange} />
      </>}
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex h-6 items-center gap-1 rounded-xs bg-accent-soft pr-1 pl-2 text-[12px] font-medium text-accent"
          >
            <span>{t}</span>
            <button
              type="button"
              aria-label={`移除过滤标签 ${t}`}
              onClick={() => onRemove(t)}
              className="grid size-4 place-items-center rounded-xs text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
            >
              <X size={16} />
            </button>
          </span>
        ))}
        {!dataTags.length && <button
          type="button"
          onClick={onClear}
          className="ml-1 text-[12px] font-medium text-accent transition-colors hover:underline"
        >
          清空
        </button>}
      </div>
      {dataTags.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="shrink-0 text-sm text-fg-2">数据标签：</span>
          {dataTags.map((item) => (
            <Btn key={item.id} v="secondary" s="sm" className="min-h-11 max-w-full text-sm" aria-label={`移除数据标签 ${item.name}`} onClick={() => onRemoveData?.(item.id)}>
              <span className="truncate">{item.name}</span>
              <X size={16} />
            </Btn>
          ))}
          <Btn v="ghost" s="sm" className="min-h-11 text-sm" onClick={onClear}>清空</Btn>
        </div>
      )}
      <span className="ml-auto shrink-0 text-[12px] text-fg-3">
        共筛选出 <span className="num font-semibold text-fg">{total}</span> 项
      </span>
    </div>
  )
}

/** 过滤面板内的标签胶囊：单击选中过滤；可管理时支持双击重命名、拖拽移动分组，悬浮右侧出现更多操作（重命名 / 移动到标签组 / 删除） */
function FilterTagChip({
  tag,
  selected,
  canManage,
  renaming,
  dragging,
  onToggle,
  onRenameStart,
  onRename,
  onRenameCancel,
  onMove,
  onDelete,
  onDragStart,
  onDragEnd,
}: {
  tag: TagItem
  selected: boolean
  canManage: boolean
  renaming: boolean
  dragging: boolean
  onToggle: () => void
  onRenameStart: () => void
  onRename: (name: string) => void
  onRenameCancel: () => void
  onMove: () => void
  onDelete: () => void
  onDragStart: (e: DragEvent) => void
  onDragEnd: () => void
}) {
  const [value, setValue] = useState(tag.name)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const btnWrap = useRef<HTMLDivElement>(null)
  const done = useRef(false)
  const open = !!anchor
  const close = useCallback(() => setAnchor(null), [])

  useEffect(() => {
    if (renaming) {
      setValue(tag.name)
      done.current = false
    }
  }, [renaming, tag.name])

  if (renaming) {
    const commit = () => {
      if (done.current) return
      done.current = true
      onRename(value)
    }
    return (
      <input
        autoFocus
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') {
            e.stopPropagation()
            done.current = true
            onRenameCancel()
          }
        }}
        style={{ width: `${Math.max(value.length, 2) + 4}em` }}
        className="h-7 rounded-full border border-accent bg-surface-2 px-3 text-[13px] text-fg outline-none focus:ring-4 focus:ring-accent/20"
      />
    )
  }

  return (
    <div
      role="checkbox"
      aria-checked={selected}
      tabIndex={0}
      draggable={canManage}
      onDragStart={canManage ? onDragStart : undefined}
      onDragEnd={canManage ? onDragEnd : undefined}
      onClick={onToggle}
      onDoubleClick={canManage ? onRenameStart : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onToggle()
        }
      }}
      title={canManage ? `已用于 ${tag.usage} 个素材 · 单击选择，双击重命名` : `已用于 ${tag.usage} 个素材`}
      className={`group/chip inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border pr-1.5 pl-3 text-[13px] transition-colors select-none ${
        selected ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-line bg-surface-2 text-fg hover:border-accent/50 hover:bg-surface-3'
      } ${dragging ? 'opacity-40' : ''}`}
    >
      {selected && <CheckIcon size={16} className="-ml-0.5 text-accent" />}
      <span className="leading-5">{tag.name}</span>
      <span
        className={`num min-w-5 text-center text-[12px] ${canManage ? (open ? 'hidden' : 'group-hover/chip:hidden') : ''} ${
          selected ? 'text-accent' : 'text-fg-3'
        }`}
      >
        {tag.usage}
      </span>
      {canManage && (
        <div ref={btnWrap} className={`relative ${open ? 'block' : 'hidden group-hover/chip:block'}`}>
          <button
            type="button"
            aria-label="标签操作"
            onClick={(e) => {
              e.stopPropagation()
              setAnchor(open ? null : e.currentTarget.getBoundingClientRect())
            }}
            className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:bg-surface hover:text-fg"
          >
            <MoreHorizontal size={16} />
          </button>
          {anchor && (
            <ActionMenu
              anchor={{ kind: 'below', rect: anchor }}
              title={tag.name}
              width={148}
              keep={btnWrap}
              onClose={close}
              actions={[
                { label: '重命名', icon: <Pencil size={16} />, onSelect: onRenameStart },
                { label: '移动到标签组', icon: <FolderInput size={16} />, onSelect: onMove },
                { label: '删除标签', icon: <Trash2 size={16} />, danger: true, onSelect: onDelete },
              ]}
            />
          )}
        </div>
      )}
    </div>
  )
}

/** 过滤面板左侧标签组行：支持拖放标签移入（高亮提示）与悬浮操作菜单（在此组新增标签 / 重命名 / 删除） */
function FilterGroupItem({
  icon,
  label,
  count,
  active,
  dropping,
  onClick,
  menu,
  ...drop
}: {
  icon: ReactNode
  label: string
  count: number
  active: boolean
  dropping?: boolean
  onClick: () => void
  menu?: { label: string; icon?: ReactNode; danger?: boolean; onClick: () => void }[]
  onDragOver?: (e: DragEvent) => void
  onDragLeave?: (e: DragEvent) => void
  onDrop?: (e: DragEvent) => void
}) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const btnWrap = useRef<HTMLDivElement>(null)
  const open = !!anchor
  const close = useCallback(() => setAnchor(null), [])

  return (
    <div
      {...drop}
      onClick={onClick}
      className={`group/nav relative flex h-8 cursor-pointer items-center gap-2 rounded-sm pr-1.5 pl-2.5 text-[13px] transition-colors ${
        dropping
          ? 'bg-accent-soft text-accent ring-2 ring-inset ring-accent'
          : active
            ? 'bg-accent-soft font-semibold text-accent'
            : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
      }`}
    >
      <span className={`shrink-0 ${active || dropping ? 'text-accent' : 'text-fg-3'}`}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      <span className={`num min-w-5 text-center text-[12px] ${active ? 'text-accent' : 'text-fg-3'} ${menu ? (open ? 'hidden' : 'group-hover/nav:hidden') : ''}`}>{count}</span>
      {menu && (
        <div ref={btnWrap} className={`relative ${open ? 'block' : 'hidden group-hover/nav:block'}`}>
          <button
            type="button"
            aria-label="标签组操作"
            onClick={(e) => {
              e.stopPropagation()
              setAnchor(open ? null : e.currentTarget.getBoundingClientRect())
            }}
            className="grid size-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            <MoreHorizontal size={16} />
          </button>
          {anchor && (
            <ActionMenu
              anchor={{ kind: 'below', rect: anchor }}
              title={label}
              width={168}
              keep={btnWrap}
              onClose={close}
              actions={menu.map((m) => ({ label: m.label, icon: m.icon, danger: m.danger, onSelect: m.onClick }))}
            />
          )}
        </div>
      )}
    </div>
  )
}

/** 过滤面板内的行内快速添加输入框：回车添加，逗号 / 顿号 / 换行分隔可批量，失焦自动提交并收起，Esc 取消 */
function InlineFilterAdd({ onSubmit, onClose }: { onSubmit: (names: string[]) => void; onClose: () => void }) {
  const [value, setValue] = useState('')
  const submit = () => {
    const names = splitNames(value)
    if (names.length) onSubmit(names)
    setValue('')
  }
  return (
    <div className="inline-flex h-7 items-center gap-1 rounded-full border border-accent bg-surface-2 pr-2 pl-3 ring-4 ring-accent/15">
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
          if (e.key === 'Escape') {
            e.stopPropagation()
            onClose()
          }
        }}
        onBlur={() => {
          submit()
          onClose()
        }}
        placeholder="回车添加，逗号分隔可批量"
        className="w-44 bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-3"
      />
      <span className="rounded-xs bg-surface-3 px-1 text-[10px] text-fg-3">↵</span>
    </div>
  )
}
