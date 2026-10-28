/**
 * 万象画布 · 节点类型图标（文本 / 图片 / 视频 / 音频 / 脚本 / 数字人）
 * 统一风格：24 画板、圆角线性描边 + 四角星 AI 标记；图片 / 视频 / 数字人共用右上角缺口的圆角画框。
 * 接口与 Aurora Kit 图标一致（size / strokeWidth / className / style），颜色跟随 currentColor。
 */
import type { ReactNode } from 'react'
import type { IconProps, LucideIcon } from '@/aurora-kit'

/** 四角星（内凹），(cx, cy) 为中心，r 为半径 */
const star = (cx: number, cy: number, r: number) => `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`
const Spark = ({ cx, cy, r = 3.2 }: { cx: number; cy: number; r?: number }) => <path d={star(cx, cy, r)} fill="currentColor" />
/** 右上角留出星标位置的圆角画框 + 星标 */
const FRAME_STAR = (
  <>
    <path d="M12.5 3.5H7.5a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4V11.5" />
    <Spark cx={18.2} cy={5.8} />
  </>
)

function make(iconName: string, body: ReactNode): LucideIcon {
  return Object.assign(
    ({ size = 24, strokeWidth = 1.8, className = '', variant: _v, absoluteStrokeWidth: _a, ...rest }: IconProps) => (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden={rest['aria-label'] ? undefined : true} className={`ak-icon ak-icon-${iconName} ${className}`} {...rest}>
        {body}
      </svg>
    ),
    { iconName, category: '万象画布', solid: false },
  ) as LucideIcon
}

/** 文本：圆角方框 + 两行文字 */
export const NodeText = make(
  'node-text',
  <>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="M8.5 10h7M9.5 14h5" />
  </>,
)

/** 图片：画框 + 山形 + 星标 */
export const NodeImage = make(
  'node-image',
  <>
    {FRAME_STAR}
    <path d="M3.7 16.2l3.8-3.8a1.6 1.6 0 0 1 2.2 0l4.6 4.6M13 15.6l1.4-1.4a1.6 1.6 0 0 1 2.2 0l3.7 3.7" />
    <circle cx="9" cy="8.5" r="1.2" />
  </>,
)

/** 视频：画框 + 播放 + 星标 */
export const NodeVideo = make(
  'node-video',
  <>
    {FRAME_STAR}
    <path d="M10 9.4v5.2a.7.7 0 0 0 1.05.6l4.1-2.6a.7.7 0 0 0 0-1.2l-4.1-2.6A.7.7 0 0 0 10 9.4z" />
  </>,
)

/** 音频：声波竖条 + 右下星标 */
export const NodeAudio = make(
  'node-audio',
  <>
    <path d="M4 10v4M8 5v14M12 8.5v7M16 4v9" />
    <Spark cx={18.4} cy={18.4} />
  </>,
)

/** 脚本：卷轴 + 左上星标 */
export const NodeScript = make(
  'node-script',
  <>
    <path d="M10 3.5h7a2 2 0 0 1 2 2v12" />
    <path d="M6.5 10.5v8a2 2 0 0 0 4 0v-.5a.5.5 0 0 1 .5-.5h8.5a.5.5 0 0 1 .5.5v.5a2 2 0 0 1-2 2h-9.5" />
    <path d="M11.5 9h4M11.5 13h4" />
    <Spark cx={5.4} cy={5.4} />
  </>,
)

/** 数字人（附件中无此图标，按同一风格补充）：画框 + 人像 + 星标 */
export const NodeAvatar = make(
  'node-avatar',
  <>
    {FRAME_STAR}
    <circle cx="12" cy="10.5" r="2.8" />
    <path d="M7.4 20.4a4.6 4.6 0 0 1 9.2 0" />
  </>,
)
