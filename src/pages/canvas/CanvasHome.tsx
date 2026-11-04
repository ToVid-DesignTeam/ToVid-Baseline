import { useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, AuroraBg, AutoGrid, Btn, GlowGrid, GlowLayers, Image as ImageIcon, Plus, ScrollText, Video, WandSparkles, nn, useCompact, useGrid, type LucideIcon } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { CanvasCard } from './Cards'
import { createCanvas, useCanvasStore, type TemplateId } from './store'

// 图标色取功能色令牌：与画布节点类型色保持一致（图片 pink · 视频 violet · 脚本 info）
const QUICK: { id: TemplateId; title: string; icon: LucideIcon; color: string; tint: string }[] = [
  { id: 't2i', title: '文生图', icon: ImageIcon, color: 'text-pink', tint: 'var(--pink)' },
  { id: 'i2i', title: '图生图', icon: WandSparkles, color: 'text-warning', tint: 'var(--warning)' },
  { id: 'video', title: '视频生成', icon: Video, color: 'text-violet', tint: 'var(--violet)' },
  { id: 'script', title: '脚本生成', icon: ScrollText, color: 'text-info', tint: 'var(--info)' },
]

const open = (template?: TemplateId) => navigate(`canvas/edit/${createCanvas({ template })}`)

/** 万象画布 · 任务列表（一级页面）：无顶栏，顶部中心特殊标题 + 按钮矩阵 + 最近项目 */
export default function CanvasHome() {
  const compact = useCompact()
  const { PAD } = useGrid()
  const { canvases } = useCanvasStore()
  const [clipped, setClipped] = useState(false)
  const [near, setNear] = useState(false) // 指针位于底部 120px 区域
  const [wheel, setWheel] = useState(false) // 向下滚动滚轮（向上滚动收回）
  const reveal = clipped && (near || wheel)
  const recent = useMemo(() => [...canvases].sort((a, b) => b.createdAt - a.createdAt), [canvases])

  // 只裁切垂直方向：背景层需向左右外扩到栅格边距之外（铺满内容区）
  // 整页一屏高、不滚动：最后一行（最近项目卡片区）占满剩余高度，底部留 24
  return (
    <div
      className="g-sec relative h-[var(--app-vh)] pb-6 [overflow-y:clip]"
      style={{ gridTemplateRows: 'auto auto auto minmax(0, 1fr)' }}
      onPointerMove={(e) => setNear(e.currentTarget.getBoundingClientRect().bottom - e.clientY <= 120)}
      onPointerLeave={() => setNear(false)}
      onWheel={(e) => e.deltaY && setWheel(e.deltaY > 0)}
    >
      {/* 背景：--canvas-bg 铺满内容区 + 顶部中心 Hero Glow */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 -z-0 bg-[var(--canvas-bg)]" style={{ left: -PAD, right: -PAD }}>
        <div className="hero-glow absolute inset-x-0 top-0 h-[480px]" />
      </div>

      {/* 距顶 64；距按钮矩阵 = pb 48 + 栅格行距 16 = 64 */}
      <header className="anim-fade-up relative pt-16 pb-12 text-center">
        <h1 className="t-hero">
          <span className="text-brand mr-6">万象画布</span>
          可视化编辑爆款作品
        </h1>
      </header>

      {/* 按钮矩阵：新建画布 50% + 快速入口 2×2，共享流光交互 */}
      <GlowGrid className="g-row relative" radius={320}>
        <button data-glow onClick={() => open()} className="group/t relative row-span-2 flex min-h-[288px] flex-col items-center justify-center overflow-hidden rounded-lg border border-fg/18 bg-surface p-7 text-center shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.99]" style={nn(12, 12, compact)}>
          <AuroraBg speed={6} />
          <div aria-hidden className="dot-grid absolute inset-0 opacity-70" />
          <GlowLayers />
          <span className="relative mb-5 grid size-14 place-items-center rounded-md bg-fg text-bg shadow-[var(--shadow-glow)] transition-transform duration-300 ease-[var(--ease-spring)] group-hover/t:scale-110">
            <Plus size={32} />
          </span>
          <span className="relative text-[24px] font-bold tracking-[-0.02em]">新建画布</span>
          <span className="relative mt-1.5 text-[13px] text-fg-2">从空白画布开始，自由搭建节点工作流</span>
        </button>
        {QUICK.map((q) => (
          <button key={q.id} data-glow onClick={() => open(q.id)} className="group/t relative flex min-h-[136px] flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border border-fg/18 bg-surface p-5 text-center shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.99]" style={nn(6, 6, compact)}>
            {/* 淡渐变：取图标主色自左上角向右下渐隐，提升入口视觉权重 */}
            <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${q.tint} 16%, transparent), color-mix(in srgb, ${q.tint} 4%, transparent) 55%, transparent)` }} />
            <div aria-hidden className="dot-grid absolute inset-0 opacity-60" />
            <GlowLayers />
            <q.icon size={32} className={`relative transition-transform duration-200 ease-[var(--ease-ui8)] group-hover/t:scale-110 ${q.color}`} />
            <span className="relative text-[16px] font-semibold tracking-[-0.01em] transition-colors group-hover/t:text-accent">{q.title}</span>
          </button>
        ))}
      </GlowGrid>

      {/* 最近项目 */}
      <div className="relative mt-6 flex items-center justify-between">
        <h2 className="text-[18px] font-bold tracking-[-0.02em]">最近项目</h2>
        <Btn v="ghost" s="sm" onClick={() => navigate('canvas/all')}>
          查看全部
          <ArrowRight size={16} />
        </Btn>
      </div>
      {recent.length ? (
        // 自适应列数（最多 5 列）；按剩余高度自动填充行数，超出时底部渐隐
        <div className="relative flex min-h-0 flex-col">
          <AutoGrid fill onClip={setClipped} className="flex-1">
            {recent.map((c) => (
              <CanvasCard key={c.id} c={c} />
            ))}
          </AutoGrid>
          {/* 有隐藏卡片时：指针进入底部 120px 或向下滚动滚轮，自卡片列表底部向上推出 */}
          <div className={`absolute inset-x-0 bottom-0 z-[2] flex justify-center transition-[opacity,translate] duration-300 ease-[var(--ease-ui8)] ${reveal ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
            <Btn v="outline" tabIndex={reveal ? 0 : -1} className="bg-surface shadow-[var(--shadow-4)]" onClick={() => navigate('canvas/all')}>
              查看全部
            </Btn>
          </div>
        </div>
      ) : (
        <Empty>还没有画布，点击上方「新建画布」开始创作</Empty>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="relative grid h-40 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">{children}</div>
}
