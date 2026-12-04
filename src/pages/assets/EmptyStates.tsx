import type { CSSProperties } from 'react'
import { ASSET_TONE, ActionBtn, MediaBlank, Plus, Sparkles, WxUploadAsset } from '@/aurora-kit'
import { rootOf, type RootId } from './store'

/** 主题色按比例与透明混合 */
const mix = (c: string, p: number) => `color-mix(in srgb, ${c} ${p}%, transparent)`

/**
 * 新建文件夹占位（文件夹区为空时，放在 AssetCard 缩略区内）：浅色文件夹剪影——右上露出一截稍深的后层边条，
 * 主体左侧标签以平滑折角下沉（与毛玻璃文件夹的底板轮廓一致）；封面中央为加号 + 标题 + 说明，
 * 默认中性灰，悬浮卡片时加号与标题变为资产库主题色，整体轻微上浮。
 */
export function NewFolderArt({ root, title, sub }: { root: RootId; title: string; sub: string }) {
  const c = ASSET_TONE[root].color
  return (
    <div className="relative aspect-[5/4] h-[94%] transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/c:-translate-y-1" style={{ '--nf-tone': c } as CSSProperties}>
      <svg viewBox="0 0 160 128" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        <path d="M92 10 H148 Q156 10 156 18 V24 H92 Z" style={{ fill: mix(c, 22) }} />
        <path d="M0 16 Q0 4 12 4 H56 C63 4 66 6 70 10 C74 14 77 17 85 17 H148 Q160 17 160 29 V116 Q160 128 148 128 H12 Q0 128 0 116 Z" style={{ fill: mix(c, 10) }} />
      </svg>
      {/* 封面内容：位于主体（标签下方）区域内居中 */}
      <div className="absolute inset-x-0 top-[13%] bottom-0 flex flex-col items-center justify-center px-4 text-center">
        <Plus size={32} aria-hidden className="text-fg-3 transition-colors duration-200 group-hover/c:text-[var(--nf-tone)]" />
        <p className="mt-2 text-[14px] leading-5 font-semibold text-fg-2 transition-colors duration-200 group-hover/c:text-[var(--nf-tone)]">{title}</p>
        <p className="mt-1 text-[12px] leading-[18px] text-fg-3">{sub}</p>
      </div>
    </div>
  )
}

/** 空状态插图：倾斜的品牌灰色烙印卡片 + 虚线轨道（后半在卡片后、前半压在卡片上）+ 两颗星点 */
function EmptyArt() {
  return (
    <div className="relative grid size-28 place-items-center" aria-hidden>
      <svg viewBox="0 0 112 112" className="absolute inset-0 size-full -rotate-12 text-fg-3/40">
        <ellipse cx="56" cy="62" rx="50" ry="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 5" strokeLinecap="round" />
      </svg>
      <div className="relative size-16 -rotate-12 overflow-hidden rounded-lg shadow-[var(--shadow-2)]">
        <MediaBlank size={32} />
      </div>
      <svg viewBox="0 0 112 112" className="absolute inset-0 size-full -rotate-12 text-fg-3/40">
        <path d="M6 62 A50 20 0 0 0 106 62" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 5" strokeLinecap="round" />
      </svg>
      <Sparkles size={16} className="absolute top-3 left-4 text-accent/50" />
      <Sparkles size={16} className="absolute right-3 bottom-5 scale-75 text-accent/30" />
    </div>
  )
}

/** 各资产库空状态说明与主操作（素材库为上传，商品库 / 数字人为新建） */
const descOf = (root: RootId) =>
  root === 'material' ? '上传视频、图片或音频，素材会出现在这里，创作时可直接调用' : root === 'human' ? '新建数字人形象，创作时可直接作为出镜人物' : '新建商品并上传多角度商品图，创作时可直接引用'

/**
 * 资产区空状态（当前目录没有任何资产，且未在搜索 / 筛选时）：插图 + 标题 + 说明 + 主操作。
 * 主操作颜色取当前资产库主题色，与顶栏主按钮一致；onAction 由页面传入（含存储空间已满拦截）。
 */
export function EmptyAssets({ root, inFolder, onAction }: { root: RootId; inFolder: boolean; onAction: () => void }) {
  const r = rootOf(root)
  const material = root === 'material'
  return (
    <div className="anim-fade-up flex flex-col items-center rounded-lg bg-surface px-6 py-16 text-center">
      <EmptyArt />
      <p className="mt-5 text-[14px] font-semibold text-fg">{inFolder ? '这个文件夹还是空的' : `这里还没有${r.item}`}</p>
      <p className="mt-1.5 text-[12px] text-fg-3">{descOf(root)}</p>
      <div className="mt-5">
        <ActionBtn primary={ASSET_TONE[root].primary} icon={material ? <WxUploadAsset size={16} /> : <Plus size={16} />} onClick={onAction}>
          {material ? '上传素材' : `新建${r.item}`}
        </ActionBtn>
      </div>
    </div>
  )
}
