import { useEffect, useRef, useState, type ComponentType } from 'react'
import './skeleton.css'

/** 防闪烁阈值：加载耗时 < 200ms 时强制不展示骨架屏，直接展示真实页面 */
const ANTI_FLICKER_MS = 200
/** 骨架屏一旦展示后的最短停留时间，防止刚出现即消失造成视觉闪烁 */
const MIN_SHOW_MS = 360
/** 骨架屏淡出动画时长（与 skeleton.css 中 .sk-stage-exit 保持一致） */
const EXIT_MS = 240

type Phase = 'ready' | 'waiting' | 'showing' | 'exiting'

/**
 * 路由级全局骨架屏拦截器（仅包裹右侧主内容区 Main Content）：
 * - 左侧全局导航栏（AppNav / UserAvatar）与顶部状态横幅保持常驻，不参与骨架渲染；
 * - 仅在一级路由（routeId）切换且处于一级入口页面（!hasSub）时拦截加载过程；
 * - 200ms 防闪烁延迟定时器：若 load() 在 200ms 内完成，清除定时器直接显示真实页面；
 * - 若耗时 >= 200ms，渲染当前路由专属的 1:1 结构骨架屏，加载完成后原位平滑淡出骨架屏并淡入真实页面，不发生布局跳动。
 */
export default function RouteSkeletonBoundary({
  routeId,
  hasSub,
  Page,
  Skeleton,
  load,
}: {
  routeId: string
  hasSub: boolean
  Page: ComponentType
  Skeleton?: ComponentType
  load?: () => Promise<unknown>
}) {
  const [trackedRoute, setTrackedRoute] = useState(routeId)
  const [phase, setPhase] = useState<Phase>('ready')
  const shownAt = useRef(0)

  // 路由切换的同一帧同步进入拦截态，防止真实页面在 useEffect 执行前闪出一帧
  if (trackedRoute !== routeId) {
    setTrackedRoute(routeId)
    setPhase(!hasSub && Skeleton && load ? 'waiting' : 'ready')
  }

  useEffect(() => {
    if (hasSub || !Skeleton || !load || phase === 'ready') {
      return
    }
    if (phase !== 'waiting') {
      return
    }

    let cancelled = false
    let delayTimer: ReturnType<typeof setTimeout> | undefined
    let minTimer: ReturnType<typeof setTimeout> | undefined
    let exitTimer: ReturnType<typeof setTimeout> | undefined
    let isShowing = false

    // 200ms 防闪烁定时器：耗时 < 200ms 完成则直接进入 ready，强制不展示骨架屏
    delayTimer = setTimeout(() => {
      if (cancelled) return
      isShowing = true
      shownAt.current = performance.now()
      setPhase('showing')
    }, ANTI_FLICKER_MS)

    load().then(() => {
      if (cancelled) return
      clearTimeout(delayTimer)
      if (!isShowing) {
        // 耗时 < 200ms：直接展示真实页面，避免骨架屏一闪而过
        setPhase('ready')
        return
      }
      const elapsed = performance.now() - shownAt.current
      const wait = Math.max(0, MIN_SHOW_MS - elapsed)
      minTimer = setTimeout(() => {
        if (cancelled) return
        setPhase('exiting')
        exitTimer = setTimeout(() => {
          if (!cancelled) setPhase('ready')
        }, EXIT_MS)
      }, wait)
    })

    return () => {
      cancelled = true
      clearTimeout(delayTimer)
      clearTimeout(minTimer)
      clearTimeout(exitTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackedRoute, hasSub, Skeleton, load])

  useEffect(() => {
    if (hasSub && phase !== 'ready') {
      setPhase('ready')
    }
  }, [hasSub, phase])

  const showSk = (phase === 'showing' || phase === 'exiting') && !!Skeleton
  const hidePage = phase === 'waiting' || phase === 'showing'

  return (
    <div className="grid min-w-0" style={{ gridColumn: '1 / -1' }}>
      {showSk && Skeleton && (
        <div className={`col-start-1 row-start-1 min-w-0 ${phase === 'exiting' ? 'sk-stage-exit' : 'sk-stage-enter'}`}>
          <Skeleton />
        </div>
      )}
      <div
        aria-hidden={hidePage || undefined}
        className={`col-start-1 row-start-1 min-w-0 ${
          hidePage ? 'pointer-events-none invisible h-0 overflow-hidden opacity-0' : phase === 'exiting' ? 'sk-stage-enter' : ''
        }`}
      >
        <Page />
      </div>
    </div>
  )
}
