import { useRef } from 'react'
import { Search, X } from '@/aurora-kit'

/**
 * 行内搜索（资产库顶栏、文件夹区、标签过滤 / 添加标签抽屉通用）：默认展开为输入框，
 * 聚焦时高亮主色描边，Esc 清空并失焦，有内容时显示清除按钮。
 */
export default function InlineSearch({
  value,
  onChange,
  placeholder = '搜索',
  label = placeholder,
  size = 'sm',
  surface = 'inset',
  className = '',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  label?: string
  /** sm: 高 32 宽 208（面板 / 区块内）；md: 高 36 宽 224（顶栏，与顶栏按钮同高） */
  size?: 'sm' | 'md'
  /** inset: 浅灰底（面板内）；card: 卡片底 + 浅阴影（顶栏 / 页面背景上） */
  surface?: 'inset' | 'card'
  className?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const sz = size === 'md' ? 'h-9 w-56' : 'h-8 w-52'
  const bg = surface === 'card' ? 'bg-surface shadow-[var(--shadow-card)]' : 'bg-surface-2'
  return (
    <div className={`group/s flex shrink-0 items-center overflow-hidden rounded-sm transition-[background-color,box-shadow] duration-200 focus-within:ring-1 focus-within:ring-accent ${sz} ${bg} ${className}`}>
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => input.current?.focus()}
        className={`grid shrink-0 place-items-center transition-colors group-focus-within/s:text-accent ${size === 'md' ? 'size-9' : 'size-8'} ${value ? 'text-accent' : 'text-fg-3'}`}
      >
        <Search size={16} />
      </button>
      <input
        ref={input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          onChange('')
          input.current?.blur()
        }}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent pr-2 text-[13px] text-fg outline-none placeholder:text-fg-3"
      />
      {value && (
        <button
          type="button"
          aria-label="清除"
          onClick={() => {
            onChange('')
            input.current?.focus()
          }}
          className="mr-0.5 grid size-7 shrink-0 place-items-center text-fg-3 hover:text-fg"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
