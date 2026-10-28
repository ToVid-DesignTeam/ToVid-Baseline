import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Mono, Panel, Tag } from './ui'
import { nn, useCompact } from './layout'

type Axis = 'x' | 'y'

const Chevron = ({ dir }: { dir: 'up' | 'down' | 'left' | 'right' }) => {
  const rot = { up: 180, down: 0, left: 90, right: -90 }[dir]
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/**
 * ScrollArea — 滚动默认规则
 * 1. 默认隐藏滚动条，保留滚动逻辑（全局 CSS）
 * 2. showScrollbar：仅鼠标移入时显示滚动条（.scroll-hover）
 * 3. 滚轮 + 鼠标左键拖拽内容；横向区域滚轮纵向位移映射为横向滚动。
 *    带 `data-wheel-skip` 的子区域（如表格冻结列）不做映射，滚轮只在可滚动的活动区域内触发横向滚动
 * 4. buttons：附加方向滚动按钮
 * 5. onEdge：滚动位置变化时回调两端是否已到边（start / end 为 false 表示该侧仍有被隐藏的内容），用于冻结列动态投影等提示
 */
export function ScrollArea({
  axis = 'y',
  showScrollbar = false,
  drag = true,
  buttons = false,
  step = 0.8,
  className = '',
  children,
  onScrollInfo,
  onEdge,
}: {
  axis?: Axis
  showScrollbar?: boolean
  drag?: boolean
  buttons?: boolean
  step?: number
  className?: string
  children: ReactNode
  onScrollInfo?: (p: number) => void
  onEdge?: (e: { start: boolean; end: boolean }) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const [dragging, setDragging] = useState(false)
  const x = axis === 'x'

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    const pos = x ? el.scrollLeft : el.scrollTop
    const max = x ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight
    const start = pos <= 1
    const end = pos >= max - 1
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }))
    onScrollInfo?.(max > 0 ? pos / max : 0)
  }, [x, onScrollInfo])

  useEffect(() => {
    onEdge?.(edge)
  }, [edge, onEdge])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    // 内容尺寸变化（如表格翻页后列宽改变）同样需要刷新到边状态
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    // 横向区域：把纵向滚轮映射为横向滚动（需非 passive 监听）
    const onWheel = (e: WheelEvent) => {
      if (!x || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      if ((e.target as Element | null)?.closest?.('[data-wheel-skip]')) return
      const max = el.scrollWidth - el.clientWidth
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      ro.disconnect()
      el.removeEventListener('wheel', onWheel)
    }
  }, [x, update])

  // 鼠标左键拖拽内容；超过 4px 阈值才进入拖拽，避免误伤点击
  const onPointerDown = (e: React.PointerEvent) => {
    if (!drag || e.button !== 0 || e.pointerType !== 'mouse') return
    const el = ref.current!
    const start = x ? e.clientX : e.clientY
    const origin = x ? el.scrollLeft : el.scrollTop
    let moved = false
    const move = (ev: PointerEvent) => {
      const d = (x ? ev.clientX : ev.clientY) - start
      if (!moved && Math.abs(d) < 4) return
      if (!moved) {
        moved = true
        setDragging(true)
      }
      if (x) el.scrollLeft = origin - d
      else el.scrollTop = origin - d
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setDragging(false)
      if (moved) {
        const block = (ce: MouseEvent) => {
          ce.stopPropagation()
          ce.preventDefault()
        }
        window.addEventListener('click', block, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', block, true), 0)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const by = (sign: 1 | -1) => {
    const el = ref.current!
    const amt = (x ? el.clientWidth : el.clientHeight) * step * sign
    el.scrollBy({ [x ? 'left' : 'top']: amt, behavior: 'smooth' })
  }

  const btn = (sign: 1 | -1, disabled: boolean) => {
    const dir = x ? (sign < 0 ? 'left' : 'right') : sign < 0 ? 'up' : 'down'
    const pos = x ? (sign < 0 ? 'left-2 top-1/2 -translate-y-1/2' : 'right-2 top-1/2 -translate-y-1/2') : sign < 0 ? 'top-2 left-1/2 -translate-x-1/2' : 'bottom-2 left-1/2 -translate-x-1/2'
    return (
      <button
        aria-label={`向${{ left: '左', right: '右', up: '上', down: '下' }[dir]}滚动`}
        onClick={() => by(sign)}
        className={`absolute z-10 grid size-8 place-items-center rounded-full border border-line-2 bg-[var(--glass)] text-fg shadow-[var(--shadow-3)] backdrop-blur-md transition-all duration-200 hover:bg-accent hover:text-white active:scale-[.92] ${pos} ${disabled ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      >
        <Chevron dir={dir} />
      </button>
    )
  }

  return (
    <div className={`relative ${className}`}>
      <div
        ref={ref}
        onScroll={update}
        onPointerDown={onPointerDown}
        onDragStart={(e) => drag && e.preventDefault()}
        className={`size-full ${x ? 'overflow-x-auto overflow-y-hidden' : 'overflow-x-hidden overflow-y-auto'} ${showScrollbar ? 'scroll-hover' : ''} ${drag ? (dragging ? 'cursor-grabbing select-none' : 'cursor-grab') : ''}`}
      >
        {children}
      </div>
      {buttons && (
        <>
          {btn(-1, edge.start)}
          {btn(1, edge.end)}
        </>
      )}
    </div>
  )
}

/* ---------------- Page ---------------- */
const rules = [
  { n: '01', title: '默认隐藏滚动条', text: '内容超出容器时保留滚动逻辑，但不渲染滚动条，避免视觉噪音。全局默认生效。', code: 'scrollbar-width: none' },
  { n: '02', title: '悬停显示滚动条', text: '明确需要滚动条时，默认依然隐藏，鼠标移入容器区域后才淡入显示。', code: '.scroll-hover' },
  { n: '03', title: '滚轮 + 拖拽内容', text: '垂直与横向区域均支持鼠标滚轮，以及按住左键拖拽内容滚动；横向区域滚轮自动映射为横向，带 data-wheel-skip 的区域（如表格冻结列）不映射。', code: 'drag · wheel' },
  { n: '04', title: '附加滚动按钮', text: '可添加方向按钮，点击按可视区 80% 平滑滚动；到达边缘时按钮自动隐藏。', code: 'buttons' },
]

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button onClick={() => set(!on)} className="flex items-center gap-2 rounded-full bg-surface-2 py-1 pr-3 pl-1 text-[12px] text-fg-2 transition-colors hover:text-fg">
      <span className={`relative h-4 w-7 rounded-full transition-colors duration-200 ${on ? 'bg-accent' : 'bg-surface-3'}`}>
        <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-all duration-200 ${on ? 'left-3.5' : 'left-0.5'}`} />
      </span>
      {label}
    </button>
  )
}

const hues = ['#8261FF', '#3D7BFF', '#FF5FA2', '#22C55E', '#F59E0B', '#06B6D4', '#A855F7', '#EF4444', '#14B8A6', '#6366F1']

export function Scrolling() {
  const compact = useCompact()
  const [bar, setBar] = useState(false)
  const [drag, setDrag] = useState(true)
  const [btns, setBtns] = useState(true)
  const [px, setPx] = useState(0)
  const [py, setPy] = useState(0)

  const props = { showScrollbar: bar, drag, buttons: btns }

  return (
    <div className="g-sec">
      <div className="g-row" style={nn(6, 12, compact)}>
        {rules.map((r) => (
          <div key={r.n} className="rounded-lg bg-surface p-4">
            <div className="flex items-center justify-between">
              <Tag tone="accent">规则 {r.n}</Tag>
              <Mono>{r.code}</Mono>
            </div>
            <div className="mt-3 text-[15px] font-semibold tracking-[-0.01em]">{r.title}</div>
            <p className="mt-1.5 text-[12.5px] leading-[1.55] text-fg-2">{r.text}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface px-4 py-3">
        <span className="mr-2 text-[11px] font-semibold tracking-[0.06em] text-fg-3 uppercase">演示参数</span>
        <Toggle on={bar} set={setBar} label="需要展示滚动条（悬停显示）" />
        <Toggle on={drag} set={setDrag} label="拖拽内容滚动" />
        <Toggle on={btns} set={setBtns} label="滚动按钮" />
      </div>

      <div className="g-row" style={nn(16, 24, compact)}>
        <Panel title="横向滚动 · 资源卡片" meta={<span className="num text-[12px]">{Math.round(px * 100)}%</span>} pad={false}>
          <ScrollArea axis="x" {...props} onScrollInfo={setPx} className="h-[236px]">
            <div className="flex w-max gap-3 p-4">
              {hues.map((c, i) => (
                <div key={c} className="w-[180px] shrink-0 overflow-hidden rounded-md bg-surface-2">
                  <div className="h-[120px]" style={{ background: `radial-gradient(80% 90% at 30% 20%, ${c}cc, transparent 70%), linear-gradient(135deg, ${c}33, var(--surface-3))` }} />
                  <div className="p-3">
                    <div className="text-[13px] font-semibold">UI Kit {String(i + 1).padStart(2, '0')}</div>
                    <div className="mt-0.5 text-[11.5px] text-fg-3">Figma · 120+ 屏</div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="h-0.5 bg-surface-3">
            <div className="h-full bg-accent transition-[width] duration-100" style={{ width: `${px * 100}%` }} />
          </div>
        </Panel>

        <Panel title="垂直滚动 · 动态" meta={<span className="num text-[12px]">{Math.round(py * 100)}%</span>} pad={false}>
          <ScrollArea axis="y" {...props} onScrollInfo={setPy} className="h-[238px]">
            <ul className="divide-y divide-line">
              {Array.from({ length: 16 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="size-7 shrink-0 rounded-full" style={{ background: hues[i % hues.length] }} />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium">用户 {i + 1} 购买了 Dashboard Kit</div>
                    <div className="text-[11px] text-fg-3">{i + 2} 分钟前</div>
                  </div>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </Panel>
      </div>

      <Panel title="用法">
        <pre className="mono overflow-x-auto text-[12px] leading-[1.7] text-fg-2">{`<ScrollArea axis="y">…</ScrollArea>                    // 规则 1 + 3：隐藏滚动条，滚轮 / 拖拽
<ScrollArea axis="x" showScrollbar>…</ScrollArea>     // 规则 2：悬停时显示滚动条
<ScrollArea axis="x" buttons step={0.8}>…</ScrollArea> // 规则 4：方向滚动按钮`}</pre>
      </Panel>
    </div>
  )
}
