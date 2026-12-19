import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Breadcrumb, Btn, CalendarDays, CheckIcon, Clock, ConfirmModal, Drawer, Folder, History, Inbox, LayoutGrid, Loader2, Lock, Maximize, Monitor, Plus, RectangleHorizontal, RefreshCw, Ring, Search, Sparkles, Tag, TagIcon, TopBar, UnderlineTabs, X, notify, remind, toast } from '@/aurora-kit'
import { METRICS, SCOPE_NAME, UNGROUPED, activeConditionOf, scopeText, useTagScopes, useValidTagNames, evaluate, formatConditionRange, formatMetric, toneMeta, useTagState, type DataRule, type ManualScope, type SampleAsset } from '@/pages/profile/tagStore'
import { MiniThumb, mediaOf } from './AssetItem'
import InlineSearch from './InlineSearch'
import ManageTagsLink, { AiNeedsTagsTip, NoTagsState } from './ManageTagsLink'
import { KIND_NAME, ancestors, fmtDur, patchAsset, resOf, rootOf, useAssets, type Asset } from './store'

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
  const resolvedKey = taskKey ?? (asset ? `asset:${asset.id}` : '')
  const pendingConfirm = useIsAiTagPending(resolvedKey)
  // 过滤掉在标签管理中已被删除的标签，保证与标签管理实时同步
  // 当前空间可用的标签（个人空间只有个人标签），并过滤掉在标签管理中已被删除的标签
  const validNames = useValidTagNames()

  const raw = value ?? asset?.tags ?? []
  const tags = raw.filter((t) => validNames.has(t))
  const removeOne = (name: string) => {
    const next = tags.filter((t) => t !== name)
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
        {pendingConfirm ? <Sparkles size={16} /> : <Plus size={16} />}
        {pendingConfirm ? '确认标签' : '添加标签'}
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
  const { spaces } = useTagState()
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

/* =====================================================================
 * 2c. 后台异步 AI 打标签任务中心（支持退出后后台运行、消息通知与完成后点击「去确认」跳转至二级确认页）
 * ===================================================================== */
type AiRecItem = { name: string; scope: ManualScope; groupName: string }

/** 二级确认页所需的作品 / 素材详细信息快照 */
export type AiTaskSubject = {
  kind: 'asset' | 'work'
  id: string
  name: string
  mediaKind: Asset['kind']
  src?: string
  file?: string
  w?: number
  h?: number
  duration?: number
  format?: string
  desc?: string
  sourceName: string
  sourceSub: string
  createdAt: number
  updatedAt?: number
  badges: string[]
  existingTags: string[]
}

type AiTagTask = {
  key: string
  title: string
  status: 'running' | 'done'
  progress: number
  seed: number
  recommendations: AiRecItem[]
  selected: string[]
  applied?: boolean
  /** 用户在完成提醒中选择了「稍后处理」，卡片左上角展示「待确认标签」 */
  pendingConfirm?: boolean
  drawerOpen: boolean
  pickedSnapshot: string[]
  subject?: AiTaskSubject
  onSave: (tags: string[]) => void
  onCloseParent?: () => void
}

const AI_TASK_MS = 5200
const AI_TICK_MS = 260
const aiTasks = new Map<string, AiTagTask>()
const aiTimers = new Map<string, number>()
let reopenedTaskKey: string | null = null
const aiSubs = new Set<() => void>()
const emitAi = () => aiSubs.forEach((f) => f())

function useAiTasks() {
  return useSyncExternalStore(
    (f) => (aiSubs.add(f), () => void aiSubs.delete(f)),
    () => ({ tasks: aiTasks, reopenedKey: reopenedTaskKey }),
  )
}

let aiSnapshot = { tasks: aiTasks, reopenedKey: reopenedTaskKey }
function notifyAiChange() {
  aiSnapshot = { tasks: new Map(aiTasks), reopenedKey: reopenedTaskKey }
  emitAi()
}

function useAiTaskSnapshot() {
  return useSyncExternalStore(
    (f) => (aiSubs.add(f), () => void aiSubs.delete(f)),
    () => aiSnapshot,
  )
}

function buildRecommendations(
  targetKey: string,
  title: string,
  pool: AiRecItem[],
  seed: number,
): AiRecItem[] {
  if (!pool.length) return []
  const seedBase = [...`${targetKey}:${title}:${seed}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17)
  const scored = pool.map((item, idx) => {
    const matchBonus = title.includes(item.name) ? -400 : 0
    const h = (((seedBase ^ ((idx + 1) * 2654435761)) >>> 0) % 997) + matchBonus
    return { item, score: h }
  })
  scored.sort((a, b) => a.score - b.score)
  const seen = new Set<string>()
  const out: AiRecItem[] = []
  for (const { item } of scored) {
    if (seen.has(item.name)) continue
    seen.add(item.name)
    out.push(item)
    if (out.length >= 6) break
  }
  return out
}

function startAiTagTask({
  key,
  title,
  pool,
  pickedSnapshot,
  subject,
  onSave,
  onCloseParent,
}: {
  key: string
  title: string
  pool: AiRecItem[]
  pickedSnapshot: string[]
  subject?: AiTaskSubject
  onSave: (tags: string[]) => void
  onCloseParent?: () => void
}) {
  const prev = aiTasks.get(key)
  const seed = (prev?.seed ?? 0) + 1
  const recommendations = buildRecommendations(key, title, pool, seed)
  const startAt = Date.now()

  const task: AiTagTask = {
    key,
    title,
    status: 'running',
    progress: 5,
    seed,
    recommendations,
    selected: recommendations.map((r) => r.name),
    drawerOpen: true,
    pickedSnapshot,
    subject: subject ?? prev?.subject,
    onSave,
    onCloseParent: onCloseParent ?? prev?.onCloseParent,
  }
  aiTasks.set(key, task)
  window.clearInterval(aiTimers.get(key))

  const timer = window.setInterval(() => {
    const cur = aiTasks.get(key)
    if (!cur || cur.status !== 'running') {
      window.clearInterval(timer)
      aiTimers.delete(key)
      return
    }
    const elapsed = Date.now() - startAt
    const nextProgress = Math.min(99, Math.max(5, Math.round((elapsed / AI_TASK_MS) * 100)))
    if (elapsed < AI_TASK_MS) {
      aiTasks.set(key, { ...cur, progress: nextProgress })
      notifyAiChange()
      return
    }
    window.clearInterval(timer)
    aiTimers.delete(key)
    const finished: AiTagTask = { ...cur, status: 'done', progress: 100 }
    aiTasks.set(key, finished)
    notifyAiChange()

    if (finished.drawerOpen) {
      toast.success(`「${finished.title}」AI 打标签已完成，请确认推荐标签`)
    } else {
      void remind({
        title: `AI 已完成打标签`,
        desc: `「${finished.title}」已智能生成 ${finished.recommendations.length} 个推荐标签，点击「去确认」进入打标签确认页查看详情并挑选标签。`,
        confirm: '去确认',
        cancel: '稍后处理',
      }).then((ok) => {
        if (ok) {
          updateAiTask(key, { pendingConfirm: false })
          finished.onCloseParent?.()
          reopenedTaskKey = key
          notifyAiChange()
        } else {
          // 用户选择「稍后处理」：在素材库 / 我的作品卡片左上角显示「待确认标签」
          updateAiTask(key, { pendingConfirm: true })
        }
      })
    }
  }, AI_TICK_MS)

  aiTimers.set(key, timer)
  notifyAiChange()
}

function updateAiTask(key: string, patch: Partial<AiTagTask>) {
  const cur = aiTasks.get(key)
  if (!cur) return
  aiTasks.set(key, { ...cur, ...patch })
  notifyAiChange()
}

function clearAiTask(key: string) {
  window.clearInterval(aiTimers.get(key))
  aiTimers.delete(key)
  aiTasks.delete(key)
  if (reopenedTaskKey === key) reopenedTaskKey = null
  notifyAiChange()
}

function aiStageLabel(p: number) {
  if (p < 36) return '正在抽帧解析视频画面场景与视觉主体…'
  if (p < 72) return '正在识别音频口播、字幕语义与核心卖点…'
  return '正在比对标签库生成推荐结果…'
}

const pad2 = (n: number) => String(n).padStart(2, '0')
const fmtStamp = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const fmtRatio = (w = 0, h = 0) => {
  if (!w || !h) return '—'
  const g = gcd(w, h)
  const [x, y] = [w / g, h / g]
  return x <= 32 && y <= 32 ? `${x}:${y}` : (w / h).toFixed(2)
}

/** 是否有正在打开的二级 AI 打标签确认页 */
export function useHasAiTagReviewPage(): boolean {
  const { tasks, reopenedKey } = useAiTaskSnapshot()
  return Boolean(reopenedKey && tasks.has(reopenedKey))
}

/** 查询指定资产（`asset:${id}`）或作品（`work:${id}`）是否处于「稍后处理 · 待确认标签」状态 */
export function useIsAiTagPending(taskKey: string): boolean {
  const { tasks } = useAiTaskSnapshot()
  const t = tasks.get(taskKey)
  return Boolean(t && t.status === 'done' && t.pendingConfirm)
}

/** 点击卡片左上角「待确认标签」角标时，直接进入 AI 打标签确认二级页面 */
export function openAiTagReviewPage(taskKey: string) {
  const t = aiTasks.get(taskKey)
  if (!t) return
  t.onCloseParent?.()
  reopenedTaskKey = taskKey
  notifyAiChange()
}

/** 卡片左上角「待确认标签」角标（橙色背景 + 白色文字；卡片悬浮出现左上角复选框时自动右移避让，点击直接进入确认页） */
export function PendingAiTagBadge({ taskKey, shifted }: { taskKey: string; shifted?: boolean }) {
  const pending = useIsAiTagPending(taskKey)
  if (!pending) return null
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        openAiTagReviewPage(taskKey)
      }}
      title="AI 已完成打标签，点击前往确认"
      className={`absolute top-1 left-1 z-[2] inline-flex h-6 items-center rounded-xs bg-warning px-2 text-[12px] font-medium text-white shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)] hover:opacity-90 ${
        shifted ? 'translate-x-8' : 'group-hover/c:translate-x-8'
      }`}
    >
      待确认标签
    </button>
  )
}

/**
 * AI 打标签确认二级页面（用户从右上角「去确认」提醒进入）：
 * - 顶部：Breadcrumb 显示「返回上一页 / AI 打标签确认 · 任务名称」及右侧返回按钮
 * - 左侧：当前所打标签的作品或素材完整详细信息（画面预览、时间、来源、分辨率/时长/比例指标矩阵、描述、原有标签）
 * - 右侧：AI 推荐标签确认面板（支持勾选、一键应用推荐、不满意重新 AI 打标签） + 待保存标签汇总 + 公共/个人标签轻量平铺挑选
 */
export function AiTagReviewPage({ fromLabel }: { fromLabel: string }) {
  const { spaces } = useTagState()
  const { tasks, reopenedKey } = useAiTaskSnapshot()
  const task = reopenedKey ? tasks.get(reopenedKey) : undefined
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [confirmingLeave, setConfirmingLeave] = useState(false)

  useEffect(() => {
    setGroupFilter('all')
  }, [tab])

  // 当前空间可用的标签范围：个人空间只有个人标签；企业空间为公共标签 + 个人标签
  const scopes = useTagScopes()
  // 当前空间没有任何可用标签（如全部被删除）：显示暂无标签，AI 打标签不可用
  const noTags = scopes.every((sc) => !spaces[sc].tags.length)
  const allPool = useMemo(() => {
    const list: AiRecItem[] = []
    ;scopes.forEach((sc) => {
      const sp = spaces[sc]
      const gMap = new Map(sp.groups.map((g) => [g.id, g.name]))
      sp.tags.forEach((t) => {
        list.push({ name: t.name, scope: sc, groupName: t.groupId === UNGROUPED ? '未分组' : (gMap.get(t.groupId) ?? '未分组') })
      })
    })
    return list
  }, [spaces, scopes])

  if (!task) return null

  const aiRunning = task.status === 'running'
  const aiDone = task.status === 'done'
  const picked = task.pickedSnapshot
  const aiRecommendations = task.recommendations
  const aiSelected = task.selected
  const allAiChecked = aiRecommendations.length > 0 && aiRecommendations.every((r) => aiSelected.includes(r.name))
  const subj = task.subject

  const scope: ManualScope = scopes[Math.min(tab, scopes.length - 1)]
  const space = spaces[scope]
  const kw = query.trim().toLowerCase()

  const counts = new Map<string, number>()
  for (const t of space.tags) counts.set(t.groupId, (counts.get(t.groupId) ?? 0) + 1)
  const ungroupedCount = counts.get(UNGROUPED) ?? 0

  const order = groupFilter === 'all' ? [...space.groups.map((g) => g.id), UNGROUPED] : [groupFilter]
  const visibleTags = order.flatMap((gid) =>
    space.tags.filter((t) => t.groupId === gid && (!kw || t.name.toLowerCase().includes(kw))),
  )

  const goBack = () => {
    if (aiRunning) {
      updateAiTask(task.key, { drawerOpen: false })
      notify({
        tone: 'loading',
        title: `AI 正在为「${task.title}」打标签`,
        desc: '已切回后台继续运行，完成后将再次提醒您确认。',
        time: '后台运行中',
      })
      reopenedTaskKey = null
      notifyAiChange()
      return
    }
    // AI 已完成打标签但用户尚未确认应用，点击返回时弹出二次确认弹窗
    setConfirmingLeave(true)
  }

  const confirmLeaveToPending = () => {
    updateAiTask(task.key, { pendingConfirm: true, drawerOpen: false })
    setConfirmingLeave(false)
    reopenedTaskKey = null
    notifyAiChange()
  }

  const setPicked = (next: string[]) => {
    updateAiTask(task.key, { pickedSnapshot: next })
  }

  const toggleManualTag = (name: string) => {
    if (aiRunning) return
    const next = picked.includes(name) ? picked.filter((x) => x !== name) : [...picked, name]
    setPicked(next)
  }

  const toggleAiRec = (name: string) => {
    if (!aiDone) return
    const next = aiSelected.includes(name) ? aiSelected.filter((x) => x !== name) : [...aiSelected, name]
    updateAiTask(task.key, { selected: next })
  }

  const applyAiRecs = () => {
    if (!aiDone) return
    if (!aiSelected.length) return void toast.warning('请先勾选需要应用的 AI 推荐标签')
    const added = aiSelected.filter((n) => !picked.includes(n))
    const nextPicked = [...new Set([...picked, ...aiSelected])]
    updateAiTask(task.key, { pickedSnapshot: nextPicked, applied: true })
    toast.success(added.length ? `已将 ${added.length} 个 AI 推荐标签加入待保存列表` : '所选 AI 推荐标签已在待保存列表中')
  }

  const rerunAi = () => {
    startAiTagTask({
      key: task.key,
      title: task.title,
      pool: allPool,
      pickedSnapshot: picked,
      subject: task.subject,
      onSave: task.onSave,
      onCloseParent: task.onCloseParent,
    })
    toast.info('已重新启动 AI 打标签，请稍候…')
  }

  const saveAndReturn = () => {
    if (aiRunning) return
    // 若用户尚未点击「加入待保存」但勾选了 AI 推荐且未手动关闭推荐面板，自动合并或直接保存当前已选
    const finalTags = !task.applied && aiSelected.length > 0 && picked.length === (subj?.existingTags.length ?? 0)
      ? [...new Set([...picked, ...aiSelected])]
      : picked
    task.onSave(finalTags)
    clearAiTask(task.key)
    reopenedTaskKey = null
    notifyAiChange()
  }

  return (
    <div className="anim-fade-up flex min-w-0 flex-col gap-4 pb-8" style={{ gridColumn: '1 / -1' }}>
      <TopBar
        left={
          <Breadcrumb
            path={[fromLabel, 'AI 打标签确认']}
            onGo={(d) => d === 0 && goBack()}
          />
        }
        right={
          <div className="flex items-center gap-2">
            <Btn v="primary" s="sm" disabled={aiRunning} onClick={saveAndReturn}>
              确认应用并返回
            </Btn>
          </div>
        }
      />

      <div className="flex min-w-0 items-start gap-5">
        {/* 左侧：当前所打标签的作品 / 素材详细信息面板 */}
        <aside className="flex w-96 shrink-0 flex-col gap-4 rounded-lg bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold tracking-[-0.01em] text-fg">
              {subj?.kind === 'work' ? '作品详细信息' : '素材详细信息'}
            </span>
            <Tag tone="accent">{subj?.sourceName ?? '视频素材'}</Tag>
          </div>

          {/* 媒体预览区 */}
          <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-md bg-surface-2">
            {subj?.file && subj.mediaKind === 'video' ? (
              <video
                src={subj.file}
                poster={subj.src}
                controls
                className="size-full object-contain"
              />
            ) : subj?.src ? (
              <img
                src={subj.src.replace('w=360&h=640', 'w=900&h=1600').replace('w=640', 'w=1200')}
                alt={task.title}
                className="size-full object-contain"
              />
            ) : (
              <div className="flex size-32 items-center justify-center">
                {subj ? (
                  mediaOf({
                    id: subj.id,
                    root: 'material',
                    parent: null,
                    kind: subj.mediaKind,
                    name: subj.name,
                    createdAt: subj.createdAt,
                  })
                ) : (
                  <Sparkles size={32} className="text-accent" />
                )}
              </div>
            )}
          </div>

          {/* 标题与创建时间 */}
          <div>
            <h2 className="text-[17px] leading-snug font-bold tracking-[-0.015em] break-all text-fg">
              {subj?.name ?? task.title}
            </h2>
            {subj && (
              <ul className="mt-2 space-y-1">
                <li className="num flex items-center gap-1.5 text-[12px] text-fg-3">
                  <CalendarDays size={16} className="shrink-0" />
                  <span>创建于 {fmtStamp(subj.createdAt)}</span>
                </li>
                {subj.updatedAt && subj.updatedAt !== subj.createdAt && (
                  <li className="num flex items-center gap-1.5 text-[12px] text-fg-3">
                    <History size={16} className="shrink-0" />
                    <span>更新于 {fmtStamp(subj.updatedAt)}</span>
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* 来源卡片 */}
          {subj && (
            <div className="flex items-center gap-3 rounded-md bg-surface-2 p-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <TagIcon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-fg">{subj.sourceName}</div>
                <div className="mt-0.5 truncate text-[12px] text-fg-3">{subj.sourceSub}</div>
              </div>
            </div>
          )}

          {/* 核心参数 2×2 矩阵 */}
          {subj && (subj.w || subj.duration !== undefined) && (
            <div className="grid grid-cols-2 gap-2">
              {subj.w && subj.h && (
                <>
                  <div className="rounded-md bg-surface-2 p-3">
                    <div className="flex items-center gap-1.5 text-[12px] text-fg-3">
                      <Monitor size={16} />
                      <span>清晰度</span>
                    </div>
                    <div className="num mt-1 text-[16px] font-bold text-fg">{resOf(subj.w, subj.h)}</div>
                  </div>
                  <div className="rounded-md bg-surface-2 p-3">
                    <div className="flex items-center gap-1.5 text-[12px] text-fg-3">
                      <Maximize size={16} />
                      <span>分辨率</span>
                    </div>
                    <div className="num mt-1 text-[16px] font-bold text-fg">
                      {subj.w}×{subj.h}
                    </div>
                  </div>
                </>
              )}
              {subj.duration !== undefined && (
                <div className="rounded-md bg-surface-2 p-3">
                  <div className="flex items-center gap-1.5 text-[12px] text-fg-3">
                    <Clock size={16} />
                    <span>时长</span>
                  </div>
                  <div className="num mt-1 text-[16px] font-bold text-fg">{fmtDur(subj.duration)}</div>
                </div>
              )}
              {subj.w && subj.h && (
                <div className="rounded-md bg-surface-2 p-3">
                  <div className="flex items-center gap-1.5 text-[12px] text-fg-3">
                    <RectangleHorizontal size={16} />
                    <span>宽高比例</span>
                  </div>
                  <div className="num mt-1 text-[16px] font-bold text-fg">{fmtRatio(subj.w, subj.h)}</div>
                </div>
              )}
            </div>
          )}

          {/* 属性标识与描述 */}
          {subj && subj.badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {subj.badges.map((b) => (
                <span key={b} className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-[12px] text-fg-2">
                  {b}
                </span>
              ))}
            </div>
          )}

          {subj?.desc && (
            <div className="border-t border-line pt-3">
              <div className="mb-1.5 text-[12px] font-semibold text-fg-3">描述</div>
              <p className="text-[13px] leading-relaxed text-fg-2">{subj.desc}</p>
            </div>
          )}

          <div className="border-t border-line pt-3">
            <div className="mb-2 flex items-center justify-between text-[12px]">
              <span className="font-semibold text-fg-3">当前已绑标签</span>
              <span className="num text-fg-3">{subj?.existingTags.length ?? 0} 个</span>
            </div>
            {subj?.existingTags.length ? (
              <div className="flex flex-wrap gap-1.5">
                {subj.existingTags.map((t) => (
                  <span key={t} className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-[12px] text-fg-2">
                    {t}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[12px] text-fg-3">暂未绑定标签</span>
            )}
          </div>
        </aside>

        {/* 右侧：任务名称 + AI 推荐标签确认 + 公共/个人标签手动挑选工作台 */}
        <section className="flex min-w-0 flex-1 flex-col gap-4 rounded-lg bg-surface p-5">
          {/* 任务信息头 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-sm bg-accent-soft text-accent">
                <Sparkles size={16} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-bold text-fg">AI 打标签任务：{task.title}</h3>
                  <span className="num rounded-xs bg-surface-2 px-2 py-0.5 text-[11px] text-fg-3">
                    第 {task.seed} 轮生成
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-fg-3">
                  请确认要应用的 AI 推荐标签，或从下方{scopeText(scopes)}中手动挑选补充；不满意可随时重新触发 AI 打标签
                </p>
              </div>
            </div>
            <AiNeedsTagsTip on={noTags}>
              <Btn v="secondary" s="sm" disabled={aiRunning || noTags} onClick={rerunAi}>
                <RefreshCw size={16} className={aiRunning ? 'animate-spin' : ''} />
                {aiRunning ? 'AI 打标签中…' : '不满意，重新 AI 打标签'}
              </Btn>
            </AiNeedsTagsTip>
          </div>

          {/* AI 重新打标签进行中工作面板 */}
          {aiRunning ? (
            <div className="anim-fade-up rounded-lg border border-accent/40 bg-accent-soft p-5">
              <div className="flex flex-wrap items-center gap-5">
                <div className="relative grid size-14 shrink-0 place-items-center">
                  <Ring size={44} stroke={3.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sparkles size={16} className="text-accent" />
                    <h4 className="text-[15px] font-bold text-fg">
                      AI 正在重新为「{task.title}」打标签，请稍候…
                    </h4>
                  </div>
                  <p className="mt-1.5 text-[13px] font-medium text-accent">{aiStageLabel(task.progress)}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-fg-2">
                    分析期间下方{scopeText(scopes)}暂不支持手动选择；您可以点击右侧「后台运行」先返回「{fromLabel}」继续之前的任务，完成后将再次提醒您确认。
                  </p>
                </div>
                <Btn v="primary" s="sm" onClick={goBack}>
                  后台运行
                </Btn>
              </div>
            </div>
          ) : (
            /* AI 已完成推荐标签面板 */
            <div className="anim-fade-up rounded-lg border border-accent/40 bg-accent-soft p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/20 pb-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-accent">
                  <Sparkles size={16} />
                  <span>AI 推荐标签（共 {aiRecommendations.length} 个，勾选后点击「加入待保存标签」）</span>
                </div>
                <div className="flex items-center gap-2">
                  <Btn
                    v="secondary"
                    s="sm"
                    onClick={() =>
                      updateAiTask(task.key, {
                        selected: allAiChecked ? [] : aiRecommendations.map((r) => r.name),
                      })
                    }
                  >
                    {allAiChecked ? '取消全选' : '全选推荐'}
                  </Btn>
                  <Btn v="primary" s="sm" disabled={aiSelected.length === 0} onClick={applyAiRecs}>
                    应用选中标签{aiSelected.length > 0 ? `（${aiSelected.length}）` : ''}
                  </Btn>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {aiRecommendations.map((r) => {
                  const checked = aiSelected.includes(r.name)
                  const inPicked = picked.includes(r.name)
                  return (
                    <button
                      key={r.name}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleAiRec(r.name)}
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
                        {inPicked ? ' · 已加入' : ''}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* 待保存标签汇总条 */}
          <div
            inert={aiRunning}
            className={`flex flex-wrap items-center gap-2 rounded-md bg-surface-2 px-4 py-3 transition-opacity ${
              aiRunning ? 'pointer-events-none opacity-45 select-none' : ''
            }`}
          >
            <span className="shrink-0 text-[12px] font-semibold text-fg-3">
              待保存标签 <span className="num text-accent">{picked.length}</span>：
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
                        onClick={() => toggleManualTag(t)}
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
              <span className="text-[12px] text-fg-3">
                暂未选择标签，可将上方 AI 推荐标签加入，或在下方标签库中手动点击挑选
              </span>
            )}
            {aiRunning && (
              <span className="ml-auto inline-flex items-center gap-1 text-[12px] text-fg-3">
                <Lock size={16} />
                AI 打标签期间暂不可手动选择标签
              </span>
            )}
          </div>

          {/* 手动挑选标签库（公共标签 / 个人标签，轻量左右平铺结构） */}
          <div
            inert={aiRunning}
            className={`flex min-h-[280px] flex-1 flex-col rounded-md border border-line p-4 transition-opacity ${
              aiRunning ? 'pointer-events-none opacity-45 select-none' : ''
            }`}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
              <UnderlineTabs
                tabs={scopes.map((sc) => `${SCOPE_NAME[sc]} ${spaces[sc].tags.length}`)}
                value={tab}
                onChange={setTab}
              />
              <div className="flex items-center gap-2">
                <InlineSearch value={query} onChange={setQuery} placeholder="搜索标签" />
                <ManageTagsLink />
              </div>
            </div>

            {noTags ? (
              <NoTagsState className="min-h-0 flex-1" />
            ) : (
            <div className="mt-3 flex min-h-0 flex-1 gap-4">
              <aside className="flex w-48 shrink-0 flex-col border-r border-line pr-3">
                <button
                  type="button"
                  onClick={() => setGroupFilter('all')}
                  className={`flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-left text-[13px] transition-colors ${
                    groupFilter === 'all' ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                  }`}
                >
                  <LayoutGrid size={16} className={groupFilter === 'all' ? 'text-accent' : 'text-fg-3'} />
                  <span className="flex-1 truncate">全部标签</span>
                  <span className={`num text-[12px] ${groupFilter === 'all' ? 'text-accent' : 'text-fg-3'}`}>{space.tags.length}</span>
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

              <div className="scroll-hover min-h-0 flex-1 overflow-y-auto pr-1">
                {visibleTags.length === 0 ? (
                  <div className="flex h-full min-h-36 flex-col items-center justify-center gap-2 text-fg-3">
                    <Search size={20} />
                    <span className="text-[13px]">{kw ? `没有找到包含「${query.trim()}」的标签` : '当前分组暂无可用标签'}</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap content-start items-start gap-2">
                    {visibleTags.map((t) => {
                      const on = picked.includes(t.name)
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => toggleManualTag(t.name)}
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
            )}
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmingLeave}
        onClose={() => setConfirmingLeave(false)}
        tone="warning"
        title="还没有确认标签，确定要返回吗？"
        desc={`返回后「${task.title}」将进入稍后处理状态，项目卡片左上角会显示「待确认标签」，您也可以在详细信息弹窗中点击「确认标签」继续处理。`}
        confirm="确认返回"
        cancel="继续确认"
        onConfirm={confirmLeaveToPending}
      />
    </div>
  )
}
void useAiTasks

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
  enableAi,
  subject,
  taskKeyOverride,
  open,
  onClose,
  onCloseParent,
  onDone,
}: {
  asset?: Asset | null
  assets?: Asset[] | null
  /** 受控模式（新建商品 / 新建数字人 / 上传素材） */
  value?: string[]
  onChange?: (tags: string[]) => void
  title?: string
  /** 受控模式下是否允许 AI 打标签（如「我的作品」详情添加标签与素材库保持一致） */
  enableAi?: boolean
  /** 供后台「去确认」二级页面展示的作品/素材详情快照 */
  subject?: AiTaskSubject
  /** 从全局「去确认」通知重新唤起时复用原任务 key */
  taskKeyOverride?: string
  open: boolean
  onClose: () => void
  /** 当用户点击后台完成提醒的「去确认」跳转二级页时，一并关闭底层详情弹窗 */
  onCloseParent?: () => void
  onDone?: () => void
}) {
  const { spaces } = useTagState()
  const { items: allAssets } = useAssets()
  const { tasks } = useAiTaskSnapshot()
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])

  const targets = useMemo(() => (assets?.length ? assets : asset ? [asset] : []), [assets, asset])
  const primary = targets[0] ?? null
  const controlled = value !== undefined && !!onChange
  const allowAi = !controlled || !!enableAi
  const targetKey =
    taskKeyOverride ??
    (subject
      ? `${subject.kind}:${subject.id}`
      : !controlled && targets.length === 1 && primary
        ? `asset:${primary.id}`
        : controlled
          ? `draft:${title ?? ''}`
          : targets.map((t) => t.id).join(','))
  const displayTitle = controlled ? title || '新建资产' : targets.length > 1 ? `已选 ${targets.length} 个资产` : (primary?.name ?? '资产')
  const aiTask = allowAi ? tasks.get(targetKey) : undefined
  const aiRunning = aiTask?.status === 'running'
  const aiDone = aiTask?.status === 'done'

  // 当前空间可用的标签范围：个人空间只有个人标签；企业空间为公共标签 + 个人标签
  const scopes = useTagScopes()
  // 当前空间没有任何可用标签（如全部被删除）：显示暂无标签，AI 打标签不可用
  const noTags = scopes.every((sc) => !spaces[sc].tags.length)
  const scope: ManualScope = scopes[Math.min(tab, scopes.length - 1)]
  const space = spaces[scope]

  // 有效标签集合（与标签管理同步）
  const allPool = useMemo(() => {
    const list: { name: string; scope: ManualScope; groupName: string }[] = []
    ;scopes.forEach((sc) => {
      const sp = spaces[sc]
      const gMap = new Map(sp.groups.map((g) => [g.id, g.name]))
      sp.tags.forEach((t) => {
        list.push({ name: t.name, scope: sc, groupName: t.groupId === UNGROUPED ? '未分组' : (gMap.get(t.groupId) ?? '未分组') })
      })
    })
    return list
  }, [spaces, scopes])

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
    if (!taskKeyOverride && reopenedTaskKey === targetKey) {
      reopenedTaskKey = null
    }
    const existing = aiTasks.get(targetKey)
    setPicked(existing ? existing.pickedSnapshot : initialCommon)
    setTab(0)
    setGroupFilter('all')
    setQuery('')
    if (existing) {
      updateAiTask(targetKey, { drawerOpen: true })
    }
  }, [open, targetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setGroupFilter('all')
  }, [tab])

  if (!controlled && !primary) return null

  const commitTagsToStore = (nextTags: string[]) => {
    if (controlled) {
      onChange(nextTags)
      if (enableAi && title) toast.success(`已保存「${title}」的标签`)
      else toast.success(nextTags.length ? `已添加 ${nextTags.length} 个标签` : '已清空标签')
      return
    }
    if (targets.length === 1 && primary) {
      patchAsset(primary.id, { tags: nextTags })
      toast.success(`已保存「${primary.name}」的标签`)
    } else {
      const removed = new Set(initialCommon.filter((t) => !nextTags.includes(t)))
      targets.forEach((a) => {
        const kept = (a.tags ?? []).filter((t) => !removed.has(t))
        patchAsset(a.id, { tags: [...new Set([...kept, ...nextTags])] })
      })
      toast.success(`已为 ${targets.length} 个资产更新标签`)
    }
  }

  const triggerAiTagging = (isRetry = false) => {
    const resolvedSubject: AiTaskSubject | undefined =
      subject ??
      (primary
        ? {
            kind: 'asset',
            id: primary.id,
            name: primary.name,
            mediaKind: primary.kind,
            src: primary.src,
            file: primary.file,
            w: primary.w,
            h: primary.h,
            duration: primary.duration,
            format: primary.format,
            desc: primary.desc,
            sourceName: rootOf(primary.root).name,
            sourceSub: ancestors(allAssets, primary.parent).map((x) => x.name).join(' / ') || '根目录',
            createdAt: primary.createdAt,
            updatedAt: primary.updatedAt,
            badges: [
              KIND_NAME[primary.kind],
              primary.format,
              ...(primary.kind === 'video' && primary.speech !== undefined ? [primary.speech ? '有口播' : '无口播'] : []),
              ...(primary.kind === 'video' ? [primary.analyzed ? '已拆解' : '未拆解'] : []),
            ].filter((x): x is string => !!x),
            existingTags: primary.tags ?? [],
          }
        : undefined)
    startAiTagTask({
      key: targetKey,
      title: displayTitle,
      pool: allPool,
      pickedSnapshot: picked,
      subject: resolvedSubject,
      onSave: commitTagsToStore,
      onCloseParent,
    })
    if (isRetry) toast.info('已重新启动 AI 打标签，请稍候…')
  }

  const handleClose = () => {
    const cur = aiTasks.get(targetKey)
    if (cur && cur.status === 'running') {
      updateAiTask(targetKey, { drawerOpen: false, pickedSnapshot: picked })
      notify({
        tone: 'loading',
        title: `AI 正在为「${displayTitle}」打标签`,
        desc: '视频素材智能分析耗时较长，正在后台持续运行，请耐心等待，完成后将提醒您去确认。',
        time: '后台运行中',
      })
    } else if (cur && cur.status === 'done') {
      // 尚未点击底部「确认应用」即关闭抽屉：保持稍后处理（待确认标签）状态
      updateAiTask(targetKey, { drawerOpen: false, pickedSnapshot: picked, pendingConfirm: true })
    }
    onClose()
  }

  const toggleTag = (name: string) => {
    if (aiRunning) return
    setPicked((prev) => {
      const next = prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
      if (aiTasks.has(targetKey)) updateAiTask(targetKey, { pickedSnapshot: next })
      return next
    })
  }

  const toggleAiTag = (name: string) => {
    if (!aiTask || aiTask.status !== 'done') return
    const next = aiTask.selected.includes(name)
      ? aiTask.selected.filter((x) => x !== name)
      : [...aiTask.selected, name]
    updateAiTask(targetKey, { selected: next })
  }

  const applyAiSelected = () => {
    if (!aiTask || aiTask.status !== 'done') return
    const aiSelected = aiTask.selected
    if (!aiSelected.length) return void toast.warning('请先勾选需要应用的 AI 推荐标签')
    const added = aiSelected.filter((n) => !picked.includes(n))
    const nextPicked = [...new Set([...picked, ...aiSelected])]
    setPicked(nextPicked)
    updateAiTask(targetKey, { pickedSnapshot: nextPicked, applied: true, pendingConfirm: false })
    toast.success(added.length ? `已添加 ${added.length} 个 AI 推荐标签` : '所选 AI 推荐标签已在已选列表中')
  }

  const save = () => {
    if (aiRunning) return
    commitTagsToStore(picked)
    clearAiTask(targetKey)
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

  const aiRecommendations = aiTask?.recommendations ?? []
  const aiSelected = aiTask?.selected ?? []
  const allAiChecked = aiRecommendations.length > 0 && aiRecommendations.every((r) => aiSelected.includes(r.name))

  return (
    <Drawer open={open} onClose={handleClose} side="bottom" label="添加标签">
      <div className="flex h-[68vh] min-h-0 flex-col">
        {/* 顶部栏：标题 + 公共 / 个人标签切换 + 搜索 + AI 打标签 + 关闭 */}
        <header className="flex shrink-0 items-center gap-6 border-b border-line px-6 pb-3">
          <div className="flex items-center gap-2">
            <TagIcon size={16} className="text-accent" />
            <h3 className="text-[16px] font-bold tracking-[-0.015em] text-fg">添加标签</h3>
            <span className="max-w-48 truncate rounded-xs bg-surface-2 px-2 py-0.5 text-[12px] text-fg-2">
              {displayTitle}
            </span>
            {aiRunning && <Tag tone="accent">AI 打标签进行中</Tag>}
          </div>
          {/* 公共 / 个人标签切换：仅企业空间显示（个人空间只有个人标签，不显示选项卡） */}
          {scopes.length > 1 && (
            <div className={aiRunning ? 'pointer-events-none opacity-45 select-none' : ''}>
              <UnderlineTabs
                tabs={scopes.map((sc) => `${SCOPE_NAME[sc]} ${spaces[sc].tags.length}`)}
                value={tab}
                onChange={setTab}
              />
            </div>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <div className={aiRunning ? 'pointer-events-none opacity-45 select-none' : ''}>
              <InlineSearch value={query} onChange={setQuery} placeholder="搜索标签" />
            </div>
            <ManageTagsLink confirmLeave={controlled && !subject} />
            {allowAi && (
              <AiNeedsTagsTip on={noTags}>
                <Btn
                  v="primary"
                  className="!h-9"
                  disabled={aiRunning || noTags}
                  onClick={() => triggerAiTagging(!!aiDone)}
                >
                  {aiRunning ? <Loader2 size={16} className="animate-spin" /> : aiDone ? <RefreshCw size={16} /> : <Sparkles size={16} />}
                  {aiRunning ? 'AI 打标签中…' : aiDone ? '重新 AI 打标签' : 'AI 打标签'}
                </Btn>
              </AiNeedsTagsTip>
            )}
            <span className="mx-1 h-5 w-px bg-line-2" />
            <Btn v="ghost" s="sm" aria-label="关闭" onClick={handleClose} className="w-8 !px-0">
              <X size={16} />
            </Btn>
          </div>
        </header>

        {/* 主体区：左侧分组导航 + 右侧 AI 推荐与分组标签列表 */}
        {/* 当前空间没有可用标签：显示暂无标签空状态（去创建 + AI 打标签前置说明） */}
        {noTags ? (
          <NoTagsState ai={allowAi} confirmLeave={controlled && !subject} className="min-h-0 flex-1" />
        ) : (
        <div className="flex min-h-0 flex-1">
          {/* 左侧：标签组快速筛选 */}
          <aside
            inert={aiRunning}
            className={`flex w-60 shrink-0 flex-col border-r border-line p-4 transition-opacity ${
              aiRunning ? 'pointer-events-none opacity-45 select-none' : ''
            }`}
          >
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
            {/* AI 正在打标签工作面板：提示用户等待，支持随时退出到后台运行 */}
            {allowAi && aiRunning && aiTask && (
              <section
                aria-label="AI 打标签工作面板"
                className="anim-fade-up rounded-lg border border-accent/40 bg-accent-soft p-5"
              >
                <div className="flex flex-wrap items-center gap-5">
                  <div className="relative grid size-14 shrink-0 place-items-center">
                    <Ring size={44} stroke={3.5} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Sparkles size={16} className="text-accent" />
                      <h4 className="text-[15px] font-bold text-fg">
                        AI 正在为「{displayTitle}」智能打标签，请稍候…
                      </h4>
                    </div>
                    <p className="mt-1.5 text-[13px] font-medium text-accent">
                      {aiStageLabel(aiTask.progress)}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-fg-2">
                      视频素材 AI 深度解析较慢，需要一定等待时间。分析期间{scopeText(scopes)}暂不支持手动选择；您可以随时退出当前窗口去处理其他工作，后台完成后将弹窗提醒您去确认。
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <Btn v="primary" s="sm" onClick={handleClose}>
                      后台运行
                    </Btn>
                  </div>
                </div>
              </section>
            )}

            {/* AI 打标签完成确认面板：支持手动勾选/取消是否应用，不满意可重新 AI 打标签 */}
            {allowAi && aiDone && aiTask && !aiTask.applied && (
              <section aria-label="AI 推荐标签" className="anim-fade-up rounded-lg border border-accent/40 bg-accent-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/20 pb-3">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-accent">
                    <Sparkles size={16} />
                    <span>AI 已完成打标签（请确认勾选需要应用的标签，也可在下方手动补充标签）</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Btn
                      v="secondary"
                      s="sm"
                      onClick={() =>
                        updateAiTask(targetKey, {
                          selected: allAiChecked ? [] : aiRecommendations.map((r) => r.name),
                        })
                      }
                    >
                      {allAiChecked ? '取消全选' : '全选'}
                    </Btn>
                    <Btn v="secondary" s="sm" onClick={() => triggerAiTagging(true)}>
                      <RefreshCw size={16} />
                      不满意，重新 AI 打标签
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
                          {already ? ' · 已在已选列表' : ''}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-fg-3">
                    提示：点击「应用选中推荐标签」会将勾选标签加入下方已选列表，您还可继续手动选择{scopeText(scopes)}。
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <Btn v="ghost" s="sm" onClick={() => clearAiTask(targetKey)}>
                      不应用推荐
                    </Btn>
                    <Btn v="primary" s="sm" disabled={aiSelected.length === 0} onClick={applyAiSelected}>
                      应用选中推荐标签{aiSelected.length > 0 ? `（${aiSelected.length}）` : ''}
                    </Btn>
                  </div>
                </div>
              </section>
            )}

            {/* 已应用 AI 推荐后的轻量提示条：支持随时重新触发 AI 打标签 */}
            {allowAi && aiDone && aiTask?.applied && (
              <div className="anim-fade-up flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent/30 bg-accent-soft px-4 py-2.5">
                <div className="flex items-center gap-2 text-[12px] text-fg-2">
                  <Sparkles size={16} className="text-accent" />
                  <span>已将 AI 推荐标签加入「当前已选」，您可继续在下方手动增删标签，或点击底部「确认应用」保存。</span>
                </div>
                <div className="flex items-center gap-2">
                  <Btn v="ghost" s="sm" onClick={() => updateAiTask(targetKey, { applied: false })}>
                    查看推荐明细
                  </Btn>
                  <Btn v="secondary" s="sm" onClick={() => triggerAiTagging(true)}>
                    <RefreshCw size={16} />
                    不满意，重新 AI 打标签
                  </Btn>
                </div>
              </div>
            )}

            {/* 已选标签实时预览条（AI 运行中禁用手动修改） */}
            <div
              inert={aiRunning}
              className={`flex flex-wrap items-center gap-2 rounded-md bg-surface-2 px-4 py-2.5 transition-opacity ${
                aiRunning ? 'pointer-events-none opacity-50 select-none' : ''
              }`}
            >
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
                    onClick={() => {
                      setPicked([])
                      if (aiTasks.has(targetKey)) updateAiTask(targetKey, { pickedSnapshot: [] })
                    }}
                    className="shrink-0 text-[12px] text-fg-3 transition-colors hover:text-danger"
                  >
                    清空已选
                  </button>
                </>
              ) : (
                <span className="text-[12px] text-fg-3">
                  {allowAi ? '暂未选择标签，点击下方标签或使用「AI 打标签」快速添加' : '暂未选择标签，点击下方标签快速添加'}
                </span>
              )}
              {aiRunning && (
                <span className="ml-auto inline-flex items-center gap-1 text-[12px] text-fg-3">
                  <Lock size={16} />
                  AI 打标签期间暂不可手动选择标签
                </span>
              )}
            </div>

            {/* 分组标签列表（AI 运行期间禁止手动选择） */}
            <div
              inert={aiRunning}
              className={`transition-opacity ${aiRunning ? 'pointer-events-none opacity-45 select-none' : ''}`}
            >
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
            </div>
          </main>
        </div>
        )}

        {/* 底部固定操作栏 */}
        <footer className="flex shrink-0 flex-wrap items-center justify-start gap-x-4 gap-y-2 border-t border-line px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <Btn v="primary" disabled={aiRunning} onClick={save}>
              确认应用
            </Btn>
            <Btn v="ghost" onClick={handleClose}>
              {aiRunning ? '后台运行并退出' : '取消'}
            </Btn>
          </div>
          <span className="ml-auto min-w-0 text-sm text-fg-2">
            {aiRunning ? (
              'AI 正在打标签中，可点击「后台运行并退出」先去处理其他事务。'
            ) : (
              <>
                已选 <span className="num font-semibold text-fg">{picked.length}</span> 个标签（确认后将同步展示在详情与卡片中）
              </>
            )}
          </span>
        </footer>
      </div>
    </Drawer>
  )
}

/* =====================================================================
 * 4. 批量打标签专属上滑抽屉（仅在资产库批量操作「打标签」时使用）
 * 清晰拆分为两种互斥模式：
 * - 模式 A「手动统一打标」：从公共标签 / 个人标签中选择一组标签，一键同时应用到全部已选资产（支持追加或覆盖）。
 * - 模式 B「AI 独立打标」：针对每个资产排队独立分析并生成各自的专属标签，支持单资产勾选、单资产重新生成与批量重跑。
 * ===================================================================== */
type AiJobStatus = 'queued' | 'running' | 'done'
type AiAssetJob = {
  assetId: string
  status: AiJobStatus
  seed: number
  recommended: { name: string; scope: ManualScope; groupName: string }[]
  selected: string[]
}

function recommendForAsset(
  asset: Asset,
  pool: { name: string; scope: ManualScope; groupName: string }[],
  seed: number,
) {
  if (!pool.length) return []
  const text = `${asset.id}:${asset.name}:${asset.desc ?? ''}:${asset.brand ?? ''}:${(asset.category ?? []).join(',')}:${seed}`
  const base = [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 23)
  const scored = pool.map((item, idx) => {
    // 若资产名称或描述包含标签词根，提高推荐权重
    const matchBonus = text.includes(item.name) ? -500 : 0
    const h = (((base ^ ((idx + 1) * 2654435761)) >>> 0) % 997) + matchBonus
    return { item, score: h }
  })
  scored.sort((a, b) => a.score - b.score)
  const seen = new Set<string>()
  const out: { name: string; scope: ManualScope; groupName: string }[] = []
  for (const { item } of scored) {
    if (seen.has(item.name)) continue
    seen.add(item.name)
    out.push(item)
    if (out.length >= 4) break
  }
  return out
}

export function BatchTagDrawer({
  assets,
  open,
  onClose,
  onDone,
}: {
  assets: Asset[] | null
  open: boolean
  onClose: () => void
  onDone?: () => void
}) {
  const { spaces } = useTagState()
  // 顶层模式：'manual' 手动统一打标 | 'ai' AI 独立排队打标
  const [mode, setMode] = useState<'manual' | 'ai'>('manual')
  // 手动统一打标状态
  const [tab, setTab] = useState(0)
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [ applyStrategy, setApplyStrategy ] = useState<'append' | 'replace'>('append')
  // AI 独立排队打标状态
  const [jobs, setJobs] = useState<AiAssetJob[]>([])

  const targets = useMemo(() => assets ?? [], [assets])
  const targetKey = targets.map((a) => a.id).join(',')

  // 当前空间可用的标签范围：个人空间只有个人标签；企业空间为公共标签 + 个人标签
  const scopes = useTagScopes()
  // 当前空间没有任何可用标签（如全部被删除）：显示暂无标签，AI 打标签不可用
  const noTags = scopes.every((sc) => !spaces[sc].tags.length)
  const allPool = useMemo(() => {
    const list: { name: string; scope: ManualScope; groupName: string }[] = []
    ;scopes.forEach((sc) => {
      const sp = spaces[sc]
      const gMap = new Map(sp.groups.map((g) => [g.id, g.name]))
      sp.tags.forEach((t) => {
        list.push({ name: t.name, scope: sc, groupName: t.groupId === UNGROUPED ? '未分组' : (gMap.get(t.groupId) ?? '未分组') })
      })
    })
    return list
  }, [spaces, scopes])

  // 打开抽屉时初始化
  useEffect(() => {
    if (!open || !targets.length) return
    setMode('manual')
    setTab(0)
    setGroupFilter('all')
    setQuery('')
    setPicked([])
    setApplyStrategy('append')
    // 预设 AI 队列任务：切换到 AI 模式时自动按队列依次处理
    setJobs(
      targets.map((a, i) => {
        const rec = recommendForAsset(a, allPool, 1)
        return {
          assetId: a.id,
          status: i === 0 ? 'running' : 'queued',
          seed: 1,
          recommended: rec,
          selected: rec.map((r) => r.name),
        }
      }),
    )
  }, [open, targetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setGroupFilter('all')
  }, [tab])

  // AI 独立打标：模拟队列逐个依次分析生成（仅在切换到 AI 模式且存在 running / queued 任务时推进）
  const hasPendingAi = mode === 'ai' && jobs.some((j) => j.status === 'running' || j.status === 'queued')
  useEffect(() => {
    if (!open || !hasPendingAi) return
    const timer = window.setTimeout(() => {
      setJobs((prev) => {
        const next = [...prev]
        const runIdx = next.findIndex((j) => j.status === 'running')
        if (runIdx >= 0) {
          next[runIdx] = { ...next[runIdx], status: 'done' }
        }
        const nextQueued = next.findIndex((j) => j.status === 'queued')
        if (nextQueued >= 0) {
          next[nextQueued] = { ...next[nextQueued], status: 'running' }
        }
        return next
      })
    }, 520)
    return () => clearTimeout(timer)
  }, [open, hasPendingAi, jobs])

  if (!targets.length) return null

  const scope: ManualScope = scopes[Math.min(tab, scopes.length - 1)]
  const space = spaces[scope]
  const q = query.trim().toLowerCase()
  const allGroups = [...space.groups, { id: UNGROUPED, name: '未分组' }]
  const visibleGroups = (groupFilter === 'all' ? allGroups : allGroups.filter((g) => g.id === groupFilter))
    .map((g) => ({
      g,
      tags: space.tags.filter((t) => t.groupId === g.id && (!q || t.name.toLowerCase().includes(q))),
    }))
    .filter((sec) => (q ? sec.tags.length > 0 : groupFilter !== 'all' || sec.g.id !== UNGROUPED || sec.tags.length > 0))

  const toggleManualTag = (name: string) => {
    setPicked((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))
  }

  // 单条资产重新生成 AI 标签（进入分析队列）
  const regenOneAi = (assetId: string) => {
    const asset = targets.find((a) => a.id === assetId)
    if (!asset) return
    setJobs((prev) => {
      const anyRunning = prev.some((j) => j.status === 'running' && j.assetId !== assetId)
      return prev.map((j) => {
        if (j.assetId !== assetId) return j
        const nextSeed = j.seed + 1
        const rec = recommendForAsset(asset, allPool, nextSeed)
        return {
          ...j,
          seed: nextSeed,
          status: anyRunning ? 'queued' : 'running',
          recommended: rec,
          selected: rec.map((r) => r.name),
        }
      })
    })
  }

  // 全部重新排队生成
  const regenAllAi = () => {
    setJobs((prev) =>
      prev.map((j, i) => {
        const asset = targets.find((a) => a.id === j.assetId)!
        const nextSeed = j.seed + 1
        const rec = recommendForAsset(asset, allPool, nextSeed)
        return {
          ...j,
          seed: nextSeed,
          status: i === 0 ? 'running' : 'queued',
          recommended: rec,
          selected: rec.map((r) => r.name),
        }
      }),
    )
    toast.info('已重新启动 AI 批量排队分析')
  }

  const toggleAiItemTag = (assetId: string, tagName: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.assetId === assetId
          ? { ...j, selected: j.selected.includes(tagName) ? j.selected.filter((x) => x !== tagName) : [...j.selected, tagName] }
          : j,
      ),
    )
  }

  const doneCount = jobs.filter((j) => j.status === 'done').length
  const runningCount = jobs.filter((j) => j.status === 'running').length
  const queuedCount = jobs.filter((j) => j.status === 'queued').length
  const totalAiSelected = jobs.filter((j) => j.status === 'done').reduce((n, j) => n + j.selected.length, 0)

  const saveManual = () => {
    if (!picked.length) return void toast.warning('请先选择要批量添加的标签')
    targets.forEach((a) => {
      const nextTags = applyStrategy === 'replace' ? [...picked] : [...new Set([...(a.tags ?? []), ...picked])]
      patchAsset(a.id, { tags: nextTags })
    })
    toast.success(`已为 ${targets.length} 个资产统一${applyStrategy === 'replace' ? '设置' : '追加'} ${picked.length} 个标签`)
    onDone?.()
    onClose()
  }

  const saveAi = () => {
    const readyJobs = jobs.filter((j) => j.status === 'done' && j.selected.length > 0)
    if (!readyJobs.length) return void toast.warning('请等待 AI 分析完成并至少保留一个勾选标签')
    readyJobs.forEach((j) => {
      const a = targets.find((x) => x.id === j.assetId)
      if (!a) return
      patchAsset(a.id, { tags: [...new Set([...(a.tags ?? []), ...j.selected])] })
    })
    toast.success(`已为 ${readyJobs.length} 个资产分别应用专属 AI 标签`)
    onDone?.()
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} side="bottom" label="批量打标签">
      <div className="flex h-[72vh] min-h-0 flex-col">
        {/* 顶部栏：标题 + 模式切换（手动统一打标 vs AI 独立打标） + 右侧工具栏 */}
        <header className="flex shrink-0 items-center gap-6 border-b border-line px-6 pb-3">
          <div className="flex items-center gap-2">
            <TagIcon size={16} className="text-accent" />
            <h3 className="text-[16px] font-bold tracking-[-0.015em] text-fg">批量打标签</h3>
            <span className="num rounded-xs bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent">
              已选 {targets.length} 个资产
            </span>
          </div>

          {/* 核心模式切换器：解决手动统一打标与 AI 逐个独立打标的模式冲突 */}
          <div role="radiogroup" aria-label="批量打标方式" className="flex items-center gap-1 rounded-md bg-surface-2 p-1">
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'manual'}
              onClick={() => setMode('manual')}
              className={`flex h-8 items-center gap-1.5 rounded-sm px-3 text-[13px] font-medium transition-colors ${
                mode === 'manual' ? 'bg-surface text-fg shadow-[var(--shadow-1)]' : 'text-fg-2 hover:text-fg'
              }`}
            >
              <TagIcon size={16} className={mode === 'manual' ? 'text-accent' : 'text-fg-3'} />
              手动统一打标
              <span className="text-[11px] text-fg-3">同标签一键应用</span>
            </button>
            <AiNeedsTagsTip on={noTags}>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'ai'}
                disabled={noTags}
                onClick={() => setMode('ai')}
                className={`flex h-8 items-center gap-1.5 rounded-sm px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  mode === 'ai' ? 'bg-accent text-white shadow-[var(--shadow-1)]' : 'text-fg-2 hover:text-fg disabled:hover:text-fg-2'
                }`}
              >
                <Sparkles size={16} />
                AI 独立打标
                <span className={`text-[11px] ${mode === 'ai' ? 'text-white/80' : 'text-fg-3'}`}>逐个排队生成</span>
              </button>
            </AiNeedsTagsTip>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {mode === 'manual' ? (
              <InlineSearch value={query} onChange={setQuery} placeholder="搜索标签" />
            ) : (
              <Btn v="secondary" s="sm" onClick={regenAllAi} disabled={hasPendingAi || noTags}>
                <RefreshCw size={16} className={hasPendingAi ? 'animate-spin' : ''} />
                全部重新生成
              </Btn>
            )}
            <ManageTagsLink />
            <span className="mx-1 h-5 w-px bg-line-2" />
            <Btn v="ghost" s="sm" aria-label="关闭" onClick={onClose} className="w-8 !px-0">
              <X size={16} />
            </Btn>
          </div>
        </header>

        {/* 当前空间没有可用标签：两种模式都显示暂无标签空状态 */}
        {noTags ? (
          <NoTagsState ai className="min-h-0 flex-1" />
        ) : /* ================= 模式 A：手动统一打标 ================= */ mode === 'manual' ? (
          <>
            <div className="flex min-h-0 flex-1">
              {/* 左侧：公共 / 个人切换 + 标签组导航 */}
              <aside className="flex w-64 shrink-0 flex-col border-r border-line p-4">
                <div className="mb-3 border-b border-line pb-2">
                  <UnderlineTabs
                    tabs={scopes.map((sc) => `${SCOPE_NAME[sc]} ${spaces[sc].tags.length}`)}
                    value={tab}
                    onChange={setTab}
                  />
                </div>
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

              {/* 右侧：待统一应用的标签栏 + 分组标签列表 */}
              <main className="scroll-hover flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
                <div className="flex flex-wrap items-center gap-2 rounded-md bg-surface-2 px-4 py-2.5">
                  <span className="shrink-0 text-[12px] font-semibold text-fg-3">
                    待统一添加 <span className="num text-accent">{picked.length}</span>：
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
                              onClick={() => toggleManualTag(t)}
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
                        清空
                      </button>
                    </>
                  ) : (
                    <span className="text-[12px] text-fg-3">
                      在下方勾选标签后，将一键统一应用到全部 {targets.length} 个已选资产
                    </span>
                  )}
                </div>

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
                                onClick={() => toggleManualTag(t.name)}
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

            <footer className="flex shrink-0 flex-wrap items-center justify-start gap-x-4 gap-y-2 border-t border-line px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Btn v="primary" disabled={picked.length === 0} onClick={saveManual}>
                  统一应用到 {targets.length} 个资产
                </Btn>
                <Btn v="ghost" onClick={onClose}>
                  取消
                </Btn>
              </div>
              <div className="ml-auto flex min-w-0 flex-wrap items-center gap-3 text-[12px]">
                <span className="text-fg-3">应用方式：</span>
                <div role="radiogroup" aria-label="批量应用方式" className="inline-flex items-center rounded-sm bg-surface-2 p-0.5">
                  {(
                    [
                      ['append', '追加到原有标签'],
                      ['replace', '覆盖原有标签'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={applyStrategy === k}
                      onClick={() => setApplyStrategy(k)}
                      className={`h-6 rounded-xs px-2.5 text-[12px] font-medium transition-colors ${
                        applyStrategy === k ? 'bg-accent text-white' : 'text-fg-2 hover:text-fg'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </footer>
          </>
        ) : (
          /* ================= 模式 B：AI 独立排队打标 ================= */
          <>
            <div className="scroll-hover flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
              {/* 队列状态总览条 */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-accent/30 bg-accent-soft px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles size={16} className="text-accent" />
                  <span className="text-[13px] font-semibold text-fg">
                    {hasPendingAi
                      ? `AI 正在按队列逐个分析资产特征（已完成 ${doneCount} / ${targets.length}）`
                      : `已完成全部 ${targets.length} 个资产的 AI 独立标签生成`}
                  </span>
                </div>
                <div className="num flex items-center gap-3 text-[12px]">
                  <span className="text-success">已完成 {doneCount}</span>
                  {runningCount > 0 && <span className="text-accent">分析中 {runningCount}</span>}
                  {queuedCount > 0 && <span className="text-fg-3">排队中 {queuedCount}</span>}
                </div>
              </div>

              {/* 每个资产独立的 AI 打标排队卡片列表 */}
              <ul className="space-y-2.5">
                {targets.map((a, idx) => {
                  const job = jobs.find((j) => j.assetId === a.id)
                  if (!job) return null
                  const allChecked = job.recommended.length > 0 && job.recommended.every((r) => job.selected.includes(r.name))
                  return (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center gap-4 rounded-lg bg-surface-2 px-4 py-3 transition-colors"
                    >
                      {/* 左侧：序号 + 资产缩略图与基础信息 */}
                      <div className="flex w-64 shrink-0 items-center gap-3">
                        <span className="num w-5 text-center text-[12px] font-semibold text-fg-3">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-3">
                          <MiniThumb a={a} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-semibold text-fg" title={a.name}>
                            {a.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg-3">
                            <span>{KIND_NAME[a.kind]}</span>
                            {a.tags && a.tags.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="num">已有 {a.tags.length} 个标签</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 中间：排队状态 / 正在分析 / 独立生成的专属推荐标签 */}
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        {job.status === 'queued' && (
                          <span className="inline-flex items-center gap-1.5 text-[12px] text-fg-3">
                            <Tag tone="neutral">排队中</Tag>
                            <span>等待前序资产分析完成…</span>
                          </span>
                        )}
                        {job.status === 'running' && (
                          <span className="inline-flex items-center gap-2 text-[12px] font-medium text-accent">
                            <Loader2 size={16} className="animate-spin" />
                            <span>AI 正在识别该资产特征并生成专属标签…</span>
                          </span>
                        )}
                        {job.status === 'done' &&
                          job.recommended.map((r) => {
                            const checked = job.selected.includes(r.name)
                            const already = a.tags?.includes(r.name)
                            return (
                              <button
                                key={r.name}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                onClick={() => toggleAiItemTag(a.id, r.name)}
                                className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] transition-colors ${
                                  checked
                                    ? 'border-accent bg-accent font-medium text-white'
                                    : 'border-line bg-surface text-fg-2 hover:border-accent/50 hover:text-fg'
                                }`}
                              >
                                {checked && <CheckIcon size={16} />}
                                <span>{r.name}</span>
                                <span className={`text-[10px] ${checked ? 'text-white/80' : 'text-fg-3'}`}>
                                  {r.groupName}
                                  {already ? '·已有' : ''}
                                </span>
                              </button>
                            )
                          })}
                      </div>

                      {/* 右侧：单资产独立操作（全选本条 / 单独重新生成） */}
                      <div className="flex shrink-0 items-center gap-1">
                        {job.status === 'done' && (
                          <>
                            <Btn
                              v="ghost"
                              s="sm"
                              onClick={() =>
                                setJobs((prev) =>
                                  prev.map((j) =>
                                    j.assetId === a.id
                                      ? { ...j, selected: allChecked ? [] : j.recommended.map((r) => r.name) }
                                      : j,
                                  ),
                                )
                              }
                            >
                              {allChecked ? '取消本条' : '全选本条'}
                            </Btn>
                            <Btn v="ghost" s="sm" onClick={() => regenOneAi(a.id)}>
                              <RefreshCw size={16} />
                              重新生成
                            </Btn>
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            <footer className="flex shrink-0 flex-wrap items-center justify-start gap-x-4 gap-y-2 border-t border-line px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Btn v="primary" disabled={totalAiSelected === 0 || hasPendingAi} onClick={saveAi}>
                  {hasPendingAi ? '正在排队分析…' : `确认应用专属标签（${doneCount} 个资产）`}
                </Btn>
                <Btn v="ghost" onClick={onClose}>
                  取消
                </Btn>
              </div>
              <span className="ml-auto min-w-0 text-sm text-fg-2">
                AI 已完成 <span className="num font-semibold text-fg">{doneCount} / {targets.length}</span> 个资产，共勾选{' '}
                <span className="num font-semibold text-accent">{totalAiSelected}</span> 个专属标签待写入各自资产
              </span>
            </footer>
          </>
        )}
      </div>
    </Drawer>
  )
}
