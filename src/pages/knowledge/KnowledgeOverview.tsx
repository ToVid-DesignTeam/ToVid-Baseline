import { useState } from 'react'
import {
  AuroraBg, Btn, ChevronDown, ChevronRight, ChevronUp, Clapperboard, Database,
  FileText, Panel, Pencil, Plus, ScrollArea, ShieldCheck, Sparkles, UploadIcon, useGrid,
} from '@/aurora-kit'
import { pointCount, type Base } from './model'

const steps = [
  { title: '创建知识库', text: '按品牌或产品线分类建库', icon: Database, badge: Plus },
  { title: '上传文档', text: '从业务资料中提取知识点', icon: FileText, badge: UploadIcon },
  { title: '校对知识点', text: '核对原文，修正错误信息', icon: ShieldCheck, badge: Pencil },
  { title: '去创作', text: '引用知识点生成视频脚本', icon: Clapperboard, badge: Sparkles },
]

export default function KnowledgeOverview({ bases, guideKey }: { bases: Base[]; guideKey: string }) {
  const { PAD } = useGrid()
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(guideKey) === 'hidden' } catch { return false }
  })
  function toggleGuide() {
    setHidden(!hidden)
    try {
      if (hidden) sessionStorage.removeItem(guideKey)
      else sessionStorage.setItem(guideKey, 'hidden')
    } catch {
      // 浏览器禁用存储时，仍可在当前页面切换指引。
    }
  }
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

      <section aria-label="使用指引">
        <div className="flex items-center justify-end gap-3">
          {!hidden && (
            <div className="mr-auto flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p role="heading" aria-level={2} className="text-lg font-bold tracking-tight">使用指引</p>
              <p className="text-sm text-fg-2">四步把业务资料变成可问答的脚本知识</p>
            </div>
          )}
          <Btn s="sm" v="ghost" className="gap-1! px-2!" aria-expanded={!hidden} aria-controls="knowledge-guide" onClick={toggleGuide}>
            {hidden ? <>显示指引<ChevronDown size={16} aria-hidden /></> : <>隐藏指引<ChevronUp size={16} aria-hidden /></>}
          </Btn>
        </div>
        <div id="knowledge-guide" hidden={hidden} className="mt-2">
          <Panel pad={false} className="overflow-hidden bg-linear-to-r from-accent/5 via-transparent to-blue/5">
            <ScrollArea axis="x" drag={false} showScrollbar>
              <ol className="flex min-w-4xl py-5">
                {steps.map(({ title, text, icon: Icon, badge: Badge }, i) => (
                  <li key={title} className="relative flex flex-1 items-center justify-center gap-3 @min-5xl:gap-4">
                    <span aria-hidden className="relative grid size-12 shrink-0 place-items-center rounded-full bg-linear-to-br from-accent/10 to-blue/20 text-accent @min-5xl:size-14">
                      <Icon size={32} />
                      <span className="absolute right-0 bottom-0 grid size-6 place-items-center rounded-full bg-surface/90 text-blue shadow-[var(--shadow-1)] backdrop-blur-sm">
                        <Badge size={16} />
                      </span>
                    </span>
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold @min-5xl:text-base">
                        <span aria-hidden className="num bg-linear-to-br from-accent to-blue bg-clip-text text-xl leading-6 font-bold text-transparent">0{i + 1}</span>
                        {title}
                      </p>
                      <p className="mt-1 text-xs text-fg-2 @min-5xl:text-sm">{text}</p>
                    </div>
                    {i < steps.length - 1 && <ChevronRight aria-hidden size={24} className="absolute right-0 translate-x-1/2 text-accent/40" />}
                  </li>
                ))}
              </ol>
            </ScrollArea>
          </Panel>
        </div>
      </section>
    </>
  )
}
