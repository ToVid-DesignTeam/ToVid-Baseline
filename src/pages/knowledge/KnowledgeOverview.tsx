import { useState } from 'react'
import {
  ArrowRight, AuroraBg, Btn, Database, Modal, ModalBody, Panel, Span, Tag, TitleHead, useGrid,
} from '@/aurora-kit'
import { pointCount, type Base } from './model'
import { CloseBtn } from './Panels'

type Props = {
  bases: Base[]
  onNew: () => void
  onUpload: (base: Base) => void
  onReview: (base: Base) => void
  onCreate: () => void
}

export default function KnowledgeOverview({ bases, onNew, onUpload, onReview, onCreate }: Props) {
  const { PAD } = useGrid()
  const [picker, setPicker] = useState<'upload' | 'review' | null>(null)
  const close = () => setPicker(null)
  const pickerTitle = picker === 'upload' ? '选择文档要上传到的知识库' : '选择要校对的知识库'
  const points = bases.reduce((total, base) => total + pointCount(base), 0)
  const stats = [
    { name: '知识库', count: bases.length, unit: '个' },
    { name: '已导入文档', count: bases.reduce((total, base) => total + base.docs.length, 0), unit: '份' },
    { name: '知识点', count: points, unit: '个' },
  ]
  const steps = [
    { title: '创建知识库', text: '按品牌或产品线建库，填写名称、业务范围和描述。', action: onNew },
    { title: '上传文档', text: '上传 TXT、MD、CSV 等文档，自动提取商品卖点和品牌规范。', action: bases.length ? () => setPicker('upload') : null },
    { title: '校对知识点', text: '对照原文核实商品参数和价格，修正错误，停用过期内容。', action: points ? () => setPicker('review') : null, manual: true },
    { title: '去创作', text: '在编导产线选择知识库，描述创作需求，生成标注来源的视频脚本。', action: onCreate, primary: true },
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

      <section className="g-sec" aria-labelledby="knowledge-guide">
        <div>
          <p id="knowledge-guide" role="heading" aria-level={2} className="text-xl font-bold tracking-tight">使用指引</p>
          <p className="mt-1 text-sm text-fg-2">四步把业务资料变成短视频脚本</p>
        </div>
        <div className="g-row">
          {steps.map(({ title, text, manual, primary, action }, i) => (
            <Span key={title} n={6} className="@max-4xl:col-span-12! @max-lg:col-span-full!">
              <Panel pad={false} className={`group/step relative h-full p-4 @min-5xl:px-5 ${manual ? 'bg-linear-to-b from-accent/10 to-transparent' : ''} ${action ? 'transition-shadow hover:shadow-[var(--shadow-2)]' : ''}`}>
                <div className="flex gap-3 @min-lg:block">
                  <span className="num text-sm leading-6 font-bold text-accent">0{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 @min-lg:mt-1">
                      <span className={`inline-flex items-center gap-1 font-semibold ${primary ? 'text-accent' : ''}`}>
                        {title}
                        {action && <ArrowRight size={16} aria-hidden className={`text-accent transition-all group-hover/step:translate-x-1 ${primary ? '' : 'opacity-0 group-focus-within/step:opacity-100 group-hover/step:opacity-100'}`} />}
                      </span>
                      {manual && <Tag tone="accent">人工确认</Tag>}
                    </div>
                    <p id={`guide-step-${i}`} className="mt-1 text-sm leading-5 text-fg-2">{text}</p>
                  </div>
                </div>
                {action && (
                  <Btn v="ghost" className="absolute! inset-0 h-full! w-full rounded-lg! hover:bg-transparent! focus-visible:ring-accent/35! active:scale-100! active:bg-transparent!"
                    aria-describedby={`guide-step-${i}`} aria-haspopup={primary ? undefined : 'dialog'} onClick={action}>
                    <span className="sr-only">{title}</span>
                  </Btn>
                )}
              </Panel>
            </Span>
          ))}
        </div>
      </section>

      {picker && (
        <Modal open size="sm" label={pickerTitle} onClose={close}>
          <TitleHead title={pickerTitle} right={<CloseBtn close={close} />} />
          <ModalBody>
            <div className="flex flex-col gap-2">
              {bases.map(base => (
                <Btn key={base.id} v="secondary" s="lg" disabled={picker === 'review' && !pointCount(base)}
                  className="justify-start! px-3!" onClick={() => {
                    close()
                    if (picker === 'upload') onUpload(base)
                    else onReview(base)
                  }}>
                  <Database size={16} /><span className="min-w-0 flex-1 truncate text-left" title={base.name}>{base.name}</span>
                  <span className="text-xs font-normal text-fg-2">{picker === 'upload' ? `${base.docs.length} 份文档` : `${pointCount(base)} 个知识点`}</span>
                  <ArrowRight size={16} />
                </Btn>
              ))}
            </div>
          </ModalBody>
        </Modal>
      )}
    </>
  )
}
