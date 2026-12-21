import { useEffect, useState, useSyncExternalStore } from 'react'

// 北京时间，1 月 15 日全天可参加。顶部通知与会员页共用活动状态。
const START = Date.parse('2026-12-24T00:00:00+08:00')
const END = Date.parse('2027-01-16T00:00:00+08:00')
export const FESTIVAL_PERCENT = { month: 0, quarter: 15, year: 25 }

function readPreview() {
  if (!import.meta.env.DEV) return false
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
  if (import.meta.env.DEV && !preview) return 'off'
  return now < START ? 'upcoming' : 'live'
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
    active: phase === 'live' || (import.meta.env.DEV && upcoming),
    upcoming,
    toggle: import.meta.env.DEV && phase !== 'ended' ? togglePreview : undefined,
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
