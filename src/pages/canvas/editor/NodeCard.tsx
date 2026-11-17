import { createPortal } from 'react-dom'
import { renderToStaticMarkup } from 'react-dom/server'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react'
import { ArrowUp, Volume2, VolumeX, Bold, Boxes, CreditBtn, Download, Eraser, Field, Italic, SlidersHorizontal, toast, Maximize2, Minimize2, Plus, X, CheckIcon, ChevronDown, ChevronRight, Search, FolderOpen, Loader2, Pause, Pencil, Play, TriangleAlert, Underline, UploadIcon, WandSparkles, WxBean, WxDigitalHuman, WxMotionRef, WxMotionReplicate, WxSave, type LucideIcon } from '@/aurora-kit'
import { ModelCard, type ModelOpt } from '@/pages/smart-create/element/Picker'
import { DigitalHumanEditModal } from '@/pages/smart-create/free/AssetModals'
import type { BindAsset } from '@/pages/smart-create/free/assets'
import { DURATION_RANGE } from '@/pages/smart-create/free/data'
import { Segmented } from '@/pages/smart-create/free/Settings'
import { RangeSelector } from '@/pages/toolbox/motion/Workbench'
import { costOf } from '@/pages/toolbox/motion/store'
import { BAR_GAP, BODY_PAD, EXTRACT_W, HEAD_H, NODE_MAX_BODY, PANEL_GAP, PANEL_W, PLUS_OFF, PLUS_ZONE, mediaBox, nodeW } from '../geometry'
import { TYPES, fmtDur, specLabel, type CNode, type NodeType } from '../types'
import { accepts, type LinkCheck } from '../rules'

export type Pick = 'upload' | 'library'
/** 顶部悬浮操作栏的操作 */
export type NodeAction = 'extract' | 'download' | 'save' | 'zoom'

/** 节点已有内容（文本需非空）：有内容的节点不再提供 AI 对话框 */
export const hasContent = (n: CNode) => !!n.content && (n.content.kind !== 'text' || !!n.content.text.trim())

/** 已有内容时的顶部悬浮操作栏：按节点类型逐步开放（目前开放视频 / 图片 / 音频）；primary 为图标 + 文字，tools 为图标按钮组 */
type BarItem = { id: NodeAction; label: string; icon: LucideIcon }
const DOWNLOAD: BarItem = { id: 'download', label: '下载', icon: Download }
const SAVE: BarItem = { id: 'save', label: '保存至素材库', icon: WxSave }
const ZOOM: BarItem = { id: 'zoom', label: '放大预览', icon: Maximize2 }
const TOOLBARS: Partial<Record<NodeType, { primary: BarItem[]; tools: BarItem[] }>> = {
  image: { primary: [], tools: [DOWNLOAD, SAVE, ZOOM] },
  audio: { primary: [], tools: [DOWNLOAD, SAVE] },
  video: {
    primary: [{ id: 'extract', label: '动作复刻', icon: WxMotionReplicate }],
    tools: [DOWNLOAD, SAVE, ZOOM],
  },
}

type Props = {
  n: CNode
  selected: boolean
  /** 唯一选中：展开 AI 对话框 */
  single: boolean
  dragging: boolean
  locked: boolean
  connected: Set<string>
  upstream: CNode[]
  measure: (el: HTMLDivElement | null) => void
  wasDragged: () => boolean
  onPointerDown: (e: RPE) => void
  onHeadDown: (e: RPE) => void
  onPortDown: (e: RPE, pid: string) => void
  onInPortDown: (e: RPE) => void
  onContext: (e: React.MouseEvent) => void
  onPatch: (p: Partial<CNode>, commit?: boolean) => void
  onPick: (p: Pick) => void
  onGenerate: () => void
  /** 对话框：打开“选择画布节点”抽屉 */
  onLinkPick: () => void
  /** 对话框：本地上传并自动连接 */
  onUpload: () => void
  /** 对话框：从素材库选择并自动连接 */
  onLibrary: () => void
  /** 删除参考素材（同时切断连线） */
  onUnlink: (from: string) => void
  /** 画布缩放：对话框反向缩放，始终保持正常显示大小 */
  zoom: number
  /** 顶部悬浮操作栏 */
  onAction: (a: NodeAction) => void
  /** 「提取动作」节点：开始提取 */
  onExtract: () => void
  /** 拖出连线时：当前节点不可被连接（微微置灰） */
  dim?: boolean
  /** 连接失败：短暂闪烁红色 */
  deny?: boolean
  /** 画布中的其他节点（@ 引用选择器第二层素材列表） */
  canvas: CNode[]
  /** 检查某节点能否作为当前节点的参考 */
  check: (id: string) => LinkCheck
  /** 将画布节点接为当前节点的参考；返回是否成功 */
  onRefNode: (id: string) => boolean
}

/* ================= 节点卡片 ================= */
export default function NodeCard(props: Props) {
  const { n, selected, single, dragging, locked, measure, wasDragged, onPointerDown, onHeadDown, onPortDown, onInPortDown, onContext, onPatch } = props
  const t = TYPES[n.type]
  const st = n.status
  const [naming, setNaming] = useState(false)
  const [editingHuman, setEditingHuman] = useState(false)
  const pending = !!n.extract && !hasContent(n)
  const showPrompt = single && t.gen && !n.collapsed && st !== 'disabled' && !hasContent(n) && !pending
  const showExtract = single && pending && !n.collapsed && st !== 'disabled'
  const bar = TOOLBARS[n.type]
  const showBar = single && !!bar && hasContent(n) && st !== 'running' && st !== 'disabled' && !dragging

  const ring =
    st === 'running'
      ? 'border-transparent node-running' // 描边由流光层（.spin-border.is-focus）呈现，外发光呼吸
      : st === 'success'
        ? 'border-success shadow-[var(--shadow-success)]'
        : st === 'error'
          ? 'border-[var(--error)] shadow-[var(--shadow-error)]'
          : st === 'disabled'
            ? 'pointer-events-none border-[var(--border-subtle)] opacity-[var(--disabled-opacity)] shadow-none'
            : selected
              ? 'bg-[var(--surface-hover)] outline-1' // 描边 / 外发光颜色取节点类型色（见 style）
              : 'border-[var(--border)] shadow-[var(--shadow-md)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:shadow-[var(--shadow-lg)]'
  const selRing = selected && st === 'idle' ? { borderColor: t.color, outlineColor: t.color, boxShadow: `0 0 0 4px color-mix(in srgb, ${t.color} 22%, transparent), var(--shadow-lg)` } : undefined

  const StatusIcon = st === 'running' ? Loader2 : st === 'success' ? CheckIcon : st === 'error' ? TriangleAlert : t.icon
  const statusCls = st === 'running' ? 'animate-spin text-accent' : st === 'success' ? 'text-success' : st === 'error' ? 'text-[var(--error)]' : ''
  const spec = specLabel(n)
  const media = mediaBox(n) // 画面内容：节点按比例收窄，内容区不再限高滚动

  return (
    <div
      ref={measure}
      data-node={n.id}
      onPointerDown={onPointerDown}
      onContextMenu={onContext}
      className={`group/node absolute rounded-lg border bg-surface transition-[background-color,border-color,box-shadow,opacity] duration-200 ease-[var(--ease-ui8)] ${ring} ${dragging ? 'opacity-[var(--drag-opacity)] shadow-[var(--shadow-drag)]' : ''} ${props.dim ? 'opacity-[var(--disabled-opacity)] grayscale' : ''} ${props.deny ? 'node-deny' : ''}`}
      style={{ left: n.x, top: n.y, width: nodeW(n), zIndex: selected || dragging ? 10 : 1, ...selRing }}
    >
      {/* 运行中：描边流光 · 聚焦模式 */}
      {st === 'running' && <span aria-hidden className="spin-border is-focus node-flow" />}
      {/* 信息栏 */}
      <div
        onPointerDown={onHeadDown}
        className={`flex items-center gap-2 px-3 ${n.collapsed ? 'rounded-lg' : 'rounded-t-lg border-b border-[var(--border)]'} ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`}
        style={{ height: HEAD_H, background: t.tint ? `color-mix(in srgb, ${t.color} 9%, var(--surface-elevated))` : 'var(--surface-elevated)' }}
      >
        <StatusIcon size={16} className={`shrink-0 ${statusCls}`} style={st === 'idle' || st === 'disabled' ? { color: t.color } : undefined} />
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {naming ? (
            <NameInput value={n.name} onDone={(v) => (setNaming(false), v && onPatch({ name: v }, true))} />
          ) : (
            <button onPointerUp={() => !wasDragged() && !locked && setNaming(true)} className="block max-w-full cursor-text truncate text-left text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]" title="点击重命名">
              {n.name}
            </button>
          )}
          {n.type === 'avatar' && !naming && !locked && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => (e.stopPropagation(), setEditingHuman(true))}
              aria-label="编辑数字人"
              title="编辑数字人"
              className="grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-accent-soft hover:text-accent"
            >
              <Pencil size={14} />
            </button>
          )}
        </div>
        {st === 'error' ? (
          <span className="max-w-[140px] shrink-0 truncate text-[11px] text-[var(--error)]" title={n.error}>{n.error}</span>
        ) : (
          spec && <span className="num shrink-0 text-[11px] text-[var(--text-tertiary)]">{spec}</span>
        )}
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => onPatch({ collapsed: !n.collapsed }, true)} aria-label={n.collapsed ? '展开节点' : '折叠节点'} className="-mr-1 grid size-6 shrink-0 place-items-center rounded-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]">
          <ChevronDown size={16} className={`transition-transform duration-300 ease-[var(--ease-ui8)] ${n.collapsed ? '-rotate-90' : ''}`} />
        </button>
      </div>

      {/* 连接桩：默认隐藏；悬浮 / 选中时在卡片两侧外垂直居中显示加号，靠近时吸附跟随光标，按下拖拽连线 */}
      {!locked && t.ins[0] && <PlusHandle side="in" show={selected} onDown={onInPortDown} />}
      {!locked && t.outs[0] && <PlusHandle side="out" show={selected} onDown={(e) => onPortDown(e, t.outs[0].id)} />}

      {/* 折叠：内容区 + 对话框整体收起（面板展开动效） */}
      <div className="grid transition-[grid-template-rows] duration-300 ease-[var(--ease-ui8)]" style={{ gridTemplateRows: n.collapsed ? '0fr' : '1fr' }}>
        <div className={n.collapsed ? 'min-h-0 overflow-hidden' : ''}>
          <div style={{ padding: BODY_PAD }}>
            <div data-scroll className="scroll-hover overflow-y-auto" style={{ maxHeight: media ? undefined : NODE_MAX_BODY }}>
              <Body {...props} />
            </div>
          </div>
        </div>
      </div>

      {/* AI 对话框：唯一选中时独立悬浮在节点下方（不占节点高度，不影响连线定位） */}
      {showPrompt && <PromptPanel {...props} />}
      {/* 「提取动作」节点：下方为截取操作框（替代 AI 对话框） */}
      {showExtract && <ExtractPanel {...props} />}
      {/* 已有内容：顶部悬浮操作栏，与卡片居中对齐、距卡片 BAR_GAP */}
      {showBar && <NodeToolbar bar={bar} locked={locked} zoom={props.zoom} onAction={props.onAction} />}
      <DigitalHumanEditModal
        asset={editingHuman ? humanAsset(n) : null}
        onClose={() => setEditingHuman(false)}
        onSave={(binding) => {
          const content = n.content?.kind === 'image' ? { ...n.content, name: binding.name } : n.content
          onPatch(
            {
              name: binding.name,
              content,
              human: {
                desc: binding.desc,
                gender: binding.gender,
                age: binding.age,
                look: binding.look,
                voice: binding.voice,
                voiceId: binding.voiceId,
                voiceFile: binding.voiceFile,
              },
            },
            true,
          )
          setEditingHuman(false)
          toast.success(`已保存数字人「${binding.name}」`)
        }}
      />
    </div>
  )
}

function humanAsset(n: CNode): BindAsset {
  const image = n.content?.kind === 'image' ? n.content : undefined
  return {
    id: n.id,
    type: 'human',
    name: n.name,
    sys: false,
    words: [],
    bind: {
      name: image?.name ?? n.name,
      thumb: image?.url,
      src: image?.url,
      from: 'human',
      ...n.human,
    },
  }
}

/* ---------------- 顶部悬浮操作栏 ---------------- */
function NodeToolbar({ bar, locked, zoom, onAction }: { bar: NonNullable<(typeof TOOLBARS)[NodeType]>; locked: boolean; zoom: number; onAction: (a: NodeAction) => void }) {
  const k = zoom || 1
  // 创建新节点的操作在锁定画布时不可用
  const off = (id: NodeAction) => locked && id === 'extract'
  return (
    <div
      data-overlay
      role="toolbar"
      aria-label="节点操作"
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
      className="anim-fade-up absolute left-1/2 z-30 flex cursor-default items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] p-1 whitespace-nowrap shadow-[var(--shadow-lg)]"
      // 反向缩放：屏幕上始终为正常大小、距卡片 BAR_GAP
      style={{ bottom: `calc(100% + ${BAR_GAP / k}px)`, translate: '-50% 0', scale: `${1 / k}`, transformOrigin: 'bottom center' }}
    >
      {bar.primary.map((b) => (
        <button key={b.id} onClick={() => onAction(b.id)} disabled={off(b.id)} className="flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-[12px] font-medium text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-[var(--disabled-opacity)]">
          <b.icon size={16} className="shrink-0" />
          {b.label}
        </button>
      ))}
      {bar.primary.length > 0 && bar.tools.length > 0 && <span aria-hidden className="mx-1 h-4 w-px bg-line-2" />}
      {bar.tools.map((b) => (
        <button key={b.id} onClick={() => onAction(b.id)} disabled={off(b.id)} aria-label={b.label} title={b.label} className="grid size-8 place-items-center rounded-sm text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-[var(--disabled-opacity)]">
          <b.icon size={16} />
        </button>
      ))}
    </div>
  )
}

/* ---------------- 「提取动作」操作框（悬浮在节点下方） ---------------- */
function ExtractPanel({ n, zoom, onPatch, onExtract }: Props) {
  const k = zoom || 1
  const x = n.extract!
  const running = n.status === 'running'
  const len = Math.round(x.range[1] - x.range[0])
  return (
    <div
      data-overlay
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
      className="anim-fade-up absolute left-1/2 cursor-default"
      style={{ top: `calc(100% + ${PANEL_GAP / k}px)`, width: EXTRACT_W, translate: '-50% 0', scale: `${1 / k}`, transformOrigin: 'top center' }}
    >
      <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-4 shadow-[var(--shadow-lg)]">
        <div className="flex items-center gap-2">
          <WxMotionRef size={16} className="shrink-0 text-accent" />
          <span className="text-[14px] font-semibold text-fg">截取动作片段</span>
          <span className="num ml-auto text-[12px] text-fg-3">原片时长 {fmtDur(x.src.duration)}</span>
        </div>
        <div className={running ? 'pointer-events-none opacity-[var(--disabled-opacity)]' : ''}>
          <RangeSelector total={x.src.duration} range={x.range} poster={x.src.poster} onChange={(r) => onPatch({ extract: { ...x, range: r } })} />
        </div>
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1 text-[12px] text-fg-3">将提取片段中的人物肢体与关节轨迹，生成可复用的动作参考视频</span>
          <CreditBtn
            s="sm"
            cost={costOf(len)}
            disabled={running}
            onClick={onExtract}
            label={
              running ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  提取中
                </>
              ) : (
                '深度动作捕捉'
              )
            }
          />
        </div>
      </div>
    </div>
  )
}

/* ---------------- 连接桩（加号） ---------------- */
const PLUS_FOLLOW = { x: 18, y: 36 } // 吸附跟随的最大偏移
function PlusHandle({ side, show, onDown }: { side: 'in' | 'out'; show: boolean; onDown: (e: RPE) => void }) {
  const [off, setOff] = useState<{ x: number; y: number } | null>(null)
  const move = (e: RPE<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const k = r.width / PLUS_ZONE.w // 画布缩放
    const dx = (e.clientX - r.left - r.width / 2) / k,
      dy = (e.clientY - r.top - r.height / 2) / k
    setOff({ x: Math.max(-PLUS_FOLLOW.x, Math.min(PLUS_FOLLOW.x, dx)), y: Math.max(-PLUS_FOLLOW.y, Math.min(PLUS_FOLLOW.y, dy)) })
  }
  return (
    <div
      onPointerMove={move}
      onPointerLeave={() => setOff(null)}
      onPointerDown={(e) => (setOff(null), onDown(e))}
      title={side === 'in' ? '拖拽到其他节点：接为输入' : '拖拽到其他节点：连接输出'}
      className={`absolute z-20 grid cursor-crosshair place-items-center transition-opacity duration-200 ${show ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/node:pointer-events-auto group-hover/node:opacity-100'}`}
      style={{ width: PLUS_ZONE.w, height: PLUS_ZONE.h, top: '50%', marginTop: -PLUS_ZONE.h / 2, [side === 'in' ? 'left' : 'right']: -PLUS_OFF - PLUS_ZONE.w / 2 }}
    >
      <span
        className={`grid size-6 place-items-center rounded-full border bg-surface shadow-[var(--shadow-md)] transition-[translate,border-color,color,box-shadow] duration-100 ease-out ${off ? 'border-accent text-accent shadow-[var(--glow-accent)]' : 'border-[var(--border-strong)] text-[var(--text-secondary)]'}`}
        style={{ translate: off ? `${off.x}px ${off.y}px` : '0 0' }}
      >
        <Plus size={14} />
      </span>
    </div>
  )
}

function NameInput({ value, onDone }: { value: string; onDone: (v: string | null) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [v, setV] = useState(value)
  const done = useRef(false)
  useEffect(() => ref.current?.select(), [])
  const end = (x: string | null) => !done.current && ((done.current = true), onDone(x === null ? null : x.trim() || value))
  return (
    <input
      ref={ref}
      autoFocus
      value={v}
      maxLength={30}
      onChange={(e) => setV(e.target.value)}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => (e.key === 'Enter' ? end(v) : e.key === 'Escape' && end(null))}
      onBlur={() => end(v)}
      aria-label="节点名称"
      className="h-7 w-full rounded-xs border border-accent bg-surface-2 px-2 text-[14px] font-semibold text-fg shadow-[var(--glow-accent)] outline-none"
    />
  )
}

/* ---------------- 内容区 ---------------- */
function Option({ icon: I, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button onPointerDown={(e) => e.stopPropagation()} onClick={onClick} className="flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-sm bg-surface-2 px-2 text-[12px] font-medium text-fg-2 transition-colors duration-150 hover:bg-surface-3 hover:text-fg">
      <I size={16} className="shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  )
}

function Body({ n, locked, onPatch, onPick }: Props) {
  const t = TYPES[n.type]
  const c = n.content

  // 文本 / 脚本：默认为展示态；点击「手动编辑内容」（或双击已有内容）进入富文本编辑，失焦后回到展示态
  const isText = n.type === 'text' || n.type === 'script'
  const edit = () => !locked && onPatch({ editing: true })
  if (isText && n.editing && !locked) return <RichText n={n} onPatch={onPatch} />
  if (!c && n.extract) return <ExtractPending n={n} />

  if (!c) {
    if (!t.empty) return <p className="py-2 text-center text-[12px] text-[var(--text-tertiary)]">连接上下游节点以配置流程</p>
    // 快捷按钮：素材节点为本地上传 / 素材库选择（数字人节点为数字人库选择），文本 / 脚本为手动编辑；AI 生成统一在选中节点后的对话框中进行
    const media = n.type === 'image' || n.type === 'avatar' || n.type === 'audio' || n.type === 'video'
    const opts: [LucideIcon, string, () => void][] = media
      ? [
          [UploadIcon, '本地上传', () => onPick('upload')],
          n.type === 'avatar' ? [WxDigitalHuman, '数字人库选择', () => onPick('library')] : [FolderOpen, '素材库选择', () => onPick('library')],
        ]
      : isText
        ? [[Pencil, '手动编辑内容', edit]]
        : []
    const I = t.icon
    return (
      <div>
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <span className="grid size-12 place-items-center rounded-md" style={{ background: `color-mix(in srgb, ${t.color} 12%, var(--surface-2))` }}>
            <I size={24} style={{ color: t.color }} />
          </span>
          <span className="text-[12px] text-[var(--text-tertiary)]">
            {t.empty}
            {t.gen && <span className="mt-0.5 block text-[11px]">{n.type === 'avatar' ? '上传 / 选择数字人，或选中节点用 AI 生成' : media ? '上传 / 选择素材，或选中节点用 AI 生成' : isText ? '手动编辑，或选中节点用 AI 生成' : '选中节点，在对话框中用 AI 生成'}</span>}
          </span>
        </div>
        {opts.length > 0 && (
          <div className={`grid gap-2 ${opts.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`} style={{ pointerEvents: locked ? 'none' : undefined }}>
            {opts.map(([icon, label, f]) => (
              <Option key={label} icon={icon} label={label} onClick={f} />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (c.kind === 'text')
    return isText ? (
      // 富文本仅含编辑器产生的 b / i / u / div / br（粘贴与拖放均限制为纯文本）
      <div onDoubleClick={edit} title={locked ? undefined : '双击编辑'} className={`${RICH} ${locked ? '' : 'cursor-text'}`} dangerouslySetInnerHTML={{ __html: c.html ?? textToHtml(c.text) }} />
    ) : (
      <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-fg-2">{c.text || <span className="text-fg-3">（空）</span>}</p>
    )
  // 画面内容按 mediaBox 定宽定高：节点宽度随之变化，四边边距一致
  const box = mediaBox(n)
  if (c.kind === 'image')
    return (
      <div className="anim-fade-up relative overflow-hidden rounded-md bg-surface-2" style={{ width: box?.w, height: box?.h }}>
        <img src={c.url} alt={c.name ?? n.name} draggable={false} className="block size-full object-cover" />
        {n.type === 'avatar' && !n.human?.voice && <span className="absolute top-2 left-2 rounded-full bg-danger px-2 py-1 text-[11px] font-semibold text-white shadow-[var(--shadow-1)]">未绑定音色</span>}
      </div>
    )
  if (c.kind === 'audio') return <AudioView wave={c.wave} duration={c.duration} url={c.url} name={c.name} />
  return <VideoView url={c.url} poster={c.poster} duration={c.duration} box={box ?? { w: 294, h: 165 }} />
}

/** 「提取动作」节点待提取：按原视频比例显示原片封面与当前截取范围；提取中叠加加载态 */
function ExtractPending({ n }: { n: CNode }) {
  const x = n.extract!
  const box = mediaBox(n) ?? { w: 294, h: 165 }
  const running = n.status === 'running'
  return (
    <div className="anim-fade-up relative overflow-hidden rounded-md bg-[var(--canvas-bg)]" style={{ width: box.w, height: box.h }}>
      {x.src.poster && <img src={x.src.poster} alt="原视频封面" draggable={false} className="size-full object-cover opacity-40" />}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
        <span className="grid size-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md">{running ? <Loader2 size={18} className="animate-spin" /> : <WxMotionRef size={18} />}</span>
        <span className="text-[12px] font-medium text-white">{running ? '正在提取动作…' : '选中节点，截取 2–30 秒片段后开始提取'}</span>
        <span className="num rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] text-white backdrop-blur-md">
          {fmtDur(x.range[0])} – {fmtDur(x.range[1])} · {Math.round(x.range[1] - x.range[0])}s
        </span>
      </div>
    </div>
  )
}

/* ---------------- 富文本：节点内直接编辑 + 轻量格式工具栏（聚焦时出现在文本下方） ---------------- */
const textToHtml = (t: string) => esc(t).replace(/\n/g, '<br>')
const RICH = 'text-[13px] leading-relaxed break-words whitespace-pre-wrap text-fg-2 [&_b]:font-semibold [&_b]:text-fg [&_strong]:font-semibold [&_strong]:text-fg'
const FORMATS: [string, LucideIcon, string][] = [
  ['bold', Bold, '加粗（⌘ / Ctrl + B）'],
  ['italic', Italic, '斜体（⌘ / Ctrl + I）'],
  ['underline', Underline, '下划线（⌘ / Ctrl + U）'],
]
const PLACEHOLDER: Partial<Record<CNode['type'], string>> = {
  text: '在这里输入文本内容，或选中节点用 AI 生成',
  script: '每行一个分镜，例如：\n镜头1｜特写开场：产品缓缓旋转\n镜头2｜痛点：换季皮肤干燥起皮',
}

function RichText({ n, onPatch }: { n: CNode; onPatch: Props['onPatch'] }) {
  const c = n.content?.kind === 'text' ? n.content : undefined
  const html = c ? (c.html ?? textToHtml(c.text)) : ''
  const el = useRef<HTMLDivElement>(null)
  const own = useRef<string | null>(null) // 自身输入产生的 html：不回写，避免光标跳动
  const fresh = useRef(true) // 每次聚焦后的首次修改记入撤销历史
  const [focus, setFocus] = useState(false)
  const [marks, setMarks] = useState<Record<string, boolean>>({})

  // 外部变更（AI 生成、撤销 / 重做）时重建内容
  useLayoutEffect(() => {
    const d = el.current!
    if (html !== own.current && d.innerHTML !== html) d.innerHTML = html
    own.current = html
  }, [html])

  // 进入编辑：自动聚焦，光标置于末尾
  useEffect(() => {
    const d = el.current!
    d.focus()
    const r = document.createRange()
    r.selectNodeContents(d)
    r.collapse(false)
    getSelection()?.removeAllRanges()
    getSelection()?.addRange(r)
  }, [])

  // 工具栏按钮状态跟随光标所在格式
  useEffect(() => {
    if (!focus) return
    const sync = () => setMarks(Object.fromEntries(FORMATS.map(([k]) => [k, document.queryCommandState(k)])))
    sync()
    document.addEventListener('selectionchange', sync)
    return () => document.removeEventListener('selectionchange', sync)
  }, [focus])

  const emit = () => {
    const d = el.current!
    const text = d.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '')
    const empty = !text.trim()
    const h = empty ? '' : d.innerHTML
    own.current = h
    onPatch({ content: empty ? undefined : { kind: 'text', text, html: h }, status: 'idle', error: undefined }, fresh.current)
    fresh.current = false
  }
  const exec = (cmd: string) => {
    el.current!.focus()
    document.execCommand(cmd)
    emit()
  }

  return (
    <div className="relative">
      {!c && <div className="pointer-events-none absolute inset-x-0 top-0 text-[13px] leading-relaxed whitespace-pre-wrap text-fg-3">{PLACEHOLDER[n.type]}</div>}
      <div
        ref={el}
        role="textbox"
        aria-multiline="true"
        aria-label={`${n.name}内容`}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        onFocus={() => ((fresh.current = true), setFocus(true))}
        onBlur={() => (setFocus(false), onPatch({ editing: false }))}
        onInput={emit}
        onKeyDown={(e) => {
          // 编辑中的按键（删除 / 空格 / 撤销等）不触发画布快捷键
          e.stopPropagation()
          if (e.key === 'Escape') el.current!.blur()
        }}
        onPaste={(e) => {
          e.preventDefault()
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
        }}
        onDrop={(e) => e.preventDefault()}
        className={`min-h-[5lh] cursor-text outline-none ${RICH}`}
      />
      {focus && (
        <div onMouseDown={(e) => e.preventDefault()} className="anim-fade-up sticky bottom-0 mt-2 flex items-center gap-0.5 border-t border-[var(--border)] bg-surface pt-2">
          {FORMATS.map(([k, I, label]) => (
            <button key={k} onClick={() => exec(k)} aria-label={label} aria-pressed={!!marks[k]} title={label} className={`grid size-7 place-items-center rounded-xs transition-colors ${marks[k] ? 'bg-accent-soft text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}>
              <I size={14} />
            </button>
          ))}
          <span aria-hidden className="mx-1 h-3.5 w-px bg-line-2" />
          <button onClick={() => exec('removeFormat')} aria-label="清除格式" title="清除格式" className="grid size-7 place-items-center rounded-xs text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
            <Eraser size={14} />
          </button>
          <span className="num ml-auto text-[11px] text-fg-3">{c?.text.length ?? 0} 字</span>
        </div>
      )}
    </div>
  )
}

/** 播放进度：有真实地址用媒体元素，否则按时长模拟；loop 为循环播放（视频悬浮预览） */
function usePlayer(duration: number, el?: HTMLMediaElement | null, loop = false) {
  const [on, setOn] = useState(false)
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!on) return
    if (el) {
      el.loop = loop
      el.play().catch(() => setOn(false))
      const tick = () => setT(el.currentTime)
      const end = () => (setOn(false), setT(0))
      el.addEventListener('timeupdate', tick)
      el.addEventListener('ended', end)
      return () => (el.pause(), el.removeEventListener('timeupdate', tick), el.removeEventListener('ended', end))
    }
    const id = setInterval(() => setT((x) => (x + 0.1 < duration ? x + 0.1 : loop ? 0 : (setOn(false), 0))), 100)
    return () => clearInterval(id)
  }, [on, el, duration, loop])
  const seek = (s: number) => {
    const v = Math.max(0, Math.min(duration, s))
    if (el) el.currentTime = v
    setT(v)
  }
  return { on, t, toggle: () => setOn((x) => !x), play: () => setOn(true), pause: () => setOn(false), seek }
}

export function AudioView({ wave, duration, url, name }: { wave: number[]; duration: number; url?: string; name?: string }) {
  const [el, setEl] = useState<HTMLAudioElement | null>(null)
  const p = usePlayer(duration, url ? el : null)
  const pct = duration ? p.t / duration : 0
  return (
    <div className="anim-fade-up rounded-md bg-surface-2 p-3">
      {url && <audio ref={setEl} src={url} preload="metadata" />}
      <div className="flex items-center gap-3">
        <button onPointerDown={(e) => e.stopPropagation()} onClick={p.toggle} aria-label={p.on ? '暂停' : '播放'} className="grid size-8 shrink-0 place-items-center rounded-full bg-success text-white transition-transform active:scale-95">
          {p.on ? <Pause size={16} /> : <Play size={16} className="translate-x-px" />}
        </button>
        <div className="flex h-8 flex-1 items-center gap-[2px]">
          {wave.map((v, i) => (
            <span key={i} className={`flex-1 rounded-full transition-colors ${i / wave.length <= pct && p.t > 0 ? 'bg-success' : 'bg-fg-3/40'}`} style={{ height: `${Math.max(12, v * 100)}%` }} />
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-[var(--text-tertiary)]">
        <span className="truncate">{name ?? 'AI 配音'}</span>
        <span className="num">{fmtDur(p.t)} / {fmtDur(duration)}</span>
      </div>
    </div>
  )
}

/**
 * 视频预览：鼠标移入 120ms 后静音自动播放（循环），底部出现播放控制器 —— 播放 / 暂停、静音、当前 / 总时长、贴底进度条（点击或拖拽跳转）；
 * 移出后暂停并回到开头。控制器按下不触发节点拖拽。
 */
function VideoView({ url, poster, duration, box }: { url?: string; poster?: string; duration: number; box: { w: number; h: number } }) {
  const [el, setEl] = useState<HTMLVideoElement | null>(null)
  const [d, setD] = useState(duration)
  const [hover, setHover] = useState(false)
  const [muted, setMuted] = useState(true)
  const timer = useRef(0)
  const p = usePlayer(d, url ? el : null, true)
  useEffect(() => setD(duration), [duration])
  useEffect(() => void (el && (el.muted = muted)), [el, muted])
  useEffect(() => () => clearTimeout(timer.current), [])

  const enter = () => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => (setHover(true), p.play()), 120)
  }
  const leave = () => {
    clearTimeout(timer.current)
    setHover(false)
    p.pause()
    p.seek(0)
  }
  const seekAt = (e: RPE<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    p.seek(((e.clientX - r.left) / r.width) * d)
  }
  const stop = (e: RPE) => e.stopPropagation()
  const pct = d ? Math.min(100, (p.t / d) * 100) : 0
  const ctl = 'grid size-7 place-items-center rounded-full text-white transition-colors duration-150 hover:bg-white/15'

  return (
    <div onPointerEnter={enter} onPointerLeave={leave} className="anim-fade-up relative overflow-hidden rounded-md bg-[var(--canvas-bg)]" style={{ width: box.w, height: box.h }}>
      {url ? (
        <video ref={setEl} src={url} poster={poster} muted playsInline preload="metadata" onLoadedMetadata={(e) => isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0 && setD(e.currentTarget.duration)} className="size-full object-cover" />
      ) : (
        poster && <img src={poster} alt="视频封面" draggable={false} className={`size-full object-cover transition-transform duration-[3000ms] ease-linear ${p.on ? 'scale-110' : ''}`} />
      )}
      {/* 未悬浮：居中播放标识 + 右下角时长 */}
      <span aria-hidden className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200 ${hover ? 'opacity-0' : 'opacity-100'}`}>
        <span className="grid size-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md">
          <Play size={16} className="translate-x-px" />
        </span>
      </span>
      <span className={`num pointer-events-none absolute right-2 bottom-2 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] text-white backdrop-blur-md transition-opacity duration-200 ${hover ? 'opacity-0' : 'opacity-100'}`}>{fmtDur(d)}</span>
      {/* 悬浮：底部播放控制器 */}
      <div onPointerDown={stop} className={`absolute inset-x-0 bottom-0 transition-opacity duration-200 ${hover ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/60 to-transparent" />
        <div className="relative flex items-center gap-0.5 px-1.5 pb-0.5">
          <button onClick={p.toggle} aria-label={p.on ? '暂停' : '播放'} title={p.on ? '暂停' : '播放'} className={ctl}>
            {p.on ? <Pause size={14} /> : <Play size={14} className="translate-x-px" />}
          </button>
          <button onClick={() => setMuted((m) => !m)} aria-label={muted ? '取消静音' : '静音'} aria-pressed={muted} title={muted ? '取消静音' : '静音'} className={ctl}>
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <span className="num ml-auto pr-1 text-[11px] text-white">
            {fmtDur(p.t)} / {fmtDur(d)}
          </span>
        </div>
        <div
          role="slider"
          aria-label="播放进度"
          aria-valuemin={0}
          aria-valuemax={Math.floor(d)}
          aria-valuenow={Math.floor(p.t)}
          onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), seekAt(e))}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && seekAt(e)}
          className="group/p relative flex h-3 cursor-pointer items-end"
        >
          <div className="relative h-0.5 w-full bg-white/25 transition-[height] duration-150 group-hover/p:h-1">
            <div className="absolute inset-y-0 left-0 bg-violet" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- AI 对话框（悬浮） ---------------- */
/** 画布模型的介绍与每秒影豆费用（选择模型下拉使用）；id 取模型名称，与节点参数 params.model 一致 */
const MODEL_INFO: Record<string, [string, number]> = {
  '万象文心 Pro': ['长文本理解与创作能力最强，适合脚本与文案', 1],
  '万象文心 Lite': ['响应更快、成本更低，适合短文本改写', 1],
  'DeepSeek-V3': ['推理与结构化输出出色，适合分镜拆解', 1],
  '万象绘影 2.0': ['画面质感与构图稳定，适合商品与场景图', 2],
  'Flux Pro': ['细节丰富、风格多样，适合创意海报', 3],
  SDXL: ['通用开源模型，出图速度快', 1],
  温柔女声: ['音色柔和亲切，适合种草讲解', 1],
  活力男声: ['语速明快富有感染力，适合促销口播', 1],
  知性播报: ['吐字清晰沉稳，适合知识类内容', 1],
  '万象影动 1.5': ['画质与速度均衡，适合大多数视频生成', 3],
  'Kling 2.1': ['运镜与动作还原度高，生成耗时较长', 5],
  'Vidu Q1': ['生成速度快，适合快速试稿', 2],
  '万象数字人 2.0': ['形象逼真、口型自然，适合真人出镜替代', 4],
  '万象数字人 Lite': ['生成更快，适合批量数字人素材', 2],
}
export const modelOpts = (names: string[]): ModelOpt[] => names.map((name) => ({ id: name, name, desc: MODEL_INFO[name]?.[0] ?? '', price: MODEL_INFO[name]?.[1] ?? 1 }))

const THUMB = 'size-12 shrink-0 rounded-sm' // 参考素材缩略图 / 加号按钮统一尺寸

/** 参考内容的展示：有画面（图片 / 视频 / 数字人）用缩略图，否则用类型图标 */
const thumbOf = (u: CNode) => (u.content?.kind === 'image' ? u.content.url : u.content?.kind === 'video' ? u.content.poster : undefined)
const tintBg = (color: string) => `color-mix(in srgb, ${color} 16%, var(--surface-2))`

/** 参考素材：圆角矩形缩略图（不显示名称，悬浮时出现），悬浮时右上角出现关闭（删除参考并切断连线） */
function RefThumb({ u, onInsert, onRemove }: { u: CNode; onInsert: () => void; onRemove: () => void }) {
  const T = TYPES[u.type]
  const thumb = thumbOf(u)
  return (
    <div className={`group/r relative ${THUMB}`}>
      <button onClick={onInsert} aria-label={`插入 @${u.name}`} className={`grid ${THUMB} place-items-center overflow-hidden ring-accent transition-shadow hover:ring-1`} style={{ background: thumb ? 'var(--surface-2)' : tintBg(T.color) }}>
        {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : <T.icon size={20} style={{ color: T.color }} />}
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 max-w-40 -translate-x-1/2 translate-y-1 truncate rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] duration-150 group-hover/r:translate-y-0 group-hover/r:opacity-100">
        {u.name}
      </span>
      <button onClick={onRemove} aria-label={`移除参考 ${u.name}`} title="移除参考并断开连线" className="absolute -top-1.5 -right-1.5 z-10 grid size-5 place-items-center rounded-full bg-surface-3 text-fg-2 opacity-0 shadow-[var(--shadow-md)] transition-[opacity,color] duration-150 group-hover/r:opacity-100 hover:text-fg focus-visible:opacity-100">
        <X size={12} />
      </button>
    </div>
  )
}

/* ---------- @ 引用编辑器：提示词仍以纯文本 “@名称” 存储，编辑时以内联标签回显 ---------- */
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const reEsc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const iconSvg = new Map<string, string>()
function chipHtml(u: CNode) {
  const T = TYPES[u.type]
  const thumb = thumbOf(u)
  if (!iconSvg.has(u.type)) iconSvg.set(u.type, renderToStaticMarkup(<T.icon size={12} style={{ color: T.color }} />))
  const lead = thumb ? `<img src="${esc(thumb)}" alt="" class="size-4 rounded-xs object-cover" />` : `<span class="grid size-4 place-items-center rounded-xs" style="background:${tintBg(T.color)}">${iconSvg.get(u.type)}</span>`
  // 高 22 / 行高 28：换行时上下行标签留 6px 间隙；与正文同字号，垂直居中对齐文字
  return `<span contenteditable="false" data-ref="${esc(u.name)}" class="mx-0.5 inline-flex h-[22px] max-w-[220px] items-center gap-1 rounded-xs bg-accent-soft py-0 pr-1.5 pl-[3px] align-middle text-[14px] leading-none font-medium text-accent select-none -translate-y-px">${lead}<span class="truncate">${esc(u.name)}</span></span>`
}
function toHtml(text: string, refs: CNode[]) {
  const names = [...refs].sort((a, b) => b.name.length - a.name.length)
  if (!names.length) return esc(text)
  const by = new Map(names.map((u) => [u.name, u]))
  const re = new RegExp(`@(${names.map((u) => reEsc(u.name)).join('|')})`, 'g')
  let out = '',
    i = 0
  for (const m of text.matchAll(re)) {
    out += esc(text.slice(i, m.index)) + chipHtml(by.get(m[1])!)
    i = m.index! + m[0].length
  }
  return out + esc(text.slice(i))
}
function toText(el: Node): string {
  let t = ''
  el.childNodes.forEach((c) => {
    if (c.nodeType === 3) t += (c.textContent ?? '').replace(/\u00a0/g, ' ')
    else if (c instanceof HTMLElement) {
      if (c.dataset.ref !== undefined) t += `@${c.dataset.ref}`
      else if (c.tagName === 'BR') t += '\n'
      else t += (c.tagName === 'DIV' && t && !t.endsWith('\n') ? '\n' : '') + toText(c)
    }
  })
  return t
}

type MentionApi = { insert: (u: CNode, dropAt: boolean) => void; focus: () => void; dropAt: () => void }
function MentionInput({ value, refs, onChange, big, onMention, onKey, apiRef, placeholder }: { value: string; refs: CNode[]; onChange: (v: string) => void; big?: boolean; onMention: (at: { x: number; y: number } | null) => void; onKey: (e: React.KeyboardEvent) => void; apiRef: React.RefObject<MentionApi | null>; placeholder: string }) {
  const el = useRef<HTMLDivElement>(null)
  const last = useRef<Range | null>(null)
  const sig = refs.map((u) => `${u.id}:${u.name}:${thumbOf(u) ?? ''}`).join('|')
  // 外部变更（插入、参考增删、重命名）时重建；自身输入产生的变更不重建，避免光标跳动
  useLayoutEffect(() => {
    const d = el.current!
    if (toText(d) !== value || d.dataset.sig !== sig) {
      d.innerHTML = toHtml(value, refs)
      d.dataset.sig = sig
    }
  })
  const save = () => {
    const s = getSelection()
    if (s?.rangeCount && el.current?.contains(s.anchorNode)) last.current = s.getRangeAt(0).cloneRange()
  }
  const emit = () => {
    const d = el.current!
    let t = toText(d)
    if (t.length > 500) t = t.slice(0, 500)
    d.dataset.sig = sig
    onChange(t)
    save()
  }
  const range = () => {
    const d = el.current!
    let r = last.current
    if (!r || !d.contains(r.startContainer)) {
      r = document.createRange()
      r.selectNodeContents(d)
      r.collapse(false)
    }
    return r
  }
  const place = (r: Range) => {
    const s = getSelection()!
    s.removeAllRanges()
    s.addRange(r)
    last.current = r.cloneRange()
  }
  const removeAt = (r: Range) => {
    const c = r.startContainer
    if (c.nodeType === 3 && r.startOffset > 0 && c.textContent![r.startOffset - 1] === '@') {
      ;(c as Text).deleteData(r.startOffset - 1, 1)
      r.setStart(c, r.startOffset - 1)
      r.collapse(true)
    }
  }
  const insertNodes = (nodes: Node[]) => {
    const r = range()
    r.deleteContents()
    nodes.forEach((n) => (r.insertNode(n), r.setStartAfter(n), r.collapse(true)))
    place(r)
  }
  apiRef.current = {
    focus: () => (el.current!.focus(), place(range())),
    dropAt: () => {
      const r = range()
      removeAt(r)
      place(r)
      emit()
    },
    insert: (u, drop) => {
      el.current!.focus()
      const r = range()
      if (drop) removeAt(r)
      place(r)
      const tpl = document.createElement('template')
      tpl.innerHTML = chipHtml(u)
      insertNodes([tpl.content.firstChild!, document.createTextNode(' ')])
      emit()
    },
  }
  const lh = 28
  return (
    <div className="relative">
      {!value && <div className="pointer-events-none absolute inset-x-0 top-1 text-[14px] text-fg-3" style={{ lineHeight: `${lh}px` }}>{placeholder}</div>}
      <div
        ref={el}
        role="textbox"
        aria-multiline="true"
        aria-label="提示词"
        contentEditable
        suppressContentEditableWarning
        data-scroll
        onInput={() => {
          emit()
          const s = getSelection()
          const n = s?.anchorNode
          const hit = !!n && n.nodeType === 3 && (n.textContent ?? '').slice(0, s!.anchorOffset).endsWith('@')
          // @ 选单定位到光标下方：取光标矩形，换算为相对输入区外层的坐标（对话框整体屏幕比例为 1）
          if (!hit) return onMention(null)
          const box = el.current!.parentElement!.getBoundingClientRect()
          const c = s!.getRangeAt(0).getClientRects()[0] ?? s!.getRangeAt(0).getBoundingClientRect()
          onMention({ x: c.left - box.left, y: c.bottom - box.top })
        }}
        onKeyUp={save}
        onMouseUp={save}
        onBlur={(e) => {
          save()
          // 焦点移入 @ 选择器（如搜索框）时保持打开
          if ((e.relatedTarget as HTMLElement | null)?.closest('[data-mention-pop]')) return
          setTimeout(() => onMention(null), 150)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
            e.preventDefault()
            insertNodes([document.createTextNode('\n')])
            emit()
          }
          onKey(e)
        }}
        onPaste={(e) => {
          e.preventDefault()
          insertNodes([document.createTextNode(e.clipboardData.getData('text/plain'))])
          emit()
        }}
        className="scroll-hover block w-full overflow-y-auto py-1 text-[14px] break-words whitespace-pre-wrap text-fg outline-none"
        style={{ lineHeight: `${lh}px`, height: (big ? 14 : 6) * lh + 8 }}
      />
    </div>
  )
}

/* ---------- @ 素材参考选择器：顶部搜索 + 级联（素材类型 → 具体素材）+ 来源（本地上传 / 素材库 / 画布节点） ---------- */
const CATS: CNode['type'][] = ['text', 'image', 'video', 'audio', 'avatar', 'script']
function MentionPicker({ n, at, canvas, upstream, check, onPick, onClose, source }: { n: CNode; at: { x: number; y: number }; canvas: CNode[]; upstream: CNode[]; check: (id: string) => LinkCheck; onPick: (u: CNode) => void; onClose: () => void; source: ReactNode }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CNode['type'] | null>(null)
  const linked = new Set(upstream.map((u) => u.id))
  const kw = q.trim().toLowerCase()
  const list = (kw ? canvas.filter((u) => u.name.toLowerCase().includes(kw)) : cat ? canvas.filter((u) => u.type === cat) : []).filter((u) => CATS.includes(u.type))
  const keep = (e: React.MouseEvent) => e.target instanceof HTMLInputElement || e.preventDefault() // 不夺走输入焦点（搜索框除外）
  const Item = ({ u }: { u: CNode }) => {
    const T = TYPES[u.type]
    const c = check(u.id)
    const thumb = thumbOf(u)
    return (
      <button type="button" disabled={!c.ok} onMouseDown={keep} onClick={() => onPick(u)} title={c.ok ? undefined : c.reason} className="flex w-full items-center gap-2 rounded-xs px-2.5 py-1.5 text-left text-[12.5px] font-medium text-fg transition-colors enabled:hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]">
        {thumb ? <img src={thumb} alt="" className="size-4 shrink-0 rounded-xs object-cover" /> : <T.icon size={14} className="shrink-0" style={{ color: T.color }} />}
        <span className="min-w-0 flex-1 truncate">{u.name}</span>
        {linked.has(u.id) && <CheckIcon size={14} className="shrink-0 text-accent" />}
      </button>
    )
  }
  return (
    <div
      data-mention-pop
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && !(e.relatedTarget as HTMLElement | null)?.closest('[role="textbox"]') && onClose()}
      className="anim-fade-up absolute z-30 mt-1 flex items-start gap-1"
      style={{ top: at.y, left: Math.max(0, Math.min(at.x - 8, PANEL_W - 32 - 448)) }}
    >
      <div className="w-56 rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]">
        <div className="relative mb-1">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => (e.stopPropagation(), e.key === 'Escape' && onClose())}
            placeholder="搜索素材"
            aria-label="搜索素材"
            className="h-8 w-full rounded-xs bg-surface-2 pr-2.5 pl-8 text-[12.5px] text-fg outline-none placeholder:text-fg-3 focus:ring-1 focus:ring-accent"
          />
        </div>
        {kw ? (
          <div className="max-h-56 overflow-y-auto">{list.length ? list.map((u) => <Item key={u.id} u={u} />) : <p className="px-2.5 py-3 text-center text-[12px] text-fg-3">没有匹配的素材</p>}</div>
        ) : (
          CATS.map((k) => {
            const T = TYPES[k]
            const ok = accepts(n.type, k)
            const count = canvas.filter((u) => u.type === k).length
            return (
              <button key={k} type="button" disabled={!ok} onMouseDown={keep} onMouseEnter={() => ok && setCat(k)} onClick={() => ok && setCat(k)} title={ok ? undefined : `${n.name}不支持引用${T.label}`} className={`flex w-full items-center gap-2 rounded-xs px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)] ${cat === k ? 'bg-surface-2 text-fg' : 'text-fg enabled:hover:bg-surface-2'}`}>
                <T.icon size={14} className="shrink-0" style={{ color: T.color }} />
                <span className="flex-1">{T.label}</span>
                <span className="num text-[11px] text-fg-3">{count}</span>
                <ChevronRight size={14} className="shrink-0 text-fg-3" />
              </button>
            )
          })
        )}
        <div className="mx-1.5 my-1 h-px bg-line-2" />
        <PopTitle>添加参考</PopTitle>
        {source}
      </div>
      {!kw && cat && (
        <div className="anim-fade-up max-h-72 w-56 overflow-y-auto rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]">
          <PopTitle>{TYPES[cat].label}</PopTitle>
          {list.length ? list.map((u) => <Item key={u.id} u={u} />) : <p className="px-2.5 py-3 text-center text-[12px] text-fg-3">画布中暂无{TYPES[cat].label}节点</p>}
        </div>
      )}
    </div>
  )
}

/** 添加参考 / @ 引用共用的来源选项 */
/** 文本 / 脚本节点：只能引用文本类内容（素材库没有文本文件，不提供素材库选择；本地上传仅限文本文件） */
const TEXT_ONLY = (n: CNode) => n.type === 'text' || n.type === 'script'
function SourceItems({ onLinkPick, onUpload, onLibrary, done, textOnly }: { onLinkPick: () => void; onUpload: () => void; onLibrary: () => void; done: () => void; textOnly?: boolean }) {
  const items: [LucideIcon, string, () => void][] = [
    [Boxes, '选择画布节点', onLinkPick],
    [UploadIcon, textOnly ? '本地上传文本' : '本地上传', onUpload],
    ...(textOnly ? [] : [[FolderOpen, '素材库选择', onLibrary] as [LucideIcon, string, () => void]]),
  ]
  return (
    <>
      {items.map(([I, label, f]) => (
        <button key={label} onMouseDown={(e) => e.preventDefault()} onClick={() => (done(), f())} className="flex w-full items-center gap-2 rounded-xs px-2.5 py-1.5 text-left text-[12.5px] font-medium text-fg transition-colors hover:bg-surface-2">
          <I size={14} className="shrink-0 text-fg-2" />
          <span className="flex-1">{label}</span>
        </button>
      ))}
    </>
  )
}

const Pop = ({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) => <div className={`anim-fade-up absolute z-30 w-52 rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)] ${className}`} style={style}>{children}</div>
const PopTitle = ({ children }: { children: ReactNode }) => <div className="px-2.5 pt-1 pb-1.5 text-[11px] text-fg-3">{children}</div>

/** 比例卡片中的示意框（最长边 24） */
const ratioFrame = (r: string, m = 24) => {
  const [w, h] = r.split(':').map(Number)
  const k = w && h ? w / h : 1
  return k >= 1 ? { width: m, height: m / k } : { width: m * k, height: m }
}

/** 时长：同自主创作手动输入整数秒（范围同自主创作），参数仍以「N 秒」存储；单位与输入框右边缘留出间距 */
function DurationField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [lo, hi] = DURATION_RANGE
  const [d, setD] = useState(String(parseInt(value) || lo))
  const k = Number(d)
  const bad = !d || k < lo || k > hi
  return (
    <Field
      layout="inline"
      label="时长"
      placeholder="如 10"
      inputMode="numeric"
      suffix={<span className="shrink-0 pr-1 text-fg-3">秒</span>}
      value={d}
      format={(x) => x.replace(/\D/g, '').slice(0, 3)}
      state={bad ? 'error' : 'default'}
      error={`请输入 ${lo}–${hi} 之间的整数`}
      onChange={(x) => {
        setD(x)
        const n = Number(x)
        if (x && n >= lo && n <= hi) onChange(`${n} 秒`)
      }}
    />
  )
}

/** 参数设置：胶囊按钮显示当前参数摘要，展开为分组选项 */
function ParamsChip({ n, onSet }: { n: CNode; onSet: (k: string, v: string) => void }) {
  const t = TYPES[n.type]
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  const val = (k: string, o: string[]) => n.params[k] ?? o[0]
  const summary = t.params.map((p) => val(p.key, p.options ?? [''])).join(' · ')
  // 浮层渲染后测量：下方放不下且上方更宽裕时向上展开
  const pop = useRef<HTMLDivElement>(null)
  const [up, setUp] = useState(false)
  useLayoutEffect(() => {
    if (!open) return setUp(false)
    const b = ref.current?.getBoundingClientRect(),
      h = pop.current?.offsetHeight ?? 0
    if (!b) return
    const below = window.innerHeight - b.bottom - 12,
      above = b.top - 12
    setUp(h > below && above > below)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label={`参数设置：${summary}`} aria-expanded={open} className={`flex h-7 items-center gap-1.5 rounded-xs px-2 text-[12px] font-medium transition-colors ${open ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}>
        <SlidersHorizontal size={14} className="shrink-0" />
        <span className="num max-w-[220px] truncate">{summary}</span>
        <ChevronDown size={12} className={`shrink-0 text-fg-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        // 浮层内容样式同自主创作「参数设置」：分组小标题 + 比例卡片 / 分段选项卡
        <div ref={pop} className={`anim-fade-up absolute left-0 z-30 w-[360px] space-y-4 rounded-md bg-surface-2 p-4 shadow-[var(--shadow-4)] ring-1 ring-line ${up ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]'}`}>
          {/* 宽高比例排在清晰度之前；时长同自主创作为手动输入 */}
          {[...t.params].sort((a, b) => (a.key === 'ratio' && b.key === 'clarity' ? -1 : a.key === 'clarity' && b.key === 'ratio' ? 1 : 0)).map((p) => {
            const opts = p.options ?? []
            const cur = val(p.key, opts)
            if (p.key === 'duration') return <DurationField key={p.key} value={cur} onChange={(v) => onSet(p.key, v)} />
            return (
              <div key={p.key}>
                <div className="mb-2 text-[13px] text-fg-2">{p.label}</div>
                {p.key === 'ratio' ? (
                  <div role="radiogroup" aria-label={p.label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, opts.length)}, minmax(0, 1fr))` }}>
                    {opts.map((r) => {
                      const on = r === cur
                      return (
                        <button
                          key={r}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => onSet(p.key, r)}
                          className={`flex h-[76px] flex-col items-center justify-center gap-2 rounded-md border text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'border-accent bg-accent-soft text-accent' : 'border-line text-fg-2 hover:border-line-2 hover:text-fg'}`}
                        >
                          <span aria-hidden className="rounded-xs border-[1.5px] border-dashed border-current" style={ratioFrame(r)} />
                          <span className="num">{r}</span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <Segmented nav label={p.label} options={opts.map((label) => ({ label }))} value={Math.max(0, opts.indexOf(cur))} onChange={(i) => onSet(p.key, opts[i])} />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** 提示词优化：保留 @ 引用，按节点类型补全描述要素（演示） */
const OPT: Partial<Record<string, string>> = {
  text: '语气自然有感染力，突出核心卖点与使用场景，结尾附行动号召',
  script: '按“开场钩子—痛点—卖点—演示—收尾”分镜，每镜标注景别与时长',
  image: '主体居中，柔和自然光，浅景深，干净背景，商业摄影质感，细节清晰',
  audio: '语速适中，情绪自然，停顿清晰，突出关键词',
  video: '镜头平稳推进，节奏由缓到快，光影柔和，画面干净，结尾产品定格',
  avatar: '五官清晰自然，表情亲和，光线均匀，半身构图，服饰与场景风格统一',
}
function OptimizeBtn({ n, onPatch }: { n: CNode; onPatch: (p: Partial<CNode>, commit?: boolean) => void }) {
  const [busy, setBusy] = useState(false)
  const go = () => {
    const base = n.prompt.trim()
    if (!base) return toast.warning('请先输入提示词')
    setBusy(true)
    setTimeout(() => {
      const add = OPT[n.type]
      onPatch({ prompt: (add && !base.includes(add) ? `${base.replace(/[，。,.\s]+$/, '')}，${add}` : base).slice(0, 500) }, true)
      setBusy(false)
      toast.success('提示词已优化')
    }, 900)
  }
  return (
    <button onClick={go} disabled={busy} title="提示词优化" className="flex h-7 items-center gap-1.5 rounded-xs px-2 text-[12px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg disabled:text-fg-3">
      {busy ? <Loader2 size={14} className="animate-spin" /> : <WandSparkles size={14} />}
      {busy ? '优化中…' : '提示词优化'}
    </button>
  )
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close()
    window.addEventListener('mousedown', off)
    return () => window.removeEventListener('mousedown', off)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}

function PromptPanel(props: Props) {
  const k = props.zoom || 1
  const [big, setBig] = useState(false)
  // 放大：借用弹窗交互（居中 + 遮罩），不使用弹窗组件；渲染到 body，脱离画布缩放
  if (big)
    return createPortal(
      <div
        data-overlay
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.stopPropagation()}
        onKeyDown={(e) => (e.stopPropagation(), e.key === 'Escape' && setBig(false))}
        className="fixed inset-0 z-[900] grid place-items-center p-6"
      >
        <div aria-hidden onClick={() => setBig(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
        <div role="dialog" aria-modal="true" aria-label={`${props.n.name} · AI 对话框`} className="anim-fade-up relative w-full max-w-[960px]">
          <PanelBody {...props} big onToggle={() => setBig(false)} />
        </div>
      </div>,
      document.body,
    )
  return (
    <div
      data-overlay
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
      className="anim-fade-up absolute left-1/2 cursor-default"
      // 反向缩放：不随画布缩放，屏幕上始终为 PANEL_W 宽、距节点 PANEL_GAP。
      // 用独立的 translate / scale 属性，避免被入场动画（transform 关键帧）覆盖导致不缩放、不居中
      style={{ top: `calc(100% + ${PANEL_GAP / k}px)`, width: PANEL_W, translate: '-50% 0', scale: `${1 / k}`, transformOrigin: 'top center' }}
    >
      <PanelBody {...props} onToggle={() => setBig(true)} />
    </div>
  )
}

function PanelBody({ n, upstream, onPatch, onGenerate, onLinkPick, onUpload, onLibrary, onUnlink, big, onToggle, canvas, check, onRefNode }: Props & { big?: boolean; onToggle: () => void }) {
  const t = TYPES[n.type]
  const running = n.status === 'running'
  const api = useRef<MentionApi | null>(null)
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const mention = !!at
  const setMention = (v: boolean) => !v && setAt(null)
  const [add, setAdd] = useState(false)
  const addRef = useOutside(add, () => setAdd(false))
  const set = (k: string, v: string) => onPatch({ params: { ...n.params, [k]: v } })
  const mode = t.modes?.find((m) => m.id === n.params.mode) ?? t.modes?.[0]
  const insert = (u: CNode) => {
    api.current?.insert(u, mention)
    setMention(false)
  }
  // @ 触发后选择来源：去掉已输入的 @
  const dropAt = () => {
    api.current?.dropAt()
    setMention(false)
  }

  return (
    <div className={`flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-4 ${big ? 'shadow-[var(--shadow-xl)]' : 'shadow-[var(--shadow-lg)]'}`}>
      {/* 顶部：添加参考 + 参考素材缩略图 · 最右侧放大 */}
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 pt-1.5 pr-1.5">
          <div ref={addRef} className="relative">
            <button onClick={() => setAdd(!add)} aria-label="添加参考" aria-expanded={add} title="添加参考" className={`grid ${THUMB} place-items-center transition-colors ${add ? 'bg-accent text-white' : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'}`}>
              <Plus size={18} />
            </button>
            {add && (
              <Pop className="top-full left-0 mt-1">
                <SourceItems textOnly={TEXT_ONLY(n)} onLinkPick={onLinkPick} onUpload={onUpload} onLibrary={onLibrary} done={() => setAdd(false)} />
              </Pop>
            )}
          </div>
          {upstream.map((u) => (
            <RefThumb key={u.id} u={u} onInsert={() => insert(u)} onRemove={() => onUnlink(u.id)} />
          ))}
        </div>
        <button onClick={onToggle} aria-label={big ? '收起对话框' : '放大对话框'} title={big ? '收起' : '放大'} className="grid size-8 shrink-0 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
          {big ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </div>

      {/* 输入区 */}
      <div className="relative">
        <MentionInput
          apiRef={api}
          value={n.prompt}
          refs={upstream}
          big={big}
          placeholder="描述你想要生成的内容，输入 @ 引用参考内容"
          onChange={(v) => onPatch({ prompt: v })}
          onMention={setAt}
          onKey={(e) => {
            if (e.key === 'Escape' && mention) (e.stopPropagation(), setMention(false))
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !running) onGenerate()
          }}
        />
        {mention && (
          <MentionPicker
            n={n}
            at={at!}
            canvas={canvas}
            upstream={upstream}
            check={check}
            onPick={(u) => onRefNode(u.id) && insert(u)}
            onClose={() => setMention(false)}
            source={<SourceItems textOnly={TEXT_ONLY(n)} onLinkPick={onLinkPick} onUpload={onUpload} onLibrary={onLibrary} done={dropAt} />}
          />
        )}
      </div>

      {/* 底栏：选择模型 · 参数设置（按节点类型） · 提示词优化 | 影豆消耗 · 发送 */}
      <div className="flex items-center gap-0.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5">
          {/* 选择模型：同元素工坊选择模型下拉（含每秒影豆费用标签）；对话框反向缩放后屏幕尺寸不变，浮层按实际位置定位 */}
          {t.models.length > 0 && (
            <div className="shrink-0">
              <ModelCard chip="sm" price flip models={modelOpts(t.models)} value={n.params.model ?? t.models[0]} onChange={(m) => set('model', m.name)} />
            </div>
          )}
          {t.params.length > 0 && <ParamsChip n={n} onSet={set} />}
          <span aria-hidden className="mx-1 h-3.5 w-px bg-line-2" />
          <OptimizeBtn n={n} onPatch={onPatch} />
        </div>
        <span className="num ml-2 flex shrink-0 items-center gap-1 text-[12px] font-medium text-fg-2" title={`本次消耗 ${t.cost} 影豆`}>
          <WxBean size={16} />
          {t.cost}
        </span>
        <button onClick={onGenerate} disabled={running} aria-label={running ? '生成中' : '生成'} title="生成（⌘ / Ctrl + Enter）" className="ml-2 grid size-8 shrink-0 place-items-center rounded-full bg-accent text-white transition-all duration-200 ease-[var(--ease-ui8)] hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] active:scale-95 disabled:bg-surface-3 disabled:text-fg-3 disabled:shadow-none">
          {running ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} />}
        </button>
      </div>
    </div>
  )
}
