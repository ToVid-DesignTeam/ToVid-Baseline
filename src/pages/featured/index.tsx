import { useRef, useState } from 'react'
import { AuroraBg, Search, TopBar, UnderlineTabs, X, useGrid } from '@/aurora-kit'
import FeaturedFeed from './FeaturedFeed'
import { CATS } from './data'

/** 顶栏选项卡：首项「全部」，其后为作品分类 */
const TABS = ['全部', ...CATS]

/** 常驻展开的搜索框（与顶栏控件同高 36）：按作品标题 / 作者 / 分类搜索，Esc 清空 */
function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div onClick={() => input.current?.focus()} className="group/s flex h-9 w-64 shrink-0 cursor-text items-center rounded-sm bg-surface shadow-[var(--shadow-card)] transition-[background,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:bg-surface-2 focus-within:bg-surface-2 focus-within:ring-1 focus-within:ring-accent">
      <span className="grid size-9 shrink-0 place-items-center text-fg-3 transition-colors group-focus-within/s:text-accent">
        <Search size={16} />
      </span>
      <input
        ref={input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onChange('')}
        aria-label="搜索作品"
        placeholder="搜索作品、作者"
        className="h-full min-w-0 flex-1 bg-transparent pr-2 text-[13px] text-fg outline-none placeholder:text-fg-3"
      />
      {value && (
        <button aria-label="清除" onClick={() => (onChange(''), input.current?.focus())} className="mr-1 grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg">
          <X size={14} />
        </button>
      )}
    </div>
  )
}

/**
 * 精选作品（一级页面）：顶栏左侧为分类下划线选项卡（首项「全部」，代替页面名称），右侧为常驻展开的搜索框；
 * 顶部背景与标题区同灵感中心；下方瀑布流视频列表（分批懒加载 + 骨架卡片）。
 */
export default function FeaturedPage() {
  const { PAD } = useGrid()
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')

  return (
    <div className="g-sec relative content-start pb-10">
      {/* 顶部背景：同灵感中心 —— 背景渐变飘逸 4 倍速，左右铺满内容区，底部渐隐过渡到页面背景 */}
      <div aria-hidden className="pointer-events-none absolute top-0 h-[520px]" style={{ left: -PAD, right: -PAD, WebkitMaskImage: 'linear-gradient(to bottom, black 40%, transparent)', maskImage: 'linear-gradient(to bottom, black 40%, transparent)' }}>
        <AuroraBg speed={4} veil="linear-gradient(180deg, color-mix(in srgb, var(--bg) 25%, transparent), color-mix(in srgb, var(--bg) 60%, transparent))" />
      </div>

      <TopBar left={<UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />} right={<SearchBox value={q} onChange={setQ} />} />

      {/* 标题区 */}
      <header className="anim-fade-up relative pt-10 pb-14 text-center">
        <h1 className="t-hero">
          <span className="text-brand mr-6">精选佳作</span>看见 AI 创作力
        </h1>
        <p className="mx-auto mt-4 max-w-[600px] text-[16px] leading-relaxed text-fg-2">汇集万象拓影创作者的优秀 AI 视频，覆盖带货、广告、影视、短剧与漫剧，每一部都能查看完整创作过程。</p>
      </header>

      <FeaturedFeed cat={tab === 0 ? undefined : tab - 1} q={q} />
    </div>
  )
}
