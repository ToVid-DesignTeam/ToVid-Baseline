import { Flame, GraduationCap } from '@/aurora-kit'
import { ComingSoon } from './ComingSoon'

/** 社区 · 电商Agent学院（敬请期待） */
export function AcademyPage() {
  return <ComingSoon title="电商Agent学院" icon={GraduationCap} desc="系统学习电商 Agent 的搭建与实战玩法，课程正在筹备中，上线后第一时间通知你。" />
}

/** 社区 · 爆款公式（敬请期待） */
export function FormulaPage() {
  return <ComingSoon title="爆款公式" icon={Flame} desc="沉淀高转化短视频的结构与套路，一键套用爆款公式，即将上线。" />
}
