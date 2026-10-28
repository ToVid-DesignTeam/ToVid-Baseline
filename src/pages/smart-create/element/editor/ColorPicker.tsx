import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Field } from '@/aurora-kit'

/** 色卡（字幕是画面内容，色值不随界面主题变化） */
const PRESETS = ['white', 'black', 'silver', 'gold', 'orange', 'tomato', 'crimson', 'hotpink', 'violet', 'deepskyblue', 'dodgerblue', 'springgreen']

/** 任意 CSS 颜色 → 6 位十六进制（借助 canvas 解析） */
let ctx: CanvasRenderingContext2D | null = null
export function toHex(c: string) {
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return c
  ctx.fillStyle = 'black'
  ctx.fillStyle = c
  return String(ctx.fillStyle).toUpperCase()
}
const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const rgbToHex = (rgb: number[]) => `#${rgb.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
function rgbToHsv([r, g, b]: number[]) {
  const [R, G, B] = [r / 255, g / 255, b / 255]
  const mx = Math.max(R, G, B)
  const d = mx - Math.min(R, G, B)
  const h = d === 0 ? 0 : mx === R ? ((G - B) / d + 6) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4
  return { h: h * 60, s: mx ? d / mx : 0, v: mx }
}
function hsvToHex(h: number, s: number, v: number) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255
  }
  return rgbToHex([f(5), f(3), f(1)])
}
const HEX_RE = /^#?[0-9a-fA-F]{6}$/

/**
 * 颜色选择器：点击展开色板浮层——饱和度 / 明度面板 + 色相条自由取色，可输入 HEX 色值，下方为常用色卡。
 */
export function ColorPicker({ value, onChange, label = '颜色' }: { value: string; onChange: (hex: string) => void; label?: string }) {
  const btn = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [xy, setXY] = useState<{ left: number; top: number } | null>(null)
  const hex = toHex(value)
  const [hsv, setHsv] = useState(() => rgbToHsv(hexToRgb(hex)))
  // 外部值变化（如切换片段）时同步；保留当前色相，避免灰阶时色相跳回 0
  useEffect(() => {
    if (hsvToHex(hsv.h, hsv.s, hsv.v) !== hex) setHsv((o) => ({ ...rgbToHsv(hexToRgb(hex)), h: rgbToHsv(hexToRgb(hex)).s ? rgbToHsv(hexToRgb(hex)).h : o.h }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hex])
  const set = (n: { h: number; s: number; v: number }) => {
    setHsv(n)
    onChange(hsvToHex(n.h, n.s, n.v))
  }

  // 浮层定位：按钮下方右对齐，空间不足时向上，始终限制在视口内
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = btn.current!.getBoundingClientRect()
      const p = pop.current
      const w = p?.offsetWidth ?? 248
      const h = p?.offsetHeight ?? 320
      const top = r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - 6 - h) : r.bottom + 6
      setXY({ left: Math.min(innerWidth - 8 - w, Math.max(8, r.right - w)), top })
    }
    place()
    const close = (e: PointerEvent) => !pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', esc)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', esc)
      window.removeEventListener('resize', place)
    }
  }, [open])

  const drag = (e: RPointerEvent<HTMLDivElement>, kind: 'sv' | 'h') => {
    e.preventDefault()
    const el = e.currentTarget
    const base = hsv
    const at = (x: number, y: number) => {
      const r = el.getBoundingClientRect()
      const fx = Math.min(1, Math.max(0, (x - r.left) / r.width))
      const fy = Math.min(1, Math.max(0, (y - r.top) / r.height))
      set(kind === 'h' ? { ...base, h: fx * 360 } : { ...base, s: fx, v: 1 - fy })
    }
    at(e.clientX, e.clientY)
    const mv = (ev: PointerEvent) => at(ev.clientX, ev.clientY)
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  return (
    <>
      <button ref={btn} onClick={() => setOpen((o) => !o)} aria-label={label} aria-expanded={open} className={`flex h-10 min-w-0 flex-1 items-center gap-2 rounded-sm border bg-surface-2 pr-2.5 pl-2 transition-colors ${open ? 'border-accent' : 'border-transparent hover:border-line-2'}`}>
        <span className="size-6 shrink-0 rounded-xs ring-1 ring-line-2" style={{ background: hex }} />
        <span className="num flex-1 text-left text-[13px] text-fg">{hex}</span>
        <ChevronDown size={16} className={`shrink-0 text-fg-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open &&
        createPortal(
          <div ref={pop} role="dialog" aria-label="选择颜色" className="anim-fade-up fixed z-[60] w-[248px] space-y-3 rounded-md bg-surface-3 p-3 shadow-[var(--shadow-4)]" style={xy ?? { left: -9999, top: 0 }}>
            <div onPointerDown={(e) => drag(e, 'sv')} className="relative h-36 cursor-crosshair rounded-sm" style={{ background: `linear-gradient(to top, black, transparent), linear-gradient(to right, white, ${hsvToHex(hsv.h, 1, 1)})` }}>
              <span className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white shadow-[var(--shadow-2)]" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }} />
            </div>
            <div onPointerDown={(e) => drag(e, 'h')} className="relative h-3 cursor-pointer rounded-full" style={{ background: 'linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red)' }}>
              <span className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white shadow-[var(--shadow-2)]" style={{ left: `${(hsv.h / 360) * 100}%`, background: hsvToHex(hsv.h, 1, 1) }} />
            </div>
            <div className="flex items-center gap-2">
              <span className="size-10 shrink-0 rounded-sm ring-1 ring-line-2" style={{ background: hex }} />
              <Field layout="inline" label="HEX" className="flex-1" value={hex} format={(v) => v.toUpperCase().slice(0, 7)} onChange={(v) => HEX_RE.test(v) && onChange(v.startsWith('#') ? v : `#${v}`)} />
            </div>
            <div>
              <p className="mb-1.5 text-[11px] text-fg-3">色卡</p>
              <div className="grid grid-cols-6 gap-1.5">
                {PRESETS.map((c) => {
                  const on = toHex(c) === hex
                  return <button key={c} onClick={() => onChange(toHex(c))} aria-label={c} aria-pressed={on} title={toHex(c)} className={`aspect-square rounded-xs ring-offset-2 ring-offset-surface-3 transition-shadow ${on ? 'ring-2 ring-accent' : 'ring-1 ring-line-2 hover:ring-fg-3'}`} style={{ background: c }} />
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
