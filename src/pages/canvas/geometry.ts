import type { CNode } from './types'

/* ================= 画布专属规格 ================= */
export const GRID = 20 // 网格间距，与 4px 间距体系对齐
export const NODE_W = 320 // 节点宽度：卡片标准宽度范围
export const HEAD_H = 40 // 信息栏高度
export const BODY_PAD = 12 // 组件内边距
export const NODE_MAX_BODY = 360 // 内容区最大高度，超出内部滚动
export const EST_H = 220
export const PANEL_W = 800 // 悬浮 AI 对话框宽度（居中悬浮在节点下方）
export const PANEL_GAP = 12 // 对话框与节点间距 // 未测量时的估算高度
export const BAR_GAP = 16 // 顶部悬浮操作栏与节点间距
export const EXTRACT_W = 560 // 「提取动作」操作框宽度

export const PLUS_OFF = 28 // 加号连接桩中心距卡片边缘
export const PLUS_ZONE = { w: 56, h: 96 } // 加号吸附范围（卡片外侧）

/* 画面类内容（图片 / 视频 / 数字人）：节点尺寸随内容比例变化，内容与卡片四边保持同样的 BODY_PAD 边距 */
const NODE_BORDER = 1 // 卡片描边（border-box 计入宽度）
const MEDIA_INSET = (BODY_PAD + NODE_BORDER) * 2
const MEDIA_MAX_W = NODE_W - MEDIA_INSET // 横图 / 方图：沿用标准节点宽度
const MEDIA_MIN_W = 216 // 竖图最窄：保证信息栏名称与规格可读
const MEDIA_MAX_H = 400 // 竖图最高：超出比例的极端内容按此高度裁切
/** 画面内容的显示尺寸；无画面内容时返回 null */
export function mediaBox(n: CNode): { w: number; h: number } | null {
  const c = n.content ?? n.extract?.src // 待提取节点按原视频比例占位，提取完成后尺寸不跳动
  if (!c || (c.kind !== 'image' && c.kind !== 'video') || !c.w || !c.h) return null
  const r = c.w / c.h
  const w = Math.round(Math.max(MEDIA_MIN_W, Math.min(MEDIA_MAX_W, MEDIA_MAX_H * r)))
  return { w, h: Math.round(Math.min(MEDIA_MAX_H, w / r)) }
}
/** 节点宽度：画面内容按比例收窄，其余为标准宽度 */
export const nodeW = (n: CNode) => {
  const m = mediaBox(n)
  return m ? m.w + MEDIA_INSET : NODE_W
}
/** 连接桩：始终位于卡片左 / 右边缘的垂直中点（h 为节点实测高度） */
export function portPos(n: CNode, side: 'in' | 'out', h: number) {
  return { x: side === 'in' ? n.x : n.x + nodeW(n), y: n.y + (n.collapsed ? HEAD_H : h) / 2 }
}
type P = { x: number; y: number }
const ctrl = (a: P, b: P) => Math.max(60, Math.abs(b.x - a.x) * 0.5)
/** 贝塞尔连线：水平切线出入，平滑无直角 */
export const bezier = (a: P, b: P) => {
  const dx = ctrl(a, b)
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`
}
/** 曲线中点（t = 0.5） */
export const bezierMid = (a: P, b: P) => {
  const dx = ctrl(a, b)
  return { x: (a.x + 3 * (a.x + dx) + 3 * (b.x - dx) + b.x) / 8, y: (a.y + b.y) / 2 }
}
export const snap = (v: number) => Math.round(v / GRID) * GRID
