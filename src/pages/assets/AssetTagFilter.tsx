import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ActionBtn, Btn, CheckIcon, Folder, History, Inbox, LayoutGrid, Search, SearchAction, TagIcon, Trash2, UnderlineTabs, X } from '@/aurora-kit'
import { type FilterDim, type FilterValue } from '@/components/AdvancedFilter'
import { UNGROUPED, useTagState, type ManualScope } from '@/pages/profile/tagStore'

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
 * 展开式标签过滤面板（点击顶栏「标签」按钮后在下方展开）：
 * 顶部为「公共标签 / 个人标签」切换与搜索，正下方为「历史检索」；
 * 主体采用左右分栏结构：左侧为不折叠的标签组菜单（默认选中「全部标签」），右侧将对应标签直接平铺展示（不显示标签组名称，样式与标签管理一致）。
 */
export function TagFilterPanel({
  open,
  applied,
  mode,
  onApply,
  onClose,
  systemDims,
  systemApplied,
  onSystemApply,
}: {
  open: boolean
  applied: string[]
  mode: TagMatchMode
  onApply: (tags: string[], mode: TagMatchMode) => void
  onClose: () => void
  /** 可选系统标签维度（如「我的作品」中的作品来源 / 时长 / 分辨率 / 视频比例 / 视频类型） */
  systemDims?: FilterDim[]
  systemApplied?: FilterValue
  onSystemApply?: (val: FilterValue) => void
}) {
  const { spaces } = useTagState()
  const history = useTagHistory()
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<string[]>(applied)
  const [draftMode, setDraftMode] = useState<TagMatchMode>(mode)
  const [draftSys, setDraftSys] = useState<FilterValue>(systemApplied ?? {})

  // 每次展开或外部已生效标签变化时同步草稿状态
  useEffect(() => {
    setDraft(applied)
    setDraftMode(mode)
    setDraftSys(systemApplied ?? {})
  }, [applied, mode, systemApplied, open])

  // 切换公共标签 / 个人标签 / 系统标签时重置左侧菜单选中到「全部标签」
  useEffect(() => {
    setGroupFilter('all')
  }, [tab])

  const isSystemTab = !!systemDims?.length && tab === 2
  const scope: ManualScope = tab === 0 ? 'public' : 'personal'
  const space = spaces[scope]
  const kw = q.trim().toLowerCase()

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of space.tags) m.set(t.groupId, (m.get(t.groupId) ?? 0) + 1)
    return m
  }, [space.tags])

  // 右侧平铺标签列表：按标签组顺序排列，不显示标签组标题
  const visibleTags = useMemo(() => {
    if (isSystemTab) return []
    const order = groupFilter === 'all' ? [...space.groups.map((g) => g.id), UNGROUPED] : [groupFilter]
    return order.flatMap((gid) =>
      space.tags.filter((t) => t.groupId === gid && (!kw || t.name.toLowerCase().includes(kw))),
    )
  }, [isSystemTab, space, groupFilter, kw])

  const totalSystemTags = useMemo(
    () => (systemDims ?? []).reduce((sum, d) => sum + d.options.length, 0),
    [systemDims],
  )

  // 系统标签右侧平铺列表
  const visibleSystemTags = useMemo(() => {
    if (!isSystemTab || !systemDims) return []
    const dims = groupFilter === 'all' ? systemDims : systemDims.filter((d) => d.key === groupFilter)
    return dims.flatMap((d) =>
      d.options
        .filter((opt) => !kw || opt.toLowerCase().includes(kw) || d.label.toLowerCase().includes(kw))
        .map((opt) => ({ dim: d, option: opt })),
    )
  }, [isSystemTab, systemDims, groupFilter, kw])

  if (!open) return null

  const toggle = (name: string) => {
    setDraft((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const toggleSys = (dim: FilterDim, opt: string) => {
    setDraftSys((prev) => {
      const cur = prev[dim.key] ?? []
      const next = cur.includes(opt) ? cur.filter((x) => x !== opt) : dim.single ? [opt] : [...cur, opt]
      return { ...prev, [dim.key]: next }
    })
  }

  const draftSysEntries = (systemDims ?? []).flatMap((d) =>
    (draftSys[d.key] ?? []).map((opt) => ({ dim: d, option: opt })),
  )
  const totalPickedCount = draft.length + draftSysEntries.length
  const ungroupedCount = counts.get(UNGROUPED) ?? 0
  const tabLabels = [
    `公共标签 ${spaces.public.tags.length}`,
    `个人标签 ${spaces.personal.tags.length}`,
    ...(systemDims?.length ? [`系统标签 ${totalSystemTags}`] : []),
  ]

  return (
    <section aria-label="标签过滤面板" className="anim-fade-down flex max-h-[480px] flex-col rounded-lg bg-surface p-4">
      {/* 面板头部：公共标签 / 个人标签 / 系统标签切换 + 搜索 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex items-center gap-6">
          <UnderlineTabs
            tabs={tabLabels}
            value={tab}
            onChange={setTab}
          />
        </div>
        <div className="flex items-center gap-2">
          <SearchAction value={q} onChange={setQ} placeholder="搜索标签..." />
        </div>
      </div>

      {/* 历史检索：位于 Tab 切换正下方、全部标签与标签内容区的顶部 */}
      {history.length > 0 && !kw && (
        <div className="mt-3 flex shrink-0 flex-wrap items-center gap-1.5 rounded-md bg-surface-2/60 px-3 py-2">
          <span className="mr-1 flex shrink-0 items-center gap-1 text-[12px] font-semibold text-fg-3">
            <History size={16} />
            历史检索
            <span className="num font-normal">({history.length}/{MAX_HISTORY})</span>
          </span>
          {history.map((h) => (
            <span
              key={h.id}
              className="group/h inline-flex h-6 items-center gap-1 rounded-full border border-line bg-surface pr-1 pl-2.5 text-[12px] text-fg-2 transition-colors hover:border-accent/50 hover:text-fg"
            >
              <button
                type="button"
                onClick={() => {
                  setDraft(h.tags)
                  setDraftMode(h.mode)
                }}
                className="inline-flex items-center gap-1"
                title={`点击回填：${h.mode === 'all' ? '同时满足' : '任意满足'} · ${h.tags.join('、')}`}
              >
                <span className="rounded-xs bg-accent-soft px-1 text-[10px] font-medium text-accent">
                  {h.mode === 'all' ? '且' : '或'}
                </span>
                <span className="max-w-44 truncate">{h.tags.join('、')}</span>
              </button>
              <button
                type="button"
                aria-label="删除此条历史"
                onClick={() => removeTagHistory(h.id)}
                className="grid size-4 place-items-center rounded-full text-fg-3 transition-colors hover:bg-surface-3 hover:text-danger"
              >
                <X size={16} />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={clearTagHistory}
            title="清空历史记录"
            className="ml-auto inline-flex items-center gap-1 text-[12px] text-fg-3 transition-colors hover:text-danger"
          >
            <Trash2 size={16} />
            清空历史
          </button>
        </div>
      )}

      {/* 面板主体：左侧不折叠标签组菜单 + 右侧平铺标签区 */}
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
              {isSystemTab ? totalSystemTags : space.tags.length}
            </span>
          </button>

          <div className="mt-2.5 mb-1 px-2.5 text-[12px] font-semibold text-fg-3">
            标签组 · <span className="num">{isSystemTab ? (systemDims?.length ?? 0) : space.groups.length}</span>
          </div>

          <div className="scroll-hover min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            {isSystemTab
              ? (systemDims ?? []).map((d) => {
                  const on = groupFilter === d.key
                  const pickedN = (draftSys[d.key] ?? []).length
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setGroupFilter(d.key)}
                      className={`flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
                        on ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                      }`}
                    >
                      <Folder size={16} className={on ? 'text-accent' : 'text-fg-3'} />
                      <span className="flex-1 truncate">{d.label}</span>
                      {pickedN > 0 && (
                        <span className="num inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-none font-bold text-white">
                          {pickedN}
                        </span>
                      )}
                      <span className={`num text-[12px] ${on ? 'text-accent' : 'text-fg-3'}`}>{d.options.length}</span>
                    </button>
                  )
                })
              : space.groups.map((g) => {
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

          {!isSystemTab && (ungroupedCount > 0 || groupFilter === UNGROUPED) && (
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
          {isSystemTab ? (
            visibleSystemTags.length === 0 ? (
              <div className="flex h-full min-h-36 flex-col items-center justify-center gap-2 text-fg-3">
                <Search size={20} />
                <span className="text-[13px]">{kw ? `没有找到包含「${q.trim()}」的系统标签` : '当前分组暂无可用标签'}</span>
                {kw && groupFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setGroupFilter('all')}
                    className="text-[12px] font-medium text-accent hover:underline"
                  >
                    在全部系统标签中查看匹配结果
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap content-start items-start gap-2">
                {visibleSystemTags.map(({ dim, option }) => {
                  const on = (draftSys[dim.key] ?? []).includes(option)
                  return (
                    <button
                      key={`${dim.key}:${option}`}
                      type="button"
                      role={dim.single ? 'radio' : 'checkbox'}
                      aria-checked={on}
                      onClick={() => toggleSys(dim, option)}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors select-none ${
                        on
                          ? 'border-accent bg-accent-soft font-medium text-accent'
                          : 'border-line bg-surface-2 text-fg hover:border-accent/50 hover:bg-surface-3'
                      }`}
                    >
                      {on && <CheckIcon size={16} />}
                      <span>{option}</span>
                    </button>
                  )
                })}
              </div>
            )
          ) : visibleTags.length === 0 ? (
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
          ) : (
            <div className="flex flex-wrap content-start items-start gap-2">
              {visibleTags.map((t) => {
                const on = draft.includes(t.name)
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(t.name)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors select-none ${
                      on
                        ? 'border-accent bg-accent-soft font-medium text-accent'
                        : 'border-line bg-surface-2 text-fg hover:border-accent/50 hover:bg-surface-3'
                    }`}
                  >
                    {on && <CheckIcon size={16} />}
                    <span>{t.name}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* 面板底部：已勾选预览 + 重置 + 一键过滤按钮 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="shrink-0 text-[12px] text-fg-3">
            已选 <span className="num font-semibold text-fg">{totalPickedCount}</span> 个标签
          </span>
          {totalPickedCount > 0 && (
            <>
              {draft.length > 0 && (
                <>
                  <MatchModeToggle value={draftMode} onChange={setDraftMode} />
                  <span className="mx-1 h-3 w-px bg-line-2" />
                </>
              )}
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
              {draftSysEntries.map(({ dim, option }) => (
                <span
                  key={`sys:${dim.key}:${option}`}
                  className="inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1 pl-2 text-[12px] font-medium text-accent"
                >
                  <span className="text-accent/70">{dim.label}：</span>
                  <span>{option}</span>
                  <button
                    type="button"
                    aria-label={`取消选择 ${dim.label} ${option}`}
                    onClick={() => toggleSys(dim, option)}
                    className="grid size-4 place-items-center rounded-full text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
                  >
                    <X size={16} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDraft([])
                  setDraftSys({})
                }}
                className="ml-1 text-[12px] text-fg-3 transition-colors hover:text-accent"
              >
                重置
              </button>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Btn v="ghost" s="sm" onClick={onClose}>
            取消
          </Btn>
          <Btn
            v="primary"
            s="sm"
            onClick={() => {
              if (draft.length > 0) pushTagHistory(draft, draftMode)
              onApply(draft, draftMode)
              onSystemApply?.(draftSys)
              onClose()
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
  systemDims,
  systemValue,
  onSystemRemove,
}: {
  tags: string[]
  mode: TagMatchMode
  total: number
  onModeChange: (m: TagMatchMode) => void
  onRemove: (name: string) => void
  onClear: () => void
  systemDims?: FilterDim[]
  systemValue?: FilterValue
  onSystemRemove?: (dimKey: string, option: string) => void
}) {
  const sysEntries = (systemDims ?? []).flatMap((d) =>
    (systemValue?.[d.key] ?? []).map((opt) => ({ dim: d, option: opt })),
  )
  if (!tags.length && !sysEntries.length) return null
  return (
    <div className="anim-fade-down flex flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2.5">
      <span className="shrink-0 text-[12px] text-fg-3">标签包含：</span>
      {tags.length > 0 && <MatchModeToggle value={mode} onChange={onModeChange} />}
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
        {sysEntries.map(({ dim, option }) => (
          <span
            key={`sys:${dim.key}:${option}`}
            className="inline-flex h-6 items-center gap-1 rounded-xs bg-accent-soft pr-1 pl-2 text-[12px] font-medium text-accent"
          >
            <span className="text-accent/70">{dim.label}：</span>
            <span>{option}</span>
            <button
              type="button"
              aria-label={`移除系统标签 ${dim.label} ${option}`}
              onClick={() => onSystemRemove?.(dim.key, option)}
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
