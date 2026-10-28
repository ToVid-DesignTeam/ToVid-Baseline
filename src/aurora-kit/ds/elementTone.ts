/**
 * 元素分类主题色（全系统唯一来源）：商品 pink · 人物 blue · 场景（背景）success · 道具 warning · 文案（口播 / 旁白）violet。
 * 所有模块（元素工坊、逆向工坊、批量复刻、切片裂变、自主创作、百宝箱等）的元素类型标签、文字高亮、@ 胶囊、图标底色
 * 必须从这里取色，禁止在业务代码中按分类自行指定颜色；新增业务类型时映射到这五个分类之一。
 * 主题紫 accent 为交互 / 选中态专用，不作为分类色。
 */
export type ElementCat = 'product' | 'character' | 'scene' | 'prop' | 'copy'

export const ELEMENT_TONE = {
  product: { name: '商品', tone: 'pink', text: 'text-pink', tint: 'bg-pink/15 text-pink', chip: 'border-pink/40 bg-pink/10 text-pink', color: 'var(--pink)' },
  character: { name: '人物', tone: 'blue', text: 'text-blue', tint: 'bg-blue/15 text-blue', chip: 'border-blue/40 bg-blue/10 text-blue', color: 'var(--blue)' },
  scene: { name: '场景', tone: 'success', text: 'text-success', tint: 'bg-success/15 text-success', chip: 'border-success/40 bg-success/10 text-success', color: 'var(--success)' },
  prop: { name: '道具', tone: 'warning', text: 'text-warning', tint: 'bg-warning/15 text-warning', chip: 'border-warning/40 bg-warning/10 text-warning', color: 'var(--warning)' },
  copy: { name: '文案', tone: 'violet', text: 'text-violet', tint: 'bg-violet/15 text-violet', chip: 'border-violet/40 bg-violet/10 text-violet', color: 'var(--violet)' },
} as const satisfies Record<ElementCat, { name: string; tone: 'pink' | 'blue' | 'success' | 'warning' | 'violet'; text: string; tint: string; chip: string; color: string }>
