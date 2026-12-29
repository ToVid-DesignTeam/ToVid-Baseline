import { useEffect, useId, useState, type ComponentProps, type ReactNode } from 'react'
import { ArrowRight, AuroraBg, AutoGrid, Btn, GlowGrid, GlowLayers, Panel, Plus, Tag, nn, useCompact, useGrid, type LucideIcon } from '@/aurora-kit'
import { Empty } from '@/pages/canvas/CanvasHome'

export type HubEntry = {
  id: string
  title: string
  icon: LucideIcon
  tag?: { label: string; tone: ComponentProps<typeof Tag>['tone'] }
  desc?: string
  artwork?: string
  color?: string
  tint?: string
}

type Props = {
  /** 标题品牌渐变部分 + 其余标语 */
  brand: string
  slogan: string
  /** 主要功能入口（占 50%） */
  main: HubEntry
  /** 并列的主入口；有两个主入口时，常用工具从下一行开始 */
  featured?: HubEntry
  /** 次要入口（2×2；超出 4 个时另起一行自左向右排列，与次要入口等大） */
  tools: HubEntry[]
  /** 次要入口之后的幽灵占位数（「敬请期待」，不可点击，视觉极弱） */
  placeholders?: number
  /** 入口矩阵布局：split（默认，左 50% 主入口 + 右 2×2）；stack（第一排全宽主入口 + 第二排整行均分次要入口）；grid（全入口等大均分，每行 3 个） */
  layout?: 'split' | 'stack' | 'grid'
  onOpen: (e: HubEntry) => void
  recentTitle?: string
  /** 最近卡片（任务卡片）；按剩余高度自动填充行数，超出时底部渐隐 */
  recent?: ReactNode[]
  /** 传入时标题行右侧显示「查看全部」，有隐藏卡片时底部推出同名按钮（与万象画布一致） */
  onViewAll?: () => void
  /** 只显示前 N 行最近卡片：不按剩余高度自动填充，无底部渐隐与「查看全部」推出按钮（标题行入口保留），页面不再锁定一屏高度 */
  recentRows?: number
  empty?: ReactNode
  /** 最近卡片下方的附加模块（如万象智作的「精选作品」）；仅在 recentRows 固定行数（页面不锁定一屏高度）时使用 */
  after?: ReactNode
  /** 替代整个「最近使用」区（标题与列表均不显示），如百宝箱底部只放一句提示 */
  footer?: ReactNode
}

/** 整卡只有一个点击和键盘焦点，详细说明在卡片内滑入。 */
function GridEntry({ entry, onOpen }: { entry: HubEntry; onOpen: Props['onOpen'] }) {
  const descriptionId = useId()
  const { title, tag, desc, artwork, color = 'text-accent', icon: Icon } = entry
  const [failedArtwork, setFailedArtwork] = useState<string>()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const showDetails = (hovered || focused) && !dismissed

  useEffect(() => {
    if (!showDetails) return
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDismissed(true)
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [showDetails])

  return (
    <Panel pad={false} className="group/t relative h-full motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-[var(--ease-ui8)] motion-safe:hover:-translate-y-1 motion-safe:active:scale-[.99] [&>div]:h-full">
      <div data-glow className="relative grid h-full min-h-32 overflow-hidden rounded-lg">
        <div aria-hidden className={`pointer-events-none absolute inset-0 bg-linear-to-l from-current/20 via-current/5 to-transparent ${color}`}>
          <div className="dot-grid size-full mask-l-from-0% mask-l-to-65% opacity-60" />
        </div>
        <GlowLayers />
        <div aria-hidden className="relative col-start-1 row-start-1 flex min-w-0 items-center gap-2 px-4 py-3">
          <div className="grid aspect-square w-[24%] max-w-24 shrink-0 place-items-center">
            {artwork && failedArtwork !== artwork ? (
              <img src={artwork} alt="" draggable={false} onError={() => setFailedArtwork(artwork)} className="size-full scale-65 object-contain" />
            ) : (
              <Icon size={24} className={color} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xl font-bold tracking-tight text-fg">{title}</div>
            {tag && (
              <div className="mt-2 flex [&>span]:h-auto [&>span]:min-h-7 [&>span]:px-2.5 [&>span]:py-1">
                <Tag tone={tag.tone}><span className="text-sm leading-5 font-medium tracking-normal text-[color:color-mix(in_srgb,currentColor_62%,var(--fg))]">{tag.label}</span></Tag>
              </div>
            )}
          </div>
        </div>
        <div className={`pointer-events-none relative z-10 col-start-1 row-start-1 flex min-w-0 flex-col items-start justify-center gap-2.5 bg-[light-dark(var(--surface),var(--fg))] px-5 py-3 [--overlay-ink:light-dark(var(--fg),var(--bg))] motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[var(--ease-ui8)] ${
          showDetails ? 'translate-y-0' : 'motion-safe:translate-y-full motion-reduce:invisible'
        }`}>
          <div aria-hidden className={`absolute inset-0 bg-linear-to-l from-current/8 to-transparent ${color}`} />
          {desc && <p id={descriptionId} className="relative w-full text-sm leading-6 text-[color:var(--overlay-ink)]">{desc}</p>}
          <div aria-hidden className="relative inline-flex min-h-9 items-center rounded-full bg-[light-dark(var(--surface-3),color-mix(in_srgb,var(--fg)_90%,var(--bg)))] px-3.5">
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-normal text-[color:color-mix(in_srgb,var(--accent)_80%,var(--overlay-ink))]">
              开始使用 <ArrowRight size={16} className="shrink-0" />
            </span>
          </div>
        </div>
        <Btn v="ghost" aria-describedby={desc ? descriptionId : undefined} onClick={() => onOpen(entry)}
          onPointerEnter={(e) => {
            if (e.pointerType === 'touch') return
            setHovered(true)
            setDismissed(false)
          }}
          onPointerLeave={() => setHovered(false)}
          onFocus={(e) => {
            if (!e.currentTarget.matches(':focus-visible')) return
            setFocused(true)
            setDismissed(false)
          }}
          onBlur={() => setFocused(false)}
          className="absolute inset-0 z-20 h-full! w-full cursor-pointer rounded-lg! hover:bg-transparent! focus-visible:ring-accent/60! focus-visible:ring-inset active:scale-100! active:bg-transparent!">
          <span className="sr-only">{title} {tag?.label} 开始使用</span>
        </Btn>
      </div>
    </Panel>
  )
}

/** 一级入口页：与万象画布一级页同构 —— 顶部特殊标题 + 按钮矩阵（主入口 + 2×2）+ 最近使用 / 最近项目 */
export default function HubHome({ brand, slogan, main, featured, tools, placeholders = 0, layout = 'split', onOpen, recentTitle = '最近使用', recent, onViewAll, recentRows, empty = '还没有使用记录，从上方入口开始创作', after, footer }: Props) {
  const compact = useCompact()
  const { PAD, USABLE } = useGrid()
  const [clipped, setClipped] = useState(false)
  const [near, setNear] = useState(false) // 指针位于底部 120px 区域
  const [wheel, setWheel] = useState(false) // 向下滚动滚轮（向上滚动收回）
  const fixedRows = recentRows !== undefined || !!featured
  const reveal = !fixedRows && !!onViewAll && clipped && (near || wheel)

  return (
    <div
      className={`g-sec relative pb-6 ${fixedRows ? 'min-h-[var(--app-vh)] content-start' : 'h-[var(--app-vh)] [overflow-y:clip]'}`}
      style={fixedRows ? undefined : { gridTemplateRows: 'auto auto auto minmax(0, 1fr)' }}
      onPointerMove={fixedRows ? undefined : (e) => setNear(e.currentTarget.getBoundingClientRect().bottom - e.clientY <= 120)}
      onPointerLeave={fixedRows ? undefined : () => setNear(false)}
      onWheel={fixedRows ? undefined : (e) => e.deltaY && setWheel(e.deltaY > 0)}
    >
      <div aria-hidden className="pointer-events-none absolute inset-y-0 -z-0 bg-[var(--canvas-bg)]" style={{ left: -PAD, right: -PAD }}>
        <div className="hero-glow absolute inset-x-0 top-0 h-[480px]" />
      </div>

      <header className="anim-fade-up relative pt-16 pb-12 text-center">
        <h1 className="t-hero">
          <span className="text-brand mr-6">{brand}</span>
          {slogan}
        </h1>
      </header>

      {/* 入口矩阵共享流光交互 */}
      <GlowGrid className="g-row relative" radius={320} style={layout === 'grid' ? nn(8, 12, USABLE < 1024) : undefined}>
        {layout === 'grid' ? (
          [main, ...tools].map((entry) => <GridEntry key={entry.id} entry={entry} onOpen={onOpen} />)
        ) : layout === 'stack' ? (
          <>
            <button
              data-glow
              onClick={() => onOpen(main)}
              className="group/t relative flex min-h-[184px] flex-col items-center justify-center overflow-hidden rounded-lg border border-fg/18 bg-surface p-6 text-center shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.99]"
              style={nn(24, 24, compact)}
            >
              <AuroraBg speed={6} />
              <div aria-hidden className="dot-grid absolute inset-0 opacity-70" />
              <GlowLayers />
              <span className="relative mb-5 grid size-14 place-items-center rounded-md bg-fg text-bg shadow-[var(--shadow-glow)] transition-transform duration-300 ease-[var(--ease-spring)] group-hover/t:scale-110">
                <main.icon size={32} />
              </span>
              <span className="relative text-[24px] font-bold tracking-[-0.02em]">{main.title}</span>
              {main.desc && <span className="relative mt-1.5 text-[13px] text-fg-2">{main.desc}</span>}
            </button>

            <div
              className="grid gap-4"
              style={{ gridColumn: '1 / -1', gridTemplateColumns: `repeat(${tools.length}, minmax(0, 1fr))` }}
            >
              {tools.map((t) => (
                <button
                  key={t.id}
                  data-glow
                  onClick={() => onOpen(t)}
                  className="group/t relative flex h-16 items-center justify-center gap-3 overflow-hidden rounded-lg border border-fg/18 bg-surface px-4 shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.99]"
                >
                  {t.tint && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(150deg, color-mix(in srgb, ${t.tint} 16%, transparent), color-mix(in srgb, ${t.tint} 4%, transparent) 55%, transparent)`,
                      }}
                    />
                  )}
                  <div aria-hidden className="dot-grid absolute inset-0 opacity-60" />
                  <GlowLayers />
                  <t.icon
                    size={20}
                    className={`relative shrink-0 transition-transform duration-200 ease-[var(--ease-ui8)] group-hover/t:scale-110 ${t.color ?? ''}`}
                  />
                  <span className="relative truncate text-[15px] leading-none font-semibold tracking-[-0.01em] transition-colors group-hover/t:text-accent">
                    {t.title}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            {(featured ? [main, featured] : [main]).map((entry) => (
            <button key={entry.id} data-glow onClick={() => onOpen(entry)} className={`group/t relative flex flex-col items-center justify-center overflow-hidden rounded-lg bg-surface p-7 text-center shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.99] ${featured ? 'min-h-[184px]' : 'row-span-2 min-h-[288px] border border-fg/18'}`} style={nn(12, 12, compact)}>
              <AuroraBg speed={6} />
              <div aria-hidden className="dot-grid absolute inset-0 opacity-70" />
              <GlowLayers />
              <span className="relative mb-5 grid size-14 place-items-center rounded-md bg-fg text-bg shadow-[var(--shadow-glow)] transition-transform duration-300 ease-[var(--ease-spring)] group-hover/t:scale-110">
                <entry.icon size={32} />
              </span>
              <span className="relative text-[24px] font-bold tracking-[-0.02em]">{entry.title}</span>
              {entry.desc && <span className="relative mt-1.5 text-[13px] text-fg-2">{entry.desc}</span>}
            </button>
            ))}
            {tools.map((t) => (
              <button key={t.id} data-glow onClick={() => onOpen(t)} className="group/t relative flex min-h-[136px] flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border border-fg/18 bg-surface p-5 text-center shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.99]" style={nn(6, 6, compact)}>
                {/* 淡渐变：取图标主色自左上角向右下渐隐 */}
                {t.tint && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${t.tint} 16%, transparent), color-mix(in srgb, ${t.tint} 4%, transparent) 55%, transparent)` }} />}
                <div aria-hidden className="dot-grid absolute inset-0 opacity-60" />
                <GlowLayers />
                <t.icon size={32} className={`relative transition-transform duration-200 ease-[var(--ease-ui8)] group-hover/t:scale-110 ${t.color ?? ''}`} />
                <span className="relative text-[16px] font-semibold tracking-[-0.01em] transition-colors group-hover/t:text-accent">{t.title}</span>
              </button>
            ))}
            {/* 幽灵占位：低透明虚线框 + 极弱图标与文字，不参与流光交互，不抢正常入口的视觉焦点 */}
            {Array.from({ length: placeholders }, (_, i) => (
              <div key={`ph${i}`} aria-hidden className="flex min-h-[136px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-2 text-fg-3 select-none" style={nn(6, 6, compact)}>
                {/* 透明度只作用于图标与文字，边框单独由 border-line-2 控制 */}
                <Plus size={20} strokeWidth={1.5} className="opacity-50" />
                <span className="text-[12px] opacity-50">敬请期待</span>
              </div>
            ))}
          </>
        )}
      </GlowGrid>

      {footer ?? (
        <div className="relative mt-6 flex items-center justify-between">
          <h2 className="text-[18px] font-bold tracking-[-0.02em]">{recentTitle}</h2>
          {onViewAll && (
            <Btn v="ghost" s="sm" onClick={onViewAll}>
              查看全部
              <ArrowRight size={16} />
            </Btn>
          )}
        </div>
      )}
      {footer ? null : recent?.length && fixedRows ? (
        <div className="relative">
          <AutoGrid rows={recentRows}>{recent}</AutoGrid>
        </div>
      ) : recent?.length ? (
        <div className="relative flex min-h-0 flex-col">
          <AutoGrid fill onClip={setClipped} className="flex-1">
            {recent}
          </AutoGrid>
          {/* 有隐藏卡片时：指针进入底部 120px 或向下滚动滚轮，自卡片列表底部向上推出 */}
          {onViewAll && (
            <div className={`absolute inset-x-0 bottom-0 z-[2] flex justify-center transition-[opacity,translate] duration-300 ease-[var(--ease-ui8)] ${reveal ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
              <Btn v="outline" tabIndex={reveal ? 0 : -1} className="bg-surface shadow-[var(--shadow-4)]" onClick={onViewAll}>
                查看全部
              </Btn>
            </div>
          )}
        </div>
      ) : (
        <div className="relative min-h-0">
          <Empty>{empty}</Empty>
        </div>
      )}
      {after}
    </div>
  )
}
