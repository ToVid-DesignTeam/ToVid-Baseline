import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPE, type ReactNode } from 'react'
import {
  BoxSelect, Breadcrumb, Modal, Group, Pencil, Cable, ModalBody, TitleHead, Zap, Drawer, ClipboardPaste, Copy, CopyPlus, FolderOpen, Hand, LayoutGrid, Lock, MapIcon, Maximize, Minus, MousePointer2,
  Plus, Redo2, Scissors, SlidersHorizontal, Trash2, TopBar, Undo2, Unlock, UploadIcon, toast, useGrid, type LucideIcon,
} from '@/aurora-kit'
import { navigate } from '@/app/router'
import { videoModelLabel } from '@/app/videoModels'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { spendBeans } from '@/app/beans'
import { download } from '@/pages/assets/Modals'
import type { Asset } from '@/pages/assets/store'
import { VideoPreview } from '@/pages/toolbox/hd/parts'
import { CLIPS, type Clip } from '@/pages/toolbox/hd/store'
import { costOf } from '@/pages/toolbox/motion/store'
import { renameCanvas, saveCanvas, saveNodePresets, useCanvasStore, wave } from '../store'
import { EST_H, GRID, HEAD_H, NODE_W, bezier, bezierMid, nodeW, portPos, snap } from '../geometry'
import { DEFAULT_NODE_PRESETS, TYPES, makeNode, normalizePresets, presetsEqual, uid, type CGroup, type CEdge, type CNode, type CanvasDoc, type Content, type NodePresets, type NodeType, type VideoContent } from '../types'
import { NodePresetDrawer } from './Modals'
import NodeCard, { hasContent, type NodeAction, type Pick } from './NodeCard'
import { accepts, canLink, type LinkCheck } from '../rules'
import { createPortal } from 'react-dom'
import { ACCEPT, generate, ASSET_KINDS_ALL, kindOf, pickFile, readFile, type MediaKind } from './media'

/** 素材库（图片 / 视频 / 音频）→ 节点内容 */
const LIB_KINDS: MediaKind[] = ['image', 'video', 'audio']
function assetContent(a: Asset): Content {
  if (a.kind === 'video') return { kind: 'video', url: a.file, poster: a.src, w: a.w ?? 1080, h: a.h ?? 1920, duration: a.duration ?? 5, name: a.name }
  if (a.kind === 'audio') return { kind: 'audio', url: a.file, duration: a.duration ?? 10, wave: a.wave ?? wave(48, a.name.length), name: a.name }
  return { kind: 'image', url: a.src ?? '', w: a.w ?? 1024, h: a.h ?? 1024, name: a.name }
}

/* ================= 画布专属规格 ================= */
const MINI = { w: 200, h: 128 }
const ZMIN = 0.25
const ZMAX = 2
const SNAP_D = 6 // 节点边缘吸附阈值（世界坐标）
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const key = (k: string) => (isMac ? `⌘${k}` : `Ctrl+${k}`)

type View = { x: number; y: number; k: number }
type Tool = 'select' | 'box' | 'hand' | 'connect'
type Snap = { nodes: CNode[]; edges: CEdge[]; groups: CGroup[] }
/** 右键菜单：node 为节点菜单，group 为编组菜单（在编组背景上右键），都缺省时为画布菜单 */
type Menu = { sx: number; sy: number; wx: number; wy: number; node?: string; group?: string }

/* ---------------- 小组件 ---------------- */
function ToolBtn({ icon: I, label, active, onClick, disabled }: { icon: LucideIcon; label: string; active?: boolean; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-8 shrink-0 place-items-center rounded-sm transition-colors duration-150 disabled:pointer-events-none disabled:opacity-[var(--disabled-opacity)] ${active ? 'bg-accent-soft text-accent' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'}`}
    >
      <I size={16} />
    </button>
  )
}
const Sep = () => <span className="mx-1 h-5 w-px bg-[var(--border)]" />
/** 左侧快捷栏按钮：仅图标，悬停在右侧显示名称；color 为节点类型主色（添加节点按钮图标与节点同色） */
function RailBtn({ icon: I, label, onClick, disabled, color, dot }: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; color?: string; dot?: boolean }) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="group/i relative grid size-9 place-items-center rounded-sm text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-hover)] disabled:pointer-events-none disabled:opacity-[var(--disabled-opacity)]"
    >
      <I size={18} style={color ? { color } : undefined} />
      {dot && <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />}
      <span className="pointer-events-none absolute left-full ml-2 rounded-xs bg-surface-3 px-2 py-1 text-[12px] whitespace-nowrap text-[var(--text-primary)] opacity-0 shadow-[var(--shadow-lg)] transition-opacity duration-150 group-hover/i:opacity-100">{label}</span>
    </button>
  )
}

function MenuItem({ icon: I, label, hint, danger, disabled, onClick, color }: { icon: LucideIcon; label: string; hint?: string; danger?: boolean; disabled?: boolean; onClick: () => void; color?: string }) {
  return (
    <button disabled={disabled} onClick={onClick} className={`flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-[14px] transition-colors hover:bg-[var(--surface-hover)] disabled:pointer-events-none disabled:opacity-[var(--disabled-opacity)] ${danger ? 'text-[var(--error)]' : 'text-[var(--text-primary)]'}`}>
      <I size={16} className="shrink-0" style={{ color: danger ? undefined : (color ?? 'var(--text-secondary)') }} />
      <span className="flex-1">{label}</span>
      {hint && <span className="num text-[11px] text-[var(--text-tertiary)]">{hint}</span>}
    </button>
  )
}
const MenuSep = () => <div className="mx-2 my-1 h-px bg-[var(--border)]" />
const MenuTitle = ({ children }: { children: ReactNode }) => <div className="px-2 pt-1.5 pb-1 text-[11px] font-semibold text-[var(--text-tertiary)]">{children}</div>

/** 面包屑当前层级：点击行内修改画布名称（同步外层项目卡片标题） */
function DocName({ id, name }: { id: string; name: string }) {
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(name)
  const done = (save: boolean) => {
    const x = v.trim()
    if (save && x && x !== name) (renameCanvas(id, x), toast.success('已重命名'))
    setEdit(false)
  }
  if (edit)
    return (
      <input
        autoFocus
        value={v}
        maxLength={30}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => (e.key === 'Enter' ? done(true) : e.key === 'Escape' && done(false))}
        onBlur={() => done(true)}
        aria-label="画布名称"
        className="h-7 rounded-xs border border-accent bg-surface-2 px-1.5 text-[13px] font-bold text-fg shadow-[var(--glow-accent)] outline-none"
        style={{ width: `calc(${Math.max(4, [...v].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0))}ch + 16px)` }}
      />
    )
  return (
    <button aria-current="page" onClick={() => (setV(name), setEdit(true))} title="点击重命名" className="group/n flex max-w-[280px] min-w-0 items-center gap-1 rounded-xs px-1 py-0.5 font-bold text-fg transition-colors hover:bg-surface-2">
      <span className="truncate">{name}</span>
      <Pencil size={12} className="shrink-0 text-fg-3 opacity-0 transition-opacity group-hover/n:opacity-100" />
    </button>
  )
}

/**
 * 编组容器：位于连线与节点下层（不影响组内节点交互）；背景可交互 —— 选择工具下光标为小手，左键拖动整组，右键打开编组批量操作菜单。
 * 左上方外侧为名称（单击选中整组，双击行内改名）。
 */
const GROUP_PAD = 24
type GroupBoxProps = {
  g: CGroup
  box: { x: number; y: number; w: number; h: number }
  locked: boolean
  /** 可拖动整组（选择工具且未锁定）：背景显示小手光标 */
  grab: boolean
  onSelect: () => void
  onRename: (v: string) => void
  onDown: (e: RPE) => void
  onContext: (e: React.MouseEvent) => void
}
function GroupBox({ g, box, locked, grab, onSelect, onRename, onDown, onContext }: GroupBoxProps) {
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(g.name)
  const done = (save: boolean) => {
    const x = v.trim()
    if (save && x && x !== g.name) onRename(x)
    setEdit(false)
  }
  return (
    <div data-group={g.id} onPointerDown={onDown} onContextMenu={onContext} className={`absolute rounded-xl border border-accent/25 bg-surface-3 ${grab ? 'cursor-grab active:cursor-grabbing' : ''}`} style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
      <div className="absolute bottom-full left-0 mb-1.5 cursor-default" onPointerDown={(e) => e.stopPropagation()}>
        {edit ? (
          <input
            autoFocus
            value={v}
            maxLength={20}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => (e.stopPropagation(), e.key === 'Enter' ? done(true) : e.key === 'Escape' && done(false))}
            onBlur={() => done(true)}
            aria-label="编组名称"
            className="h-6 w-40 rounded-xs border border-accent bg-surface-2 px-1.5 text-[12px] font-semibold text-fg shadow-[var(--glow-accent)] outline-none"
          />
        ) : (
          <button onClick={onSelect} onDoubleClick={() => !locked && (setV(g.name), setEdit(true))} title="单击选中整组，双击重命名" className="flex h-6 max-w-60 items-center gap-1 rounded-xs px-1.5 text-[12px] font-semibold text-accent transition-colors hover:bg-accent-soft">
            <Group size={12} className="shrink-0" />
            <span className="truncate">{g.name}</span>
          </button>
        )}
      </div>
    </div>
  )
}

/** 抽屉内节点列表 */
function NodeList({ nodes, linked, onPick, why }: { nodes: CNode[]; linked: Set<string>; onPick: (id: string) => void; /** 不能连接的原因（返回 undefined 为可连接） */ why: (id: string) => string | undefined }) {
  if (!nodes.length) return <p className="py-10 text-center text-[13px] text-fg-3">画布中还没有其他节点</p>
  return (
    <div className="space-y-2">
      {nodes.map((n) => {
        const T = TYPES[n.type]
        const c = n.content
        const thumb = c?.kind === 'image' ? c.url : c?.kind === 'video' ? c.poster : undefined
        const on = linked.has(n.id)
        const no = on ? undefined : why(n.id)
        return (
          <button key={n.id} disabled={on || !!no} title={no} onClick={() => onPick(n.id)} className="flex w-full items-center gap-3 rounded-md bg-surface-2 p-2.5 text-left transition-colors hover:bg-surface-3 disabled:cursor-default disabled:opacity-[var(--disabled-opacity)] disabled:hover:bg-surface-2">
            <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-sm" style={{ background: `color-mix(in srgb, ${T.color} 12%, var(--surface-3))` }}>
              {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : <T.icon size={18} style={{ color: T.color }} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-fg">{n.name}</span>
              <span className="mt-0.5 block truncate text-[12px] text-fg-3">{T.label}{c?.kind === 'text' ? ` · ${c.text.slice(0, 24)}` : c ? '' : ' · 暂无内容'}</span>
            </span>
            {on ? <span className="shrink-0 text-[12px] text-fg-3">已连接</span> : no && <span className="shrink-0 text-[12px] text-fg-3">不可连接</span>}
          </button>
        )
      })}
    </div>
  )
}

/* ================= 连接线光点巡游（Animated Beam） ================= */
type BeamMode = 'once' | 'slow' | 'fast'
/** 拖尾：总长 TAIL（pathLength 100 的百分比），按 N 个起点切分；每段从自身起点一直延伸到头部，按尾 → 头顺序叠放 */
const TAIL = 14 // 拖尾长度：路径长度的 14%
const N = 36
const STEP = TAIL / N
/**
 * 第 i 段（0 = 尾，N-1 = 头）的颜色：All-Access 渐变位置插值（--pink → --accent → --blue），
 * 再与底层连线色 --border-strong 混合实现由尾到头渐显（指数 3.2：尾部大段接近消失、亮度集中在头部，形成拖尾）。颜色不透明 + 头部段在上层 → 段与段之间无抗锯齿缝隙、拖尾连续。
 */
const segColor = (i: number) => {
  const t = i / (N - 1) // 0 = 尾端（完全不可见）→ 1 = 头部
  const hue = t < 0.5 ? `color-mix(in srgb, var(--accent) ${Math.round(t * 200)}%, var(--pink))` : `color-mix(in srgb, var(--blue) ${Math.round((t - 0.5) * 200)}%, var(--accent))`
  return `color-mix(in srgb, ${hue} ${Math.round(t ** 3.2 * 100)}%, var(--border-strong))`
}
/** 线宽由尾端的底层连线宽（1.5）渐变到头部 2.5：尾端颜色、宽度都与底层连线一致 → 视觉不透明度为 0 */
const segWidth = (i: number) => 1.5 + (i / (N - 1)) ** 1.5
const BEAM_SEGS = Array.from({ length: N }, (_, i) => ({ dash: `0 ${(i * STEP).toFixed(3)} ${(TAIL - i * STEP).toFixed(3)} 400`, color: segColor(i), width: segWidth(i) }))
/**
 * 光束：N 段共用同一 stroke-dashoffset 关键帧整体移动（dasharray「0 起点 长度 间隔」把每段放在拖尾对应位置），
 * 颜色随段位固定 → 渐变跟随光点一起移动；速度由 .beam-slow / .beam-fast / .beam-once 切换，无逐帧 JS。
 */
function Beam({ d, mode, onEnd }: { id: string; d: string; p: { x: number; y: number }; q: { x: number; y: number }; mode: BeamMode; onEnd: () => void }) {
  return (
    <g className={`beam-${mode} beam-glow`}>
      {BEAM_SEGS.map((sg, i) => (
        <path
          key={i} // 切换快慢只改父级类名（animation-duration），不重建元素
          d={d}
          pathLength={100}
          fill="none"
          strokeWidth={sg.width}
          strokeLinecap="butt"
          strokeDasharray={sg.dash}
          className="beam-seg"
          style={{ stroke: sg.color }}
          onAnimationEnd={i === N - 1 && mode === 'once' ? onEnd : undefined}
        />
      ))}
    </g>
  )
}

/** 快捷操作：右上角下拉清单 */
const QA: [string, [string, string][]][] = [
  ['工具', [['选择', 'V'], ['框选', 'M'], ['抓手', 'H'], ['连线', 'C'], ['临时拖动画布', 'Space + 拖拽']]],
  ['编辑', [['撤销', key('Z')], ['重做', isMac ? '⌘⇧Z' : 'Ctrl+Y'], ['剪切', key('X')], ['创建副本', key('D')], ['编组', key('G')]]],
  ['视图', [['平移画布', '滚轮'], ['横向平移', 'Shift + 滚轮 / 横向滚轮'], ['缩放画布', `${isMac ? '⌘' : 'Ctrl'} + 滚轮`]]],
]
/** 快捷操作清单（右上角控制条下方；有小地图时排在小地图下方） */
function QuickList({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const off = (e: MouseEvent) => !(e.target as HTMLElement).closest('[data-qa]') && onClose()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('mousedown', off)
    window.addEventListener('keydown', esc)
    return () => (window.removeEventListener('mousedown', off), window.removeEventListener('keydown', esc))
  }, [onClose])
  return (
    <div data-qa className="anim-fade-up pointer-events-auto w-72 rounded-lg border border-[var(--border)] bg-surface p-1.5 shadow-[var(--shadow-xl)]">
      {QA.map(([g, list], i) => (
        <div key={g}>
          {i > 0 && <MenuSep />}
          <MenuTitle>{g}</MenuTitle>
          {list.map(([label, k]) => (
            <div key={label} className="flex items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-[13px] text-[var(--text-primary)]">
              <span>{label}</span>
              <span className="num shrink-0 rounded-xs bg-surface-2 px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">{k}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

const ADDABLE: NodeType[] = ['text', 'image', 'audio', 'video', 'script', 'avatar']

/* ================= 画布 ================= */
export default function Editor({ doc }: { doc: CanvasDoc }) {
  const { PAD } = useGrid()
  const { presets: storePresets } = useCanvasStore()
  const wrap = useRef<HTMLDivElement>(null)
  const [nodes, setNodes] = useState<CNode[]>(doc.nodes)
  const [edges, setEdges] = useState<CEdge[]>(doc.edges)
  const [groups, setGroups] = useState<CGroup[]>(doc.groups ?? [])
  const [presets, setPresets] = useState<NodePresets>(() => normalizePresets(doc.presets ?? storePresets ?? DEFAULT_NODE_PRESETS))
  const [presetOpen, setPresetOpen] = useState(false)
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [sel, setSel] = useState<string[]>([])
  const [selEdge, setSelEdge] = useState<string | null>(null)
  const [hoverEdge, setHoverEdge] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const [locked, setLocked] = useState(false)
  const [showMini, setShowMini] = useState(false) // 进入画布时默认不打开小地图
  const [temp, setTemp] = useState<{ a: { x: number; y: number }; b: { x: number; y: number } } | null>(null)
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const [dragIds, setDragIds] = useState<string[]>([])
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
  const [menu, setMenu] = useState<Menu | null>(null)
  const [size, setSize] = useState({ w: 1200, h: 800 })
  const [heights, setHeights] = useState<Record<string, number>>({})
  /** 素材库选择：node 填充该节点 / at 在画布该位置新建节点 / link 作为该节点的参考（新建节点并自动连接）；human 时从数字人库选择 */
  const [picker, setPicker] = useState<{ node?: string; kind?: MediaKind; at?: { x: number; y: number }; link?: string; human?: boolean } | null>(null)
  const [linkFor, setLinkFor] = useState<string | null>(null) // 抽屉：为该节点选择画布节点作为输入
  const [saving, setSaving] = useState<SaveItem | null>(null) // 保存至素材库弹窗
  /** 正在拖出连线：from 为输出端节点（out）或接收端节点（in），用于置灰不可连接的节点 */
  const [linking, setLinking] = useState<{ id: string; dir: 'out' | 'in' } | null>(null)
  /** 连接失败：被连接节点闪烁红色 + 连线原路收回（红色）+ 规则限制时鼠标上方气泡 */
  const [deny, setDeny] = useState<string | null>(null)
  const [retract, setRetract] = useState<{ a: { x: number; y: number }; b: { x: number; y: number } } | null>(null)
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null)
  const denyTimer = useRef<number[]>([])
  /** 一次性光束：新建连线 / 节点输出成功时触发 */
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const seenEdges = useRef<Set<string> | null>(null)
  const prevStatus = useRef<Map<string, string>>(new Map())
  /** 触发一次性光束；1.6s 后兜底清除（动画结束事件未触发时，如被快慢循环接管） */
  const flash = (ids: string[]) => {
    setFresh((f) => new Set([...f, ...ids]))
    window.setTimeout(() => setFresh((f) => (ids.forEach((i) => f.delete(i)), new Set(f))), 1600)
  }
  const [preview, setPreview] = useState<Clip | null>(null) // 纯媒体预览弹窗
  const [imgPreview, setImgPreview] = useState<{ url: string; name: string; w: number; h: number } | null>(null)
  const [qa, setQa] = useState(false) // 快捷操作清单
  const closeQa = useCallback(() => setQa(false), [])
  const [panning, setPanning] = useState(false)
  const [, force] = useState(0)
  const space = useRef(false)
  const clip = useRef<{ nodes: CNode[]; edges: CEdge[]; groups?: CGroup[] }>({ nodes: [], edges: [] })
  const past = useRef<Snap[]>([])
  const future = useRef<Snap[]>([])
  const pointer = useRef({ x: 0, y: 0 })
  const moved = useRef(false)
  const live = useRef({ nodes, edges, groups, view, size, sel })
  live.current = { nodes, edges, groups, view, size, sel }

  /* ---------- 光束：检测新连线与输出成功 ---------- */
  useEffect(() => {
    const ids = new Set(edges.map((e) => e.id))
    const prev = seenEdges.current
    seenEdges.current = ids
    if (!prev) return // 首次进入画布：已有连线保持静态
    const added = edges.filter((e) => !prev.has(e.id)).map((e) => e.id)
    if (added.length) flash(added)
  }, [edges]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const done: string[] = []
    nodes.forEach((n) => {
      const was = prevStatus.current.get(n.id)
      if (was === 'running' && n.status === 'success') done.push(n.id)
      prevStatus.current.set(n.id, n.status)
    })
    if (done.length) flash(edges.filter((e) => done.includes(e.from)).map((e) => e.id))
  }, [nodes]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 保存 ---------- */
  useEffect(() => {
    const id = setTimeout(() => saveCanvas(doc.id, nodes, edges, groups), 400)
    return () => clearTimeout(id)
  }, [nodes, edges, groups, doc.id])

  /* ---------- 历史 ---------- */
  const commit = useCallback(() => {
    past.current.push({ nodes: live.current.nodes, edges: live.current.edges, groups: live.current.groups })
    if (past.current.length > 60) past.current.shift()
    future.current = []
    force((x) => x + 1)
  }, [])
  const undo = () => {
    const p = past.current.pop()
    if (!p) return
    future.current.push({ nodes, edges, groups })
    setNodes(p.nodes)
    setEdges(p.edges)
    setGroups(p.groups)
  }
  const redo = () => {
    const f = future.current.pop()
    if (!f) return
    past.current.push({ nodes, edges, groups })
    setNodes(f.nodes)
    setEdges(f.edges)
    setGroups(f.groups)
  }

  /* ---------- 尺寸 / 测量 ---------- */
  useEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const obs = useRef<ResizeObserver | null>(null)
  if (!obs.current && typeof ResizeObserver !== 'undefined')
    obs.current = new ResizeObserver((es) =>
      setHeights((h) => {
        const next = { ...h }
        es.forEach((e) => (next[(e.target as HTMLElement).dataset.node!] = (e.target as HTMLElement).offsetHeight))
        return next
      }),
    )
  const measure = useCallback((el: HTMLDivElement | null) => el && obs.current?.observe(el), [])
  useEffect(() => () => obs.current?.disconnect(), [])
  const hOf = useCallback((n: CNode) => (n.collapsed ? HEAD_H : (heights[n.id] ?? EST_H)), [heights])

  /* ---------- 坐标 / 缩放 ---------- */
  const toWorld = (cx: number, cy: number) => {
    const r = wrap.current!.getBoundingClientRect()
    const v = live.current.view
    return { x: (cx - r.left - v.x) / v.k, y: (cy - r.top - v.y) / v.k }
  }
  const zoomAt = (k: number, sx = live.current.size.w / 2, sy = live.current.size.h / 2) =>
    setView((v) => {
      const nk = Math.min(ZMAX, Math.max(ZMIN, k))
      return { k: nk, x: sx - ((sx - v.x) / v.k) * nk, y: sy - ((sy - v.y) / v.k) * nk }
    })

  const fit = useCallback(() => {
    const { nodes: ns, size: sz } = live.current
    if (!ns.length) return setView({ x: sz.w / 2 - NODE_W / 2, y: sz.h / 2 - 120, k: 1 })
    const x0 = Math.min(...ns.map((n) => n.x)),
      y0 = Math.min(...ns.map((n) => n.y))
    const x1 = Math.max(...ns.map((n) => n.x + nodeW(n))),
      y1 = Math.max(...ns.map((n) => n.y + hOf(n)))
    const padX = 96,
      top = 112,
      bottom = 96
    const k = Math.min(1.2, Math.max(ZMIN, Math.min((sz.w - padX * 2) / (x1 - x0), (sz.h - top - bottom) / (y1 - y0))))
    setView({ k, x: (sz.w - (x1 - x0) * k) / 2 - x0 * k, y: top + (sz.h - top - bottom - (y1 - y0) * k) / 2 - y0 * k })
  }, [hOf])
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current || size.w < 10) return
    fitted.current = true
    setTimeout(fit, 60)
  }, [size.w, fit])

  // Ctrl/Cmd + 滚轮缩放（任意位置均生效，包括 AI 对话框等悬浮层上）；
  // 普通滚轮平移（无限画布）：纵向滚轮上下平移，横向滚轮（第二滚轮 / 拇指轮 / 滚轮左右倾斜）左右平移；
  // 悬浮层内与节点内可纵向滚动的区域优先自身滚动
  useEffect(() => {
    const el = wrap.current!
    const on = (e: WheelEvent) => {
      const t = e.target as HTMLElement
      const zoom = e.ctrlKey || e.metaKey
      // 统一为像素：部分浏览器 / 鼠标按「行」或「页」上报
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1
      let dx = e.deltaX * unit,
        dy = e.deltaY * unit
      if (!zoom) {
        if (t.closest('[data-overlay]')) return
        // 部分鼠标的横向滚轮以 Shift + 纵向滚动上报（未自带 deltaX 时转为横向）
        if (e.shiftKey && !dx) (dx = dy), (dy = 0)
        const sc = t.closest<HTMLElement>('[data-scroll]')
        if (sc && Math.abs(dy) > Math.abs(dx) && sc.scrollHeight > sc.clientHeight) return
      }
      e.preventDefault()
      const r = el.getBoundingClientRect()
      if (zoom) zoomAt(live.current.view.k * Math.exp(-dy * 0.0022), e.clientX - r.left, e.clientY - r.top)
      else setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }))
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 通用拖拽 ---------- */
  const drag = (move: (e: PointerEvent) => void, up?: (e: PointerEvent) => void) => {
    const m = (e: PointerEvent) => move(e)
    const u = (e: PointerEvent) => {
      window.removeEventListener('pointermove', m)
      window.removeEventListener('pointerup', u)
      up?.(e)
    }
    window.addEventListener('pointermove', m)
    window.addEventListener('pointerup', u)
  }
  const pan = (e: RPE | PointerEvent) => {
    const v0 = live.current.view,
      sx = e.clientX,
      sy = e.clientY
    setPanning(true)
    drag(
      (ev) => setView({ ...v0, x: v0.x + ev.clientX - sx, y: v0.y + ev.clientY - sy }),
      () => setPanning(false),
    )
  }
  const startBox = (e: RPE) => {
    const r = wrap.current!.getBoundingClientRect()
    const b0 = { x0: e.clientX - r.left, y0: e.clientY - r.top, x1: e.clientX - r.left, y1: e.clientY - r.top }
    const additive = e.shiftKey ? live.current.sel : []
    setBox(b0)
    drag(
      (ev) => setBox({ ...b0, x1: ev.clientX - r.left, y1: ev.clientY - r.top }),
      (ev) => {
        const v = live.current.view
        const ax = (Math.min(b0.x0, ev.clientX - r.left) - v.x) / v.k,
          ay = (Math.min(b0.y0, ev.clientY - r.top) - v.y) / v.k
        const bx = (Math.max(b0.x0, ev.clientX - r.left) - v.x) / v.k,
          by = (Math.max(b0.y0, ev.clientY - r.top) - v.y) / v.k
        if (Math.abs(bx - ax) > 4 || Math.abs(by - ay) > 4) {
          const hit = live.current.nodes.filter((n) => n.x < bx && n.x + nodeW(n) > ax && n.y < by && n.y + hOf(n) > ay).map((n) => n.id)
          setSel([...new Set([...additive, ...hit])])
        }
        setBox(null)
      },
    )
  }

  /* ---------- 画布空白处 ---------- */
  const onBgDown = (e: RPE) => {
    const t = e.target as HTMLElement
    if (t !== e.currentTarget && !t.dataset.bg) return
    setMenu(null)
    if (e.button === 2) return
    if (tool === 'hand' || space.current || e.button === 1) return pan(e)
    setSelEdge(null)
    if (!e.shiftKey) setSel([])
    startBox(e)
  }
  // 中键：任意位置平移
  const onDownCapture = (e: RPE) => {
    if (e.button === 1) {
      e.preventDefault()
      e.stopPropagation()
      pan(e)
    }
  }

  /* ---------- 节点拖拽（吸附网格 / 节点边缘，Alt 复制） ---------- */
  const onHeadDown = (n: CNode) => (e: RPE) => {
    if (e.button !== 0 || locked || tool !== 'select' || space.current) return
    e.stopPropagation()
    setMenu(null)
    setSelEdge(null)
    moved.current = false
    if (e.shiftKey) return setSel((s) => (s.includes(n.id) ? s.filter((x) => x !== n.id) : [...s, n.id]))
    if (!sel.includes(n.id)) setSel([n.id])
    dragNodes(e, sel.includes(n.id) ? sel : [n.id], e.altKey)
  }
  /** 拖动一组节点：以首个节点为主节点吸附网格 / 其他节点边缘；alt 为复制拖动 */
  const dragNodes = (e: RPE, ids0: string[], alt: boolean) => {
    let ids = ids0
    const start = toWorld(e.clientX, e.clientY)
    let origin = new Map(live.current.nodes.filter((x) => ids.includes(x.id)).map((x) => [x.id, { x: x.x, y: x.y }]))
    let began = false
    const begin = (alt: boolean) => {
      began = true
      commit()
      if (alt) {
        const copies = live.current.nodes.filter((x) => ids.includes(x.id)).map((x) => ({ ...x, id: uid(), status: 'idle' as const }))
        setNodes((ns) => [...ns, ...copies])
        origin = new Map(copies.map((c) => [c.id, { x: c.x, y: c.y }]))
        ids = copies.map((c) => c.id)
      }
      setSel(ids)
      setDragIds(ids)
    }
    const others = live.current.nodes.filter((x) => !ids.includes(x.id))
    const lead = live.current.nodes.find((x) => x.id === ids[0])
    const pw = lead ? nodeW(lead) : NODE_W // 主节点宽度（吸附右边缘对齐）
    drag(
      (ev) => {
        const p = toWorld(ev.clientX, ev.clientY)
        const dx = p.x - start.x,
          dy = p.y - start.y
        if (!began) {
          if (Math.hypot(dx, dy) * live.current.view.k < 3) return
          begin(alt)
        }
        moved.current = true
        // 主节点吸附：先找其他节点边缘，否则对齐网格
        const o = origin.get(ids[0]) ?? origin.values().next().value!
        let nx = o.x + dx,
          ny = o.y + dy
        let gx: number | undefined, gy: number | undefined
        for (const m of others) {
          const mw = nodeW(m)
          for (const c of [m.x, m.x + mw - pw, m.x + mw]) if (gx === undefined && Math.abs(nx - c) < SNAP_D) (nx = c), (gx = c)
          if (gx === undefined && Math.abs(nx + pw - m.x) < SNAP_D) (nx = m.x - pw), (gx = m.x)
          if (gy === undefined && Math.abs(ny - m.y) < SNAP_D) (ny = m.y), (gy = m.y)
        }
        if (gx === undefined) nx = snap(nx)
        if (gy === undefined) ny = snap(ny)
        const ddx = nx - o.x,
          ddy = ny - o.y
        setGuides({ x: gx, y: gy })
        setNodes((ns) => ns.map((x) => (origin.has(x.id) ? { ...x, x: origin.get(x.id)!.x + ddx, y: origin.get(x.id)!.y + ddy } : x)))
      },
      () => {
        setDragIds([])
        setGuides({})
      },
    )
  }

  /* ---------- 连线：输出桩 → 输入桩；拖出已连接的输入桩可断开 / 改接 ---------- */
  /** 连接 from → to：任何内容可互连、输入数量不限；同一对节点只保留一条 */
  const link = (from: string, to: string, save = true) => {
    if (from === to) return false
    const a = live.current.nodes.find((x) => x.id === from),
      b = live.current.nodes.find((x) => x.id === to)
    if (!a || !b || !TYPES[a.type].outs[0] || !TYPES[b.type].ins[0]) return false
    const c = canLink(a, b, live.current.nodes, live.current.edges)
    if (!c.ok) return (toast.warning(c.reason), false)
    if (save) commit()
    setEdges((es) => [...es.filter((x) => !(x.from === from && x.to === to)), { id: uid('e'), from, fp: 'out', to, tp: 'in' }])
    return true
  }
  const unlink = (from: string, to: string) => {
    commit()
    setEdges((es) => es.filter((x) => !(x.from === from && x.to === to)))
  }
  const nodeAt = (ev: PointerEvent) => {
    const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null
    const nid = el?.closest<HTMLElement>('[data-node]')?.dataset.node
    return live.current.nodes.find((x) => x.id === nid)
  }
  /** 输入侧加号：反向拖出，松手在其他节点上即把它接为当前节点的输入 */
  /** 连接失败动画：节点闪红；连线从光标端原路收回到起点；规则限制时在鼠标上方显示气泡 */
  const fail = (node: CNode, fixed: { x: number; y: number }, from: { x: number; y: number }, ev: PointerEvent, c: Exclude<LinkCheck, { ok: true }>) => {
    denyTimer.current.forEach(clearTimeout)
    setDeny(null)
    requestAnimationFrame(() => setDeny(node.id))
    denyTimer.current = [window.setTimeout(() => setDeny(null), 700)]
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 320)
      const e = 1 - (1 - k) ** 3
      if (k >= 1) return setRetract(null)
      setRetract({ a: fixed, b: { x: from.x + (fixed.x - from.x) * e, y: from.y + (fixed.y - from.y) * e } })
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
    if (c.kind === 'limit') {
      setTip({ x: ev.clientX, y: ev.clientY, text: c.reason })
      denyTimer.current.push(window.setTimeout(() => setTip(null), 1800))
    }
  }
  const connectTo = (to: CNode, e: RPE) => {
    const b = portPos(to, 'in', hOf(to))
    setTemp({ a: toWorld(e.clientX, e.clientY), b })
    setLinking({ id: to.id, dir: 'in' })
    drag(
      (ev) => setTemp({ a: toWorld(ev.clientX, ev.clientY), b }),
      (ev) => {
        setTemp(null)
        setLinking(null)
        const src = nodeAt(ev)
        if (!src || src.id === to.id) return
        const c = canLink(src, to, live.current.nodes, live.current.edges)
        if (!c.ok) return fail(src, b, toWorld(ev.clientX, ev.clientY), ev, c)
        link(src.id, to.id)
      },
    )
  }
  const connectFrom = (from: CNode, fp: string, e: RPE | PointerEvent, removed?: CEdge) => {
    const a = portPos(from, 'out', hOf(from))
    setTemp({ a, b: toWorld(e.clientX, e.clientY) })
    setLinking({ id: from.id, dir: 'out' })
    drag(
      (ev) => setTemp({ a, b: toWorld(ev.clientX, ev.clientY) }),
      (ev) => {
        setTemp(null)
        setLinking(null)
        const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null
        void el
        // 松手在节点上：接到输入桩（不限格式与数量）
        const target = nodeAt(ev)
        const inp = target && TYPES[target.type].ins[0]
        const to = inp ? target!.id : undefined,
          tp = inp ? inp.id : undefined
        if (!to || !tp || to === from.id) {
          if (removed) toast('已断开连线')
          return
        }
        // 节点引用规则：类型不支持 / 视频素材数量或时长超限时连接失败（拖动已有连线重接时，先排除原连线再判断）
        const es0 = removed ? live.current.edges.filter((x) => x.id !== removed.id) : live.current.edges
        const c = canLink(from, target!, live.current.nodes, es0)
        if (!c.ok) {
          return fail(target!, a, toWorld(ev.clientX, ev.clientY), ev, c)
        }
        if (!removed) commit()
        // 同一对节点只保留一条连线
        setEdges((es) => [...es.filter((x) => !(x.from === from.id && x.to === to)), { id: uid('e'), from: from.id, fp, to: to!, tp: tp! }])
      },
    )
  }
  const onPortDown = (n: CNode) => (e: RPE, pid: string) => {
    if (locked || e.button !== 0) return
    e.stopPropagation()
    connectFrom(n, pid, e)
  }
  const onInPortDown = (n: CNode) => (e: RPE) => {
    if (locked || e.button !== 0) return
    e.stopPropagation()
    connectTo(n, e)
  }

  /* ---------- 节点按下：选择 / 工具分发 ---------- */
  const onNodeDown = (n: CNode) => (e: RPE) => {
    if (e.button === 1) return
    e.stopPropagation()
    setMenu(null)
    setSelEdge(null)
    if (tool === 'hand' || space.current) return pan(e)
    if (tool === 'box') return startBox(e)
    if (tool === 'connect' && !locked && TYPES[n.type].outs[0]) return connectFrom(n, TYPES[n.type].outs[0].id, e)
    if (e.shiftKey) setSel((s) => (s.includes(n.id) ? s.filter((x) => x !== n.id) : [...s, n.id]))
    else if (!sel.includes(n.id)) setSel([n.id])
  }

  /* ---------- 编组背景：拖动整组 / 右键批量操作 ---------- */
  const groupIds = (gid: string) => (live.current.groups.find((g) => g.id === gid)?.ids ?? []).filter((id) => live.current.nodes.some((n) => n.id === id))
  const onGroupDown = (gid: string) => (e: RPE) => {
    if (e.button !== 0) return // 右键交给编组菜单，中键由捕获阶段平移
    e.stopPropagation()
    setMenu(null)
    setSelEdge(null)
    if (tool === 'hand' || space.current) return pan(e)
    if (tool !== 'select') return startBox(e) // 框选 / 连线工具：与画布空白处一致
    const ids = groupIds(gid)
    if (e.shiftKey) return setSel((s) => [...new Set([...s, ...ids])])
    setSel(ids)
    moved.current = false
    if (!locked) dragNodes(e, ids, false)
  }
  const onGroupContext = (gid: string) => (e: React.MouseEvent) => {
    setSel(groupIds(gid))
    openMenu(e, undefined, gid)
  }
  const cut = (ids: string[]) => {
    if (locked || !copy(ids, false)) return
    removeNodes(ids)
    toast.success(`已剪切 ${ids.length} 个节点`)
  }

  /* ---------- 编辑操作 ---------- */
  const patch = (id: string, p: Partial<CNode>, rec = false) => {
    if (rec) commit()
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...p } : n)))
  }
  const removeNodes = (ids: string[]) => {
    if (!ids.length || locked) return
    commit()
    setNodes((ns) => ns.filter((x) => !ids.includes(x.id)))
    setEdges((es) => es.filter((x) => !ids.includes(x.from) && !ids.includes(x.to)))
    setGroups((gs) => gs.map((g) => ({ ...g, ids: g.ids.filter((i) => !ids.includes(i)) })).filter((g) => g.ids.length))
    setSel([])
  }
  /** 编组：选中节点（单选 / 多选）外层加容器；节点只属于一个编组，重新编组时从原编组移出 */
  const group = (ids: string[]) => {
    if (!ids.length || locked) return
    commit()
    const n = live.current.groups.length + 1
    setGroups((gs) => [...gs.map((g) => ({ ...g, ids: g.ids.filter((i) => !ids.includes(i)) })).filter((g) => g.ids.length), { id: uid('g'), name: `编组 ${n}`, ids }])
    setMenu(null)
    toast.success(`已编组 ${ids.length} 个节点`)
  }
  const renameGroup = (id: string, name: string) => {
    commit()
    setGroups((gs) => gs.map((g) => (g.id === id ? { ...g, name } : g)))
  }
  const del = () => {
    if (locked) return
    if (selEdge) {
      commit()
      setEdges((es) => es.filter((x) => x.id !== selEdge))
      setSelEdge(null)
    } else removeNodes(sel)
  }
  /** 复制：保留节点间连线；成员全部被复制的编组一并复制（粘贴后仍为编组） */
  const copy = (ids: string[], notify = true) => {
    const { nodes: all, edges: es, groups: gs } = live.current
    const ns = all.filter((n) => ids.includes(n.id))
    if (!ns.length) return false
    clip.current = { nodes: ns, edges: es.filter((e) => ids.includes(e.from) && ids.includes(e.to)), groups: gs.filter((g) => g.ids.length && g.ids.every((i) => ids.includes(i))) }
    if (notify) toast.success(`已复制 ${ns.length} 个节点`)
    force((x) => x + 1)
    return true
  }
  /** 粘贴 / 副本：保留节点间连线，整体平移到目标点 */
  const place = (src: { nodes: CNode[]; edges: CEdge[]; groups?: CGroup[] }, at: { x: number; y: number } | { dx: number; dy: number }) => {
    if (!src.nodes.length || locked) return
    commit()
    const x0 = Math.min(...src.nodes.map((n) => n.x)),
      y0 = Math.min(...src.nodes.map((n) => n.y))
    const [dx, dy] = 'dx' in at ? [at.dx, at.dy] : [snap(at.x) - x0, snap(at.y) - y0]
    const map = new Map(src.nodes.map((n) => [n.id, uid()]))
    const ns = src.nodes.map((n) => ({ ...n, id: map.get(n.id)!, x: n.x + dx, y: n.y + dy, status: 'idle' as const }))
    const es = src.edges.map((e) => ({ ...e, id: uid('e'), from: map.get(e.from)!, to: map.get(e.to)! }))
    setNodes((x) => [...x, ...ns])
    setEdges((x) => [...x, ...es])
    if (src.groups?.length) setGroups((x) => [...x, ...src.groups!.map((g) => ({ ...g, id: uid('g'), ids: g.ids.map((i) => map.get(i)!) }))])
    setSel(ns.map((n) => n.id))
  }
  const duplicate = (ids: string[]) => place({ nodes: nodes.filter((n) => ids.includes(n.id)), edges: edges.filter((e) => ids.includes(e.from) && ids.includes(e.to)) }, { dx: GRID, dy: GRID })
  const paste = (at = pointer.current) => place(clip.current, at)

  const addNode = (type: NodeType, at?: { x: number; y: number }, p: Partial<CNode> = {}) => {
    if (locked) return
    commit()
    const c = at ?? toWorld(wrap.current!.getBoundingClientRect().left + size.w / 2 - NODE_W / 2, wrap.current!.getBoundingClientRect().top + size.h / 2 - 100)
    const n = makeNode(type, snap(c.x), snap(c.y), p, presets)
    setNodes((ns) => [...ns, n])
    setSel([n.id])
    setMenu(null)
    return n.id
  }

  const idleMediaNodes = useMemo(
    () =>
      nodes.filter(
        (n) =>
          (n.type === 'image' || n.type === 'audio' || n.type === 'video' || n.type === 'avatar') &&
          n.status === 'idle' &&
          !hasContent(n) &&
          !n.extract,
      ),
    [nodes],
  )

  const customizedPresets = !presetsEqual(presets, DEFAULT_NODE_PRESETS)

  const handleSavePresets = (next: NodePresets, syncExisting: boolean) => {
    setPresets(next)
    saveNodePresets(doc.id, next)
    if (syncExisting && idleMediaNodes.length > 0) {
      commit()
      setNodes((ns) =>
        ns.map((n) => {
          if (n.status !== 'idle' || hasContent(n) || n.extract) return n
          if (n.type === 'image') return { ...n, params: { ...n.params, ...next.image } }
          if (n.type === 'audio') return { ...n, params: { ...n.params, ...next.audio } }
          if (n.type === 'video') return { ...n, params: { ...n.params, ...next.video } }
          if (n.type === 'avatar') return { ...n, params: { ...n.params, ...next.avatar } }
          return n
        }),
      )
      toast.success(`已保存节点默认参数，并同步更新 ${idleMediaNodes.length} 个待生成节点`)
    } else {
      toast.success('已保存节点默认参数，后续新建节点将自动套用')
    }
  }

  const autoLayout = () => {
    if (!nodes.length) return
    commit()
    const lvl = new Map<string, number>()
    const depth = (id: string, seen = new Set<string>()): number => {
      if (lvl.has(id)) return lvl.get(id)!
      if (seen.has(id)) return 0
      seen.add(id)
      const d = Math.max(-1, ...edges.filter((e) => e.to === id).map((e) => depth(e.from, seen))) + 1
      lvl.set(id, d)
      return d
    }
    nodes.forEach((n) => depth(n.id))
    const cols = new Map<number, CNode[]>()
    nodes.forEach((n) => cols.set(lvl.get(n.id)!, [...(cols.get(lvl.get(n.id)!) ?? []), n]))
    const pos = new Map<string, { x: number; y: number }>()
    cols.forEach((list, d) => {
      let y = 0
      list.sort((a, b) => a.y - b.y).forEach((n) => {
        pos.set(n.id, { x: d * (NODE_W + 120), y }) // 列宽取标准宽度（≥ 任意节点宽度）
        y += snap(hOf(n) + 60)
      })
    })
    setNodes((ns) => ns.map((n) => ({ ...n, ...pos.get(n.id)! })))
    setTimeout(fit, 60)
  }

  /* ---------- 生成（含连线流光） ---------- */
  const upstreamOf = (id: string, ns = nodes) => edges.filter((e) => e.to === id).map((e) => ns.find((n) => n.id === e.from)).filter(Boolean) as CNode[]
  const run = async (id: string) => {
    const n = live.current.nodes.find((x) => x.id === id)
    if (!n || n.status === 'running') return
    const ups = upstreamOf(id, live.current.nodes)
    const refs = ups.filter((u) => u.content)
    if (n.params.mode === 'i2i' && !refs.some((u) => u.content?.kind === 'image')) return patch(id, { status: 'error', error: '图生图需要先连接参考图' })
    if (n.type === 'avatar' && n.params.mode !== 't2a' && !refs.some((u) => u.content?.kind === 'image')) return patch(id, { status: 'error', error: '需要先连接一张人物图片' })
    if (!n.prompt.trim() && !refs.length) return toast.warning('请先输入提示词，或连接带内容的上游节点')
    patch(id, { status: 'running', error: undefined })
    await new Promise((r) => setTimeout(r, 1800))
    const cur = live.current.nodes.find((x) => x.id === id)
    if (!cur) return
    patch(id, { status: 'success', content: generate(cur, refs), editing: false })
    toast.success(`「${cur.name}」生成完成 · 消耗 ${TYPES[cur.type].cost} 影豆`)
    setTimeout(() => setNodes((ns) => ns.map((x) => (x.id === id && x.status === 'success' ? { ...x, status: 'idle' } : x))), 1600)
  }

  /* ---------- 顶部悬浮操作栏：提取动作 / 下载 / 保存 / 放大 ---------- */
  // 生成的视频仅有封面（无真实文件）时，以演示视频代替下载 / 保存 / 预览的播放地址
  const fileOf = (c: VideoContent) => c.url ?? Object.values(CLIPS)[0]
  /** 在原节点右侧找一块不与任何节点重叠的位置：逐列向右，每列按 原位 / 下 / 上 交替尝试 */
  const freeSpot = (src: CNode, w: number, h: number) => {
    const GAP = 120,
      PAD = 40
    const rects = live.current.nodes.map((n) => ({ x: n.x, y: n.y, w: nodeW(n), h: hOf(n) }))
    const hit = (x: number, y: number) => rects.some((r) => x < r.x + r.w + PAD && x + w + PAD > r.x && y < r.y + r.h + PAD && y + h + PAD > r.y)
    for (let col = 0; col < 8; col++) {
      const x = snap(src.x + nodeW(src) + GAP + col * (NODE_W + GAP))
      for (let i = 0; i < 9; i++) {
        const step = Math.ceil(i / 2) * (i % 2 ? 1 : -1)
        const y = snap(src.y + step * (h + PAD))
        if (!hit(x, y)) return { x, y }
      }
    }
    return { x: snap(src.x), y: snap(src.y + hOf(src) + PAD * 2) }
  }
  const extractFrom = (src: CNode) => {
    const c = src.content
    if (locked || c?.kind !== 'video') return
    const at = freeSpot(src, nodeW(src), hOf(src))
    const nid = addNode('video', at, { name: '提取动作', extract: { src: c, range: [0, Math.min(30, c.duration)] } })
    if (!nid) return
    setEdges((es) => [...es, { id: uid('e'), from: src.id, fp: 'out', to: nid, tp: 'in' }])
  }
  const onAction = (n: CNode) => (a: NodeAction) => {
    const c = n.content
    const source = `万象画布 · ${doc.name}`
    if (c?.kind === 'image') {
      const ext = c.url.startsWith('data:image/png') ? 'png' : 'jpg'
      if (a === 'download') return void (download(c.url, `${n.name}.${ext}`), toast.success(`开始下载「${n.name}.${ext}」`))
      if (a === 'zoom') return setImgPreview({ url: c.url, name: n.name, w: c.w, h: c.h })
      if (a === 'save')
        setSaving({ kind: 'image', name: n.name, desc: n.prompt || undefined, src: c.url, w: c.w, h: c.h, format: ext.toUpperCase(), meta: [['分辨率', `${c.w}×${c.h}`], ['来源', source]] })
      return
    }
    if (c?.kind === 'audio') {
      if (a === 'download') {
        if (!c.url) return void toast.warning('该音频暂无可下载的源文件')
        return void (download(c.url, `${n.name}.mp3`), toast.success(`开始下载「${n.name}.mp3」`))
      }
      if (a === 'save')
        setSaving({ kind: 'audio', name: n.name, desc: n.prompt || undefined, file: c.url, wave: c.wave, duration: Math.round(c.duration), format: 'MP3', meta: [['时长', `${Math.round(c.duration)}s`], ['来源', source]] })
      return
    }
    if (c?.kind !== 'video') return
    const fname = `${n.name}.mp4`
    if (a === 'extract') return extractFrom(n)
    if (a === 'download') return void (download(fileOf(c), fname), toast.success(`开始下载「${fname}」`))
    if (a === 'zoom') return setPreview({ id: n.id, name: n.name, file: fileOf(c), poster: c.poster, w: c.w, h: c.h, duration: c.duration, fps: 30, sizeMB: 0 })
    setSaving({
      kind: 'video',
      name: n.name,
      desc: n.prompt || undefined,
      src: c.poster,
      file: fileOf(c),
      w: c.w,
      h: c.h,
      duration: Math.round(c.duration),
      format: 'MP4',
      meta: [
        ['分辨率', `${c.w}×${c.h}`],
        ['时长', `${Math.round(c.duration)}s`],
        ['来源', source],
      ],
    })
  }
  /** 「提取动作」节点：按截取片段扣除影豆，完成后结果写入节点，成为普通视频节点 */
  const runExtract = async (id: string) => {
    const n = live.current.nodes.find((x) => x.id === id)
    if (!n?.extract || n.status === 'running') return
    const [s, e] = n.extract.range
    const sec = Math.max(2, Math.min(30, Math.round(e - s)))
    const cost = costOf(sec)
    if (!spendBeans(cost)) return void toast.warning('影豆余额不足')
    patch(id, { status: 'running', error: undefined })
    await new Promise((r) => setTimeout(r, 2400))
    const cur = live.current.nodes.find((x) => x.id === id)
    if (!cur?.extract) return
    commit()
    patch(id, { status: 'success', content: { ...cur.extract.src, duration: sec, name: cur.name }, extract: undefined })
    toast.success(`「${cur.name}」提取完成 · 消耗 ${cost} 影豆`)
    setTimeout(() => setNodes((ns) => ns.map((x) => (x.id === id && x.status === 'success' ? { ...x, status: 'idle' } : x))), 1600)
  }

  /* ---------- 素材：上传 / 素材库 ---------- */
  const mediaKindOf = (t: NodeType): MediaKind | undefined => (t === 'avatar' ? 'image' : t === 'image' || t === 'audio' || t === 'video' ? t : undefined)
  const upload = async (id?: string, at?: { x: number; y: number }) => {
    const n = nodes.find((x) => x.id === id)
    const want = n ? mediaKindOf(n.type) : undefined
    const f = await pickFile(want ? ACCEPT[want] : [ACCEPT.image, ACCEPT.audio, ACCEPT.video].join(','))
    if (!f) return
    const k = kindOf(f)
    if (!k || (want && k !== want)) return toast.error(want ? `请选择 ${ACCEPT[want].split(',').filter((x) => x.startsWith('.')).join(' / ').toUpperCase()} 格式` : '不支持该文件格式')
    const t = toast.loading('正在读取文件…')
    try {
      const c = await readFile(f, k)
      t.update('已上传', 'success')
      setContent(id, k, c, at, f.name.replace(/\.\w+$/, ''))
    } catch {
      t.update('文件读取失败', 'error')
    }
  }
  /** 对话框内本地上传：按文件类型新建素材节点，放在当前节点左侧并自动接为输入 */
  const uploadLinked = async (id: string) => {
    const cur = nodes.find((x) => x.id === id)
    if (!cur || locked) return
    // 文本 / 脚本节点：仅可上传文本文件，读取后新建文本节点并接为输入
    if (cur.type === 'text' || cur.type === 'script') {
      const tf = await pickFile('.txt,.md,text/plain,text/markdown')
      if (!tf) return
      if (!/\.(txt|md)$/i.test(tf.name) && !tf.type.startsWith('text/')) return toast.error('请选择 TXT / MD 文本文件')
      const text = (await tf.text()).slice(0, 5000)
      if (!text.trim()) return toast.warning('文件内容为空')
      const nid = addNode('text', { x: cur.x - NODE_W - 160, y: cur.y + upstreamOf(id).length * 40 }, { content: { kind: 'text', text }, name: tf.name.replace(/\.\w+$/, '').slice(0, 16) })
      if (nid) (setEdges((es) => [...es, { id: uid('e'), from: nid, fp: 'out', to: id, tp: 'in' }]), setSel([id]))
      return void toast.success('已上传并连接到当前节点')
    }
    const f = await pickFile(ASSET_KINDS_ALL)
    if (!f) return
    const k = kindOf(f)
    if (!k) return toast.error('不支持该文件格式')
    if (!accepts(cur.type, k)) return toast.warning(`「${cur.name}」不支持引用${TYPES[k].label}`)
    const t = toast.loading('正在读取文件…')
    try {
      const c = await readFile(f, k)
      const chk = canLink(makeNode(k, 0, 0, { content: c }), cur, live.current.nodes, live.current.edges)
      if (!chk.ok) return void t.update(chk.reason, 'error')
      const n = upstreamOf(id).length
      const nid = addNode(k, { x: cur.x - NODE_W - 160, y: cur.y + n * 40 }, { content: c, name: f.name.replace(/\.\w+$/, '').slice(0, 16) })
      if (nid) {
        // 新节点尚未写入 live，直接追加连线
        setEdges((es) => [...es, { id: uid('e'), from: nid, fp: 'out', to: id, tp: 'in' }])
        setSel([id])
      }
      t.update('已上传并连接到当前节点', 'success')
    } catch {
      t.update('文件读取失败', 'error')
    }
  }
  const setContent = (id: string | undefined, k: MediaKind, c: Content, at?: { x: number; y: number }, name?: string) => {
    if (id) return patch(id, { content: c, status: 'idle', error: undefined }, true)
    addNode(k, at, { content: c, name: name?.slice(0, 16) ?? TYPES[k].label })
  }
  /** 对话框内素材库选择：每个素材新建节点，放在当前节点左侧并自动接为输入 */
  const linkAssets = (id: string, list: Asset[]) => {
    const cur = nodes.find((x) => x.id === id)
    if (!cur || locked || !list.length) return
    commit()
    const base = upstreamOf(id).length
    // 按引用规则逐个校验（类型 / 视频数量与时长），不符合的素材跳过并提示
    let es = live.current.edges
    const all = live.current.nodes.slice()
    const ns: CNode[] = []
    let why = ''
    list.forEach((a) => {
      const x = makeNode(a.kind as MediaKind, snap(cur.x - NODE_W - 160), snap(cur.y + (base + ns.length) * 40), { content: assetContent(a), name: a.name.slice(0, 16) })
      const c = canLink(x, cur, all, es)
      if (!c.ok) return void (why ||= c.reason)
      ns.push(x)
      all.push(x)
      es = [...es, { id: uid('e'), from: x.id, fp: 'out', to: id, tp: 'in' }]
    })
    if (why) toast.warning(ns.length ? `部分素材未添加：${why}` : why)
    if (!ns.length) return
    setNodes((x) => [...x, ...ns])
    setEdges((es) => [...es, ...ns.map((x) => ({ id: uid('e'), from: x.id, fp: 'out', to: id, tp: 'in' }))])
    setSel([id])
    toast.success(`已从素材库添加 ${ns.length} 个参考并连接到当前节点`)
  }
  const onLibPick = (list: Asset[]) => {
    const p = picker
    setPicker(null)
    if (!p) return
    if (p.link) return linkAssets(p.link, list)
    const a = list[0]
    if (a) setContent(p.node, a.kind as MediaKind, assetContent(a), p.at, a.name)
  }
  const onPick = (id: string) => (p: Pick) => {
    const n = nodes.find((x) => x.id === id)!
    if (p === 'upload') upload(id)
    else if (n.type === 'avatar') setPicker({ node: id, human: true })
    else setPicker({ node: id, kind: mediaKindOf(n.type) })
  }

  /* ---------- 键盘 ---------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.isContentEditable || t.closest('input, textarea, [role="dialog"]')) return
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (e.key === 'Escape') {
        setMenu(null)
        setSel([])
        setSelEdge(null)
      } else if (e.key === ' ') {
        space.current = true
        e.preventDefault()
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        del()
      } else if (mod && k === 'z') {
        e.preventDefault()
        ;(e.shiftKey ? redo : undo)()
      } else if (mod && k === 'y') redo()
      else if (mod && k === 'c') copy(live.current.sel)
      else if (mod && k === 'x') cut(live.current.sel)
      else if (mod && k === 'v') paste()
      else if (mod && k === 'd') {
        e.preventDefault()
        duplicate(live.current.sel)
      } else if (mod && k === 'g') {
        e.preventDefault()
        group(live.current.sel)
      } else if (mod && k === 'a') {
        e.preventDefault()
        setSel(live.current.nodes.map((n) => n.id))
      } else if (!mod && k === 'v') setTool('select')
      else if (!mod && k === 'm') setTool('box')
      else if (!mod && k === 'h') setTool('hand')
      else if (!mod && k === 'c') setTool('connect')
    }
    const up = (e: KeyboardEvent) => e.key === ' ' && (space.current = false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => (window.removeEventListener('keydown', down), window.removeEventListener('keyup', up))
  })

  /* ---------- 右键菜单：超出画布时翻转 ---------- */
  const openMenu = (e: React.MouseEvent, node?: string, group?: string) => {
    e.preventDefault()
    e.stopPropagation()
    const r = wrap.current!.getBoundingClientRect()
    const w = 224,
      h = node ? 216 : group ? 168 : 372
    let sx = e.clientX - r.left,
      sy = e.clientY - r.top
    if (sx + w > size.w - 8) sx -= w
    if (sy + h > size.h - 8) sy = Math.max(8, sy - h)
    const wp = toWorld(e.clientX, e.clientY)
    if (node && !sel.includes(node)) setSel([node])
    setMenu({ sx: Math.max(8, sx), sy, wx: wp.x, wy: wp.y, node, group })
  }
  const onBgContext = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement
    if (t !== e.currentTarget && !t.dataset.bg) return
    openMenu(e)
  }

  /* ---------- 派生 ---------- */
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const connected = useMemo(() => new Set(edges.map((e) => `${e.to}:in`)), [edges])
  const single = sel.length === 1 ? sel[0] : null

  const mm = useMemo(() => {
    const vx0 = -view.x / view.k,
      vy0 = -view.y / view.k,
      vx1 = vx0 + size.w / view.k,
      vy1 = vy0 + size.h / view.k
    const xs = [...nodes.flatMap((n) => [n.x, n.x + nodeW(n)]), vx0, vx1]
    const ys = [...nodes.flatMap((n) => [n.y, n.y + hOf(n)]), vy0, vy1]
    const x0 = Math.min(...xs) - 40,
      y0 = Math.min(...ys) - 40
    const s = Math.min(MINI.w / (Math.max(...xs) + 40 - x0), MINI.h / (Math.max(...ys) + 40 - y0))
    return { x0, y0, s, vp: { x: (vx0 - x0) * s, y: (vy0 - y0) * s, w: (vx1 - vx0) * s, h: (vy1 - vy0) * s } }
  }, [nodes, view, size, hOf])
  const onMini = (e: RPE) => {
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect()
    const go = (cx: number, cy: number) => {
      const wx = (cx - r.left) / mm.s + mm.x0,
        wy = (cy - r.top) / mm.s + mm.y0
      setView((v) => ({ ...v, x: size.w / 2 - wx * v.k, y: size.h / 2 - wy * v.k }))
    }
    go(e.clientX, e.clientY)
    drag((ev) => go(ev.clientX, ev.clientY))
  }

  const cursor = panning ? 'cursor-grabbing' : tool === 'hand' ? 'cursor-grab' : tool === 'box' || tool === 'connect' ? 'cursor-crosshair' : ''
  const midSel = (() => {
    const e = edges.find((x) => x.id === selEdge)
    const a = e && byId.get(e.from),
      b = e && byId.get(e.to)
    if (!e || !a || !b) return null
    const m = bezierMid(portPos(a, 'out', hOf(a)), portPos(b, 'in', hOf(b)))
    return { x: m.x * view.k + view.x, y: m.y * view.k + view.y }
  })()
  const menuNode = menu?.node ? byId.get(menu.node) : undefined
  const menuGroup = menu?.group ? groups.find((g) => g.id === menu.group) : undefined

  return (
    <div className="relative h-[var(--app-vh)]" style={{ marginInline: -PAD }}>
      <div
        ref={wrap}
        onPointerDownCapture={onDownCapture}
        onPointerDown={onBgDown}
        onPointerMove={(e) => wrap.current && (pointer.current = toWorld(e.clientX, e.clientY))}
        onContextMenu={onBgContext}
        data-bg="1"
        className={`absolute inset-0 overflow-hidden bg-[var(--canvas-bg)] outline-none select-none ${cursor}`}
        style={{
          backgroundImage: 'radial-gradient(var(--canvas-grid) 1.2px, transparent 1.2px)',
          backgroundSize: `${GRID * view.k}px ${GRID * view.k}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
      >
        {/* 世界层 */}
        <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }} data-bg="1">
          {/* 编组容器：位于连线与节点下层，范围按成员节点实时计算 */}
          {groups.map((g) => {
            const ms = g.ids.map((id) => byId.get(id)).filter(Boolean) as CNode[]
            if (!ms.length) return null
            const x0 = Math.min(...ms.map((n) => n.x)) - GROUP_PAD,
              y0 = Math.min(...ms.map((n) => n.y)) - GROUP_PAD,
              x1 = Math.max(...ms.map((n) => n.x + nodeW(n))) + GROUP_PAD,
              y1 = Math.max(...ms.map((n) => n.y + hOf(n))) + GROUP_PAD
            return (
              <GroupBox
                key={g.id}
                g={g}
                locked={locked}
                grab={tool === 'select' && !locked}
                box={{ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }}
                onSelect={() => setSel(ms.map((n) => n.id))}
                onRename={(v) => renameGroup(g.id, v)}
                onDown={onGroupDown(g.id)}
                onContext={onGroupContext(g.id)}
              />
            )
          })}
          <svg className="pointer-events-none absolute overflow-visible" style={{ left: 0, top: 0, width: 1, height: 1 }}>
            {edges.map((e) => {
              const a = byId.get(e.from),
                b = byId.get(e.to)
              if (!a || !b) return null
              const p = portPos(a, 'out', hOf(a)),
                q = portPos(b, 'in', hOf(b))
              const d = bezier(p, q)
              const run = b.status === 'running'
              const err = b.status === 'error'
              const on = selEdge === e.id
              const hot = on || hoverEdge === e.id
              const color = err ? 'var(--error)' : hot ? 'var(--accent)' : 'var(--border-strong)'
              const beam: BeamMode | null = err ? null : run ? 'fast' : sel.includes(b.id) ? 'slow' : fresh.has(e.id) ? 'once' : null
              const m = bezierMid(p, q)
              return (
                <g key={e.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={16}
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(ev) => {
                      if (tool === 'hand' || space.current || ev.button !== 0) return
                      ev.stopPropagation()
                      setMenu(null)
                      setSel([])
                      setSelEdge(e.id)
                    }}
                    onPointerEnter={() => setHoverEdge(e.id)}
                    onPointerLeave={() => setHoverEdge(null)}
                  />
                  {/* 底层静态线：默认中性弱化色；失败为红色虚线；悬停 / 选中连线为主色 */}
                  <path d={d} fill="none" stroke={color} strokeWidth={hot ? 2.5 : 1.5} strokeLinecap="round" strokeDasharray={err ? '6 4' : undefined} style={{ transition: 'stroke .2s, stroke-width .2s' }} />
                  {/* 光点巡游：处理中（快）> 输入端节点被选中（慢）> 新连线 / 输出成功（一次性） */}
                  {beam && <Beam id={e.id} d={d} p={p} q={q} mode={beam} onEnd={() => setFresh((f) => (f.delete(e.id), new Set(f)))} />}
                  {e.label && (
                    <foreignObject x={m.x - 40} y={m.y - 11} width={80} height={22} className="pointer-events-none overflow-visible">
                      <div className="mx-auto w-fit rounded-xs bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] shadow-[var(--shadow-md)]">{e.label}</div>
                    </foreignObject>
                  )}
                </g>
              )
            })}
            {temp && <path d={bezier(temp.a, temp.b)} fill="none" stroke="var(--accent)" strokeWidth={1.75} strokeDasharray="6 6" strokeLinecap="round" />}
            {/* 连接失败：红色连线原路收回 */}
            {retract && <path d={bezier(retract.a, retract.b)} fill="none" stroke="var(--error)" strokeWidth={1.75} strokeDasharray="6 6" strokeLinecap="round" />}
            {guides.x !== undefined && <line x1={guides.x} x2={guides.x} y1={-1e5} y2={1e5} stroke="var(--accent)" strokeWidth={1 / view.k} strokeDasharray="4 4" opacity={0.6} />}
            {guides.y !== undefined && <line y1={guides.y} y2={guides.y} x1={-1e5} x2={1e5} stroke="var(--accent)" strokeWidth={1 / view.k} strokeDasharray="4 4" opacity={0.6} />}
          </svg>
          {nodes.map((n) => (
            <NodeCard
              key={n.id}
              n={n}
              selected={sel.includes(n.id)}
              single={single === n.id}
              dragging={dragIds.includes(n.id)}
              locked={locked}
              connected={connected}
              upstream={upstreamOf(n.id)}
              measure={measure}
              wasDragged={() => moved.current}
              onPointerDown={onNodeDown(n)}
              onHeadDown={onHeadDown(n)}
              onPortDown={onPortDown(n)}
              onInPortDown={onInPortDown(n)}
              onContext={(e) => openMenu(e, n.id)}
              onPatch={(p, c) => patch(n.id, p, c)}
              onPick={onPick(n.id)}
              zoom={view.k}
              onLinkPick={() => setLinkFor(n.id)}
              onUpload={() => uploadLinked(n.id)}
              onLibrary={() => setPicker({ link: n.id })}
              onUnlink={(from) => unlink(from, n.id)}
              onGenerate={() => run(n.id)}
              onAction={onAction(n)}
              dim={!!linking && linking.id !== n.id && !(linking.dir === 'out' ? (() => { const f = nodes.find((x) => x.id === linking.id); return f && canLink(f, n, nodes, edges).ok })() : (() => { const t = nodes.find((x) => x.id === linking.id); return t && canLink(n, t, nodes, edges).ok })())}
              deny={deny === n.id}
              canvas={nodes.filter((x) => x.id !== n.id)}
              check={(fid) => { const f = nodes.find((x) => x.id === fid); return f ? canLink(f, n, nodes, edges) : { ok: false, kind: 'type', reason: '节点不存在' } }}
              onRefNode={(fid) => {
                if (edges.some((e) => e.from === fid && e.to === n.id)) return true
                const f = nodes.find((x) => x.id === fid)
                const c = f && canLink(f, n, nodes, edges)
                if (!f || !c || !c.ok) return (c && !c.ok && toast.warning(c.reason), false)
                link(fid, n.id)
                return true
              }}
              onExtract={() => runExtract(n.id)}
            />
          ))}
        </div>

        {/* 框选 */}
        {box && <div className="pointer-events-none absolute rounded-xs border border-accent bg-accent-soft" style={{ left: Math.min(box.x0, box.x1), top: Math.min(box.y0, box.y1), width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }} />}

        {/* 选中连线：中点剪刀按钮 */}
        {midSel && !locked && (
          <button
            data-overlay
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              commit()
              setEdges((es) => es.filter((x) => x.id !== selEdge))
              setSelEdge(null)
              toast('已断开连线')
            }}
            aria-label="断开连线"
            title="断开连线"
            className="anim-fade-up absolute z-20 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-accent bg-surface text-accent transition-[background-color,color,box-shadow] duration-150 hover:bg-[var(--surface-hover)] hover:text-accent-hover hover:shadow-[var(--glow-accent)]"
            style={{ left: midSel.x, top: midSel.y }}
          >
            <Scissors size={16} />
          </button>
        )}

        {/* 空画布引导 */}
        {!nodes.length && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="text-center">
              <div className="text-[16px] font-semibold text-[var(--text-secondary)]">右键画布添加第一个节点</div>
              <div className="pointer-events-auto mt-4 flex justify-center gap-2" data-overlay onPointerDown={(e) => e.stopPropagation()}>
                {ADDABLE.map((t) => {
                  const T = TYPES[t]
                  return (
                    <button key={t} onClick={() => addNode(t)} className="flex h-9 items-center gap-1.5 rounded-sm bg-surface px-3 text-[13px] text-fg-2 shadow-[var(--shadow-md)] transition-colors hover:bg-[var(--surface-hover)] hover:text-fg">
                      <T.icon size={16} style={{ color: T.color }} />
                      {T.label}
                    </button>
                  )
                })}
              </div>
              {/* 空白画布快捷预设概览条：创建画布后第一时间查看并调整生成节点默认参数 */}
              <div className="pointer-events-auto mt-3 flex justify-center" data-overlay onPointerDown={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setPresetOpen(true)}
                  className="group/p inline-flex h-8 items-center gap-2.5 rounded-full bg-surface/90 px-3.5 text-[12px] text-fg-3 shadow-[var(--shadow-1)] backdrop-blur-sm transition-colors hover:bg-surface hover:text-fg"
                >
                  <SlidersHorizontal size={16} className="text-accent" />
                  <span>默认参数：</span>
                  <span className="num text-fg-2">图片 {presets.image.ratio}·{presets.image.clarity}</span>
                  <span aria-hidden className="text-line-2">|</span>
                  <span className="num text-fg-2">视频 {presets.video.duration}·{presets.video.ratio}·{presets.video.clarity}</span>
                  <span aria-hidden className="text-line-2">|</span>
                  <span className="num text-fg-2">音频 {presets.audio.lang}·{presets.audio.rate}·{presets.audio.format}</span>
                  <span aria-hidden className="text-line-2">|</span>
                  <span className="num text-fg-2">数字人 {presets.avatar.gender}·{presets.avatar.age}·{presets.avatar.humanType}</span>
                  <span className="ml-0.5 font-semibold text-accent group-hover/p:underline">设置预设</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 右键菜单 */}
        {menu && (
          <div
            data-overlay
            onPointerDown={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            className="anim-fade-up absolute z-40 w-56 rounded-lg bg-surface p-1.5 shadow-[var(--shadow-xl)]"
            style={{ left: menu.sx, top: menu.sy }}
          >
            {menuGroup ? (
              <>
                <MenuTitle>{menuGroup.name}</MenuTitle>
                <MenuItem icon={Copy} label="复制" hint={key('C')} onClick={() => (copy(groupIds(menuGroup.id)), setMenu(null))} />
                <MenuItem icon={Scissors} label="剪切" hint={key('X')} disabled={locked} onClick={() => (cut(groupIds(menuGroup.id)), setMenu(null))} />
                <MenuSep />
                <MenuItem icon={Trash2} label="删除" hint="Delete" danger disabled={locked} onClick={() => (removeNodes(groupIds(menuGroup.id)), setMenu(null))} />
              </>
            ) : menuNode ? (
              <>
                <MenuItem icon={Copy} label="复制" hint={key('C')} onClick={() => (copy(sel.includes(menuNode.id) ? sel : [menuNode.id]), setMenu(null))} />
                <MenuItem icon={CopyPlus} label="创建副本" hint={key('D')} disabled={locked} onClick={() => (duplicate(sel.includes(menuNode.id) ? sel : [menuNode.id]), setMenu(null))} />
                <MenuItem icon={ClipboardPaste} label="粘贴" hint={key('V')} disabled={!clip.current.nodes.length || locked} onClick={() => (paste({ x: menu.wx, y: menu.wy }), setMenu(null))} />
                <MenuItem icon={Group} label="编组" hint={key('G')} disabled={locked} onClick={() => group(sel.includes(menuNode.id) ? sel : [menuNode.id])} />
                <MenuSep />
                <MenuItem icon={Trash2} label="删除" hint="Delete" danger disabled={locked} onClick={() => (removeNodes(sel.includes(menuNode.id) ? sel : [menuNode.id]), setMenu(null))} />
              </>
            ) : (
              <>
                <MenuTitle>添加节点</MenuTitle>
                {ADDABLE.map((t) => (
                  <MenuItem key={t} icon={TYPES[t].icon} label={TYPES[t].label} disabled={locked} onClick={() => addNode(t, { x: menu.wx, y: menu.wy })} />
                ))}
                <MenuSep />
                <MenuTitle>素材</MenuTitle>
                <MenuItem icon={UploadIcon} label="上传" disabled={locked} onClick={() => (upload(undefined, { x: menu.wx, y: menu.wy }), setMenu(null))} />
                <MenuItem icon={FolderOpen} label="素材库选择" disabled={locked} onClick={() => (setPicker({ at: { x: menu.wx, y: menu.wy } }), setMenu(null))} />
                <MenuSep />
                <MenuItem icon={SlidersHorizontal} label="节点默认参数…" color="var(--accent)" onClick={() => (setPresetOpen(true), setMenu(null))} />
                <MenuItem icon={ClipboardPaste} label="粘贴" hint={key('V')} disabled={!clip.current.nodes.length || locked} onClick={() => (paste({ x: menu.wx, y: menu.wy }), setMenu(null))} />
                <MenuItem icon={Undo2} label="撤销" hint={key('Z')} disabled={!past.current.length} onClick={() => (undo(), setMenu(null))} />
              </>
            )}
          </div>
        )}

        {/* 左侧快捷栏：与右键菜单一致的添加节点 / 素材操作，新建在视口中央 */}
        <div data-overlay onPointerDown={(e) => e.stopPropagation()} role="toolbar" aria-orientation="vertical" aria-label="添加节点与素材" className="absolute top-1/2 left-4 z-30 flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-lg bg-surface p-1 shadow-[var(--shadow-lg)]">
          {ADDABLE.map((t) => (
            <RailBtn key={t} icon={TYPES[t].icon} label={TYPES[t].label} color={TYPES[t].color} disabled={locked} onClick={() => addNode(t)} />
          ))}
          <span aria-hidden className="my-1 h-px w-5 bg-[var(--border)]" />
          <RailBtn icon={UploadIcon} label="上传" disabled={locked} onClick={() => upload()} />
          <RailBtn icon={FolderOpen} label="素材库选择" disabled={locked} onClick={() => setPicker({})} />
          <span aria-hidden className="my-1 h-px w-5 bg-[var(--border)]" />
          <RailBtn icon={SlidersHorizontal} label="节点默认参数" color={customizedPresets ? 'var(--accent)' : undefined} dot={customizedPresets} onClick={() => setPresetOpen(true)} />
        </div>

        {/* 底部浮动工具栏 */}
        <div data-overlay onPointerDown={(e) => e.stopPropagation()} className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-lg bg-surface p-1 shadow-[var(--shadow-lg)]">
          <ToolBtn icon={MousePointer2} label="选择 (V)" active={tool === 'select'} onClick={() => setTool('select')} />
          <ToolBtn icon={BoxSelect} label="框选 (M)" active={tool === 'box'} onClick={() => setTool('box')} />
          <ToolBtn icon={Hand} label="手型 (H) · 空格拖拽" active={tool === 'hand'} onClick={() => setTool('hand')} />
          <ToolBtn icon={Cable} label="连线 (C)：从节点拖到另一个节点" active={tool === 'connect'} onClick={() => setTool('connect')} />
          <Sep />
          <ToolBtn icon={Undo2} label={`撤销 (${key('Z')})`} onClick={undo} disabled={!past.current.length} />
          <ToolBtn icon={Redo2} label={`重做 (${isMac ? '⇧⌘Z' : 'Ctrl+Y'})`} onClick={redo} disabled={!future.current.length} />
          <ToolBtn icon={Trash2} label="删除 (Delete)" onClick={del} disabled={(!sel.length && !selEdge) || locked} />
          <Sep />
          <ToolBtn icon={LayoutGrid} label="自动布局" onClick={autoLayout} disabled={locked || nodes.length < 2} />
        </div>

        {locked && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[12px] text-[var(--text-secondary)] shadow-[var(--shadow-md)]">
            <Lock size={16} /> 画布已锁定，节点不可编辑、移动与连线
          </div>
        )}
      </div>

      {/* 顶栏：叠加在画布上，左侧层级面包屑，右侧画布控制条 */}
      <div data-overlay className="pointer-events-none absolute inset-x-0 top-0 z-30" style={{ paddingInline: PAD }}>
        <TopBar
          left={
            <span className="pointer-events-auto inline-flex max-w-full">
              <Breadcrumb path={doc.folderId ? ['万象画布', '全部画布', doc.name] : ['万象画布', doc.name]} onGo={(d) => navigate(d === 0 ? 'canvas' : 'canvas/all')} last={<DocName id={doc.id} name={doc.name} />} />
            </span>
          }
          right={
            <div className="pointer-events-auto flex shrink-0 items-center gap-2">
              {/* 常驻主入口：统一设置新建生成节点的默认参数，悬停可快速预览当前配置 */}
              <div className="group/preset relative">
                <button
                  type="button"
                  onClick={() => setPresetOpen(true)}
                  className={`flex h-9 items-center gap-1.5 rounded-sm px-3 text-[13px] font-medium transition-colors ${
                    presetOpen || customizedPresets
                      ? 'bg-accent-soft text-accent shadow-[var(--shadow-card)]'
                      : 'bg-surface text-fg-2 shadow-[var(--shadow-card)] hover:bg-surface-2 hover:text-fg'
                  }`}
                >
                  <SlidersHorizontal size={16} />
                  <span>节点参数</span>
                  {customizedPresets && <span aria-hidden className="size-1.5 rounded-full bg-accent" />}
                </button>
                <div
                  role="tooltip"
                  className="pointer-events-none invisible absolute top-full right-0 z-40 mt-2 min-w-76 translate-y-1 rounded-md bg-surface-3 p-3 text-[12px] whitespace-nowrap opacity-0 shadow-[var(--shadow-4)] transition-all duration-150 group-hover/preset:visible group-hover/preset:translate-y-0 group-hover/preset:opacity-100"
                >
                  <div className="mb-2 flex items-center justify-between font-semibold text-fg">
                    <span>当前新建节点默认参数</span>
                    <span className="text-[11px] font-normal text-accent">点击调整</span>
                  </div>
                  <div className="space-y-1.5 text-[12px]">
                    <div className="flex items-center justify-between gap-4 text-fg-2">
                      <span className="flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full" style={{ background: TYPES.image.color }} />
                        图片
                      </span>
                      <span className="num font-medium text-fg">{presets.image.ratio} · {presets.image.clarity}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-fg-2">
                      <span className="flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full" style={{ background: TYPES.video.color }} />
                        视频
                      </span>
                      <span className="num font-medium text-fg">
                        {videoModelLabel(presets.video.model || DEFAULT_NODE_PRESETS.video.model)} · {presets.video.duration} · {presets.video.ratio} · {presets.video.clarity}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-fg-2">
                      <span className="flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full" style={{ background: TYPES.audio.color }} />
                        音频
                      </span>
                      <span className="num font-medium text-fg">{presets.audio.lang} · {presets.audio.rate} · {presets.audio.format}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-fg-2">
                      <span className="flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full" style={{ background: TYPES.avatar.color }} />
                        数字人
                      </span>
                      <span className="num font-medium text-fg">{presets.avatar.gender} · {presets.avatar.age} · {presets.avatar.humanType}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-surface p-1 shadow-[var(--shadow-card)]">
              <ToolBtn icon={Minus} label="缩小" onClick={() => zoomAt(view.k / 1.2)} />
              <button onClick={() => zoomAt(1)} title="重置为 100%" className="mono h-8 w-12 rounded-sm text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]">
                {Math.round(view.k * 100)}%
              </button>
              <ToolBtn icon={Plus} label="放大" onClick={() => zoomAt(view.k * 1.2)} />
              <ToolBtn icon={Maximize} label="适应画布" onClick={fit} />
              <ToolBtn icon={locked ? Lock : Unlock} label={locked ? '解锁画布' : '锁定画布'} active={locked} onClick={() => setLocked((l) => !l)} />
              <ToolBtn icon={MapIcon} label={showMini ? '隐藏小地图' : '显示小地图'} active={showMini} onClick={() => setShowMini((s) => !s)} />
              <span data-qa className="contents">
                <ToolBtn icon={Zap} label="快捷操作" active={qa} onClick={() => setQa((v) => !v)} />
              </span>
              </div>
            </div>
          }
        />
        {/* 控制条下方靠右：小地图 → 快捷操作清单，依次纵向排列 */}
        <div className="mt-2 flex flex-col items-end gap-2">
        {showMini && (
          <div className="anim-fade-up flex justify-end">
            <div onPointerDown={onMini} className="pointer-events-auto relative cursor-pointer overflow-hidden rounded-lg border border-[var(--border)] bg-surface shadow-[var(--shadow-lg)]" style={{ width: MINI.w, height: MINI.h }} title="点击或拖拽跳转视口">
              {nodes.map((n) => (
                <span key={n.id} className="absolute rounded-xs" style={{ left: (n.x - mm.x0) * mm.s, top: (n.y - mm.y0) * mm.s, width: nodeW(n) * mm.s, height: hOf(n) * mm.s, background: TYPES[n.type].color, opacity: sel.includes(n.id) ? 0.95 : 0.55 }} />
              ))}
              <span className="pointer-events-none absolute rounded-xs border border-accent bg-accent-soft" style={{ left: mm.vp.x, top: mm.vp.y, width: mm.vp.w, height: mm.vp.h }} />
            </div>
          </div>
        )}
        {qa && <QuickList onClose={closeQa} />}
        </div>
      </div>

      <MaterialPickerModal
        open={!!picker}
        onClose={() => setPicker(null)}
        onPick={onLibPick}
        kind={picker?.human ? 'human' : (picker?.kind ?? LIB_KINDS)}
        root={picker?.human ? 'human' : 'material'}
        multi={!!picker?.link}
        max={9}
        title={picker?.human ? '从数字人库选择' : picker?.link ? '从素材库选择参考' : `从素材库选择${picker?.kind ? TYPES[picker.kind].label : '素材'}`}
      />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <NodePresetDrawer
        open={presetOpen}
        value={presets}
        idleMediaCount={idleMediaNodes.length}
        onClose={() => setPresetOpen(false)}
        onSave={handleSavePresets}
      />
      {/* 规则限制提示：鼠标松开位置上方的悬浮气泡 */}
      {tip &&
        createPortal(
          <div role="alert" className="anim-fade-up pointer-events-none fixed z-[950] -translate-x-1/2 rounded-sm bg-surface-3 px-3 py-1.5 text-[12px] font-medium whitespace-nowrap text-fg shadow-[var(--shadow-md)] ring-1 ring-[var(--error)]" style={{ left: tip.x, top: tip.y - 44 }}>
            {tip.text}
          </div>,
          document.body,
        )}
      <VideoPreview clip={preview} onClose={() => setPreview(null)} />
      <ImagePreview img={imgPreview} onClose={() => setImgPreview(null)} />
      {/* 选择画布节点：右侧抽屉，点击节点即接为当前节点的输入 */}
      <Drawer open={!!linkFor} onClose={() => setLinkFor(null)} side="right" label="选择画布节点">
        <TitleHead title="选择画布节点" />
        <ModalBody>
          <NodeList
            nodes={nodes.filter((x) => x.id !== linkFor && TYPES[x.type].outs[0])}
            linked={new Set(linkFor ? upstreamOf(linkFor).map((u) => u.id) : [])}
            why={(id) => {
              const f = nodes.find((x) => x.id === id),
                t = nodes.find((x) => x.id === linkFor)
              const c = f && t ? canLink(f, t, nodes, edges) : null
              return c && !c.ok ? c.reason : undefined
            }}
            onPick={(id) => {
              const to = linkFor!
              if (!link(id, to)) return
              setSel([to])
              setLinkFor(null)
              toast.success(`已连接「${nodes.find((x) => x.id === id)?.name}」`)
            }}
          />
        </ModalBody>
      </Drawer>
    </div>
  )
}

/** 图片纯预览弹窗（与视频预览同款裸弹窗） */
function ImagePreview({ img, onClose }: { img: { url: string; name: string; w: number; h: number } | null; onClose: () => void }) {
  const [last, setLast] = useState(img)
  if (img && img !== last) setLast(img)
  const cur = img ?? last
  return (
    <Modal open={!!img} onClose={onClose} variant="bare" label={cur?.name ?? '图片预览'}>
      {cur && <img src={cur.url} alt={cur.name} draggable={false} className="pointer-events-auto block rounded-md bg-bg object-contain shadow-[var(--shadow-4)]" style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)' }} />}
    </Modal>
  )
}
