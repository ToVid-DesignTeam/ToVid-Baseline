import { useState } from 'react'
import { ArrowRight, Btn, ChevronUp, Modal, ModalBody, ModalFoot, Play, Sparkles, TitleHead, X } from '@/aurora-kit'
import artwork from './media/guide.webp'
import { example } from './example'

const steps = [
  {
    title: '划分片段', hint: '手动添加或参考视频分段',
    body: '先想好开场、主体和结尾。片段从上到下依次播放，可以调整顺序。也可以导入参考视频，只沿用它的镜头时长，不使用它的画面或声音。',
  },
  {
    title: '添加素材', hint: '分段上传，设置时长范围',
    body: '比如给主体片段添加 3 条素材，限定在 5–8 秒。单条都太短，三条一起又超时，任取两条刚好合适。交换顺序算另一种排法，共有 6 种。素材不截短，不必用完，每条最多用一次。',
  },
  {
    title: '批量混剪', hint: '自动组合，生成多个版本',
    body: '从每段各取一种排法，按顺序拼接。开场 3 种、主体 6 种、结尾 3 种，就能得到 54 条成片。若某段没有可用排法，请放宽时长范围或补充素材。',
  },
]

function Walkthrough({ initial, close }: { initial: number; close: () => void }) {
  const [demo] = useState(example)
  const [step, setStep] = useState(initial)
  const [alternate, setAlternate] = useState(false)
  const shots = step === 0 ? [demo[0].clips[0], demo[1].clips[1], demo[2].clips[0]]
    : step === 1 ? demo[1].clips
    : alternate ? [demo[0].clips[1], demo[1].clips[2], demo[1].clips[1], demo[2].clips[2]]
    : [demo[0].clips[0], demo[1].clips[1], demo[1].clips[0], demo[2].clips[0]]
  return (
    <Modal label="智能混剪使用指引" open onClose={close}>
      <TitleHead title="智能混剪使用指引" right={<Btn s="sm" v="ghost" className="w-8" aria-label="关闭" onClick={close}><X size={20} /></Btn>} />
      <ModalBody>
        <div className="mb-5 flex gap-1">
          {steps.map((s, i) => <button key={s.title} onClick={() => setStep(i)} className={`flex-1 rounded-sm py-2 text-sm font-medium ${step === i ? 'bg-accent-soft text-accent' : 'text-fg-2 hover:bg-surface-2'}`}>{i + 1}. {s.title}</button>)}
        </div>
        <div key={`${step}-${alternate}`} className="anim-fade-up flex min-h-32 items-center gap-2 rounded-md bg-surface-2 p-3">
          {shots.map((clip, i) => (
            <div key={clip.id} className="min-w-0 flex-1 text-center text-xs text-fg-2">
              <img src={clip.poster} alt={clip.name} className="mb-2 aspect-video w-full rounded-sm object-cover" />
              {step === 1 ? `${clip.duration} 秒` : i === 0 ? '开场' : i === shots.length - 1 ? '结尾' : '主体'}
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-6 text-fg-2">{steps[step].body}</p>
      </ModalBody>
      <ModalFoot note={step === 2 && <Btn s="sm" v="secondary" onClick={() => setAlternate(!alternate)}>换个版本</Btn>}>
        {step > 0 && <Btn v="ghost" onClick={() => setStep(step - 1)}>上一步</Btn>}
        <Btn onClick={() => step === 2 ? close() : setStep(step + 1)}>{step === 2 ? '开始体验' : '下一步'}<ArrowRight size={16} /></Btn>
      </ModalFoot>
    </Modal>
  )
}

export default function Guide({ hide }: { hide: () => void }) {
  const [walk, setWalk] = useState<number | null>(null)
  return (
    <section aria-label="使用指引" data-theme="dark" className="remix-guide @container/guide relative isolate scroll-mt-16 overflow-hidden rounded-xl text-fg">
      <img src={artwork} alt="" className="remix-art pointer-events-none absolute top-1/2 right-0 -z-10 max-w-none" />
      <div className="dot-grid pointer-events-none absolute inset-0 -z-10 opacity-60 mask-r-from-35% mask-r-to-75%" />
      <div className="px-8 py-7 @max-3xl/guide:p-5">
        <div className="flex flex-wrap items-center gap-4 @max-md/guide:pr-6">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight @max-xl/guide:text-xl">
            <Sparkles size={24} className="text-accent-hover" />智能混剪使用指引
          </h1>
          <Btn v="ghost" s="sm" className="h-7! gap-1! rounded-full! bg-accent/25 text-fg! hover:bg-accent/50!" onClick={() => setWalk(0)}>
            <Play size={16} variant="solid" />查看演示
          </Btn>
        </div>
        <div className="mt-6 flex w-[67%] max-w-[980px] items-center justify-between gap-3 @max-5xl/guide:w-[73%] @max-4xl/guide:w-full @max-2xl/guide:flex-col @max-2xl/guide:items-start">
          {steps.map(({ title, hint }, i) => (
            <div key={title} className="contents">
              {i > 0 && <div className="flex max-w-24 flex-1 items-center text-fg/35 @max-2xl/guide:hidden"><span className="flex-1 border-t border-dashed border-current" /><ArrowRight size={16} /></div>}
              <button className="group/step flex items-center gap-3 text-left" onClick={() => setWalk(i)}>
                <span className={`num text-[32px] leading-none font-bold italic ${['text-accent-hover', 'text-blue', 'text-pink'][i]}`}>0{i + 1}</span>
                <span>
                  <span className="block text-base font-semibold transition-colors group-hover/step:text-accent-hover">{title}</span>
                  <span className="mt-1 block text-[13px] text-fg/70">{hint}</span>
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
      <Btn v="ghost" s="sm" onClick={hide} aria-label="收起使用指引" className="absolute top-3 right-3 gap-1! rounded-full! bg-bg/35 px-2! text-fg/75! hover:bg-bg/65!"><span className="@max-xl/guide:hidden">收起</span><ChevronUp size={16} /></Btn>
      {walk !== null && <Walkthrough initial={walk} close={() => setWalk(null)} />}
    </section>
  )
}
