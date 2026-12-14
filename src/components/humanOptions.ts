/** 数字人年龄段全局唯一选项；音色年龄段沿用同一分类。 */
export const HUMAN_AGES = ['儿童', '少年', '成年', '老年'] as const

/** 兼容历史数字人的旧年龄段：青年 / 中年统一归入成年。 */
export function humanAgeOf(value?: string) {
  if (value === '青年' || value === '中年') return '成年'
  return HUMAN_AGES.includes(value as (typeof HUMAN_AGES)[number]) ? value! : '成年'
}
