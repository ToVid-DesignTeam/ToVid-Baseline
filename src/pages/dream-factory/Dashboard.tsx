import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Btn, CHART_COLORS, Clapperboard, FileText, Film, Inbox, Tag, nn, type DateRange } from '@/aurora-kit'
import { useGrid } from '@/aurora-kit/grid-kit'
import { ChartCard, Seg } from '@/pages/ad-compass/parts'
import { AGENTS, VIDEO_TYPES, avatarUrl, stageOf, taskName, totals, useFactory, type Log, type Task, type Tone } from './store'
import { CREW, CREW_OF_AGENT, type CrewId } from './Workflow'

/* 语义色映射（完整类名，便于 Tailwind 扫描） */
const TONE: Record<Tone, { text: string; bg: string; soft: string; ring: string }> = {
  accent: { text: 'text-accent', bg: 'bg-accent', soft: 'bg-accent-soft', ring: 'ring-accent' },
  blue: { text: 'text-blue', bg: 'bg-blue', soft: 'bg-blue/15', ring: 'ring-blue' },
  pink: { text: 'text-pink', bg: 'bg-pink', soft: 'bg-pink/15', ring: 'ring-pink' },
}
/** 可用宽度不足时纵向堆叠，常规笔记本宽度保持多列 */
const useNarrow = () => useGrid().USABLE < 960
const fmtN = (n: number) => n.toLocaleString('zh-CN')
const hhmm = (t: number, sec = false) => new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined, hour12: false })

export default function Dashboard({ range, onDetail }: { range: DateRange; onDetail: (id: string) => void }) {
  const s = useFactory()
  const compact = useNarrow()
  const [crew, setCrew] = useState<CrewId | 'all'>('all')
  const logRef = useRef<HTMLDivElement>(null)

  const pickCrew = (id: CrewId) => {
    setCrew((c) => (c === id ? 'all' : id))
    logRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <Kpis range={range} />
      <div className="g-row">
        <div style={nn(16, 24, compact)}>
          <Overview />
        </div>
        {/* 六位数字员工（与任务详情一致）纵向等分，总高度跟随左侧概览卡片；点击筛选该员工的活动日志 */}
        <div style={nn(8, 24, compact)} className="flex flex-col gap-3">
          {CREW.map((c) => (
            <CrewCard key={c.id} id={c.id} active={crew === c.id} onClick={() => pickCrew(c.id)} />
          ))}
        </div>
      </div>
      <div className="g-row">
        <div style={nn(12, 24, compact)}>
          <Running onDetail={onDetail} />
        </div>
        <div ref={logRef} style={nn(12, 24, compact)} className="scroll-mt-20">
          <Timeline crew={crew} onCrew={setCrew} />
        </div>
      </div>
    </>
  )
}

/* ================= 累积指标 ================= */
function Kpis({ range }: { range: DateRange }) {
  const s = useFactory()
  const compact = useNarrow()
  const len = range.to - range.from + 1
  const cur = totals(s, range)
  const prev = totals(s, { from: range.from - len, to: range.from - 1 })
  const items: { label: string; value: number; prev: number; icon: ReactNode; unit: string }[] = [
    { label: '累积任务数', value: cur.tasks, prev: prev.tasks, unit: '个', icon: <Clapperboard size={18} /> },
    { label: '累积生成脚本数', value: cur.scripts, prev: prev.scripts, unit: '个', icon: <FileText size={18} /> },
    { label: '累积生成视频数', value: cur.videos, prev: prev.videos, unit: '条', icon: <Film size={18} /> },
  ]
  return (
    <div className="g-row">
      {items.map((k) => {
        const delta = k.prev ? ((k.value - k.prev) / k.prev) * 100 : 0
        return (
          <div key={k.label} style={nn(8, 24, compact)} className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-fg-2">{k.label}</span>
              <span className="grid size-8 place-items-center rounded-sm bg-surface-2 text-fg-2">{k.icon}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="num text-[28px] font-semibold leading-none text-fg">{fmtN(k.value)}</span>
              <span className="text-[13px] text-fg-3">{k.unit}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[12px] text-fg-3">
              较上一周期
              <span className={`num ${delta >= 0 ? 'text-success' : 'text-danger'}`}>
                {delta >= 0 ? '+' : ''}
                {delta.toFixed(1)}%
              </span>
              <span className="ml-auto num">日均 {fmtN(Math.round(k.value / len))}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ================= 数字员工卡（六位，与任务详情工作流一致） ================= */
/**
 * 日志归属员工：数据层按脚本 / 视频 / 剪辑三段记录，按内容细分到六位员工（与任务详情工作流一致）
 * 脚本段：接收任务、解析 → 选题；撰写、文案、钩子、口播 → 编导；完成脚本、分镜 → 分镜
 * 剪辑段：完成剪辑、导出、交付 → 校准；其余（接收素材、字幕、配乐、转场）→ 剪辑
 */
const crewOfLog = (l: Log): CrewId => {
  if (l.agent === 'video') return CREW_OF_AGENT.video
  if (l.agent === 'edit') return /完成剪辑|导出|交付|校/.test(l.text) ? 'calibrate' : 'clip'
  if (/接收任务|解析|卖点|人群/.test(l.text)) return 'select'
  if (/完成脚本|分镜/.test(l.text)) return 'storyboard'
  return 'director'
}
/** 今日完成量：按阶段产出取数 */
const TODAY: Record<CrewId, { unit: string; of: (s: ReturnType<typeof useFactory>) => number }> = {
  select: { unit: '个选题', of: (s) => s.tasks.filter((t) => t.status !== 'config').length },
  director: { unit: '个脚本', of: (s) => s.today.script },
  storyboard: { unit: '份分镜', of: (s) => s.today.script },
  generate: { unit: '条视频', of: (s) => s.today.video },
  clip: { unit: '条粗剪', of: (s) => s.today.edit },
  calibrate: { unit: '条成片', of: (s) => s.today.edit },
}
function CrewCard({ id, active, onClick }: { id: CrewId; active: boolean; onClick: () => void }) {
  const s = useFactory()
  const c = CREW.find((x) => x.id === id)!
  const t = TONE[c.tone]
  const working = s.tasks.filter((x) => x.status === 'running' && x.progress >= c.from && x.progress < c.to)
  const busy = working.length > 0
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}
      title={c.intro}
      className={`group flex min-h-0 flex-1 cursor-pointer items-center gap-3 rounded-lg bg-surface px-4 py-2.5 shadow-[var(--shadow-card)] outline-none transition hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-fg/15 ${active ? `ring-2 ${t.ring}` : ''}`}
    >
      <div className="relative shrink-0">
        <img src={avatarUrl(c.avatar)} alt="" loading="lazy" className={`size-10 rounded-full object-cover ${t.soft}`} />
        <span className={`absolute right-0 bottom-0 size-3 rounded-full ring-2 ring-surface ${busy ? 'bg-success' : 'bg-fg-3'}`}>{busy && <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60" />}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[14px] font-semibold text-fg">{c.name} Agent</span>
          <span className="truncate text-[12px] text-fg-3">{c.stage}</span>
          <Tag tone={busy ? 'success' : 'neutral'}>{busy ? '工作中' : '空闲'}</Tag>
        </div>
        <div className="mt-1 flex items-baseline gap-4 text-[12px] text-fg-3">
          <span className="flex items-baseline gap-1">
            当前任务<span className="num text-[14px] font-semibold text-fg">{working.length}</span>
          </span>
          <span className="flex items-baseline gap-1">
            今日完成<span className={`num text-[14px] font-semibold ${t.text}`}>{fmtN(TODAY[id].of(s))}</span>
            {TODAY[id].unit}
          </span>
        </div>
      </div>
    </div>
  )
}

/* ================= 今日概览：状态占比 + 视频类型分布 ================= */
function Overview() {
  const s = useFactory()
  // 脚本（阶段 0）/ 视频（阶段 1）按所属任务的状态与当前阶段推算：
  // 已越过该阶段或任务已完成 → 已完成；任务失败于该阶段或更早 → 失败；其余进行中（含已暂停）
  const outputs = ([
    { key: 'scripts', label: '脚本', unit: '个', stage: 0 },
    { key: 'videos', label: '视频', unit: '条', stage: 1 },
  ] as const).map((o) => {
    const n = { done: 0, running: 0, failed: 0 }
    for (const t of s.tasks) {
      if (t.status === 'config') continue
      const k = t.status === 'done' || stageOf(t.progress) > o.stage ? 'done' : t.status === 'failed' ? 'failed' : 'running'
      n[k] += t[o.key]
    }
    const parts = [
      { name: '已完成', n: n.done, color: 'var(--success)', dot: 'bg-success' },
      { name: '进行中', n: n.running, color: 'var(--accent)', dot: 'bg-accent' },
      { name: '失败', n: n.failed, color: 'var(--danger)', dot: 'bg-danger' },
    ]
    return { ...o, parts, total: n.done + n.running + n.failed }
  })
  const types = VIDEO_TYPES.map((name, i) => ({ name, n: s.tasks.filter((t) => t.type === name).reduce((a, t) => a + t.videos, 0), color: CHART_COLORS[i % CHART_COLORS.length] })).filter((x) => x.n > 0) // 只显示有数据的类型
    .sort((a, b) => b.n - a.n)
  const typeTotal = types.reduce((a, b) => a + b.n, 0) || 1
  const typeMax = types[0]?.n || 1
  const [hiType, setHiType] = useState<string | null>(null)

  return (
    <ChartCard title="今日任务概览" className="h-full">
      <div className="text-[13px] font-medium text-fg-2">任务状态占比</div>
      <div className="mt-3 grid grid-cols-2 gap-8">
        {outputs.map((o, i) => (
          // 第二组左侧画 1px 纵向分割线，位于 gap-8 间距正中
          <div key={o.key} className={`relative flex min-w-0 items-center gap-5 ${i > 0 ? 'before:absolute before:inset-y-0 before:-left-4 before:w-px before:bg-line' : ''}`}>
            <Donut parts={o.parts.map((x) => ({ n: x.n, color: x.color }))} label={`${o.label}（${o.unit}）`} value={o.total} />
            <ul className="min-w-0 flex-1 space-y-2.5">
              {o.parts.map((x) => (
                <li key={x.name} className="flex items-center gap-2 text-[13px]">
                  <span className={`size-2 shrink-0 rounded-full ${x.dot}`} />
                  <span className="text-fg-2">{x.name}</span>
                  <span className="num ml-auto text-fg">{fmtN(x.n)}</span>
                  <span className="num w-10 text-right text-fg-3">{o.total ? Math.round((x.n / o.total) * 100) : 0}%</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="my-5 h-px bg-line" />
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-fg-2">视频类型分布</span>
        <span className="num text-[12px] text-fg-3">{fmtN(typeTotal)} 条</span>
      </div>
      {/* 柱状图：柱顶显示条数，悬浮时显示占比 */}
      <ul className="mt-4 flex gap-3" aria-label="视频类型分布">
        {types.map((x) => {
          const on = hiType === null || hiType === x.name
          return (
            <li key={x.name} className="flex min-w-0 flex-1 flex-col items-center" onMouseEnter={() => setHiType(x.name)} onMouseLeave={() => setHiType(null)}>
              <div className={`relative flex h-[160px] w-full flex-col items-center justify-end rounded-sm transition-colors ${hiType === x.name ? 'bg-surface-2' : ''}`}>
                <span className="num mb-1.5 text-[12px] font-medium text-fg">{hiType === x.name ? `${Math.round((x.n / typeTotal) * 100)}%` : x.n}</span>
                <span className="block w-full max-w-9 rounded-t-[3px] transition-[height,opacity] duration-500" style={{ height: `${Math.max((x.n / typeMax) * 128, x.n ? 2 : 0)}px`, background: x.color, opacity: on ? 1 : 0.45 }} />
              </div>
              <span className="mt-2 w-full truncate border-t border-line pt-2 text-center text-[12px] text-fg-2" title={x.name}>
                {x.name}
              </span>
            </li>
          )
        })}
      </ul>
    </ChartCard>
  )
}

function Donut({ parts, label, value }: { parts: { n: number; color: string }[]; label: string; value: number }) {
  const R = 42
  const C = 2 * Math.PI * R
  const sum = parts.reduce((a, b) => a + b.n, 0) || 1
  let off = 0
  return (
    <div className="relative size-32 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
        {parts.map((p, i) => {
          const len = (p.n / sum) * C
          const el = p.n > 0 && <circle key={i} cx="50" cy="50" r={R} fill="none" stroke={p.color} strokeWidth="10" strokeDasharray={`${Math.max(len - 1.5, 0)} ${C}`} strokeDashoffset={-off} className="transition-all duration-500" />
          off += len
          return el
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="num text-[22px] font-semibold leading-none text-fg">{value}</span>
        <span className="mt-1 text-[12px] text-fg-3">{label}</span>
      </div>
    </div>
  )
}

/* ================= 进行中任务（启动即运行，无排队） ================= */
const RUN_MAX = 5
function Running({ onDetail }: { onDetail: (id: string) => void }) {
  const s = useFactory()
  // 仅展示「进行中」状态（不含已暂停），最多 RUN_MAX 个（按创建时间先后）
  const active = s.tasks
    .filter((t) => t.status === 'running')
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(0, RUN_MAX)
  return (
    <ChartCard
      title="进行中任务"
      className="h-full"
      tools={
        <span className="flex items-center gap-1.5 text-[12px] text-fg-3">
          共<span className="num text-[14px] font-semibold text-fg">{active.length}</span>个
        </span>
      }
    >
      {active.length ? (
        <ul className="flex flex-1 flex-col gap-2">
          {active.map((t) => (
            <RunRow key={t.id} t={t} onDetail={() => onDetail(t.id)} />
          ))}
        </ul>
      ) : (
        <div className="grid flex-1 place-items-center gap-2 py-12 text-[13px] text-fg-3">
          <Inbox size={24} />
          暂无进行中的任务
        </div>
      )}
    </ChartCard>
  )
}

function RunRow({ t, onDetail }: { t: Task; onDetail: () => void }) {
  const idx = stageOf(t.progress)
  const a = AGENTS[idx]
  return (
    <li className="min-h-[76px] rounded-md bg-surface-2 px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-fg" title={taskName(t)}>
          {taskName(t)}
        </span>
        <Tag tone={a.tone}>{a.stage}</Tag>
        {/* 仅可查看：任务控制（暂停 / 继续等）在任务详情界面中进行 */}
        <Btn v="ghost" s="sm" onClick={onDetail}>
          查看详情
        </Btn>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-3">
          <span className={`block h-full rounded-full transition-[width] duration-700 ${TONE[a.tone].bg}`} style={{ width: `${t.progress}%` }} />
        </span>
        <span className="num w-10 shrink-0 text-right text-[12px] text-fg-2">{Math.floor(t.progress)}%</span>
      </div>
    </li>
  )
}

/* ================= 活动日志 ================= */
const FILTERS = [{ k: 'all', name: '全部' }, ...CREW.map((c) => ({ k: c.id, name: c.name }))]
function Timeline({ crew, onCrew }: { crew: CrewId | 'all'; onCrew: (c: CrewId | 'all') => void }) {
  const s = useFactory()
  const logs = useMemo(() => (crew === 'all' ? s.logs : s.logs.filter((l) => crewOfLog(l) === crew)), [s.logs, crew])
  return (
    <ChartCard
      title="Agent 活动日志"
      className="h-full"
      tools={<Seg label="按 Agent 筛选" options={FILTERS} value={crew} onChange={(v) => onCrew(v as CrewId | 'all')} />}
    >
      {logs.length ? (
        <ol className="scroll-hover -mx-2 max-h-[420px] overflow-y-auto px-2">
          {logs.map((l, i) => {
            const c = CREW.find((x) => x.id === crewOfLog(l))!
            const a = { name: `${c.name} Agent`, tone: c.tone }
            const t = TONE[a.tone]
            return (
              <li key={l.id} className="anim-fade-down relative flex gap-4 pb-5 last:pb-1">
                <span className="num w-16 shrink-0 pt-0.5 text-right text-[12px] text-fg-3">{hhmm(l.at, true)}</span>
                <span className="relative flex w-3 shrink-0 justify-center">
                  {i < logs.length - 1 && <span className="absolute top-4 -bottom-5 w-px bg-line" />}
                  <span className={`relative mt-1 size-2.5 rounded-full ring-4 ring-surface ${l.tone === 'danger' ? 'bg-danger' : l.tone === 'success' ? 'bg-success' : t.bg}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] leading-relaxed">
                    <span className={`font-semibold ${t.text}`}>{a.name}</span>
                    <span className={`ml-2 ${l.tone === 'danger' ? 'text-danger' : 'text-fg'}`}>{l.text}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[12px] text-fg-3">任务：{l.task}</div>
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <div className="grid place-items-center py-12 text-[13px] text-fg-3">暂无活动记录</div>
      )}
    </ChartCard>
  )
}
