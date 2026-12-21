import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  Btn,
  CircleAlert,
  Clapperboard,
  Clock,
  FIELD_GAP,
  Field,
  FileText,
  Film,
  Loader2,
  Modal,
  ModalBody,
  ModalFoot,
  Plus,
  RotateCcw,
  Tag,
  TitleHead,
  WxDigitalHuman,
  WxHistory,
  WxProductLibrary,
  WxRatio16x9,
  WxRatio3x4,
  WxRatio4x3,
  WxRatio9x16,
  X,
  Zap,
  nn,
  useCompact,
} from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { PreviewModal } from '@/pages/assets/Modals'
import HumanFamilyModal from '@/pages/assets/HumanFamilyModal'
import { derivedOf, useAssets, type Asset } from '@/pages/assets/store'
import References, { KnowledgeScope } from '@/pages/knowledge/References'
import { useKnowledgeKey } from '@/pages/knowledge/store'
import { AGENTS, IDEA_MAX, RATIOS, SCRIPT_COUNTS, TITLE_MAX, VIDEO_TYPES, autoName, matchPrompt, stageOf, taskName, updateConfig, useFactory, validate, type Ref, type Task, type VideoType } from './store'
import { Bar, Seg, StatusTag, Thumb, fmtSpan } from './parts'
import Workflow from './Workflow'

const isRunning = (t: Task) => t.status === 'running' || t.status === 'paused'
const CARD = 'rounded-lg bg-surface shadow-[var(--shadow-card)]'

export type DetailActions = {
  onLaunch: (id: string) => void
  onRetry: (id: string) => void
}
type Props = DetailActions & { sel: string | null; onSelect: (id: string) => void; onCreate: () => void }

const stageName = (t: Task) => AGENTS[stageOf(t.progress)].name

/* ================= 任务列表演示数据（仅本页列表，看板不受影响） ================= */

/** 页面载入时刻：此前创建的为示例任务，此后为用户新建（新建任务始终显示） */
const LOADED = Date.now()
/** 从示例任务中挑选 10 条：配置中 2 / 进行中 3 / 已完成 4 / 失败 1 */
const DEMO_QUOTA: Partial<Record<Task['status'], number>> = { config: 2, running: 3, done: 4, failed: 1 }
/** 按创建时间倒序依次分配展示日期：null 保持今天的真实时间；[几天前, 时, 分] 覆盖 昨天 / 七天内 / 更早 */
const DEMO_SLOTS: ([daysAgo: number, h: number, m: number] | null)[] = [null, null, null, null, null, [1, 16, 20], [1, 14, 5], [3, 11, 30], [5, 10, 10], [12, 9, 40]]
/** 任务 id → 展示时间偏移；首次进入时确定，之后状态变化（如进行中 → 已完成）不会重新挑选 */
let demo: Map<string, number> | null = null
function demoOffsets(tasks: Task[]) {
  if (demo) return demo
  const left = { ...DEMO_QUOTA }
  const picked: Task[] = []
  for (const t of [...tasks].filter((x) => x.createdAt <= LOADED).sort((a, b) => b.createdAt - a.createdAt)) {
    if (!left[t.status]) continue
    left[t.status]!--
    picked.push(t)
  }
  demo = new Map(
    picked.map((t, i) => {
      const slot = DEMO_SLOTS[i]
      if (!slot) return [t.id, 0]
      const d = new Date()
      d.setDate(d.getDate() - slot[0])
      d.setHours(slot[1], slot[2], 0, 0)
      return [t.id, d.getTime() - t.createdAt]
    }),
  )
  return demo
}
/** 平移示例任务的时间线（创建 / 启动 / 交接 / 完成），保持用时不变；重新启动后产生的新时间不平移 */
function shiftTask(t: Task, off: number): Task {
  if (!off) return t
  const sh = <T extends number | undefined>(v: T) => (v !== undefined && v <= LOADED ? v + off : v) as T
  return { ...t, createdAt: t.createdAt + off, startedAt: sh(t.startedAt), finishedAt: sh(t.finishedAt), marks: t.marks.map(sh) }
}

/* ================= 页面 ================= */

export default function Detail({ sel, onSelect, onCreate, ...act }: Props) {
  const s = useFactory()
  const space = useKnowledgeKey()
  const compact = useCompact()
  const offs = demoOffsets(s.tasks)
  // 列表：10 条示例 + 用户新建的任务；从看板「查看详情」进入的其他任务也临时显示，便于定位
  const list = s.tasks
    .filter((t) => offs.has(t.id) || t.createdAt > LOADED || t.id === sel)
    .map((t) => shiftTask(t, offs.get(t.id) ?? 0))
    .sort((a, b) => b.createdAt - a.createdAt)
  const selected = (sel ? list.find((t) => t.id === sel) : undefined) ?? list[0] ?? null
  const cur = selected?.knowledge && selected.knowledge.space !== space ? { ...selected, knowledge: undefined } : selected

  return (
    <div className="g-row" style={{ height: 'calc(var(--app-vh) - 110px)', minHeight: 560, gridTemplateRows: 'minmax(0, 1fr)' }}>
      {/* 左：任务列表 */}
      <section className={`flex min-h-0 flex-col overflow-hidden ${CARD}`} style={nn(5, 6, compact)} aria-label="任务列表">
        <header className="flex h-[52px] shrink-0 items-center gap-2 pr-2.5 pl-4">
          <h2 className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-semibold text-fg">
            <WxHistory size={16} className="text-fg-2" />
            任务列表
          </h2>
        </header>
        <div className="shrink-0 px-3 pb-3">
          <Btn v="secondary" s="sm" onClick={onCreate} className="w-full gap-1.5">
            <Plus size={16} />
            新建任务
          </Btn>
        </div>
        {list.length ? (
          <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            {groupByDay(list).map((g) => (
              <section key={g.label} aria-label={g.label} className="mb-3 last:mb-0">
                <h3 className="px-2.5 pt-1 pb-1.5 text-[11px] font-medium text-fg-3">{g.label}</h3>
                <ul className="space-y-0.5">
                  {g.items.map((t) => (
                    <TaskRow key={t.id} t={t} on={t.id === cur?.id} onClick={() => onSelect(t.id)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-fg-3">
              <Clapperboard size={20} />
            </span>
            <p className="mt-3 text-[13px] text-fg-2">暂无任务</p>
            <p className="mt-1 text-[12px] leading-relaxed text-fg-3">新建的任务都会保存在这里，点击即可查看</p>
          </div>
        )}
      </section>

      {/* 右：主工作区（撑满高度）——配置中为大表单，其余为工作流实况 */}
      <div className="flex min-h-0 min-w-0 flex-col" style={nn(19, 18, compact)}>
        {!cur ? (
          <div className={`grid flex-1 place-items-center text-[13px] text-fg-3 ${CARD}`}>点击左侧「新建任务」开始创作</div>
        ) : cur.status === 'config' ? (
          <ConfigForm key={cur.id} t={cur} {...act} />
        ) : (
          <section key={cur.id} className={`flex min-h-0 flex-1 overflow-hidden ${CARD}`}>
            <Workflow t={cur} logs={s.logs} compact={compact} />
            <Overview t={cur} {...act} />
          </section>
        )}
      </div>
    </div>
  )
}

/* ================= 左侧任务列表：对话记录风格（按 今天 / 昨天 / 七天内 / 更早 分组） ================= */

const DAY = 86_400_000
function groupByDay(list: Task[]) {
  const today = new Date().setHours(0, 0, 0, 0)
  const label = (at: number) => (at >= today ? '今天' : at >= today - DAY ? '昨天' : at >= today - 6 * DAY ? '七天内' : '更早')
  const groups: { label: string; items: Task[] }[] = []
  for (const t of list) {
    const l = label(t.createdAt)
    const g = groups.find((x) => x.label === l)
    if (g) g.items.push(t)
    else groups.push({ label: l, items: [t] })
  }
  return groups
}

/** 任务节点：名称 + 状态；进行中时名称前显示加载图标（同历史对话节点） */
function TaskRow({ t, on, onClick }: { t: Task; on: boolean; onClick: () => void }) {
  const name = taskName(t)
  return (
    <li className={`anim-fade-up flex h-9 items-center gap-1 rounded-sm pr-2 transition-colors duration-200 ${on ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
      <button type="button" onClick={onClick} aria-current={on || undefined} title={name} className={`flex h-full min-w-0 flex-1 items-center gap-2 pl-2.5 text-left text-[13px] transition-colors ${on ? 'font-medium text-fg' : 'text-fg-2 hover:text-fg'}`}>
        {isRunning(t) && <Loader2 size={16} className="shrink-0 animate-spin text-accent" />}
        <span className="truncate">{name}</span>
      </button>
      <StatusTag t={t} />
    </li>
  )
}

/* ================= 状态 A：配置大表单（配置中） ================= */

const RATIO_ICON = { '9:16': WxRatio9x16, '16:9': WxRatio16x9, '4:3': WxRatio4x3, '3:4': WxRatio3x4 }

function ConfigForm({ t, onLaunch }: DetailActions & { t: Task }) {
  const space = useKnowledgeKey()
  const e = t.tried ? validate(t) : {}
  const [pick, setPick] = useState<'product' | 'human' | null>(null)
  const set = (patch: Parameters<typeof updateConfig>[1]) => updateConfig(t.id, patch)
  // 保持选项原始顺序，主类型始终为排在最前的已选项
  const toggleType = (v: VideoType) => set({ types: t.types.includes(v) ? t.types.filter((x) => x !== v) : VIDEO_TYPES.filter((x) => x === v || t.types.includes(x)) })
  const toRef = (a: { id: string; name: string; src?: string; brand?: string; crowd?: string }): Ref => ({ id: a.id, name: a.name, thumb: a.src, sub: a.brand ?? a.crowd })
  // 查看详情：复用资产库的弹窗；数字人有衍生形象时与资产库一致打开形象家族弹窗
  const { items } = useAssets()
  const assetOf = (r: Ref | null) => (r ? items.find((a) => a.id === r.id && !a.deletedAt) : undefined)
  const [view, setView] = useState<Asset | null>(null)
  const family = view?.kind === 'human' && derivedOf(items, view.id).length > 0
  const viewOf = (r: Ref | null) => {
    const a = assetOf(r)
    return a ? () => setView(a) : undefined
  }
  // 创作想法：初始高度 200px，随内容自动撑高（内容变化或宽度变化导致换行时重新计算）
  const ideaBox = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const ta = ideaBox.current?.querySelector('textarea')
    if (!ta) return
    const fit = () => {
      ta.style.height = 'auto'
      ta.style.height = `${Math.max(200, ta.scrollHeight)}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(ta.parentElement ?? ta)
    return () => ro.disconnect()
  }, [t.idea])

  return (
    <section className={`flex min-h-0 flex-1 flex-col overflow-hidden ${CARD}`} aria-label="任务配置">
      <header className="flex shrink-0 items-center gap-4 border-b border-line px-6 py-5">
        <Thumb src={t.productRef?.thumb} size={48} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* 标题过长时省略号截断，悬浮显示完整名称 */}
            <h2 className="min-w-0 truncate text-[20px] font-semibold tracking-[-0.02em] text-fg" title={`配置任务：${taskName(t)}`}>
              配置任务：{taskName(t)}
            </h2>
            <span className="shrink-0">
              <StatusTag t={t} />
            </span>
          </div>
        </div>
        <Btn v="primary" className="shrink-0" onClick={() => onLaunch(t.id)}>
          <Zap size={16} />
          启动数字员工
        </Btn>
      </header>

      <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-6 py-6">
        {/* 表单宽度随模块自适应，最大 1000px，达到后在模块内水平居中 */}
        <div className="mx-auto grid w-full max-w-[1000px] grid-cols-2" style={{ rowGap: FIELD_GAP, columnGap: 16 }}>
          <div className="col-span-2">
            <Field layout="inline" label="任务名称" max={TITLE_MAX} value={t.title ?? ''} placeholder={`留空则自动命名为「${autoName(t)}」`} onChange={(v) => set({ title: v.slice(0, TITLE_MAX) })} />
          </div>
          <Group error={e.product}>
            <PickSlot value={t.productRef} fallback={t.product} empty="选择商品" icon={<WxProductLibrary size={20} />} error={!!e.product} onView={viewOf(t.productRef)} onPick={() => setPick('product')} onClear={() => set({ productRef: null })} />
          </Group>
          <Group>
            <PickSlot value={t.human} empty="选择数字人" icon={<WxDigitalHuman size={20} />} round onView={viewOf(t.human)} onPick={() => setPick('human')} onClear={() => set({ human: null })} />
          </Group>
          <div ref={ideaBox} className="col-span-2 [&_textarea]:min-h-[200px] [&_textarea]:overflow-hidden">
            <Field
              layout="inline"
              kind="textarea"
              label="创作想法"
              required
              max={IDEA_MAX}
              rows={6}
              value={t.idea}
              placeholder="描述你的创意方向：核心卖点、使用场景、目标人群、画面风格……"
              state={e.idea ? 'error' : 'default'}
              error={e.idea}
              onChange={(v) => set({ idea: v.slice(0, IDEA_MAX) })}
            />
          </div>
          <div className="col-span-2">
            <KnowledgeScope product={t.product} prompt={matchPrompt(t)}
              scope={t.knowledge?.space === space ? t.knowledge.scope : undefined}
              onChange={scope => set({ knowledge: { space, scope } })} />
          </div>
          <Field layout="inline" kind="select" label="脚本数量" value={`${t.scripts} 份`} options={SCRIPT_COUNTS.map((n) => `${n} 份`)} onChange={(v) => set({ scripts: parseInt(v, 10) || 3 })} />
          <Field
            layout="inline"
            label="视频时长"
            required
            value={t.duration}
            inputMode="numeric"
            placeholder="2–30"
            format={(v) => v.replace(/\D/g, '').slice(0, 2)}
            suffix={<span className="shrink-0 pr-3 text-[12px] text-fg-3">秒</span>}
            state={e.duration ? 'error' : 'default'}
            error={e.duration}
            onChange={(v) => set({ duration: v })}
          />
          {/* 视频比例：无框体，保留 40px 行高；左侧标签 + 右侧分段选项卡 */}
          <div className="col-span-2 flex h-10 min-w-0 items-center gap-3">
            <span className="shrink-0 pl-3 text-[14px] whitespace-nowrap text-fg-3">视频比例：</span>
            <Seg
              label="视频比例"
              value={t.ratio}
              onChange={(r) => set({ ratio: r })}
              className="w-full max-w-[400px]"
              options={RATIOS.map((r) => {
                const Icon = RATIO_ICON[r]
                return {
                  k: r,
                  name: (
                    <span className="flex items-center gap-1.5 leading-none">
                      <Icon size={16} className="block shrink-0" />
                      {/* 不用 .num 数字字体：其字身偏移会导致与图标不在同一水平中线 */}
                      <span className="tabular-nums">{r}</span>
                    </span>
                  ),
                }
              })}
            />
          </div>
          {/* 视频类型：无框体（同视频比例），左侧标签 + 右侧可多选标签；标签换行时左侧标签保持在首行 */}
          <div className="col-span-2 min-w-0">
            <div className="flex min-w-0 items-start gap-3">
              <span className={`flex h-10 shrink-0 items-center pl-3 text-[14px] whitespace-nowrap ${e.types ? 'text-danger' : 'text-fg-3'}`}>
                视频类型<span className="text-danger">*</span>：
              </span>
              <div role="group" aria-label="视频类型（可多选）" className="flex min-w-0 flex-1 flex-wrap gap-1.5 py-1.5">
                {VIDEO_TYPES.map((v) => {
                  const on = t.types.includes(v)
                  return (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleType(v)}
                      className={`inline-flex h-7 items-center rounded-full border px-3 text-[12px] transition-colors duration-200 ${on ? 'border-accent bg-accent-soft text-accent' : e.types ? 'border-danger/60 bg-surface-2 text-fg-2' : 'border-line bg-surface-2 text-fg-2 hover:border-line-2 hover:text-fg'}`}
                    >
                      {v}
                    </button>
                  )
                })}
              </div>
            </div>
            {e.types && (
              <div role="alert" className="field-err mt-1 pl-3 text-[11px] text-danger">
                {e.types}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 选择器不会自行关闭：单选回调里显式关闭并取首项 */}
      <MaterialPickerModal
        open={pick === 'product'}
        onClose={() => setPick(null)}
        kind="product"
        root="product"
        title="选择商品"
        onPick={(list) => {
          setPick(null)
          if (list[0]) set({ productRef: toRef(list[0]) })
        }}
      />
      <MaterialPickerModal
        open={pick === 'human'}
        onClose={() => setPick(null)}
        kind="human"
        root="human"
        title="选择主角数字人"
        onPick={(list) => {
          setPick(null)
          if (list[0]) set({ human: toRef(list[0]) })
        }}
      />
      <PreviewModal a={view && !family ? view : null} onClose={() => setView(null)} />
      <HumanFamilyModal human={view && family ? view : null} onClose={() => setView(null)} />
    </section>
  )
}

/** 卡片式选择的标签 / 错误包装，样式与 Field 顶部标签一致 */
function Group({ label, required, hint, error, children }: { label?: string; required?: boolean; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      {label && (
        <div className={`mb-1.5 flex items-center text-[12px] ${error ? 'text-danger' : 'text-fg-2'}`}>
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
          {hint && <span className="ml-auto text-[11px] text-fg-3">{hint}</span>}
        </div>
      )}
      {children}
      {error && (
        <div role="alert" className="field-err mt-1 text-[11px] text-danger">
          {error}
        </div>
      )}
    </div>
  )
}

function PickSlot({ value, fallback, empty, icon, round, error, onPick, onClear, onView }: { value: Ref | null; fallback?: string; empty: string; icon: ReactNode; round?: boolean; error?: boolean; onPick: () => void; onClear: () => void; onView?: () => void }) {
  const name = value?.name ?? fallback
  if (!name)
    return (
      <button
        type="button"
        onClick={onPick}
        className={`flex h-14 w-full items-center gap-3 rounded-sm border border-dashed px-3 text-left transition-colors duration-200 ${error ? 'border-danger/60 bg-danger/5' : 'border-line-2 bg-surface-2 hover:border-accent/60 hover:bg-accent-soft'}`}
      >
        <span className={`grid size-9 shrink-0 place-items-center bg-surface-3 text-fg-3 ${round ? 'rounded-full' : 'rounded-sm'}`}>{icon}</span>
        <span className="flex-1 text-[13px] text-fg-2">{empty}</span>
        <Plus size={16} className="text-fg-3" />
      </button>
    )
  return (
    // 已选卡片：除「更换 / 移除」外的区域点击查看详情
    <div
      role={onView ? 'button' : undefined}
      tabIndex={onView ? 0 : undefined}
      aria-label={onView ? `查看${name}详情` : undefined}
      onClick={onView}
      onKeyDown={(ev) => {
        if (onView && ev.target === ev.currentTarget && (ev.key === 'Enter' || ev.key === ' ')) (ev.preventDefault(), onView())
      }}
      className={`flex h-14 items-center gap-3 rounded-sm border border-line bg-surface-2 pr-1.5 pl-3 transition-colors duration-200 outline-none ${onView ? 'cursor-pointer hover:border-line-2 focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20' : ''}`}
    >
      <Thumb src={value?.thumb} size={36} round={round} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-medium text-fg">{name}</div>
        {value?.sub && <div className="truncate text-[11px] text-fg-3">{value.sub}</div>}
      </div>
      <div className="flex shrink-0 items-center" onClick={(ev) => ev.stopPropagation()} onKeyDown={(ev) => ev.stopPropagation()}>
        <Btn v="ghost" s="sm" onClick={onPick}>
          更换
        </Btn>
        <Btn v="ghost" s="sm" aria-label="移除" className="w-8 px-0" onClick={onClear}>
          <X size={16} />
        </Btn>
      </div>
    </div>
  )
}

/* ================= 状态 B：任务配置概览（进行中 / 已完成 / 失败）：卡片 + 数据卡片 + 标签 ================= */

const TYPE_TONE = ['accent', 'pink', 'blue', 'success', 'violet', 'warning'] as const

function Overview({ t, onRetry }: DetailActions & { t: Task }) {
  const live = isRunning(t)
  const pct = t.status === 'done' ? 100 : Math.floor(t.progress)
  const stage = {
    running: { text: `${stageName(t)} 处理中`, cls: 'text-accent', bar: 'bg-accent' },
    paused: { text: `${stageName(t)} 已暂停`, cls: 'text-warning', bar: 'bg-warning' },
    done: { text: `已交付 ${t.videos} 条成片`, cls: 'text-success', bar: 'bg-success' },
    failed: { text: `${stageName(t)} 执行失败`, cls: 'text-danger', bar: 'bg-danger' },
  }[t.status as 'running' | 'paused' | 'done' | 'failed']
  const RatioIcon = RATIO_ICON[t.ratio]
  const stats: { icon: ReactNode; label: string; value: string | number; unit?: string }[] = [
    { icon: <RatioIcon size={14} />, label: '视频比例', value: t.ratio },
    { icon: <Clock size={14} />, label: '视频时长', value: t.duration, unit: '秒' },
    { icon: <FileText size={14} />, label: '脚本数量', value: t.scripts, unit: '份' },
    { icon: <Film size={14} />, label: '成片数量', value: t.videos, unit: '条' },
  ]

  return (
    <aside aria-label="任务配置概览" className="flex min-h-0 min-w-0 flex-[3] flex-col border-l border-line">
      <div className="scroll-hover min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate text-[14px] font-semibold tracking-[-0.01em] text-fg" title={taskName(t)}>
            {taskName(t)}
          </h3>
          <StatusTag t={t} />
        </div>

        {/* 进度卡 */}
        <div className="rounded-md bg-surface-2 p-4">
          <div className="flex items-center text-[12px] text-fg-3">
            任务总进度
            <span className="num ml-auto">
              {live ? '已运行' : '用时'} {t.startedAt ? fmtSpan((t.finishedAt ?? Date.now()) - t.startedAt) : '--'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="num text-[28px] leading-none font-semibold tracking-[-0.02em] text-fg">{pct}</span>
            <span className="text-[13px] text-fg-3">%</span>
          </div>
          <Bar value={pct} tone={stage.bar} className="mt-3" />
          <div className={`mt-2 truncate text-[12px] ${stage.cls}`}>{stage.text}</div>
        </div>

        {t.status === 'failed' && (
          <div className="rounded-md bg-danger/10 p-3 ring-1 ring-danger/30">
            <div className="flex items-start gap-2">
              <CircleAlert size={16} className="mt-0.5 shrink-0 text-danger" />
              <p className="text-[12px] leading-relaxed text-fg-2">{t.error ?? '任务执行异常'}</p>
            </div>
            <Btn v="secondary" s="sm" className="mt-3 w-full" onClick={() => onRetry(t.id)}>
              <RotateCcw size={14} />
              重新启动
            </Btn>
          </div>
        )}

        {/* 素材卡 */}
        <Block>
          <div className="space-y-2">
            <RefCard label="产品" r={t.productRef} fallback={t.product || '未选择'} />
            <RefCard label="主角" r={t.human} fallback="未指定" round />
            {t.knowledge?.references && <References refs={t.knowledge.references} disabled={t.knowledge.scope?.length === 0} />}
          </div>
        </Block>

        {/* 数据卡 */}
        <Block>
          <div className="grid grid-cols-2 gap-2">
            {stats.map((x) => (
              <div key={x.label} className="min-w-0 rounded-md bg-surface-2 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-fg-3">
                  {x.icon}
                  {x.label}
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="num text-[18px] leading-none font-semibold text-fg">{x.value}</span>
                  {x.unit && <span className="text-[12px] text-fg-3">{x.unit}</span>}
                </div>
              </div>
            ))}
          </div>
        </Block>

        {/* 标签 */}
        <Block>
          <div className="flex flex-wrap gap-1.5">
            {t.types.map((v) => (
              <Tag key={v} tone={TYPE_TONE[VIDEO_TYPES.indexOf(v) % TYPE_TONE.length]}>
                {v}
              </Tag>
            ))}
          </div>
        </Block>

        <Block>
          <IdeaText text={t.idea} />
        </Block>

      </div>
    </aside>
  )
}

/** 创作想法：最多 5 行；超出时在第 5 行末尾回退 6 个字加「...」与「查看全部」，点击弹窗展示全文 */
const IDEA_LINES = 5
const IDEA_BACK = 6
const IDEA_CLS = 'rounded-md bg-surface-2 p-3 text-[12px] leading-relaxed whitespace-pre-wrap break-words text-fg-2'

function IdeaText({ text }: { text: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLParagraphElement>(null)
  const [cut, setCut] = useState<number | null>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    const el = probe.current
    const box = wrap.current
    if (!el || !box || !text) return setCut(null)
    // 用隐藏的同宽同样式副本测量，二分查找第 5 行末尾所在的字数
    const measure = () => {
      const cs = getComputedStyle(el)
      const max = parseFloat(cs.lineHeight) * IDEA_LINES + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 1
      const fits = (str: string, more?: boolean) => {
        el.textContent = str
        if (more) {
          el.append('...')
          const b = document.createElement('span')
          b.className = 'ml-1'
          b.textContent = '查看全部'
          el.append(b)
        }
        return el.getBoundingClientRect().height <= max
      }
      if (fits(text)) return setCut(null)
      let lo = 0
      let hi = text.length
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1
        if (fits(text.slice(0, mid))) lo = mid
        else hi = mid - 1
      }
      let n = Math.max(0, lo - IDEA_BACK)
      // 兜底：省略号与按钮仍放不下时继续回退，保证不超过 5 行
      while (n > 0 && !fits(text.slice(0, n), true)) n--
      setCut(n)
    }
    measure()
    let w = box.getBoundingClientRect().width
    const ro = new ResizeObserver(() => {
      const nw = box.getBoundingClientRect().width
      if (nw !== w) (w = nw, measure())
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [text])

  if (!text) return <p className={IDEA_CLS}>未填写</p>
  return (
    <div ref={wrap} className="relative">
      <p ref={probe} aria-hidden className={`pointer-events-none invisible absolute inset-x-0 top-0 ${IDEA_CLS}`} />
      <p className={IDEA_CLS}>
        {cut === null ? (
          text
        ) : (
          <>
            {text.slice(0, cut)}...
            <button type="button" onClick={() => setOpen(true)} className="ml-1 text-accent transition-colors hover:text-accent/80 hover:underline">
              查看全部
            </button>
          </>
        )}
      </p>
      {/* 纯文本展示：lg 宽度下 1000 字约 21 行，内容区可一次性完整展示 */}
      <Modal open={open} onClose={() => setOpen(false)} size="lg" label="创作想法">
        <TitleHead title="创作想法" />
        <ModalBody>
          <p className="text-[14px] leading-[1.7] whitespace-pre-wrap break-words text-fg-2">{text}</p>
        </ModalBody>
        <ModalFoot>
          <Btn v="secondary" onClick={() => setOpen(false)}>
            关闭
          </Btn>
        </ModalFoot>
      </Modal>
    </div>
  )
}

function Block({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h4 className="mb-2 text-[12px] font-medium text-fg-3">{title}</h4>}
      {children}
    </section>
  )
}

function RefCard({ label, r, fallback, round }: { label: string; r: Ref | null; fallback: string; round?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-md bg-surface-2 p-3">
      <Thumb src={r?.thumb} size={40} round={round} />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-fg-3">{label}</div>
        <div className={`mt-0.5 truncate text-[13px] font-medium ${r ? 'text-fg' : 'text-fg-3'}`} title={r?.name}>
          {r?.name ?? fallback}
        </div>
      </div>
      {r?.sub && <span className="max-w-[40%] shrink-0 truncate text-[11px] text-fg-3">{r.sub}</span>}
    </div>
  )
}
