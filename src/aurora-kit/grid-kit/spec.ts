// SaaS 栅格系统规则（纯逻辑，无 UI 依赖）
// W = 导航栏 + 2 × 内边距 + 24 × 列宽 + 23 × 槽宽；列宽由 CSS Grid minmax(0, 1fr) 自动分配

/** 列数 */
export const COLUMNS = 24
/** 槽宽 */
export const GUTTER = 16

/** 导航栏：展开 / 折叠 */
export const NAV_OPEN = 240
export const NAV_CLOSED = 64

/** 内容区内边距：≤ 1920 固定；流式容器 > 1920 时按视口递增，上限 PAD_MAX */
export const PAD_BASE = 24
export const PAD_STEP = 0.1
export const PAD_MAX = 120

/** 断点 */
export const BP_WIDE = 1920 // > 1920：容器方案生效
export const BP_COLLAPSE = 1366 // 1280 ~ 1365：导航栏默认折叠，展开为覆盖式
export const BP_MIN = 1280 // < 1280：导航栏锁定折叠；同时为页面最小宽度，更窄时横向滚动

/** 限宽容器：> 1920 时内容框锁定为 1920 视口下的内容区宽度（1920 − 240 = 1680），居中 */
export const FRAME_MAX = BP_WIDE - NAV_OPEN

export type Container = "fluid" | "constrained"
/**
 * wide：≥ 1366 推挤式，默认展开（1366 ~ 1920 可收起；> 1920 常驻展开，无收起操作，见 GridLayout pinned）；
 * mid：1280 ~ 1365 默认收起，可展开为覆盖式浮层；locked：< 1280 禁止展开
 */
export type NavMode = "wide" | "mid" | "locked"

export type Grid = {
  /** 页面宽度（不低于 BP_MIN，整像素） */
  W: number
  mode: NavMode
  /** 参与布局的导航栏宽度（覆盖式展开不占位） */
  NAV: number
  /** 导航栏可见宽度 */
  navShown: number
  overlay: boolean
  /** 内容区宽度 = W − NAV */
  CONTENT: number
  /** 内容框宽度：流式 = CONTENT；限宽 > 1920 时 ≤ FRAME_MAX */
  FRAME: number
  /** 限宽容器单侧留白 */
  SIDE: number
  PAD: number
  /** 栅格可用宽度 = FRAME − 2 × PAD */
  USABLE: number
  /** 列宽 */
  C: number
}

export const navModeOf = (W: number): NavMode =>
  W >= BP_COLLAPSE ? "wide" : W >= BP_MIN ? "mid" : "locked"

/**
 * @param viewport 视口宽度（可为小数，内部向下取整，避免溢出产生横向滚动条）
 * @param open 导航栏是否展开（locked 区间忽略）
 */
export function resolveGrid(
  viewport: number,
  container: Container,
  open: boolean,
  /** 完全隐藏导航栏（如全屏编辑器） */
  hidden = false,
): Grid {
  const W = Math.max(BP_MIN, Math.floor(viewport))
  // 区间按真实视口判断（W 已被钳制到最小宽度 1280，不能用于判断 < 1280）
  const mode = navModeOf(Math.floor(viewport))
  const expanded = open && mode !== "locked"
  const NAV = hidden ? 0 : expanded && mode === "wide" ? NAV_OPEN : NAV_CLOSED
  const CONTENT = W - NAV
  const wide = W > BP_WIDE

  // 内边距取整到整像素：小数会让 Grid 轨道累加溢出几分之一像素
  const PAD =
    container === "fluid" && wide
      ? Math.min(Math.round(PAD_BASE + (W - BP_WIDE) * PAD_STEP), PAD_MAX)
      : PAD_BASE
  const FRAME =
    container === "constrained" && wide ? Math.min(CONTENT, FRAME_MAX) : CONTENT
  const USABLE = FRAME - 2 * PAD

  return {
    W,
    mode,
    NAV,
    navShown: hidden ? 0 : expanded ? NAV_OPEN : NAV_CLOSED,
    overlay: !hidden && expanded && mode === "mid",
    CONTENT,
    FRAME,
    SIDE: (CONTENT - FRAME) / 2,
    PAD,
    USABLE,
    C: (USABLE - (COLUMNS - 1) * GUTTER) / COLUMNS,
  }
}

/** 内容密度：可用宽度低于该值时视为紧凑，业务模块应降列 */
export const DENSITY_COMPACT = 1300
export type Density = "compact" | "regular"
export const densityOf = (USABLE: number): Density => (USABLE < DENSITY_COMPACT ? "compact" : "regular")

/** 栅格容器样式：内容与叠加层共用 */
export const gridStyle = (PAD: number) => ({
  display: "grid",
  paddingInline: PAD,
  columnGap: GUTTER,
  rowGap: GUTTER,
  gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))`,
})
