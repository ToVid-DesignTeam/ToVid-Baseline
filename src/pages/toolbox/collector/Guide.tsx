import type { ReactNode } from 'react'
import { Breadcrumb, Btn, Copy, TopBar, WxMaterialLibrary, nn, toast, useCompact } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { FOLDER, PKG, downloadPlugin } from './info'

const STEPS: { title: string; body: ReactNode }[] = [
  {
    title: '下载安装包',
    body: (
      <>
        点击右侧「下载插件」，获取 <span className="mono text-fg-2">{PKG.file}</span>，下载完成后解压到一个固定的文件夹（安装后请不要删除或移动该文件夹）。
      </>
    ),
  },
  {
    title: '打开扩展程序页',
    body: (
      <>
        在浏览器地址栏打开扩展程序管理页，并开启右上角的「开发者模式」。
        <div className="mt-3 flex flex-col gap-2">
          <CopyLine label="Chrome" text="chrome://extensions" />
          <CopyLine label="Edge" text="edge://extensions" />
        </div>
      </>
    ),
  },
  { title: '加载插件', body: '点击「加载已解压的扩展程序」，选择第 1 步解压后的文件夹。加载成功后，扩展程序列表中会出现「拓影采集插件」。' },
  { title: '固定插件图标', body: '点击浏览器工具栏中的拼图图标，找到「拓影采集插件」并点击固定，方便随时使用。' },
  { title: '登录并开始采集', body: '点击工具栏中的拓影图标，登录当前拓影账号。之后打开视频平台的视频页，点击画面上的「采集」按钮即可一键采集。' },
]

const FAQ: [string, string][] = [
  ['视频页没有出现「采集」按钮？', '请确认插件已启用且已登录拓影账号，然后刷新视频页面重试。'],
  ['采集的视频在哪里查看？', `采集成功的视频会自动保存在「${FOLDER}」，可直接用于拆解与复刻。`],
  ['浏览器提示关闭开发者模式扩展？', '这是浏览器对本地加载扩展的常规提醒，点击保留即可，不影响插件使用。'],
]

/** 百宝箱 · 采集插件安装教程（#/toolbox/plugin-guide）：由采集插件弹窗「安装教程」在新标签页打开 */
export default function PluginGuidePage() {
  const compact = useCompact()
  return (
    <div className="g-sec content-start pb-16">
      <TopBar left={<Breadcrumb path={['百宝箱', '采集插件安装教程']} onGo={() => navigate('toolbox')} />} />

      <div className="g-row anim-fade-up items-start">
        <div className="flex flex-col gap-4" style={nn(16, 24, compact)}>
          <header className="pb-2">
            <h1 className="text-[24px] font-bold tracking-[-0.02em]">拓影采集插件安装教程</h1>
            <p className="mt-2 text-[14px] text-fg-2">只需 5 步，即可在浏览器中一键采集视频平台的视频，采集内容自动同步到拓影素材库。</p>
          </header>

          <ol className="flex flex-col gap-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4 rounded-lg bg-surface p-6 shadow-[var(--shadow-card)]">
                <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[14px] font-bold text-accent">{i + 1}</span>
                <div className="min-w-0 flex-1 pt-1">
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{s.title}</h2>
                  <div className="mt-2 text-[14px] leading-relaxed text-fg-2">{s.body}</div>
                </div>
              </li>
            ))}
          </ol>

          <section aria-label="常见问题" className="mt-4">
            <h2 className="text-[18px] font-bold tracking-[-0.02em]">常见问题</h2>
            <dl className="mt-4 flex flex-col gap-2">
              {FAQ.map(([q, a]) => (
                <div key={q} className="rounded-md bg-surface px-5 py-4">
                  <dt className="text-[14px] font-semibold">{q}</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed text-fg-3">{a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* 侧栏：下载与环境信息，滚动时吸顶 */}
        <aside className="sticky top-24 flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-[var(--shadow-card)]" style={nn(8, 24, compact)}>
          <div>
            <h2 className="text-[16px] font-semibold">拓影采集插件</h2>
            <p className="mt-1 text-[12px] text-fg-3">浏览视频平台时一键采集，视频自动进入拓影素材库</p>
          </div>
          <dl className="flex flex-col gap-2 text-[13px]">
            {[
              ['当前版本', PKG.version],
              ['安装包大小', PKG.size],
              ['适用浏览器', `${PKG.browsers} 最新版`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <dt className="text-fg-3">{k}</dt>
                <dd className="num text-fg">{v}</dd>
              </div>
            ))}
          </dl>
          <Btn className="w-full" onClick={() => downloadPlugin()}>
            下载插件
          </Btn>
          <div className="flex items-center gap-2 rounded-sm bg-surface-2 px-3 py-2.5 text-[12px] text-fg-2">
            <WxMaterialLibrary size={16} className="shrink-0 text-accent" />
            <span className="min-w-0">采集内容保存在「{FOLDER}」</span>
          </div>
        </aside>
      </div>
    </div>
  )
}

/** 可复制的地址行（网页无法直接打开浏览器内部地址，只能复制后粘贴） */
function CopyLine({ label, text }: { label: string; text: string }) {
  const copy = () =>
    navigator.clipboard?.writeText(text).then(
      () => toast.success('地址已复制，请粘贴到浏览器地址栏'),
      () => toast.error('复制失败，请手动输入'),
    )
  return (
    <div className="flex h-10 max-w-[420px] items-center gap-3 rounded-sm bg-surface-2 pr-1 pl-3">
      <span className="w-12 shrink-0 text-[12px] text-fg-3">{label}</span>
      <span className="mono min-w-0 flex-1 truncate text-[13px] text-fg">{text}</span>
      <Btn v="ghost" s="sm" aria-label={`复制 ${label} 地址`} title="复制地址" onClick={copy} className="!px-2 text-fg-3">
        <Copy size={16} />
      </Btn>
    </div>
  )
}
