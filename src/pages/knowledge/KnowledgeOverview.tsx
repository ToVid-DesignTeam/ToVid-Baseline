import {
  AuroraBg, Boxes, ChevronsRight, CloudUpload, Panel, ScrollArea, WxAnalyze, WxSmartCreate, useGrid,
} from '@/aurora-kit'
import { pointCount, type Base } from './model'

const steps = [
  { title: '创建知识库', text: '按业务主题建库并命名，例如：品牌基线、方法与经验、约束与合规、经营口径。', icon: Boxes },
  { title: '上传文档', text: '把资料上传到对应的知识库。例如，品牌手册、视觉规范放进「品牌基线」。', icon: CloudUpload },
  { title: '校对知识点', text: '从上传的文档中提取知识点。解析原文逐条核对，修正错误、并删除无关内容。', icon: WxAnalyze },
  { title: '去创作', text: '创作时可引用知识库种的知识点生成内容。', icon: WxSmartCreate },
]

export default function KnowledgeOverview({ bases, guideHidden }: { bases: Base[]; guideHidden: boolean }) {
  const { PAD } = useGrid()
  const points = bases.reduce((total, base) => total + pointCount(base), 0)
  const stats = [
    { name: '知识库', count: bases.length, unit: '个' },
    { name: '已导入文档', count: bases.reduce((total, base) => total + base.docs.length, 0), unit: '份' },
    { name: '知识点', count: points, unit: '个' },
  ]

  return (
    <>
      <div aria-hidden className="hero-glow pointer-events-none absolute top-0 -z-10 h-120 mask-b-from-40% mask-b-to-100% @max-lg/workspace:-inset-x-3!"
        style={{ insetInline: -PAD }}>
        <AuroraBg className="motion-reduce:hidden" veil="linear-gradient(to bottom, color-mix(in srgb, var(--bg) 25%, transparent), color-mix(in srgb, var(--bg) 60%, transparent))" />
      </div>
      <header className="py-4 text-center @max-lg:py-2">
        <div role="heading" aria-level={1} className="t-hero flex flex-wrap justify-center gap-x-3 gap-y-1 @max-xl:text-3xl! @max-sm:text-2xl!">
          <span>让每次创作</span><span className="text-brand">都有据可依</span>
        </div>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-balance text-fg-2 @max-lg:text-sm">
          从品牌手册和商品资料中提炼知识点，生成脚本时自动引用，随时回查原文。
        </p>
        <dl aria-label="当前空间知识统计" className="mx-auto mt-6 flex max-w-md">
          {stats.map(({ name, count, unit }, i) => (
            <div key={name} className="relative flex min-w-0 flex-1 flex-col-reverse items-center gap-1">
              <dt className="text-sm text-fg-2 @max-sm:text-xs">{name}</dt>
              <dd className="flex items-baseline gap-1">
                {i > 0 && <span aria-hidden className="absolute inset-y-2 left-0 w-px bg-line-2" />}
                <span className="num text-3xl leading-tight font-bold @max-sm:text-2xl">{count.toLocaleString('zh-CN')}</span>
                <span className="text-sm font-medium text-fg-2">{unit}</span>
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section id="knowledge-guide" aria-label="使用指引" hidden={guideHidden}>
        <Panel pad={false} className="overflow-hidden bg-linear-to-r from-accent/5 via-transparent to-blue/5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 pt-4">
            <p role="heading" aria-level={2} className="font-bold tracking-tight leading-(--text-lg--line-height) text-[18px]">使用指引</p>
            <p className="text-sm text-fg-2">四步把业务资料变成可问答的知识</p>
          </div>
          <div>
            <ScrollArea axis="x" drag={false} showScrollbar>
              <ol className="flex flex-col gap-6 px-5 pt-5 pb-6 @min-3xl:flex-row @min-3xl:gap-0 @min-3xl:px-3">
                {steps.map(({ title, text, icon: Icon }, i) => (
                  <li key={title} className="group/step relative flex min-w-0 items-center gap-4 @min-3xl:flex-1 @min-3xl:flex-col @min-3xl:gap-3 @min-3xl:px-2 @min-3xl:text-center @min-6xl:px-3">
                    <span aria-hidden className="relative flex h-16 w-20 shrink-0 justify-center">
                      <span className="absolute inset-x-2 bottom-1 h-6 rounded-full bg-blue/20 blur-md" />
                      <span className="absolute top-3 size-14 scale-y-50">
                        <span className="absolute inset-0 translate-y-4 rotate-45 rounded-md bg-linear-to-br from-blue/10 via-accent/15 to-blue/35" />
                        <span className="absolute inset-0 translate-y-2 rotate-45 rounded-md bg-linear-to-br from-accent/20 via-accent/50 to-blue/60" />
                        <span className="absolute inset-0 rotate-45 rounded-md bg-linear-to-br from-surface via-surface to-blue/30 p-0.5">
                          <span className="block size-full rounded-md bg-linear-to-br from-blue/5 to-accent/25" />
                        </span>
                      </span>
                      <Icon size={40} className="relative text-accent motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[var(--ease-ui8)] motion-safe:group-hover/step:-translate-y-1" />
                    </span>
                    <div className="min-w-0 @min-3xl:max-w-72">
                      <p className="flex items-center gap-2 text-base font-semibold @min-3xl:justify-center">
                        <span aria-hidden className="num text-xl leading-6 font-bold text-accent">0{i + 1}</span>
                        {title}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-fg-2 @min-3xl:text-balance">{text}</p>
                    </div>
                    {i < steps.length - 1 && (
                      <span aria-hidden className="pointer-events-none absolute top-full left-10 flex h-6 -translate-x-1/2 items-center text-accent/65 @min-3xl:top-5 @min-3xl:left-1/2 @min-3xl:w-full @min-3xl:translate-x-0 @min-3xl:px-12">
                        <span className="hidden h-px flex-1 bg-linear-to-r from-blue/10 to-accent/45 @min-3xl:block" />
                        <ChevronsRight size={24} className="rotate-90 @min-3xl:rotate-0" />
                        <span className="hidden h-px flex-1 bg-linear-to-r from-accent/45 to-blue/10 @min-3xl:block" />
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </ScrollArea>
          </div>
        </Panel>
      </section>
    </>
  )
}
