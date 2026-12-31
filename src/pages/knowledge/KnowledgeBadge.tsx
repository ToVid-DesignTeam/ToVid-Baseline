import type { ReactNode } from 'react'
import { isGeneralBase } from './model'

const tones = {
  neutral: 'bg-surface-3 text-fg-2',
  accent: 'bg-accent-soft text-[color:color-mix(in_srgb,var(--accent)_60%,var(--fg))]',
  blue: 'bg-blue/10 text-[color:color-mix(in_srgb,var(--blue)_50%,var(--fg))]',
  warning: 'bg-warning/10 text-[color:color-mix(in_srgb,var(--warning)_60%,var(--fg))]',
  plain: '',
}

const categories = {
  体验: 'accent',
  会员: 'blue',
  通用: 'neutral',
} as const

export function knowledgeCategory(id: string): keyof typeof categories {
  if (isGeneralBase(id)) return '通用'
  if (id === 'examples-product') return '体验'
  return '会员'
}

export function KnowledgeCategoryBadge({ id }: { id: string }) {
  const label = knowledgeCategory(id)
  return (
    <KnowledgeBadge tone={categories[label]} className="font-semibold">
      {label}
    </KnowledgeBadge>
  )
}

export default function KnowledgeBadge({ children, tone = 'neutral', className = '' }: {
  children: ReactNode
  tone?: keyof typeof tones
  className?: string
}) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-x-1 gap-y-1.5 whitespace-nowrap rounded-full border-none px-2 py-0.5 text-xs leading-5 ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
