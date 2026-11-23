import type { LucideIcon } from '@/aurora-kit'
import { MediaBlank, PageTitle, TopBar } from '@/aurora-kit'

/** 敬请期待占位页（社区分组未上线模块）：顶栏一级页面标题 + 居中空状态 */
export function ComingSoon({ title, icon: I, desc }: { title: string; icon: LucideIcon; desc: string }) {
  return (
    <div className="g-sec content-start">
      <TopBar left={<PageTitle name={title} />} />
      <div className="grid place-items-center rounded-lg bg-surface px-6 py-24 text-center shadow-[var(--shadow-card)]" style={{ gridColumn: '1 / -1', minHeight: 'calc(var(--app-vh) - 140px)' }}>
        <div className="anim-fade-up grid justify-items-center gap-4">
          <div className="relative size-24">
            <MediaBlank size={64} />
            <span className="absolute -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-accent-soft text-accent shadow-[var(--glow-accent)]">
              <I size={20} />
            </span>
          </div>
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-fg">{title} · 敬请期待</h2>
            <p className="mt-2 max-w-[360px] text-[13px] leading-relaxed text-fg-3">{desc}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
