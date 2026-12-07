import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ActionBtn, Btn, CheckIcon, Folder, History, Inbox, LayoutGrid, Search, TagIcon, Trash2, X } from '@/aurora-kit'
import InlineSearch from './InlineSearch'
import ManageTagsLink, { NoTagsState } from './ManageTagsLink'
import { SCOPE_NAME, UNGROUPED, useTagScopes, useTagState, useValidTagNames, type ManualScope } from '@/pages/profile/tagStore'

export type TagMatchMode = 'any' | 'all'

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
function ScopeTabs({ tabs, value, onChange }: { tabs: [string, number][]; value: number; onChange: (i: number) => void }) {
  return (
    <div role="tablist" className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-sm bg-surface-2 p-1">
      {tabs.map(([name, n], i) => {
        const on = value === i
        return (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(i)}
            className={`flex h-7 items-center gap-1.5 rounded-xs px-3 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${on ? 'bg-surface text-fg shadow-[var(--shadow-1)]' : 'text-fg-3 hover:text-fg-2'}`}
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
}: {
  open: boolean
  applied: string[]
  mode: TagMatchMode
  onApply: (tags: string[], mode: TagMatchMode) => void
  onClose: () => void
}) {
  const { spaces } = useTagState()
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<string[]>(applied)
  const [draftMode, setDraftMode] = useState<TagMatchMode>(mode)

  // 每次展开或外部已生效标签变化时同步草稿状态
  useEffect(() => {
    setDraft(applied)
    setDraftMode(mode)
  }, [applied, mode, open])

  // 切换公共标签 / 个人标签时重置左侧菜单选中到「全部标签」
  useEffect(() => {
    setGroupFilter('all')
  }, [tab])

  // 个人空间只有个人标签；企业空间为公共标签 + 个人标签
  const scopes = useTagScopes()
  // 当前空间没有任何可用标签（如全部被删除）：显示暂无标签
  const noTags = scopes.every((sc) => !spaces[sc].tags.length)
  const scope: ManualScope = scopes[Math.min(tab, scopes.length - 1)]
  const space = spaces[scope]
  const kw = q.trim().toLowerCase()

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

  // 「全部标签」：按标签组分段（组名 + 数量），末尾为未分组；搜索时只保留有匹配标签的分组
  const sections = useMemo(() => {
    if (groupFilter !== 'all') return null
    return [...space.groups.map((g) => ({ id: g.id, name: g.name })), { id: UNGROUPED, name: '未分组' }]
      .map((g) => ({ ...g, tags: space.tags.filter((t) => t.groupId === g.id && (!kw || t.name.toLowerCase().includes(kw))) }))
      .filter((g) => g.tags.length > 0)
  }, [space, groupFilter, kw])

  if (!open) return null

  const toggle = (name: string) => {
    setDraft((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const ungroupedCount = counts.get(UNGROUPED) ?? 0

  const tagChip = (t: { id: string; name: string }) => {
    const on = draft.includes(t.name)
    return (
      <button style={{ height: "28px" }}
        key={t.id}
        type="button"
        role="checkbox"
        aria-checked={on}
        onClick={() => toggle(t.name)}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors select-none ${
          on ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-line bg-surface-2 text-fg hover:border-accent/50 hover:bg-surface-3'
        }`}
      >
        {on && <CheckIcon size={16} />}
        <span className="text-[13px] leading-[20px]">{t.name}</span>
      </button>
    )
  }

  return (
    <section aria-label="标签过滤面板" className="anim-fade-down flex h-[400px] flex-col rounded-lg bg-surface p-4">
      {/* 面板头部：公共标签 / 个人标签切换 + 搜索 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex items-center gap-6">
          {scopes.length > 1 ? (
            <ScopeTabs tabs={scopes.map((sc) => [SCOPE_NAME[sc], spaces[sc].tags.length] as [string, number])} value={tab} onChange={setTab} />
          ) : (
            // 个人空间：只有个人标签，不显示切换，左上角为功能标题
            <h3 className="flex h-9 items-center text-[14px] font-semibold">标签过滤</h3>
          )}
        </div>
        <div className="flex items-center gap-x-0 gap-y-2">
          <InlineSearch value={q} onChange={setQ} placeholder="搜索标签" className="mr-1.5" />
          <HistoryMenu
            onPick={(h) => {
              setDraft(h.tags)
              setDraftMode(h.mode)
            }}
          />
          <ManageTagsLink />
        </div>
      </div>

      {/* 面板主体：左侧不折叠标签组菜单 + 右侧平铺标签区；没有可用标签时为暂无标签空状态 */}
      {noTags ? (
        <NoTagsState className="my-3 min-h-0 flex-1" />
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

          <div className="mt-2.5 mb-1 px-2.5 text-[12px] font-semibold text-fg-3">
            标签组 · <span className="num">{space.groups.length}</span>
          </div>

          <div className="scroll-hover min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            {space.groups.map((g) => {
              const on = groupFilter === g.id
              const n = counts.get(g.id) ?? 0
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
                    on ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                  }`}
                >
                  <Folder size={16} className={on ? 'text-accent' : 'text-fg-3'} />
                  <span className="flex-1 truncate">{g.name}</span>
                  <span className={`num text-[12px] ${on ? 'text-accent' : 'text-fg-3'}`}>{n}</span>
                </button>
              )
            })}
          </div>

          {(ungroupedCount > 0 || groupFilter === UNGROUPED) && (
            <div className="mt-1.5 shrink-0 border-t border-line pt-1.5">
              <button
                type="button"
                onClick={() => setGroupFilter(UNGROUPED)}
                className={`flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
                  groupFilter === UNGROUPED ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                }`}
              >
                <Inbox size={16} className={groupFilter === UNGROUPED ? 'text-accent' : 'text-fg-3'} />
                <span className="flex-1 truncate">未分组</span>
                <span className={`num text-[12px] ${groupFilter === UNGROUPED ? 'text-accent' : 'text-fg-3'}`}>{ungroupedCount}</span>
              </button>
            </div>
          )}
        </aside>

        {/* 右侧：所有标签直接平铺展示（不展示标签组名称，采用与标签管理一致的轻量胶囊样式） */}
        <div className="scroll-hover min-h-0 flex-1 overflow-y-auto pr-1">
          {visibleTags.length === 0 ? (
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
            <div className="flex flex-col gap-4">
              {sections.map((g) => (
                <section key={g.id} aria-label={g.name}>
                  <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-fg-3">
                    {g.id === UNGROUPED ? <Inbox size={16} /> : <Folder size={16} />}
                    {g.name}
                    <span className="num font-normal">{g.tags.length}</span>
                  </div>
                  <div className="flex flex-wrap content-start items-start gap-2">{g.tags.map(tagChip)}</div>
                </section>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap content-start items-start gap-2">{visibleTags.map(tagChip)}</div>
          )}
        </div>
      </div>

      )}

      {/* 面板底部：已勾选预览 + 重置 + 一键过滤按钮 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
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
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Btn v="ghost" s="sm" onClick={onClose}>
            收起
          </Btn>
          <Btn
            v="primary"
            s="sm"
            onClick={() => {
              if (draft.length > 0) pushTagHistory(draft, draftMode)
              onApply(draft, draftMode)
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
}: {
  tags: string[]
  mode: TagMatchMode
  total: number
  onModeChange: (m: TagMatchMode) => void
  onRemove: (name: string) => void
  onClear: () => void
}) {
  if (!tags.length) return null
  return (
    <div className="anim-fade-down flex flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2.5">
      <span className="shrink-0 text-[12px] text-fg-3">标签包含：</span>
      <MatchModeToggle value={mode} onChange={onModeChange} />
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
        <button
          type="button"
          onClick={onClear}
          className="ml-1 text-[12px] font-medium text-accent transition-colors hover:underline"
        >
          清空
        </button>
      </div>
      <span className="ml-auto shrink-0 text-[12px] text-fg-3">
        共筛选出 <span className="num font-semibold text-fg">{total}</span> 项
      </span>
    </div>
  )
}
