import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ActionBtn, Btn, CheckIcon, Folder, FolderOpen, History, Inbox, LayoutGrid, Search, SearchAction, TagIcon, Trash2, TreeGroup, TreeRow, UnderlineTabs, X } from '@/aurora-kit'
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
 * 同步标签管理中的「公共标签」与「个人标签」，下方内容区采用左右分栏结构：
 * 左侧以树菜单形式展示「全部标签」与各标签组名称（默认选中「全部标签」），右侧展示对应标签列表。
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
  const history = useTagHistory()
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [treeOpen, setTreeOpen] = useState(true)
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<string[]>(applied)
  const [draftMode, setDraftMode] = useState<TagMatchMode>(mode)

  // 每次展开或外部已生效标签变化时同步草稿状态
  useEffect(() => {
    setDraft(applied)
    setDraftMode(mode)
  }, [applied, mode, open])

  // 切换公共标签 / 个人标签时重置左侧树选中到「全部标签」并保持树展开
  useEffect(() => {
    setGroupFilter('all')
    setTreeOpen(true)
  }, [tab])

  const scope: ManualScope = tab === 0 ? 'public' : 'personal'
  const space = spaces[scope]
  const kw = q.trim().toLowerCase()

  const treeGroups = useMemo(() => {
    const ungroupedCount = space.tags.filter((t) => t.groupId === UNGROUPED).length
    const base = space.groups.map((g) => ({
      id: g.id,
      name: g.name,
      ungrouped: false,
      tags: space.tags.filter((t) => t.groupId === g.id),
    }))
    if (ungroupedCount > 0 || groupFilter === UNGROUPED) {
      base.push({
        id: UNGROUPED,
        name: '未分组',
        ungrouped: true,
        tags: space.tags.filter((t) => t.groupId === UNGROUPED),
      })
    }
    return base
  }, [space, groupFilter])

  const groups = useMemo(() => {
    const source = groupFilter === 'all' ? treeGroups : treeGroups.filter((g) => g.id === groupFilter)
    return source
      .map((g) => ({
        g,
        tags: g.tags.filter((t) => !kw || t.name.toLowerCase().includes(kw)),
      }))
      .filter((sec) => (groupFilter === 'all' ? sec.tags.length > 0 : true))
  }, [treeGroups, groupFilter, kw])

  if (!open) return null

  const toggle = (name: string) => {
    setDraft((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const toggleGroupAll = (names: string[]) => {
    if (!names.length) return
    const allPicked = names.every((n) => draft.includes(n))
    if (allPicked) {
      const rm = new Set(names)
      setDraft((prev) => prev.filter((x) => !rm.has(x)))
    } else {
      setDraft((prev) => [...new Set([...prev, ...names])])
    }
  }

  const pickedInScope = space.tags.filter((t) => draft.includes(t.name)).length

  return (
    <section aria-label="标签过滤面板" className="anim-fade-down flex max-h-[520px] flex-col rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      {/* 面板头部：公共标签 / 个人标签切换 + 搜索 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex items-center gap-6">
          <UnderlineTabs
            tabs={[`公共标签 ${spaces.public.tags.length}`, `个人标签 ${spaces.personal.tags.length}`]}
            value={tab}
            onChange={setTab}
          />
        </div>
        <div className="flex items-center gap-2">
          <SearchAction value={q} onChange={setQ} placeholder="搜索标签..." />
        </div>
      </div>

      {/* 面板主体：左侧标签组树菜单 + 右侧标签内容区 */}
      <div className="my-3 flex min-h-0 flex-1 gap-4">
        {/* 左侧：树形菜单（默认选中「全部标签」，展开显示各标签组名称） */}
        <aside
          role="tree"
          aria-label="标签组导航"
          className="scroll-hover flex w-56 shrink-0 flex-col overflow-y-auto border-r border-line pr-3"
        >
          <TreeRow
            depth={0}
            open={treeOpen}
            expandable={treeGroups.length > 0}
            selected={groupFilter === 'all'}
            icon={<LayoutGrid size={16} className={groupFilter === 'all' ? 'text-accent' : 'text-fg-3'} />}
            onToggle={() => setTreeOpen((o) => !o)}
            onClick={() => setGroupFilter('all')}
            tail={
              <span className="flex items-center gap-1 pr-1">
                {pickedInScope > 0 && (
                  <span className="num inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-none font-bold text-white">
                    {pickedInScope}
                  </span>
                )}
                <span className={`num text-[12px] ${groupFilter === 'all' ? 'font-semibold text-accent' : 'text-fg-3'}`}>
                  {space.tags.length}
                </span>
              </span>
            }
          >
            <span className={groupFilter === 'all' ? 'font-semibold text-accent' : ''}>全部标签</span>
          </TreeRow>

          {treeOpen && treeGroups.length > 0 && (
            <TreeGroup depth={0}>
              {treeGroups.map((g) => {
                const on = groupFilter === g.id
                const hitCount = kw ? g.tags.filter((t) => t.name.toLowerCase().includes(kw)).length : g.tags.length
                const pickedCount = g.tags.filter((t) => draft.includes(t.name)).length
                const Icon = g.ungrouped ? Inbox : on ? FolderOpen : Folder
                return (
                  <TreeRow
                    key={g.id}
                    depth={1}
                    selected={on}
                    icon={<Icon size={16} className={on ? 'text-accent' : 'text-fg-3'} />}
                    onClick={() => setGroupFilter(g.id)}
                    tail={
                      <span className="flex items-center gap-1 pr-1">
                        {pickedCount > 0 && (
                          <span className="num inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-none font-bold text-white">
                            {pickedCount}
                          </span>
                        )}
                        <span className={`num text-[12px] ${on ? 'font-semibold text-accent' : 'text-fg-3'}`}>
                          {hitCount}
                        </span>
                      </span>
                    }
                  >
                    <span className={on ? 'font-semibold text-accent' : ''}>{g.name}</span>
                  </TreeRow>
                )
              })}
            </TreeGroup>
          )}
        </aside>

        {/* 右侧：历史检索 + 标签列表 */}
        <div className="scroll-hover flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
          {/* 标签检索历史记录（最多保留 10 条） */}
          {history.length > 0 && !kw && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-surface-2/60 px-3.5 py-2">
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

          {groups.length === 0 || groups.every((s) => s.tags.length === 0) ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-md bg-surface-2/40 py-12 text-fg-3">
              <Search size={20} />
              <span className="text-[13px]">{kw ? `没有找到包含「${q.trim()}」的标签` : '该标签组下暂无可用标签'}</span>
              {kw && groupFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setGroupFilter('all')}
                  className="mt-1 text-[12px] font-medium text-accent hover:underline"
                >
                  在全部标签中查看匹配结果
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {groups.map(({ g, tags }) => {
                const names = tags.map((t) => t.name)
                const allGroupPicked = names.length > 0 && names.every((n) => draft.includes(n))
                return (
                  <div key={g.id} className="rounded-md bg-surface-2/60 px-4 py-3">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-fg-2">{g.name}</span>
                        <span className="num rounded-xs bg-surface-3 px-1.5 py-0.5 text-[11px] text-fg-3">{tags.length}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleGroupAll(names)}
                        className="text-[12px] text-fg-3 transition-colors hover:text-accent"
                      >
                        {allGroupPicked ? '取消全选' : '全选本组'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((t) => {
                        const on = draft.includes(t.name)
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            onClick={() => toggle(t.name)}
                            className={`inline-flex h-7 items-center gap-1 rounded-full border px-3 text-[12px] transition-colors ${
                              on
                                ? 'border-accent bg-accent font-medium text-white'
                                : 'border-line bg-surface text-fg-2 hover:border-accent/50 hover:text-fg'
                            }`}
                          >
                            {on && <CheckIcon size={16} />}
                            <span>{t.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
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
            取消
          </Btn>
          <Btn
            v="primary"
            s="sm"
            onClick={() => {
              if (draft.length > 0) pushTagHistory(draft, draftMode)
              onApply(draft, draftMode)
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
    <div className="anim-fade-down flex flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2.5 shadow-[var(--shadow-card)]">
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
