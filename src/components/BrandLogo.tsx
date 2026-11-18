import logoOnDark from '@/assets/logo/logo-on-dark.png'
import logoOnLight from '@/assets/logo/logo-on-light.png'

export interface BrandLogoProps {
  /** 是否置于深色背景上（深色背景使用白字版，浅色背景使用深灰字版） */
  onDark?: boolean
  /** 渲染高度（像素），宽度按原图比例自适应 */
  height?: number
  className?: string
}

export default function BrandLogo({ onDark = true, height = 28, className = '' }: BrandLogoProps) {
  return (
    <img
      src={onDark ? logoOnDark : logoOnLight}
      alt="万象拓影 ToVid"
      style={{ height }}
      draggable={false}
      className={`block w-auto shrink-0 object-contain select-none ${className}`}
    />
  )
}
