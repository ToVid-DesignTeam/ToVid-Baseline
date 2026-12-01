import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Btn,
  CheckIcon,
  Copy,
  FolderInput,
  Link,
  Modal,
  ModalBody,
  ModalFoot,
  MousePointerClick,
  Plug,
  Tag,
  WxHitBreakdown,
  WxMaterialLibrary,
  X,
  cols,
  toast,
  useCompact,
  type LucideIcon,
} from '@/aurora-kit'
import { navigate } from '@/app/router'

/** 插件包信息（下载按钮旁的说明） */
const PKG = { version: 'v1.2.0', file: 'tuoying-collector.zip', size: '2.4 MB', browsers: 'Chrome / Edge' }
const PLATFORMS = ['抖音', '快手', '小红书', '视频号', 'B站']
const FOLDER = '素材库 / 插件采集'
const COVER = 'https://images.unsplash.com/photo-1590886157883-2c3fafa47223?auto=format&w=320&q=70'

const FEATURES: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: MousePointerClick, title: '一键采集', desc: '视频页出现「采集」按钮，点击即可保存高清原片' },
  { icon: FolderInput, title: '自动入库', desc: `采集的视频自动同步到「${FOLDER}」` },
  { icon: Link, title: '保留来源', desc: '同步保存标题、作者、播放与点赞数据' },
  { icon: WxHitBreakdown, title: '直接创作', desc: '入库后可直接拆解、复刻，无需下载再上传' },
]

/**
 * 百宝箱 · 采集插件弹窗：与其他工具不同，不进入工具页，只介绍浏览器插件并引导下载安装。
 * 左栏「插件能做什么」：采集流程示意 + 4 项功能 + 支持平台；右栏「安装步骤」：4 步安装指引。
 * 底部主操作「下载插件」；下载后第 1 步标记完成，主操作变为「完成」。
 */
export default function PluginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const compact = useCompact()
  const [downloaded, setDownloaded] = useState(false)
  useEffect(() => {
    if (open) setDownloaded(false)
  }, [open])

  const download = () => {
    const t = toast.loading('正在准备安装包')
    setTimeout(() => {
      t.update(`${PKG.file} 已开始下载`, 'success')
      setDownloaded(true)
    }, 800)
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" label="拓影采集插件">
      <header className="flex shrink-0 items-center gap-3 px-6 pt-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
          <Plug size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[16px] font-bold tracking-[-0.015em]">拓影采集插件</h3>
            <Tag>{PKG.version}</Tag>
          </div>
          <p className="mt-0.5 truncate text-[12px] text-fg-3">浏览视频平台时一键采集，视频自动进入拓影素材库</p>
        </div>
        <Btn v="ghost" s="sm" aria-label="关闭" onClick={onClose} className="-mr-1.5 self-start !px-2 text-fg-3">
          <X size={16} />
        </Btn>
      </header>

      <ModalBody className="grid gap-6 pt-5" style={cols(2, 1, compact)}>
        {/* 左栏：插件能做什么 */}
        <section aria-label="插件功能" className="flex min-w-0 flex-col gap-4">
          <FlowDemo />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-surface-2 text-accent">
                  <Icon size={16} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold">{title}</div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-fg-3">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[12px] text-fg-3">支持平台</span>
            {PLATFORMS.map((p) => (
              <Tag key={p}>{p}</Tag>
            ))}
          </div>
        </section>

        {/* 右栏：安装步骤 */}
        <section aria-label="安装步骤" className="flex min-w-0 flex-col rounded-md bg-surface-2 p-5">
          <h4 className="text-[14px] font-semibold">安装步骤</h4>
          <ol className="mt-4 flex flex-1 flex-col">
            <Step n={1} done={downloaded} title="下载安装包">
              点击右下角「下载插件」，获取 <span className="mono text-fg-2">{PKG.file}</span> 并解压
            </Step>
            <Step n={2} title="打开扩展程序页">
              在浏览器地址栏打开下方地址，并开启右上角「开发者模式」
              <CopyLine text="chrome://extensions" />
            </Step>
            <Step n={3} title="加载插件">
              点击「加载已解压的扩展程序」，选择解压后的文件夹
            </Step>
            <Step n={4} title="登录并开始采集" last>
              点击工具栏中的拓影图标登录当前账号，打开视频页即可采集
            </Step>
          </ol>
          <div className="mt-2 flex items-center justify-between gap-3 rounded-sm bg-surface-3 py-2 pr-1.5 pl-3">
            <span className="flex min-w-0 items-center gap-2 text-[12px] text-fg-2">
              <WxMaterialLibrary size={16} className="shrink-0 text-accent" />
              <span className="truncate">采集内容保存在「{FOLDER}」</span>
            </span>
            <Btn
              v="ghost"
              s="sm"
              onClick={() => {
                onClose()
                navigate('assets')
              }}
            >
              前往查看
              <ArrowRight size={16} />
            </Btn>
          </div>
        </section>
      </ModalBody>

      <ModalFoot note={`适用于 ${PKG.browsers} 最新版 · 安装包 ${PKG.size}`}>
        {downloaded ? (
          <>
            <Btn v="ghost" onClick={download}>
              重新下载
            </Btn>
            <Btn onClick={onClose}>完成</Btn>
          </>
        ) : (
          <>
            <Btn v="ghost" onClick={onClose}>
              稍后再说
            </Btn>
            <Btn onClick={download}>下载插件</Btn>
          </>
        )}
      </ModalFoot>
    </Modal>
  )
}

/** 安装步骤：序号圆点 + 竖向引导线；完成后序号变为对勾 */
function Step({ n, title, done, last, children }: { n: number; title: string; done?: boolean; last?: boolean; children: ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-3">
      {!last && <span aria-hidden className="absolute top-7 bottom-1 left-[11px] w-px bg-line-2" />}
      <span
        className={`num grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors duration-200 ${done ? 'bg-success/15 text-success' : 'bg-accent-soft text-accent'}`}
      >
        {done ? <CheckIcon size={16} /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="text-[13px] font-semibold">{title}</div>
        <div className="mt-1 text-[12px] leading-relaxed text-fg-3">{children}</div>
      </div>
    </li>
  )
}

/** 可复制的地址行（浏览器不允许网页直接打开 chrome:// 地址，只能复制后粘贴） */
function CopyLine({ text }: { text: string }) {
  const copy = () =>
    navigator.clipboard?.writeText(text).then(
      () => toast.success('地址已复制，请粘贴到浏览器地址栏'),
      () => toast.error('复制失败，请手动输入'),
    )
  return (
    <span className="mt-2 flex h-8 items-center justify-between gap-2 rounded-sm bg-surface-3 pr-1 pl-3">
      <span className="mono truncate text-[12px] text-fg-2">{text}</span>
      <Btn v="ghost" s="sm" aria-label="复制地址" title="复制地址" onClick={copy} className="h-6 !px-1.5 text-fg-3">
        <Copy size={16} />
      </Btn>
    </span>
  )
}

/** 采集流程示意：视频平台页面（视频卡片上的「采集」按钮）→ 拓影素材库 */
function FlowDemo() {
  return (
    <div aria-hidden className="flex items-center gap-3 rounded-md bg-surface-2 p-4">
      {/* 浏览器窗口 */}
      <div className="min-w-0 flex-1 overflow-hidden rounded-sm bg-surface-3 shadow-[var(--shadow-1)]">
        <div className="flex h-6 items-center gap-1 px-2">
          <span className="size-1.5 rounded-full bg-fg-3/40" />
          <span className="size-1.5 rounded-full bg-fg-3/40" />
          <span className="size-1.5 rounded-full bg-fg-3/40" />
          <span className="mono ml-2 h-3.5 flex-1 truncate rounded-full bg-surface-2 px-2 text-[10px] leading-[14px] text-fg-3">douyin.com/video</span>
          <span className="grid size-4 place-items-center rounded-xs bg-accent text-white">
            <Plug size={16} className="scale-[.62]" />
          </span>
        </div>
        <div className="flex gap-2.5 p-2.5 pt-1">
          <div className="relative aspect-[9/14] w-[76px] shrink-0 overflow-hidden rounded-xs bg-surface-2">
            <img src={COVER} alt="" className="size-full object-cover" />
            <span className="absolute right-1 bottom-1 flex h-5 items-center gap-0.5 rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white shadow-[var(--shadow-glow)]">
              <MousePointerClick size={16} className="-ml-0.5 scale-75" />
              采集
            </span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-1">
            <span className="h-2 w-4/5 rounded-full bg-fg/10" />
            <span className="h-2 w-3/5 rounded-full bg-fg/10" />
            <span className="mt-auto flex items-center gap-1.5">
              <span className="size-4 rounded-full bg-fg/10" />
              <span className="h-2 w-10 rounded-full bg-fg/10" />
            </span>
          </div>
        </div>
      </div>

      <ArrowRight size={20} className="shrink-0 text-accent" />

      {/* 拓影素材库 */}
      <div className="flex w-[104px] shrink-0 flex-col items-center gap-2 rounded-sm bg-surface-3 px-2 py-3 shadow-[var(--shadow-1)]">
        <WxMaterialLibrary size={24} className="text-accent" />
        <span className="text-[12px] font-semibold">素材库</span>
        <span className="flex items-center gap-1 text-[10px] text-success">
          <CheckIcon size={16} className="scale-75" />
          已采集
        </span>
      </div>
    </div>
  )
}
