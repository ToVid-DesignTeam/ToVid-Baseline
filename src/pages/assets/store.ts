import { useSyncExternalStore } from 'react'
import { HUMAN_IMAGES, pickHumanImage } from './humans'
import { LayoutGrid, Sparkles, WxDigitalHuman, WxMaterialLibrary, WxProductLibrary, toast, type AssetRoot, type LucideIcon } from '@/aurora-kit'

/* ================= 类型 ================= */
export type RootId = AssetRoot
export type ViewRoot = 'all' | RootId
export type Kind = 'folder' | 'video' | 'image' | 'audio' | 'voice' | 'human' | 'product'
export type Asset = {
  id: string
  root: RootId
  /** 父文件夹；null 表示位于根目录 */
  parent: string | null
  kind: Kind
  name: string
  createdAt: number
  /** 最近修改时间（重命名 / 移动）；未修改时取 createdAt */
  updatedAt?: number
  /** 缩略图 / 图片地址 */
  src?: string
  /** 本地上传的视频 / 音频文件地址 */
  file?: string
  w?: number
  h?: number
  /** 秒 */
  duration?: number
  format?: string
  price?: number
  /** 商品图数量 */
  pics?: number
  /** 商品：品牌、天猫类目（一级 / 二级）、适用人群 */
  brand?: string
  category?: [string, string]
  crowd?: string
  /** 商品：按方位标注的商品图（正面 / 背面 / … / 其他），第一张为封面 */
  photos?: { src: string; w: number; h: number; view: string }[]
  /** 商品：附件（关键参数 / 使用方法 / 产地等资料） */
  docs?: { name: string; size: number }[]
  /** 数字人 / 音色：语种、风格 */
  lang?: string
  style?: string
  /** 音色：性别（男声 / 女声）、年龄段（儿童 / 少年 / 成年 / 老年），用于音色筛选 */
  gender?: string
  ageGroup?: string
  wave?: number[]
  /** 视频（素材库上传）：有口播 / 无口播 */
  speech?: boolean
  /** 视频：已做过爆款拆解 */
  analyzed?: boolean
  /** 数字人衍生形象：基底数字人 id。衍生形象收纳在基底卡片内（列表中不单独展示），名称格式为「基底名称 · 衍生名称」 */
  base?: string
  /** 素材描述（素材库：视频 / 图片 / 音频 / 音色） */
  desc?: string
  /** 数字人：生成参数（性别 / 年龄段 / 风格 / 音色），重新生成时回填 */
  persona?: { gender: string; age: string; look: string; voice?: string }
  /** AI 生图任务（素材库图片）：开始 / 预计完成时间、参考图（图生图，遮罩底图）、是否失败；生成成功后移除 */
  gen?: { start: number; end: number; ref?: string; failed?: boolean }
  /** 回收站：删除时间 */
  deletedAt?: number
  /** 系统文件夹（如素材库「爆点切片」）：始终置顶，不可删除 / 重命名 / 移动 / 剪切；可打开、复制，可向其中添加内容 */
  locked?: boolean
  /** 资产标签（与个人中心 · 标签管理中的公共标签 / 个人标签同步） */
  tags?: string[]
}

export const ROOTS: { id: RootId; name: string; icon: LucideIcon; unit: string; item: string }[] = [
  { id: 'product', name: '商品库', icon: WxProductLibrary, unit: '个商品', item: '商品' },
  { id: 'human', name: '数字人', icon: WxDigitalHuman, unit: '个数字人', item: '数字人' },
  { id: 'material', name: '素材库', icon: WxMaterialLibrary, unit: '个素材', item: '素材' },
  { id: 'motion', name: '我生成的', icon: Sparkles, unit: '个视频', item: '视频' },
]
export const ALL_ROOT: { id: 'all'; name: string; icon: LucideIcon; unit: string; item: string } = {
  id: 'all',
  name: '全部资产',
  icon: LayoutGrid,
  unit: '项资产',
  item: '资产',
}
export const rootOf = (id: ViewRoot) => (id === 'all' ? ALL_ROOT : ROOTS.find((r) => r.id === id)!)
export const KIND_NAME: Record<Kind, string> = { folder: '文件夹', video: '视频', image: '图片', audio: '音频', voice: '音色', human: '数字人', product: '商品' }

/* ================= 格式化 ================= */
const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
export const fmtDur = (s = 0) => `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`
export const resOf = (w = 0, h = 0) => {
  const m = Math.min(w, h)
  return m >= 2160 ? '4K' : m >= 1440 ? '2K' : m >= 1080 ? '1080P' : m >= 720 ? '720P' : '480P'
}

/* ================= 示例数据 ================= */
/** 示例数字人所在目录：key → 父文件夹 */
const HUMAN_PLACE: Record<string, string | null> = { yan: null, yu: null, night: null, pumpkin: null, lan: null, feng: 'h-live', ye: 'h-live', dou: 'h-brand', sha: 'h-brand', an: 'h-brand-cn' }
/** 示例衍生形象：基底 key → [衍生名称, 描述, 音色（缺省沿用基底）] */
const HUMAN_DERIVED: Record<string, [string, string, string?][]> = {
  yan: [
    ['冬季大衣', '保留基底五官与眼镜，换成驼色长款大衣与灰色围巾，适合冬季读书分享与城市漫步'],
    ['演播室西装', '深蓝色修身西装配白衬衫，发型更利落，适合财经知识与正式讲解', '理性讲解'],
    ['居家卫衣', '浅灰连帽卫衣，发型自然蓬松，氛围轻松，适合深夜电台与生活随笔'],
  ],
  yu: [
    ['商务正装', '黑色西装三件套，发型后梳，气质沉稳，适合高端品牌发布与商务场景'],
    ['海边度假', '亚麻白衬衫配浅色短裤，肤色略晒，适合夏季度假与旅行生活方式内容'],
    ['都市夹克', '黑色皮夹克配白 T，发型微乱，适合潮流服饰与街头品牌合作', '活力男声'],
  ],
  feng: [
    ['户外登山', '橙色冲锋衣与登山背包，佩戴运动手表，适合户外装备与徒步路线推荐'],
    ['冬季训练', '黑色保暖训练服与针织帽，适合冬季跑步与室内力量训练内容'],
  ],
  pumpkin: [
    ['春节限定', '红色锦缎武士服配金色祥云纹样，头顶小南瓜换成福字灯笼，适合春节营销'],
    ['万圣节', '黑紫色斗篷与南瓜灯道具，表情俏皮，适合万圣节主题活动'],
  ],
}
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&w=640&q=75`
/** 黑白封面（动作参考：去饱和） */
const gray = (id: string) => `${u(id)}&sat=-100`
/** 商品图（按方位标注） */
const ph = (id: string, w: number, h: number, view: string) => ({ src: u(id), w, h, view })
/** 演示用 16:9 裁切（以人脸为中心）；实际使用时按素材原比例显示 */
const H = 3600_000
let seq = 0
export const uid = (p = 'a') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`
const wave = (seed: number, n = 20) => Array.from({ length: n }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.7 + seed) * Math.cos(i * 0.23 + seed * 2)))

/** 素材库根目录下的系统文件夹「爆点切片」 */
export const SLICE_FOLDER = 'm-hot-slices'

function seed(): Asset[] {
  const now = Date.now()
  let t = 0
  const a = (x: Omit<Asset, 'createdAt' | 'id'> & { id?: string }): Asset => {
    const createdAt = now - ++t * 5 * H
    // 示例更新时间：部分条目在创建后被修改过，使「更新时间」排序与「创建时间」不同
    return { id: x.id ?? uid(), createdAt, updatedAt: Math.min(now, createdAt + ((t * 7) % 5) * 9 * H), ...x }
  }
  const folder = (root: RootId, id: string, name: string, parent: string | null = null) => a({ id, root, parent, kind: 'folder', name })
  return [
    /* ---------- 商品库 ---------- */
    folder('product', 'p-618', '618 大促'),
    folder('product', 'p-618-hot', '主推爆品', 'p-618'),
    folder('product', 'p-618-gift', '满赠赠品', 'p-618'),
    folder('product', 'p-beauty', '美妆个护'),
    folder('product', 'p-shoes', '运动鞋服'),
    a({ root: 'product', parent: null, kind: 'product', name: '玫瑰果油精华', tags: ['修护屏障', '成分浓度', '显白', '痛点直击', '口播', '千川', '优质素材'], src: u('photo-1779228900994-5b055597a0ec'), w: 1, h: 1, price: 199, pics: 6, brand: '植萃研究所', category: ['美妆 / 个人护理', '面部护肤'], crowd: '干性肌、熟龄肌', photos: [ph('photo-1779228900994-5b055597a0ec', 1, 1, '正面'), ph('photo-1608571423902-eed4a5ad8108', 2, 3, '背面'), ph('photo-1741896135512-084b251887f7', 3, 2, '左侧'), ph('photo-1710410815589-dd83514104d0', 1, 1, '顶部'), ph('photo-1713768704571-6aeb0d0e5105', 2, 3, '细节 / 内部质感'), ph('photo-1575249142951-35b95b9bb5b7', 3, 2, '其他')] }),
    a({ root: 'product', parent: null, kind: 'product', name: '精华滴管瓶 30ml', tags: ['成分浓度', '即刻上妆', '测评'], src: u('photo-1764694187721-a5035d777fdf'), w: 3, h: 4, price: 268, pics: 4, brand: 'LUMIÈRE', category: ['美妆 / 个人护理', '面部护肤'], crowd: '25-35 岁女性', photos: [ph('photo-1764694187721-a5035d777fdf', 3, 4, '正面'), ph('photo-1679394270597-e90694d70350', 9, 16, '背面'), ph('photo-1576426863848-c21f53c60b19', 3, 2, '右侧'), ph('photo-1713768704571-6aeb0d0e5105', 2, 3, '细节 / 内部质感')] }),
    a({ root: 'product', parent: null, kind: 'product', name: '白橙缓震跑鞋', tags: ['户外', '轻松', '抖音自然流'], src: u('photo-1560769629-975ec94e6a86'), w: 3, h: 4, price: 599, pics: 7, brand: '疾风运动', category: ['鞋靴', '运动鞋'], crowd: '跑步爱好者', photos: [ph('photo-1560769629-975ec94e6a86', 3, 4, '正面'), ph('photo-1600185365926-3a2ce3cdb9eb', 5, 4, '背面'), ph('photo-1571008887538-b36bb32f4571', 3, 2, '左侧'), ph('photo-1542291026-7eec264c27ff', 3, 2, '右侧'), ph('photo-1491553895911-0055eca6402d', 1, 1, '顶部'), ph('photo-1606107557195-0e29a4b5b4aa', 4, 5, '细节 / 内部质感'), ph('photo-1700673698394-270378d1a70d', 3, 2, '其他')] }),
    a({ root: 'product', parent: null, kind: 'product', name: '红白复古运动鞋', src: u('photo-1600185365483-26d7a4cc7519'), w: 4, h: 3, price: 459, pics: 5, brand: '疾风运动', category: ['鞋靴', '休闲鞋'], crowd: '18-30 岁潮流人群', photos: [ph('photo-1600185365483-26d7a4cc7519', 4, 3, '正面'), ph('photo-1542291026-7eec264c27ff', 3, 2, '左侧'), ph('photo-1650320079970-b4ee8f0dae33', 2, 3, '右侧'), ph('photo-1491553895911-0055eca6402d', 1, 1, '顶部'), ph('photo-1641997465126-c73cc4070337', 2, 3, '其他')] }),
    a({ root: 'product', parent: null, kind: 'product', name: '氨基酸洗护套装', src: u('photo-1766142167641-507c80e35eb9'), w: 1, h: 1, price: 129, pics: 4, brand: '净萃', category: ['美妆 / 个人护理', '洗发护发'], crowd: '油性头皮、敏感头皮', photos: [ph('photo-1766142167641-507c80e35eb9', 1, 1, '正面'), ph('photo-1636740599648-ae84f705fc2e', 3, 2, '背面'), ph('photo-1762927634516-0984b8ab90d2', 1, 1, '顶部'), ph('photo-1622866027662-14e3c5ee67e7', 8, 5, '细节 / 内部质感')] }),
    a({ root: 'product', parent: null, kind: 'product', name: '琥珀精油', src: u('photo-1617800553712-2db4ebd9d908'), w: 2, h: 3, price: 89, pics: 5, brand: '植萃研究所', category: ['美妆 / 个人护理', '沐浴 / 身体护理'], crowd: '香氛爱好者', photos: [ph('photo-1617800553712-2db4ebd9d908', 2, 3, '正面'), ph('photo-1671493235081-5842463637cd', 3, 2, '背面'), ph('photo-1608571423539-e951b9b3871e', 2, 3, '左侧'), ph('photo-1671493234279-57ef0c8f34e6', 3, 2, '细节 / 内部质感'), ph('photo-1671493229066-f36e86b35841', 3, 2, '其他')] }),
    a({ root: 'product', parent: 'p-618-hot', kind: 'product', name: '视黄醇修护精华', src: u('photo-1773567844398-debd18f215b4'), w: 1, h: 1, price: 329, pics: 7, brand: 'LUMIÈRE', category: ['美妆 / 个人护理', '面部护肤'], crowd: '初老肌、熟龄肌', photos: [ph('photo-1773567844398-debd18f215b4', 1, 1, '正面'), ph('photo-1710410815589-dd83514104d0', 1, 1, '背面'), ph('photo-1608571423902-eed4a5ad8108', 2, 3, '左侧'), ph('photo-1679394270597-e90694d70350', 9, 16, '右侧'), ph('photo-1576426863848-c21f53c60b19', 3, 2, '顶部'), ph('photo-1741896135512-084b251887f7', 3, 2, '细节 / 内部质感'), ph('photo-1575249142951-35b95b9bb5b7', 3, 2, '其他')] }),
    a({ root: 'product', parent: 'p-618-hot', kind: 'product', name: '彩色按压瓶套装', src: u('photo-1771519902689-0a5c7be8efe6'), w: 4, h: 3, price: 159, pics: 5, brand: '净萃', category: ['美妆 / 个人护理', '沐浴 / 身体护理'], crowd: '家庭用户', photos: [ph('photo-1771519902689-0a5c7be8efe6', 4, 3, '正面'), ph('photo-1771535626784-7de36a960c1a', 4, 3, '背面'), ph('photo-1631390179406-0bfe17e9f89d', 2, 3, '左侧'), ph('photo-1631390179226-19682ca159de', 2, 3, '右侧'), ph('photo-1623143445418-40c192fa3d11', 2, 3, '其他')] }),
    a({ root: 'product', parent: 'p-beauty', kind: 'product', name: '净透洁面乳', src: u('photo-1615900119312-2acd3a71f3aa'), w: 2, h: 3, price: 79, pics: 3, brand: '净萃', category: ['美妆 / 个人护理', '面部护肤'], crowd: '混油肌、学生党', photos: [ph('photo-1615900119312-2acd3a71f3aa', 2, 3, '正面'), ph('photo-1627811015433-368c148f6c3c', 3, 4, '背面'), ph('photo-1785581778868-79100f7fe56c', 3, 2, '细节 / 内部质感')] }),
    a({ root: 'product', parent: 'p-beauty', kind: 'product', name: '轻盈防晒乳', src: u('photo-1597317628840-d3472f7aa7fc'), w: 3, h: 4, price: 118, pics: 5, brand: 'LUMIÈRE', category: ['美妆 / 个人护理', '面部护肤'], crowd: '户外通勤人群', photos: [ph('photo-1597317628840-d3472f7aa7fc', 3, 4, '正面'), ph('photo-1698906821407-c1b6be1bbd56', 3, 2, '背面'), ph('photo-1738721796993-5f42d9315689', 4, 5, '左侧'), ph('photo-1594055103006-7871176f1a7e', 3, 2, '顶部'), ph('photo-1721913395444-0cd6856a864c', 1, 2, '其他')] }),
    a({ root: 'product', parent: 'p-shoes', kind: 'product', name: '酒红帆布鞋', src: u('photo-1525966222134-fcfa99b8ae77'), w: 3, h: 4, price: 269, pics: 4, brand: '疾风运动', category: ['鞋靴', '帆布鞋'], crowd: '学生、日常通勤', photos: [ph('photo-1525966222134-fcfa99b8ae77', 3, 4, '正面'), ph('photo-1513654298223-2c35c590d2ae', 3, 2, '背面'), ph('photo-1700673698394-270378d1a70d', 3, 2, '左侧'), ph('photo-1633303518517-60c15527ebdc', 4, 3, '其他')] }),
    /* ---------- 数字人 ---------- */
    folder('human', 'h-live', '直播主播'),
    folder('human', 'h-brand', '品牌代言'),
    folder('human', 'h-brand-cn', '国内市场', 'h-brand'),
    // 数字人形象图见 ./humans（目录与衍生数量按 key 分配）
    ...HUMAN_IMAGES.flatMap((h) => {
      const parent = HUMAN_PLACE[h.key] ?? null
      const base = a({ id: `h-${h.key}`, root: 'human', parent, kind: 'human', name: h.name, desc: h.desc, src: h.src, w: h.w, h: h.h, lang: h.lang, style: h.voice, persona: { ...h.persona, voice: h.voice } })
      // 示例衍生形象：按基底参数从形象图中轮换（排除基底本身）
      const kids = (HUMAN_DERIVED[h.key] ?? []).map(([name, desc, voice = h.voice], i) => {
        const img = pickHumanImage(h.persona, i, h.src)
        return a({ root: 'human', parent, kind: 'human', base: base.id, name: `${h.name} · ${name}`, desc, src: img.src, w: img.w, h: img.h, lang: h.lang, style: voice, persona: { ...h.persona, voice } })
      })
      return [base, ...kids]
    }),
    /* ---------- 我生成的（两大分类：切片裂变、批量复刻） ---------- */
    a({ id: 'g-slice', root: 'motion', parent: null, kind: 'folder', name: '切片裂变', locked: true }),
    a({ id: 'g-batch', root: 'motion', parent: null, kind: 'folder', name: '批量复刻', locked: true }),
    folder('motion', 'g-slice-city', '城市夜景长视频切片', 'g-slice'),
    folder('motion', 'g-slice-street', '街拍合集切片', 'g-slice'),
    a({ root: 'motion', parent: 'g-slice-city', kind: 'video', name: '夜景切片 01 · 开场', src: u('photo-1679212839469-fb16a48919ce'), w: 1920, h: 1080, duration: 18 }),
    a({ root: 'motion', parent: 'g-slice-city', kind: 'video', name: '夜景切片 02 · 车流', src: u('photo-1603793510575-a8cf24361baa'), w: 1920, h: 1080, duration: 22 }),
    a({ root: 'motion', parent: 'g-slice-city', kind: 'video', name: '夜景切片 03 · 高楼', src: u('photo-1535391879778-3bae11d29a24'), w: 1920, h: 1080, duration: 19 }),
    a({ root: 'motion', parent: 'g-slice-street', kind: 'video', name: '街拍切片 01', src: u('photo-1590886157883-2c3fafa47223'), w: 1080, h: 1920, duration: 9 }),
    a({ root: 'motion', parent: 'g-slice-street', kind: 'video', name: '街拍切片 02', src: u('photo-1631883958724-4aebab11b6a9'), w: 1080, h: 1920, duration: 11 }),
    folder('motion', 'g-batch-618', '618 跑鞋爆款复刻', 'g-batch'),
    folder('motion', 'g-batch-beauty', '美妆精华多版本复刻', 'g-batch'),
    a({ root: 'motion', parent: 'g-batch-618', kind: 'video', name: '跑鞋复刻 · 版本 A', src: u('photo-1560769629-975ec94e6a86'), w: 1080, h: 1920, duration: 15 }),
    a({ root: 'motion', parent: 'g-batch-618', kind: 'video', name: '跑鞋复刻 · 版本 B', src: u('photo-1600185365483-26d7a4cc7519'), w: 1080, h: 1920, duration: 15 }),
    a({ root: 'motion', parent: 'g-batch-618', kind: 'video', name: '跑鞋复刻 · 版本 C', src: u('photo-1525966222134-fcfa99b8ae77'), w: 1080, h: 1920, duration: 16 }),
    a({ root: 'motion', parent: 'g-batch-beauty', kind: 'video', name: '精华复刻 · 版本 A', src: u('photo-1773567844398-debd18f215b4'), w: 1080, h: 1920, duration: 12 }),
    a({ root: 'motion', parent: 'g-batch-beauty', kind: 'video', name: '精华复刻 · 版本 B', src: u('photo-1615900119312-2acd3a71f3aa'), w: 1080, h: 1920, duration: 13 }),
    /* ---------- 素材库 ---------- */
    a({ id: SLICE_FOLDER, root: 'material', parent: null, kind: 'folder', name: '系统预设', locked: true }),
    // 系统预设音色（直接位于「系统预设」目录下）
    ...(
      [
        ['知性女主播', '女声', '中文', '成年', '知性', '语速适中、吐字清晰，适合美妆护肤与知识讲解类口播。', 18],
        ['阳光少年', '男声', '中文', '少年', '阳光', '明亮有朝气，适合校园、运动与潮流服饰种草。', 15],
        ['童趣小萌', '女声', '中文', '儿童', '童趣', '稚嫩活泼的童声，适合母婴、玩具与绘本类内容。', 12],
        ['睿智长者', '男声', '中文', '老年', '睿智', '低沉温厚，适合滋补养生、茶叶与传统文化题材。', 20],
        ['Warm Narrator', '女声', '英文', '成年', '温暖', '自然的美式英语旁白，适合海外品牌故事与产品介绍。', 22],
        ['Energetic Host', '男声', '英文', '成年', '激昂', '节奏感强的英语主持音色，适合促销倒计时与开箱测评。', 16],
        ['元气少女', '女声', '日语', '少年', '元气', '日语少女音，适合二次元周边与日系美妆。', 14],
        ['慈祥奶奶', '女声', '中文', '老年', '慈祥', '亲切温和的讲述感，适合家居生活与家庭剧情类视频。', 19],
        ['Little Explorer', '男声', '英文', '儿童', '好奇', '英语男童声，适合少儿英语启蒙与益智玩具。', 11],
      ] as const
    ).map(([name, gender, lang, ageGroup, tone, desc, duration], i) => a({ root: 'material', parent: SLICE_FOLDER, kind: 'voice', name, gender, lang, ageGroup, style: `${gender} · ${tone}`, desc, format: 'MP3', duration, wave: wave(11 + i) })),
    folder('material', 'm-brand', '品牌素材'),
    folder('material', 'm-brand-logo', 'LOGO 与字体', 'm-brand'),
    folder('material', 'm-ref', '爆款参考'),
    folder('material', 'm-ref-618', '618 竞品', 'm-ref'),
    folder('material', 'm-bgm', 'BGM 曲库'),
    a({ root: 'material', parent: null, kind: 'video', analyzed: true, name: '街头穿搭 · 竖屏', tags: ['痛点直击', '户外', '抖音自然流', '优质素材'], desc: '竖屏街拍穿搭，适合作为服饰类带货视频的开场镜头。', src: u('photo-1590886157883-2c3fafa47223'), w: 1080, h: 1920, duration: 15 }),
    a({ root: 'material', parent: null, kind: 'video', name: '城市夜景延时', desc: '4K 城市夜景延时摄影，可用于品牌片转场。', src: u('photo-1679212839469-fb16a48919ce'), w: 3840, h: 2160, duration: 32 }),
    a({ root: 'material', parent: null, kind: 'video', name: '跑鞋 360° 展示', src: u('photo-1600185365483-26d7a4cc7519'), w: 1920, h: 1080, duration: 12 }),
    a({ root: 'material', parent: null, kind: 'image', name: '高楼夜景', src: u('photo-1535391879778-3bae11d29a24'), w: 5860, h: 3907, format: 'JPG' }),
    a({ root: 'material', parent: null, kind: 'image', name: '窗边人像', src: u('photo-1632571370770-706af0e6c17e'), w: 4000, h: 6022, format: 'JPG' }),
    a({ root: 'material', parent: null, kind: 'image', name: '香氛静物', desc: '香氛产品静物布光参考图。', src: u('photo-1635178792420-b90837a4e5d0'), w: 3264, h: 4928, format: 'PNG' }),
    a({ root: 'material', parent: null, kind: 'audio', name: '轻快带货 BGM', desc: '节奏轻快，适合 15 – 30 秒种草短视频。', format: 'MP3', duration: 32, wave: wave(1) }),
    a({ root: 'material', parent: null, kind: 'audio', name: '促销倒计时音效', format: 'WAV', duration: 6, wave: wave(5) }),
    a({ root: 'material', parent: null, kind: 'voice', name: '温柔女声', lang: '中文', style: '女声 · 温柔' }),
    a({ root: 'material', parent: null, kind: 'voice', name: '沉稳播报', lang: '中文 / 英文', style: '男声 · 沉稳' }),
    a({ root: 'material', parent: 'm-ref', kind: 'video', analyzed: true, name: '夜行街拍', src: u('photo-1631883958724-4aebab11b6a9'), w: 1080, h: 1920, duration: 21 }),
    a({ root: 'material', parent: 'm-ref', kind: 'video', name: '涂鸦墙穿搭', src: u('photo-1760050516416-5013f983b941'), w: 1080, h: 1920, duration: 18 }),
    a({ root: 'material', parent: 'm-ref', kind: 'image', name: '城市俯瞰', src: u('photo-1603793510575-a8cf24361baa'), w: 6000, h: 4000, format: 'JPG' }),
    a({ root: 'material', parent: 'm-ref-618', kind: 'video', analyzed: true, name: '黄金时刻城市', src: u('photo-1507752533523-5186b0bc4c43'), w: 1920, h: 1080, duration: 45 }),
    a({ root: 'material', parent: 'm-brand', kind: 'image', name: '洗护产品平铺', src: u('photo-1714761693838-e58d9b8677cc'), w: 7615, h: 4283, format: 'JPG' }),
    a({ root: 'material', parent: 'm-bgm', kind: 'audio', name: '晨雾钢琴', format: 'MP3', duration: 255, wave: wave(3) }),
    a({ root: 'material', parent: 'm-bgm', kind: 'audio', name: 'Deep Focus', format: 'FLAC', duration: 301, wave: wave(7) }),
    // 动作参考素材（原「动作参考」根目录，已归入素材库）：黑白灰的火柴人 / 白模 / 骨骼线框动作视频（封面去饱和）
    folder('material', 'mo-dance', '舞蹈动作'),
    folder('material', 'mo-sport', '运动健身'),
    folder('material', 'mo-daily', '日常姿态'),
    folder('material', 'mo-skeleton', '骨骼线框'),
    folder('material', 'mo-skeleton-3d', '3D 骨骼', 'mo-skeleton'),
    a({ root: 'material', parent: null, kind: 'video', name: '火柴人 · 互动嬉戏', desc: '双人火柴人动作，适合作为双人互动镜头的动作参考。', src: gray('photo-1752606300994-3393177bc0aa'), w: 1920, h: 1080, duration: 8 }),
    a({ root: 'material', parent: null, kind: 'video', name: '白模 · 转身展示', desc: '木质白模 360° 转身，用于商品展示类口播的站位与转身节奏参考。', src: gray('photo-1526896254544-bf0a1cb47c1f'), w: 1080, h: 1920, duration: 6 }),
    a({ root: 'material', parent: null, kind: 'video', name: '剪影 · 腾空跳跃', src: gray('photo-1564217797005-9f83d4949356'), w: 1920, h: 1080, duration: 4 }),
    a({ root: 'material', parent: 'mo-dance', kind: 'video', name: '芭蕾 · 单足旋转', src: gray('photo-1647687516149-78e68706f67d'), w: 1080, h: 1080, duration: 7 }),
    a({ root: 'material', parent: 'mo-dance', kind: 'video', name: '现代舞 · 连续动作', desc: '一镜到底的现代舞连续动作，可拆分为多段手臂与重心变化参考。', src: gray('photo-1530234332485-f2c7355bd1ef'), w: 1080, h: 1920, duration: 18 }),
    a({ root: 'material', parent: 'mo-dance', kind: 'video', name: '剪影 · 律动摆臂', src: gray('photo-1744895584588-20b29e9ecdf1'), w: 1440, h: 1080, duration: 10 }),
    a({ root: 'material', parent: 'mo-sport', kind: 'video', name: '骨骼线框 · 出拳', desc: '人体模型出拳动作，肩、肘、腕关节轨迹清晰。', src: gray('photo-1790746517190-68a00de25e0d'), w: 1920, h: 1080, duration: 3 }),
    a({ root: 'material', parent: 'mo-sport', kind: 'video', name: '剪影 · 原地起跳', src: gray('photo-1604605577999-ae46d9261bdc'), w: 1080, h: 1920, duration: 5 }),
    a({ root: 'material', parent: 'mo-daily', kind: 'video', name: '白模 · 站姿展示', src: gray('photo-1772390831250-0b77fe612611'), w: 1920, h: 1080, duration: 6 }),
    a({ root: 'material', parent: 'mo-daily', kind: 'video', name: '剪影 · 帘后走位', src: gray('photo-1625619543035-964d8584cd87'), w: 1080, h: 1920, duration: 9 }),
    a({ root: 'material', parent: 'mo-skeleton', kind: 'video', name: '骨骼 · 多姿态对比', desc: '多组人体模型姿态并列，便于对比关节角度。', src: gray('photo-1781755294527-cd761e8d6b8b'), w: 3840, h: 2160, duration: 12 }),
    a({ root: 'material', parent: 'mo-skeleton-3d', kind: 'video', name: '3D 白模 · 半身转体', src: gray('photo-1650081221669-fccab00c76a0'), w: 1080, h: 1350, duration: 6 }),
  ]
}

/* ================= 状态 ================= */
type State = { items: Asset[]; clip: { mode: 'copy' | 'cut'; ids: string[]; root: RootId } | null }
let state: State = { items: seed(), clip: null }
const subs = new Set<() => void>()
const set = (f: (s: State) => State) => {
  state = f(state)
  subs.forEach((s) => s())
}
export const useAssets = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state)

/* ================= 查询 ================= */
const alive = (a: Asset) => !a.deletedAt
export const childrenOf = (items: Asset[], root: RootId, parent: string | null) => items.filter((a) => alive(a) && a.root === root && a.parent === parent)
export const foldersOf = (items: Asset[], root: RootId, parent: string | null) => childrenOf(items, root, parent).filter((a) => a.kind === 'folder')
/** 数字人的衍生形象（按创建先后） */
export const derivedOf = (items: Asset[], id: string) => items.filter((a) => alive(a) && a.base === id).sort((a, b) => a.createdAt - b.createdAt)
/** 操作基底数字人时一并带上其衍生形象 */
const withDerived = (items: Asset[], ids: string[]) => [...new Set([...ids, ...items.filter((a) => a.base && ids.includes(a.base)).map((a) => a.id)])]
/** 置顶排序：系统文件夹排在最前（同级其余条目保持原有顺序） */
export const pinFirst = (a: Asset, b: Asset) => Number(!!b.locked) - Number(!!a.locked) || (a.locked && b.locked ? b.createdAt - a.createdAt : 0)
/** 不可删除 / 重命名 / 移动的系统文件夹 */
const lockedIds = (items: Asset[]) => new Set(items.filter((a) => a.locked).map((a) => a.id))
/** 祖先链（不含根目录），自上而下 */
export function ancestors(items: Asset[], id: string | null): Asset[] {
  const out: Asset[] = []
  let cur = id ? items.find((a) => a.id === id) : undefined
  while (cur) {
    out.unshift(cur)
    cur = cur.parent ? items.find((a) => a.id === cur!.parent) : undefined
  }
  return out
}
/** 文件夹内的文件总数（含子文件夹内；衍生形象收纳在基底卡片内，不单独计数） */
export function countFiles(items: Asset[], folder: Asset): number {
  return childrenOf(items, folder.root, folder.id).reduce((n, c) => n + (c.kind === 'folder' ? countFiles(items, c) : c.base ? 0 : 1), 0)
}
const descendants = (items: Asset[], id: string): string[] => items.filter((a) => a.parent === id).flatMap((c) => [c.id, ...descendants(items, c.id)])
/** a 是否为 b 本身或其子孙（用于禁止把文件夹移入自身） */
export const isWithin = (items: Asset[], a: string | null, b: string) => !!a && (a === b || ancestors(items, a).some((x) => x.id === b))

/* ================= 操作 ================= */
const uniq = (items: Asset[], root: RootId, parent: string | null, name: string) => {
  const names = new Set(childrenOf(items, root, parent).map((a) => a.name))
  if (!names.has(name)) return name
  let i = 2
  while (names.has(`${name} (${i})`)) i++
  return `${name} (${i})`
}

export function createFolder(root: RootId, parent: string | null) {
  const id = uid('f')
  set((s) => ({ ...s, items: [{ id, root, parent, kind: 'folder', name: uniq(s.items, root, parent, '新建文件夹'), createdAt: Date.now() }, ...s.items] }))
  return id
}
/** 新增素材，返回创建后的条目 */
export function addAssets(list: Omit<Asset, 'id' | 'createdAt'>[]): Asset[] {
  const now = Date.now()
  const made = list.map((x, i) => ({ ...x, id: uid(), createdAt: now + i }))
  set((s) => ({ ...s, items: [...made, ...s.items] }))
  return made
}
/** 重命名：基底数字人改名时同步衍生形象名称前缀（「基底名称 · 衍生名称」） */
export function rename(id: string, name: string) {
  set((s) => {
    if (s.items.some((a) => a.id === id && a.locked)) return s
    const old = s.items.find((a) => a.id === id)?.name ?? ''
    const now = Date.now()
    return {
      ...s,
      items: s.items.map((a) => (a.id === id ? { ...a, name, updatedAt: now } : a.base === id && a.name.startsWith(`${old} · `) ? { ...a, name: name + a.name.slice(old.length), updatedAt: now } : a)),
    }
  })
}

export function move(ids: string[], parent: string | null) {
  set((s) => {
    const lock = lockedIds(s.items)
    const all = withDerived(s.items, ids).filter((id) => !lock.has(id))
    return { ...s, items: s.items.map((a) => (all.includes(a.id) && !isWithin(s.items, parent, a.id) ? { ...a, parent, updatedAt: Date.now() } : a)) }
  })
}
/** 复制：文件夹连同子级一起复制；同名时自动追加序号 */
export function copy(ids: string[], parent: string | null) {
  set((s) => {
    const out: Asset[] = []
    const now = Date.now()
    const dup = (a: Asset, to: string | null, top: boolean) => {
      const id = uid()
      // 复制出的副本为普通文件夹（不继承系统文件夹锁定）
      out.push({ ...a, id, parent: to, locked: undefined, createdAt: now + out.length, name: top ? uniq([...s.items, ...out], a.root, to, a.name) : a.name })
      s.items.filter((c) => alive(c) && c.parent === a.id).forEach((c) => dup(c, id, false))
    }
    s.items.filter((a) => ids.includes(a.id)).forEach((a) => dup(a, parent, true))
    return { ...s, items: [...out, ...s.items] }
  })
}
/** 删除：移入回收站（子级随文件夹一起隐藏；衍生形象随基底数字人一起删除） */
export function remove(ids: string[]) {
  const now = Date.now()
  set((s) => {
    const lock = lockedIds(s.items)
    const all = withDerived(s.items, ids).filter((id) => !lock.has(id))
    return { ...s, items: s.items.map((a) => (all.includes(a.id) && alive(a) ? { ...a, deletedAt: now } : a)) }
  })
}
/** 恢复：原位置已不存在时恢复到根目录；同批删除的衍生形象一起恢复 */
export function restore(id: string) {
  set((s) => {
    const it = s.items.find((a) => a.id === id)!
    const ok = !it.parent || ancestors(s.items, it.parent).every(alive)
    const back = (a: Asset) => a.id === id || (a.base === id && a.deletedAt === it.deletedAt)
    return { ...s, items: s.items.map((a) => (back(a) ? { ...a, deletedAt: undefined, parent: ok ? it.parent : null } : a)) }
  })
}
export function purge(ids: string[]) {
  set((s) => {
    const all = new Set(withDerived(s.items, ids).flatMap((id) => [id, ...descendants(s.items, id)]))
    return { ...s, items: s.items.filter((a) => !all.has(a.id)) }
  })
}
/** 回收站列表：随基底一起删除的衍生形象不单独列出（恢复 / 彻底删除时随基底处理） */
export const trashOf = (items: Asset[], root: ViewRoot) =>
  items
    .filter((a) => (root === 'all' || a.root === root) && a.deletedAt && !(a.base && items.find((b) => b.id === a.base)?.deletedAt === a.deletedAt))
    .sort((a, b) => b.deletedAt! - a.deletedAt!)

/* 剪贴板：复制 / 剪切后在同一资产库内粘贴 */
export const setClip = (mode: 'copy' | 'cut', ids: string[], root: RootId) => set((s) => ({ ...s, clip: { mode, ids: mode === 'cut' ? ids.filter((id) => !lockedIds(s.items).has(id)) : ids, root } }))
/** 剪切被其它操作打断：清除剪切状态（复制状态保留，可继续粘贴） */
export const clearCut = () => state.clip?.mode === 'cut' && set((s) => ({ ...s, clip: null }))
/** 编辑素材：名称 + 描述 */
/** 局部更新（如数字人重新生成后替换形象、衍生计数） */
export const patchAsset = (id: string, p: Partial<Omit<Asset, 'id'>>) => set((s) => ({ ...s, items: s.items.map((a) => (a.id === id ? { ...a, ...p, updatedAt: Date.now() } : a)) }))
/** 标签管理中重命名标签时，同步更新所有资产上的该标签 */
export const renameTagAcrossAssets = (oldName: string, newName: string) =>
  set((s) => ({
    ...s,
    items: s.items.map((a) => (a.tags?.includes(oldName) ? { ...a, tags: a.tags.map((t) => (t === oldName ? newName : t)) } : a)),
  }))
/** 标签管理中删除标签时，同步从所有资产上移除对应标签 */
export const removeTagsAcrossAssets = (names: string[]) => {
  const rm = new Set(names)
  set((s) => ({
    ...s,
    items: s.items.map((a) => (a.tags?.some((t) => rm.has(t)) ? { ...a, tags: a.tags.filter((t) => !rm.has(t)) } : a)),
  }))
}
export const editAsset = (id: string, p: { name: string; desc: string }) => set((s) => ({ ...s, items: s.items.map((a) => (a.id === id ? { ...a, ...p, updatedAt: Date.now() } : a)) }))
export function paste(parent: string | null) {
  const c = state.clip
  if (!c) return 0
  const ids = c.ids.filter((id) => state.items.some((a) => a.id === id && alive(a)))
  if (c.mode === 'cut') {
    move(ids, parent)
    set((s) => ({ ...s, clip: null }))
  } else copy(ids, parent)
  return ids.length
}

/* ================= AI 生图任务 ================= */
/** 模块级计时：关闭弹窗、切换页面后任务仍会完成 */
const GEN_MS = 6000
const GEN_POOL = ['photo-1586495777744-4413f21062fa', 'photo-1654973433534-1238e06f6b38', 'photo-1700342394076-9adfc158c279', 'photo-1724749127402-7e646d794873', 'photo-1622547748225-3fc4abd2cca0', 'photo-1634618948828-aa7b3d0724fd', 'photo-1627037558426-c2d07beda3af', 'photo-1652201837148-edf8032ae8c1']
const genTimers = new Map<string, number>()
let genRuns = 0
let genPick = 0

/** 开始（或重新开始）一次生成。演示：每第 3 次生成模拟失败，便于查看失败 / 重试状态 */
function runGen(id: string) {
  const a = state.items.find((x) => x.id === id)
  if (!a?.gen) return
  const start = Date.now()
  set((s) => ({ ...s, items: s.items.map((x) => (x.id === id && x.gen ? { ...x, gen: { ...x.gen, start, end: start + GEN_MS, failed: undefined } } : x)) }))
  const fail = ++genRuns % 3 === 0
  window.clearTimeout(genTimers.get(id))
  genTimers.set(
    id,
    window.setTimeout(() => {
      genTimers.delete(id)
      const cur = state.items.find((x) => x.id === id)
      if (!cur?.gen || cur.deletedAt) return
      if (fail) {
        set((s) => ({ ...s, items: s.items.map((x) => (x.id === id && x.gen ? { ...x, gen: { ...x.gen, failed: true } } : x)) }))
        toast.error(`「${cur.name}」生成失败，可悬浮卡片重试`)
        return
      }
      const w = cur.w ?? 2048
      const h = cur.h ?? 2048
      const k = 1280 / Math.max(w, h)
      const src = `https://images.unsplash.com/${GEN_POOL[genPick++ % GEN_POOL.length]}?auto=format&fit=crop&w=${Math.round(w * k)}&h=${Math.round(h * k)}&q=80`
      patchAsset(id, { src, gen: undefined })
      toast.success(`「${cur.name}」AI生图完成`)
    }, GEN_MS),
  )
}

/** 新建生成任务：在目标目录顶部插入一张生成中的图片卡片。输出长边 2048，图生图沿用参考图比例，文字生图为 1:1 */
export function startAiImage({ name, desc, parent, ref }: { name: string; desc: string; parent: string | null; ref?: { src: string; w?: number; h?: number } }) {
  const r = ref?.w && ref?.h ? ref.w / ref.h : 1
  const { w, h } = r >= 1 ? { w: 2048, h: Math.round(2048 / r) } : { w: Math.round(2048 * r), h: 2048 }
  const [made] = addAssets([{ root: 'material', parent, kind: 'image', name, desc, w, h, format: 'PNG', gen: { start: Date.now(), end: Date.now() + GEN_MS, ref: ref?.src } }])
  runGen(made.id)
  return made
}
export const retryAiImage = (id: string) => runGen(id)
/** 取消任务：停止计时并直接移除卡片（不进回收站） */
export function cancelAiImage(id: string) {
  window.clearTimeout(genTimers.get(id))
  genTimers.delete(id)
  purge([id])
}
