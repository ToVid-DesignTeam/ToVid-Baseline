import anNurse from '@/assets/humans/an-nurse.png'
import douTweed from '@/assets/humans/dou-tweed.png'
import fengSport from '@/assets/humans/feng-sport.png'
import lanBlack from '@/assets/humans/lan-black.png'
import nightAnime from '@/assets/humans/night-anime.png'
import pumpkinSamoyed from '@/assets/humans/pumpkin-samoyed.png'
import shaYoga from '@/assets/humans/sha-yoga.png'
import yanGlassesShirt from '@/assets/humans/yan-glasses-shirt.png'
import yeGlassesTee from '@/assets/humans/ye-glasses-tee.png'
import yuShirt from '@/assets/humans/yu-shirt.png'
import { humanAgeOf } from '@/components/humanOptions'

/**
 * 数字人形象图（设定图：左侧面部特写 + 右侧正 / 侧 / 背三视图），全站共用：
 * 数字人库示例数据、新建数字人的生成结果、画布「数字人」节点产出。
 * persona 与新建数字人表单的 性别 / 年龄段 / 风格 选项一致，用于按参数匹配生成结果和重新生成回填。
 */
export type HumanImage = { key: string; src: string; w: number; h: number; name: string; lang: string; voice: string; desc: string; persona: { gender: string; age: string; look: string } }

export const HUMAN_IMAGES: HumanImage[] = [
  { key: 'yan', src: yanGlassesShirt, w: 1659, h: 948, name: '言 · 知识博主', lang: '中文', voice: '沉稳播报', persona: { gender: '男', age: '成年', look: '写实' }, desc: '二十多岁的亚洲男性，黑色蓬松短发，细框圆眼镜，米色衬衫配白色长裤，斯文温和，适合知识讲解与读书分享' },
  { key: 'yu', src: yuShirt, w: 1792, h: 1024, name: '屿 · 品牌代言人', lang: '中文 / 英文', voice: '温润男声', persona: { gender: '男', age: '成年', look: '写实' }, desc: '二十出头的亚洲男性，黑色碎发，米白衬衫配卡其长裤与白色板鞋，清爽干净，适合服饰与生活方式品牌代言' },
  { key: 'ye', src: yeGlassesTee, w: 1792, h: 1024, name: '野 · 数码测评', lang: '中文', voice: '理性讲解', persona: { gender: '男', age: '成年', look: '写实' }, desc: '二十多岁的亚洲男性，微卷黑发，黑框方眼镜，黑色短袖与黑色长裤，冷静专业，适合数码产品测评' },
  { key: 'feng', src: fengSport, w: 1792, h: 1024, name: '峰 · 运动教练', lang: '中文', voice: '活力男声', persona: { gender: '男', age: '成年', look: '写实' }, desc: '三十岁左右的亚洲男性，利落短发，浅灰运动短袖与短裤，白色运动鞋，阳光有活力，适合运动健身与户外装备' },
  { key: 'an', src: anNurse, w: 1792, h: 1024, name: '安 · 健康科普', lang: '中文', voice: '温柔女声', persona: { gender: '女', age: '成年', look: '写实' }, desc: '二十多岁的亚洲女性，盘发佩戴护士帽，浅蓝色护士服，口罩挂于一侧，亲切可信，适合健康科普与医护知识讲解' },
  { key: 'lan', src: lanBlack, w: 1792, h: 1024, name: '岚 · 生活方式主理人', lang: '中文 / 英文', voice: '知性播报', persona: { gender: '女', age: '成年', look: '写实' }, desc: '四十岁左右的亚洲女性，随性低丸子头，黑色短袖与黑色阔腿裤，素颜自然，适合居家生活与身心疗愈内容' },
  { key: 'sha', src: shaYoga, w: 1792, h: 1024, name: '莎 · 瑜伽导师', lang: '中文 / 英文', voice: '舒缓女声', persona: { gender: '女', age: '成年', look: '写实' }, desc: '二十多岁的南亚女性，高丸子头，金色耳环与细项链，白色吊带配浅灰运动裤，从容舒展，适合瑜伽与运动服饰' },
  { key: 'dou', src: douTweed, w: 1792, h: 1024, name: '豆 · 英伦绅士', lang: '中文 / 英文', voice: '幽默旁白', persona: { gender: '男', age: '成年', look: '写实' }, desc: '五十岁左右的欧洲男性，黑色短发，棕色粗花呢西装配白衬衫与酒红领带，表情丰富，适合喜剧短片与趣味带货' },
  { key: 'night', src: nightAnime, w: 1792, h: 1024, name: '夜 · 二次元主播', lang: '中文', voice: '少年音', persona: { gender: '男', age: '少年', look: '卡通' }, desc: '二次元风格少年，凌乱黑色短发带蓝色挑染，蓝灰眼睛，黑蓝机能风连帽外套与工装裤，适合游戏与潮玩内容' },
  { key: 'pumpkin', src: pumpkinSamoyed, w: 1792, h: 1024, name: '南瓜 · 萌宠武士', lang: '中文', voice: '元气童声', persona: { gender: '男', age: '少年', look: '3D' }, desc: '3D 拟人萨摩耶，头顶小南瓜，金色刺绣武士服与护腕，手持短刀，憨萌可爱，适合萌宠用品与节日营销' },
]

/** 按表单参数挑选生成结果：性别 / 风格 / 年龄段匹配度最高的一组中轮换，排除 exclude（基底 / 原形象） */
export function pickHumanImage(p: { gender: string; age: string; look: string }, tries: number, exclude?: string): HumanImage {
  p = { ...p, age: humanAgeOf(p.age) }
  const pool = HUMAN_IMAGES.filter((h) => h.src !== exclude)
  const score = (h: HumanImage) => (h.persona.look === p.look ? 4 : 0) + (h.persona.gender === p.gender ? 2 : 0) + (h.persona.age === p.age ? 1 : 0)
  const best = Math.max(...pool.map(score))
  // 候选不足时放宽到次优，保证「重新生成」能看到不同结果
  const top = pool.filter((h) => score(h) === best)
  const list = top.length > 1 ? top : [...top, ...pool.filter((h) => score(h) !== best).sort((a, b) => score(b) - score(a)).slice(0, 2)]
  return list[tries % list.length]
}
