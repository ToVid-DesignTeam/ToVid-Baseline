import { useEffect, useRef, useSyncExternalStore, type PointerEvent as RPointerEvent } from 'react'
import type { Asset } from './store'

/**
 * 资产卡片拖拽（资产库瀑布流卡片 → 左侧文件夹树）。
 * 指针拖拽而非原生 HTML5 拖拽：可以完全控制跟随预览、目标高亮、自动展开与自动滚动。
 */
export type DropTarget = {
  /** 目标名称，用于跟随预览「移动到「…」」 */
  label: string
  /** 返回不可放置原因；空字符串表示可以放置 */
  block: (dragId: string) => string
  drop: (dragId: string) => void
  /** 悬停一段时间后展开折叠的文件夹 */
  open?: () => void
}

export type DragState = {
  id: string | null
  asset: Asset | null
  count: number
  /** 光标下可放置的目标 */
  over: string | null
  /** 光标下目标不可放置时的原因 */
  blocked: string
  /** 刚完成放置的目标，短暂高亮 */
  flash: string | null
}

const IDLE: DragState = { id: null, asset: null, count: 0, over: null, blocked: '', flash: null }
let state = IDLE
const subs = new Set<() => void>()
const set = (patch: Partial<DragState>) => {
  const next = { ...state, ...patch }
  if ((Object.keys(patch) as (keyof DragState)[]).every((k) => next[k] === state[k])) return
  state = next
  subs.forEach((f) => f())
}
// 存放目标的 ref：注册一次，回调与名称始终取最新渲染值
const targets = new Map<string, { current: DropTarget }>()
let ghost: HTMLElement | null = null
let flashTimer = 0

export const useAssetDragState = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state)

/** 跟随预览元素（拖拽层挂载时注册），拖拽过程中直接写 transform，避免逐帧渲染 */
export const setDragGhost = (el: HTMLElement | null) => {
  ghost = el
}

/** 注册放置目标；元素需带 data-asset-drop={id} */
export function useDropTarget(id: string, target: DropTarget) {
  const ref = useRef(target)
  ref.current = target
  useEffect(() => {
    targets.set(id, ref)
    return () => {
      if (targets.get(id) === ref) targets.delete(id)
    }
  }, [id])
}

export const dropLabel = (id: string | null) => (id ? targets.get(id)?.current.label ?? '' : '')

const START = 4 // 移动超过 4px 才开始拖拽，避免误触点击
const GHOST_OFFSET = 14 // 预览位于光标右下方，不遮挡目标
const OPEN_DELAY = 700
const EDGE = 48 // 文件夹树上下边缘自动滚动区域

/** 卡片按下处理：dragId 为空时不可拖拽 */
export function startAssetDrag(e: RPointerEvent, asset: Asset, count: number) {
  if (e.button !== 0 || e.pointerType === 'touch' || (e.target as Element).closest('[data-no-drag], input, textarea, button')) return
  const x0 = e.clientX
  const y0 = e.clientY
  const pt = { x: x0, y: y0 }
  let started = false
  let raf = 0
  let overAt = 0
  let opened = false

  const hitTest = () => {
    const el = (document.elementFromPoint(pt.x, pt.y)?.closest('[data-asset-drop]') as HTMLElement | null) ?? null
    const key = el?.dataset.assetDrop ?? null
    const target = key ? targets.get(key)?.current : undefined
    const reason = target ? target.block(asset.id) : ''
    const over = target && !reason ? key : null
    if (over !== state.over) {
      overAt = performance.now()
      opened = false
    }
    set({ over, blocked: target ? reason : '' })
  }

  const tick = () => {
    if (ghost) ghost.style.transform = `translate(${pt.x + GHOST_OFFSET}px, ${pt.y + GHOST_OFFSET}px)`
    // 光标靠近文件夹树上下边缘时自动滚动
    const scroller = document.querySelector<HTMLElement>('[data-asset-drop-scroll]')
    if (scroller) {
      const r = scroller.getBoundingClientRect()
      if (pt.x >= r.left && pt.x <= r.right) {
        if (pt.y < r.top + EDGE && pt.y > r.top - EDGE) scroller.scrollTop -= Math.ceil((r.top + EDGE - pt.y) / 4)
        else if (pt.y > r.bottom - EDGE && pt.y < r.bottom + EDGE) scroller.scrollTop += Math.ceil((pt.y - (r.bottom - EDGE)) / 4)
      }
    }
    hitTest()
    if (state.over && !opened && performance.now() - overAt > OPEN_DELAY) {
      opened = true
      targets.get(state.over)?.current.open?.()
    }
    raf = requestAnimationFrame(tick)
  }

  const move = (ev: PointerEvent) => {
    pt.x = ev.clientX
    pt.y = ev.clientY
    if (started || Math.hypot(pt.x - x0, pt.y - y0) < START) return
    started = true
    window.clearTimeout(flashTimer)
    set({ ...IDLE, id: asset.id, asset, count })
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'grabbing'
    raf = requestAnimationFrame(tick)
  }

  const end = (drop: boolean) => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('keydown', key)
    cancelAnimationFrame(raf)
    if (!started) return
    const target = drop ? state.over : null
    set({ ...IDLE, flash: target })
    document.body.style.userSelect = ''
    document.body.style.cursor = ''
    // 拖拽结束后浏览器仍会派发一次 click：捕获并吞掉，避免误开详情
    const swallow = (ce: MouseEvent) => (ce.stopPropagation(), ce.preventDefault())
    window.addEventListener('click', swallow, { capture: true, once: true })
    window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
    if (target) {
      targets.get(target)?.current.drop(asset.id)
      flashTimer = window.setTimeout(() => set({ flash: null }), 900)
    }
  }
  const up = () => end(true)
  const cancel = () => end(false)
  const key = (ke: KeyboardEvent) => ke.key === 'Escape' && end(false)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('keydown', key)
}
