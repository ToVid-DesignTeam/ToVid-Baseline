/** 批量复刻步骤：选择爆款 → 批量复刻 → 生成配置 → 生成结果（选择爆款复用逆向工坊步骤，序号与 STEP.select / STEP.workshop 一致） */
export const STEPS = ['选择爆款', '批量复刻', '生成配置', '生成结果'] as const
export const BSTEP = { select: 0, replicate: 1, config: 2, result: 3 } as const
