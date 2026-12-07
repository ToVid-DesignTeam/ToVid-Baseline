import { useRef, useState } from 'react'
import { Search, X } from '@/aurora-kit'

/**
 * 行内搜索（文件夹区、标签过滤 / 添加标签抽屉通用）：默认只显示放大镜图标（无背景），点击展开为输入框（浅灰底 + 主色描边）；
 * 失焦且未输入时收起，Esc 清空并收起，有内容时显示清除按钮。
 */
export default function InlineSearch({ value, onChange, placeholder = '搜索', label = placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  const [open, setOpen] = useState(!!value)
  const input = useRef<HTMLInputElement>(null)
  const show = open || !!value
  return (
    <div className={`flex h-8 items-center overflow-hidden rounded-sm transition-[width,background-color] duration-300 ease-[var(--ease-ui8)] ${show ? 'w-52 bg-surface-2 ring-1 ring-accent' : 'w-8'}`}>
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => {
          setOpen(true)
          requestAnimationFrame(() => input.current?.focus())
        }}
        className={`grid size-8 shrink-0 place-items-center transition-colors ${show ? 'text-accent' : 'text-fg-2 hover:text-fg'}`}
      >
        <Search size={16} />
      </button>
      <input
        ref={input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => !value && setOpen(false)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          onChange('')
          setOpen(false)
          input.current?.blur()
        }}
        tabIndex={show ? 0 : -1}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent pr-2 text-[13px] outline-none placeholder:text-fg-3"
      />
      {value && (
        <button type="button" aria-label="清除" onClick={() => onChange('')} className="grid size-7 shrink-0 place-items-center text-fg-3 hover:text-fg">
          <X size={16} />
        </button>
      )}
    </div>
  )
}
