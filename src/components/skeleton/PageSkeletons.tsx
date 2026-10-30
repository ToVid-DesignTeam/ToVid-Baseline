import type { ComponentType } from 'react'
import { AutoGrid, nn, useCompact } from '@/aurora-kit'
import { SkeletonBlock, SkeletonImage, SkeletonText } from './SkeletonBase'

/* ================= 公共局部骨架片段（仅由原子组件拼装） ================= */

/** 瀑布流视频卡片骨架（灵感中心 / 精选作品共用） */
function MasonryFeedSkeleton() {
  const colRatios: [string, string][] = [
    ['9 / 16', '4 / 3'],
    ['1 / 1', '9 / 16'],
    ['3 / 4', '1 / 1'],
    ['9 / 16', '3 / 4'],
  ]
  return (
    <AutoGrid min={232} max={5} gap={16}>
      {colRatios.map(([r1, r2], colIdx) => (
        <div key={colIdx} className="flex flex-col gap-4">
          {[r1, r2].map((ratio, i) => (
            <div key={i} className="flex flex-col gap-2.5">
              <SkeletonImage ratio={ratio} borderRadius="md" />
              <SkeletonText lines={2} lineHeight={14} gap={6} lastWidth="62%" />
              <div className="flex items-center gap-2.5 pt-0.5">
                <SkeletonBlock width={40} height={40} borderRadius="full" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <SkeletonBlock width="55%" height={12} borderRadius="xs" />
                  <SkeletonBlock width="75%" height={11} borderRadius="xs" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </AutoGrid>
  )
}

/** 1. 灵感中心（#/inspiration）1:1 结构骨架 */
export function InspirationSkeleton() {
  return (
    <div aria-busy aria-label="灵感中心加载中" className="g-sec relative content-start pb-10">
      {/* TopBar */}
      <div className="mt-6 flex h-9 items-center justify-between">
        <SkeletonBlock width={88} height={24} borderRadius="xs" />
        <SkeletonBlock width={208} height={36} borderRadius="sm" />
      </div>
      {/* Hero 标题区 */}
      <header className="flex flex-col items-center pt-10 pb-14 text-center">
        <SkeletonBlock width={340} height={48} borderRadius="sm" />
        <SkeletonText lines={1} width={480} lineHeight={16} className="mt-4" />
        <div className="mt-8 flex items-center justify-center gap-8">
          <div className="flex flex-col items-center gap-2">
            <SkeletonBlock width={84} height={24} borderRadius="xs" />
            <SkeletonBlock width={56} height={12} borderRadius="xs" />
          </div>
          <span className="h-8 w-px bg-line-2" />
          <div className="flex flex-col items-center gap-2">
            <SkeletonBlock width={64} height={24} borderRadius="xs" />
            <SkeletonBlock width={56} height={12} borderRadius="xs" />
          </div>
        </div>
      </header>
      <MasonryFeedSkeleton />
    </div>
  )
}

/** 2. 精选作品（#/featured）1:1 结构骨架 */
export function FeaturedSkeleton() {
  return (
    <div aria-busy aria-label="精选作品加载中" className="g-sec relative content-start pb-10">
      {/* TopBar：左侧分类下划线选项卡 + 右侧常驻搜索框 */}
      <div className="mt-6 flex h-9 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          {[44, 60, 60, 60, 60, 60].map((w, i) => (
            <SkeletonBlock key={i} width={w} height={20} borderRadius="xs" />
          ))}
        </div>
        <SkeletonBlock width={256} height={36} borderRadius="sm" />
      </div>
      {/* Hero 标题区 */}
      <header className="flex flex-col items-center pt-10 pb-14 text-center">
        <SkeletonBlock width={380} height={48} borderRadius="sm" />
        <SkeletonText lines={1} width={540} lineHeight={16} className="mt-4" />
      </header>
      <MasonryFeedSkeleton />
    </div>
  )
}

/** 3. 资产库（#/assets）1:1 结构骨架 */
export function AssetsSkeleton() {
  return (
    <div aria-busy aria-label="资产库加载中" className="g-sec content-start pb-10">
      {/* TopBar */}
      <div className="mt-6 flex h-9 items-center justify-between gap-4">
        <SkeletonBlock width={96} height={24} borderRadius="xs" />
        <div className="flex items-center gap-2">
          {[36, 72, 84, 104, 96, 88].map((w, i) => (
            <SkeletonBlock key={i} width={w} height={36} borderRadius="sm" />
          ))}
        </div>
      </div>
      {/* 左目录树 + 右资产网格 */}
      <div className="flex min-w-0 items-start gap-6">
        <aside className="flex h-[calc(100vh-110px)] w-60 shrink-0 flex-col gap-3 border-r border-line pr-4">
          <SkeletonBlock width="100%" height={40} borderRadius="sm" />
          <div className="flex flex-1 flex-col gap-2 rounded-lg bg-surface p-2.5">
            <SkeletonBlock width="100%" height={36} borderRadius="sm" />
            <div className="space-y-1.5 pl-4">
              {Array.from({ length: 5 }, (_, i) => (
                <SkeletonBlock key={i} width={`${78 - (i % 3) * 10}%`} height={28} borderRadius="xs" />
              ))}
            </div>
            <div className="mt-auto space-y-2 pt-2">
              {[1, 2, 3].map((k) => (
                <SkeletonBlock key={k} width="100%" height={36} borderRadius="sm" />
              ))}
            </div>
          </div>
        </aside>
        <main className="flex min-w-0 flex-1 flex-col gap-3">
          <AutoGrid min={196} max={8} gap={8} className="-mx-2">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 p-2">
                <SkeletonImage ratio="4 / 3" borderRadius="md" />
                <SkeletonBlock width="70%" height={14} borderRadius="xs" />
                <SkeletonBlock width="45%" height={12} borderRadius="xs" />
              </div>
            ))}
          </AutoGrid>
        </main>
      </div>
    </div>
  )
}

/** Hub 入口矩阵骨架（万象智作 / 万象画布 / 百宝箱共用 50% 主入口 + 2×2 次要入口） */
function HubMatrixSkeleton({ extraTools = 0 }: { extraTools?: number }) {
  const compact = useCompact()
  return (
    <div className="g-row">
      <div
        className="row-span-2 flex min-h-[288px] flex-col items-center justify-center gap-3 rounded-lg bg-surface p-7 shadow-[var(--shadow-card)]"
        style={nn(12, 12, compact)}
      >
        <SkeletonBlock width={56} height={56} borderRadius="md" />
        <SkeletonBlock width={128} height={24} borderRadius="xs" className="mt-2" />
        <SkeletonBlock width={240} height={14} borderRadius="xs" />
      </div>
      {Array.from({ length: 4 + extraTools }, (_, i) => (
        <div
          key={i}
          className="flex min-h-[136px] flex-col items-center justify-center gap-3 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]"
          style={nn(6, 6, compact)}
        >
          <SkeletonBlock width={32} height={32} borderRadius="sm" />
          <SkeletonBlock width={84} height={16} borderRadius="xs" />
        </div>
      ))}
    </div>
  )
}

/** 4. 万象智作（#/smart-create）1:1 结构骨架 */
export function SmartCreateSkeleton() {
  return (
    <div aria-busy aria-label="万象智作加载中" className="g-sec min-h-screen content-start pb-6">
      <header className="flex flex-col items-center pt-16 pb-12 text-center">
        <SkeletonBlock width={380} height={48} borderRadius="sm" />
      </header>
      <HubMatrixSkeleton />
      <div className="mt-6 flex items-center justify-between">
        <SkeletonBlock width={88} height={20} borderRadius="xs" />
        <SkeletonBlock width={72} height={28} borderRadius="xs" />
      </div>
      <AutoGrid rows={1}>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="space-y-2.5">
            <SkeletonImage ratio="16 / 9" borderRadius="md" />
            <div className="space-y-1.5 px-1">
              <SkeletonBlock width="75%" height={14} borderRadius="xs" />
              <SkeletonBlock width="45%" height={12} borderRadius="xs" />
            </div>
          </div>
        ))}
      </AutoGrid>
      <div className="mt-8 flex items-center justify-between">
        <SkeletonBlock width={88} height={20} borderRadius="xs" />
        <SkeletonBlock width={72} height={28} borderRadius="xs" />
      </div>
      <AutoGrid rows={1}>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="space-y-2.5">
            <SkeletonImage ratio="9 / 16" borderRadius="md" />
            <SkeletonText lines={2} lineHeight={13} gap={6} />
          </div>
        ))}
      </AutoGrid>
    </div>
  )
}

/** 5. 万象画布（#/canvas）1:1 结构骨架 */
export function CanvasSkeleton() {
  return (
    <div aria-busy aria-label="万象画布加载中" className="g-sec h-screen content-start pb-6 [overflow-y:clip]">
      <header className="flex flex-col items-center pt-16 pb-12 text-center">
        <SkeletonBlock width={400} height={48} borderRadius="sm" />
      </header>
      <HubMatrixSkeleton />
      <div className="mt-6 flex items-center justify-between">
        <SkeletonBlock width={88} height={20} borderRadius="xs" />
        <SkeletonBlock width={72} height={28} borderRadius="xs" />
      </div>
      <AutoGrid rows={1}>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="space-y-2.5">
            <SkeletonImage ratio="16 / 9" borderRadius="md" />
            <div className="space-y-1.5 px-1">
              <SkeletonBlock width="72%" height={14} borderRadius="xs" />
              <SkeletonBlock width="48%" height={12} borderRadius="xs" />
            </div>
          </div>
        ))}
      </AutoGrid>
    </div>
  )
}

/** 6. 一键梦工厂（#/dream-factory，默认进入任务详情页）1:1 结构骨架 */
export function DreamFactorySkeleton() {
  const compact = useCompact()
  return (
    <div aria-busy aria-label="一键梦工厂加载中" className="g-sec content-start pb-6">
      {/* TopBar：任务详情 / 产能看板 */}
      <div className="mt-6 flex h-9 items-center gap-6">
        <SkeletonBlock width={68} height={20} borderRadius="xs" />
        <SkeletonBlock width={68} height={20} borderRadius="xs" />
      </div>
      {/* 三栏任务详情工作台 */}
      <div className="g-row" style={{ height: 'calc(100vh - 110px)', minHeight: 560 }}>
        {/* 左：任务列表 */}
        <section
          className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]"
          style={nn(5, 6, compact)}
        >
          <div className="mb-3 flex items-center justify-between">
            <SkeletonBlock width={84} height={18} borderRadius="xs" />
            <SkeletonBlock width={76} height={28} borderRadius="xs" />
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-md bg-surface-2 p-3">
                <SkeletonBlock width={40} height={40} borderRadius="sm" />
                <div className="min-w-0 flex-1 space-y-2">
                  <SkeletonBlock width="78%" height={14} borderRadius="xs" />
                  <SkeletonBlock width="52%" height={11} borderRadius="xs" />
                </div>
              </div>
            ))}
          </div>
        </section>
        {/* 右：工作流群聊实况（70%）+ 任务配置（30%） */}
        <div
          className="flex min-h-0 overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]"
          style={nn(19, 18, compact)}
        >
          <div className="flex flex-[7] flex-col border-r border-line p-5">
            <div className="grid grid-cols-3 gap-3 pb-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2.5 rounded-md bg-surface-2 p-2.5">
                  <SkeletonBlock width={36} height={36} borderRadius="full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <SkeletonBlock width="70%" height={13} borderRadius="xs" />
                    <SkeletonBlock width="48%" height={11} borderRadius="xs" />
                  </div>
                </div>
              ))}
            </div>
            <div className="h-px bg-line" />
            <div className="flex-1 space-y-5 pt-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <SkeletonBlock width={32} height={32} borderRadius="full" />
                  <div className="w-full max-w-[440px] space-y-2 rounded-md bg-surface-2 p-3.5">
                    <SkeletonBlock width={120} height={12} borderRadius="xs" />
                    <SkeletonText lines={2} lineHeight={13} gap={6} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-[3] flex-col gap-4 p-5">
            <SkeletonBlock width={96} height={18} borderRadius="xs" />
            <SkeletonBlock width="100%" height={68} borderRadius="md" />
            <SkeletonBlock width="100%" height={68} borderRadius="md" />
            <SkeletonBlock width="100%" height={120} borderRadius="md" />
            <SkeletonBlock width="100%" height={40} borderRadius="sm" />
            <SkeletonBlock width="100%" height={40} borderRadius="sm" className="mt-auto" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** 7. 百宝箱（#/toolbox）1:1 结构骨架 */
export function ToolboxSkeleton() {
  return (
    <div aria-busy aria-label="百宝箱加载中" className="g-sec min-h-screen content-start pb-6">
      <header className="flex flex-col items-center pt-16 pb-12 text-center">
        <SkeletonBlock width={360} height={48} borderRadius="sm" />
      </header>
      <HubMatrixSkeleton extraTools={4} />
    </div>
  )
}

/** 8. 我的作品（#/works）1:1 结构骨架 */
export function WorksSkeleton() {
  return (
    <div aria-busy aria-label="我的作品加载中" className="g-sec content-start pb-10">
      {/* TopBar */}
      <div className="mt-6 flex h-9 items-center justify-between gap-4">
        <SkeletonBlock width={88} height={24} borderRadius="xs" />
        <div className="flex items-center gap-2">
          {[36, 72, 84, 88].map((w, i) => (
            <SkeletonBlock key={i} width={w} height={36} borderRadius="sm" />
          ))}
        </div>
      </div>
      {/* 多维筛选面板 */}
      <div className="space-y-3 rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
        {Array.from({ length: 4 }, (_, r) => (
          <div key={r} className="flex items-center gap-2">
            <SkeletonBlock width={64} height={20} borderRadius="xs" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 6 }, (__, c) => (
                <SkeletonBlock key={c} width={68} height={26} borderRadius="xs" />
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* 作品卡片网格 */}
      <AutoGrid min={196} max={8} gap={8} className="-mx-2">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex flex-col items-center gap-2 p-2">
            <SkeletonImage ratio="4 / 3" borderRadius="md" />
            <SkeletonBlock width="72%" height={14} borderRadius="xs" />
            <SkeletonBlock width="48%" height={12} borderRadius="xs" />
          </div>
        ))}
      </AutoGrid>
    </div>
  )
}

/** 9. 投放罗盘（#/ad-compass）1:1 结构骨架 */
export function AdCompassSkeleton() {
  const compact = useCompact()
  return (
    <div aria-busy aria-label="投放罗盘加载中" className="g-sec content-start pb-12">
      {/* TopBar */}
      <div className="mt-6 flex h-9 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <SkeletonBlock width={68} height={20} borderRadius="xs" />
          <SkeletonBlock width={68} height={20} borderRadius="xs" />
        </div>
        <div className="flex items-center gap-2">
          {[160, 208, 96].map((w, i) => (
            <SkeletonBlock key={i} width={w} height={36} borderRadius="sm" />
          ))}
        </div>
      </div>
      {/* 8 张 KPI 指标卡（4 列 × 2 行） */}
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
            <SkeletonBlock width={80} height={12} borderRadius="xs" />
            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="space-y-2">
                <SkeletonBlock width={112} height={28} borderRadius="xs" />
                <SkeletonBlock width={56} height={14} borderRadius="xs" />
              </div>
              <SkeletonBlock width={88} height={36} borderRadius="xs" />
            </div>
          </div>
        ))}
      </div>
      {/* 双图表区 */}
      <div className="g-row">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]" style={nn(12, 12, compact)}>
            <div className="mb-4 flex items-center justify-between">
              <SkeletonBlock width={120} height={18} borderRadius="xs" />
              <SkeletonBlock width={160} height={28} borderRadius="xs" />
            </div>
            <SkeletonBlock width="100%" height={240} borderRadius="md" />
          </div>
        ))}
      </div>
      {/* 计划数据明细表 */}
      <div className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
        <SkeletonBlock width={120} height={18} borderRadius="xs" className="mb-4" />
        <div className="space-y-2.5">
          <SkeletonBlock width="100%" height={40} borderRadius="xs" />
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonBlock key={i} width="100%" height={48} borderRadius="xs" />
          ))}
        </div>
      </div>
    </div>
  )
}

/** 10. 个人中心（#/profile）1:1 结构骨架 */
export function ProfileSkeleton() {
  return (
    <div aria-busy aria-label="个人中心加载中" className="g-sec content-start pb-10">
      {/* TopBar */}
      <div className="mt-6 flex h-9 items-center justify-between gap-4">
        <SkeletonBlock width={88} height={24} borderRadius="xs" />
        <div className="flex items-center gap-6">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonBlock key={i} width={64} height={20} borderRadius="xs" />
          ))}
        </div>
      </div>
      {/* 居中 880px 个人信息栏 */}
      <div className="mx-auto w-full max-w-[880px] space-y-4">
        <div className="flex flex-col items-center gap-3 py-4">
          <SkeletonBlock width={112} height={112} borderRadius="full" />
          <SkeletonBlock width={160} height={22} borderRadius="xs" />
          <SkeletonBlock width={104} height={14} borderRadius="xs" />
        </div>
        <SkeletonBlock width="100%" height={112} borderRadius="lg" />
        <div className="space-y-3 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
          <SkeletonBlock width={88} height={18} borderRadius="xs" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <SkeletonBlock width={36} height={36} borderRadius="sm" />
                <div className="space-y-1.5">
                  <SkeletonBlock width={96} height={14} borderRadius="xs" />
                  <SkeletonBlock width={148} height={12} borderRadius="xs" />
                </div>
              </div>
              <SkeletonBlock width={64} height={32} borderRadius="xs" />
            </div>
          ))}
        </div>
        <SkeletonBlock width="100%" height={48} borderRadius="sm" />
      </div>
    </div>
  )
}

/** 11. 充值（#/recharge）1:1 结构骨架 */
export function RechargeSkeleton() {
  return (
    <div aria-busy aria-label="充值中心加载中" className="g-sec content-start pb-16">
      {/* TopBar */}
      <div className="mt-6 flex h-9 items-center justify-between gap-4">
        <SkeletonBlock width={88} height={24} borderRadius="xs" />
        <div className="flex items-center gap-4">
          <SkeletonBlock width={144} height={18} borderRadius="xs" />
          <SkeletonBlock width={112} height={18} borderRadius="xs" />
        </div>
      </div>
      {/* 会员套餐购买/升级 */}
      <section className="pt-10">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <SkeletonBlock width={220} height={28} borderRadius="xs" />
          <SkeletonBlock width={320} height={14} borderRadius="xs" />
        </div>
        <AutoGrid min={208} max={5} gap={16} className="pt-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2.5">
                <SkeletonBlock width={40} height={40} borderRadius="full" />
                <SkeletonBlock width={96} height={18} borderRadius="xs" />
              </div>
              <SkeletonText lines={2} lineHeight={12} gap={6} />
              <SkeletonBlock width="100%" height={36} borderRadius="full" />
              <SkeletonBlock width={120} height={36} borderRadius="xs" />
              <SkeletonBlock width="100%" height={40} borderRadius="sm" />
              <div className="space-y-2.5 pt-2">
                {Array.from({ length: 6 }, (__, k) => (
                  <SkeletonBlock key={k} width={`${88 - (k % 3) * 10}%`} height={13} borderRadius="xs" />
                ))}
              </div>
            </div>
          ))}
        </AutoGrid>
      </section>
      {/* 影豆充值 */}
      <section className="pt-10">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <SkeletonBlock width={140} height={28} borderRadius="xs" />
          <SkeletonBlock width={360} height={14} borderRadius="xs" />
        </div>
        <AutoGrid min={208} max={5} gap={16}>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-3 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
              <SkeletonImage ratio="4 / 3" borderRadius="md" />
              <SkeletonBlock width={112} height={20} borderRadius="xs" />
              <SkeletonBlock width="100%" height={40} borderRadius="sm" />
            </div>
          ))}
        </AutoGrid>
      </section>
    </div>
  )
}

/** 11 个核心一级路由与专属结构骨架屏映射表 */
export const PAGE_SKELETONS: Record<string, ComponentType> = {
  inspiration: InspirationSkeleton,
  featured: FeaturedSkeleton,
  assets: AssetsSkeleton,
  'smart-create': SmartCreateSkeleton,
  canvas: CanvasSkeleton,
  'dream-factory': DreamFactorySkeleton,
  toolbox: ToolboxSkeleton,
  works: WorksSkeleton,
  'ad-compass': AdCompassSkeleton,
  profile: ProfileSkeleton,
  recharge: RechargeSkeleton,
}
