import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
const subs = new Set<() => void>()
const read = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  subs.forEach((f) => f())
}

/** 全局主题：切换后所有订阅组件同步刷新 */
export function useTheme() {
  return useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), read)
}

/**
 * 页面期间锁定深色主题（如登录页、企业驾驶舱）：首帧绘制前生效，避免浅色闪烁；
 * toast 等挂在 body 上的浮层同样为深色，离开页面时恢复用户原先的主题。
 */
export function useDarkOnly() {
  const prev = useRef<Theme>(read())
  useLayoutEffect(() => {
    const keep = prev.current
    setTheme('dark')
    return () => setTheme(keep)
  }, [])
}
