import { useEffect, useState, useSyncExternalStore } from 'react'

// 北京时间，1 月 15 日全天可参加。顶部通知与会员页共用活动状态。
const START = Date.parse('2026-12-24T00:00:00+08:00')
const END = Date.parse('2027-01-16T00:00:00+08:00')
export const FESTIVAL_PERCENT = { month: 0, quarter: 15, year: 25 }

// Make 的预览部署用 `vite build --mode development`，此时 DEV 仍为 false。
const canPreview = import.meta.env.DEV || import.meta.env.MODE === 'development'

// 演示站的专用预览链接：只影响带参数的页面，不改变普通访客的活动日期。
const hasDemoPreviewLink = typeof window !== 'undefined' &&
  window.location.hostname === 'robust-appeal-70840968.figma.site' &&
  new URLSearchParams(window.location.search).get('festivalPreview') === '1'

function readPreview() {
  if (!canPreview) return false
  try {
    return sessionStorage.getItem('recharge.festivalPreview') !== 'off'
  } catch {
    return true
  }
}

let preview = readPreview()
const listeners = new Set<() => void>()
let timer: number

function status() {
  const now = Date.now()
  if (now >= END) return 'ended'
  if (canPreview && !preview) return 'off'
  return now < START ? 'upcoming' : 'live'
}

function isActive(phase: ReturnType<typeof status>) {
  return phase === 'live' || ((canPreview || hasDemoPreviewLink) && phase === 'upcoming')
}

// 演示账户按用户和活动去重；预览不占用正式活动的首登机会。
const seen = new Set<string>()
export function takeFestivalOnLogin(userId: string) {
  const phase = status()
  if (!isActive(phase)) return false
  const key = `recharge.festivalShown:${START}:${phase}:${userId}`
  if (seen.has(key)) return false
  seen.add(key)
  try {
    if (localStorage.getItem(key)) return false
    localStorage.setItem(key, '1')
  } catch {
    // 存储不可用时，当前页面内仍只展示一次。
  }
  return true
}

function schedule() {
  const now = Date.now()
  if (now >= END) return
  const deadline = now < START ? START : END
  // 分段等待，避免较长的预热期超出浏览器定时器上限。
  timer = window.setTimeout(() => {
    listeners.forEach(notify => notify())
    schedule()
  }, Math.min(deadline - now, 864e5))
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  if (listeners.size === 1) schedule()
  return () => {
    listeners.delete(notify)
    if (!listeners.size) window.clearTimeout(timer)
  }
}

function togglePreview() {
  preview = !preview
  try {
    sessionStorage.setItem('recharge.festivalPreview', preview ? 'on' : 'off')
  } catch {
    // 禁用存储时仍可在当前页面切换。
  }
  listeners.forEach(notify => notify())
}

export function useFestivalStatus() {
  const phase = useSyncExternalStore(subscribe, status)
  const upcoming = phase === 'upcoming'
  return {
    active: isActive(phase),
    upcoming,
    toggle: canPreview && phase !== 'ended' ? togglePreview : undefined,
  }
}

/** 对齐整秒，让同屏的两处倒计时同时跳动。 */
export function useFestivalCountdown(upcoming: boolean) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    let tick: number
    function sync() {
      const time = Date.now()
      setNow(time)
      tick = window.setTimeout(sync, 1000 - time % 1000)
    }
    sync()
    return () => window.clearTimeout(tick)
  }, [])
  const seconds = Math.max(0, Math.ceil(((upcoming ? START : END) - now) / 1000))
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0'))
}
