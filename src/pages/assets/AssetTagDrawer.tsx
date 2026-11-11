import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Btn, CheckIcon, Drawer, Folder, Inbox, LayoutGrid, Plus, RefreshCw, Search, SearchAction, Sparkles, TagIcon, UnderlineTabs, X, toast } from '@/aurora-kit'
import { UNGROUPED, useTagState, type ManualScope } from '@/pages/profile/tagStore'
import { patchAsset, type Asset } from './store'

/* =====================================================================
 * 1. 资产卡片标题下方的标签栏（最多显示两行，超出两行悬停气泡展示全部，统一使用主色）
 * ===================================================================== */
export function CardTagBar({ tags }: { tags?: string[] }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [overflowing, setOverflowing] = useState(false)
  const [tipPos, setTipPos] = useState<{ left: number; top: number; above: boolean } | null>(null)

  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el || !tags?.length) {
      setOverflowing(false)
      return
    }
    const check = () => setOverflowing(el.scrollHeight > el.clientHeight + 2)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [tags])

  if (!tags?.length) return null

  const showTip = () => {
    if (!overflowing || !boxRef.current) return
    const r = boxRef.current.getBoundingClientRect()
    const above = r.top > 160
    setTipPos({ left: r.left + r.width / 2, top: above ? r.top - 8 : r.bottom + 8, above })
  }

  return (
    <div
      onClick={(e) => {
        // 点击标签区仍冒泡打开卡片，但悬停超过两行时弹出全部标签气泡
        void e
      }}
      onMouseEnter={showTip}
      onMouseLeave={() => setTipPos(null)}
      className="relative mt-1.5"
    >
      {/* 两行上限：单行高 20px (h-5) + 行间距 4px (gap-1) = 44px */}
      <div ref={boxRef} className="flex max-h-[44px] flex-wrap items-center justify-center gap-1 overflow-hidden">
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex h-5 max-w-full items-center truncate rounded-xs bg-accent-soft px-1.5 text-[11px] leading-none font-medium text-accent"
          >
            {t}
          </span>
        ))}
      </div>
      {tipPos &&
        overflowing &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: tipPos.left, top: tipPos.top }}
            className={`pointer-events-none fixed z-[1100] w-64 -translate-x-1/2 rounded-md bg-surface-3 p-2.5 shadow-[var(--shadow-4)] ${
              tipPos.above ? '-translate-y-full' : ''
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-fg-3">
              <span>全部标签</span>
              <span className="num">{tags.length} 个</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {tags.map((t) => (
                <span key={t} className="inline-flex h-5 items-center rounded-xs bg-accent-soft px-1.5 text-[11px] font-medium text-accent">
                  {t}
                </span>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}

/* =====================================================================
 * 2. 资产详情面板「详细信息」下方的标签字段（回显已打标签 + 唤起添加标签抽屉）
 * ===================================================================== */
export function AssetTagSection({ asset, onOpenDrawer }: { asset: Asset; onOpenDrawer: () => void }) {
  const { spaces } = useTagState()
  // 过滤掉在标签管理中已被删除的标签，保证与标签管理实时同步
  const validNames = useMemo(() => {
    const s = new Set<string>()
    spaces.public.tags.forEach((t) => s.add(t.name))
    spaces.personal.tags.forEach((t) => s.add(t.name))
    return s
  }, [spaces])

  const tags = (asset.tags ?? []).filter((t) => validNames.has(t))
  const removeOne = (name: string) => {
    const next = tags.filter((t) => t !== name)
    patchAsset(asset.id, { tags: next })
    toast.success(`已移除标签「${name}」`)
  }

  return (
    <span className="mt-5 block border-t border-line pt-4">
      <span className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-fg-3">
        <span>标签</span>
        {tags.length > 0 && <span className="num font-normal text-fg-3">{tags.length}</span>}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-line-2 px-2.5 text-[12px] text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <Plus size={16} />
          添加标签
        </button>
        {tags.map((t) => (
          <span
            key={t}
            className="group/t inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1.5 pl-2.5 text-[12px] font-medium text-accent"
          >
            <span>{t}</span>
            <button
              type="button"
              aria-label={`移除标签 ${t}`}
              onClick={() => removeOne(t)}
              className="grid size-4 place-items-center rounded-full text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
            >
              <X size={16} />
            </button>
          </span>
        ))}
      </span>
    </span>
  )
}

/* =====================================================================
 * 2b. 新建商品 / 新建数字人 / 上传素材时的受控标签字段（虚线「+ 添加标签」固定在最前）
 * ===================================================================== */
export function DraftTagField({
  label = '标签',
  value,
  onChange,
  onOpenDrawer,
  inline,
}: {
  label?: string
  value: string[]
  onChange: (next: string[]) => void
  onOpenDrawer: () => void
  /** 上传素材行内紧凑展示 */
  inline?: boolean
}) {
  const { spaces } = useTagState()
  const validNames = useMemo(() => {
    const s = new Set<string>()
    spaces.public.tags.forEach((t) => s.add(t.name))
    spaces.personal.tags.forEach((t) => s.add(t.name))
    return s
  }, [spaces])

  const tags = value.filter((t) => validNames.has(t))
  const removeOne = (name: string) => onChange(tags.filter((t) => t !== name))

  if (inline) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-line-2 px-2.5 text-[12px] text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <Plus size={16} />
          添加标签
        </button>
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1.5 pl-2.5 text-[12px] font-medium text-accent"
          >
            <span>{t}</span>
            <button
              type="button"
              aria-label={`移除标签 ${t}`}
              onClick={() => removeOne(t)}
              className="grid size-4 place-items-center rounded-full text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
            >
              <X size={16} />
            </button>
          </span>
        ))}
      </div>
    )
  }

  return (
    <div className="rounded-md bg-surface-2 px-4 py-3">
      <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-fg-3">
        <span>{label}</span>
        {tags.length > 0 && <span className="num font-normal text-fg-3">{tags.length}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-line-2 bg-surface px-2.5 text-[12px] text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <Plus size={16} />
          添加标签
        </button>
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1.5 pl-2.5 text-[12px] font-medium text-accent"
          >
            <span>{t}</span>
            <button
              type="button"
              aria-label={`移除标签 ${t}`}
              onClick={() => removeOne(t)}
              className="grid size-4 place-items-center rounded-full text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
            >
              <X size={16} />
            </button>
          </span>
        ))}
      </div>
    </div>
  )
}

/* =====================================================================
 * 3. 添加标签上滑抽屉（同步标签管理的公共标签 & 个人标签 + AI 智能打标签）
 * 支持单个资产（asset）、批量资产（assets）或新建表单受控模式（value / onChange）共用
 * ===================================================================== */
export function AssetTagDrawer({
  asset,
  assets,
  value,
  onChange,
  title,
  open,
  onClose,
  onDone,
}: {
  asset?: Asset | null
  assets?: Asset[] | null
  /** 受控模式（新建商品 / 新建数字人 / 上传素材） */
  value?: string[]
  onChange?: (tags: string[]) => void
  title?: string
  open: boolean
  onClose: () => void
  onDone?: () => void
}) {
  const { spaces } = useTagState()
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [aiOpen, setAiOpen] = useState(false)
  const [aiSeed, setAiSeed] = useState(0)
  const [aiSelected, setAiSelected] = useState<string[]>([])

  const targets = useMemo(() => (assets?.length ? assets : asset ? [asset] : []), [assets, asset])
  const primary = targets[0] ?? null
  const controlled = value !== undefined && !!onChange
  const targetKey = controlled ? `draft:${title ?? ''}` : targets.map((t) => t.id).join(',')

  const scope: ManualScope = tab === 0 ? 'public' : 'personal'
  const space = spaces[scope]

  // 有效标签集合（与标签管理同步）
  const allPool = useMemo(() => {
    const list: { name: string; scope: ManualScope; groupName: string }[] = []
    ;(['public', 'personal'] as const).forEach((sc) => {
      const sp = spaces[sc]
      const gMap = new Map(sp.groups.map((g) => [g.id, g.name]))
      sp.tags.forEach((t) => {
        list.push({ name: t.name, scope: sc, groupName: t.groupId === UNGROUPED ? '未分组' : (gMap.get(t.groupId) ?? '未分组') })
      })
    })
    return list
  }, [spaces])

  // 批量选择时：取所有选中资产共有的标签作为初始已选
  const initialCommon = useMemo(() => {
    const valid = new Set(allPool.map((x) => x.name))
    if (controlled) return (value ?? []).filter((t) => valid.has(t))
    if (!targets.length) return []
    const first = (targets[0].tags ?? []).filter((t) => valid.has(t))
    if (targets.length === 1) return first
    return first.filter((t) => targets.every((a) => a.tags?.includes(t)))
  }, [controlled, value, targetKey, allPool]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || (!controlled && !targets.length)) return
    setPicked(initialCommon)
    setTab(0)
    setGroupFilter('all')
    setQuery('')
    setAiOpen(false)
  }, [open, targetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setGroupFilter('all')
  }, [tab])

  // AI 推荐标签：根据当前资产信息与轮次种子从标签管理池中智能抽取 6 个推荐标签
  const aiRecommendations = useMemo(() => {
    if ((!controlled && !primary) || !allPool.length) return []
    const seedBase = [...`${targetKey}:${title ?? primary?.name ?? ''}:${aiSeed}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17)
    const scored = allPool.map((item, idx) => {
      const h = ((seedBase ^ ((idx + 1) * 2654435761)) >>> 0) % 997
      return { item, score: h }
    })
    scored.sort((a, b) => a.score - b.score)
    const seen = new Set<string>()
    const out: { name: string; scope: ManualScope; groupName: string }[] = []
    for (const { item } of scored) {
      if (seen.has(item.name)) continue
      seen.add(item.name)
      out.push(item)
      if (out.length >= 6) break
    }
    return out
  }, [controlled, primary, title, targetKey, allPool, aiSeed])

  // 打开或重新生成 AI 推荐时，默认全选推荐结果
  useEffect(() => {
    if (!aiOpen) return
    setAiSelected(aiRecommendations.map((r) => r.name))
  }, [aiOpen, aiRecommendations])

  if (!controlled && !primary) return null

  const toggleTag = (name: string) => {
    setPicked((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const toggleAiTag = (name: string) => {
    setAiSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  const applyAiSelected = () => {
    if (!aiSelected.length) return void toast.warning('请先勾选需要应用的 AI 推荐标签')
    const added = aiSelected.filter((n) => !picked.includes(n))
    setPicked((prev) => [...new Set([...prev, ...aiSelected])])
    toast.success(added.length ? `已添加 ${added.length} 个 AI 推荐标签` : '所选 AI 推荐标签已在已选列表中')
    setAiOpen(false)
  }

  const regenerateAi = () => {
    setAiSeed((s) => s + 1)
    toast.info('已重新生成 AI 推荐标签')
  }

  const save = () => {
    if (controlled) {
      onChange(picked)
      toast.success(picked.length ? `已添加 ${picked.length} 个标签` : '已清空标签')
      onDone?.()
      onClose()
      return
    }
    if (targets.length === 1) {
      patchAsset(primary.id, { tags: picked })
      toast.success(`已保存「${primary.name}」的标签`)
    } else {
      // 批量打标：新增的标签追加到每个资产，取消的共有标签从每个资产移除
      const removed = new Set(initialCommon.filter((t) => !picked.includes(t)))
      targets.forEach((a) => {
        const kept = (a.tags ?? []).filter((t) => !removed.has(t))
        patchAsset(a.id, { tags: [...new Set([...kept, ...picked])] })
      })
      toast.success(`已为 ${targets.length} 个资产更新标签`)
    }
    onDone?.()
    onClose()
  }

  const q = query.trim().toLowerCase()
  const allGroups = [...space.groups, { id: UNGROUPED, name: '未分组' }]
  const visibleGroups = (groupFilter === 'all' ? allGroups : allGroups.filter((g) => g.id === groupFilter))
    .map((g) => ({
      g,
      tags: space.tags.filter((t) => t.groupId === g.id && (!q || t.name.toLowerCase().includes(q))),
    }))
    .filter((sec) => (q ? sec.tags.length > 0 : groupFilter !== 'all' || sec.g.id !== UNGROUPED || sec.tags.length > 0))

  const allAiChecked = aiRecommendations.length > 0 && aiRecommendations.every((r) => aiSelected.includes(r.name))

  return (
    <Drawer open={open} onClose={onClose} side="bottom" label="添加标签">
      <div className="flex h-[68vh] min-h-0 flex-col">
        {/* 顶部栏：标题 + 公共 / 个人标签切换 + 搜索 + AI 打标签 + 关闭 */}
        <header className="flex shrink-0 items-center gap-6 border-b border-line px-6 pb-3">
          <div className="flex items-center gap-2">
            <TagIcon size={16} className="text-accent" />
            <h3 className="text-[16px] font-bold tracking-[-0.015em] text-fg">添加标签</h3>
            <span className="max-w-48 truncate rounded-xs bg-surface-2 px-2 py-0.5 text-[12px] text-fg-2">
              {controlled ? title || '新建资产' : targets.length > 1 ? `已选 ${targets.length} 个资产` : primary!.name}
            </span>
          </div>
          <UnderlineTabs
            tabs={[`公共标签 ${spaces.public.tags.length}`, `个人标签 ${spaces.personal.tags.length}`]}
            value={tab}
            onChange={setTab}
          />
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <SearchAction value={query} onChange={setQuery} placeholder="搜索标签..." />
            <Btn
              v="primary"
              className="!h-9"
              onClick={() => {
                if (!aiOpen) {
                  setAiSeed((s) => s + 1)
                  setAiOpen(true)
                } else {
                  regenerateAi()
                }
              }}
            >
              <Sparkles size={16} />
              AI 打标签
            </Btn>
            <span className="mx-1 h-5 w-px bg-line-2" />
            <Btn v="ghost" s="sm" aria-label="关闭" onClick={onClose} className="w-8 !px-0">
              <X size={16} />
            </Btn>
          </div>
        </header>

        {/* 主体区：左侧分组导航 + 右侧 AI 推荐与分组标签列表 */}
        <div className="flex min-h-0 flex-1">
          {/* 左侧：标签组快速筛选 */}
          <aside className="flex w-60 shrink-0 flex-col border-r border-line p-4">
            <button
              type="button"
              onClick={() => setGroupFilter('all')}
              className={`flex h-9 items-center gap-2.5 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
                groupFilter === 'all' ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
              }`}
            >
              <LayoutGrid size={16} className={groupFilter === 'all' ? 'text-accent' : 'text-fg-3'} />
              <span className="flex-1 truncate">全部标签组</span>
              <span className={`num text-[12px] ${groupFilter === 'all' ? 'text-accent' : 'text-fg-3'}`}>{space.tags.length}</span>
            </button>
            <div className="mt-3 mb-1.5 px-2.5 text-[12px] font-semibold text-fg-3">
              标签组 · <span className="num">{space.groups.length}</span>
            </div>
            <div className="scroll-hover flex-1 space-y-0.5 overflow-y-auto">
              {space.groups.map((g) => {
                const on = groupFilter === g.id
                const n = space.tags.filter((t) => t.groupId === g.id).length
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroupFilter(g.id)}
                    className={`flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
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
            <div className="mt-2 border-t border-line pt-2">
              <button
                type="button"
                onClick={() => setGroupFilter(UNGROUPED)}
                className={`flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
                  groupFilter === UNGROUPED ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                }`}
              >
                <Inbox size={16} className={groupFilter === UNGROUPED ? 'text-accent' : 'text-fg-3'} />
                <span className="flex-1 truncate">未分组</span>
                <span className={`num text-[12px] ${groupFilter === UNGROUPED ? 'text-accent' : 'text-fg-3'}`}>
                  {space.tags.filter((t) => t.groupId === UNGROUPED).length}
                </span>
              </button>
            </div>
          </aside>

          {/* 右侧：已选标签栏 + AI 推荐面板 + 分组标签列表 */}
          <main className="scroll-hover flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
            {/* 已选标签实时预览条 */}
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-surface-2 px-4 py-2.5">
              <span className="shrink-0 text-[12px] font-semibold text-fg-3">
                当前已选 <span className="num text-accent">{picked.length}</span>：
              </span>
              {picked.length > 0 ? (
                <>
                  <div className="flex flex-1 flex-wrap items-center gap-1.5">
                    {picked.map((t) => (
                      <span
                        key={t}
                        className="inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1.5 pl-2.5 text-[12px] font-medium text-accent"
                      >
                        <span>{t}</span>
                        <button
                          type="button"
                          aria-label={`移除 ${t}`}
                          onClick={() => toggleTag(t)}
                          className="grid size-4 place-items-center rounded-full text-accent/70 transition-colors hover:bg-accent/20 hover:text-accent"
                        >
                          <X size={16} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPicked([])}
                    className="shrink-0 text-[12px] text-fg-3 transition-colors hover:text-danger"
                  >
                    清空已选
                  </button>
                </>
              ) : (
                <span className="text-[12px] text-fg-3">暂未选择标签，点击下方标签或使用「AI 打标签」快速添加</span>
              )}
            </div>

            {/* AI 推荐标签面板（点击右上角「AI 打标签」展开） */}
            {aiOpen && (
              <section aria-label="AI 推荐标签" className="anim-fade-up rounded-lg border border-accent/40 bg-accent-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/20 pb-3">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-accent">
                    <Sparkles size={16} />
                    <span>AI 推荐标签（请勾选需要应用的标签）</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Btn
                      v="secondary"
                      s="sm"
                      onClick={() => setAiSelected(allAiChecked ? [] : aiRecommendations.map((r) => r.name))}
                    >
                      {allAiChecked ? '取消全选' : '全选'}
                    </Btn>
                    <Btn v="secondary" s="sm" onClick={regenerateAi}>
                      <RefreshCw size={16} />
                      重新生成
                    </Btn>
                  </div>
                </div>

                <div className="my-3.5 flex flex-wrap gap-2">
                  {aiRecommendations.map((r) => {
                    const checked = aiSelected.includes(r.name)
                    const already = picked.includes(r.name)
                    return (
                      <button
                        key={r.name}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleAiTag(r.name)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors ${
                          checked
                            ? 'border-accent bg-surface text-accent shadow-[var(--shadow-1)]'
                            : 'border-line bg-surface/60 text-fg-2 hover:border-accent/50 hover:text-fg'
                        }`}
                      >
                        <span
                          className={`grid size-4 place-items-center rounded-xs border transition-colors ${
                            checked ? 'border-accent bg-accent text-white' : 'border-line-2 bg-surface-2'
                          }`}
                        >
                          {checked && <CheckIcon size={16} />}
                        </span>
                        <span className="font-medium text-fg">{r.name}</span>
                        <span className="text-[11px] text-fg-3">
                          {r.scope === 'public' ? '公共' : '个人'} · {r.groupName}
                          {already ? ' · 已添加' : ''}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Btn v="ghost" s="sm" onClick={() => setAiOpen(false)}>
                    取消
                  </Btn>
                  <Btn v="primary" s="sm" disabled={aiSelected.length === 0} onClick={applyAiSelected}>
                    应用选中标签{aiSelected.length > 0 ? `（${aiSelected.length}）` : ''}
                  </Btn>
                </div>
              </section>
            )}

            {/* 分组标签列表 */}
            {visibleGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-surface-2 py-16 text-center">
                <Search size={24} className="text-fg-3" />
                <div className="text-[13px] text-fg-3">{q ? `没有找到包含「${query.trim()}」的标签` : '该分组下暂无标签'}</div>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleGroups.map(({ g, tags }) => (
                  <div key={g.id} className="rounded-lg bg-surface-2 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <h4 className="text-[13px] font-semibold text-fg-2">{g.name}</h4>
                      <span className="num rounded-xs bg-surface-3 px-1.5 py-0.5 text-[11px] text-fg-3">{tags.length}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((t) => {
                        const on = picked.includes(t.name)
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            onClick={() => toggleTag(t.name)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-colors ${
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
          </main>
        </div>

        {/* 底部固定操作栏 */}
        <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-line px-6 py-4">
          <span className="text-[12px] text-fg-3">
            已选 <span className="num font-semibold text-fg">{picked.length}</span> 个标签（确认后将同步展示在资产详情与资产卡片中）
          </span>
          <div className="flex items-center gap-2">
            <Btn v="ghost" onClick={onClose}>
              取消
            </Btn>
            <Btn v="primary" onClick={save}>
              确认应用
            </Btn>
          </div>
        </footer>
      </div>
    </Drawer>
  )
}
