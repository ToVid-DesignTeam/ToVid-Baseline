import { useRef, useState, type UIEvent } from 'react'
import { ArrowUp, Btn, MenuIcon, Moon, Sun, X } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { setTheme, useTheme } from '@/app/theme'
import BrandLogo from '@/components/BrandLogo'
import { NAV_ANCHORS, type NavAnchor } from './data'
import { useViewport } from './hooks'
import {
  CapabilitiesSection,
  CaseShowcaseSection,
  ClosedLoopSection,
  ClosingFooterSection,
  DataAssetsSection,
  HeroSection,
  TrustSection,
  ValidationTeamSection,
} from './Sections'
import TwentyReasonsSection from './TwentyReasonsSection'

let landingThemeInitialized = false
if (typeof document !== 'undefined' && !landingThemeInitialized) {
  landingThemeInitialized = true
  setTheme('dark')
}

/** 整页连续无断层的柔和品牌渐变氛围底色（深色与浅色主题自动按令牌切换，模块间不做色块切割） */
const PAGE_CANVAS_GLOW = [
  'radial-gradient(62% 14% at 50% 0%, color-mix(in srgb, var(--accent) 24%, transparent) 0%, color-mix(in srgb, var(--blue) 10%, transparent) 54%, transparent 100%)',
  'radial-gradient(48% 16% at 86% 28%, color-mix(in srgb, var(--blue) 12%, transparent) 0%, color-mix(in srgb, var(--accent) 8%, transparent) 52%, transparent 100%)',
  'radial-gradient(50% 18% at 12% 58%, color-mix(in srgb, var(--violet) 12%, transparent) 0%, color-mix(in srgb, var(--pink) 6%, transparent) 52%, transparent 100%)',
].join(',')

/**
 * 万象拓影 ToVid 官网宣传落地页（桌面端 1440px + 移动端 390px 完整响应式设计）
 * 信息架构：
 * 1. 顶部导航栏（严格三区：纯文字品牌 / 4 个单行锚点 / 唯一主按钮）
 * 2. 首屏 Hero + 全链路五节点产线控制台
 * 3. 核心成果与客户信任墙（深色 4 项核心指标 + 浅色 6列/3列 合作伙伴矩阵）
 * 4. 产品核心能力（01–05 五个模块一条链路交互式分栏）
 * 5. 交付闭环与系统底座（算·做·存·调四段闭环 + 架构/FDE/合规三底座）
 * 6. 商业验证与团队背景（科研+电商双基因 + 印尼 TidakTidur 联合产线案例横卡）
 * 7. 底部深色转化 CTA 与极简页脚
 */
export default function LandingPage() {
  const vp = useViewport()
  const theme = useTheme()
  const isDark = theme === 'dark'
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [showBackTop, setShowBackTop] = useState(false)
  const [activeAnchor, setActiveAnchor] = useState<NavAnchor['id'] | null>(null)

  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget
    const next = container.scrollTop > 8
    if (next !== scrolled) setScrolled(next)

    const pastFirstScreen = container.scrollTop > container.clientHeight
    if (pastFirstScreen !== showBackTop) setShowBackTop(pastFirstScreen)

    const containerTop = container.getBoundingClientRect().top
    const threshold = 140
    let current: NavAnchor['id'] | null = null
    for (const item of NAV_ANCHORS) {
      const el = container.querySelector<HTMLElement>(`#${item.id}`)
      if (el && el.getBoundingClientRect().top - containerTop <= threshold) {
        current = item.id
      }
    }
    if (current !== activeAnchor) setActiveAnchor(current)
  }

  const handleLogin = () => {
    setMobileMenuOpen(false)
    navigate('login')
  }

  const scrollToSection = (id: NavAnchor['id']) => {
    setMobileMenuOpen(false)
    const container = scrollerRef.current
    const target = container?.querySelector<HTMLElement>(`#${id}`)
    if (container && target) {
      const headerOffset = 64
      const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - headerOffset
      container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    }
  }

  const scrollToTop = () => {
    setMobileMenuOpen(false)
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark')
  }

  return (
    <div
      ref={scrollerRef}
      onScroll={handleScroll}
      data-theme={theme}
      className="relative h-dvh w-screen overflow-x-hidden overflow-y-auto bg-bg text-fg transition-colors duration-200"
    >
      <div className="relative isolate min-h-full">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ backgroundImage: PAGE_CANVAS_GLOW }}
        />
      {/* 1. 顶部吸顶导航栏：默认首屏透明与 Banner 融为一体，滚动后浮现毛玻璃底色 */}
      <header
        className={`sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-200 ${
          scrolled || mobileMenuOpen
            ? 'border-line bg-[var(--glass)] shadow-[var(--shadow-1)] backdrop-blur-md'
            : 'border-transparent bg-transparent'
        }`}
      >
        <div
          className={`mx-auto mt-0 mb-0 flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 ${
            vp.mobile ? 'px-5' : 'pt-0 pr-6 pb-0 pl-6'
          }`}
        >
          {/* 左区：品牌 Logo（严禁附加副标题或标签） */}
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="万象拓影 ToVid 回到顶部"
            className="flex shrink-0 items-center rounded-xs outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-accent"
          >
            <BrandLogo onDark={isDark} height={vp.mobile ? 26 : 30} />
          </button>

          {/* 中区：桌面端按页面内容顺序对应的 5 个单行锚点（含滚动联动高亮） */}
          {!vp.mobile && (
            <nav aria-label="页面导航" className="flex items-center gap-8">
              {NAV_ANCHORS.map((item) => {
                const on = activeAnchor === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={on ? 'location' : undefined}
                    onClick={() => scrollToSection(item.id)}
                    className={`relative py-1 text-[14px] whitespace-nowrap transition-colors ${
                      on ? 'font-semibold text-fg' : 'font-medium text-fg-2 hover:text-fg'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden
                      className={`pointer-events-none absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-accent transition-transform duration-200 ${
                        on ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                )
              })}
            </nav>
          )}

          {/* 右区：深浅主题切换次要图标按钮 + 立即登录主按钮 */}
          <div className="flex shrink-0 items-center gap-2">
            <Btn
              v="secondary"
              s={vp.mobile ? 'sm' : 'md'}
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? '切换为浅色主题' : '切换为深色主题'}
              title={isDark ? '切换为浅色主题' : '切换为深色主题'}
              className={vp.mobile ? 'w-8 !px-0' : 'w-10 !px-0'}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </Btn>
            <Btn
              v="primary"
              s={vp.mobile ? 'sm' : 'md'}
              onClick={handleLogin}
            >
              立即登录
            </Btn>
            {vp.mobile && (
              <button
                type="button"
                aria-label={mobileMenuOpen ? '收起导航菜单' : '展开导航菜单'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="grid size-8 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
              >
                {mobileMenuOpen ? <X size={20} /> : <MenuIcon size={20} />}
              </button>
            )}
          </div>
        </div>

        {/* 移动端 390px 锚点展开层 */}
        {vp.mobile && mobileMenuOpen && (
          <nav aria-label="移动端页面导航" className="anim-fade-up border-t border-line bg-surface px-5 py-3 shadow-[var(--shadow-2)]">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ANCHORS.map((item) => {
                const on = activeAnchor === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`flex h-10 items-center justify-center rounded-sm px-3 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                      on ? 'bg-accent-soft text-accent' : 'bg-bg text-fg active:bg-accent-soft active:text-accent'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          </nav>
        )}
      </header>

      {/* 主体内容区：首屏向上延伸 64px 铺满透明顶栏背后，实现顶栏与 Banner 完全融为一体 */}
      <main className="-mt-16">
        <HeroSection vp={vp} isDark={isDark} onLogin={handleLogin} />
        <TrustSection vp={vp} />
        <TwentyReasonsSection vp={vp} />
        <CapabilitiesSection vp={vp} />
        <ClosedLoopSection vp={vp} />
        <DataAssetsSection vp={vp} />
        <ValidationTeamSection vp={vp} />
        <CaseShowcaseSection vp={vp} isDark={isDark} />
        <ClosingFooterSection
          vp={vp}
          isDark={isDark}
          onLogin={handleLogin}
          onScrollTo={scrollToSection}
        />
      </main>
      </div>

      {/* 滚动超过一屏后浮现的一键置顶悬浮按钮 */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="回到顶部"
        title="回到顶部"
        tabIndex={showBackTop ? 0 : -1}
        aria-hidden={!showBackTop || undefined}
        className={`fixed z-40 grid place-items-center rounded-full bg-surface/85 text-fg-2 shadow-[var(--shadow-3)] ring-1 ring-line-2 backdrop-blur-md transition-all duration-200 ease-[var(--ease-ui8)] outline-none hover:bg-accent hover:text-white hover:shadow-[var(--shadow-glow)] hover:ring-accent focus-visible:ring-4 focus-visible:ring-accent/35 active:scale-95 ${
          vp.mobile ? 'right-5 bottom-5 size-10' : 'right-8 bottom-8 size-11'
        } ${showBackTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
      >
        <ArrowUp size={20} />
      </button>
    </div>
  )
}
