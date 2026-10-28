import { useId } from 'react'

/** Aurora UI 设计系统标识：三条错落的极光光带（紫 → 青 → 蓝）。品牌资产，色值为标识专用。 */
export function AuroraLogo({ size = 32, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-sm ${className}`} style={{ width: size, height: size, background: 'radial-gradient(120% 90% at 50% 110%, #1b1440 0%, #0b0b1a 70%)' }} aria-label="Aurora UI">
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
        <defs>
          <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8261FF" stopOpacity="0" />
            <stop offset=".5" stopColor="#B49BFF" />
            <stop offset="1" stopColor="#8261FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2EE6C5" stopOpacity="0" />
            <stop offset=".5" stopColor="#2EE6C5" />
            <stop offset="1" stopColor="#3D7BFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-v`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
          <mask id={`${id}-m`}><rect width="32" height="32" fill={`url(#${id}-v)`} /></mask>
        </defs>
        <g mask={`url(#${id}-m)`} strokeLinecap="round" fill="none">
          <path d="M2 17 C8 9, 13 21, 19 13 S28 9, 31 12" stroke={`url(#${id}-a)`} strokeWidth="4" />
          <path d="M1 22 C7 15, 13 26, 20 18 S28 15, 31 18" stroke={`url(#${id}-b)`} strokeWidth="3" />
          <path d="M3 26 C9 21, 15 29, 22 23 S29 21, 31 23" stroke={`url(#${id}-a)`} strokeWidth="1.6" opacity=".7" />
        </g>
        <circle cx="24" cy="7" r=".8" fill="#fff" opacity=".8" />
        <circle cx="9" cy="6" r=".6" fill="#fff" opacity=".5" />
      </svg>
    </span>
  )
}

export default AuroraLogo
