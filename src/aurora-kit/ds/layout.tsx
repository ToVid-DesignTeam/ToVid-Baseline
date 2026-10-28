import { Children, createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useGrid, type Container } from '../grid-kit'

export { Span, useGrid } from '../grid-kit'

/** true when grid-kit reports compact density (USABLE < 1300) */
export const useCompact = () => useGrid().density === 'compact'

/** Span every child of a .g-row by n columns; compact value applies when density is compact */
export const nn = (regular: number, compact: number, isCompact: boolean) => ({ ['--n' as string]: isCompact ? compact : regular }) as CSSProperties

/** Equal-width nested grid (inside a panel) that obeys density column drops */
export const cols = (regular: number, compact: number, isCompact: boolean): CSSProperties => ({
  display: 'grid',
  gap: 16,
  gridTemplateColumns: `repeat(${isCompact ? compact : regular}, minmax(0, 1fr))`,
})

/** Width of an n-column span for the current grid: n × C + (n − 1) × 16 */
export const spanPx = (n: number, C: number) => n * C + (n - 1) * 16

type Shell = { showGrid: boolean; setShowGrid: (v: boolean) => void; container: Container; setContainer: (c: Container) => void }
export const ShellCtx = createContext<Shell>({ showGrid: false, setShowGrid: () => {}, container: 'fluid', setContainer: () => {} })
export const useShell = () => useContext(ShellCtx)

/**
 * 自适应卡片网格：不受 24 列栅格约束，按容器宽度自动决定列数（每列 ≥ min，最多 max 列，间距 gap）。
 * 例：min 232 / max 5 → 1440 宽导航展开（内容 1152）4 列，导航收起（内容 1328）5 列。
 * rows：只显示前 N 行。
 * fill：按容器剩余高度自动决定行数（容器需有确定高度，如 flex-1 / 1fr 且 min-h-0），
 *   渲染“完整行 + 1 行”，超出部分裁切并用 mask-image 自底向上 fade px 渐隐；不产生滚动。
 *   onClip：是否有卡片因高度不足被隐藏（可据此显示“查看全部”等入口）。
 *   容器四周预留 8px，保证卡片悬浮背景（外扩 8px）不被裁切。
 */
export function AutoGrid({ children, min = 232, max = 5, gap = 16, rows, fill, fade = 96, onClip, className = '' }: { children: ReactNode; min?: number; max?: number; gap?: number; rows?: number; fill?: boolean; fade?: number; onClip?: (clipped: boolean) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(max)
  const [box, setBox] = useState({ h: 0, row: 0 })
  useEffect(() => {
    const el = ref.current!
    const measure = () => {
      const w = grid.current!.clientWidth
      setN(Math.max(1, Math.min(max, Math.floor((w + gap) / (min + gap)))))
      const first = grid.current!.firstElementChild as HTMLElement | null
      if (first) {
        const cs = getComputedStyle(first)
        setBox({ h: grid.current!.clientHeight, row: first.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom) })
      } else setBox((b) => ({ ...b, h: grid.current!.clientHeight }))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (grid.current?.firstElementChild) ro.observe(grid.current.firstElementChild)
    measure()
    return () => ro.disconnect()
  }, [min, max, gap, fill])
  const items = Children.toArray(children)
  const full = fill && box.row ? Math.max(0, Math.floor((box.h + gap) / (box.row + gap))) : 0
  const limit = fill ? (box.row ? (full + 1) * n : n) : rows ? rows * n : items.length
  const shown = items.slice(0, limit)
  const clipped = fill && box.row > 0 && items.length > full * n
  useEffect(() => onClip?.(!!clipped), [clipped, onClip])
  const mask = clipped ? `linear-gradient(to bottom, #000 calc(100% - ${fade}px), transparent)` : undefined
  if (!fill)
    return (
      <div ref={ref} className={className}>
        <div ref={grid} className="grid" style={{ gap, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {shown}
        </div>
      </div>
    )
  return (
    <div ref={ref} className={`-m-2 min-h-0 overflow-hidden p-2 ${className}`} style={{ WebkitMaskImage: mask, maskImage: mask }}>
      <div ref={grid} className="grid h-full content-start" style={{ gap, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {shown}
      </div>
    </div>
  )
}

/**
 * 瀑布流：列数规则同 AutoGrid（每列 ≥ min，最多 max 列；1440 宽导航展开 4 列、收起 5 列），
 * 按 ratio（宽 / 高）+ extra（卡片非图片部分高度估算）估算高度，依次放入当前最矮的一列；各列独立堆叠，卡片不做水平对齐。
 * 追加条目时已有条目的位置保持不变（贪心放置只依赖前序条目），适合分批懒加载。
 */
export function MasonryGrid<T>({ items, ratio, render, keyOf, min = 232, max = 5, gap = 16, extra = 0, className = '' }: { items: T[]; ratio: (it: T) => number; render: (it: T) => ReactNode; keyOf: (it: T) => string; min?: number; max?: number; gap?: number; extra?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const n = Math.max(1, Math.min(max, Math.floor((w + gap) / (min + gap))))
  const colW = w ? (w - gap * (n - 1)) / n : min
  const cols: T[][] = Array.from({ length: n }, () => [])
  const hs = new Array(n).fill(0)
  for (const it of items) {
    const k = hs.indexOf(Math.min(...hs))
    cols[k].push(it)
    hs[k] += colW / ratio(it) + extra + gap
  }
  return (
    <div ref={ref} className={`flex items-start ${className}`} style={{ gap }}>
      {cols.map((c, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col" style={{ gap }}>
          {c.map((it) => (
            <div key={keyOf(it)}>{render(it)}</div>
          ))}
        </div>
      ))}
    </div>
  )
}
