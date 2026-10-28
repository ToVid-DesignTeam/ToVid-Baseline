import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Btn, IconBtn } from '@/aurora-kit'
import { GiftGlyph } from './art'
import { WELFARE_BEANS, dismissBanner, openWelfare, useWelfare } from './store'

/** 点阵星点：[left %, top %, 延迟 s] */
const STARS = [
  [4, 28, 0],
  [11, 70, 1.3],
  [19, 24, 0.6],
  [27, 66, 2],
  [70, 30, 1.6],
  [78, 72, 0.3],
  [87, 26, 2.3],
  [95, 64, 1],
]

/**
 * 新人福利 · 顶部极低横幅（40px）：位于全局布局之上，占位并下推页面。
 * 进入 1s 后高度展开 + 内容自上滑入；关闭时反向收起。
 */
export default function WelfareBanner({ hidden }: { hidden?: boolean }) {
  const { banner } = useWelfare()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1000)
    return () => clearTimeout(t)
  }, [])
  const show = ready && banner && !hidden
  // 实时测量横幅占位高度写入 --banner-h（含展开 / 收起过渡中的每一帧），供页面以 --app-vh 定高
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const root = document.documentElement
    const ro = new ResizeObserver(() => root.style.setProperty('--banner-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--banner-h')
    }
  }, [])
  return (
    <div ref={box} inert={!show} className={`grid shrink-0 transition-[grid-template-rows] duration-500 ease-[var(--ease-ui8)] ${show ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
      <div className="min-h-0 overflow-hidden">
        <section
          aria-label="新人专属福利"
          className={`relative isolate flex h-10 items-center justify-center overflow-hidden border-b border-line bg-[var(--glass)] px-12 backdrop-blur-xl transition-[translate,opacity] duration-500 ease-[var(--ease-ui8)] ${show ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}
        >
          {/* 背景：横向流光 + 点阵 + 周期扫光 + 闪烁星点 + 底部主题色细光线 */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="wf-flow absolute inset-y-0 left-0 w-[200%]" />
            <div className="wf-dots absolute inset-0" />
            <div className="wf-sweep absolute inset-y-0 left-0 w-1/4" />
            {STARS.map(([x, y, d]) => (
              <span key={x} className="anim-star absolute size-0.5 rounded-full bg-fg/70" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
            ))}
            <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-accent/70 to-transparent" />
          </div>

          {/* 文字层级：主文案纯白、高亮词亮黄（warning）、操作链接纯白；浅色主题横幅为白色玻璃底，纯白回退为主文字色以保证可读 */}
          {/* 整条横幅可点：按钮 ::after 铺满横幅（按钮自身不定位，相对 section 展开），关闭按钮层级在其之上；
              取消按下缩放，避免 transform 使 ::after 收缩到按钮范围 */}
          <Btn v="ghost" s="sm" onClick={openWelfare} className="group min-w-0 gap-2.5 !px-2 after:absolute after:inset-0 after:cursor-pointer hover:!bg-transparent active:!scale-100">
            <GiftGlyph />
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-white ring-1 ring-accent/30 ring-inset [[data-theme=light]_&]:text-fg">新人专属福利</span>
            {/* 各段垂直居中（不用基线对齐：16px 数字会把整行行盒撑高、文字整体偏下） */}
            <span className="flex items-center text-[13px] leading-none font-medium whitespace-nowrap text-white [[data-theme=light]_&]:text-fg">
              完善信息立得
              <span className="ml-1 flex items-center font-semibold text-warning">
                <span className="num mr-1 text-[16px] leading-none font-bold">{WELFARE_BEANS}</span>
                影豆
              </span>
            </span>
            <span className="ml-2 inline-flex items-center gap-0.5 text-[13px] font-semibold text-white transition-[text-shadow] duration-200 group-hover:[text-shadow:0_0_12px_var(--accent)] [[data-theme=light]_&]:text-fg">
              立即领取
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </Btn>

          <div className="absolute top-1/2 right-3 z-10 -translate-y-1/2">
            <IconBtn n="x" label="关闭新人福利横幅" onClick={dismissBanner} />
          </div>
        </section>
      </div>
    </div>
  )
}
