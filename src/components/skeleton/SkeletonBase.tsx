import type { CSSProperties } from 'react'
import './skeleton.css'

/** 圆角令牌映射：严格对齐 Aurora Kit 圆角规范（xs=4, sm=8, md=12, lg=16, xl=20, full=胶囊） */
export type SkeletonRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full'

const RADIUS_CLASS: Record<SkeletonRadius, string> = {
  none: 'rounded-none',
  xs: 'rounded-xs',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  full: 'rounded-full',
}

const toCssSize = (v?: number | string) => (typeof v === 'number' ? `${v}px` : v)

export type SkeletonBlockProps = {
  width?: number | string
  height?: number | string
  borderRadius?: SkeletonRadius
  className?: string
  style?: CSSProperties
}

/**
 * 基础骨架块（原子组件 1）：
 * 接收 width、height、borderRadius，统一使用全局骨架屏颜色与流光动效。
 */
export function SkeletonBlock({
  width = '100%',
  height = 16,
  borderRadius = 'xs',
  className = '',
  style,
}: SkeletonBlockProps) {
  return (
    <div
      aria-hidden
      className={`skeleton sk-atom shrink-0 ${RADIUS_CLASS[borderRadius]} ${className}`}
      style={{ width: toCssSize(width), height: toCssSize(height), ...style }}
    />
  )
}

export type SkeletonTextProps = {
  /** 文本行数 */
  lines?: number
  /** 单行高度（默认 14px） */
  lineHeight?: number
  /** 行间距（默认 8px） */
  gap?: number
  /** 单行时的宽度，或多行时末行的宽度（默认多行末行 68%） */
  lastWidth?: number | string
  width?: number | string
  borderRadius?: SkeletonRadius
  className?: string
}

/**
 * 文本骨架块（原子组件 2）：
 * 接收行数 lines，自动按行高与间距排列多行 SkeletonBlock，多行时末行自动收窄以贴合真实段落视觉。
 */
export function SkeletonText({
  lines = 1,
  lineHeight = 14,
  gap = 8,
  lastWidth,
  width = '100%',
  borderRadius = 'xs',
  className = '',
}: SkeletonTextProps) {
  const count = Math.max(1, lines)
  if (count === 1) {
    return <SkeletonBlock width={lastWidth ?? width} height={lineHeight} borderRadius={borderRadius} className={className} />
  }
  return (
    <div aria-hidden className={`flex flex-col ${className}`} style={{ width: toCssSize(width), gap }}>
      {Array.from({ length: count }, (_, i) => {
        const isLast = i === count - 1
        const w = isLast ? (lastWidth ?? '68%') : '100%'
        return <SkeletonBlock key={i} width={w} height={lineHeight} borderRadius={borderRadius} />
      })}
    </div>
  )
}

export type SkeletonImageProps = {
  /** 宽高比例，如 16/9、4/3、9/16、1 或 '16 / 9' */
  ratio?: number | string
  width?: number | string
  height?: number | string
  borderRadius?: SkeletonRadius
  className?: string
}

/**
 * 图片 / 视频缩略图骨架块（原子组件 3）：
 * 接收比例 ratio，按原位宽高比撑开占位，避免图片或视频卡片加载后产生高度跳动。
 */
export function SkeletonImage({
  ratio = '16 / 9',
  width = '100%',
  height,
  borderRadius = 'md',
  className = '',
}: SkeletonImageProps) {
  const aspectRatio = typeof ratio === 'number' ? String(ratio) : ratio
  return (
    <SkeletonBlock
      width={width}
      height={height ?? 'auto'}
      borderRadius={borderRadius}
      className={className}
      style={height === undefined ? { aspectRatio } : undefined}
    />
  )
}
