import { useEffect, useState, type ReactNode } from 'react'
import { Btn } from './components'
import { CalendarDays, ChevronLeft, ChevronRight } from './icons'
import { Menu, MenuItem, ctrl, ctrlIdle, ctrlOn, useOutside } from './topbar'

/** 日序号：本地日期按天计数（与时区无关），便于比较与加减天数 */
export const dayNo = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)
export const fromDayNo = (n: number) => new Date(n * 864e5)
export const todayNo = () => dayNo(new Date())
/** 日期范围（日序号，含首尾） */
export type DateRange = { from: number; to: number }
/** 最近 n 天（含今天），默认 7 天 */
export const lastDays = (n = 7, end = todayNo()): DateRange => ({ from: end - n + 1, to: end })

const DEFAULT_PRESETS: [string, number][] = [
  ['今天', 1],
  ['近 7 天', 7],
  ['近 30 天', 30],
  ['近 90 天', 90],
]
const WEEK = ['一', '二', '三', '四', '五', '六', '日']
const pad = (n: number) => String(n).padStart(2, '0')
/** MM.DD；跨年时显示 YYYY.MM.DD */
export const fmtDay = (n: number, withYear = false) => {
  const d = fromDayNo(n)
  return `${withYear ? `${d.getUTCFullYear()}.` : ''}${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`
}
export const fmtRange = (r: DateRange) => {
  const y = fromDayNo(r.from).getUTCFullYear() !== fromDayNo(r.to).getUTCFullYear()
  return r.from === r.to ? fmtDay(r.from, y) : `${fmtDay(r.from, y)} – ${fmtDay(r.to, y)}`
}
const monthOf = (n: number) => ({ y: fromDayNo(n).getUTCFullYear(), m: fromDayNo(n).getUTCMonth() })

/**
 * 顶栏日期范围选择器：按钮始终显示当前范围（MM.DD – MM.DD），与顶栏控件同规格。
 * 浮层左侧为快捷范围（点选即生效，命中时打勾），右侧为月历：依次点选开始、结束日期（选结束前悬浮预览范围），点「确定」生效；
 * 不可选择 max（默认今天）之后的日期。默认值建议 lastDays(7)。
 */
export function DateRangePicker({ value, onChange, presets = DEFAULT_PRESETS, max = todayNo(), label = '日期范围' }: { value: DateRange; onChange: (r: DateRange) => void; presets?: [string, number][]; max?: number; label?: string }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<{ from: number; to?: number }>(value)
  const [hover, setHover] = useState<number | null>(null)
  const [month, setMonth] = useState(() => monthOf(value.to))
  const ref = useOutside<HTMLDivElement>(open, () => setOpen(false))
  useEffect(() => {
    if (!open) return
    setDraft(value)
    setMonth(monthOf(value.to))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (r: DateRange) => {
    onChange(r)
    setOpen(false)
  }
  const pick = (n: number) => setDraft((d) => (d.to !== undefined ? { from: n } : n < d.from ? { from: n, to: d.from } : { from: d.from, to: n }))
  const lo = Math.min(draft.from, draft.to ?? hover ?? draft.from)
  const hi = Math.max(draft.from, draft.to ?? hover ?? draft.from)
  const { y, m } = month
  const first = dayNo(new Date(y, m, 1))
  const lead = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const cur = monthOf(max)
  const atMax = y === cur.y && m === cur.m
  const shift = (k: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + k) / 12), m: (((m + k) % 12) + 12) % 12 }))

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="dialog" aria-label={`${label}：${fmtRange(value)}`} className={`${ctrl} ${open ? ctrlOn : ctrlIdle}`}>
        <CalendarDays size={16} />
        <span className={`num font-medium ${open ? '' : 'text-fg'}`}>{fmtRange(value)}</span>
      </button>
      {open && (
        <Menu className="right-0 w-max">
          <div role="dialog" aria-label={`选择${label}`} className="flex">
            <div className="w-[112px] shrink-0 border-r border-line pr-1">
              {presets.map(([name, n]) => {
                const r = lastDays(n, max)
                return (
                  <MenuItem key={name} on={value.from === r.from && value.to === r.to} onClick={() => choose(r)}>
                    {name}
                  </MenuItem>
                )
              })}
            </div>
            <div className="px-3 pt-1.5 pb-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="num text-[14px] font-semibold tracking-[-0.01em] text-fg">
                  {y} 年 {m + 1} 月
                </span>
                <div className="flex gap-1">
                  <NavBtn label="上个月" onClick={() => shift(-1)}>
                    <ChevronLeft size={16} />
                  </NavBtn>
                  <NavBtn label="下个月" disabled={atMax} onClick={() => shift(1)}>
                    <ChevronRight size={16} />
                  </NavBtn>
                </div>
              </div>
              <div className="grid grid-cols-7 text-center text-[12px] text-fg-3">
                {WEEK.map((w) => (
                  <span key={w} className="grid h-8 place-items-center">
                    {w}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-1" onMouseLeave={() => setHover(null)}>
                {Array.from({ length: lead }, (_, i) => (
                  <span key={`b${i}`} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const n = first + i
                  const off = n > max
                  const edge = n === lo || n === hi
                  const inside = n >= lo && n <= hi
                  return (
                    <div key={n} className={`${inside && lo !== hi ? 'bg-accent-soft' : ''} ${n === lo ? 'rounded-l-sm' : ''} ${n === hi ? 'rounded-r-sm' : ''}`}>
                      <button
                        disabled={off}
                        onClick={() => pick(n)}
                        onMouseEnter={() => setHover(n)}
                        aria-pressed={edge}
                        aria-label={fmtDay(n, true)}
                        className={`num grid size-9 place-items-center rounded-sm text-[13px] transition-colors duration-150 ${edge ? 'bg-accent font-semibold text-white' : off ? 'cursor-not-allowed text-fg-3 opacity-40' : inside ? 'text-fg' : `hover:bg-surface-3 ${n === max ? 'font-semibold text-accent' : 'text-fg-2'}`}`}
                      >
                        {i + 1}
                      </button>
                    </div>
                  )
                })}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="num text-[12px] text-fg-3">{draft.to !== undefined ? fmtRange({ from: draft.from, to: draft.to }) : `${fmtDay(draft.from)} – 选择结束日期`}</span>
                <div className="flex gap-2">
                  <Btn v="ghost" s="sm" onClick={() => setOpen(false)}>
                    取消
                  </Btn>
                  <Btn s="sm" onClick={() => choose({ from: draft.from, to: draft.to ?? draft.from })}>
                    确定
                  </Btn>
                </div>
              </div>
            </div>
          </div>
        </Menu>
      )}
    </div>
  )
}

function NavBtn({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button aria-label={label} disabled={disabled} onClick={onClick} className="grid size-7 place-items-center rounded-xs text-fg-2 transition-colors duration-150 hover:bg-surface-3 hover:text-fg disabled:pointer-events-none disabled:opacity-30">
      {children}
    </button>
  )
}
