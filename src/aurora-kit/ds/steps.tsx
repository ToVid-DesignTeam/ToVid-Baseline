import { useState, type ReactNode } from 'react'
import { Check, FileText, Film, Music, Sparkles, Upload, X } from './icons'
import { Panel } from './ui'
import { Btn } from './components'
import { cols, useCompact } from './layout'

/* ---------------- 数据 ---------------- */
type Step = { title: string; desc: string; icon: ReactNode; progress: number }
const STEPS: Step[] = [
  { title: '上传素材', desc: '图片、视频或文本', icon: <Upload size={16} />, progress: 100 },
  { title: '编写脚本', desc: 'AI 生成分镜脚本', icon: <FileText size={16} />, progress: 100 },
  { title: '生成画面', desc: '渲染 12 个镜头', icon: <Film size={16} />, progress: 64 },
  { title: '智能配乐', desc: '匹配节奏与情绪', icon: <Music size={16} />, progress: 0 },
  { title: '导出发布', desc: '1080p · MP4', icon: <Sparkles size={16} />, progress: 0 },
]
type Status = 'done' | 'current' | 'todo' | 'error'
const statusOf = (i: number, cur: number, err?: boolean): Status => (i < cur ? 'done' : i === cur ? (err ? 'error' : 'current') : 'todo')

const ease = 'transition-all duration-300 ease-[var(--ease-ui8)]'

/** 演示用控制条：上一步 / 下一步 / 出错 */
function useDemo(start = 2, total = STEPS.length) {
  const [cur, setCur] = useState(start)
  const [err, setErr] = useState(false)
  const controls = (
    <div className="flex items-center gap-2">
      <Btn s="sm" v="ghost" disabled={cur === 0} onClick={() => (setErr(false), setCur((c) => c - 1))}>
        上一步
      </Btn>
      <Btn s="sm" v="secondary" disabled={cur >= total} onClick={() => (setErr(false), setCur((c) => c + 1))}>
        {cur >= total - 1 ? '完成' : '下一步'}
      </Btn>
      <Btn s="sm" v="ghost" disabled={cur >= total} onClick={() => setErr((e) => !e)} className={err ? '!text-danger' : ''}>
        {err ? '恢复' : '模拟出错'}
      </Btn>
    </div>
  )
  return { cur, err, controls }
}

function Demo({ title, meta, level, desc, children }: { title: string; meta: string; level: string; desc: string; children: ReactNode }) {
  return (
    <Panel title={title} meta={meta}>
      <div className="flex flex-col gap-5 pt-2 pb-1">
        <div className="flex items-center gap-2 text-[12px] text-fg-3">
          <span className="rounded-xs bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold tracking-[0.04em] text-accent">{level}</span>
          {desc}
        </div>
        {children}
      </div>
    </Panel>
  )
}

/* ---------------- L1 · 仅步骤数 ---------------- */
function StepCount() {
  const { cur, err, controls } = useDemo(2)
  const n = STEPS.length
  const shown = Math.min(cur + 1, n)
  return (
    <Demo title="仅步骤数 · Count" meta="最轻量" level="L1" desc="只告诉用户“走到哪了”，适合弹窗、移动端等空间受限场景。">
      <div className="flex flex-col gap-6">
        {/* 分段条 */}
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-[13px] font-semibold text-fg">
              步骤 <span className="num text-[15px]">{shown}</span>
              <span className="text-fg-3"> / {n}</span>
            </span>
            {cur >= n && <span className="text-[12px] font-semibold text-success">已完成</span>}
          </div>
          <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={n} aria-valuenow={shown}>
            {STEPS.map((_, i) => {
              const s = statusOf(i, cur, err)
              return <span key={i} className={`h-1 flex-1 rounded-full ${ease} ${s === 'done' ? 'bg-accent' : s === 'current' ? 'bg-accent/45' : s === 'error' ? 'bg-danger' : 'bg-surface-3'}`} />
            })}
          </div>
        </div>
        {/* 圆点 */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => {
              const s = statusOf(i, cur, err)
              return <span key={i} className={`h-1.5 rounded-full ${ease} ${s === 'current' || s === 'error' ? `w-5 ${s === 'error' ? 'bg-danger' : 'bg-accent'}` : `w-1.5 ${s === 'done' ? 'bg-accent' : 'bg-line-2'}`}`} />
            })}
          </div>
          <span className="text-[12px] text-fg-3 tabular-nums">
            {shown}/{n}
          </span>
        </div>
      </div>
      {controls}
    </Demo>
  )
}

/* ---------------- 通用节点 ---------------- */
export function Node({ i, s, icon, size = 28 }: { i: number; s: Status; icon?: ReactNode; size?: number }) {
  const cls =
    s === 'done'
      ? 'bg-accent text-white'
      : s === 'current'
        ? 'bg-surface text-accent ring-2 ring-accent shadow-[0_0_0_6px_var(--accent-soft)]'
        : s === 'error'
          ? 'bg-surface text-danger ring-2 ring-danger shadow-[0_0_0_6px_rgba(255,77,94,.14)]'
          : 'bg-surface-2 text-fg-3 ring-1 ring-line-2'
  return (
    <span className={`relative z-10 grid shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums ${ease} ${cls}`} style={{ width: size, height: size }}>
      {s === 'done' ? <Check size={size > 30 ? 16 : 14} strokeWidth={3} /> : s === 'error' ? <X size={14} strokeWidth={3} /> : icon ?? i + 1}
    </span>
  )
}


/* ---------------- L2 · 紧凑步骤条（顶栏同款） ---------------- */
function StepInline() {
  const { cur, err, controls } = useDemo(1)
  return (
    <Demo title="紧凑步骤条 · Inline" meta="顶栏同款" level="L2" desc="单行展示全部步骤名，用于步骤流页面顶栏右侧；已完成步骤可点击回跳。">
      <ol className="flex min-w-0 flex-wrap items-center gap-2">
        {STEPS.map((st, i) => {
          const s = statusOf(i, cur, err)
          return (
            <li key={st.title} className="flex shrink-0 items-center gap-2">
              {i > 0 && <span className={`h-px w-5 ${ease} ${s === 'todo' ? 'bg-line-2' : 'bg-accent'}`} />}
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className={`num grid size-5 place-items-center rounded-full text-[11px] font-bold ${ease} ${s === 'done' ? 'bg-accent text-white' : s === 'current' ? 'bg-accent text-white shadow-[0_0_0_4px_var(--accent-soft)]' : s === 'error' ? 'bg-danger text-white' : 'bg-surface-3 text-fg-3'}`}>
                  {s === 'done' ? <Check size={11} strokeWidth={3} /> : s === 'error' ? <X size={11} strokeWidth={3} /> : i + 1}
                </span>
                <span className={`text-[13px] ${s === 'current' ? 'font-bold text-fg' : s === 'error' ? 'font-bold text-danger' : s === 'done' ? 'text-fg-2' : 'text-fg-3'}`}>{st.title}</span>
              </span>
            </li>
          )
        })}
      </ol>
      {controls}
    </Demo>
  )
}

export function Steps() {
  const compact = useCompact()
  return (
    <div className="g-sec flex flex-col gap-4">
      <div style={cols(2, 1, compact)}>
        <StepCount />
        <StepInline />
      </div>
    </div>
  )
}

export default Steps
