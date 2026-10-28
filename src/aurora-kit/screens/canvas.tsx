import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowRightCircle,
  Bot,
  BoxSelect,
  Cable,
  Check,
  ChevronDown,
  Code,
  FileText,
  GitBranch,
  GitMerge,
  Hand,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Lock,
  Maximize,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Play,
  Plus,
  Redo2,
  Repeat,
  Shuffle,
  Trash2,
  TriangleAlert,
  Undo2,
  Unlock,
  Video,
  Zap,
  type LucideIcon,
} from '../ds/icons'
import { Panel } from '../ds/ui'
import { FIELD_GAP, Field } from '../ds/forms'
import { nn, useCompact } from '../ds/layout'

/* ================= 画布专属规格 ================= */
const GRID = 20 // 网格间距，与 4px 间距体系对齐
const NODE_W = 272 // 节点宽度：资源卡片标准宽度范围内
const HEAD_H = 40 // 头部高度
const PORT_TOP = 12 // 内容区内边距
const PORT_ROW = 24 // 连接桩行高
const HANDLE = 12 // 连接桩直径
const PREVIEW_H = 140 // 预览区最大高度
const MINI = { w: 200, h: 128 }
const ZMIN = 0.3
const ZMAX = 2

import { toast } from '../ds/feedback'

/* ================= 节点类型 ================= */
type PortKind = 'text' | 'image' | 'video' | 'data' | 'any'
type Port = { id: string; label: string; kind: PortKind }
type TypeId = 'trigger' | 'agent' | 'text' | 'image' | 'video' | 'condition' | 'transform' | 'output' | 'code' | 'loop' | 'merge'
type TypeDef = { label: string; en: string; icon: LucideIcon; color: string; tint: boolean; group: string; ins: Port[]; outs: Port[]; preview?: 'text' | 'image' | 'video' }

// 类型色只取 6 种功能色令牌，其余为中性色
const types: Record<TypeId, TypeDef> = {
  trigger: { label: '触发器', en: 'Trigger', icon: Zap, color: 'var(--warning)', tint: true, group: '流程', ins: [], outs: [{ id: 'start', label: '开始', kind: 'any' }] },
  agent: { label: 'AI 智能体', en: 'Agent', icon: Bot, color: 'var(--accent)', tint: true, group: 'AI', ins: [{ id: 'in', label: '输入', kind: 'any' }], outs: [{ id: 'copy', label: '文案要点', kind: 'text' }, { id: 'prompt', label: '画面提示词', kind: 'text' }] },
  text: { label: '文案生成', en: 'Text Gen', icon: FileText, color: 'var(--info)', tint: true, group: 'AI', ins: [{ id: 'prompt', label: '提示词', kind: 'text' }], outs: [{ id: 'text', label: '文案', kind: 'text' }], preview: 'text' },
  image: { label: '图片生成', en: 'Image Gen', icon: ImageIcon, color: 'var(--pink)', tint: true, group: 'AI', ins: [{ id: 'prompt', label: '提示词', kind: 'text' }], outs: [{ id: 'image', label: '图片', kind: 'image' }], preview: 'image' },
  video: { label: '视频生成', en: 'Video Gen', icon: Video, color: 'var(--violet)', tint: true, group: 'AI', ins: [{ id: 'image', label: '首帧', kind: 'image' }, { id: 'prompt', label: '运镜', kind: 'text' }], outs: [{ id: 'video', label: '视频', kind: 'video' }], preview: 'video' },
  condition: { label: '条件判断', en: 'Condition', icon: GitBranch, color: 'var(--warning)', tint: true, group: '流程', ins: [{ id: 'in', label: '输入', kind: 'any' }], outs: [{ id: 'yes', label: '是', kind: 'any' }, { id: 'no', label: '否', kind: 'any' }] },
  transform: { label: '数据转换', en: 'Transform', icon: Shuffle, color: 'var(--success)', tint: true, group: '数据', ins: [{ id: 'in', label: '数据', kind: 'data' }], outs: [{ id: 'out', label: '结果', kind: 'data' }] },
  output: { label: '输出', en: 'Output', icon: ArrowRightCircle, color: 'var(--text-secondary)', tint: false, group: '流程', ins: [{ id: 'text', label: '文案', kind: 'text' }, { id: 'image', label: '图片', kind: 'image' }, { id: 'video', label: '视频', kind: 'video' }], outs: [] },
  code: { label: '代码', en: 'Code', icon: Code, color: 'var(--text-secondary)', tint: false, group: '数据', ins: [{ id: 'in', label: '输入', kind: 'any' }], outs: [{ id: 'out', label: '输出', kind: 'any' }] },
  loop: { label: '循环', en: 'Loop', icon: Repeat, color: 'var(--warning)', tint: true, group: '流程', ins: [{ id: 'list', label: '列表', kind: 'data' }], outs: [{ id: 'item', label: '单项', kind: 'any' }] },
  merge: { label: '合并', en: 'Merge', icon: GitMerge, color: 'var(--info)', tint: true, group: '数据', ins: [{ id: 'a', label: 'A', kind: 'any' }, { id: 'b', label: 'B', kind: 'any' }], outs: [{ id: 'out', label: '合并结果', kind: 'any' }] },
}
const portColor: Record<PortKind, string> = { text: 'var(--info)', image: 'var(--pink)', video: 'var(--accent)', data: 'var(--success)', any: 'var(--accent)' }

/* ================= 数据 ================= */
type Status = 'idle' | 'running' | 'success' | 'error' | 'disabled'
type Node = { id: string; type: TypeId; x: number; y: number; title: string; collapsed?: boolean; status: Status; done?: boolean; error?: string }
type Edge = { id: string; from: string; fp: string; to: string; tp: string; label?: string }
type View = { x: number; y: number; k: number }

const IMG = 'https://images.unsplash.com/photo-1601042879364-f3947d3f9c16?auto=format&fit=crop&w=640&q=75'

const initNodes: Node[] = [
  { id: 'n1', type: 'trigger', x: 60, y: 220, title: '手动触发', status: 'idle' },
  { id: 'n2', type: 'agent', x: 400, y: 140, title: '创意策划 Agent', status: 'idle' },
  { id: 'n3', type: 'text', x: 760, y: 20, title: '小红书文案', status: 'idle' },
  { id: 'n4', type: 'image', x: 760, y: 360, title: '海报生成', status: 'idle' },
  { id: 'n5', type: 'video', x: 1120, y: 420, title: '短视频生成', status: 'idle' },
  { id: 'n6', type: 'output', x: 1120, y: 100, title: '发布到素材库', status: 'idle' },
]
const initEdges: Edge[] = [
  { id: 'e1', from: 'n1', fp: 'start', to: 'n2', tp: 'in' },
  { id: 'e2', from: 'n2', fp: 'copy', to: 'n3', tp: 'prompt' },
  { id: 'e3', from: 'n2', fp: 'prompt', to: 'n4', tp: 'prompt' },
  { id: 'e4', from: 'n4', fp: 'image', to: 'n5', tp: 'image' },
  { id: 'e5', from: 'n3', fp: 'text', to: 'n6', tp: 'text' },
  { id: 'e6', from: 'n4', fp: 'image', to: 'n6', tp: 'image', label: '封面' },
]

/* ================= 几何 ================= */
const portY = (n: Node, i: number) => (n.collapsed ? HEAD_H / 2 : HEAD_H + PORT_TOP + PORT_ROW / 2 + i * PORT_ROW)
const portPos = (n: Node, pid: string, side: 'in' | 'out') => {
  const list = side === 'in' ? types[n.type].ins : types[n.type].outs
  const i = Math.max(0, list.findIndex((p) => p.id === pid))
  return { x: side === 'in' ? n.x : n.x + NODE_W, y: n.y + portY(n, i) }
}
const bezier = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const dx = Math.max(60, Math.abs(b.x - a.x) * 0.5)
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`
}
const nodeH = (n: Node) => {
  if (n.collapsed) return HEAD_H
  const t = types[n.type]
  const rows = Math.max(t.ins.length, t.outs.length)
  return HEAD_H + PORT_TOP * 2 + rows * PORT_ROW + 96 + (t.preview ? PREVIEW_H + 12 : 0) + 40
}
const snap = (v: number) => Math.round(v / GRID) * GRID

/* ================= 小组件 ================= */
function ToolBtn({ icon: I, label, active, onClick, disabled }: { icon: LucideIcon; label: string; active?: boolean; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-8 shrink-0 place-items-center rounded-sm transition-colors duration-150 disabled:opacity-35 ${active ? 'bg-accent-soft text-accent' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'}`}
    >
      <I size={16} strokeWidth={1.8} />
    </button>
  )
}
const Sep = ({ v = true }: { v?: boolean }) => <span className={v ? 'mx-1 h-5 w-px bg-[var(--border)]' : 'my-1 h-px w-5 bg-[var(--border)]'} />

/* ================= 节点卡片 ================= */
const statusText: Record<Status, string> = { idle: '待运行', running: '运行中', success: '已完成', error: '运行失败', disabled: '已禁用' }
const statusDot: Record<Status, string> = { idle: 'bg-[var(--text-tertiary)]', running: 'bg-accent animate-pulse', success: 'bg-success', error: 'bg-danger', disabled: 'bg-[var(--text-tertiary)]' }

function NodeCard({
  n,
  selected,
  connected,
  onHeadDown,
  onSelect,
  onToggle,
  onRun,
  onMenu,
  onPortDown,
  locked,
  zoom,
  menuOpen,
  menu,
}: {
  n: Node
  selected: boolean
  connected: Set<string>
  onHeadDown: (e: React.PointerEvent) => void
  onSelect: (e: React.PointerEvent) => void
  onToggle: () => void
  onRun: () => void
  onMenu: () => void
  onPortDown: (e: React.PointerEvent, pid: string) => void
  locked: boolean
  zoom: number
  menuOpen: boolean
  menu: ReactNode
}) {
  const t = types[n.type]
  const I = t.icon
  const st = n.status
  const rows = Math.max(t.ins.length, t.outs.length)
  const ring =
    st === 'running'
      ? 'border-accent [animation:node-breathe_1.6s_ease-in-out_infinite]'
      : st === 'success'
        ? 'border-success shadow-[0_0_0_4px_color-mix(in_srgb,var(--success)_18%,transparent),var(--shadow-md)]'
        : st === 'error'
          ? 'border-danger shadow-[0_0_0_4px_color-mix(in_srgb,var(--error)_18%,transparent),var(--shadow-md)]'
          : st === 'disabled'
            ? 'border-[var(--border-subtle)] opacity-45 shadow-none'
            : selected
              ? 'border-accent bg-[var(--surface-hover)] shadow-[var(--shadow-focus)] outline-1 outline-accent'
              : 'border-[var(--border)] shadow-[var(--shadow-md)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:shadow-[var(--shadow-lg)]'

  const handle = (p: Port, side: 'in' | 'out', i: number) => {
    const key = `${n.id}:${p.id}:${side}`
    const on = side === 'out' || connected.has(key)
    return (
      <span
        key={key}
        data-port={side === 'in' ? `${n.id}:${p.id}` : undefined}
        onPointerDown={side === 'out' ? (e) => onPortDown(e, p.id) : undefined}
        title={`${p.label} · ${p.kind}`}
        className={`absolute z-10 rounded-full border-2 transition-[box-shadow,transform] duration-150 hover:scale-125 hover:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_30%,transparent)] ${side === 'out' ? 'cursor-crosshair' : ''}`}
        style={{
          width: HANDLE,
          height: HANDLE,
          top: portY(n, i) - HANDLE / 2,
          [side === 'in' ? 'left' : 'right']: -HANDLE / 2 - 1,
          borderColor: portColor[p.kind],
          background: on ? portColor[p.kind] : 'var(--surface)',
        }}
      />
    )
  }

  return (
    <div
      data-node={n.id}
      onPointerDown={onSelect}
      className={`group/n absolute rounded-md border bg-surface transition-[background-color,border-color,box-shadow,opacity] duration-200 ${ring} ${st === 'disabled' ? 'pointer-events-none' : ''}`}
      style={{ left: n.x, top: n.y, width: NODE_W }}
    >
      {/* Header */}
      <div
        onPointerDown={onHeadDown}
        className={`flex items-center gap-2 px-3 ${n.collapsed ? 'rounded-md' : 'rounded-t-md border-b border-[var(--border)]'} ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`}
        style={{ height: HEAD_H, background: t.tint ? `color-mix(in srgb, ${t.color} 9%, var(--surface-elevated))` : 'var(--surface-elevated)' }}
      >
        {st === 'running' ? <Loader2 size={15} className="shrink-0 animate-spin text-accent" /> : st === 'success' ? <Check size={15} className="shrink-0 text-success" /> : st === 'error' ? <TriangleAlert size={15} className="shrink-0 text-danger" /> : <I size={15} strokeWidth={2} className="shrink-0" style={{ color: t.color }} />}
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[var(--text-primary)]">{n.title}</span>
        <button onPointerDown={(e) => e.stopPropagation()} onClick={onToggle} aria-label={n.collapsed ? '展开' : '折叠'} className="grid size-6 place-items-center rounded-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]">
          <ChevronDown size={14} className={`transition-transform duration-300 ease-[var(--ease-ui8)] ${n.collapsed ? '-rotate-90' : ''}`} />
        </button>
        <div className="relative">
          <button onPointerDown={(e) => e.stopPropagation()} onClick={onMenu} aria-label="更多" className="grid size-6 place-items-center rounded-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]">
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && menu}
        </div>
      </div>

      {/* 连接桩 */}
      {t.ins.map((p, i) => handle(p, 'in', i))}
      {t.outs.map((p, i) => handle(p, 'out', i))}

      {/* 折叠动画：grid-rows 0fr ↔ 1fr */}
      <div className="grid transition-[grid-template-rows] duration-300 ease-[var(--ease-ui8)]" style={{ gridTemplateRows: n.collapsed ? '0fr' : '1fr' }}>
        <div className="min-h-0 overflow-hidden">
          {/* Body */}
          <div className="p-3" onPointerDown={(e) => e.stopPropagation()} onWheel={(e) => !e.ctrlKey && e.stopPropagation()}>
            <div style={{ height: rows * PORT_ROW }} className="relative">
              {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)]" style={{ height: PORT_ROW }}>
                  <span className="pl-1">{t.ins[i]?.label}</span>
                  <span className="pr-1">{t.outs[i]?.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-col" style={{ gap: FIELD_GAP, ['--cut' as string]: 'var(--surface)' } as CSSProperties}>
              <NodeFields n={n} />
            </div>
            {t.preview && (
              <div className="mt-3 overflow-hidden rounded-sm bg-[var(--canvas-bg)]" style={{ height: PREVIEW_H }}>
                {n.done && t.preview === 'image' ? (
                  <img src={IMG} alt="生成结果" draggable={false} className="anim-fade-up size-full object-cover" />
                ) : n.done && t.preview === 'text' ? (
                  <p className="anim-fade-up scroll-hover h-full overflow-y-auto p-3 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">雨夜的东京，霓虹在积水里碎成星河 ✨ 这套赛博街景海报用 3 种紫调重新定义「夜」……#城市夜景 #赛博朋克</p>
                ) : (
                  <div className="grid size-full place-items-center text-[var(--text-tertiary)]">
                    {t.preview === 'video' ? <Video size={22} strokeWidth={1.6} /> : t.preview === 'image' ? <ImageIcon size={22} strokeWidth={1.6} /> : <FileText size={22} strokeWidth={1.6} />}
                  </div>
                )}
              </div>
            )}
          </div>
          {/* Footer */}
          <div className="flex h-10 items-center gap-2 border-t border-[var(--border)] px-3" onPointerDown={(e) => e.stopPropagation()}>
            <span className={`size-1.5 rounded-full ${statusDot[st]}`} />
            <span className={`min-w-0 flex-1 truncate text-[11px] ${st === 'error' ? 'text-danger' : 'text-[var(--text-secondary)]'}`}>{st === 'error' ? n.error : statusText[st]}</span>
            <button onClick={onRun} disabled={st === 'running'} aria-label="运行节点" className="grid size-6 place-items-center rounded-xs text-accent transition-colors hover:bg-accent-soft disabled:opacity-40">
              <Play size={13} fill="currentColor" />
            </button>
          </div>
        </div>
      </div>
      {zoom < 0.45 && <div className="pointer-events-none absolute inset-0 rounded-md" />}
    </div>
  )
}

function NodeFields({ n }: { n: Node }) {
  switch (n.type) {
    case 'trigger':
      return <Field layout="inline" kind="select" label="方式" value="手动" options={['手动', '定时', 'Webhook']} />
    case 'agent':
      return (
        <>
          <Field layout="inline" kind="select" label="模型" value="Aurora-Pro" options={['Aurora-Pro', 'Aurora-Lite', 'GPT-4o']} />
          <Field layout="inline" kind="textarea" label="角色" value="你是一位擅长城市夜景题材的内容策划…" />
        </>
      )
    case 'text':
      return <Field layout="inline" kind="select" label="风格" value="小红书" options={['小红书', '公众号', '微博']} />
    case 'image':
      return <Field layout="inline" kind="select" label="尺寸" value="3:4 · 1024" options={['1:1 · 1024', '3:4 · 1024', '16:9 · 1280']} />
    case 'video':
      return <Field layout="inline" kind="select" label="时长" value="5 秒" options={['5 秒', '10 秒', '15 秒']} />
    case 'output':
      return <Field layout="inline" kind="select" label="目标" value="素材库 / 6 月" options={['素材库 / 6 月', '草稿箱']} />
    default:
      return <Field layout="inline" label="参数" placeholder="配置…" />
  }
}

/* ================= 画布 ================= */
type Tool = 'select' | 'box' | 'hand' | 'connect'

function WorkflowCanvas() {
  const wrap = useRef<HTMLDivElement>(null)
  const [nodes, setNodes] = useState<Node[]>(initNodes)
  const [edges, setEdges] = useState<Edge[]>(initEdges)
  const [view, setView] = useState<View>({ x: 40, y: 60, k: 0.8 })
  const [sel, setSel] = useState<string[]>([])
  const [selEdge, setSelEdge] = useState<string | null>(null)
  const [hoverEdge, setHoverEdge] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const [locked, setLocked] = useState(false)
  const [temp, setTemp] = useState<{ a: { x: number; y: number }; b: { x: number; y: number } } | null>(null)
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const [draggingIds, setDraggingIds] = useState<string[]>([])
  const [menu, setMenu] = useState<string | null>(null)
  const [ctx, setCtx] = useState<{ sx: number; sy: number; wx: number; wy: number } | null>(null)
  const [running, setRunning] = useState(false)
  const [size, setSize] = useState({ w: 1000, h: 640 })
  const space = useRef(false)
  const clip = useRef<Node[]>([])
  const past = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const future = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const live = useRef({ nodes, edges, view })
  live.current = { nodes, edges, view }
  const [, force] = useState(0)

  const commit = useCallback(() => {
    past.current.push({ nodes: live.current.nodes, edges: live.current.edges })
    if (past.current.length > 50) past.current.shift()
    future.current = []
    force((x) => x + 1)
  }, [])
  const undo = () => {
    const p = past.current.pop()
    if (!p) return
    future.current.push({ nodes, edges })
    setNodes(p.nodes)
    setEdges(p.edges)
  }
  const redo = () => {
    const f = future.current.pop()
    if (!f) return
    past.current.push({ nodes, edges })
    setNodes(f.nodes)
    setEdges(f.edges)
  }

  useEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const toWorld = (cx: number, cy: number) => {
    const r = wrap.current!.getBoundingClientRect()
    const v = live.current.view
    return { x: (cx - r.left - v.x) / v.k, y: (cy - r.top - v.y) / v.k }
  }
  const zoomAt = (k: number, sx = size.w / 2, sy = size.h / 2) =>
    setView((v) => {
      const nk = Math.min(ZMAX, Math.max(ZMIN, k))
      return { k: nk, x: sx - ((sx - v.x) / v.k) * nk, y: sy - ((sy - v.y) / v.k) * nk }
    })

  // Ctrl/Cmd + 滚轮缩放；普通滚轮平移
  useEffect(() => {
    const el = wrap.current!
    const on = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) {
        const v = live.current.view
        zoomAt(v.k * Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top)
      } else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }))
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [size]) // eslint-disable-line react-hooks/exhaustive-deps

  const fit = useCallback(() => {
    const ns = live.current.nodes
    if (!ns.length) return
    const x0 = Math.min(...ns.map((n) => n.x)),
      y0 = Math.min(...ns.map((n) => n.y))
    const x1 = Math.max(...ns.map((n) => n.x + NODE_W)),
      y1 = Math.max(...ns.map((n) => n.y + nodeH(n)))
    const pad = 64
    const k = Math.min(ZMAX, Math.max(ZMIN, Math.min((size.w - pad * 2) / (x1 - x0), (size.h - pad * 2) / (y1 - y0))))
    setView({ k, x: (size.w - (x1 - x0) * k) / 2 - x0 * k, y: (size.h - (y1 - y0) * k) / 2 - y0 * k })
  }, [size])
  useEffect(() => {
    if (size.w > 0) fit()
  }, [size.w > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 平移 / 框选 ---------- */
  const onBgDown = (e: React.PointerEvent) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.bg) return
    setMenu(null)
    setCtx(null)
    wrap.current?.focus()
    if (e.button === 2) return
    const pan = tool === 'hand' || space.current || e.button === 1
    const sx = e.clientX,
      sy = e.clientY
    if (pan) {
      const v0 = live.current.view
      const move = (ev: PointerEvent) => setView({ ...v0, x: v0.x + ev.clientX - sx, y: v0.y + ev.clientY - sy })
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      return
    }
    setSel([])
    setSelEdge(null)
    const r = wrap.current!.getBoundingClientRect()
    const b0 = { x0: sx - r.left, y0: sy - r.top, x1: sx - r.left, y1: sy - r.top }
    setBox(b0)
    const move = (ev: PointerEvent) => setBox({ ...b0, x1: ev.clientX - r.left, y1: ev.clientY - r.top })
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      const v = live.current.view
      const a = { x: (Math.min(b0.x0, ev.clientX - r.left) - v.x) / v.k, y: (Math.min(b0.y0, ev.clientY - r.top) - v.y) / v.k }
      const b = { x: (Math.max(b0.x0, ev.clientX - r.left) - v.x) / v.k, y: (Math.max(b0.y0, ev.clientY - r.top) - v.y) / v.k }
      if (Math.abs(b.x - a.x) > 4) setSel(live.current.nodes.filter((n) => n.x < b.x && n.x + NODE_W > a.x && n.y < b.y && n.y + nodeH(n) > a.y).map((n) => n.id))
      setBox(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 节点拖拽（Alt 复制） ---------- */
  const onHeadDown = (n: Node) => (e: React.PointerEvent) => {
    if (e.button !== 0 || locked || tool === 'hand') return
    e.stopPropagation()
    setMenu(null)
    let ids = sel.includes(n.id) ? sel : [n.id]
    commit()
    if (e.altKey) {
      const copies = live.current.nodes.filter((x) => ids.includes(x.id)).map((x) => ({ ...x, id: `n${Date.now().toString(36)}${x.id}`, status: 'idle' as Status, done: false }))
      setNodes((ns) => [...ns, ...copies])
      ids = copies.map((c) => c.id)
    }
    setSel(ids)
    setDraggingIds(ids)
    const start = toWorld(e.clientX, e.clientY)
    const origin = new Map(live.current.nodes.filter((x) => ids.includes(x.id)).map((x) => [x.id, { x: x.x, y: x.y }]))
    if (e.altKey) ids.forEach((id) => origin.set(id, { x: n.x, y: n.y }))
    const move = (ev: PointerEvent) => {
      const p = toWorld(ev.clientX, ev.clientY)
      const dx = p.x - start.x,
        dy = p.y - start.y
      setNodes((ns) => ns.map((x) => (origin.has(x.id) ? { ...x, x: snap(origin.get(x.id)!.x + dx), y: snap(origin.get(x.id)!.y + dy) } : x)))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setDraggingIds([])
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 连线：输出桩 → 输入桩 ---------- */
  const onPortDown = (n: Node) => (e: React.PointerEvent, pid: string) => {
    if (locked) return
    e.stopPropagation()
    const a = portPos(n, pid, 'out')
    setTemp({ a, b: a })
    const move = (ev: PointerEvent) => setTemp({ a, b: toWorld(ev.clientX, ev.clientY) })
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setTemp(null)
      const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-port]')
      if (!target) return
      const [to, tp] = target.dataset.port!.split(':')
      if (to === n.id) return
      commit()
      setEdges((es) => [...es.filter((x) => !(x.to === to && x.tp === tp)), { id: `e${Date.now().toString(36)}`, from: n.id, fp: pid, to, tp }])
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 编辑操作 ---------- */
  const del = useCallback(() => {
    if (locked) return
    if (selEdge) {
      commit()
      setEdges((es) => es.filter((x) => x.id !== selEdge))
      setSelEdge(null)
    } else if (sel.length) {
      commit()
      setNodes((ns) => ns.filter((x) => !sel.includes(x.id)))
      setEdges((es) => es.filter((x) => !sel.includes(x.from) && !sel.includes(x.to)))
      setSel([])
    }
  }, [sel, selEdge, locked, commit])

  // 无坐标时添加到视口中心；右键菜单添加到点击位置
  const addNode = (type: TypeId, at?: { x: number; y: number }) => {
    commit()
    const r = wrap.current!.getBoundingClientRect()
    const c = at ?? toWorld(r.left + size.w / 2, r.top + size.h / 2)
    const id = `n${Date.now().toString(36)}`
    setNodes((ns) => [...ns, { id, type, title: types[type].label, x: snap(at ? c.x : c.x - NODE_W / 2), y: snap(at ? c.y : c.y - 80), status: 'idle' }])
    setSel([id])
    setCtx(null)
  }

  const autoLayout = () => {
    commit()
    const lvl = new Map<string, number>()
    const ins = (id: string) => edges.filter((e) => e.to === id).map((e) => e.from)
    const depth = (id: string, seen = new Set<string>()): number => {
      if (lvl.has(id)) return lvl.get(id)!
      if (seen.has(id)) return 0
      seen.add(id)
      const d = Math.max(-1, ...ins(id).map((p) => depth(p, seen))) + 1
      lvl.set(id, d)
      return d
    }
    nodes.forEach((n) => depth(n.id))
    const cols = new Map<number, Node[]>()
    nodes.forEach((n) => cols.set(lvl.get(n.id)!, [...(cols.get(lvl.get(n.id)!) ?? []), n]))
    const pos = new Map<string, { x: number; y: number }>()
    cols.forEach((list, d) => {
      let y = 0
      list.forEach((n) => {
        pos.set(n.id, { x: d * (NODE_W + 100), y })
        y += snap(nodeH(n) + 40)
      })
    })
    setNodes((ns) => ns.map((n) => ({ ...n, ...pos.get(n.id)! })))
    setTimeout(fit, 30)
  }

  /* ---------- 运行：按拓扑顺序依次执行 ---------- */
  const order = () => {
    const indeg = new Map(nodes.map((n) => [n.id, 0]))
    edges.forEach((e) => indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1))
    const qd = nodes.filter((n) => !indeg.get(n.id)).map((n) => n.id)
    const out: string[] = []
    while (qd.length) {
      const id = qd.shift()!
      out.push(id)
      edges.filter((e) => e.from === id).forEach((e) => {
        indeg.set(e.to, indeg.get(e.to)! - 1)
        if (!indeg.get(e.to)) qd.push(e.to)
      })
    }
    return out
  }
  const setStatus = (id: string, patch: Partial<Node>) => setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...patch } : n)))
  const runAll = async () => {
    if (running) return
    setRunning(true)
    setNodes((ns) => ns.map((n) => (n.status === 'disabled' ? n : { ...n, status: 'idle', done: false, error: undefined })))
    for (const id of order()) {
      const n = live.current.nodes.find((x) => x.id === id)
      if (!n || n.status === 'disabled') continue
      setStatus(id, { status: 'running' })
      await new Promise((r) => setTimeout(r, 900))
      if (n.type === 'video') {
        setStatus(id, { status: 'error', error: '视频额度不足 · 剩余 0 秒' })
        continue
      }
      setStatus(id, { status: 'success', done: true })
    }
    setRunning(false)
    toast.warning('工作流运行完成 · 1 个节点失败')
    // 成功态延迟后恢复默认
    setTimeout(() => setNodes((ns) => ns.map((n) => (n.status === 'success' ? { ...n, status: 'idle' } : n))), 2400)
  }
  const runOne = async (id: string) => {
    setStatus(id, { status: 'running' })
    await new Promise((r) => setTimeout(r, 900))
    setStatus(id, { status: 'success', done: true })
    setTimeout(() => setStatus(id, { status: 'idle' }), 2000)
  }

  /* ---------- 键盘 ---------- */
  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, textarea')) return
    const mod = e.metaKey || e.ctrlKey
    if (e.key === 'Escape') setCtx(null)
    else if (e.key === ' ') {
      space.current = true
      e.preventDefault()
    } else if (e.key === 'Delete' || e.key === 'Backspace') del()
    else if (mod && e.key.toLowerCase() === 'z') (e.shiftKey ? redo : undo)()
    else if (mod && e.key.toLowerCase() === 'c') clip.current = nodes.filter((n) => sel.includes(n.id))
    else if (mod && e.key.toLowerCase() === 'v' && clip.current.length && !locked) {
      commit()
      const copies = clip.current.map((n) => ({ ...n, id: `n${Date.now().toString(36)}${n.id}`, x: n.x + 40, y: n.y + 40, status: 'idle' as Status, done: false }))
      setNodes((ns) => [...ns, ...copies])
      setSel(copies.map((c) => c.id))
    } else if (e.key.toLowerCase() === 'v' && !mod) setTool('select')
    else if (e.key.toLowerCase() === 'h') setTool('hand')
  }

  /* ---------- 派生 ---------- */
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const connected = useMemo(() => new Set(edges.map((e) => `${e.to}:${e.tp}:in`)), [edges])
  const nodeMenu = (n: Node) => (
    <div onPointerDown={(e) => e.stopPropagation()} className="anim-fade-up absolute top-7 right-0 z-30 w-36 rounded-md bg-surface-3 p-1 shadow-[var(--shadow-xl)]">
      {[
        ['运行此节点', () => runOne(n.id)],
        ['复制', () => { commit(); setNodes((ns) => [...ns, { ...n, id: `n${Date.now().toString(36)}`, x: n.x + 40, y: n.y + 40, status: 'idle' }]) }],
        [n.status === 'disabled' ? '启用' : '禁用', () => setStatus(n.id, { status: n.status === 'disabled' ? 'idle' : 'disabled' })],
        ['删除', () => { commit(); setNodes((ns) => ns.filter((x) => x.id !== n.id)); setEdges((es) => es.filter((x) => x.from !== n.id && x.to !== n.id)) }],
      ].map(([t, f], i) => (
        <button key={t as string} onClick={() => { (f as () => void)(); setMenu(null) }} className={`flex w-full rounded-xs px-2.5 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--surface-hover)] ${i === 3 ? 'text-danger' : ''}`}>
          {t as string}
        </button>
      ))}
    </div>
  )

  // 小地图
  const mm = useMemo(() => {
    const vx0 = -view.x / view.k,
      vy0 = -view.y / view.k,
      vx1 = vx0 + size.w / view.k,
      vy1 = vy0 + size.h / view.k
    const xs = [...nodes.flatMap((n) => [n.x, n.x + NODE_W]), vx0, vx1]
    const ys = [...nodes.flatMap((n) => [n.y, n.y + nodeH(n)]), vy0, vy1]
    const x0 = Math.min(...xs) - 40,
      y0 = Math.min(...ys) - 40
    const s = Math.min(MINI.w / (Math.max(...xs) + 40 - x0), MINI.h / (Math.max(...ys) + 40 - y0))
    return { x0, y0, s, vp: { x: (vx0 - x0) * s, y: (vy0 - y0) * s, w: (vx1 - vx0) * s, h: (vy1 - vy0) * s } }
  }, [nodes, view, size])
  const onMini = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    const go = (cx: number, cy: number) => {
      const wx = (cx - r.left) / mm.s + mm.x0,
        wy = (cy - r.top) / mm.s + mm.y0
      setView((v) => ({ ...v, x: size.w / 2 - wx * v.k, y: size.h / 2 - wy * v.k }))
    }
    go(e.clientX, e.clientY)
    const move = (ev: PointerEvent) => go(ev.clientX, ev.clientY)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const groups = useMemo(() => {
    const m = new Map<string, TypeId[]>()
    ;(Object.keys(types) as TypeId[]).forEach((id) => m.set(types[id].group, [...(m.get(types[id].group) ?? []), id]))
    return [...m]
  }, [])
  const onContext = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement
    if (t !== e.currentTarget && !t.dataset.bg) return
    e.preventDefault()
    const r = wrap.current!.getBoundingClientRect()
    const w = toWorld(e.clientX, e.clientY)
    // 菜单贴边时向内收，避免溢出画布
    setCtx({ sx: Math.min(e.clientX - r.left, size.w - 232), sy: Math.min(e.clientY - r.top, size.h - 420), wx: w.x, wy: w.y })
  }

  const cursor = tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : tool === 'box' ? 'cursor-crosshair' : ''

  return (
    <div
      ref={wrap}
      tabIndex={0}
      onKeyDown={onKey}
      onKeyUp={(e) => e.key === ' ' && (space.current = false)}
      onPointerDown={onBgDown}
      onContextMenu={onContext}
      data-bg="1"
      className={`relative overflow-hidden rounded-lg outline-none select-none ${cursor}`}
      style={{
        height: 'max(640px, calc(100vh - 220px))',
        background: 'var(--canvas-bg)',
        backgroundImage: 'radial-gradient(var(--canvas-grid) 1.2px, transparent 1.2px)',
        backgroundSize: `${GRID * view.k}px ${GRID * view.k}px`,
        backgroundPosition: `${view.x}px ${view.y}px`,
      }}
    >
      {/* 世界层 */}
      <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }} data-bg="1">
        <svg className="pointer-events-none absolute overflow-visible" style={{ left: 0, top: 0, width: 1, height: 1 }}>
          {edges.map((e) => {
            const a = byId.get(e.from),
              b = byId.get(e.to)
            if (!a || !b) return null
            const p = portPos(a, e.fp, 'out'),
              q2 = portPos(b, e.tp, 'in')
            const d = bezier(p, q2)
            const run = b.status === 'running'
            const err = b.status === 'error'
            const hot = selEdge === e.id || hoverEdge === e.id
            const color = err ? 'var(--error)' : run || hot ? 'var(--accent)' : 'var(--border-strong)'
            return (
              <g key={e.id}>
                <path d={d} fill="none" stroke="transparent" strokeWidth={14} className="pointer-events-auto cursor-pointer" onPointerDown={(ev) => { ev.stopPropagation(); setSel([]); setSelEdge(e.id); wrap.current?.focus() }} onPointerEnter={() => setHoverEdge(e.id)} onPointerLeave={() => setHoverEdge(null)} />
                <path d={d} fill="none" stroke={color} strokeWidth={hot || run ? 2.5 : 1.75} strokeLinecap="round" strokeDasharray={selEdge === e.id || run ? '6 4' : undefined} style={{ animation: selEdge === e.id || run ? `edge-flow ${run ? 0.5 : 1.2}s linear infinite` : undefined, transition: 'stroke .2s, stroke-width .2s' }} />
                {e.label && (
                  <foreignObject x={(p.x + q2.x) / 2 - 24} y={(p.y + q2.y) / 2 - 11} width={48} height={22} className="overflow-visible">
                    <div className="mx-auto w-fit rounded-xs bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-secondary)] shadow-[var(--shadow-md)]">{e.label}</div>
                  </foreignObject>
                )}
              </g>
            )
          })}
          {temp && <path d={bezier(temp.a, temp.b)} fill="none" stroke="var(--accent)" strokeWidth={1.75} strokeDasharray="5 5" strokeLinecap="round" />}
        </svg>
        {nodes.map((n) => (
          <div key={n.id} style={{ opacity: draggingIds.includes(n.id) ? 0.85 : 1, filter: draggingIds.includes(n.id) ? 'drop-shadow(0 16px 24px rgba(0,0,0,.45))' : undefined, transition: 'opacity .15s' }}>
            <NodeCard
              n={n}
              zoom={view.k}
              locked={locked}
              selected={sel.includes(n.id)}
              connected={connected}
              onHeadDown={onHeadDown(n)}
              onSelect={(e) => {
                e.stopPropagation()
                setSelEdge(null)
                if (e.shiftKey) setSel((s) => (s.includes(n.id) ? s.filter((x) => x !== n.id) : [...s, n.id]))
                else if (!sel.includes(n.id)) setSel([n.id])
                wrap.current?.focus()
              }}
              onToggle={() => setNodes((ns) => ns.map((x) => (x.id === n.id ? { ...x, collapsed: !x.collapsed } : x)))}
              onRun={() => runOne(n.id)}
              onMenu={() => setMenu((m) => (m === n.id ? null : n.id))}
              onPortDown={onPortDown(n)}
              menuOpen={menu === n.id}
              menu={nodeMenu(n)}
            />
          </div>
        ))}
      </div>

      {box && <div className="pointer-events-none absolute rounded-xs border border-accent bg-accent/10" style={{ left: Math.min(box.x0, box.x1), top: Math.min(box.y0, box.y1), width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }} />}

      {/* 顶部浮动工具栏 */}
      <div onPointerDown={(e) => e.stopPropagation()} className="absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-lg bg-surface p-1 shadow-[var(--shadow-lg)]">
        <ToolBtn icon={MousePointer2} label="选择 (V)" active={tool === 'select'} onClick={() => setTool('select')} />
        <ToolBtn icon={BoxSelect} label="框选" active={tool === 'box'} onClick={() => setTool('box')} />
        <ToolBtn icon={Hand} label="手型 (H)" active={tool === 'hand'} onClick={() => setTool('hand')} />
        <ToolBtn icon={Cable} label="连线：从输出桩拖到输入桩" active={tool === 'connect'} onClick={() => setTool('connect')} />
        <Sep />
        <ToolBtn icon={Undo2} label="撤销 (⌘Z)" onClick={undo} disabled={!past.current.length} />
        <ToolBtn icon={Redo2} label="重做 (⇧⌘Z)" onClick={redo} disabled={!future.current.length} />
        <ToolBtn icon={Trash2} label="删除 (Delete)" onClick={del} disabled={(!sel.length && !selEdge) || locked} />
        <ToolBtn icon={LayoutGrid} label="自动布局" onClick={autoLayout} disabled={locked} />
        <Sep />
        <button onClick={runAll} disabled={running} className="ml-0.5 flex h-8 items-center gap-1.5 rounded-sm bg-accent px-3 text-[12.5px] font-semibold text-white transition-all hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] disabled:opacity-60">
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} fill="currentColor" />}
          {running ? '运行中' : '运行工作流'}
        </button>
      </div>

      {/* 节点栏：仅图标，悬停显示名称 */}
      <div onPointerDown={(e) => e.stopPropagation()} className="absolute top-1/2 left-4 flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-lg bg-surface p-1 shadow-[var(--shadow-xl)]">
        {groups.map(([g, ids], gi) => (
          <div key={g} className="flex flex-col items-center gap-0.5">
            {gi > 0 && <Sep v={false} />}
            {ids.map((id) => {
              const T = types[id]
              return (
                <button key={id} onClick={() => addNode(id)} title={`添加 ${T.label}`} aria-label={`添加 ${T.label}`} className="group/i relative grid size-8 place-items-center rounded-sm transition-colors hover:bg-[var(--surface-hover)]">
                  <T.icon size={16} strokeWidth={1.8} style={{ color: T.color }} />
                  <span className="pointer-events-none absolute left-full ml-2 rounded-xs bg-surface-3 px-2 py-1 text-[12px] whitespace-nowrap text-[var(--text-primary)] opacity-0 shadow-[var(--shadow-lg)] transition-opacity duration-150 group-hover/i:opacity-100">{T.label}</span>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* 右键菜单：完整的添加节点列表 */}
      {ctx && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          onWheel={(e) => e.stopPropagation()}
          className="anim-fade-up scroll-hover absolute z-20 max-h-[420px] w-56 overflow-y-auto rounded-lg bg-surface p-1.5 shadow-[var(--shadow-xl)]"
          style={{ left: ctx.sx, top: ctx.sy }}
        >
          <div className="px-2 pt-1 pb-1.5 text-[12px] font-semibold text-[var(--text-primary)]">添加节点</div>
          {groups.map(([g, ids]) => (
            <div key={g} className="pt-1.5">
              <div className="px-2 pb-1 text-[10.5px] font-semibold tracking-[0.06em] text-[var(--text-tertiary)] uppercase">{g}</div>
              {ids.map((id) => {
                const T = types[id]
                return (
                  <button key={id} onClick={() => addNode(id, { x: ctx.wx, y: ctx.wy })} className="flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--surface-hover)]">
                    <T.icon size={15} style={{ color: T.color }} />
                    <span className="flex-1">{T.label}</span>
                    <span className="text-[10.5px] text-[var(--text-tertiary)]">{T.en}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* 画布控制条 */}
      <div onPointerDown={(e) => e.stopPropagation()} className="absolute bottom-4 left-4 flex items-center gap-0.5 rounded-lg bg-surface p-1 shadow-[var(--shadow-lg)]">
        <ToolBtn icon={Minus} label="缩小" onClick={() => zoomAt(view.k / 1.2)} />
        <button onClick={() => zoomAt(1)} title="重置为 100%" className="num h-8 w-12 rounded-sm text-[12px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]">
          {Math.round(view.k * 100)}%
        </button>
        <ToolBtn icon={Plus} label="放大" onClick={() => zoomAt(view.k * 1.2)} />
        <Sep />
        <ToolBtn icon={Maximize} label="适应画布" onClick={fit} />
        <ToolBtn icon={locked ? Lock : Unlock} label={locked ? '解锁画布' : '锁定画布'} active={locked} onClick={() => setLocked((l) => !l)} />
      </div>

      {/* 小地图 */}
      <div onPointerDown={(e) => { e.stopPropagation(); onMini(e) }} className="absolute right-4 bottom-4 cursor-pointer overflow-hidden rounded-lg border border-[var(--border)] bg-surface shadow-[var(--shadow-lg)]" style={{ width: MINI.w, height: MINI.h }}>
        {nodes.map((n) => (
          <span key={n.id} className="absolute rounded-[2px]" style={{ left: (n.x - mm.x0) * mm.s, top: (n.y - mm.y0) * mm.s, width: NODE_W * mm.s, height: nodeH(n) * mm.s, background: types[n.type].color, opacity: sel.includes(n.id) ? 0.95 : 0.55 }} />
        ))}
        <span className="pointer-events-none absolute rounded-[2px] border border-accent bg-accent/15" style={{ left: mm.vp.x, top: mm.vp.y, width: mm.vp.w, height: mm.vp.h }} />
      </div>

      {locked && (
        <div className="pointer-events-none absolute top-16 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[11.5px] text-[var(--text-secondary)] shadow-[var(--shadow-md)]">
          <Lock size={12} /> 画布已锁定，节点不可移动与连线
        </div>
      )}
    </div>
  )
}

/* ================= 规范速览 ================= */
function StateSample({ st, label }: { st: Status | 'hover' | 'selected'; label: string }) {
  const cls: Record<string, string> = {
    idle: 'border-[var(--border)] shadow-[var(--shadow-md)]',
    hover: 'border-[var(--border-strong)] bg-[var(--surface-hover)] shadow-[var(--shadow-lg)]',
    selected: 'border-accent bg-[var(--surface-hover)] shadow-[var(--shadow-focus)] outline-1 outline-accent',
    running: 'border-accent [animation:node-breathe_1.6s_ease-in-out_infinite]',
    success: 'border-success shadow-[0_0_0_4px_color-mix(in_srgb,var(--success)_18%,transparent)]',
    error: 'border-danger shadow-[0_0_0_4px_color-mix(in_srgb,var(--error)_18%,transparent)]',
    disabled: 'border-[var(--border-subtle)] opacity-45',
  }
  const icon = st === 'running' ? <Loader2 size={14} className="animate-spin text-accent" /> : st === 'success' ? <Check size={14} className="text-success" /> : st === 'error' ? <TriangleAlert size={14} className="text-danger" /> : <Bot size={14} className="text-accent" />
  return (
    <div>
      <div className={`overflow-hidden rounded-md border bg-surface ${cls[st]}`}>
        <div className="flex h-9 items-center gap-2 border-b border-[var(--border)] px-3" style={{ background: 'color-mix(in srgb, var(--accent) 9%, var(--surface-elevated))' }}>
          {icon}
          <span className="text-[12.5px] font-semibold">AI 智能体</span>
        </div>
        <div className="space-y-1.5 p-3">
          <div className="h-1.5 w-4/5 rounded-full bg-surface-3" />
          <div className="h-1.5 w-3/5 rounded-full bg-surface-3" />
        </div>
      </div>
      <div className="mt-2 text-center text-[11.5px] text-[var(--text-secondary)]">{label}</div>
    </div>
  )
}

export function Canvas() {
  const compact = useCompact()
  const shortcuts = [
    ['拖拽节点', '按住头部拖动 · Alt 拖拽复制'],
    ['框选', '空白处拖拽矩形 · Shift 点击多选'],
    ['连线', '输出桩 → 输入桩；同一输入只保留一条'],
    ['删除', 'Delete / Backspace，或节点菜单'],
    ['复制粘贴', '⌘/Ctrl + C / V'],
    ['缩放', '⌘/Ctrl + 滚轮，或控制条'],
    ['平移', '滚轮 · 空格 / 中键拖拽 · 手型工具'],
    ['撤销重做', '⌘/Ctrl + Z · ⇧⌘Z'],
  ]
  return (
    <div className="g-sec">
      <WorkflowCanvas />

      <div className="g-row" style={nn(16, 24, compact)}>
        <Panel title="节点状态" meta="默认 / 悬停 / 选中 / 运行 / 成功 / 错误 / 禁用">
          <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${compact ? 4 : 7}, minmax(0,1fr))` }}>
            <StateSample st="idle" label="默认" />
            <StateSample st="hover" label="悬停" />
            <StateSample st="selected" label="选中" />
            <StateSample st="running" label="运行中" />
            <StateSample st="success" label="成功" />
            <StateSample st="error" label="错误" />
            <StateSample st="disabled" label="禁用" />
          </div>
        </Panel>
        <Panel title="交互速查" meta="Canvas shortcuts">
          <dl className="divide-y divide-line">
            {shortcuts.map(([k, v]) => (
              <div key={k} className="flex gap-3 py-2 text-[12.5px]">
                <dt className="w-16 shrink-0 font-semibold">{k}</dt>
                <dd className="text-[var(--text-secondary)]">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <Panel title="节点类型" meta="6 种功能色 + 中性色" pad={false}>
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="bg-surface-2 text-left text-[11px] font-semibold tracking-[0.04em] text-[var(--text-tertiary)]">
              {['类型', '图标', '颜色令牌', '头部背景', '输入', '输出'].map((h) => (
                <th key={h} className="px-4 py-2.5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(Object.keys(types) as TypeId[]).map((id) => {
              const t = types[id]
              return (
                <tr key={id}>
                  <td className="px-4 py-2.5 font-medium">
                    {t.label} <span className="text-[var(--text-tertiary)]">{t.en}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <t.icon size={15} style={{ color: t.color }} />
                  </td>
                  <td className="mono px-4 py-2.5 text-[11.5px] text-[var(--text-secondary)]">{t.color.replace('var(', '').replace(')', '')}</td>
                  <td className="px-4 py-2.5">
                    <span className="inline-block h-4 w-10 rounded-xs" style={{ background: t.tint ? `color-mix(in srgb, ${t.color} 12%, var(--surface-elevated))` : 'var(--surface-elevated)' }} />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">{t.ins.map((p) => <PortTag key={p.id} p={p} />)}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">{t.outs.map((p) => <PortTag key={p.id} p={p} />)}</div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  )
}

function PortTag({ p }: { p: Port }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-xs bg-surface-2 px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
      <span className="size-2 rounded-full" style={{ background: portColor[p.kind] }} />
      {p.label}
    </span>
  )
}

