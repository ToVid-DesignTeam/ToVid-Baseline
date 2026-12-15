import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AudioWaveform, Btn, Maximize, Minus, Plus, Tag, X, toast } from '@/aurora-kit'
import { VoiceDrawer, voiceOf, type Voice } from './CreateHumanModal'
import { humanAgeOf } from '@/components/humanOptions'
import { derivedOf, patchAsset, useAssets, type Asset } from './store'
import { CreatorChip } from './creator'

/**
 * 衍生数字人详情（带衍生形象的数字人卡片点击打开）：超大弹窗，距视口四边 24px。
 * 左侧数字人列表（基底 + 衍生形象，缩略图 + 名称）；右侧画布展示全部数字人卡片，衍生形象与基底以贝塞尔曲线相连。
 * 画布：滚轮以指针为中心缩放、拖拽平移；点击左侧列表缩放并跳转至对应卡片；卡片内音色可点击换绑。
 */

/** 画布卡片尺寸（世界坐标）：形象图 7:4 + 信息区 */
const CARD_W = 320
const CARD_H = 404
/** 基底列与衍生列的水平间距（连线区域）/ 衍生卡片纵向间距 */
const COL_GAP = 200
const ROW_GAP = 40
const ZMIN = 0.2
const ZMAX = 2
/** 适应画布 / 跳转时卡片四周留白 */
const PAD = 72
type View = { x: number; y: number; k: number }
const clamp = (k: number) => Math.min(ZMAX, Math.max(ZMIN, k))
const press = (fn: () => void) => (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), fn())

export default function HumanFamilyModal({ human, onClose }: { human: Asset | null; onClose: () => void }) {
  const open = !!human
  const [last, setLast] = useState(human)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    if (human) return void (setLast(human), setClosing(false))
    if (!last) return
    setClosing(true)
    const t = setTimeout(() => setLast(null), 160)
    return () => clearTimeout(t)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const it = human ?? last
  if (!it) return null
  return createPortal(<Family key={it.id} id={it.id} closing={closing} onClose={onClose} />, document.body)
}

function Family({ id, closing, onClose }: { id: string; closing: boolean; onClose: () => void }) {
  const { items } = useAssets()
  const root = items.find((a) => a.id === id)
  const kids = useMemo(() => derivedOf(items, id), [items, id])
  const voices = useMemo(() => items.filter((a) => a.kind === 'voice' && !a.deletedAt), [items])
  const [active, setActive] = useState(id)
  const [rebind, setRebind] = useState<Asset | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  /* ---------- 布局：基底居左、衍生形象纵向排列在右侧，基底与衍生列垂直居中对齐 ---------- */
  const layout = useMemo(() => {
    const colH = kids.length * CARD_H + Math.max(0, kids.length - 1) * ROW_GAP
    const h = Math.max(CARD_H, colH)
    const pos = new Map<string, { x: number; y: number }>([[id, { x: 0, y: (h - CARD_H) / 2 }]])
    kids.forEach((k, i) => pos.set(k.id, { x: CARD_W + COL_GAP, y: (h - colH) / 2 + i * (CARD_H + ROW_GAP) }))
    return { pos, w: kids.length ? CARD_W * 2 + COL_GAP : CARD_W, h }
  }, [id, kids])

  /* ---------- 视图：缩放 / 平移 ---------- */
  const wrap = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [ready, setReady] = useState(false)
  const [smooth, setSmooth] = useState(false)
  const [panning, setPanning] = useState(false)
  const live = useRef({ view, size })
  live.current = { view, size }
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  /** 列表跳转 / 按钮缩放：带过渡；滚轮 / 拖拽：实时跟手 */
  const go = (v: View, anim = true) => {
    clearTimeout(timer.current)
    setSmooth(anim)
    setView(v)
    if (anim) timer.current = window.setTimeout(() => setSmooth(false), 420)
  }
  const zoomAt = (k: number, anim = true, sx = live.current.size.w / 2, sy = live.current.size.h / 2) => {
    const v = live.current.view
    const nk = clamp(k)
    go({ k: nk, x: sx - ((sx - v.x) / v.k) * nk, y: sy - ((sy - v.y) / v.k) * nk }, anim)
  }
  const fit = (anim = true) => {
    const { w, h } = live.current.size
    const k = clamp(Math.min(1, (w - PAD * 2) / layout.w, (h - PAD * 2) / layout.h))
    go({ k, x: (w - layout.w * k) / 2, y: (h - layout.h * k) / 2 }, anim)
  }
  /** 跳转至卡片：缩放到卡片完整可见并居中 */
  const focus = (cid: string) => {
    const p = layout.pos.get(cid)
    if (!p) return
    const { w, h } = live.current.size
    const k = clamp(Math.min(1.2, (w - PAD * 2) / CARD_W, (h - PAD * 2) / CARD_H))
    go({ k, x: w / 2 - (p.x + CARD_W / 2) * k, y: h / 2 - (p.y + CARD_H / 2) * k })
  }

  useLayoutEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // 首次测得画布尺寸后适应画布（无过渡）
  useEffect(() => {
    if (ready || size.w < 10) return
    fit(false)
    setReady(true)
  }, [size.w]) // eslint-disable-line react-hooks/exhaustive-deps

  // 滚轮缩放（以指针为中心；触控板双指捏合为 ctrl + 滚轮，灵敏度更高）
  useEffect(() => {
    const el = wrap.current!
    const on = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('[data-overlay]')) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(live.current.view.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), false, e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 拖拽平移：移动超过阈值才进入平移，平移结束后吞掉本次点击，避免误触卡片 / 音色
  const swallow = useRef(false)
  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-overlay]')) return
    swallow.current = false
    const v = live.current.view
    const st = { x: e.clientX, y: e.clientY, moved: false }
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - st.x
      const dy = ev.clientY - st.y
      if (!st.moved && Math.hypot(dx, dy) < 4) return
      if (!st.moved) (st.moved = true), setPanning(true)
      go({ ...v, x: v.x + dx, y: v.y + dy }, false)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setPanning(false)
      swallow.current = st.moved
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  /* ---------- 弹窗：锁定页面滚动；Esc 关闭（换绑抽屉打开时只关闭抽屉） ---------- */
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => void (document.body.style.overflow = prev)
  }, [])
  useEffect(() => {
    if (rebind) return
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rebind, onClose])

  if (!root) return null
  const list = [root, ...kids]
  const pick = (cid: string) => (setActive(cid), focus(cid))
  const voiceFor = (a: Asset): Voice | null => {
    const hit = voices.find((v) => v.name === a.style)
    return hit ? voiceOf(hit) : a.style ? { id: `v:${a.id}`, name: a.style, sub: a.lang } : null
  }
  const bind = (a: Asset, v: Voice) => {
    patchAsset(a.id, { style: v.name, persona: { ...(a.persona ?? { gender: '女', age: '成年', look: '写实' }), ...(a.persona && { age: humanAgeOf(a.persona.age) }), voice: v.name } })
    toast.success(`已将「${a.name}」的音色换绑为「${v.name}」`)
  }
  const anchor = (cid: string) => layout.pos.get(cid)!
  const b = anchor(root.id)

  return (
    <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true" aria-label={`${root.name} · 衍生形象`}>
      <div onClick={onClose} className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-150 ${closing ? 'opacity-0' : 'opacity-100'}`} />
      <div ref={panel} tabIndex={-1} className={`anim-fade-up absolute inset-6 flex overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-4)] outline-none transition-[opacity,transform] duration-150 ${closing ? 'scale-[.98] opacity-0' : ''}`}>
        {/* ---------- 左：数字人列表 ---------- */}
        <aside className="flex w-72 shrink-0 flex-col">
          <header className="shrink-0 px-6 pt-7 pb-4">
            <h2 className="truncate text-[20px] font-bold tracking-[-0.02em]">{root.name}</h2>
            <p className="num mt-1 text-[12px] text-fg-3">
              1 个基底形象 · {kids.length} 个衍生形象
            </p>
          </header>
          <div className="scroll-hover flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-6">
            <ListGroup title="基底形象">
              <ListItem a={root} on={active === root.id} onClick={() => pick(root.id)} />
            </ListGroup>
            <ListGroup title="衍生形象" count={kids.length}>
              {kids.map((k) => (
                <ListItem key={k.id} a={k} on={active === k.id} onClick={() => pick(k.id)} />
              ))}
            </ListGroup>
          </div>
        </aside>

        {/* ---------- 右：画布 ---------- */}
        <section className="flex min-w-0 flex-1 p-3 pl-0">
          <div
            ref={wrap}
            onPointerDown={onPointerDown}
            onClickCapture={(e) => swallow.current && (e.stopPropagation(), (swallow.current = false))}
            className={`dot-grid relative min-w-0 flex-1 touch-none overflow-hidden rounded-md bg-surface-2 select-none ${panning ? 'cursor-grabbing' : 'cursor-grab'}`}
            // 网格点随视图平移 / 缩放
            style={{ backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `calc(var(--canvas-grid-size) * ${view.k}) calc(var(--canvas-grid-size) * ${view.k})`, transition: smooth ? 'background-position .4s var(--ease-ui8), background-size .4s var(--ease-ui8)' : undefined }}
          >
            <div
              className={`absolute top-0 left-0 origin-top-left transition-opacity duration-200 ${ready ? 'opacity-100' : 'opacity-0'}`}
              style={{ width: layout.w, height: layout.h, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transition: smooth ? 'transform .4s var(--ease-ui8)' : undefined }}
            >
              {/* 衍生关系连线：基底卡片右侧中点 → 衍生卡片左侧中点 */}
              <svg className="pointer-events-none absolute inset-0 overflow-visible" width={layout.w} height={layout.h} aria-hidden>
                {kids.map((k) => {
                  const p = anchor(k.id)
                  const [x1, y1, x2, y2] = [b.x + CARD_W, b.y + CARD_H / 2, p.x, p.y + CARD_H / 2]
                  const c = COL_GAP / 2
                  const hot = active === k.id || active === root.id
                  return (
                    <g key={k.id} className="transition-opacity duration-200" opacity={hot ? 1 : 0.45}>
                      <path d={`M ${x1} ${y1} C ${x1 + c} ${y1}, ${x2 - c} ${y2}, ${x2} ${y2}`} fill="none" stroke="var(--blue)" strokeWidth={active === k.id ? 2.5 : 1.75} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                      <circle cx={x2} cy={y2} r={5} fill="var(--surface)" stroke="var(--blue)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                    </g>
                  )
                })}
                {kids.length > 0 && <circle cx={b.x + CARD_W} cy={b.y + CARD_H / 2} r={6} fill="var(--blue)" />}
              </svg>
              {list.map((a) => {
                const p = anchor(a.id)
                return <HumanCard key={a.id} a={a} base={a.id === root.id} on={active === a.id} x={p.x} y={p.y} onClick={() => setActive(a.id)} onVoice={() => setRebind(a)} />
              })}
            </div>

            {/* 叠加层：关闭 / 操作提示 / 缩放控制（不参与画布拖拽与滚轮缩放） */}
            <div data-overlay className="absolute top-4 right-4">
              <Btn v="secondary" s="sm" aria-label="关闭" title="关闭" onClick={onClose} className="w-8 !px-0">
                <X size={16} />
              </Btn>
            </div>
            <p data-overlay className="pointer-events-none absolute bottom-5 left-5 text-[12px] text-fg-3">
              滚轮缩放 · 拖拽平移 · 点击左侧列表快速定位
            </p>
            <div data-overlay className="absolute right-4 bottom-4 flex items-center gap-0.5 rounded-md bg-surface p-1 shadow-[var(--shadow-3)]">
              <Btn v="ghost" s="sm" aria-label="缩小" title="缩小" onClick={() => zoomAt(view.k / 1.2)} className="w-8 !px-0">
                <Minus size={16} />
              </Btn>
              <Btn v="ghost" s="sm" title="重置为 100%" onClick={() => zoomAt(1)} className="num w-14 !px-0">
                {Math.round(view.k * 100)}%
              </Btn>
              <Btn v="ghost" s="sm" aria-label="放大" title="放大" onClick={() => zoomAt(view.k * 1.2)} className="w-8 !px-0">
                <Plus size={16} />
              </Btn>
              <span className="mx-1 h-5 w-px bg-line-2" />
              <Btn v="ghost" s="sm" aria-label="适应画布" title="适应画布" onClick={() => fit()} className="w-8 !px-0">
                <Maximize size={16} />
              </Btn>
            </div>
          </div>
        </section>
      </div>

      <VoiceDrawer open={!!rebind} onClose={() => setRebind(null)} current={rebind && voiceFor(rebind)} onPick={(v) => rebind && bind(rebind, v)} />
    </div>
  )
}

/* ================= 左侧列表 ================= */
function ListGroup({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="px-2 pb-1 text-[12px] text-fg-3">
        {title}
        {count !== undefined && <span className="num ml-1.5">{count}</span>}
      </p>
      {children}
    </div>
  )
}

function ListItem({ a, on, onClick }: { a: Asset; on: boolean; onClick: () => void }) {
  return (
    <div role="button" tabIndex={0} aria-current={on || undefined} onClick={onClick} onKeyDown={press(onClick)} className={`flex cursor-pointer items-center gap-3 rounded-md p-2 transition-colors duration-200 outline-none focus-visible:shadow-[var(--shadow-focus)] ${on ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
      <img src={a.src} alt="" draggable={false} className="aspect-[7/4] w-20 shrink-0 rounded-sm bg-surface-2 object-cover" />
      <span className={`line-clamp-2 min-w-0 flex-1 text-[13px] ${on ? 'font-semibold text-fg' : 'text-fg-2'}`}>{a.name}</span>
    </div>
  )
}

/* ================= 画布卡片 ================= */
function HumanCard({ a, base, on, x, y, onClick, onVoice }: { a: Asset; base: boolean; on: boolean; x: number; y: number; onClick: () => void; onVoice: () => void }) {
  const props = [a.persona?.gender, a.persona?.age, a.persona?.look, a.lang].filter((v): v is string => !!v)
  return (
    <div
      onClick={onClick}
      className={`absolute flex flex-col overflow-hidden rounded-lg bg-surface transition-shadow duration-200 ${on ? 'shadow-[var(--glow-accent)]' : 'shadow-[var(--shadow-3)]'}`}
      style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
    >
      <div className="relative aspect-[7/4] shrink-0 bg-surface-2">
        <img src={a.src} alt={a.name} draggable={false} className="size-full object-cover" />
        <span className="absolute top-2.5 left-2.5">
          <Tag tone={base ? 'blue' : 'neutral'}>{base ? '基底形象' : '衍生形象'}</Tag>
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-4">
        <p className="truncate text-[15px] font-semibold" title={a.name}>
          {a.name}
        </p>
        <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-fg-3" title={a.desc}>
          {a.desc || '暂无描述'}
        </p>
        <div className="mt-2 flex min-w-0 items-center gap-1.5 text-[12px] text-fg-3">
          <span className="shrink-0">创建人</span>
          <span className="min-w-0 truncate text-fg-2">
            <CreatorChip a={a} />
          </span>
        </div>
        {props.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {props.map((p, i) => (
              <Tag key={i}>{p}</Tag>
            ))}
          </div>
        )}
        {/* 音色：点击换绑 */}
        <div
          role="button"
          tabIndex={0}
          title="换绑音色"
          onClick={(e) => (e.stopPropagation(), onClick(), onVoice())}
          onKeyDown={press(onVoice)}
          className="group/v mt-auto flex cursor-pointer items-center gap-3 rounded-md bg-surface-2 p-2.5 transition-colors duration-200 outline-none hover:bg-surface-3 focus-visible:shadow-[var(--shadow-focus)]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <AudioWaveform size={16} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold">{a.style || '未绑定音色'}</span>
            <span className="block truncate text-[12px] text-fg-3">音色</span>
          </span>
          <span className="shrink-0 text-[12px] font-semibold text-fg-2 group-hover/v:text-fg">换绑</span>
        </div>
      </div>
    </div>
  )
}
