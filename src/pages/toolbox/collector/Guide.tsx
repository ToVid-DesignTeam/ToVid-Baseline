import { useRef, useState } from 'react'
import {
  Breadcrumb, Btn, ChevronDown, Copy, Download, ExternalLink, GraduationCap, Info, Modal, ShieldCheck, Tag, TopBar, UnderlineTabs, ZoomIn,
  nn, toast, useCompact,
} from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useTheme } from '@/app/theme'
import { FOLDER, PKG, downloadPlugin } from './info'
import UsageGuide from './UsageGuide'
import illustration from './images/collector.webp'
import darkIllustration from './images/collectorNight.webp'

const screenshots = import.meta.glob<string>('./images/*-[1-4].webp', { eager: true, import: 'default' })
const browsers = [
  { id: 'chrome', label: '谷歌 Chrome', address: 'chrome://extensions', load: '加载未打包的扩展程序' },
  { id: '360', label: '360 浏览器', address: 'chrome://extensions', load: '加载已解压的扩展程序' },
  { id: 'edge', label: '微软 Edge', address: 'edge://extensions', load: '加载解压缩的扩展' },
]

function getSteps(browser: (typeof browsers)[number]) {
  const edge = browser.id === 'edge'
  return [
    {
      title: '打开扩展管理页',
      text: `打开${browser.label}，将下方地址粘贴到浏览器地址栏，按回车键进入。`,
      address: browser.address,
    },
    {
      title: '开启开发者模式',
      text: `在页面${edge ? '左下角' : '右上角'}找到「开发者模式」，点击开关。开启后，页面上方会出现加载扩展的按钮。`,
    },
    {
      title: '加载插件',
      text: `点击「${browser.load}」，选中解压后的「万象拓影插件」文件夹，再点击「选择」或「确认」。`,
    },
    edge
      ? {
          title: '将插件固定到工具栏',
          text: '如果工具栏没有显示插件，点击地址栏右侧的「扩展」图标，再点击「万象拓影插件」旁的图钉即可。',
        }
      : {
          title: '确认安装完成',
          text: '在扩展列表中看到已启用的「万象拓影插件」，就可以关闭此页了。如果工具栏没有显示插件，可在扩展菜单中将它固定。',
        },
  ].map((step, i) => ({ ...step, image: screenshots[`./images/${browser.id}-${i + 1}.webp`] }))
}

function Address({ address }: { address: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address)
      toast.success('地址已复制，请粘贴到浏览器地址栏')
    } catch {
      toast.info('请选中地址后手动复制')
    }
  }
  return (
    <div className="mt-4 flex max-w-xs items-center justify-between gap-2 rounded-sm bg-surface-2 pr-1 pl-3">
      <code className="mono select-all text-sm text-fg">{address}</code>
      <Btn v="ghost" onClick={copy} aria-label={`复制地址 ${address}`} className="min-h-11 min-w-11 px-2! text-accent!">
        <Copy size={16} aria-hidden />
        复制
      </Btn>
    </div>
  )
}

function PluginIntro({ onUsage }: { onUsage: () => void }) {
  const dark = useTheme() === 'dark'
  return (
    <header className="relative isolate flex min-h-56 items-center gap-8 overflow-hidden rounded-xl bg-surface p-6 shadow-[var(--shadow-card)]">
      <div aria-hidden className={`absolute inset-0 -z-10 ${dark ? 'bg-radial-[ellipse_45%_130%_at_84%_50%] from-accent/30 via-blue/10 to-transparent' : 'bg-linear-to-r from-accent/5 via-accent/10 to-blue/15'}`} />
      <div aria-hidden className={`dot-grid absolute inset-y-0 right-0 -z-10 w-1/2 mask-radial-from-20% ${dark ? 'opacity-30' : 'opacity-50'}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <div role="heading" aria-level={1} style={{ fontSize: 32, lineHeight: '36px' }} className="font-bold tracking-tight text-fg">拓影采集插件</div>
          <Tag tone="accent">{PKG.version}</Tag>
        </div>
        <p className="mt-3 max-w-lg text-sm leading-6 text-fg-2">
          浏览视频时，一键将高清原片和标题保存到拓影素材库。保留视频来源，直接用于拆解和复刻，无需下载再上传。
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Btn s="lg" onClick={downloadPlugin} style={{ height: 40 }} className="relative gap-2 px-6! before:absolute before:inset-x-0 before:-inset-y-0.5">
            <Download size={20} aria-hidden />
            下载插件
          </Btn>
          <Btn v="secondary" className="px-5! text-sm!" onClick={onUsage}>
            <GraduationCap size={20} aria-hidden />
            使用教程
          </Btn>
          <a
            href="https://gcnbwe4ywca4.feishu.cn/wiki/RaelwXKEAiDM21k9cSzc1VWXnd7"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-x-1 gap-y-2 rounded-sm px-2 text-sm font-normal whitespace-nowrap text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            更多问题
            <ExternalLink size={16} className="shrink-0" aria-hidden />
            <span className="sr-only">（在新标签页打开飞书文档）</span>
          </a>
        </div>
      </div>
      <img src={dark ? darkIllustration : illustration} alt="" style={{ marginBlock: 'calc(var(--spacing) * -4)' }} className="pointer-events-none block h-48 w-2/5 shrink-0 object-contain object-right" />
    </header>
  )
}

function InstallationGuide() {
  const compact = useCompact()
  const [tab, setTab] = useState(0)
  const [preview, setPreview] = useState<{ image: string; title: string } | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const browser = browsers[tab]
  const steps = getSteps(browser)
  const close = () => {
    setPreview(null)
    trigger.current?.focus({ preventScroll: true })
  }

  return (
    <section aria-label="安装教程" className="rounded-lg bg-surface px-6 py-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="heading" aria-level={2} className="font-bold tracking-tight leading-(--text-xl--line-height) text-[18px]">安装教程</div>
        <UnderlineTabs tabs={browsers.map((b) => b.label)} value={tab} onChange={setTab} />
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-sm bg-accent/5 px-4 py-3 text-sm text-fg-2">
        <Info size={16} className="shrink-0 text-accent" aria-hidden />
        安装前，请先将 ZIP 安装包解压到固定位置。安装后请勿移动或删除该文件夹。
      </div>
      <ol key={browser.id} aria-label={`${browser.label}安装步骤`} className="mt-8 grid grid-cols-24 gap-x-4">
        {steps.map((step, i) => (
          <li key={step.title} className="g-row relative items-start pb-10 last:pb-0">
            {i < steps.length - 1 && <div aria-hidden className="absolute top-9 bottom-2 left-3.5 w-px bg-line-2" />}
            <div className="flex items-start gap-4 pr-4" style={nn(9, 10, compact)}>
              <span className="num grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-base font-bold text-accent">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div role="heading" aria-level={3} className="text-base leading-7 font-semibold">{step.title}</div>
                <p className="mt-2 text-sm leading-6 text-fg-2">{step.text}</p>
                {step.address && <Address address={step.address} />}
              </div>
            </div>
            <div style={nn(15, 14, compact)}>
              <Btn
                type="button"
                v="ghost"
                className="group relative h-auto! min-h-36 w-full cursor-zoom-in overflow-hidden rounded-md! bg-bg p-4!"
                aria-label={`放大查看：${browser.label}，${step.title}`}
                aria-haspopup="dialog"
                onClick={(event) => {
                  trigger.current = event.currentTarget
                  setPreview(step)
                }}
              >
                <img
                  src={step.image}
                  alt={`${browser.label}：${step.title}`}
                  loading={i > 1 ? 'lazy' : 'eager'}
                  className={`w-full rounded-sm shadow-[var(--shadow-2)] ${i === 1 ? `aspect-3/1 object-cover ${browser.id === 'edge' ? 'object-bottom' : 'object-top'}` : ''}`}
                />
                <span className="absolute right-3 bottom-3 grid size-8 place-items-center rounded-sm bg-surface text-fg-2 opacity-0 shadow-[var(--shadow-2)] transition-opacity group-focus-visible:opacity-100 group-hover:opacity-100">
                  <ZoomIn size={16} aria-hidden />
                </span>
              </Btn>
            </div>
          </li>
        ))}
      </ol>
      {preview && (
        <Modal open variant="bare" label={`${browser.label}：${preview.title}`} onClose={close}>
          <img src={preview.image} alt={preview.title} className="pointer-events-auto max-h-[85vh] max-w-[90vw] rounded-md object-contain" />
        </Modal>
      )}
    </section>
  )
}

const questions = [
  ['在百宝箱里找不到「采集插件」？', '请先登录拓影账号，刷新页面后重新打开「百宝箱」，找到「采集插件」。'],
  ['点击「下载插件」后，没有出现「另存为」窗口？', '先在浏览器的下载记录中确认 ZIP 安装包是否已自动保存。如果下载被拦截，请核对网站地址，允许拓影官网下载后重试。'],
  ['加载扩展时报错，或在扩展列表里找不到插件？', '请先解压 ZIP 安装包，开启开发者模式，再按上方安装教程重新加载。选择直接包含 manifest.json 的「万象拓影插件」文件夹，不要选压缩包或上一级目录。'],
  ['视频页没有出现「采集到拓影」按钮？', '请确认已在支持的网站打开一条视频，并在扩展管理页启用「万象拓影插件」。点击浏览器工具栏中的插件图标，按提示登录拓影账号，再刷新视频页面。'],
  ['为什么点击「采集到拓影」后跳到了登录页？', '当前浏览器尚未登录拓影。请使用手机号或账号登录，登录成功后会自动继续采集流程。'],
  ['授权时点了「暂不授权」，还能重新采集吗？', '可以。取消授权只会停止本次采集，不会退出拓影账号。返回视频页，再次点击「采集到拓影」即可重新发起授权。'],
  ['按钮一直显示「采集中…」怎么办？', '视频还在处理中，请稍等片刻。按钮变为「已采集」后，点击它即可看到「查看素材」。'],
  ['采集的视频在哪里查看？', `点击「查看素材」，或在资产库中打开「${FOLDER}」，按采集时填写的标题查找视频。`],
]

function PluginHelp() {
  return (
    <>
      <section aria-label="常见问题" className="rounded-lg bg-surface px-6 py-4 shadow-[var(--shadow-card)]">
        <div role="heading" aria-level={2} className="mb-3 text-lg font-bold tracking-tight">常见问题</div>
        <div className="divide-y divide-line text-sm leading-6">
          {questions.map(([question, answer]) => (
            <details key={question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold transition-colors hover:text-accent focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown size={20} aria-hidden className="shrink-0 text-fg-3 transition-transform group-open:rotate-180" />
              </summary>
              <p className="pr-8 pb-4 text-fg-2">{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <aside aria-label="安全提示" className="flex items-start gap-3 rounded-lg bg-accent/5 px-6 py-4">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <div>
          <div role="heading" aria-level={2} className="text-sm leading-6 font-semibold">安全提示</div>
          <p className="mt-1 text-sm leading-6 text-fg-2">
            请仅从拓影官网（tovid.net）等可信来源下载插件。插件会以你的身份将视频保存到当前账号的素材库，授权前请核对账号。仅在拓影登录页输入账号信息，不要向他人透露密码或验证码。
          </p>
        </div>
      </aside>
    </>
  )
}

export default function PluginGuidePage() {
  const usage = useRef<HTMLElement>(null)
  const showUsage = () => {
    usage.current?.focus({ preventScroll: true })
    usage.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return (
    <div className="g-sec content-start pb-16">
      <TopBar left={<Breadcrumb path={['百宝箱', '采集插件']} onGo={() => navigate('toolbox')} />} />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <PluginIntro onUsage={showUsage} />
        <InstallationGuide />
        <UsageGuide ref={usage} />
        <PluginHelp />
      </div>
    </div>
  )
}
