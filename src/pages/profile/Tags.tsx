import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import TagGroupSelect from './TagGroupSelect'
import {
  ActionMenu,
  AutoGrid,
  BatchBar,
  Btn,
  CheckIcon,
  ChevronRight,
  ConfirmModal,
  Eye,
  FIELD_GAP,
  Field,
  Folder,
  FolderInput,
  FolderPlus,
  Globe,
  Inbox,
  Info,
  LayoutGrid,
  Lock,
  Menu,
  MenuItem,
  Modal,
  ModalBody,
  ModalFoot,
  MoreHorizontal,
  MousePointerClick,
  Move,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Switch,
  Tag,
  TagIcon,
  TitleHead,
  Trash2,
  TrendingUp,
  Users,
  X,
  Zap,
  toast,
  useCompact,
} from '@/aurora-kit'
import { removeTagsAcrossAssets, renameTagAcrossAssets } from '@/pages/assets/store'
import { removeTagsAcrossWorks, renameTagAcrossWorks } from '@/pages/works/store'
import { useCurrentSpace } from '@/app/user'
import {
  METRICS,
  METRIC_ORDER,
  RULE_TONES,
  UNGROUPED,
  activeConditionOf,
  formatConditionRange,
  hitsOf,
  nowString,
  toneMeta,
  uid,
  updateRules,
  updateSpace,
  useTagScopes,
  useTagState,
  type Condition,
  type DataRule,
  type ManualScope,
  type Metric,
  type TagItem,
  type TagSpace,
  type TagTab,
} from './tagStore'

const TYPES: { key: TagTab; label: string; desc: string; hint: string; icon: typeof Globe; cluster: 'manual' | 'auto' }[] = [
  {
    key: 'public',
    label: '公共标签',
    desc: '全员可见 · 管理员创建',
    hint: '公共标签对平台全部成员可见，新增、修改或删除会同步影响所有人。',
    icon: Globe,
    cluster: 'manual',
  },
  {
    key: 'personal',
    label: '个人标签',
    desc: '仅自己可见 · 个人整理与检索',
    hint: '个人标签仅你自己可见，其他成员不可见，可自由创建标签组与标签整理素材。',
    icon: Lock,
    cluster: 'manual',
  },
  {
    key: 'data',
    label: '数据标签',
    desc: '全员可见 · 管理员创建',
    hint: '无需手动打标：素材的展示、点击或支付 ROI 达到设定阈值后，系统会自动为其打上对应标签。',
    icon: Zap,
    cluster: 'auto',
  },
]

const splitNames = (raw: string) =>
  Array.from(
    new Set(
      raw
        .split(/[,，、\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  )

/**
 * 个人中心 · 标签管理：
 * 融合两版原型方案——支持「公共标签」「个人标签」分组管理（拖拽跨组迁移、行内快速添加、批量新增、双击行内改名、批量移动与删除）
 * 以及「数据标签」自动打标规则（展示 / 点击 / 支付 ROI 阈值配置、实时命中预估与命中素材明细）。
 */
export default function TagsSection() {
  const { spaces, rules } = useTagState()
  const curSpace = useCurrentSpace()
  // 企业子账号（创作者）：个人标签可管理，公共标签与数据标签仅可查看
  const isSubAccount = curSpace.kind === 'enterprise' && curSpace.role !== '管理员'
  const hasEmptyDataTags = isSubAccount && curSpace.id === 'shanhai'
  // 个人空间：个人标签 + 数据标签；企业空间：公共标签 + 个人标签 + 数据标签
  const scopes = useTagScopes()
  const allowed: TagTab[] = isSubAccount ? ['personal', 'public', 'data'] : [...scopes, 'data']
  const [picked, setTab] = useState<TagTab>(allowed[0])
  const [showPermissionNotice, setShowPermissionNotice] = useState(true)
  const tab: TagTab = allowed.includes(picked) ? picked : allowed[0]
  const types = TYPES.filter((t) => allowed.includes(t.key))
  const manualTypes = types.filter((t) => t.cluster === 'manual')
  const autoTypes = types.filter((t) => t.cluster === 'auto')
  const counts: Record<TagTab, number> = {
    public: spaces.public.tags.length,
    personal: spaces.personal.tags.length,
    data: hasEmptyDataTags ? 0 : rules.length,
  }

  return (
    <div className="flex flex-col gap-4">
      {isSubAccount && showPermissionNotice && (
        <div className="flex items-center gap-2 rounded-lg bg-surface px-4 py-3 text-[12px] text-fg-2 shadow-[var(--shadow-card)]">
          <Info size={16} className="shrink-0 text-fg-3" />
          <span className="flex-1">公共标签与数据标签仅供查看，只有企业管理员可以编辑；个人标签仍可自由管理。</span>
          <Btn v="ghost" s="sm" aria-label="关闭权限提醒" onClick={() => setShowPermissionNotice(false)} className="shrink-0 !px-2">
            <X size={16} />
          </Btn>
        </div>
      )}
      <div className="flex flex-wrap items-stretch justify-between gap-4 rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-stretch gap-3">
          {manualTypes.length > 0 && (
            <ScopeCluster label="手动打标" hint="由成员为素材选择标签">
              {manualTypes.map((t) => (
                <ScopeCard key={t.key} item={t} count={counts[t.key]} active={tab === t.key} onClick={() => setTab(t.key)} />
              ))}
            </ScopeCluster>
          )}
          {autoTypes.length > 0 && (
            <ScopeCluster label="自动打标" hint="系统按规则计算">
              {autoTypes.map((t) => (
                <ScopeCard key={t.key} item={t} count={counts[t.key]} active={tab === t.key} onClick={() => setTab(t.key)} />
              ))}
            </ScopeCluster>
          )}
        </div>
      </div>

      {tab === 'data' ? (
        <DataTagPanel
          rules={hasEmptyDataTags ? [] : rules}
          readOnly={isSubAccount}
          emptyState={
            hasEmptyDataTags
              ? {
                  title: '当前数据标签为空',
                  desc: '数据标签需要管理员创建，请联系企业管理员',
                }
              : undefined
          }
        />
      ) : (
        <ManualTagPanel key={tab} scope={tab} space={spaces[tab]} readOnly={isSubAccount && tab === 'public'} onUpdate={(fn) => updateSpace(tab, fn)} />
      )}
    </div>
  )
}

function ScopeCluster({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-md bg-surface-2 p-2">
      <div className="flex items-center gap-2 px-2 text-[11px]">
        <span className="font-semibold text-fg-2">{label}</span>
        <span className="text-fg-3">{hint}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function ScopeCard({ item, count, active, onClick }: { item: (typeof TYPES)[number]; count: number; active: boolean; onClick: () => void }) {
  const Icon = item.icon
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-w-[220px] items-center gap-3 rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
        active ? 'border-accent bg-surface text-fg shadow-[var(--shadow-1)]' : 'border-transparent bg-transparent text-fg-2 hover:bg-surface/60 hover:text-fg'
      }`}
    >
      <span className={`grid size-9 shrink-0 place-items-center rounded-sm transition-colors ${active ? 'bg-accent text-white' : 'bg-surface-3 text-fg-3'}`}>
        <Icon size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`text-[14px] font-semibold ${active ? 'text-fg' : 'text-fg-2'}`}>{item.label}</span>
          <span className={`num rounded-xs px-1.5 py-0.5 text-[11px] font-medium ${active ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-fg-3'}`}>{count}</span>
        </span>
        <span className="mt-0.5 block truncate text-[12px] text-fg-3">{item.desc}</span>
      </span>
    </button>
  )
}

/* =====================================================================
 * 手动标签面板（公共标签 / 个人标签）
 * ===================================================================== */

type ModalState =
  | null
  | { type: 'createTags'; groupId: string }
  | { type: 'createGroup' }
  | { type: 'renameGroup'; groupId: string }
  | { type: 'deleteGroup'; groupId: string }
  | { type: 'move'; ids: string[] }
  | { type: 'deleteTags'; ids: string[] }

function ManualTagPanel({
  scope,
  space,
  readOnly = false,
  onUpdate,
}: {
  scope: ManualScope
  space: TagSpace
  readOnly?: boolean
  onUpdate: (fn: (s: TagSpace) => TagSpace) => void
}) {
  const compact = useCompact()
  const [view, setView] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<string | null>(null)
  const [addingIn, setAddingIn] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const [dragging, setDragging] = useState<string[]>([])
  const [modal, setModal] = useState<ModalState>(null)
  const dragIds = useRef<string[]>([])

  const isPublic = scope === 'public'

  useEffect(() => {
    if (view !== 'all' && view !== UNGROUPED && !space.groups.some((g) => g.id === view)) setView('all')
  }, [space.groups, view])

  useEffect(() => {
    if (selected.size === 0 || modal) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(new Set())
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [selected.size, modal])

  const groupName = (k: string) => (k === UNGROUPED ? '未分组' : (space.groups.find((g) => g.id === k)?.name ?? '未分组'))
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of space.tags) m.set(t.groupId, (m.get(t.groupId) ?? 0) + 1)
    return m
  }, [space.tags])

  const tagExists = (name: string, exceptId?: string) => space.tags.some((t) => t.name === name && t.id !== exceptId)
  const groupExists = (name: string, exceptId?: string) => name === '未分组' || space.groups.some((g) => g.name === name && g.id !== exceptId)

  function addTags(names: string[], groupId: string) {
    const fresh = names.filter((n) => !tagExists(n))
    const dup = names.length - fresh.length
    if (fresh.length) {
      onUpdate((s) => ({
        ...s,
        tags: [...s.tags, ...fresh.map((name) => ({ id: uid('t'), name, groupId, usage: 0 }))],
      }))
    }
    if (dup && fresh.length) toast.info(`已添加 ${fresh.length} 个标签，${dup} 个重名已跳过`)
    else if (dup) toast.warning(`标签「${names[0]}」已存在`)
    else if (fresh.length === 1) toast.success(`已添加标签「${fresh[0]}」到「${groupName(groupId)}」`)
    else if (fresh.length > 1) toast.success(`已添加 ${fresh.length} 个标签到「${groupName(groupId)}」`)
    return fresh.length
  }

  function moveTags(ids: string[], groupId: string) {
    const moving = space.tags.filter((t) => ids.includes(t.id) && t.groupId !== groupId)
    if (!moving.length) return
    onUpdate((s) => ({
      ...s,
      tags: s.tags.map((t) => (ids.includes(t.id) ? { ...t, groupId } : t)),
    }))
    setSelected(new Set())
    toast.success(moving.length === 1 ? `已将「${moving[0].name}」移动到「${groupName(groupId)}」` : `已将 ${moving.length} 个标签移动到「${groupName(groupId)}」`)
  }

  function deleteTags(ids: string[]) {
    const names = space.tags.filter((t) => ids.includes(t.id)).map((t) => t.name)
    onUpdate((s) => ({ ...s, tags: s.tags.filter((t) => !ids.includes(t.id)) }))
    if (names.length) {
      removeTagsAcrossAssets(names)
      removeTagsAcrossWorks(names)
    }
    setSelected((prev) => {
      const n = new Set(prev)
      ids.forEach((id) => n.delete(id))
      return n
    })
    toast.success(`已删除 ${ids.length} 个标签`)
  }

  function renameTag(id: string, name: string) {
    setRenaming(null)
    const tag = space.tags.find((t) => t.id === id)
    if (!tag || !name || name === tag.name) return
    if (tagExists(name, id)) return void toast.warning(`标签「${name}」已存在`)
    renameTagAcrossAssets(tag.name, name)
    renameTagAcrossWorks(tag.name, name)
    onUpdate((s) => ({ ...s, tags: s.tags.map((t) => (t.id === id ? { ...t, name } : t)) }))
    toast.success('标签已重命名')
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  function onDragStart(e: DragEvent, tag: TagItem) {
    const ids = selected.has(tag.id) ? [...selected] : [tag.id]
    dragIds.current = ids
    setDragging(ids)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', ids.join(','))
  }
  function onDragEnd() {
    dragIds.current = []
    setDragging([])
    setDropTarget(null)
  }
  const dropProps = (key: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragIds.current.length) return
      e.preventDefault()
      if (dropTarget !== key) setDropTarget(key)
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropTarget((t) => (t === key ? null : t))
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      const ids = dragIds.current
      onDragEnd()
      moveTags(ids, key)
    },
  })

  const q = query.trim().toLowerCase()
  const keys = view === 'all' ? [...space.groups.map((g) => g.id), UNGROUPED] : [view]
  const sections = keys
    .map((key) => ({
      key,
      tags: space.tags.filter((t) => t.groupId === key && (!q || t.name.toLowerCase().includes(q))),
    }))
    .filter((s) => (q ? s.tags.length > 0 : view !== 'all' || s.key !== UNGROUPED || s.tags.length > 0))
  const visibleTags = sections.flatMap((s) => s.tags)
  const pickedIds = visibleTags.filter((t) => selected.has(t.id)).map((t) => t.id)

  return (
    <div className="flex min-w-0 items-start gap-5">
      {/* 左侧：标签组目录导航（树菜单） */}
      <aside className="sticky top-[72px] flex w-64 shrink-0 flex-col rounded-lg bg-surface p-3 shadow-[var(--shadow-card)]">
        <GroupNavItem icon={<LayoutGrid size={16} />} label="全部标签" count={space.tags.length} active={view === 'all'} onClick={() => setView('all')} />
        <div className="mt-3 mb-1.5 flex items-center justify-between pr-1.5 pl-2.5">
          <span className="text-[12px] font-semibold text-fg-3">
            标签组 · <span className="num">{space.groups.length}</span>
          </span>
          {!readOnly && (
            <Tip label="新建标签组">
              <button
                type="button"
                onClick={() => setModal({ type: 'createGroup' })}
                aria-label="新建标签组"
                className="grid size-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-accent-soft hover:text-accent"
              >
                <Plus size={16} />
              </button>
            </Tip>
          )}
        </div>
        <div className="scroll-hover max-h-[calc(var(--app-vh)-320px)] space-y-0.5 overflow-y-auto pr-0">
          {space.groups.map((g) => (
            <GroupNavItem
              key={g.id}
              icon={<Folder size={16} />}
              label={g.name}
              count={counts.get(g.id) ?? 0}
              active={view === g.id}
              dropping={dropTarget === g.id}
              className="w-[232px]"
              onClick={() => setView(g.id)}
              menu={
                readOnly
                  ? undefined
                  : [
                      { label: '在此组新增标签', icon: <Plus size={16} />, onClick: () => setModal({ type: 'createTags', groupId: g.id }) },
                      { label: '重命名标签组', icon: <Pencil size={16} />, onClick: () => setModal({ type: 'renameGroup', groupId: g.id }) },
                      { label: '删除标签组', icon: <Trash2 size={16} />, danger: true, onClick: () => setModal({ type: 'deleteGroup', groupId: g.id }) },
                    ]
              }
              {...(readOnly ? {} : dropProps(g.id))}
            />
          ))}
          {space.groups.length === 0 && <p className="px-2 py-6 text-center text-[12px] text-fg-3">还没有标签组，点击右上角「新建」创建</p>}
        </div>
        <div className="mt-2 border-t border-line pt-2">
          <GroupNavItem
            icon={<Inbox size={16} />}
            label="未分组"
            count={counts.get(UNGROUPED) ?? 0}
            active={view === UNGROUPED}
            dropping={dropTarget === UNGROUPED}
            onClick={() => setView(UNGROUPED)}
            {...(readOnly ? {} : dropProps(UNGROUPED))}
          />
        </div>
      </aside>

      {/* 右侧：搜索工具栏 + 批量操作栏 + 分组标签卡片 */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-surface p-3 shadow-[var(--shadow-card)]">
          <Field
            layout="icon"
            icon="search"
            value={query}
            onChange={setQuery}
            placeholder={view === 'all' ? '搜索全部标签名称' : `在「${groupName(view)}」中搜索`}
            className="w-72 [&>div]:!h-9"
            suffix={
              query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清空搜索"
                  className="mr-2 grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg"
                >
                  <X size={16} />
                </button>
              )
            }
          />
          {q && (
            <span className="text-[13px] text-fg-2">
              找到 <span className="num font-semibold text-fg">{visibleTags.length}</span> 个标签
            </span>
          )}
          {!readOnly && <div className="ml-auto flex items-center gap-2">
            {!compact && (
              <span className="mr-2 flex items-center gap-1.5 text-[12px] text-fg-3">
                <Move size={16} />
                拖拽标签可跨组移动，点击可多选
              </span>
            )}
            <Btn v="secondary" s="sm" onClick={() => setModal({ type: 'createGroup' })}>
              <FolderPlus size={16} />
              新建标签组
            </Btn>
            <Btn v="primary" s="sm" onClick={() => setModal({ type: 'createTags', groupId: view === 'all' ? UNGROUPED : view })}>
              <Plus size={16} />
              新建标签
            </Btn>
          </div>}
        </div>

        {!readOnly && pickedIds.length > 0 && (
          <div className="sticky top-[72px] z-20">
            <BatchBar
              count={pickedIds.length}
              total={visibleTags.length}
              onAll={(on) => setSelected(new Set(on ? visibleTags.map((t) => t.id) : []))}
              onInvert={() => setSelected(new Set(visibleTags.filter((t) => !selected.has(t.id)).map((t) => t.id)))}
              onClear={() => setSelected(new Set())}
              actions={[
                { label: '移动到标签组', icon: <FolderInput size={16} />, onClick: () => setModal({ type: 'move', ids: pickedIds }) },
                { label: '删除', icon: <Trash2 size={16} />, danger: true, onClick: () => setModal({ type: 'deleteTags', ids: pickedIds }) },
              ]}
            />
          </div>
        )}

        {sections.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-surface py-20 text-center shadow-[var(--shadow-card)]">
            <Search size={24} className="text-fg-3" />
            <div className="text-[14px] font-semibold text-fg">{q ? `没有找到包含「${query.trim()}」的标签` : '当前分组还没有标签'}</div>
            <div className="text-[12px] text-fg-3">
              {q ? (readOnly ? '换个关键词试试' : '换个关键词试试，或直接新建这个标签') : readOnly ? '当前分组暂无可查看的标签' : '点击右上角「新建标签」或在组内快速添加'}
            </div>
            {q && (
              <Btn v="secondary" s="sm" className="mt-2" onClick={() => setQuery('')}>
                清空搜索
              </Btn>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sections.map(({ key, tags }) => {
              const group = space.groups.find((g) => g.id === key)
              const total = counts.get(key) ?? 0
              const allSelected = tags.length > 0 && tags.every((t) => selected.has(t.id))
              const isOver = dropTarget === key
              return (
                <div
                  key={key}
                  {...(readOnly ? {} : dropProps(key))}
                  className={`group/sec rounded-lg bg-surface p-5 shadow-[var(--shadow-card)] transition-colors ${isOver ? 'bg-accent-soft ring-2 ring-inset ring-accent' : ''}`}
                >
                  <div className="mb-3.5 flex items-center gap-2">
                    {key === UNGROUPED ? <Inbox size={16} className="text-fg-3" /> : <Folder size={16} className="text-accent" />}
                    <h3 className="text-[15px] font-semibold text-fg">{groupName(key)}</h3>
                    <span className="num rounded-xs bg-surface-2 px-2 py-0.5 text-[12px] text-fg-2">{total}</span>
                    {isOver && <span className="text-[12px] font-medium text-accent">松开以移入此组</span>}
                    {!readOnly && <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity group-hover/sec:opacity-100 focus-within:opacity-100">
                      {tags.length > 0 && (
                        <Btn
                          v="ghost"
                          s="sm"
                          onClick={() =>
                            setSelected((prev) => {
                              const n = new Set(prev)
                              tags.forEach((t) => (allSelected ? n.delete(t.id) : n.add(t.id)))
                              return n
                            })
                          }
                        >
                          {allSelected ? '取消全选' : '全选本组'}
                        </Btn>
                      )}
                      {group && (
                        <>
                          <Tip label="编辑">
                            <Btn v="ghost" s="sm" aria-label="重命名标签组" onClick={() => setModal({ type: 'renameGroup', groupId: key })} className="!px-2">
                              <Pencil size={16} />
                            </Btn>
                          </Tip>
                          <Tip label="删除">
                            <Btn v="ghost" s="sm" aria-label="删除标签组" onClick={() => setModal({ type: 'deleteGroup', groupId: key })} className="!px-2 hover:!text-danger">
                              <Trash2 size={16} />
                            </Btn>
                          </Tip>
                        </>
                      )}
                    </div>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {tags.map((tag) => (
                      <TagChip
                        key={tag.id}
                        tag={tag}
                        query={q}
                        readOnly={readOnly}
                        selected={selected.has(tag.id)}
                        dragging={dragging.includes(tag.id)}
                        renaming={renaming === tag.id}
                        onToggle={() => toggle(tag.id)}
                        onRenameStart={() => setRenaming(tag.id)}
                        onRename={(name) => renameTag(tag.id, name)}
                        onRenameCancel={() => setRenaming(null)}
                        onMove={() => setModal({ type: 'move', ids: [tag.id] })}
                        onDelete={() => setModal({ type: 'deleteTags', ids: [tag.id] })}
                        onDragStart={(e) => onDragStart(e, tag)}
                        onDragEnd={onDragEnd}
                      />
                    ))}
                    {!readOnly && (addingIn === key ? (
                      <InlineAdd onSubmit={(names) => addTags(names, key)} onClose={() => setAddingIn(null)} />
                    ) : (
                      !q && (
                        <button
                          type="button"
                          onClick={() => setAddingIn(key)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-line-2 px-3 text-[13px] text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
                        >
                          <Plus size={16} />
                          {tags.length === 0 ? '添加标签，或将标签拖到此处' : '添加'}
                        </button>
                      )
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 弹窗：批量新建标签 */}
      {!readOnly && modal?.type === 'createTags' && (
        <CreateTagsModal
          groups={[...space.groups.map((g) => ({ id: g.id, name: g.name })), { id: UNGROUPED, name: '未分组' }]}
          defaultGroup={modal.groupId}
          isPublic={isPublic}
          exists={(n) => tagExists(n)}
          onClose={() => setModal(null)}
          onSubmit={(names, groupId) => {
            addTags(names, groupId)
            setModal(null)
          }}
        />
      )}
      {/* 弹窗：新建 / 重命名标签组 */}
      {!readOnly && (modal?.type === 'createGroup' || modal?.type === 'renameGroup') && (
        <GroupNameModal
          initial={modal.type === 'renameGroup' ? groupName(modal.groupId) : ''}
          mode={modal.type === 'createGroup' ? 'create' : 'rename'}
          exists={(n) => groupExists(n, modal.type === 'renameGroup' ? modal.groupId : undefined)}
          onClose={() => setModal(null)}
          onSubmit={(name) => {
            if (modal.type === 'createGroup') {
              const id = uid('g')
              onUpdate((s) => ({ ...s, groups: [...s.groups, { id, name }] }))
              setView(id)
              toast.success(`已创建标签组「${name}」`)
            } else {
              const id = modal.groupId
              onUpdate((s) => ({ ...s, groups: s.groups.map((g) => (g.id === id ? { ...g, name } : g)) }))
              toast.success('标签组已重命名')
            }
            setModal(null)
          }}
        />
      )}
      {/* 弹窗：删除标签组 */}
      {!readOnly && modal?.type === 'deleteGroup' && (
        <DeleteGroupModal
          name={groupName(modal.groupId)}
          count={counts.get(modal.groupId) ?? 0}
          isPublic={isPublic}
          onClose={() => setModal(null)}
          onSubmit={(mode) => {
            const id = modal.groupId
            const name = groupName(id)
            if (mode === 'delete') {
              const names = space.tags.filter((t) => t.groupId === id).map((t) => t.name)
              if (names.length) {
                removeTagsAcrossAssets(names)
                removeTagsAcrossWorks(names)
              }
            }
            onUpdate((s) => ({
              groups: s.groups.filter((g) => g.id !== id),
              tags: mode === 'delete' ? s.tags.filter((t) => t.groupId !== id) : s.tags.map((t) => (t.groupId === id ? { ...t, groupId: UNGROUPED } : t)),
            }))
            toast.success(`已删除标签组「${name}」`)
            setModal(null)
          }}
        />
      )}
      {/* 弹窗：移动标签到分组 */}
      {!readOnly && modal?.type === 'move' && (
        <MoveModal
          tags={space.tags.filter((t) => modal.ids.includes(t.id))}
          groups={[...space.groups.map((g) => ({ id: g.id, name: g.name })), { id: UNGROUPED, name: '未分组' }]}
          counts={counts}
          groupExists={(n) => groupExists(n)}
          onClose={() => setModal(null)}
          onSubmit={(target) => {
            if (target.newName) {
              const groupId = uid('g')
              const g = { id: groupId, name: target.newName }
              onUpdate((s) => ({
                groups: [...s.groups, g],
                tags: s.tags.map((t) => (modal.ids.includes(t.id) ? { ...t, groupId } : t)),
              }))
              setSelected(new Set())
              toast.success(`已新建「${target.newName}」并移入 ${modal.ids.length} 个标签`)
            } else {
              moveTags(modal.ids, target.id)
            }
            setModal(null)
          }}
        />
      )}
      {/* 弹窗：确认删除标签 */}
      {!readOnly && modal?.type === 'deleteTags' && (
        <ConfirmModal
          open
          onClose={() => setModal(null)}
          title={modal.ids.length === 1 ? `删除标签「${space.tags.find((t) => t.id === modal.ids[0])?.name ?? ''}」` : `删除选中的 ${modal.ids.length} 个标签`}
          desc={`${isPublic ? '公共标签删除后将同步影响平台所有成员，' : ''}已打在素材上的该标签会被一并移除，此操作不可恢复。`}
          confirm="确认删除"
          onConfirm={() => {
            deleteTags(modal.ids)
            setModal(null)
          }}
        />
      )}
    </div>
  )
}

function GroupNavItem({
  icon,
  label,
  count,
  active,
  dropping,
  className = '',
  onClick,
  menu,
  ...drop
}: {
  icon: ReactNode
  label: string
  count: number
  active: boolean
  dropping?: boolean
  className?: string
  onClick: () => void
  menu?: { label: string; icon?: ReactNode; danger?: boolean; onClick: () => void }[]
  onDragOver?: (e: DragEvent) => void
  onDragLeave?: (e: DragEvent) => void
  onDrop?: (e: DragEvent) => void
}) {
  // 更多操作菜单：以浮层渲染在所有容器上方（不受导航滚动区裁切），空间不足时自动翻转并限制在视口内
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const open = !!anchor
  const btnWrap = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setAnchor(null), [])

  return (
    <div
      {...drop}
      onClick={onClick}
      className={`group/nav relative flex h-9 cursor-pointer items-center gap-2.5 rounded-sm pr-1.5 pl-2.5 text-[13px] transition-colors ${
        dropping ? 'bg-accent-soft text-accent ring-2 ring-inset ring-accent' : active ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
      } ${className}`}
    >
      <span className={`shrink-0 ${active || dropping ? 'text-accent' : 'text-fg-3'}`}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      <span className={`num min-w-6 text-center text-[12px] ${active ? 'text-accent' : 'text-fg-3'} ${menu ? 'group-hover/nav:hidden' : ''}`}>{count}</span>
      {menu && (
        <div ref={btnWrap} className={`relative ${open ? 'block' : 'hidden group-hover/nav:block'}`}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setAnchor(open ? null : e.currentTarget.getBoundingClientRect())
            }}
            aria-label="标签组操作"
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

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const i = text.toLowerCase().indexOf(query)
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-xs bg-accent-soft px-0.5 text-accent">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

function TagChip({
  tag,
  query,
  readOnly,
  selected,
  dragging,
  renaming,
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
  query: string
  readOnly: boolean
  selected: boolean
  dragging: boolean
  renaming: boolean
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
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const done = useRef(false)

  useEffect(() => {
    if (renaming) {
      setValue(tag.name)
      done.current = false
    }
  }, [renaming, tag.name])

  useEffect(() => {
    if (!menuOpen) return
    const down = (e: PointerEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false)
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [menuOpen])

  if (renaming) {
    const commit = () => {
      if (done.current) return
      done.current = true
      onRename(value.trim())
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
        className="h-8 rounded-full border border-accent bg-surface-2 px-3 text-[13px] text-fg outline-none focus:ring-4 focus:ring-accent/20"
      />
    )
  }

  return (
    <div
      ref={menuRef}
      draggable={!readOnly}
      onDragStart={readOnly ? undefined : onDragStart}
      onDragEnd={readOnly ? undefined : onDragEnd}
      onClick={readOnly ? undefined : onToggle}
      onDoubleClick={readOnly ? undefined : onRenameStart}
      title={readOnly ? `已用于 ${tag.usage} 个素材 · 仅管理员可编辑` : `已用于 ${tag.usage} 个素材 · 单击选择，双击重命名`}
      className={`group/chip relative inline-flex h-8 items-center gap-1.5 rounded-full border pr-1.5 pl-3 text-[13px] transition-colors select-none ${
        selected ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface-2 text-fg hover:border-accent/50 hover:bg-surface-3'
      } ${readOnly ? 'cursor-default' : 'cursor-pointer'} ${dragging ? 'opacity-40' : ''}`}
    >
      {selected && <CheckIcon size={16} className="-ml-0.5 text-accent" />}
      <span className="font-medium">
        <Highlight text={tag.name} query={query} />
      </span>
      <span className={`num min-w-5 text-center text-[12px] ${menuOpen ? 'hidden' : 'group-hover/chip:hidden'} ${selected ? 'text-accent' : 'text-fg-3'}`}>
        {tag.usage}
      </span>
      {!readOnly && (
        <button
          type="button"
          onClick={(e) => (e.stopPropagation(), setMenuOpen((o) => !o))}
          aria-label="标签操作"
          className={`size-5 place-items-center rounded-full text-fg-3 transition-colors hover:bg-surface hover:text-fg ${menuOpen ? 'grid' : 'hidden group-hover/chip:grid'}`}
        >
          <MoreHorizontal size={16} />
        </button>
      )}
      {!readOnly && menuOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <Menu className="left-0">
            <MenuItem onClick={() => (setMenuOpen(false), onRenameStart())}>
              <Pencil size={16} />
              重命名
            </MenuItem>
            <MenuItem onClick={() => (setMenuOpen(false), onMove())}>
              <FolderInput size={16} />
              移动到标签组
            </MenuItem>
            <MenuItem onClick={() => (setMenuOpen(false), onDelete())}>
              <span className="flex items-center gap-2 text-danger">
                <Trash2 size={16} />
                删除标签
              </span>
            </MenuItem>
          </Menu>
        </div>
      )}
    </div>
  )
}

function InlineAdd({ onSubmit, onClose }: { onSubmit: (names: string[]) => number; onClose: () => void }) {
  const [value, setValue] = useState('')
  const submit = () => {
    const names = splitNames(value)
    if (names.length) onSubmit(names)
    setValue('')
  }
  return (
    <div className="inline-flex h-8 items-center gap-1 rounded-full border border-accent bg-surface-2 pr-2 pl-3 ring-4 ring-accent/15">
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

function CreateTagsModal({
  groups,
  defaultGroup,
  isPublic,
  exists,
  onClose,
  onSubmit,
}: {
  groups: { id: string; name: string }[]
  defaultGroup: string
  isPublic: boolean
  exists: (n: string) => boolean
  onClose: () => void
  onSubmit: (names: string[], groupId: string) => void
}) {
  const [raw, setRaw] = useState('')
  const [groupName, setGroupName] = useState(() => groups.find((g) => g.id === defaultGroup)?.name ?? groups[0]?.name ?? '未分组')
  const names = splitNames(raw)
  const fresh = names.filter((n) => !exists(n))
  const targetId = groups.find((g) => g.name === groupName)?.id ?? defaultGroup

  return (
    <Modal open onClose={onClose} size="md" label={isPublic ? '新建公共标签' : '新建个人标签'}>
      <TitleHead title={isPublic ? '新建公共标签' : '新建个人标签'} />
      <ModalBody>
        <div className="flex flex-col" style={{ gap: FIELD_GAP }}>
          <p className="text-[12px] text-fg-3">{isPublic ? '新建后平台所有成员都可以使用这些标签。' : '仅你自己可见，可随时调整。'}</p>
          <Field
            kind="textarea"
            rows={3}
            label="标签名称"
            required
            value={raw}
            onChange={setRaw}
            placeholder="支持批量创建，用逗号、顿号或换行分隔，例如：保湿，敏感肌，平价"
          />
          {names.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {names.map((n) => (
                <span
                  key={n}
                  className={`inline-flex h-6 items-center rounded-xs px-2 text-[12px] ${
                    exists(n) ? 'bg-danger/15 text-danger line-through' : 'bg-accent-soft text-accent'
                  }`}
                  title={exists(n) ? '已存在同名标签' : undefined}
                >
                  {n}
                </span>
              ))}
              {names.length !== fresh.length && <span className="text-[12px] text-danger">划线标签已存在，将被自动跳过</span>}
            </div>
          )}
          <TagGroupSelect value={groupName} onChange={setGroupName} options={groups.map((g) => g.name)} />
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={fresh.length === 0} onClick={() => onSubmit(fresh, targetId)}>
          创建{fresh.length > 0 ? ` ${fresh.length} 个标签` : ''}
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

export function GroupNameModal({
  initial,
  mode,
  exists,
  onClose,
  onSubmit,
}: {
  initial: string
  mode: 'create' | 'rename'
  exists: (n: string) => boolean
  onClose: () => void
  onSubmit: (name: string) => void
}) {
  const [name, setName] = useState(initial)
  const v = name.trim()
  const dup = v !== initial && exists(v)
  const ok = v.length > 0 && !dup && v !== initial

  return (
    <Modal open onClose={onClose} size="sm" label={mode === 'create' ? '新建标签组' : '重命名标签组'}>
      <TitleHead title={mode === 'create' ? '新建标签组' : '重命名标签组'} />
      {/* 内容区底部留 4px 给输入框聚焦光圈（ring-4），外边距相应减为 20px，与按钮区总间距仍为 24px */}
      <ModalBody className="!mb-5 !pb-1">
        <Field
          label="标签组名称"
          required
          max={20}
          value={name}
          onChange={setName}
          placeholder="例如：卖点、场景、适用人群"
          state={dup ? 'error' : 'default'}
          error="已存在同名标签组"
        />
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!ok} onClick={() => onSubmit(v)}>
          {mode === 'create' ? '创建' : '保存'}
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

export function DeleteGroupModal({
  name,
  count,
  isPublic,
  onClose,
  onSubmit,
}: {
  name: string
  count: number
  isPublic: boolean
  onClose: () => void
  onSubmit: (mode: 'move' | 'delete') => void
}) {
  const [mode, setMode] = useState<'move' | 'delete'>('move')
  return (
    <Modal open onClose={onClose} size="sm" label={`删除标签组「${name}」`}>
      <TitleHead title={`删除标签组「${name}」`} />
      <ModalBody>
        <p className="mb-3 text-[13px] text-fg-2">
          {count === 0 ? '该标签组为空，删除后不可恢复。' : `该标签组下有 ${count} 个标签，请选择如何处理：`}
          {isPublic && <span className="ml-1 text-warning">该操作将同步影响全部团队成员。</span>}
        </p>
        {count > 0 && (
          <div className="flex flex-col gap-2">
            {(
              [
                ['move', '保留标签，移至「未分组」', '标签及其在素材上的使用记录都会保留'],
                ['delete', '连同组内标签一起删除', `${count} 个标签将从所有素材上移除，不可恢复`],
              ] as const
            ).map(([k, title, desc]) => {
              const on = mode === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMode(k)}
                  className={`flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors ${
                    on ? (k === 'delete' ? 'border-danger bg-danger/10' : 'border-accent bg-accent-soft') : 'border-line bg-surface-2 hover:border-line-2'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-fg">{title}</span>
                    <span className="mt-0.5 block text-[12px] text-fg-3">{desc}</span>
                  </span>
                  {on && <CheckIcon size={16} className={k === 'delete' ? 'text-danger' : 'text-accent'} />}
                </button>
              )
            })}
          </div>
        )}
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn v="danger" onClick={() => onSubmit(count === 0 ? 'move' : mode)}>
          确认删除
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

export function MoveModal({
  tags,
  groups,
  counts,
  groupExists,
  onClose,
  onSubmit,
}: {
  tags: TagItem[]
  groups: { id: string; name: string }[]
  counts: Map<string, number>
  groupExists: (n: string) => boolean
  onClose: () => void
  onSubmit: (t: { id: string; newName?: string }) => void
}) {
  const current = new Set(tags.map((t) => t.groupId))
  const single = current.size === 1 ? [...current][0] : null
  const [target, setTarget] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const creating = target === '__new'
  const nn = newName.trim()
  const dup = creating && nn.length > 0 && groupExists(nn)
  const ok = creating ? nn.length > 0 && !dup : !!target

  return (
    <Modal open onClose={onClose} size="sm" label="移动到标签组">
      <TitleHead title="移动到标签组" />
      <ModalBody>
        <p className="mb-3 text-[13px] text-fg-2">
          {tags.length === 1 ? `将标签「${tags[0].name}」移动到：` : `将选中的 ${tags.length} 个标签移动到：`}
        </p>
        <div className="scroll-hover max-h-64 space-y-1 overflow-y-auto">
          {groups.map((g) => {
            const isCurrent = g.id === single
            const on = target === g.id
            return (
              <button
                key={g.id}
                type="button"
                disabled={isCurrent}
                onClick={() => setTarget(g.id)}
                className={`flex h-10 w-full items-center gap-2.5 rounded-sm border px-3 text-left text-[13px] transition-colors ${
                  on ? 'border-accent bg-accent-soft text-accent' : 'border-transparent bg-surface-2 text-fg hover:bg-surface-3'
                } ${isCurrent ? 'cursor-not-allowed opacity-50' : ''}`}
              >
                {g.id === UNGROUPED ? <Inbox size={16} className="text-fg-3" /> : <Folder size={16} className={on ? 'text-accent' : 'text-fg-3'} />}
                <span className="flex-1 truncate">{g.name}</span>
                {isCurrent ? <span className="text-[12px] text-fg-3">当前所在</span> : <span className="num text-[12px] text-fg-3">{counts.get(g.id) ?? 0}</span>}
                {on && <CheckIcon size={16} className="text-accent" />}
              </button>
            )
          })}
        </div>
        <div className="mt-3 border-t border-line pt-3">
          {creating ? (
            <Field
              label="新标签组名称"
              required
              max={20}
              value={newName}
              onChange={setNewName}
              placeholder="输入新标签组名称"
              state={dup ? 'error' : 'default'}
              error="已存在同名标签组"
            />
          ) : (
            <button
              type="button"
              onClick={() => setTarget('__new')}
              className="flex h-10 w-full items-center gap-2 rounded-sm px-3 text-[13px] font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              <FolderPlus size={16} />
              新建标签组并移入
            </button>
          )}
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!ok} onClick={() => onSubmit(creating ? { id: '', newName: nn } : { id: target! })}>
          确认移动
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/* =====================================================================
 * 数据标签面板（系统按投放数据阈值自动打标）
 * ===================================================================== */

const METRIC_ICON: Record<Metric, typeof Eye> = {
  impressions: Eye,
  clicks: MousePointerClick,
  roi: TrendingUp,
}

function DataTagPanel({
  rules,
  readOnly = false,
  emptyState,
}: {
  rules: DataRule[]
  readOnly?: boolean
  emptyState?: { title: string; desc: string }
}) {
  const [editing, setEditing] = useState<DataRule | 'new' | null>(null)
  const [deleting, setDeleting] = useState<DataRule | null>(null)
  const usedMetrics = useMemo(
    () => new Set(rules.map((r) => activeConditionOf(r)?.metric).filter((m): m is Metric => !!m)),
    [rules],
  )
  const allMetricsUsed = usedMetrics.size >= METRIC_ORDER.length

  return (
    <div className="flex flex-col gap-4">
      {/* 打标逻辑说明条 */}
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="max-w-lg">
          <div className="flex items-center gap-2 text-[15px] font-semibold text-fg">
            <Zap size={16} className="text-accent" />
            数据标签由系统自动打标
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-fg-2">
            每个数据标签单选一项未被占用的阈值指标（展示次数、点击次数或支付 ROI），并设置达标起始值与终止值；素材命中设定区间后系统自动打标。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { icon: SlidersHorizontal, title: '单选阈值指标', desc: '支持起始与终止区间' },
            { icon: Sparkles, title: '系统计算', desc: '随投放数据更新' },
            { icon: TagIcon, title: '自动打标', desc: '命中即打上标签' },
          ].map((s, i) => {
            const Icon = s.icon
            return (
              <div key={s.title} className="flex items-center gap-2">
                {i > 0 && <ChevronRight size={16} className="text-fg-3" />}
                <div className="flex items-center gap-2.5 rounded-md bg-surface-2 px-3.5 py-2.5">
                  <span className="grid size-8 place-items-center rounded-sm bg-accent-soft text-accent">
                    <Icon size={16} />
                  </span>
                  <span>
                    <span className="block text-[13px] font-semibold text-fg">{s.title}</span>
                    <span className="block text-[11px] text-fg-3">{s.desc}</span>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h3 className="text-[14px] font-semibold text-fg">
            打标规则{' '}
            <span className="num ml-1 text-fg-3">
              {rules.length} / {METRIC_ORDER.length}
            </span>
          </h3>
          {allMetricsUsed && (
            <span className="rounded-xs bg-surface-2 px-2 py-0.5 text-[12px] text-fg-3">
              全部阈值指标均已设置，不可继续增加
            </span>
          )}
        </div>
        {!readOnly && (allMetricsUsed ? (
          <Tip label="全部阈值指标均已设置，不可继续增加">
            <span>
              <Btn v="primary" s="sm" disabled>
                <Plus size={16} />
                新建数据标签
              </Btn>
            </span>
          </Tip>
        ) : (
          <Btn v="primary" s="sm" onClick={() => setEditing('new')}>
            <Plus size={16} />
            新建数据标签
          </Btn>
        ))}
      </div>

      <AutoGrid min={260} max={3} gap={16}>
        {rules.map((r) => (
          <RuleCard
            key={r.id}
            rule={r}
            readOnly={readOnly}
            onToggle={(v) => {
              updateRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, enabled: v, updatedAt: nowString() } : x)))
              toast.success(v ? `「${r.name}」已启用，将自动为达标素材打标` : `「${r.name}」已停用`)
            }}
            onEdit={() => setEditing(r)}
            onDelete={() => setDeleting(r)}
          />
        ))}
      </AutoGrid>
      {rules.length === 0 && (
        readOnly ? (
          <div className="flex w-full flex-col items-center justify-center gap-2 rounded-lg bg-surface py-10 text-center shadow-[var(--shadow-card)]">
            <TagIcon size={24} className="text-fg-3" />
            <div className="text-[14px] font-semibold text-fg">{emptyState?.title ?? '暂无可查看的数据标签'}</div>
            {emptyState?.desc && <div className="text-[12px] text-fg-3">{emptyState.desc}</div>}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line-2 bg-surface py-10 text-[13px] font-medium text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
          >
            <Plus size={16} />
            创建第一个数据标签，例如「爆款」
          </button>
        )
      )}

      {!readOnly && editing && (
        <RuleDrawer
          rule={editing === 'new' ? null : editing}
          allRules={rules}
          nameTaken={(n) => rules.some((r) => r.name === n && (editing === 'new' || r.id !== editing.id))}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            if (editing === 'new') {
              updateRules((rs) => [...rs, r])
              toast.success(`已创建数据标签「${r.name}」`)
            } else {
              updateRules((rs) => rs.map((x) => (x.id === r.id ? r : x)))
              toast.success(`已保存「${r.name}」的打标规则`)
            }
            setEditing(null)
          }}
        />
      )}

      {!readOnly && (
        <ConfirmModal
          open={!!deleting}
          onClose={() => setDeleting(null)}
          title={`删除数据标签「${deleting?.name ?? ''}」`}
          desc="删除后系统将停止自动打标，已命中的素材也会移除该标签。此操作不可恢复。"
          confirm="确认删除"
          onConfirm={() => {
            if (!deleting) return
            updateRules((rs) => rs.filter((x) => x.id !== deleting.id))
            toast.success(`已删除数据标签「${deleting.name}」`)
            setDeleting(null)
          }}
        />
      )}

    </div>
  )
}

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 translate-y-1 rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100"
      >
        {label}
      </span>
    </span>
  )
}

function RuleCard({
  rule,
  readOnly,
  onToggle,
  onEdit,
  onDelete,
}: {
  rule: DataRule
  readOnly: boolean
  onToggle: (v: boolean) => void
  onEdit: () => void
  onDelete: () => void
}) {
  const hits = useMemo(() => hitsOf(rule).length, [rule])
  const cond = activeConditionOf(rule)
  const tm = toneMeta(rule.tone)
  const metric = cond?.metric ?? 'impressions'
  const meta = METRICS[metric]
  const MetricIcon = METRIC_ICON[metric]

  return (
    <div className="flex flex-col justify-between rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      {/* 卡片头部：标签 + 状态 | 启用开关 + 编辑图标 + 删除图标 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`inline-flex h-7 items-center rounded-sm px-2.5 text-[14px] font-bold text-white shadow-[var(--shadow-1)] ${tm.bar}`}>
            <span className="truncate">{rule.name || '未命名'}</span>
          </span>
          <span className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] ${rule.enabled ? 'text-fg-2' : 'text-fg-3'}`}>
            <span aria-hidden className={`size-1.5 rounded-full ${rule.enabled ? 'bg-success' : 'bg-fg-3'}`} />
            {rule.enabled ? '自动打标中' : '已停用'}
          </span>
        </div>
        {!readOnly && <div className="flex shrink-0 items-center gap-1">
          <Tip label={rule.enabled ? '禁用' : '启用'}>
            <Switch on={rule.enabled} onChange={onToggle} />
          </Tip>
          <span className="mx-1 h-4 w-px bg-line" />
          <Tip label="编辑">
            <Btn v="ghost" s="sm" aria-label="编辑规则" onClick={onEdit} className="!px-2">
              <Pencil size={16} />
            </Btn>
          </Tip>
          <Tip label="删除">
            <Btn v="ghost" s="sm" aria-label="删除数据标签" onClick={onDelete} className="!px-2 hover:!text-danger">
              <Trash2 size={16} />
            </Btn>
          </Tip>
        </div>}
      </div>

      {/* 卡片中部：绑定阈值指标与达标数值区间 */}
      <div className={`my-4 ${rule.enabled ? '' : 'opacity-60'}`}>
        <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-2 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
              <MetricIcon size={16} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-fg">{meta.label}</div>
              <div className="mt-0.5 truncate text-[11px] text-fg-3">{meta.desc}</div>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[11px] text-fg-3">达标阈值</div>
            <div className="mt-0.5 flex items-baseline justify-end gap-0.5">
              <span className={`num font-bold whitespace-nowrap text-fg ${cond?.min !== undefined && cond?.max !== undefined ? 'text-[16px]' : 'text-[18px]'}`}>
                {cond ? formatConditionRange(cond) : '—'}
              </span>
              {meta.unit && <span className="text-[12px] text-fg-3">{meta.unit}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* 卡片底部：仅展示命中数量 + 更新时间 */}
      <div className="flex items-center justify-between border-t border-line pt-3 text-[12px]">
        <span className="text-fg-2">
          {rule.enabled ? '当前已命中' : '若启用将命中'}
          <span className={`num mx-1 text-[15px] font-bold ${rule.enabled ? tm.text : 'text-fg'}`}>{hits}</span>
          个素材
        </span>
        <span className="num text-fg-3">更新于 {rule.updatedAt}</span>
      </div>
    </div>
  )
}

const DEFAULT_THRESHOLD_VAL: Record<Metric, number> = {
  impressions: 1000,
  clicks: 50,
  roi: 3.5,
}

function RuleDrawer({
  rule,
  allRules,
  nameTaken,
  onClose,
  onSave,
}: {
  rule: DataRule | null
  allRules: DataRule[]
  nameTaken: (n: string) => boolean
  onClose: () => void
  onSave: (r: DataRule) => void
}) {
  // 查找已被其他规则占用的阈值指标（不可重复选择）
  const occupiedBy = useMemo(() => {
    const map = new Map<Metric, DataRule>()
    for (const r of allRules) {
      if (rule && r.id === rule.id) continue
      const c = activeConditionOf(r)
      if (c) map.set(c.metric, r)
    }
    return map
  }, [allRules, rule])

  const initialCond = rule ? activeConditionOf(rule) : undefined
  const firstFreeMetric = METRIC_ORDER.find((m) => !occupiedBy.has(m)) ?? 'impressions'

  const [nameInput, setNameInput] = useState(rule?.name ?? '')
  const [tone, setTone] = useState(rule?.tone ?? 'warning')
  const [metric, setMetric] = useState<Metric>(initialCond?.metric ?? firstFreeMetric)
  const [minInput, setMinInput] = useState<string>(() =>
    rule
      ? initialCond?.min !== undefined
        ? String(initialCond.min)
        : ''
      : String(DEFAULT_THRESHOLD_VAL[firstFreeMetric]),
  )
  const [maxInput, setMaxInput] = useState<string>(() =>
    initialCond?.max !== undefined ? String(initialCond.max) : '',
  )

  const parseBound = (raw: string): number | undefined => {
    const trimmed = raw.trim()
    if (trimmed === '') return undefined
    const n = Number(trimmed)
    return Number.isFinite(n) ? n : Number.NaN
  }

  const name = nameInput.trim()
  const minVal = parseBound(minInput)
  const maxVal = parseBound(maxInput)
  const emptyBound = minVal === undefined && maxVal === undefined
  const invalidMin = minVal !== undefined && (Number.isNaN(minVal) || minVal < 0)
  const invalidMax = maxVal !== undefined && (Number.isNaN(maxVal) || maxVal <= 0)
  const reversedRange =
    minVal !== undefined &&
    maxVal !== undefined &&
    !Number.isNaN(minVal) &&
    !Number.isNaN(maxVal) &&
    maxVal < minVal
  const metricOccupied = occupiedBy.has(metric)

  const error = !name
    ? '请输入标签名称'
    : nameTaken(name)
      ? '已存在同名数据标签'
      : metricOccupied
        ? '该阈值指标已被其他标签设置，不可重复选择'
        : emptyBound
          ? '请至少设置起始值或终止值'
          : invalidMin
            ? '起始值需大于等于 0'
            : invalidMax
              ? '终止值需大于 0'
              : reversedRange
                ? '终止值不能小于起始值'
                : null

  const meta = METRICS[metric]
  const SelectedIcon = METRIC_ICON[metric]
  const minBad = invalidMin || emptyBound || reversedRange
  const maxBad = invalidMax || emptyBound || reversedRange
  const previewValid = !emptyBound && !invalidMin && !invalidMax && !reversedRange
  const previewCond: Condition = { metric, enabled: true, min: minVal, max: maxVal }

  return (
    <Modal open onClose={onClose} width={560} label={rule ? `编辑数据标签「${rule.name}」` : '新建数据标签'}>
      <TitleHead title={rule ? `编辑数据标签「${rule.name}」` : '新建数据标签'} />
      <ModalBody>
        <div className="space-y-6">
          {/* 1. 标签外观 */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="num grid size-5 place-items-center rounded-full bg-accent text-[11px] font-semibold text-white">1</span>
              <h4 className="text-[14px] font-semibold text-fg">标签外观</h4>
            </div>
            <div className="flex items-center gap-3">
              <Field
                layout="none"
                value={nameInput}
                max={10}
                onChange={setNameInput}
                placeholder="标签名称，例如：爆款"
                className="flex-1"
              />
              <div className="flex h-10 items-center gap-1.5 rounded-sm border border-line bg-surface-2 px-2.5">
                {RULE_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTone(t.id)}
                    title={t.label}
                    aria-label={t.label}
                    className={`grid size-6 place-items-center rounded-full transition-transform ${tone === t.id ? 'ring-2 ring-fg' : 'hover:scale-110'}`}
                  >
                    <span className={`size-4 rounded-full ${t.dot}`} />
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-[12px] text-fg-3">
              <span>预览：</span>
              <span className={`inline-flex h-7 items-center rounded-sm px-2.5 text-[14px] font-bold text-white shadow-[var(--shadow-1)] ${toneMeta(tone).bar}`}>
                <span className="truncate">{name || '未命名'}</span>
              </span>
            </div>
          </div>

          {/* 2. 选择阈值指标 */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="num grid size-5 place-items-center rounded-full bg-accent text-[11px] font-semibold text-white">2</span>
              <h4 className="text-[14px] font-semibold text-fg">选择阈值指标</h4>
            </div>
            <div role="radiogroup" aria-label="选择阈值指标" className="flex flex-col gap-2">
              {METRIC_ORDER.map((m) => {
                const owner = occupiedBy.get(m)
                const on = metric === m
                const disabled = !!owner
                const Icon = METRIC_ICON[m]
                const mMeta = METRICS[m]
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={disabled}
                    onClick={() => {
                      if (disabled || m === metric) return
                      setMetric(m)
                      if (rule && initialCond?.metric === m) {
                        setMinInput(initialCond.min !== undefined ? String(initialCond.min) : '')
                        setMaxInput(initialCond.max !== undefined ? String(initialCond.max) : '')
                      } else {
                        setMinInput(String(DEFAULT_THRESHOLD_VAL[m]))
                        setMaxInput('')
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors ${
                      disabled
                        ? 'cursor-not-allowed border-dashed border-line bg-surface-2/40 opacity-55'
                        : on
                          ? 'border-accent bg-accent-soft/60'
                          : 'border-line bg-surface-2 hover:border-accent/50'
                    }`}
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-sm ${on ? 'bg-accent text-white' : 'bg-surface-3 text-fg-3'}`}>
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`text-[13px] font-semibold ${on ? 'text-accent' : disabled ? 'text-fg-3' : 'text-fg'}`}>{mMeta.label}</div>
                      <div className="text-[11px] text-fg-3">{mMeta.desc}</div>
                    </div>
                    {owner ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-xs bg-surface-3 px-2 py-1 text-[11px] text-fg-3">
                        <Lock size={16} />
                        已被「{owner.name}」占用
                      </span>
                    ) : (
                      <span
                        aria-hidden
                        className={`grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                          on ? 'border-accent bg-accent text-white' : 'border-fg-3/40 bg-surface'
                        }`}
                      >
                        {on && <CheckIcon size={16} />}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 3. 设置达标数值（支持设置起始值和终止值） */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="num grid size-5 place-items-center rounded-full bg-accent text-[11px] font-semibold text-white">3</span>
              <h4 className="text-[14px] font-semibold text-fg">设置达标数值</h4>
            </div>
            <div className="rounded-md border border-line bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
                    <SelectedIcon size={16} />
                  </span>
                  <div className="truncate text-[13px] font-semibold text-fg">{meta.label}</div>
                </div>
                <div className="shrink-0 text-[12px]">
                  {previewValid ? (
                    <span className="text-fg-3">
                      达标范围：
                      <span className="num font-semibold text-accent">
                        {formatConditionRange(previewCond)}
                        {meta.unit ? ` ${meta.unit}` : ''}
                      </span>
                    </span>
                  ) : (
                    <span className="text-fg-3">留空一端表示不限</span>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <div
                  className={`flex h-10 min-w-0 flex-1 items-center rounded-sm border bg-surface transition-colors ${
                    minBad ? 'border-danger ring-2 ring-danger/15' : 'border-line-2 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20'
                  }`}
                >
                  <span className="shrink-0 pl-3 text-[13px] whitespace-nowrap text-fg-3">起始值</span>
                  <span className="mx-2.5 h-4 w-px shrink-0 bg-fg-3/30" />
                  <input
                    type="number"
                    min={0}
                    step={meta.step}
                    aria-label={`${meta.label}起始值`}
                    placeholder="不限"
                    value={minInput}
                    onChange={(e) => setMinInput(e.target.value)}
                    className={`num h-full min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-fg outline-none placeholder:font-normal placeholder:text-fg-3 ${meta.unit ? '' : 'pr-3'}`}
                  />
                  {meta.unit && <span className="shrink-0 pr-3 pl-1 text-[12px] text-fg-3">{meta.unit}</span>}
                </div>
                <span className="shrink-0 text-[13px] text-fg-3">~</span>
                <div
                  className={`flex h-10 min-w-0 flex-1 items-center rounded-sm border bg-surface transition-colors ${
                    maxBad ? 'border-danger ring-2 ring-danger/15' : 'border-line-2 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20'
                  }`}
                >
                  <span className="shrink-0 pl-3 text-[13px] whitespace-nowrap text-fg-3">终止值</span>
                  <span className="mx-2.5 h-4 w-px shrink-0 bg-fg-3/30" />
                  <input
                    type="number"
                    min={meta.step}
                    step={meta.step}
                    aria-label={`${meta.label}终止值`}
                    placeholder="不限"
                    value={maxInput}
                    onChange={(e) => setMaxInput(e.target.value)}
                    className={`num h-full min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-fg outline-none placeholder:font-normal placeholder:text-fg-3 ${meta.unit ? '' : 'pr-3'}`}
                  />
                  {meta.unit && <span className="shrink-0 pr-3 pl-1 text-[12px] text-fg-3">{meta.unit}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </ModalBody>
      <ModalFoot note={error && <span className="text-danger">{error}</span>}>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          disabled={!!error}
          onClick={() =>
            onSave({
              id: rule?.id ?? uid('r'),
              name,
              tone,
              enabled: rule?.enabled ?? true,
              logic: 'all',
              conditions: [
                {
                  metric,
                  enabled: true,
                  ...(minVal !== undefined ? { min: minVal } : {}),
                  ...(maxVal !== undefined ? { max: maxVal } : {}),
                },
              ],
              updatedAt: nowString(),
            })
          }
        >
          {rule ? '保存规则' : '创建并启用'}
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
