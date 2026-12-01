import { TIERS, type Tier } from './user'

/**
 * 会员等级徽章（星体演变：灰岩星体 / 科技行星 / 星芒核心 / 双星系统 / 耀金超新星）。
 * 图形为 src/assets/tier-emblems/{slug}-{size}.svg 静态文件，此处只按等级与尺寸引用，请勿在代码中重绘；
 * 修改设计请编辑 scripts/tier-emblems/art.tsx 后运行 `node scripts/tier-emblems/build.mjs` 重新生成。
 * 尺寸档位：16 剪影版（标签 / 行内）· 32 展示版（信息卡标题）· 48 大卡版（会员套餐卡）· 64 详情大图。
 */
export type EmblemSize = 16 | 32 | 48 | 64

const SLUG: Record<Tier, string> = { 免费体验: 'free', 个人: 'personal', 创作者: 'creator', 团队: 'team', 旗舰: 'flagship' }
const FILES = import.meta.glob<string>('../assets/tier-emblems/*.svg', { eager: true, import: 'default' })

export default function TierEmblem({ tier, size = 16, className = '' }: { tier: Tier; size?: EmblemSize; className?: string }) {
  const src = FILES[`../assets/tier-emblems/${SLUG[tier] ?? SLUG[TIERS[0]]}-${size}.svg`]
  return <img src={src} alt="" aria-hidden width={size} height={size} draggable={false} className={`inline-block shrink-0 select-none ${className}`} />
}

/** 企业年度方案徽章（与会员等级徽章同系列：启航 星座群 · 领航 北极星 · 定制 星冠），文件同目录 {slug}-{size}.svg */
export type EditionEmblemKind = 'launch' | 'navigator' | 'custom'
export function EditionEmblem({ kind, size = 16, className = '' }: { kind: EditionEmblemKind; size?: EmblemSize; className?: string }) {
  const src = FILES[`../assets/tier-emblems/${kind}-${size}.svg`]
  return <img src={src} alt="" aria-hidden width={size} height={size} draggable={false} className={`inline-block shrink-0 select-none ${className}`} />
}
