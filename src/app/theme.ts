import { useSyncExternalStore } from 'react'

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
