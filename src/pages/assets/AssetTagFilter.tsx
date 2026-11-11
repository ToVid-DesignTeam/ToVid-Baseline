import { useEffect, useMemo, useState } from 'react'
import { ActionBtn, Btn, CheckIcon, ChevronUp, Field, ListFilter, Search, UnderlineTabs, X } from '@/aurora-kit'
import { UNGROUPED, useTagState, type ManualScope } from '@/pages/profile/tagStore'

/**
 * 顶栏右侧「标签过滤器」触发按钮（位于搜索右侧）：
 * 默认仅展示此按钮（悬停提示「标签过滤器」）；展开或有已生效过滤标签时高亮并显示数量角标。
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
        icon={<ListFilter size={16} />}
        onClick={onClick}
      >
        标签过滤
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
        标签过滤器
      </span>
    </span>
  )
}

/**
 * 展开式标签过滤面板（点击顶栏「标签过滤」按钮后在下方展开）：
 * 同步标签管理中的「公共标签」与「个人标签」，采用双列分组网格布局；勾选标签后点击「过滤」一键生效。
 */
export function TagFilterPanel({
  open,
  applied,
  onApply,
  onClose,
}: {
  open: boolean
  applied: string[]
  onApply: (tags: string[]) => void
  onClose: () => void
}) {
  const { spaces } = useTagState()
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<string[]>(applied)

  // 每次展开或外部已生效标签变化时同步草稿状态
  useEffect(() => {
    setDraft(applied)
  }, [applied, open])

  const scope: ManualScope = tab === 0 ? 'public' : 'personal'
  const space = spaces[scope]
  const kw = q.trim().toLowerCase()

  const groups = useMemo(() => {
    const all = [...space.groups, { id: UNGROUPED, name: '未分组' }]
    return all
      .map((g) => ({
        g,
        tags: space.tags.filter((t) => t.groupId === g.id && (!kw || t.name.toLowerCase().includes(kw))),
      }))
      .filter((sec) => sec.tags.length > 0)
  }, [space, kw])

  if (!open) return null

  const toggle = (name: string) => {
    setDraft((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  return (
    <section aria-label="标签过滤器面板" className="anim-fade-down rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      {/* 面板头部：公共标签 / 个人标签切换 + 搜索 + 收起 */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex items-center gap-6">
          <UnderlineTabs
            tabs={[`公共标签 ${spaces.public.tags.length}`, `个人标签 ${spaces.personal.tags.length}`]}
            value={tab}
            onChange={setTab}
          />
        </div>
        <div className="flex items-center gap-2">
          <Field
            layout="icon"
            icon="search"
            value={q}
            onChange={setQ}
            placeholder="输入关键字筛选标签..."
            className="w-60"
            suffix={
              q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  aria-label="清空搜索"
                  className="mr-2 grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg"
                >
                  <X size={16} />
                </button>
              )
            }
          />
          <Btn v="ghost" s="sm" onClick={onClose}>
            收起
            <ChevronUp size={16} />
          </Btn>
        </div>
      </div>

      {/* 面板主体：双列分组标签网格（参考截图的双列条件表单结构） */}
      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-fg-3">
          <Search size={20} />
          <span className="text-[13px]">{kw ? `没有找到包含「${q.trim()}」的标签` : '暂无可用标签'}</span>
        </div>
      ) : (
        <div className="my-4 grid grid-cols-2 gap-x-8 gap-y-3">
          {groups.map(({ g, tags }) => (
            <div key={g.id} className="flex items-start gap-3 rounded-md bg-surface-2/60 px-3.5 py-2.5">
              <span className="w-24 shrink-0 pt-1 text-[12px] font-semibold text-fg-3 truncate" title={g.name}>
                {g.name}
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {tags.map((t) => {
                  const on = draft.includes(t.name)
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(t.name)}
                      className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[12px] transition-colors ${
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
          ))}
        </div>
      )}

      {/* 面板底部：已勾选预览 + 重置 + 一键过滤按钮 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="shrink-0 text-[12px] text-fg-3">
            已选 <span className="num font-semibold text-fg">{draft.length}</span> 个标签
          </span>
          {draft.length > 0 && (
            <>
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
              onApply(draft)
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
 * 支持移除单个过滤标签或一键「清空」全部过滤条件。
 */
export function AppliedTagBar({
  tags,
  total,
  onRemove,
  onClear,
}: {
  tags: string[]
  total: number
  onRemove: (name: string) => void
  onClear: () => void
}) {
  if (!tags.length) return null
  return (
    <div className="anim-fade-down flex flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-2.5 shadow-[var(--shadow-card)]">
      <span className="shrink-0 text-[12px] text-fg-3">标签包含：</span>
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
