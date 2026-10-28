import type { ReactNode } from 'react'
import type { LucideIcon } from '@/aurora-kit'

/** 切片裂变步骤页的卡片模块：标题行（图标 + 标题 + 弱化说明 + 右侧附加信息）+ 内容 */
export function SectionCard({ icon: I, title, desc, extra, children }: { icon: LucideIcon; title: string; desc?: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      <header className="mb-4 flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
          <I size={16} />
        </span>
        <h3 className="shrink-0 text-[14px] font-semibold text-fg">{title}</h3>
        <span className="min-w-0 flex-1 truncate text-[12px] text-fg-3" title={desc}>
          {desc}
        </span>
        {extra && <span className="shrink-0">{extra}</span>}
      </header>
      {children}
    </section>
  )
}
