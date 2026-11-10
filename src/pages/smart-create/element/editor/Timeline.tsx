import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { Eye, EyeOff, Link, Loader2, Lock, Redo2, Type, Undo2, Unlock, Volume2, VolumeX, WxAudio, WxClipDelete, WxImage, WxSplit, WxSubtitle, WxTransition, WxTrimLeft, WxTrimRight, WxVideo, type LucideIcon } from '@/aurora-kit'
import { TR_GLYPH } from './AssetPanel'
import type { SetDoc } from './Editor'
import { CAT_TRACK, clamp, cuttable, findClip, fitInto, fmtClock, isText, junctions, moveClip, rippleRange, rippleTrim, trimClip, trimRange, type Asset, type Clip, type Doc, type Drop, type Junction, type Sel, type Track, type TrackType } from './model'

const HEAD_W = 184
const RULER_H = 32
const GAP = 4
const ROW_H: Record<TrackType, number> = { video: 60, image: 44, audio: 44, subtitle: 36, fancy: 36 }
const SNAP_PX = 8
const MIN_SPAN = 2
const TRACK_ICON: Record<TrackType, LucideIcon> = { video: WxVideo, audio: WxAudio, subtitle: WxSubtitle, fancy: Type, image: WxImage }
const TRACK_NAME: Record<TrackType, string> = { video: '视频轨', audio: '音频轨', subtitle: '字幕轨', fancy: '花字轨', image: '图片轨' }
/** 轨道类型主题色：轨道头图标与片段底色同色系，字幕（warning）/ 花字（blue）等纯文字轨道靠颜色区分 */
const TRACK_TONE: Record<TrackType, string> = { video: 'text-fg-2', image: 'text-pink', audio: 'text-success', subtitle: 'text-warning', fancy: 'text-blue' }
let gesture = 0

export type View = { v0: number; v1: number }
export type AssetDrag = { asset: Asset; x: number; y: number }
type Target = { kind: 'drop'; drop: Drop; dur: number } | { kind: 'junction'; j: Junction } | null

type Props = {
  doc: Doc
  setDoc: SetDoc
  sel: Sel
  onSelect: (s: Sel) => void
  t: number
  onSeek: (t: number) => void
  total: number
  view: View
  onView: (v: View) => void
  assetDrag: AssetDrag | null
  onAssetDrop: (a: Asset, target: { drop: Drop } | { j: Junction }) => void
  /** 未传入表示不可用（没有可撤销 / 可重做的操作） */
  onUndo?: () => void
  onRedo?: () => void
  onSplit: () => void
  onCut: (side: 'l' | 'r') => void
  onDelete: () => void
  onDeleteTrack: (id: string) => void
}

/** 刻度：大刻度间隔保证相邻时间文字至少约 72px；小刻度在大刻度之间等分，太窄不画 */
const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]
function ticks(v0: number, v1: number, pps: number) {
  const major = STEPS.find((s) => s * pps >= 72) ?? 300
  const div = [5, 4, 2].find((n) => (major * pps) / n >= 8) ?? 1
  const minor = major / div
  const out: { t: number; major: boolean }[] = []
  for (let i = Math.floor(v0 / minor); i * minor <= v1 + minor; i++) out.push({ t: i * minor, major: i % div === 0 })
  return { list: out, major }
}
const tickLabel = (t: number, major: number) => (major < 1 ? `${fmtClock(t)}.${Math.round((t % 1) * 10)}` : fmtClock(t))

/**
 * 时间轴（.ce-timeline）：左栏功能按钮 + 轨道操作列，右栏刻度尺 + 轨道，左右逐行对齐、同一容器纵向滚动；
 * 横向由底部缩放 / 滚动一体滑块控制（Ctrl / ⌘ + 滚轮缩放，横向滚轮平移）。
 */
export function Timeline({ doc, setDoc, sel, onSelect, t, onSeek, total, view, onView, assetDrag, onAssetDrop, onUndo, onRedo, onSplit, onCut, onDelete, onDeleteTrack }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const lane = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [laneW, setLaneW] = useState(600)
  useLayoutEffect(() => {
    const el = lane.current!
    const ro = new ResizeObserver(() => setLaneW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const span = Math.max(MIN_SPAN, view.v1 - view.v0)
  const pps = laneW / span
  const X = (s: number) => (s - view.v0) * pps
  const timeAt = (clientX: number) => (clientX - lane.current!.getBoundingClientRect().left) / pps + view.v0

  // 行布局（相对轨道区域顶部）
  const rows = doc.tracks.reduce<{ top: number; h: number }[]>((acc, tr, i) => [...acc, { top: i ? acc[i - 1].top + acc[i - 1].h + GAP : GAP, h: ROW_H[tr.type] }], [])
  const bottom = rows.length ? rows[rows.length - 1].top + rows[rows.length - 1].h : 0

  /* ---------- 落点计算 ---------- */
  const inside = (x: number, y: number) => {
    const r = scroller.current!.getBoundingClientRect()
    const l = lane.current!.getBoundingClientRect()
    return x >= l.left && x <= r.right && y >= r.top + RULER_H && y <= r.bottom
  }
  const computeDrop = (y: number, left: number, dur: number, type: TrackType, exclude?: string): Drop => {
    const snap = SNAP_PX / pps
    const start = Math.max(0, left)
    if (!rows.length || y > bottom + GAP) return { kind: 'new', index: doc.tracks.length, start }
    if (y < rows[0].top) return { kind: 'new', index: 0, start }
    let i = rows.findIndex((r) => y < r.top + r.h + GAP / 2)
    if (i < 0) i = rows.length - 1
    const r = rows[i]
    const edge = Math.min(10, r.h * 0.25)
    if (y < r.top + edge) return { kind: 'new', index: i, start }
    if (y > r.top + r.h - edge) return { kind: 'new', index: i + 1, start }
    const tr = doc.tracks[i]
    if (tr.type !== type || tr.locked) return { kind: 'new', index: y < r.top + r.h / 2 ? i : i + 1, start }
    const s = fitInto(tr, start, dur, snap, exclude)
    return s === null ? { kind: 'new', index: i, start } : { kind: 'into', track: tr.id, start: s }
  }
  const nearestJunction = (x: number, y: number): Junction | null => {
    const bodyTop = body.current!.getBoundingClientRect().top
    const tm = timeAt(x)
    let best: Junction | null = null
    let d = Infinity
    for (const j of junctions(doc)) {
      const i = doc.tracks.findIndex((tr) => tr.id === j.track)
      const dist = Math.abs(X(j.at) - X(tm)) + Math.abs(rows[i].top + rows[i].h / 2 - (y - bodyTop)) * 0.5
      if (dist < d) (d = dist), (best = j)
    }
    return best
  }

  /* ---------- 从素材面板拖入：鼠标位置即片段左边缘 ---------- */
  const assetTarget = useRef<Target>(null)
  let aTarget: Target = null
  if (assetDrag && scroller.current && inside(assetDrag.x, assetDrag.y)) {
    const a = assetDrag.asset
    if (a.cat === 'transition') {
      const j = nearestJunction(assetDrag.x, assetDrag.y)
      aTarget = j && { kind: 'junction', j }
    } else {
      const dur = a.cat === 'video' ? (a.duration ?? 5) : a.cat === 'image' || isText(a.cat) ? 3 : (a.duration ?? 3)
      aTarget = { kind: 'drop', drop: computeDrop(assetDrag.y - body.current!.getBoundingClientRect().top, timeAt(assetDrag.x), dur, CAT_TRACK[a.cat]!), dur }
    }
  }
  assetTarget.current = aTarget
  useEffect(() => {
    if (!assetDrag) return
    const a = assetDrag.asset
    const up = () => {
      const tg = assetTarget.current
      if (tg?.kind === 'junction') onAssetDrop(a, { j: tg.j })
      else if (tg?.kind === 'drop') onAssetDrop(a, { drop: tg.drop })
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetDrag?.asset])

  /* ---------- 片段拖动：按被拖块左边缘计算落点（扣除抓取偏移） ---------- */
  const [move, setMove] = useState<{ id: string; grab: number; x: number; y: number; target: Target } | null>(null)
  const pressClip = (e: RPointerEvent, c: Clip, tr: Track) => {
    if (e.button !== 0 || tr.locked) return
    e.stopPropagation()
    onSelect({ kind: 'clip', id: c.id })
    const x0 = e.clientX
    const y0 = e.clientY
    const grab = timeAt(e.clientX) - c.start
    let active = false
    let target: Target = null
    const mv = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return
      active = true
      const y = ev.clientY - body.current!.getBoundingClientRect().top
      target = { kind: 'drop', drop: computeDrop(y, timeAt(ev.clientX) - grab, c.duration, c.kind, c.id), dur: c.duration }
      setMove({ id: c.id, grab, x: ev.clientX, y: ev.clientY, target })
    }
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
      if (active && target?.kind === 'drop') {
        const drop = target.drop
        setDoc((d) => moveClip(d, c.id, drop))
      }
      setMove(null)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 两端拖拽裁剪（隐藏部分可拖回，最长恢复到素材原始长度） ---------- */
  const pressEdge = (e: RPointerEvent, c: Clip, side: 'l' | 'r') => {
    if (e.button !== 0) return
    e.stopPropagation()
    onSelect({ kind: 'clip', id: c.id })
    // 以按下时的文档为基准，每次移动都从基准重新计算，避免累计误差
    const base = doc
    const [lo, hi] = trimRange(base, c.id, side)
    const x0 = e.clientX
    const key = `trim:${++gesture}`
    const mv = (ev: PointerEvent) => {
      const dd = clamp((ev.clientX - x0) / pps, lo, hi)
      setDoc(() => trimClip(base, c.id, side, dd), key)
    }
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  /**
   * 转场交接处拖拽（选中转场两侧任一片段时出现）：调整选中片段时长，
   * 交接点之后的片段整体平移，转场始终衔接两段片段。
   * 'r' = 前一段的出点（交接点跟随指针）；'l' = 后一段的入点（向右拖去掉开头，向左拖恢复被裁掉的开头）。
   */
  const pressRipple = (e: RPointerEvent, id: string, side: 'l' | 'r') => {
    if (e.button !== 0) return
    e.stopPropagation()
    const base = doc
    const [lo, hi] = rippleRange(base, id, side)
    const x0 = e.clientX
    const key = `ripple:${++gesture}`
    const mv = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / pps
      const d = clamp(side === 'r' ? dx : -dx, lo, hi)
      setDoc(() => rippleTrim(base, id, side, d), key)
    }
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 播放头 ---------- */
  const pressSeek = (e: RPointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const at = (x: number) => onSeek(clamp(timeAt(x), 0, total))
    at(e.clientX)
    const mv = (ev: PointerEvent) => at(ev.clientX)
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 滚轮：Ctrl / ⌘ 缩放，横向平移 ---------- */
  const viewRef = useRef(view)
  viewRef.current = view
  useEffect(() => {
    const el = scroller.current!
    const onWheel = (e: WheelEvent) => {
      const v = viewRef.current
      const sp = v.v1 - v.v0
      const ppsNow = lane.current!.clientWidth / sp
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const anchor = (e.clientX - lane.current!.getBoundingClientRect().left) / ppsNow + v.v0
        const ns = clamp(sp * Math.exp(e.deltaY * 0.002), MIN_SPAN, total)
        const v0 = clamp(anchor - ((anchor - v.v0) * ns) / sp, 0, total - ns)
        onView({ v0, v1: v0 + ns })
      } else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault()
        const d = (e.shiftKey ? e.deltaY : e.deltaX) / ppsNow
        const v0 = clamp(v.v0 + d, 0, total - sp)
        onView({ v0, v1: v0 + sp })
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [total, onView])

  const selClip = sel?.kind === 'clip' ? findClip(doc, sel.id) : null
  const canCut = !!selClip && !selClip.track.locked && cuttable(selClip.clip, t)
  const selId = sel?.kind === 'clip' ? sel.id : null
  const { list: tk, major } = ticks(view.v0, view.v1, pps)
  const showTarget = move?.target ?? aTarget

  return (
    <section aria-label="时间轴" className="ce-timeline flex min-h-0 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)]" style={{ height: '42%' }}>
      {/* 操作栏：独占一行，等距排列 撤销 / 重做 / 分割 / 向左裁剪 / 向右裁剪 / 删除 */}
      <div role="toolbar" aria-label="时间轴操作" className="flex h-10 shrink-0 items-center gap-4 px-3 pt-1">
        <Tool icon={Undo2} label="撤销（Ctrl / ⌘ + Z）" disabled={!onUndo} onClick={() => onUndo?.()} />
        <Tool icon={Redo2} label="重做（Ctrl / ⌘ + Shift + Z）" disabled={!onRedo} onClick={() => onRedo?.()} />
        <Tool icon={WxSplit} label="分割" disabled={!canCut} onClick={onSplit} />
        <Tool icon={WxTrimLeft} label="向左裁剪" disabled={!canCut} onClick={() => onCut('l')} />
        <Tool icon={WxTrimRight} label="向右裁剪" disabled={!canCut} onClick={() => onCut('r')} />
        <Tool icon={WxClipDelete} label="删除" disabled={!sel} onClick={onDelete} danger />
      </div>
      <div ref={scroller} className="relative flex min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        {/* 左栏：轨道操作列（顶部留出刻度尺高度对齐） */}
        <div className="z-20 flex shrink-0 flex-col bg-surface" style={{ width: HEAD_W }}>
          <div className="sticky top-0 z-10 shrink-0 bg-surface" style={{ height: RULER_H }} />
          <div className="relative" style={{ height: bottom + GAP }}>
            {doc.tracks.map((tr, i) => (
              <TrackHead key={tr.id} tr={tr} top={rows[i].top} h={rows[i].h} onPatch={(p) => setDoc((d) => ({ ...d, tracks: d.tracks.map((x) => (x.id === tr.id ? { ...x, ...p } : x)) }))} onDelete={() => onDeleteTrack(tr.id)} />
            ))}
          </div>
          <div className="min-h-16 flex-1" />
        </div>

        {/* 右栏：刻度尺 + 轨道 */}
        <div ref={lane} className="relative flex min-w-0 flex-1 flex-col">
          <div onPointerDown={pressSeek} className="sticky top-0 z-20 shrink-0 cursor-pointer overflow-hidden bg-surface select-none" style={{ height: RULER_H }}>
            {tk.map(({ t: tt, major: mj }) => (
              <span key={tt.toFixed(3)} className="absolute bottom-0" style={{ left: X(tt) }}>
                {mj && <span className="num absolute bottom-3 left-1 text-[10px] whitespace-nowrap text-fg-3">{tickLabel(tt, major)}</span>}
                <span className={`absolute bottom-0 w-px ${mj ? 'h-2.5 bg-fg-3/70' : 'h-1.5 bg-fg-3/35'}`} />
              </span>
            ))}
            {/* 播放头游标：置顶的倒三角 */}
            <span className="pointer-events-none absolute top-0 z-10 -ml-[7px] h-3 w-3.5 bg-accent [clip-path:polygon(0_0,100%_0,50%_100%)]" style={{ left: X(t) }} />
          </div>

          <div ref={body} className="relative shrink-0" style={{ height: bottom + GAP }} onPointerDown={() => onSelect(null)}>
            {doc.tracks.map((tr, i) => (
              <div key={tr.id} className={`absolute inset-x-0 overflow-hidden rounded-sm bg-surface-2 transition-opacity ${tr.hidden ? 'opacity-40' : ''}`} style={{ top: rows[i].top, height: rows[i].h }}>
                {tr.clips.map((c) => (
                  <ClipBlock key={c.id} c={c} x={X(c.start)} w={c.duration * pps} selected={sel?.kind === 'clip' && sel.id === c.id} ghost={move?.id === c.id} onPress={(e) => pressClip(e, c, tr)} onEdge={(e, side) => !tr.locked && pressEdge(e, c, side)} />
                ))}
                {doc.transitions
                  .filter((x) => x.track === tr.id)
                  .map((x) => {
                    // 透明小方块：边长为轨道块高度的一半，垂直居中于两个片段交接处，中间为转场图标
                    const size = Math.round(rows[i].h / 2)
                    const on = sel?.kind === 'tr' && sel.id === x.id
                    const G = TR_GLYPH[x.type] ?? WxTransition
                    return (
                      <button
                        key={x.id}
                        title={`转场 · ${x.type}`}
                        onPointerDown={(e) => (e.stopPropagation(), !tr.locked && onSelect({ kind: 'tr', id: x.id }))}
                        className={`absolute top-1/2 z-10 grid -translate-y-1/2 place-items-center rounded-xs bg-[var(--glass)] text-white backdrop-blur-sm transition-shadow ${on ? 'ring-2 ring-accent' : 'ring-1 ring-white/40 hover:ring-white/70'}`}
                        style={{ left: X(x.at) - size / 2, width: size, height: size }}
                      >
                        {size >= 20 && <G size={16} />}
                      </button>
                    )
                  })}
                {/* 选中转场两侧的片段时：交接处显示裁剪手柄（覆盖在转场上方），拖动时转场与后续片段随之移动 */}
                {selId &&
                  !tr.locked &&
                  doc.transitions
                    .filter((x) => x.track === tr.id && (x.a === selId || x.b === selId))
                    .map((x) => {
                      const side = x.a === selId ? 'r' : 'l'
                      return (
                        <span
                          key={`h-${x.id}`}
                          role="separator"
                          aria-label={side === 'r' ? '拖动调整片段出点' : '拖动调整片段入点'}
                          title="拖动调整片段时长，转场与后续片段随之移动"
                          onPointerDown={(e) => pressRipple(e, selId, side)}
                          className="group/j absolute top-0 bottom-0 z-20 -ml-1.5 w-3 cursor-ew-resize"
                          style={{ left: X(x.at) }}
                        >
                          <span className={`absolute inset-y-1 w-1 rounded-full bg-accent shadow-[var(--glow-accent)] transition-transform group-hover/j:scale-x-150 ${side === 'r' ? 'left-0.5' : 'right-0.5'}`} />
                        </span>
                      )
                    })}
                {tr.locked && (
                  <div className="absolute inset-0 z-20 flex cursor-not-allowed items-center bg-[repeating-linear-gradient(135deg,var(--surface-3)_0_6px,transparent_6px_12px)] pl-2" onPointerDown={(e) => e.stopPropagation()}>
                    <span className="flex items-center gap-1 rounded-xs bg-surface px-1.5 py-0.5 text-[11px] text-fg-3 shadow-[var(--shadow-1)]">
                      <Lock size={16} />
                      已锁定，不可编辑
                    </span>
                  </div>
                )}
              </div>
            ))}
            <DropHint target={showTarget} ids={doc.tracks.map((x) => x.id)} rows={rows} bottom={bottom} X={X} pps={pps} />
          </div>
          {/* 轨道下方空白区：拖到此处在末尾新建轨道 */}
          <div className="relative min-h-16 flex-1" onPointerDown={() => onSelect(null)}>
            {!doc.tracks.length && <p className="absolute inset-0 grid place-items-center text-[12px] text-fg-3">将素材拖拽或双击添加到时间轴</p>}
          </div>
          {/* 播放头指示线：贯穿所有轨道，可直接拖动 */}
          <div onPointerDown={pressSeek} className="group absolute top-0 bottom-0 z-30 -ml-1.5 w-3 cursor-ew-resize" style={{ left: X(t) }}>
            <span className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-accent transition-[width] group-hover:w-0.5" />
          </div>
        </div>
      </div>

      {/* 缩放条：左侧留出轨道操作列宽度，与轨道区域对齐 */}
      <div className="flex h-10 shrink-0 items-center">
        <div className="shrink-0" style={{ width: HEAD_W }} />
        <ZoomBar total={total} view={view} onView={onView} />
      </div>
    </section>
  )
}

function Tool({ icon: I, label, onClick, disabled, danger }: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label} className={`grid size-8 shrink-0 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent ${danger ? 'hover:text-danger' : 'hover:text-fg'}`}>
      <I size={16} />
    </button>
  )
}

/** 轨道操作：类型图标（主题色区分轨道类型，悬浮提示名称）+ 锁定 / 显示（视频、音频额外静音）/ 删除整条轨道 */
function TrackHead({ tr, top, h, onPatch, onDelete }: { tr: Track; top: number; h: number; onPatch: (p: Partial<Track>) => void; onDelete: () => void }) {
  const I = TRACK_ICON[tr.type]
  const b = (on: boolean) => `grid size-7 place-items-center rounded-xs transition-colors ${on ? 'bg-accent-soft text-accent' : 'text-fg-3 hover:bg-surface-3 hover:text-fg'}`
  return (
    <div className="absolute inset-x-2 flex items-center gap-1 rounded-sm bg-surface-2 pr-1 pl-2" style={{ top, height: h }}>
      <span role="img" aria-label={TRACK_NAME[tr.type]} title={TRACK_NAME[tr.type]} className={`mr-auto grid shrink-0 place-items-center ${TRACK_TONE[tr.type]}`}>
        <I size={16} />
      </span>
      <button className={b(tr.locked)} aria-pressed={tr.locked} aria-label={tr.locked ? '解锁轨道' : '锁定轨道'} title={tr.locked ? '解锁' : '锁定'} onClick={() => onPatch({ locked: !tr.locked })}>
        {tr.locked ? <Lock size={16} /> : <Unlock size={16} />}
      </button>
      <button className={b(tr.hidden)} aria-pressed={tr.hidden} aria-label={tr.hidden ? '显示轨道' : '隐藏轨道'} title={tr.hidden ? '显示' : '隐藏'} onClick={() => onPatch({ hidden: !tr.hidden })}>
        {tr.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
      {(tr.type === 'video' || tr.type === 'audio') && (
        <button className={b(tr.muted)} aria-pressed={tr.muted} aria-label={tr.muted ? '取消静音' : '静音'} title={tr.muted ? '取消静音' : '静音'} onClick={() => onPatch({ muted: !tr.muted })}>
          {tr.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      )}
      <button className="grid size-7 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-danger/15 hover:text-danger disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-fg-3" aria-label={`删除${TRACK_NAME[tr.type]}`} title={tr.locked ? '轨道已锁定，解锁后可删除' : '删除轨道'} disabled={tr.locked} onClick={onDelete}>
        <WxClipDelete size={16} />
      </button>
    </div>
  )
}

const CLIP_TONE: Record<TrackType, string> = { video: 'bg-surface-3', image: 'bg-pink/20', audio: 'bg-success/15 text-success', subtitle: 'bg-warning/20', fancy: 'bg-blue/25' }

function ClipBlock({ c, x, w, selected, ghost, onPress, onEdge }: { c: Clip; x: number; w: number; selected: boolean; ghost: boolean; onPress: (e: RPointerEvent) => void; onEdge: (e: RPointerEvent, side: 'l' | 'r') => void }) {
  const thumbs = (c.kind === 'video' || c.kind === 'image') && c.cover
  let label: ReactNode = isText(c.kind) ? c.text : c.name
  if (c.busy) label = (
    <span className="flex items-center gap-1">
      <Loader2 size={16} className="animate-spin" />
      {c.busy === 'strip' ? '剥离中…' : '擦除中…'}
    </span>
  )
  return (
    <div
      onPointerDown={onPress}
      className={`group absolute top-1 bottom-1 cursor-grab overflow-hidden rounded-xs select-none active:cursor-grabbing ${CLIP_TONE[c.kind]} ${selected ? 'z-10 ring-2 ring-accent' : ''} ${ghost ? 'opacity-40' : ''}`}
      style={{ left: x, width: Math.max(2, w), backgroundImage: thumbs ? `url(${c.cover})` : undefined, backgroundSize: 'auto 100%', backgroundRepeat: 'repeat-x' }}
    >
      {c.kind === 'audio' && c.wave && (
        <svg aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 w-full opacity-60" preserveAspectRatio="none" viewBox={`0 0 ${c.wave.length} 1`}>
          {c.wave.map((v, i) => (
            <rect key={i} x={i + 0.2} width={0.6} y={(1 - v) / 2} height={v} fill="currentColor" />
          ))}
        </svg>
      )}
      <span className={`absolute top-1 left-1.5 flex max-w-[calc(100%-12px)] items-center gap-1 truncate rounded-xs px-1 text-[11px] leading-4 ${thumbs ? 'bg-black/55 text-white' : 'text-fg'}`}>
        {c.linkId && <Link size={16} className="shrink-0" aria-label="音视频绑定" />}
        {isText(c.kind) && <TextGlyph kind={c.kind} />}
        <span className="truncate">{label}</span>
      </span>
      {c.erased && !c.busy && <span className="absolute right-1.5 bottom-1 rounded-xs bg-black/55 px-1 text-[10px] text-white">已擦除字幕</span>}
      {c.speed !== 1 && <span className="num absolute top-1 right-1.5 rounded-xs bg-black/55 px-1 text-[10px] text-white">{Math.round(c.speed * 100) / 100}×</span>}
      {/* 两端裁剪手柄 */}
      <span onPointerDown={(e) => onEdge(e, 'l')} className={`absolute inset-y-0 left-0 w-2 cursor-ew-resize rounded-l-xs bg-accent transition-opacity ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'}`} />
      <span onPointerDown={(e) => onEdge(e, 'r')} className={`absolute inset-y-0 right-0 w-2 cursor-ew-resize rounded-r-xs bg-accent transition-opacity ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'}`} />
    </div>
  )
}

/** 文字片段类型标识：字幕 / 花字图标取所在轨道主题色 */
function TextGlyph({ kind }: { kind: TrackType }) {
  const I = TRACK_ICON[kind]
  return <I size={16} className={`shrink-0 ${TRACK_TONE[kind]}`} aria-label={TRACK_NAME[kind]} />
}

/** 落点提示：放入轨道 → 落点色块；新建轨道 → 插入提示线；转场 → 高亮最近的交接点 */
function DropHint({ target, ids, rows, bottom, X, pps }: { target: Target; ids: string[]; rows: { top: number; h: number }[]; bottom: number; X: (s: number) => number; pps: number }) {
  if (!target) return null
  if (target.kind === 'junction') {
    const r = rows[ids.indexOf(target.j.track)]
    if (!r) return null
    return (
      <span className="pointer-events-none absolute z-30 -ml-1 w-2 rounded-full bg-accent shadow-[var(--glow-accent)]" style={{ left: X(target.j.at), top: r.top - 2, height: r.h + 4 }}>
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/60" />
      </span>
    )
  }
  const { drop, dur } = target
  if (drop.kind === 'into') {
    const r = rows[ids.indexOf(drop.track)]
    if (!r) return null
    return <span className="pointer-events-none absolute z-30 rounded-xs bg-accent/30 ring-2 ring-accent ring-inset" style={{ top: r.top + 4, height: r.h - 8, left: X(drop.start), width: Math.max(4, dur * pps) }} />
  }
  const y = drop.index < rows.length ? rows[drop.index].top - GAP / 2 : bottom + GAP / 2
  return (
    <div className="pointer-events-none absolute inset-x-0 z-30" style={{ top: y }}>
      <span className="absolute inset-x-0 -top-px h-0.5 rounded-full bg-accent shadow-[var(--glow-accent)]" />
      <span className="absolute -top-2.5 h-5 rounded-xs bg-accent/30 ring-1 ring-accent" style={{ left: X(drop.start), width: Math.max(4, dur * pps) }} />
    </div>
  )
}

/** 缩放 / 滚动一体滑块：拖两端改变可视区间长度，拖中间整体平移 */
function ZoomBar({ total, view, onView }: { total: number; view: View; onView: (v: View) => void }) {
  const bar = useRef<HTMLDivElement>(null)
  const press = (e: RPointerEvent, mode: 'l' | 'r' | 'm') => {
    e.preventDefault()
    e.stopPropagation()
    const w = bar.current!.clientWidth
    const x0 = e.clientX
    const b = view
    const mv = (ev: PointerEvent) => {
      const d = ((ev.clientX - x0) / w) * total
      if (mode === 'm') {
        const sp = b.v1 - b.v0
        const v0 = clamp(b.v0 + d, 0, total - sp)
        onView({ v0, v1: v0 + sp })
      } else if (mode === 'l') onView({ v0: clamp(b.v0 + d, 0, b.v1 - MIN_SPAN), v1: b.v1 })
      else onView({ v0: b.v0, v1: clamp(b.v1 + d, b.v0 + MIN_SPAN, total) })
    }
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }
  // 点击空白轨道：可视区间中心移到点击处
  const jump = (e: RPointerEvent) => {
    const r = bar.current!.getBoundingClientRect()
    const c = ((e.clientX - r.left) / r.width) * total
    const sp = view.v1 - view.v0
    const v0 = clamp(c - sp / 2, 0, total - sp)
    onView({ v0, v1: v0 + sp })
  }
  const l = (view.v0 / total) * 100
  const r = (view.v1 / total) * 100
  return (
    <div className="relative mr-4 h-6 min-w-0 flex-1" ref={bar} onPointerDown={jump}>
      <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-2" />
      <div onPointerDown={(e) => press(e, 'm')} className="group absolute top-1/2 h-4 -translate-y-1/2 cursor-grab rounded-full bg-accent/25 transition-colors hover:bg-accent/35 active:cursor-grabbing" style={{ left: `${l}%`, width: `${Math.max(0, r - l)}%` }}>
        <span onPointerDown={(e) => press(e, 'l')} aria-label="调整可视区间起点" className="absolute inset-y-0 left-0 w-2.5 cursor-ew-resize rounded-full bg-accent" />
        <span onPointerDown={(e) => press(e, 'r')} aria-label="调整可视区间终点" className="absolute inset-y-0 right-0 w-2.5 cursor-ew-resize rounded-full bg-accent" />
      </div>
    </div>
  )
}
