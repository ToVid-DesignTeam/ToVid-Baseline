import { Flame } from '@/aurora-kit'
import AcademyModule from './academy'
import { ComingSoon } from './ComingSoon'

/** 社区 · 电商Agent学院 */
export function AcademyPage() {
  return <AcademyModule />
}

/** 社区 · 爆款公式（敬请期待） */
export function FormulaPage() {
  return <ComingSoon title="爆款公式" icon={Flame} desc="沉淀高转化短视频的结构与套路，一键套用爆款公式，即将上线。" />
}
