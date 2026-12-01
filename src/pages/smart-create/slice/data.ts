import type { VideoSource } from '../element/analyze'
import { DEFAULT_VIDEO_MODEL } from '@/app/videoModels'

/** 切片裂变步骤：素材上传 → 信息绑定 → 参数配置 → 脚本预览 → 生成视频 */
export const STEPS = ['素材上传', '信息绑定', '参数配置', '脚本预览', '生成视频'] as const
export const SSTEP = { upload: 0, bind: 1, config: 2, script: 3, generate: 4 } as const

/** 信息补充区：用户手输的三项信息（均必填） */
export type SliceInfo = { action: string; points: string; product: string }
export const EMPTY_INFO: SliceInfo = { action: '', points: '', product: '' }

/** 解析结果：锁定到所有生成的脚本中 */
export type SliceParse = {
  /** 核心动作（核心固定镜头） */
  action: string
  /** 核心固定镜头强制插入的脚本段落（从 1 开始） */
  insertAt: number
  /** 核心卖点关键词 */
  keywords: string[]
  /** 产品信息摘要 */
  product: string
}

/** 素材上传步骤的产出：前往下一步时回传 */
export type SliceResult = { video: VideoSource; info: SliceInfo; parse: SliceParse; /** 被排除的卖点关键词 */ excluded: string[] }

/** 信息绑定：产品图（槽位固定 6 个，空槽为 null） */
export type BindPic = { id: string; name: string; src: string }
export const PIC_SLOTS = 6

/** 信息绑定步骤的产出：人物设定 + 产品绑定 + 带货口径 */
export type SliceBind = {
  persona: string
  pics: (BindPic | null)[]
  name: string
  price: string
  audience: string
  guide: string
}
export const EMPTY_BIND: SliceBind = { persona: '', pics: Array(PIC_SLOTS).fill(null), name: '', price: '', audience: '', guide: '' }

export const PERSONA_MAX = 500
export const GUIDE_MAX = 80

/** 带货口径快捷填充：标签 → 插入的话术 */
export const GUIDE_PRESETS: { label: string; text: string }[] = [
  { label: '点击小黄车', text: '点击左下角小黄车' },
  { label: '赶紧下单', text: '喜欢的赶紧下单' },
  { label: '评论区链接自取', text: '链接放评论区了，自取' },
  { label: '库存有限', text: '库存不多，先到先得' },
  { label: '今日下单包邮', text: '今天下单全国包邮' },
  { label: '关注不迷路', text: '关注我，好货不迷路' },
]

export const PARSE_COST = 30

/** 卖点按逗号 / 顿号 / 分号 / 空白拆分，去重，最多 12 个 */
export const splitPoints = (s: string) => [...new Set(s.split(/[,，、;；\s]+/).map((x) => x.trim()).filter(Boolean))].slice(0, 12)

/** 去掉占位符中的括号说明、多余空白与句末标点 */
const tidy = (s: string) =>
  s
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[。.…]+$/, '')

/** 模拟解析：结合视频画面与补充信息，提取核心动作 / 卖点 / 产品摘要（约 2.4 秒） */
export function parseSlice(v: VideoSource, info: SliceInfo) {
  return new Promise<SliceParse>((done) =>
    setTimeout(() => {
      const keywords = splitPoints(info.points)
      // 视频越长，核心固定镜头越靠后（演示：第 2 或第 3 段）
      const insertAt = v.duration > 30 ? 3 : 2
      done({ action: tidy(info.action), insertAt, keywords, product: tidy(info.product) })
    }, 2400),
  )
}

/* ================= 参数配置 ================= */

export const RATIOS = ['21:9', '16:9', '4:3', '1:1', '3:4', '9:16'] as const
/** 切片裂变清晰度：仅 768P / 2K（各模型均支持） */
export const RESOLUTIONS = [
  { id: '768P', sub: '高清' },
  { id: '2K', sub: '超清' },
] as const
export type Ratio = (typeof RATIOS)[number]
export type Resolution = (typeof RESOLUTIONS)[number]['id']

export const SCRIPT_STYLES = ['痛点暴击型', '福利钩子型', '对比反差型', '沉浸式种草型', '剧情故事型', '测评开箱型', '清单合集型', '教程教学型', '快切爆点型', '慢镜头氛围感型', '递进加速型', '循环钩子型'] as const

/** 数值范围：生成视频时长（秒）；场景数 / 单场景条数不限制 */
export const RANGE = { gen: [1, 30] } as const

/** 参数配置步骤的产出；数值为空字符串表示未填写 */
export type SliceConfig = {
  scenes: string
  perScene: string
  ratio: Ratio
  res: Resolution
  /** 生成模型（MODELS id） */
  model: string
  gen: string
  styles: string[]
}
export const DEFAULT_CONFIG: SliceConfig = { scenes: '3', perScene: '5', ratio: '9:16', res: '2K', model: DEFAULT_VIDEO_MODEL.id, gen: '8', styles: ['痛点暴击型', '福利钩子型'] }
