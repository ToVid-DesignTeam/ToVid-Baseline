import { useEffect, useState } from 'react'

export interface Viewport {
  /** 当前窗口宽度 */
  width: number
  /** 移动端原生重排（覆盖 390px 移动设备与窄屏视口） */
  mobile: boolean
  /** 宽屏桌面端（覆盖 1440px 标准桌面视口） */
  wide: boolean
}

const measure = (w: number): Viewport => ({
  width: w,
  mobile: w < 860,
  wide: w >= 1160,
})

/** 落地页为独立全屏路由（不在 GridLayout 内），通过窗口尺寸计算桌面端 1440px 与移动端 390px 布局切换 */
export function useViewport(): Viewport {
  const [vp, setVp] = useState<Viewport>(() => measure(window.innerWidth))
  useEffect(() => {
    const onResize = () => {
      const next = measure(window.innerWidth)
      setVp((prev) => (prev.mobile === next.mobile && prev.wide === next.wide ? prev : next))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return vp
}
