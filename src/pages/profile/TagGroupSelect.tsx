import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Btn, CheckIcon, ChevronDown } from '@/aurora-kit'

/** Only the new-tag form needs a dropdown outside the modal's clipped scroll body. */
export default function TagGroupSelect({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  const id = useId()
  const trigger = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const [active, setActive] = useState(0)
  const close = () => setPosition(null)
  const show = () => {
    const r = trigger.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - 14
    const above = r.top - 14
    const down = below >= Math.min(240, above)
    const height = Math.min(240, down ? below : above)
    setPosition({ left: r.left, width: r.width, top: down ? r.bottom + 6 : r.top - height - 6, height })
    setActive(Math.max(0, options.indexOf(value)))
  }
  useEffect(() => {
    if (!position) return
    const outside = (e: PointerEvent) => {
      if (!trigger.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node)) close()
    }
    const scroll = (e: Event) => {
      if (!list.current?.contains(e.target as Node)) close()
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', close)
    document.addEventListener('scroll', scroll, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', close)
      document.removeEventListener('scroll', scroll, true)
    }
  }, [!!position])
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])
  return (
    <>
      <div ref={trigger}>
      <Btn
        v="secondary"
        className="w-full !justify-start !gap-0 !px-3 !font-normal"
        role="combobox"
        aria-label="所属标签组"
        aria-expanded={!!position}
        aria-controls={position ? id : undefined}
        aria-activedescendant={position ? `${id}-${active}` : undefined}
        onClick={() => position ? close() : show()}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && position) { e.stopPropagation(); close() }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (!position) show()
            else setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
          }
          if (e.key === 'Enter' && position) { e.preventDefault(); onChange(options[active]); close() }
        }}
      >
        <span className="shrink-0 text-fg-3">所属标签组</span>
        <span className="mx-3 h-5 w-px shrink-0 bg-fg-3/30" />
        <span className="min-w-0 flex-1 truncate text-left">{value}</span>
        <ChevronDown size={16} className="shrink-0 text-fg-3" />
      </Btn>
      </div>
      {position && createPortal(
        <div ref={list} id={id} role="listbox" aria-label="所属标签组" className="scroll-hover fixed z-[1100] overflow-y-auto rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]" style={{ left: position.left, top: position.top, width: position.width, maxHeight: position.height }} onScroll={(e) => e.stopPropagation()}>
          {options.map((option, i) => (
            <button key={option} id={`${id}-${i}`} data-index={i} role="option" aria-selected={option === value} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(option); close() }} className={`flex w-full items-center justify-between rounded-xs px-2.5 py-2 text-left text-[14px] ${i === active ? 'bg-accent-soft' : 'hover:bg-surface-2'} ${option === value ? 'text-accent' : 'text-fg'}`}>
              {option}
              {option === value && <CheckIcon size={16} />}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
