import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Btn, CheckIcon, ConfirmModal, Drawer, Folder, Inbox, LayoutGrid, Loader2, Plus, RefreshCw, ScrollArea, Search, Sparkles, Tag, TagIcon, UnderlineTabs, WandSparkles, X, notify, toast, useCompact } from '@/aurora-kit'
import { useSpaceId } from '@/app/user'
import { METRICS, SCOPE_NAME, UNGROUPED, activeConditionOf, useTagScopes, useValidTagNames, evaluate, formatConditionRange, formatMetric, toneMeta, useTagState, type DataRule, type SampleAsset, type TagItem } from '@/pages/profile/tagStore'
import { patchWork, useWorks, type Work } from '@/pages/works/store'
import { MiniThumb } from './AssetItem'
import InlineSearch from './InlineSearch'
import ManageTagsLink, { AiNeedsTagsTip, NoTagsState } from './ManageTagsLink'
import { KIND_NAME, patchAsset, useAssets, type Asset } from './store'
import { isBusy, recordTags, selectSuggestions, startRecognition, useTagTask, useTagTasks, type TagTask } from './tagTasks'

/* =====================================================================
 * 1. 资产卡片标题下方的标签栏（默认最多一行、居中；rows 指定最多行数，align 指定对齐。
 *    超出时最后一个位置显示 +N，悬停气泡展示全部，统一使用主色）
 * ===================================================================== */
export function CardTagBar({ tags, rows = 1, align = 'center' }: { tags?: string[]; rows?: number; align?: 'center' | 'start' }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [visibleCount, setVisibleCount] = useState(tags?.length ?? 0)
  const [tipPos, setTipPos] = useState<{ left: number; top: number; above: boolean } | null>(null)

  useLayoutEffect(() => {
    const el = boxRef.current
    const measureEl = measureRef.current
    if (!el || !measureEl || !tags?.length) {
      setVisibleCount(tags?.length ?? 0)
      return
    }
    const GAP = 4
    const check = () => {
      const W = el.clientWidth
      if (!W) {
        setVisibleCount(tags.length)
        return
      }
      const nodes = Array.from(measureEl.querySelectorAll<HTMLElement>('[data-tag-measure]'))
      // 单个标签最宽占满一行（超出部分省略号截断）
      const widths = nodes.map((n) => Math.min(n.offsetWidth, W))
      const badge1W = measureEl.querySelector<HTMLElement>('[data-badge-1]')?.offsetWidth ?? 24
      const badge2W = measureEl.querySelector<HTMLElement>('[data-badge-2]')?.offsetWidth ?? 30
      // 按自动换行模拟排布，返回占用行数
      const linesOf = (list: number[]) => {
        let lines = 1
        let x = -GAP
        for (const w of list) {
          if (x + GAP + w <= W) x += GAP + w
          else {
            lines++
            x = w
          }
        }
        return lines
      }
      if (linesOf(widths) <= rows) {
        setVisibleCount(tags.length)
        return
      }
      // 超出：保留尽可能多的标签，使「前 k 个标签 + N 角标」不超过 rows 行
      let fit = 1
      for (let k = tags.length - 1; k >= 1; k--) {
        const badgeW = tags.length - k >= 10 ? badge2W : badge1W
        if (linesOf([...widths.slice(0, k), badgeW]) <= rows) {
          fit = k
          break
        }
      }
      setVisibleCount(fit)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [tags, rows])

  if (!tags?.length) return null

  const clampedCount = Math.max(1, Math.min(tags.length, visibleCount))
  const visibleTags = tags.slice(0, clampedCount)
  const hiddenCount = tags.length - visibleTags.length
  const overflowing = hiddenCount > 0

  const showTip = () => {
    if (!overflowing || !boxRef.current) return
    const r = boxRef.current.getBoundingClientRect()
    const above = r.top > 160
    setTipPos({ left: r.left + r.width / 2, top: above ? r.top - 8 : r.bottom + 8, above })
  }

  return (
    <div
      ref={boxRef}
      onClick={(e) => {
        // 点击标签区仍冒泡打开卡片，悬停超出一行时弹出全部标签气泡
        void e
      }}
      onMouseEnter={showTip}
      onMouseLeave={() => setTipPos(null)}
      className="relative mt-1.5"
    >
      {/* 离屏精确测量每个标签与 +N 角标宽度 */}
      <div ref={measureRef} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 flex gap-1 whitespace-nowrap">
        {tags.map((t, i) => (
          <span
            key={`${i}:${t}`}
            data-tag-measure
            className="inline-flex h-5 shrink-0 items-center rounded-xs px-1.5 text-[11px] leading-none font-medium"
          >
            {t}
          </span>
        ))}
        <span data-badge-1 className="num inline-flex h-5 shrink-0 items-center rounded-xs px-1.5 text-[11px] leading-none font-medium">
          +9
        </span>
        <span data-badge-2 className="num inline-flex h-5 shrink-0 items-center rounded-xs px-1.5 text-[11px] leading-none font-medium">
          +99
        </span>
      </div>

      {/* 最多 rows 行（每行 20px，行距 4px）：超出时末尾追加 +N */}
      <div className={`flex flex-wrap gap-1 overflow-hidden ${align === 'center' ? 'justify-center' : 'justify-start'}`} style={{ maxHeight: rows * 20 + (rows - 1) * 4 }}>
        {visibleTags.map((t) => (
          <span key={t} className="block h-5 max-w-full min-w-0 truncate rounded-xs bg-accent-soft px-1.5 text-[11px] leading-5 font-medium text-accent">
            {t}
          </span>
        ))}
        {hiddenCount > 0 && (
          <span className="num inline-flex h-5 shrink-0 items-center rounded-xs bg-accent-soft px-1.5 text-[11px] leading-none font-medium text-accent">
            +{hiddenCount}
          </span>
        )}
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
 * 1b. 项目标题前的「数据标签」组件（与「个人中心 · 标签管理 · 数据标签」实时联动，悬停展示当前项目的具体指标值）
 * ===================================================================== */
type PerfMetrics = { impressions: number; clicks: number; roi: number; preferRuleName?: string }

/** 资产库（商品库 / 数字人 / 素材库）与我的作品示例项目的投放表现数据（对应命中「爆款」「潜力款」「高转化」及用户新增的数据标签） */
const DEMO_METRICS: Record<string, PerfMetrics> = {
  // 商品库示例
  '玫瑰果油精华': { impressions: 22400, clicks: 890, roi: 4.96, preferRuleName: '爆款' },
  '精华滴管瓶 30ml': { impressions: 860, clicks: 39, roi: 2.58, preferRuleName: '潜力款' },
  '白橙缓震跑鞋': { impressions: 940, clicks: 47, roi: 4.42, preferRuleName: '高转化' },
  '视黄醇修护精华': { impressions: 16800, clicks: 640, roi: 4.18, preferRuleName: '爆款' },
  // 数字人示例
  '言 · 知识博主': { impressions: 31200, clicks: 1280, roi: 5.38, preferRuleName: '爆款' },
  '屿 · 品牌代言人': { impressions: 950, clicks: 48, roi: 4.66, preferRuleName: '高转化' },
  '夜 · 二次元主播': { impressions: 830, clicks: 37, roi: 2.45, preferRuleName: '潜力款' },
  '岚 · 生活方式主理人': { impressions: 910, clicks: 45, roi: 4.32, preferRuleName: '高转化' },
  '峰 · 运动教练': { impressions: 18900, clicks: 750, roi: 4.74, preferRuleName: '爆款' },
  '野 · 数码测评': { impressions: 850, clicks: 36, roi: 2.52, preferRuleName: '潜力款' },
  '莎 · 瑜伽导师': { impressions: 930, clicks: 46, roi: 4.48, preferRuleName: '高转化' },
  // 素材库示例
  '街头穿搭 · 竖屏': { impressions: 18600, clicks: 720, roi: 4.85, preferRuleName: '爆款' },
  '城市夜景延时': { impressions: 860, clicks: 38, roi: 2.35, preferRuleName: '潜力款' },
  '跑鞋 360° 展示': { impressions: 920, clicks: 46, roi: 4.38, preferRuleName: '高转化' },
  '高楼夜景': { impressions: 780, clicks: 35, roi: 2.15, preferRuleName: '潜力款' },
  '香氛静物': { impressions: 880, clicks: 44, roi: 4.62, preferRuleName: '高转化' },
  '夜行街拍': { impressions: 24500, clicks: 980, roi: 5.12, preferRuleName: '爆款' },
  '黄金时刻城市': { impressions: 950, clicks: 48, roi: 4.45, preferRuleName: '高转化' },
  // 我的作品示例
  '玫瑰果油 · 种草口播': { impressions: 26800, clicks: 1120, roi: 5.26, preferRuleName: '爆款' },
  '精华滴管 · 元素合成': { impressions: 840, clicks: 36, roi: 2.48, preferRuleName: '潜力款' },
  '街头穿搭 · 逆向复刻': { impressions: 910, clicks: 45, roi: 4.52, preferRuleName: '高转化' },
  '城市黄金时刻 · 品牌片': { impressions: 790, clicks: 34, roi: 2.65, preferRuleName: '潜力款' },
  '洗护套装 · 场景替换': { impressions: 14200, clicks: 530, roi: 3.76, preferRuleName: '爆款' },
  '涂鸦墙穿搭 · 逆向复刻': { impressions: 820, clicks: 39, roi: 2.42, preferRuleName: '潜力款' },
  '琥珀精油 · 氛围短片': { impressions: 940, clicks: 47, roi: 4.65, preferRuleName: '高转化' },
  '跑鞋复刻 · 版本 A': { impressions: 19300, clicks: 760, roi: 4.92, preferRuleName: '爆款' },
  '跑鞋复刻 · 版本 C': { impressions: 870, clicks: 37, roi: 2.55, preferRuleName: '潜力款' },
  '夜景切片 01 · 开场': { impressions: 930, clicks: 46, roi: 4.28, preferRuleName: '高转化' },
}

const SHOWCASE_NAMES = new Set(['玫瑰果油精华', '言 · 知识博主', '街头穿搭 · 竖屏', '玫瑰果油 · 种草口播'])

/** 若用户在标签管理中新增了自定义阈值的数据标签，确保示例主推项目可计算出满足该规则的具体数值用于展示 */
function adaptMetricsForRule(base: PerfMetrics, rule: DataRule): PerfMetrics {
  const sample: SampleAsset = { id: 'demo', name: '', channel: '千川', ...base }
  if (evaluate(rule, sample)) return base
  const next = { ...base }
  for (const c of rule.conditions) {
    if (!c.enabled) continue
    if (c.min !== undefined && c.max !== undefined) {
      if (next[c.metric] < c.min || next[c.metric] > c.max) {
        const mid = (c.min + c.max) / 2
        next[c.metric] = c.metric === 'roi' ? Math.round(mid * 100) / 100 : Math.round(mid)
      }
    } else if (c.min !== undefined && next[c.metric] < c.min) {
      next[c.metric] = c.metric === 'roi' ? Math.round((c.min + 0.35) * 100) / 100 : Math.round(c.min * 1.18)
    } else if (c.max !== undefined && next[c.metric] > c.max) {
      next[c.metric] = c.metric === 'roi' ? Math.round(Math.min(c.max, Math.max(0, c.max * 0.85)) * 100) / 100 : Math.max(0, Math.floor(c.max * 0.85))
    }
  }
  return next
}

function DataTagPill({ rule, metrics }: { rule: DataRule; metrics: PerfMetrics }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState<{ left: number; top: number; above: boolean } | null>(null)
  const tm = toneMeta(rule.tone)
  const effective = adaptMetricsForRule(metrics, rule)
  const cond = activeConditionOf(rule)

  const show = () => {
    if (!ref.current) return
    const r = ref.current.getBoundingClientRect()
    const above = r.top > 140
    setTip({ left: r.left + r.width / 2, top: above ? r.top - 8 : r.bottom + 8, above })
  }

  return (
    <>
      <span
        ref={ref}
        onMouseEnter={show}
        onMouseLeave={() => setTip(null)}
        className={`inline-flex h-5 shrink-0 cursor-default items-center gap-1 rounded-xs px-1.5 text-[10px] leading-none font-bold text-white shadow-[var(--shadow-1)] ${tm.bar}`}
      >
        <span>{rule.name || '未命名'}</span>
      </span>
      {tip &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: tip.left, top: tip.top }}
            className={`pointer-events-none fixed z-[1150] w-64 -translate-x-1/2 rounded-md bg-surface-3 p-3 text-left font-normal shadow-[var(--shadow-4)] ${
              tip.above ? '-translate-y-full' : ''
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-fg">
                <span className={`size-2 rounded-full ${tm.dot}`} />
                <span>数据标签 · {rule.name}</span>
              </span>
              <span className="text-[11px] text-fg-3">达标自动打标</span>
            </div>
            {cond ? (
              <div className="flex items-center justify-between gap-2 rounded-xs bg-accent-soft/60 px-2.5 py-2 text-[12px]">
                <div className="min-w-0">
                  <div className="truncate font-medium text-fg">{METRICS[cond.metric].label}</div>
                  <div className="num mt-0.5 text-[11px] text-fg-3">
                    阈值：{formatConditionRange(cond)}
                    {METRICS[cond.metric].unit}
                  </div>
                </div>
                <div className={`num shrink-0 text-[15px] font-bold ${tm.text}`}>
                  {formatMetric(cond.metric, effective[cond.metric])}
                  {METRICS[cond.metric].unit ? ` ${METRICS[cond.metric].unit}` : ''}
                </div>
              </div>
            ) : (
              <div className="mt-1.5 text-[11px] text-fg-3">该数据标签暂未启用阈值条件</div>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

/** 根据项目名称匹配「标签管理 · 数据标签」中已启用的数据标签，渲染在标题最前方 */
export function DataTagBadges({ name }: { name: string }) {
  const { rules } = useTagState()
  const base = DEMO_METRICS[name]
  if (!base) return null

  const enabledRules = rules.filter((r) => r.enabled)
  if (!enabledRules.length) return null

  const sample: SampleAsset = { id: name, name, channel: '千川', ...base }
  const matched = enabledRules.filter((r) => evaluate(r, sample))

  // 主推示例项目额外关联用户在标签管理中新增的数据标签（第 3 个规则）
  const customRules = SHOWCASE_NAMES.has(name) ? enabledRules.slice(2) : []

  const picked: DataRule[] = []
  for (const r of customRules) {
    if (!picked.some((x) => x.id === r.id)) picked.push(r)
  }
  const preferred = matched.find((r) => r.name === base.preferRuleName) ?? matched[0]
  if (preferred && !picked.some((x) => x.id === preferred.id)) {
    picked.push(preferred)
  }

  if (!picked.length) return null

  // 固定只展示最优先命中的 1 个数据标签在标题第一行第一个，保证标题空间整洁不挤压其它标签
  return (
    <>
      {picked.slice(0, 1).map((r) => (
        <span key={r.id} className="flex shrink-0">
          <DataTagPill rule={r} metrics={base} />
        </span>
      ))}
    </>
  )
}

/* =====================================================================
 * 2. 资产详情面板「详细信息」下方的标签字段（回显已打标签 + 唤起添加标签抽屉）
 * ===================================================================== */
export function AssetTagSection({
  asset,
  value,
  onChange,
  onOpenDrawer,
  bare,
  taskKey,
}: {
  asset?: Asset
  value?: string[]
  onChange?: (next: string[]) => void
  onOpenDrawer: () => void
  /** 外层已由 MediaDetail ModTitle 提供标题时，仅渲染标签胶囊流 */
  bare?: boolean
  /** 任务标识（如 `work:${id}`；传 asset 时自动取 `asset:${asset.id}`） */
  taskKey?: string
}) {
  const { spaces } = useTagState()
  const key = `${useSpaceId()}:${taskKey ?? `asset:${asset?.id}`}`
  const task = useTagTask(key)
  const pendingConfirm = task?.status === 'pending'
  const pool = useTagScopes().flatMap((scope) => spaces[scope].tags)
  // 当前空间可用的标签（个人空间只有个人标签），并过滤掉在标签管理中已被删除的标签
  const validNames = useValidTagNames()

  const raw = value ?? asset?.tags ?? []
  const tags = raw.filter((t) => validNames.has(t))
  const removeOne = (name: string) => {
    const next = raw.filter((t) => t !== name)
    recordTags(key, pool.filter((t) => next.includes(t.name)).map((t) => t.id))
    if (onChange) onChange(next)
    else if (asset) patchAsset(asset.id, { tags: next })
    toast.success(`已移除标签「${name}」`)
  }

  const pills = (
    <span className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={onOpenDrawer}
        className={`inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[12px] transition-colors ${
          pendingConfirm
            ? 'border-warning bg-warning/15 font-medium text-warning hover:bg-warning/25'
            : 'border-dashed border-line-2 text-fg-3 hover:border-accent hover:bg-accent-soft hover:text-accent'
        }`}
      >
        {isBusy(task) ? <Loader2 className="animate-spin" size={16} /> : pendingConfirm ? <Sparkles size={16} /> : <Plus size={16} />}
        {isBusy(task) ? '识别中' : pendingConfirm ? '确认标签' : '添加标签'}
      </button>
      {tags.map((t) => (
        <span
          key={t}
          className="group/t inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-1.5 pl-2.5 text-[12px] font-medium text-accent"
        >
          {pool.some((item) => item.name === t && task?.applied.includes(item.id)) && <span title="AI 识别"><Sparkles size={16} /></span>}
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
  )

  if (bare) return pills

  return (
    <span className="mt-5 block border-t border-line pt-4">
      <span className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-fg-3">
        <span>标签</span>
        {tags.length > 0 && <span className="num font-normal text-fg-3">{tags.length}</span>}
      </span>
      {pills}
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
  // 当前空间可用的标签（个人空间只有个人标签），并过滤掉在标签管理中已被删除的标签
  const validNames = useValidTagNames()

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

/* 详情、批量选择、卡片角标和后台通知共用同一个编辑器。 */
type Target = {
  id: string
  name: string
  tags: string[]
  asset?: Asset
  src?: string
  save: (tags: string[]) => void
}

function fromAsset(asset: Asset): Target {
  return { id: `asset:${asset.id}`, name: asset.name, tags: asset.tags ?? [], asset, src: asset.src, save: (tags) => patchAsset(asset.id, { tags }) }
}
function fromWork(work: Work): Target {
  return { id: `work:${work.id}`, name: work.name, tags: work.tags ?? [], src: work.src, save: (tags) => patchWork(work.id, { tags }) }
}

let review: { space: string; keys: string[] } | null = null
const reviewListeners = new Set<() => void>()
function showReview(next: typeof review) {
  review = next
  reviewListeners.forEach((listener) => listener())
}
export function useTagReview() {
  const space = useSpaceId()
  const current = useSyncExternalStore(
    (listener) => { reviewListeners.add(listener); return () => { reviewListeners.delete(listener) } },
    () => review,
  )
  useEffect(() => { if (review && review.space !== space) showReview(null) }, [space])
  return current?.space === space ? current.keys : null
}

export function PendingAiTagBadge({ taskKey, shifted }: { taskKey: string; shifted?: boolean }) {
  const space = useSpaceId()
  const task = useTagTask(`${space}:${taskKey}`)
  if (!task || task.status === 'reviewed') return null
  const busy = isBusy(task)
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); showReview({ space, keys: [taskKey] }) }}
      className={`absolute top-1 left-1 z-[2] inline-flex h-6 items-center gap-1 rounded-xs px-2 text-[12px] font-medium text-white shadow-[var(--shadow-1)] transition-transform ${busy ? 'bg-accent' : 'bg-warning'} ${shifted ? 'translate-x-8' : 'group-hover/c:translate-x-8'}`}>
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
      {busy ? task.status === 'queued' ? '排队中' : '识别中' : '待确认标签'}
    </button>
  )
}

export function TagReviewDrawer({ keys }: { keys: string[] }) {
  const { items } = useAssets()
  const works = useWorks()
  const targets = keys.flatMap((key) => {
    if (key.startsWith('work:')) {
      const work = works.find((w) => `work:${w.id}` === key && !w.deletedAt)
      return work ? [fromWork(work)] : []
    }
    const asset = items.find((a) => `asset:${a.id}` === key && !a.deletedAt)
    return asset ? [fromAsset(asset)] : []
  })
  useEffect(() => {
    if (!targets.length) {
      showReview(null)
      toast.info('素材已移除')
    }
  }, [targets.length])
  return targets.length ? <TagEditor key={keys.join(',')} targets={targets} onClose={() => showReview(null)} /> : null
}

type DrawerProps = { open: boolean; onClose: () => void }
export function AssetTagDrawer({ asset, work, value, title, onChange, open, onClose }: DrawerProps & {
  asset?: Asset | null; work?: Work; value?: string[]; title?: string; onChange?: (tags: string[]) => void
}) {
  if (!open) return null
  const target = asset ? fromAsset(asset) : work ? fromWork(work) : onChange ? {
    id: 'draft', name: title || '新建资产', tags: value ?? [], save: onChange,
  } : null
  return target && <TagEditor key={target.id} targets={[target]} onClose={onClose} />
}

export function BatchTagDrawer({ assets, open, onClose, onDone }: DrawerProps & { assets: Asset[] | null; onDone?: () => void }) {
  const { items } = useAssets()
  if (!open || !assets?.length) return null
  const targets = assets.map((a) => fromAsset(items.find((item) => item.id === a.id) ?? a))
  return <TagEditor targets={targets} onClose={onClose} onDone={onDone} />
}

const toggle = (list: string[], item: string) => list.includes(item) ? list.filter((v) => v !== item) : [...list, item]
const unique = (list: string[]) => [...new Set(list)]
const editing = new Set<string>()

type Row = Target & {
  key: string
  task?: TagTask
  applied: string[]
  saved: string[]
  suggestions: TagItem[]
  selected: TagItem[]
}

type Warning = { title: string; desc: string; confirm: string; action: () => void }

function TagEditor({ targets, onClose, onDone }: { targets: Target[]; onClose: () => void; onDone?: () => void }) {
  const space = useSpaceId()
  const { spaces } = useTagState()
  const scopes = useTagScopes()
  const tasks = useTagTasks()
  const compact = useCompact()
  const pool = useMemo(() => scopes.flatMap((scope) => spaces[scope].tags), [spaces, scopes])
  const valid = useValidTagNames()
  const batch = targets.length > 1
  const draft = targets[0].id === 'draft'
  const rows: Row[] = targets.map((target) => {
    const key = `${space}:${target.id}`
    const task = tasks.get(key)
    const saved = target.tags.filter((name) => valid.has(name))
    const applied = pool.filter((t) => task?.applied.includes(t.id) && saved.includes(t.name)).map((t) => t.name)
    const suggestions = pool.filter((t) => task?.status === 'pending' && task.suggestions.includes(t.id) && !saved.includes(t.name))
    const selected = suggestions.filter((t) => task?.selected.includes(t.id))
    return { ...target, key, task, saved, applied, suggestions, selected }
  })
  const first = rows[0]
  const missing = rows.filter((row) => !row.task)
  const busy = rows.filter((row) => isBusy(row.task))
  const pending = rows.filter((row) => row.task?.status === 'pending')
  const reviewed = rows.length - missing.length - busy.length - pending.length
  const [aiMode, setAiMode] = useState(() => batch && !!(pending.length || busy.length))
  const [replace, setReplace] = useState(false)
  const [manual, setManual] = useState<string[]>([])
  const [warning, setWarning] = useState<Warning | null>(null)
  const [tab, setTab] = useState(0)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('all')
  const library = spaces[scopes[tab]]
  const groups = [...library.groups, { id: UNGROUPED, name: '未分组' }].map((g) => ({
    ...g, tags: library.tags.filter((t) => t.groupId === g.id && t.name.toLowerCase().includes(query.trim().toLowerCase())),
  })).filter((g) => g.tags.length)
  const visible = groups.filter((g) => group === 'all' || group === g.id)
  const keys = rows.map((r) => r.key).join(',')
  useEffect(() => {
    const ids = keys.split(',')
    ids.forEach((id) => editing.add(id))
    return () => ids.forEach((id) => editing.delete(id))
  }, [keys])

  const start = (list: Row[], rerun = false) => {
    const run = () => startRecognition(list.map((r) => ({
      key: r.key, existing: batch ? r.tags : [...r.tags, ...manual], text: `${r.id}:${r.name}:${r.asset?.desc ?? ''}:${r.asset?.brand ?? ''}`,
    })), pool, rerun, () => {
      const outside = list.filter((r) => !editing.has(r.key))
      if (!outside.length) return
      notify({ title: 'AI 识别完成', tone: 'success',
        desc: `${outside.length === 1 ? `「${outside[0].name}」` : `${outside.length} 项素材`}的建议待确认，尚未写入标签。`,
        action: { label: '去确认', onClick: () => {
          if (editing.size) return void toast.info('请先完成当前标签编辑')
          showReview({ space, keys: outside.map((r) => r.id) })
        } },
      })
    })
    if (rerun && (list.length > 1 || list.some((r) => r.task?.status === 'pending'))) {
      setWarning({ title: `重新识别${list.length > 1 ? ` ${list.length} 项素材` : `「${list[0].name}」`}？`,
        desc: '将替换这些素材的 AI 建议和勾选状态，不会更改已应用的标签。', confirm: '重新识别', action: run })
    } else run()
  }

  const choose = (row: Row, t: TagItem) => {
    if (!row.task) return
    selectSuggestions(row.key, toggle(row.task.selected, t.id))
    if (!batch) setManual((current) => current.filter((name) => name !== t.name))
  }
  const toggleName = (name: string) => {
    const suggestion = !batch && first.suggestions.find((t) => t.name === name)
    if (suggestion) choose(first, suggestion)
    else setManual((current) => toggle(current, name))
  }
  const common = first.saved.filter((name) => rows.every((r) => r.saved.includes(name)))
  const removed = batch ? [] : manual.filter((name) => first.saved.includes(name))
  const added = batch ? manual : unique([...manual.filter((name) => !first.saved.includes(name)), ...first.selected.map((t) => t.name)])
  const checked = batch ? manual : [...first.saved.filter((name) => !removed.includes(name)), ...added]
  const changes = rows.map((row) => {
    const selected = batch && !aiMode ? [] : row.selected
    const keep = row.tags.filter((name) => batch ? !replace || aiMode || !valid.has(name) : !removed.includes(name))
    const tags = unique([...keep, ...(aiMode ? [] : added), ...selected.map((t) => t.name)])
    const changed = tags.length !== row.tags.length || tags.some((name) => !row.tags.includes(name))
    return { row, tags, changed, selected }
  })
  const affected = changes.filter((c) => c.changed).length
  const reviewing = (!batch || aiMode) && !!pending.length
  const waiting = (!batch || aiMode) && !!busy.length
  const canSave = !waiting && (affected > 0 || reviewing) && (!batch || aiMode || manual.length > 0)
  const save = () => {
    changes.forEach(({ row, tags, changed, selected }) => {
      if (changed) row.save(tags)
      const retained = pool.filter((t) => tags.includes(t.name)).map((t) => t.id)
      recordTags(row.key, retained, reviewing && row.task?.status === 'pending' ? selected.map((t) => t.id) : undefined)
    })
    toast.success(!affected ? '已确认，不添加 AI 建议' : batch ? `已更新 ${affected} 项素材的标签` : draft ? '已更新表单标签' : `已保存「${first.name}」的标签`)
    onDone?.()
    onClose()
  }
  const requestSave = () => {
    if (batch && !aiMode && replace) {
      setWarning({ title: `覆盖 ${affected} 项素材的标签？`, desc: '这些素材原有的可用标签将被替换为本次选择的标签，此操作无法撤销。', confirm: '确认覆盖', action: save })
    } else save()
  }
  const close = () => {
    if (warning) return
    if (manual.length) setWarning({ title: '放弃手动修改？', desc: `尚未保存的手动修改将丢失。${busy.length || pending.length ? 'AI 识别进度与勾选结果会保留。' : ''}`, confirm: '放弃修改', action: onClose })
    else onClose()
  }
  // 详情、抽屉及确认窗都监听 Esc；一次只退出最上面的一层。
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return
      e.stopImmediatePropagation()
      if (warning) setWarning(null)
      else if (e.target instanceof HTMLInputElement && query) setQuery('')
      else close()
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  })
  const title = batch ? '批量打标签' : draft ? '添加标签' : '编辑标签'
  const changeMode = (index: number) => {
    if (index === Number(aiMode)) return
    const switchTo = () => { setManual([]); setReplace(false); setAiMode(index === 1) }
    if (manual.length) setWarning({ title: '切换打标方式？', desc: '切换后会清空本次手动选择，已应用标签不受影响。', confirm: '继续切换', action: switchTo })
    else switchTo()
  }
  const pickedCount = pending.reduce((sum, row) => sum + row.selected.length, 0)
  const summary = waiting ? `识别中，剩余 ${busy.length} 项 · 关闭后将在后台继续`
    : aiMode ? reviewing ? `已选 ${pickedCount} 个建议，将新增到 ${affected} 项素材 · 未勾选的建议将忽略` : '识别仅生成建议，不会直接修改标签'
    : batch ? `${replace ? '覆盖' : '追加'} ${manual.length} 个标签 · 影响 ${manual.length ? affected : 0} 项素材`
    : `新增 ${added.length} 个 · 移除 ${removed.length} 个 · 保存后共 ${checked.length} 个标签`
  const saveLabel = waiting ? '识别中…' : reviewing && !affected ? '确认不添加' : batch && !aiMode && replace ? '覆盖标签' : '保存标签'
  const groupButton = (id: string, name: string, count: number) => {
    const Icon = id === 'all' ? LayoutGrid : id === UNGROUPED ? Inbox : Folder
    return <button key={id} type="button" aria-pressed={group === id} onClick={() => setGroup(id)}
      className={`flex h-9 w-full items-center gap-2 rounded-sm px-3 text-left text-[13px] transition-colors ${group === id ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2'}`}>
      <Icon size={16} /><span className="flex-1 truncate">{name}</span><span className="num text-[12px]">{count}</span>
    </button>
  }
  return (
    <Drawer open side="bottom" label={title} onClose={close}>
      <div className="flex h-[76vh] min-h-0 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 px-6 pt-1 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            {batch || draft ? <span className="grid size-10 place-items-center rounded-md bg-accent-soft text-accent"><TagIcon size={20} /></span> : <Thumbnail row={first} />}
            <div className="min-w-0">
              <h3 className="text-[16px] font-bold tracking-tight text-fg">{title}</h3>
              <p className="max-w-64 truncate text-[12px] text-fg-3" title={batch ? undefined : first.name}>{batch ? `已选 ${rows.length} 项素材` : first.name}</p>
            </div>
          </div>
          {batch && <UnderlineTabs tabs={['手动统一打标', pending.length ? `AI 独立打标 · ${pending.length} 待确认` : 'AI 独立打标']} value={Number(aiMode)} onChange={changeMode} />}
          <div className="ml-auto flex items-center gap-3">
            {!aiMode && !!pool.length && <InlineSearch value={query} onChange={(q) => { setQuery(q); setGroup('all') }} placeholder="搜索标签" />}
            <ManageTagsLink confirmLeave={draft} />
            <Btn v="ghost" s="sm" aria-label="关闭" className="w-8 !px-0" onClick={close}><X size={16} /></Btn>
          </div>
        </header>
        {!pool.length && !reviewing && !waiting ? <NoTagsState ai={!draft} confirmLeave={draft} className="min-h-0 flex-1" /> : aiMode ? (
          <div className="flex min-h-0 flex-1 flex-col gap-3 bg-bg px-6 py-3">
            <AiBanner busy={!!busy.length}
              title={busy.length ? `正在识别 · 剩余 ${busy.length} 项` : 'AI 独立打标'}
              description={`未识别 ${missing.length} 项　·　待确认 ${pending.length} 项　·　已处理 ${reviewed} 项`}>
              <div className="flex flex-wrap items-center gap-2">
                {reviewed + pending.length > 0 && <Btn v={missing.length || reviewing ? 'secondary' : 'primary'} disabled={!!busy.length || !pool.length} onClick={() => start(rows.filter((r) => r.task), true)}>
                  <RefreshCw size={16} />重新识别（{reviewed + pending.length} 项）
                </Btn>}
                {missing.length > 0 && <Btn v="primary" disabled={!pool.length} onClick={() => start(missing)}><Sparkles size={20} />{missing.length === rows.length ? '开始识别' : '仅识别未分析素材'}（{missing.length} 项）</Btn>}
              </div>
            </AiBanner>
            <ul className="scroll-hover min-h-0 flex-1 divide-y divide-line overflow-y-auto rounded-md bg-surface px-3">
              {rows.map((row) => (
                <li key={row.key} className="flex flex-wrap items-start gap-4 px-2 py-4">
                  <div className={`flex items-center gap-3 ${compact ? 'w-44' : 'w-60'}`}>
                    <Thumbnail row={row} />
                    <div className="min-w-0">
                      <h4 className="truncate text-[14px] font-semibold text-fg" title={row.name}>{row.name}</h4>
                      <div className="mt-1 flex items-center gap-2 text-[12px] text-fg-3">
                        {row.asset && KIND_NAME[row.asset.kind]}<TaskStatus row={row} />
                      </div>
                    </div>
                  </div>
                  <div className="min-w-64 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="w-16 shrink-0 font-semibold text-fg-2">已应用</span>
                      <SavedTags names={row.saved} applied={row.applied} />
                    </div>
                    <Suggestions row={row} onChoose={choose} />
                  </div>
                  <RecognitionButton row={row} start={start} disabled={!pool.length} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 gap-4 bg-bg px-6 py-3">
            <aside className={`@container flex min-h-0 shrink-0 flex-col overflow-hidden rounded-md bg-surface py-3 ${compact ? 'w-56' : 'w-64'}`}>
              <div className="shrink-0 px-3">
                {!batch && !draft && <MediaPreview row={first} />}
                {scopes.length > 1 ? <UnderlineTabs tabs={scopes.map((s) => SCOPE_NAME[s])} value={tab} onChange={(i) => { setTab(i); setGroup('all') }} />
                  : <h4 className="flex h-9 items-center px-3 text-[14px] font-semibold text-fg">{SCOPE_NAME[scopes[0]]}</h4>}
              </div>
              <div key={tab} className="scroll-hover mt-3 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
                {/* Measure against the sidebar, not the scrollport, to keep the scrollbar inside the right inset. */}
                <div className="ml-3 w-[calc(100cqw_-_1.5rem)] space-y-1">
                  {groupButton('all', '全部标签', groups.reduce((sum, g) => sum + g.tags.length, 0))}
                  {groups.map((g) => groupButton(g.id, g.name, g.tags.length))}
                </div>
              </div>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              {!batch && !draft && (
                <AiBanner busy={waiting}
                  title={<>{reviewing ? 'AI 推荐标签' : 'AI 智能打标'}{first.task && <TaskStatus row={first} />}</>}
                  description={<Suggestions row={first} onChoose={choose} single />}>
                  <RecognitionButton row={first} start={start} disabled={!pool.length} prominent />
                </AiBanner>
              )}
              <div key={`${tab}:${group}:${query}`} aria-label="标签库" className="scroll-hover min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain rounded-md bg-surface px-5 py-4">
                {visible.map((g) => <section key={g.id}>
                  <h4 className="mb-2.5 flex items-center gap-2 text-[14px] font-semibold text-fg">{g.name} <span className="num text-[12px] font-normal text-fg-3">{g.tags.length}</span></h4>
                  <div className="flex flex-wrap gap-2">
                    {g.tags.map((t) => <Choice key={t.id} name={t.name} checked={checked.includes(t.name)} onToggle={() => toggleName(t.name)} />)}
                  </div>
                </section>)}
                {!visible.length && <div className="flex min-h-36 flex-col items-center justify-center gap-2 text-[13px] text-fg-3"><Search size={20} />{query ? '未找到匹配的标签' : '暂无可用标签'}</div>}
              </div>
            </div>
          </div>
        )}
        <footer className="relative shrink-0 bg-surface px-6 shadow-[var(--shadow-card)]">
          {!aiMode && !!pool.length && (
            <section aria-label="标签变更" className="space-y-1 pt-3">
              {(() => {
                const visibleApplied = common.filter((name) => !removed.includes(name))
                if (!visibleApplied.length) return null
                return (
                  <TagRail label={batch ? '共同标签' : draft ? '已选择' : '已应用'} names={visibleApplied}>
                    <SavedTags names={visibleApplied} applied={batch ? [] : first.applied} onToggle={batch ? undefined : toggleName} />
                  </TagRail>
                )
              })()}
              <TagRail label={replace ? '替换为' : '待新增'} names={added} pending replace={replace}>
                {added.length ? added.map((name) => (
                  <button key={name} type="button" onClick={() => toggleName(name)} aria-label={`取消添加 ${name}`}
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2.5 font-medium text-accent transition-colors hover:bg-accent/20">
                    {!batch && first.selected.some((t) => t.name === name) && <Sparkles size={16} />}{name}<X size={16} />
                  </button>
                )) : <span className="text-fg-3">{batch ? `选择上方标签，统一${replace ? '覆盖' : '追加到'} ${rows.length} 项素材` : '在上方选择标签后，将显示在这里'}</span>}
              </TagRail>
            </section>
          )}
          <div className="flex flex-wrap items-center gap-3 py-3">
            <Btn v={batch && !aiMode && replace ? 'danger' : 'primary'} disabled={!canSave} onClick={requestSave}>{saveLabel}</Btn>
            <Btn v="ghost" onClick={close}>{waiting ? '后台运行' : reviewing ? '稍后确认' : '取消'}</Btn>
            <span aria-live="polite" className="text-[13px] text-fg-2">{summary}</span>
            {batch && !aiMode && replace && <span className="text-[12px] text-warning">覆盖会移除原有标签，包括各素材的独有标签</span>}
            {batch && !aiMode && <div className="ml-auto flex items-center gap-1 rounded-md bg-surface-2 p-1">
              {['追加标签', '覆盖原有标签'].map((label, i) => <button key={label} type="button" aria-pressed={Number(replace) === i} onClick={() => setReplace(!!i)}
                className={`h-8 rounded-sm px-3 text-[13px] ${Number(replace) === i ? `bg-surface-3 font-semibold shadow-[var(--shadow-1)] ${i ? 'text-warning' : 'text-accent'}` : 'text-fg-3 hover:text-fg'}`}>{label}</button>)}
            </div>}
          </div>
        </footer>
      </div>
      {warning && <ConfirmModal open tone="warning" title={warning.title} desc={warning.desc} confirm={warning.confirm} onClose={() => setWarning(null)} onConfirm={warning.action} />}
    </Drawer>
  )
}

function MediaPreview({ row }: { row: Row }) {
  const { asset, src } = row
  if (!asset?.file || (asset.kind !== 'video' && asset.kind !== 'audio')) return null
  return (
    <div className="mb-3 flex aspect-video items-center justify-center overflow-hidden rounded-md bg-surface-2">
      {asset.kind === 'video' ? (
        <video controls preload="metadata" src={asset.file} poster={src} className="size-full object-contain" />
      ) : (
        <audio controls preload="metadata" src={asset.file} className="w-full" />
      )}
    </div>
  )
}

function Thumbnail({ row }: { row: Row }) {
  if (row.asset) return <MiniThumb a={row.asset} />
  if (row.src) return <img alt="" className="size-10 rounded-sm object-cover" src={row.src} />
  return <TagIcon size={20} className="text-accent" />
}

function TaskStatus({ row }: { row: Row }) {
  switch (row.task?.status) {
    case 'running': return <Tag tone="accent">识别中</Tag>
    case 'queued': return <Tag tone="neutral">排队中</Tag>
    case 'pending': return <Tag tone="warning">待确认</Tag>
    case 'reviewed': return <Tag tone="success">{row.applied.length ? '已应用' : '已处理'}</Tag>
    default: return <Tag tone="neutral">未识别</Tag>
  }
}

function AiBanner({ busy, title, description, children }: {
  busy: boolean; title: ReactNode; description: ReactNode; children: ReactNode
}) {
  return (
    <section aria-label="AI 智能打标" className="scroll-hover flex max-h-[45%] shrink-0 items-center gap-4 overflow-y-auto rounded-md bg-accent-soft px-5 py-3 has-[[role=checkbox]]:py-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface text-accent shadow-[var(--shadow-1)]">
        {busy ? <Loader2 size={24} className="animate-spin" /> : <WandSparkles size={24} />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 self-start has-[[role=checkbox]]:gap-3" aria-live="polite">
        <h4 className="flex items-center gap-2 text-[16px] font-bold tracking-tight text-fg">{title}</h4>
        <div className="text-[13px] leading-5 text-fg-2">{description}</div>
      </div>
      {children}
    </section>
  )
}

function RecognitionButton({ row, start, disabled, prominent }: { row: Row; start: (rows: Row[], rerun: boolean) => void; disabled: boolean; prominent?: boolean }) {
  const busy = isBusy(row.task)
  return <AiNeedsTagsTip on={disabled}>
    <Btn v={prominent && row.task?.status !== 'pending' ? 'primary' : 'secondary'} s={prominent ? 'md' : 'sm'}
      className={prominent ? 'min-w-32' : ''} disabled={disabled || busy} onClick={() => start([row], !!row.task)}>
      {busy ? !prominent && <Loader2 size={16} className="animate-spin" /> : row.task ? <RefreshCw size={16} /> : <Sparkles size={prominent ? 20 : 16} />}
      {busy ? row.task?.status === 'queued' ? '排队中' : '识别中…' : row.task ? '重新识别' : prominent ? '开始识别' : 'AI 识别'}
    </Btn>
  </AiNeedsTagsTip>
}

function Choice({ name, checked, onToggle }: { name: string; checked: boolean; onToggle: () => void }) {
  return <button type="button" role="checkbox" aria-checked={checked} onClick={onToggle}
    className={`inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-[13px] font-medium transition-colors ${checked ? 'bg-accent text-white hover:opacity-90' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-accent'}`}>
    {checked && <CheckIcon size={16} />}{name}
  </button>
}

function Suggestions({ row, onChoose, single }: { row: Row; onChoose: (row: Row, t: TagItem) => void; single?: boolean }) {
  const { task, suggestions, selected } = row
  const all = selected.length === suggestions.length
  if (task?.status !== 'pending' || !suggestions.length) {
    if (!single && task?.status !== 'pending') return null
    return <p className="text-[13px] text-fg-2">{!task ? '根据素材内容推荐标签，确认保存后生效。' : isBusy(task) ? '正在分析素材，可关闭窗口，完成后会通知你。' : task.status === 'reviewed' ? '已保留上次确认结果。重新识别只会生成新建议。' : '暂无可新增的建议，确认后将保留原有标签。'}</p>
  }
  return <div className="flex flex-wrap items-center gap-2">
    {!single && <span className="w-16 shrink-0 text-[12px] font-semibold text-accent">AI 建议</span>}
    {suggestions.map((t) => <Choice key={t.id} name={t.name} checked={selected.includes(t)} onToggle={() => onChoose(row, t)} />)}
    <Btn v="ghost" s="sm" onClick={() => selectSuggestions(row.key, all ? [] : suggestions.map((t) => t.id))}>{all ? '取消全选' : '全选'}</Btn>
  </div>
}

function TagRail({ label, names, pending, replace, children }: {
  label: string; names: string[]; pending?: boolean; replace?: boolean; children: ReactNode
}) {
  const chips = useRef<HTMLDivElement>(null)
  const previous = useRef(names)
  useLayoutEffect(() => {
    // 只跟随新加入的标签，不在移除或手动浏览时重置滚动位置。
    if (pending && names.length > previous.current.length) {
      const index = names.findIndex((name) => !previous.current.includes(name))
      chips.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    previous.current = names
  }, [names, pending])
  return (
    <div className="flex items-center gap-4 text-[12px]">
      <h4 className={`flex w-24 shrink-0 items-center justify-between text-[13px] font-semibold ${replace ? 'text-warning' : pending ? 'text-accent' : 'text-fg-2'}`}>
        {label}
        <span className={`num min-w-6 rounded-sm px-1.5 text-center text-[12px] leading-5 ${replace ? 'bg-warning/10' : pending ? 'bg-accent-soft' : 'bg-surface-2'}`}>{names.length}</span>
      </h4>
      <ScrollArea axis="x" buttons className="h-8 min-w-0 flex-1">
        <div ref={chips} className="flex h-full w-max items-center gap-2 whitespace-nowrap [&>*]:scroll-mx-12">
          {children}
        </div>
      </ScrollArea>
    </div>
  )
}

function SavedTags({ names, applied, removed = [], onToggle }: {
  names: string[]; applied: string[]; removed?: string[]; onToggle?: (name: string) => void
}) {
  return <>
    {!names.length && <span className="text-fg-3">暂无标签</span>}
    {names.map((name) => {
      if (removed.includes(name)) return null
      const style = `inline-flex min-h-7 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-fg-2 ${onToggle ? 'transition-colors hover:bg-surface-3' : ''}`
      const content = <>{applied.includes(name) && <span className="inline-flex items-center gap-0.5 text-accent"><Sparkles size={16} />AI</span>}<span>{name}</span></>
      return onToggle ? <button type="button" key={name} className={style} onClick={() => onToggle(name)} aria-label={`移除 ${name}`}>
        {content}<X size={16} />
      </button> : <span key={name} className={style}>{content}</span>
    })}
  </>
}
