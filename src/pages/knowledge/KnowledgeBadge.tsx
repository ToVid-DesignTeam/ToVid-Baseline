import type { ReactNode } from 'react'

const tones = {
  neutral: 'bg-surface-3 text-fg-2',
  accent: 'bg-accent-soft text-[color:color-mix(in_srgb,var(--accent)_60%,var(--fg))]',
  blue: 'bg-blue/10 text-[color:color-mix(in_srgb,var(--blue)_50%,var(--fg))]',
  warning: 'bg-warning/10 text-[color:color-mix(in_srgb,var(--warning)_60%,var(--fg))]',
  plain: '',
}

const categories = {
  体验: ['accent', 'bg-accent'],
  企业: ['blue', 'bg-blue'],
  通用: ['neutral', 'bg-fg-3'],
} as const

export function knowledgeCategory(id: string): keyof typeof categories {
  if (id === 'examples-product') return '体验'
  if (id === 'brand' || id === 'rules') return '企业'
  return '通用'
}

export function KnowledgeCategoryBadge({ id }: { id: string }) {
  const label = knowledgeCategory(id)
  const [tone, dot] = categories[label]
  return (
    <KnowledgeBadge tone={tone} className="font-semibold">
      <span aria-hidden className={`size-1.5 rounded-full ${dot}`} />{label}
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
