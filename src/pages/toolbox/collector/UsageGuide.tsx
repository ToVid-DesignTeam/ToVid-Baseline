import { useRef, useState, type Ref } from 'react'
import { ArrowRight, Btn, ChevronLeft, ChevronRight, Modal, ZoomIn, nn, useCompact } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { FOLDER } from './info'
import activate from './images/usage-activate.webp'
import collect from './images/usage-collect.webp'
import login from './images/usage-login.webp'
import authorize from './images/usage-authorize.webp'
import confirm from './images/usage-confirm.webp'
import collected from './images/usage-collected.webp'
import library from './images/usage-library.webp'

const steps = [
  {
    title: '打开视频，启动插件',
    text: '在抖音罗盘打开一条视频，点击浏览器右上角的「万象拓影插件」图标，再点击页面里的「采集到拓影」按钮。',
    images: [
      { src: activate, alt: '浏览器工具栏中的万象拓影插件图标' },
      { src: collect, alt: '视频页右下角的「采集到拓影」按钮' },
    ],
  },
  {
    title: '登录拓影账号',
    text: '如果浏览器跳转到拓影登录页，请选择手机号登录或账号登录。已登录的用户可跳过这一步。',
    images: [{ src: login, alt: '拓影登录页的两种登录方式' }],
  },
  {
    title: '首次采集时授权',
    text: '核对当前账号并阅读授权说明。插件将同步登录状态，并把视频保存到该账号的素材库。点击「授权并继续」，页面会自动返回抖音罗盘。',
    images: [{ src: authorize, alt: '授权页的当前账号、权限说明与「授权并继续」按钮' }],
  },
  {
    title: '填写采集信息',
    text: '返回视频页后再次点击「采集到拓影」。在字数限制内编辑标题，选择「有口播」或「无口播」，再点击「确认采集」。',
    images: [{ src: confirm, alt: '采集到素材库窗口中的标题和口播选项' }],
  },
  {
    title: '等待采集完成',
    text: '右下角显示「采集中…」时，请稍等片刻。等按钮变为「已采集」后，点击它，再选择「查看素材」。',
    images: [{ src: collected, alt: '采集完成后出现的「查看素材」按钮' }],
  },
  {
    title: '在素材库查看视频',
    text: `进入拓影资产库，打开「${FOLDER}」。找到以刚才填写的标题命名的视频，就说明采集成功了。`,
    images: [{ src: library, alt: '资产库中选中的素材库和新采集的视频' }],
  },
]

export default function UsageGuide({ ref }: { ref: Ref<HTMLElement> }) {
  const compact = useCompact()
  const [current, setCurrent] = useState(0)
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const last = current === steps.length - 1

  return (
    <section ref={ref} tabIndex={-1} aria-label="使用教程" className="scroll-mt-20 rounded-lg bg-surface px-6 pt-4 pb-6 shadow-[var(--shadow-card)] outline-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="heading" aria-level={2} className="text-lg font-bold tracking-tight">使用教程</div>
        <div className="flex items-center gap-2">
          <Btn v="ghost" s="sm" disabled={current === 0} onClick={() => setCurrent(current - 1)} aria-label="上一步" className="w-8 px-0!">
            <ChevronLeft size={20} aria-hidden />
          </Btn>
          <span className="num text-sm text-fg-3"><span className="font-semibold text-fg">{current + 1}</span> / {steps.length}</span>
          <Btn v="ghost" s="sm" disabled={last} onClick={() => setCurrent(current + 1)} aria-label="下一步" className="w-8 px-0!">
            <ChevronRight size={20} aria-hidden />
          </Btn>
        </div>
      </div>
      <p className="mt-2 text-sm leading-6 text-fg-2">以抖音罗盘为例，跟着下方步骤将视频保存到素材库。蝉妈妈、抖音、小红书等平台的操作类似。</p>
      <div className="mt-5 grid grid-cols-24 gap-x-4">
        <div className="g-row items-start">
          <ol aria-label="采集视频步骤" className="flex min-w-0 flex-col gap-1" style={nn(9, 10, compact)}>
            {steps.map((step, index) => {
              const active = index === current
              return (
                <li key={step.title} className={active ? 'rounded-md bg-accent/5 pb-5' : ''}>
                  <Btn
                    v="ghost"
                    aria-current={active ? 'step' : undefined}
                    className={`h-13! w-full justify-start! gap-3! rounded-md! px-5! text-sm! ${active ? 'text-accent! hover:bg-transparent!' : ''}`}
                    onClick={() => setCurrent(index)}
                  >
                    <span className={`num grid size-7 place-items-center rounded-full text-base font-bold ${active ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-fg-3'}`}>{index + 1}</span>
                    {step.title}
                    {active && <ChevronRight size={16} aria-hidden className="ml-auto" />}
                  </Btn>
                  {active && (
                    <div className="pr-6 pl-15 text-sm leading-6 text-fg-2">
                      <p>{step.text}</p>
                      {last && (
                        <Btn s="sm" v="ghost" className="mt-2 px-0! text-sm! text-accent! hover:bg-transparent!" onClick={() => navigate('assets')}>
                          前往素材库 <ArrowRight size={16} aria-hidden />
                        </Btn>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
          <div className="relative grid min-h-96 min-w-0 auto-cols-fr grid-flow-col place-items-center gap-3 self-stretch overflow-hidden rounded-md bg-bg p-4" style={nn(15, 14, compact)}>
            <span className="sr-only" aria-live="polite">第 {current + 1} 步：{steps[current].title}。{steps[current].text}</span>
            {steps[current].images.map((image) => (
              <Btn
                key={image.src}
                v="ghost"
                aria-label={`放大查看：${image.alt}`}
                aria-haspopup="dialog"
                className="group relative h-auto! w-fit max-w-full min-w-0 cursor-zoom-in p-0!"
                onClick={(event) => {
                  trigger.current = event.currentTarget
                  setPreview(image)
                }}
              >
                <img src={image.src} alt={image.alt} loading="lazy" className="block h-auto max-h-88 w-auto max-w-full min-w-0 rounded-sm object-contain shadow-[var(--shadow-2)]" />
                <span className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-sm bg-surface text-fg-2 opacity-0 shadow-[var(--shadow-2)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <ZoomIn size={16} aria-hidden />
                </span>
              </Btn>
            ))}
          </div>
        </div>
      </div>
      {preview && (
        <Modal open variant="bare" label={preview.alt} onClose={() => {
          setPreview(null)
          trigger.current?.focus({ preventScroll: true })
        }}>
          <img src={preview.src} alt={preview.alt} className="pointer-events-auto max-h-[85vh] max-w-[90vw] rounded-md object-contain" />
        </Modal>
      )}
    </section>
  )
}
