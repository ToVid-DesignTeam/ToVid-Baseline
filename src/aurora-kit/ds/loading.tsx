import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, FileText, Film, Loader2, Music, RefreshCw, Sparkles, Wand2, X } from './icons'
import { Panel } from './ui'
import { Btn } from './components'
import { cols, useCompact } from './layout'

const ease = 'ease-[var(--ease-ui8)]'

/* ---------------- 基础指示器 ---------------- */
const Spinner = ({ size = 20, className = '' }: { size?: number; className?: string }) => <Loader2 size={size} className={`animate-spin text-accent ${className}`} aria-hidden />

export function Ring({ size = 28, stroke = 3 }: { size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="animate-spin [animation-duration:900ms]" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * 0.28} ${c}`} />
    </svg>
  )
}

const Dots = () => (
  <span className="inline-flex items-center gap-1" aria-hidden>
    {[0, 1, 2].map((i) => (
      <span key={i} className="size-1.5 rounded-full bg-accent" style={{ animation: `dots 1.2s ${i * 0.16}s infinite ease-in-out` }} />
    ))}
  </span>
)

export function ProgressRing({ value, size = 56 }: { value: number; size?: number }) {
  const s = 4
  const r = (size - s) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={s} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={s} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className={`transition-[stroke-dashoffset] duration-300 ${ease}`} />
      </svg>
      <span className="num absolute text-[14px] font-bold">{Math.round(value)}%</span>
    </span>
  )
}

/** 循环递增的演示进度 */
function useTicker(speed = 1.2) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setV((x) => (x >= 100 ? 0 : Math.min(100, x + speed + Math.random() * 2))), 120)
    return () => clearInterval(t)
  }, [speed])
  return v
}

const Label = ({ children }: { children: ReactNode }) => <div className="mb-2.5 text-[11px] font-semibold tracking-[0.06em] text-fg-3 uppercase">{children}</div>

/* ---------------- 1 · 局部组件 Loading ---------------- */
function Local() {
  const v = useTicker()
  const [btn, setBtn] = useState(false)
  const [card, setCard] = useState(false)
  const run = (set: (b: boolean) => void) => {
    set(true)
    setTimeout(() => set(false), 1800)
  }
  return (
    <Panel title="局部组件 Loading · Inline" meta="不阻断其他操作">
      <div className="flex flex-col gap-5">
        <div>
          <Label>指示器</Label>
          <div className="flex flex-wrap items-center gap-6">
            <Spinner size={16} />
            <Spinner size={24} />
            <Ring />
            <Dots />
            <ProgressRing value={v} />
          </div>
        </div>
        <div>
          <Label>进度条</Label>
          <div className="flex flex-col gap-3">
            <div className="h-1 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full w-1/3 rounded-full bg-accent" style={{ animation: 'load-indet 1.3s ease-in-out infinite' }} />
            </div>
            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                <div className="h-full rounded-full bg-accent transition-[width] duration-150" style={{ width: `${v}%` }} />
              </div>
              <span className="num w-10 text-right text-[13px] font-semibold text-fg-2">{Math.round(v)}%</span>
            </div>
          </div>
        </div>
        <div>
          <Label>按钮 / 区块</Label>
          <div className="flex flex-wrap items-start gap-4">
            <Btn aria-busy={btn} disabled={btn} onClick={() => run(setBtn)} className="min-w-28">
              {btn ? <Spinner size={15} className="!text-current" /> : <Sparkles size={15} />}
              {btn ? '生成中…' : '生成'}
            </Btn>
            <div className="relative h-24 min-w-0 flex-1 overflow-hidden rounded-md bg-surface-2 p-3">
              <div className="text-[13px] font-semibold">本月生成</div>
              <div className="num mt-1 text-[24px] font-bold">1,284</div>
              {card && (
                <div className="anim-fade-up absolute inset-0 grid place-items-center bg-[var(--surface-2)]/80 backdrop-blur-[2px]">
                  <span className="flex items-center gap-2 text-[12px] text-fg-2">
                    <Spinner size={16} />
                    刷新中
                  </span>
                </div>
              )}
              <button onClick={() => run(setCard)} aria-label="刷新" className="absolute top-2 right-2 grid size-7 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
                <RefreshCw size={14} className={card ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  )
}

/* ---------------- 2 · 流程阻断式 Loading ---------------- */
function Blocking() {
  const [open, setOpen] = useState(false)
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!open) return
    setV(0)
    const t = setInterval(() => setV((x) => Math.min(100, x + 4 + Math.random() * 6)), 160)
    return () => clearInterval(t)
  }, [open])
  useEffect(() => {
    if (v >= 100) {
      const t = setTimeout(() => setOpen(false), 450)
      return () => clearTimeout(t)
    }
  }, [v])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  return (
    <Panel title="流程阻断式 Loading · Blocking" meta="全屏遮罩，可取消">
      <div className="flex flex-col gap-4">
        <p className="text-[12.5px] text-fg-2">用于提交、支付、导出等必须等待结果才能继续的操作：遮罩锁定整个界面，给出明确进度和取消出口，完成后自动关闭。</p>
        {/* 静态预览 */}
        <div className="relative grid h-40 place-items-center overflow-hidden rounded-md bg-surface-2">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
          <div className="relative flex w-56 flex-col items-center gap-2.5 rounded-md bg-surface p-4 shadow-[var(--shadow-4)]">
            <Ring size={32} />
            <span className="text-[13px] font-semibold">正在导出视频…</span>
            <span className="num text-[12px] text-fg-3">64%</span>
          </div>
        </div>
        <div>
          <Btn onClick={() => setOpen(true)}>
            <Film size={15} />
            导出视频（演示）
          </Btn>
        </div>
      </div>
      {open &&
        createPortal(
          <div role="alertdialog" aria-modal aria-busy aria-label="正在导出视频" className="fixed inset-0 z-[100] grid place-items-center">
            <div className="anim-fade-up absolute inset-0 bg-black/55 backdrop-blur-sm" />
            <div className="anim-fade-up relative flex w-80 flex-col items-center gap-3 rounded-lg bg-surface p-6 text-center shadow-[var(--shadow-4)]">
              {v >= 100 ? (
                <span className="grid size-14 place-items-center rounded-full bg-success/15 text-success">
                  <Check size={26} strokeWidth={3} />
                </span>
              ) : (
                <ProgressRing value={v} />
              )}
              <div>
                <div className="text-[15px] font-bold">{v >= 100 ? '导出完成' : '正在导出视频…'}</div>
                <div className="mt-1 text-[12px] text-fg-3">请勿关闭页面，导出期间无法进行其他操作</div>
              </div>
              {v < 100 && (
                <Btn v="ghost" s="sm" onClick={() => setOpen(false)}>
                  取消导出
                </Btn>
              )}
            </div>
          </div>,
          document.body,
        )}
    </Panel>
  )
}

/* ---------------- 3 · 带工作流程 Loading ---------------- */
const FLOW = [
  { t: '解析需求', d: '理解提示词与参考素材', icon: <FileText size={15} />, ms: 1400 },
  { t: '生成脚本', d: '拆分 6 个分镜', icon: <Wand2 size={15} />, ms: 1800 },
  { t: '渲染画面', d: '逐帧生成 1080p 画面', icon: <Film size={15} />, ms: 2600 },
  { t: '智能配乐', d: '匹配节奏与情绪', icon: <Music size={15} />, ms: 1500 },
  { t: '合成输出', d: '编码 MP4', icon: <Sparkles size={15} />, ms: 1200 },
]
const ROW = 52
function Workflow() {
  const [st, setSt] = useState({ i: 0, p: 0 })
  const { i, p } = st
  const [sec, setSec] = useState(0)
  const start = useRef(Date.now())
  const done = i >= FLOW.length
  useEffect(() => {
    if (done) return
    const step = 100 / (FLOW[i].ms / 100)
    const t = setInterval(() => {
      setSt((x) => (x.p + step >= 100 ? { i: x.i + 1, p: 0 } : { i: x.i, p: x.p + step }))
      setSec(Math.floor((Date.now() - start.current) / 1000))
    }, 100)
    return () => clearInterval(t)
  }, [i, done])
  const total = done ? 100 : Math.round(((i + p / 100) / FLOW.length) * 100)
  const restart = () => {
    start.current = Date.now()
    setSec(0)
    setSt({ i: 0, p: 0 })
  }
  return (
    <Panel title="带工作流程 Loading · Workflow" meta="多阶段任务">
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <ProgressRing value={total} size={64} />
        <div>
          <div className="text-[14px] font-bold">{done ? '视频已生成' : `${FLOW[i].t}中…`}</div>
          <div className="mt-0.5 text-[12px] text-fg-3">
            第 <span className="num text-fg-2">{Math.min(i + 1, FLOW.length)}</span> / <span className="num">{FLOW.length}</span> 步 · 已用时 <span className="num text-fg-2">{sec}s</span>
          </div>
        </div>
        {/* 滚动窗口：当前步骤始终位于中间行，已完成的向上滚出 */}
        <div className="relative w-full max-w-[360px] overflow-hidden" style={{ height: ROW * 3, maskImage: 'linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)' }}>
          <ol className="transition-transform duration-500 ease-[var(--ease-ui8)]" style={{ transform: `translateY(${(1 - Math.min(i, FLOW.length - 1)) * ROW}px)` }}>
            {FLOW.map((f, k) => {
              const s = k < i ? 'done' : k === i ? 'run' : 'todo'
              return (
                <li key={f.t} className={`flex items-center gap-3 rounded-sm px-3 text-left transition-all duration-500 ${s === 'run' ? 'bg-accent-soft' : 'opacity-70'}`} style={{ height: ROW }}>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-300 ${s === 'done' ? 'bg-accent text-white' : s === 'run' ? 'bg-surface text-accent' : 'bg-surface-2 text-fg-3'}`}>
                    {s === 'done' ? <Check size={14} strokeWidth={3} /> : s === 'run' ? <Spinner size={15} /> : f.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[13px] font-semibold ${s === 'todo' ? 'text-fg-3' : 'text-fg'}`}>{f.t}</div>
                    <div className="truncate text-[11.5px] text-fg-3">{f.d}</div>
                  </div>
                  <span className={`num shrink-0 text-[12px] ${s === 'done' ? 'text-success' : s === 'run' ? 'text-accent' : 'text-fg-3'}`}>{s === 'done' ? '完成' : s === 'run' ? `${Math.round(p)}%` : '等待'}</span>
                </li>
              )
            })}
          </ol>
        </div>
        <Btn v="secondary" s="sm" onClick={restart}>
          <RefreshCw size={13} />
          重新开始
        </Btn>
      </div>
    </Panel>
  )
}

/* ---------------- 4 · 骨架屏 ---------------- */
const Sk = ({ className = '' }: { className?: string }) => <div className={`skeleton rounded-xs ${className}`} />

export function Skeletons() {
  const [loading, setLoading] = useState(true)
  const compact = useCompact()
  useEffect(() => {
    if (!loading) return
    const t = setTimeout(() => setLoading(false), 2200)
    return () => clearTimeout(t)
  }, [loading])
  const items = [
    { t: '雨夜东京 · 赛博街景', d: '视频 · 02:48', img: 'photo-1601042879364-f3947d3f9c16' },
    { t: '凌 · 虚拟主播', d: '数字人 · 1080p', img: 'photo-1664309389073-72bf57cbb8f1' },
    { t: '流体渐变 · Purple Wave', d: '图片 · 8000×6000', img: 'photo-1620641788421-7a1c342ea42e' },
    { t: '霓虹招牌延时', d: '视频 · 00:36', img: 'photo-1542902093-d55926049754' },
    { t: '柔雾 · 薰衣草渐变', d: '图片 · 6000×4000', img: 'photo-1635776063328-153b13e3c245' },
    { t: '岚 · 品牌代言人', d: '数字人 · 4K', img: 'photo-1611407278462-30bc4aaafbbd' },
    { t: '夜行人潮 · 慢镜', d: '视频 · 01:12', img: 'photo-1519608487953-e999c86e7455' },
    { t: '雨伞与街灯', d: '图片 · 5472×3648', img: 'photo-1580895456895-cfdf02e4c23f' },
    { t: '绯 · 数字导购', d: '数字人 · 1080p', img: 'photo-1710757885750-d93707231791' },
    { t: 'Midnight Drive', d: '视频 · 03:42', img: 'photo-1601042879364-f3947d3f9c16' },
    { t: '紫雾 · 抽象纹理', d: '图片 · 4000×4000', img: 'photo-1620641788421-7a1c342ea42e' },
    { t: '霓虹雨巷', d: '视频 · 00:58', img: 'photo-1542902093-d55926049754' },
  ]
  return (
    <Panel
      title="骨架屏 · Skeleton"
      meta={
        <Btn v="ghost" s="sm" onClick={() => setLoading(true)} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          重新加载
        </Btn>
      }
    >
      <p className="mb-4 text-[12.5px] text-fg-2">首次加载内容区时使用：骨架与真实内容尺寸一致，加载完成后原位替换，避免布局跳动。</p>
      <div style={cols(4, 4, compact)}>
        {items.map((it, k) => (
          <div key={k} className="overflow-hidden rounded-md bg-surface-2">
            {loading ? (
              <>
                <Sk className="aspect-[2/1] !rounded-none" />
                <div className="space-y-2 p-3">
                  <Sk className="h-3.5 w-3/4" />
                  <Sk className="h-3 w-1/2" />
                </div>
              </>
            ) : (
              <div className="anim-fade-up">
                <img src={`https://images.unsplash.com/${it.img}?auto=format&fit=crop&w=480&q=70`} alt="" className="aspect-[2/1] w-full object-cover" />
                <div className="p-3">
                  <div className="truncate text-[13.5px] leading-[14px] font-semibold">{it.t}</div>
                  <div className="mt-2 text-[11.5px] leading-3 text-fg-3">{it.d}</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Panel>
  )
}

/* ---------------- 规范 ---------------- */
function Rules() {
  const list: [string, string, string][] = [
    ['< 300ms', '不显示 Loading', '避免一闪而过的闪烁'],
    ['300ms – 2s', '局部指示器', '按钮内转圈、区块遮罩、顶部细进度条'],
    ['2s – 10s', '骨架屏 / 进度条', '首次加载用骨架；可计算进度时显示百分比'],
    ['> 10s', '工作流程 Loading', '拆分阶段、显示用时，可后台继续'],
    ['必须等待', '阻断式 Loading', '锁定界面，提供取消出口'],
  ]
  return (
    <Panel title="使用规则" meta="按等待时长选择">
      <div className="divide-y divide-line">
        {list.map(([a, b, c]) => (
          <div key={a} className="flex items-center gap-4 py-2.5 text-[12.5px]">
            <span className="num w-24 shrink-0 font-semibold text-accent">{a}</span>
            <span className="w-32 shrink-0 font-semibold">{b}</span>
            <span className="text-fg-3">{c}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function Loading() {
  const compact = useCompact()
  return (
    <div className="g-sec flex flex-col gap-4">
      <div style={cols(2, 1, compact)}>
        <Local />
        <Blocking />
      </div>
      <div style={cols(2, 1, compact)}>
        <Workflow />
        <Rules />
      </div>
      <Skeletons />
    </div>
  )
}

export default Loading
