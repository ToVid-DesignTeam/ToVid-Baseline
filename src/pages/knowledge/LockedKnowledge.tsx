import {
  ArrowRight, Btn, Clapperboard, FolderOpen, Lock, PageTitle, Panel, Sparkles, TopBar, useGrid,
} from '@/aurora-kit'
import { goRecharge } from '@/app/recharge'
import KnowledgeBadge from './KnowledgeBadge'
import libraryArt from './locked-library.webp'

const features = [
  {
    icon: FolderOpen, tone: 'bg-blue/10 text-blue', title: '团队共享资料',
    description: '按品牌或商品归档手册、卖点表和活动规则，团队共用一份资料。',
  },
  {
    icon: Sparkles, tone: 'bg-accent-soft text-accent', title: '智能提炼知识点',
    description: 'AI 自动提取商品参数和品牌话术，支持对照原文逐条校对、补充。',
  },
  {
    icon: Clapperboard, tone: 'bg-success/10 text-success', title: '脚本引用可追溯',
    description: '编导智能体写脚本时自动匹配知识点，点击引用即可回查原文。',
  },
]

export default function LockedKnowledge() {
  const { PAD } = useGrid()

  return (
    <div className="g-sec @container relative isolate min-h-(--app-vh) grid-rows-[auto_1fr]">
      <div aria-hidden className="hero-glow pointer-events-none absolute top-0 -z-10 h-3/4 max-h-160 @max-lg/workspace:-inset-x-3!" style={{ insetInline: -PAD }}>
        <div className="dot-grid size-full mask-radial-from-0% mask-radial-to-70% mask-radial-at-top opacity-60" />
      </div>
      <TopBar left={
        <div className="flex items-center gap-2.5">
          <PageTitle name="万象智库" />
          <KnowledgeBadge tone="accent" className="px-2.5 font-medium">
            <Lock size={16} aria-hidden />企业专属
          </KnowledgeBadge>
        </div>
      } />

      <main className="g-sec anim-fade-up content-center pb-8 motion-reduce:animate-none! @max-3xl:pb-6">
        <header className="flex flex-col items-center text-center">
          <img src={libraryArt} alt="" width={1184} height={656}
            className="max-h-[calc(var(--app-vh)*0.31)] w-full max-w-lg object-contain" />
          <div role="heading" aria-level={1} className="t-hero mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 @max-xl:text-3xl! @max-sm:text-2xl!">
            <span>让每次创作</span><span className="text-brand">都有据可依</span>
          </div>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-balance text-fg-2 @max-xl:text-sm">
            万象智库让 AI 写脚本时自动参考品牌规范、商品卖点和团队经验。
          </p>
          <Btn s="lg" className="group mt-6 gap-3! px-8! shadow-[var(--shadow-glow)]" onClick={() => goRecharge('enterprise')}>
            升级企业订阅
            <ArrowRight size={20} aria-hidden className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          </Btn>
          <p className="mt-3 text-sm leading-6 text-balance text-fg-2">
            开通企业订阅即可解锁。已加入企业？请切换至企业空间使用。
          </p>
        </header>

        <section aria-label="万象智库功能" className="mx-auto mt-6 flex w-full max-w-5xl gap-4 @max-3xl:mt-4 @max-3xl:max-w-xl @max-3xl:flex-col @max-3xl:gap-3">
          {features.map(({ icon: Icon, tone, title, description }) => (
            <Panel key={title} className="min-w-0 flex-1 @min-3xl:[&>div]:p-5">
              <div className="flex items-center gap-3">
                <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-md ${tone}`}>
                  <Icon size={24} />
                </span>
                <p role="heading" aria-level={2} className="text-base font-semibold text-fg">{title}</p>
              </div>
              <p className="mt-3 text-sm leading-6 text-pretty text-fg-2">{description}</p>
            </Panel>
          ))}
        </section>
      </main>
    </div>
  )
}
