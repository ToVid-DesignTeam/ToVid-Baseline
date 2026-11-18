import type { HTMLAttributes, ReactNode } from 'react'
import { GlowLayers } from '@/aurora-kit'

export type AuroraCardVariant = 'pink-violet' | 'violet-blue' | 'blue-violet' | 'center-aurora'

const WASH: Record<AuroraCardVariant, string> = {
  'pink-violet': [
    'radial-gradient(56% 110% at 0% 0%, color-mix(in srgb, var(--pink) 28%, transparent) 0%, color-mix(in srgb, var(--accent) 22%, transparent) 38%, color-mix(in srgb, var(--blue) 10%, transparent) 70%, transparent 100%)',
    'radial-gradient(46% 90% at 92% 72%, color-mix(in srgb, var(--blue) 18%, transparent) 0%, color-mix(in srgb, var(--accent) 10%, transparent) 50%, transparent 100%)',
  ].join(','),
  'violet-blue': [
    'radial-gradient(58% 105% at 100% 0%, color-mix(in srgb, var(--accent) 26%, transparent) 0%, color-mix(in srgb, var(--blue) 18%, transparent) 44%, transparent 80%)',
    'radial-gradient(45% 85% at 8% 92%, color-mix(in srgb, var(--pink) 12%, transparent) 0%, transparent 72%)',
  ].join(','),
  'blue-violet':
    'radial-gradient(64% 100% at 0% 0%, color-mix(in srgb, var(--blue) 22%, transparent) 0%, color-mix(in srgb, var(--accent) 16%, transparent) 44%, transparent 78%)',
  'center-aurora':
    'radial-gradient(68% 98% at 50% 0%, color-mix(in srgb, var(--accent) 30%, transparent) 0%, color-mix(in srgb, var(--blue) 18%, transparent) 44%, color-mix(in srgb, var(--pink) 12%, transparent) 70%, transparent 100%)',
}

const DOT_MASK: Record<AuroraCardVariant, string> = {
  'pink-violet': 'radial-gradient(54% 95% at 0% 0%, black 0%, transparent 74%)',
  'violet-blue': 'radial-gradient(52% 90% at 100% 0%, black 0%, transparent 72%)',
  'blue-violet': 'radial-gradient(52% 88% at 0% 0%, black 0%, transparent 70%)',
  'center-aurora': 'radial-gradient(62% 90% at 50% 0%, black 0%, transparent 74%)',
}

const RIM: Record<AuroraCardVariant, string> = {
  'pink-violet':
    'linear-gradient(135deg, color-mix(in srgb, var(--pink) 72%, white) 0%, color-mix(in srgb, var(--accent-hover) 56%, transparent) 24%, var(--line-2) 56%, color-mix(in srgb, var(--blue) 36%, var(--line)) 100%)',
  'violet-blue':
    'linear-gradient(225deg, color-mix(in srgb, var(--accent-hover) 76%, white) 0%, color-mix(in srgb, var(--blue) 50%, transparent) 26%, var(--line-2) 58%, var(--line) 100%)',
  'blue-violet':
    'linear-gradient(135deg, color-mix(in srgb, var(--blue) 70%, white) 0%, color-mix(in srgb, var(--accent) 48%, transparent) 26%, var(--line-2) 58%, var(--line) 100%)',
  'center-aurora':
    'linear-gradient(180deg, color-mix(in srgb, var(--accent-hover) 74%, white) 0%, color-mix(in srgb, var(--blue) 40%, var(--line-2)) 36%, var(--line) 100%)',
}

export interface AuroraCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AuroraCardVariant
  radius?: 'lg' | 'xl'
  /** 是否接入外层 GlowGrid 指针联动流光 */
  glow?: boolean
  /** 是否展示角落微点阵肌理 */
  dots?: boolean
  children: ReactNode
}

/**
 * 落地页统一渐变高光卡片（参考 AgentQL 视觉风格，全量采用 Aurora Kit 规范色令牌）：
 * 1. 半透明磨砂表面（适配深色 / 浅色双主题，与连续渐变页面底色自然融合）
 * 2. 角落品牌色柔和径向光晕（--pink / --accent / --blue）
 * 3. 角落微点阵肌理（.dot-grid 局部渐隐遮罩）
 * 4. 1px 渐变玻璃高光描边环（受光角最亮，向四周平滑衰减为细描边）
 */
export default function AuroraCard({
  variant = 'blue-violet',
  radius = 'xl',
  glow = false,
  dots = true,
  className = '',
  children,
  ...rest
}: AuroraCardProps) {
  const rCls = radius === 'xl' ? 'rounded-xl' : 'rounded-lg'
  const mask = DOT_MASK[variant]

  return (
    <div
      data-glow={glow ? '' : undefined}
      className={`group/t relative isolate overflow-hidden bg-surface/85 shadow-[var(--shadow-3)] backdrop-blur-md ${rCls} ${className}`}
      {...rest}
    >
      {/* 角落品牌规范色柔和渐变光晕 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{ backgroundImage: WASH[variant] }}
      />

      {/* 角落微点阵肌理 */}
      {dots && (
        <div
          aria-hidden
          className="dot-grid pointer-events-none absolute inset-0 -z-10 opacity-65"
          style={{ WebkitMaskImage: mask, maskImage: mask }}
        />
      )}

      {/* 1px 渐变高光描边环 */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-20 ${rCls}`}
        style={{
          padding: 1,
          background: RIM[variant],
          WebkitMask: 'linear-gradient(black 0 0) content-box, linear-gradient(black 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />

      {glow && <GlowLayers />}

      {children}
    </div>
  )
}
