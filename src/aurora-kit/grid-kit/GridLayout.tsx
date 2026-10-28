import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import {
  BP_MIN,
  BP_WIDE,
  NAV_OPEN,
  COLUMNS,
  densityOf,
  gridStyle,
  navModeOf,
  resolveGrid,
  type Container,
  type Density,
  type Grid,
  type NavMode,
} from "./spec"

export type GridState = Grid & {
  container: Container
  density: Density
  /** 导航栏是否处于展开状态（以可见宽度为准） */
  navOpen: boolean
  /** 是否允许切换（< 1280 锁定折叠；> 1920 常驻展开） */
  canToggle: boolean
  toggleNav: () => void
  setNavOpen: (open: boolean) => void
}

const Ctx = createContext<GridState | null>(null)

/** 在 GridLayout 内读取当前栅格数值（列宽、密度、导航状态等） */
export function useGrid() {
  const g = useContext(Ctx)
  if (!g) throw new Error("useGrid 必须在 <GridLayout> 内使用")
  return g
}

type Props = {
  /** 页面容器类型：看板类 fluid，表单 / 详情 / 文档类 constrained */
  container: Container
  /** 导航栏内容；容器宽度由 GridLayout 控制，内部按 g.navOpen 渲染展开或折叠形态 */
  nav: (g: GridState) => ReactNode
  /** 页面内容：直接作为 24 列栅格的子项，用 <Span n> 排布 */
  children: ReactNode
  /** 开发期显示栅格叠加层 */
  showGrid?: boolean
  navStyle?: CSSProperties
  /** 完全隐藏导航栏（宽度 0，内容区占满） */
  hideNav?: boolean
}

/**
 * 应用外框：左侧导航 + 内容区 + 24 列栅格。
 * 页面最小宽度 1280，更窄时由本组件外层横向滚动。
 */
export default function GridLayout({ container, nav, children, showGrid = false, navStyle, hideNav = false }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState(() => (typeof window === "undefined" ? 1440 : window.innerWidth))

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setViewport(e.contentRect.width))
    if (wrap.current) ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  const vw = Math.floor(viewport)
  const mode: NavMode = navModeOf(vw)
  // > 1920：导航常驻展开，取消收起操作
  const pinned = vw > BP_WIDE
  const [open, setOpen] = useState(mode === "wide")
  // 进入新区间时重置：≥ 1366 默认展开，1280 ~ 1365 默认收起，< 1280 锁定收起
  useEffect(() => setOpen(mode === "wide"), [mode])

  const canToggle = mode !== "locked" && !pinned
  const grid = resolveGrid(viewport, container, pinned || open, hideNav)
  const g: GridState = {
    ...grid,
    container,
    density: densityOf(grid.USABLE),
    navOpen: grid.navShown === NAV_OPEN,
    canToggle,
    toggleNav: () => canToggle && setOpen((v) => !v),
    setNavOpen: (v) => canToggle && setOpen(v),
  }

  return (
    <Ctx.Provider value={g}>
      <div ref={wrap} style={{ height: "100vh", width: "100%", overflowX: "auto", overflowY: "hidden" }}>
        <div style={{ position: "relative", display: "flex", height: "100%", minWidth: BP_MIN }}>
          {/* 导航占位：覆盖式展开时不占位 */}
          <div style={{ width: grid.NAV, flexShrink: 0, transition: "width .3s cubic-bezier(0.25, 0.8, 0.25, 1)" }} />
          <nav
            style={{
              position: "absolute",
              insetBlock: 0,
              left: 0,
              // 覆盖式展开（1280–1365）时层级需高于内容区吸顶顶栏 / 悬浮栏（z 30）与浮层（z 40）；
              // 收起时延迟 .3s 再降回 20，避免收起动画过程中被顶栏遮挡。其他区间始终为 20
              zIndex: grid.overlay ? 50 : 20,
              width: grid.navShown,
              overflow: "hidden",
              transition: `width .3s cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow .3s, z-index 0s ${grid.overlay ? "0s" : ".3s"}`,
              boxShadow: grid.overlay ? "12px 0 40px -8px rgba(0,0,0,.35)" : undefined,
              ...navStyle,
            }}
          >
            {nav(g)}
          </nav>
          {grid.overlay && (
            <div
              onClick={() => setOpen(false)}
              style={{ position: "absolute", inset: 0, zIndex: 45, background: "rgba(0,0,0,.45)", backdropFilter: "blur(2px)" }}
            />
          )}

          {/* 内容区：overflow-x: clip 兜底亚像素溢出 */}
          <div style={{ position: "relative", flex: 1, minWidth: 0, height: "100%", overflowX: "clip" }}>
            <div style={{ position: "absolute", inset: 0, overflowY: "auto" }}>
              <div
                style={{
                  position: "relative",
                  minHeight: "100%",
                  marginInline: "auto",
                  maxWidth: grid.SIDE > 0 ? grid.FRAME : undefined,
                }}
              >
                {showGrid && <GridOverlay PAD={grid.PAD} />}
                <div style={{ position: "relative", ...gridStyle(grid.PAD) }}>{children}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Ctx.Provider>
  )
}

function GridOverlay({ PAD }: { PAD: number }) {
  return (
    <div style={{ pointerEvents: "none", position: "absolute", inset: 0, zIndex: 50, ...gridStyle(PAD) }}>
      {Array.from({ length: COLUMNS }).map((_, i) => (
        <div key={i} style={{ background: "rgba(130,97,255,.10)", boxShadow: "inset 1px 0 0 rgba(130,97,255,.35), inset -1px 0 0 rgba(130,97,255,.35)" }} />
      ))}
    </div>
  )
}

/** 栅格单元：跨 n 列（1–24），可选跨行 */
export function Span({
  n,
  rows,
  className,
  style,
  children,
}: {
  n: number
  rows?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <div
      className={className}
      style={{ minWidth: 0, gridColumn: `span ${n} / span ${n}`, gridRow: rows ? `span ${rows}` : undefined, ...style }}
    >
      {children}
    </div>
  )
}
