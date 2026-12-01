import { Tag } from '@/aurora-kit'
import { PLANS } from '@/pages/recharge/data'
import type { SpaceInfo, Tier } from './user'

/** 会员版本名称（与充值中心套餐卡片一致，如「创作者版」「团队版」） */
export const tierName = (t: Tier) => PLANS.find((p) => p.tier === t)?.name ?? `${t}会员`

/**
 * 会员版本标签（用户名称后，头像浮层 / 导航用户卡片 / 个人信息页共用）：只显示文字，随当前空间变化。
 * 个人 体验版 / 个人版 / 创作者版（success）· 企业 团队版 / 旗舰版（accent）
 */
export default function VersionTag({ s }: { s: SpaceInfo }) {
  return <Tag tone={s.kind === 'enterprise' ? 'accent' : 'success'}>{tierName(s.tier)}</Tag>
}
