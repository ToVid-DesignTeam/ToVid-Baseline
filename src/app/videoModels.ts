/**
 * 视频生成模型（唯一来源）：万象画布视频节点与万象智作各模块的模型选择共用，保证列表内容一致。
 * name 是旧项目沿用的模型值；base 是界面直接展示的底层模型名称。
 * price 为每秒消耗影豆，extra 为每次生成固定附加影豆（可选）；speed 为预计耗时折算系数（越小越快）。
 */
export type VideoModel = { id: string; name: string; desc: string; price: number; extra?: number; base: string; speed: number }

export const VIDEO_MODELS: readonly VideoModel[] = [
  { id: 'allround', name: '全能版（热门）', desc: '成熟稳定，视频生成首选', price: 5, base: 'Seedance 2.0', speed: 1 },
  { id: 'advanced', name: '高阶版', desc: '综合性能最强，产品还原最完美', price: 9, base: 'Seedance 2.5', speed: 1.6 },
  { id: 'swift', name: '轻快版', desc: '最快最省，快速出效果', price: 3, base: 'Seedance 2.0 Mini', speed: 0.5 },
  { id: 'lite', name: '轻享版', desc: '轻量跑，高阶出，质量不打折', price: 5, base: 'Seedance 2.5 flash', speed: 0.8 },
  { id: 'texture', name: '质感版', desc: 'Seedance 2.0 平替，速度快，有2K分辨率', price: 6, extra: 4, base: 'Minimax H3', speed: 0.8 },
  { id: 'balanced', name: '均衡版', desc: '性价比高，各方面性能比较平衡', price: 4, base: 'Wan 3.0', speed: 1 },
]

/** 默认模型 */
export const DEFAULT_VIDEO_MODEL = VIDEO_MODELS[0]

/** 历史记录和画布预设可能存的是旧名称，显示时换成底层模型名。 */
export const videoModelLabel = (value: string) =>
  VIDEO_MODELS.find((model) => model.name === value || model.id === value)?.base ?? value
