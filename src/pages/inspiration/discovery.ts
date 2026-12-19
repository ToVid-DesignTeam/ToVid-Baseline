import type { DateRange } from '@/aurora-kit'
import type { Inspo } from './data'

export const periods = ['不限', '近 1 天', '近 7 天', '近 30 天', '近半年'] as const
export const orders = ['综合排序', '点赞最多', '播放量最多'] as const
export const videoTags = ['类型不限', '低粉爆款', '高完播率', '高涨粉率', '高点赞率'] as const
export type VideoTag = (typeof videoTags)[number]
export const defaultVideoTag = videoTags[0]
export const categories = [
  '垂类不限', '剧情', '明星', '综艺', '电影', '电视剧', '音乐', '二次元',
  '游戏', '社会时政', '公益', '随拍', '舞蹈', '动物', '三农', '科技',
  '财经', '母婴', '亲子', '生活家居', '法律', '医疗健康', '科普', '情感',
  '文化', '职场', '教育校园', '摄影摄像', '美食', '旅行', '时尚', '艺术',
  '体育', '休闲娱乐', '汽车', '生活记录',
] as const
export type Category = Exclude<typeof categories[number], '垂类不限'>
// 旧检索和订阅没有垂类字段，沿用不限垂类的行为。
export type SearchQuery = { keyword: string; category?: Category }
export type Period = (typeof periods)[number]
export type Order = (typeof orders)[number]
export type Filters = { period: Period | DateRange; order: Order; category?: Category; videoTag?: VideoTag }
export type Subscription = SearchQuery & { period: Period; order: Order; videoTag?: VideoTag; paused: boolean; intervalDays?: 1 | 7 }
export const SUBSCRIPTION_LIMIT = 5
export const defaults: Filters = { period: '不限', order: '综合排序' }

export const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
export const queryKey = ({ keyword, category }: SearchQuery) => JSON.stringify([normalize(keyword), category])
export const queryLabel = ({ keyword, category }: SearchQuery) => category ? `${keyword} · ${category}` : keyword

export function saveSubscription(items: Subscription[], next: Subscription, previous?: Subscription): Subscription[] {
  if (items.some(s => s !== previous && queryKey(s) === queryKey(next))) {
    throw new Error('该关键词已订阅，无需重复添加')
  }
  if (previous && !items.includes(previous)) {
    throw new Error('原订阅已变更，请重新选择')
  }
  // 保留历史超额订阅，允许修改原设置，但不再增加新关键词。
  if ((!previous || queryKey(previous) !== queryKey(next)) && items.length - (previous ? 1 : 0) >= SUBSCRIPTION_LIMIT) {
    throw new Error(`最多订阅 ${SUBSCRIPTION_LIMIT} 个关键词，请先调整已有订阅`)
  }
  return previous ? items.map(s => s === previous ? next : s) : [next, ...items]
}

// 示例库还没有行业标签，先用标题补齐常见商品类目，避免把作者所属行业当成视频内容。
const topics: [RegExp, string][] = [
  [/护肤|油皮|精华|视黄醇|水乳|洁面|洗面奶|卸妆|防晒(?!衣)|面膜|护手霜|身体乳/, '美妆护肤 个护'],
  [/通勤妆|指甲油|口红|试色/, '美妆彩妆 化妆品'],
  [/洗护|洗发水/, '个护洗护 洗发护发'],
  [/穿搭|外套|条纹衫|羽绒服|衣橱|防晒衣/, '服饰穿搭 服装搭配'],
  [/鞋|夜跑|跑步|运动/, '运动户外 鞋靴'],
  [/拍摄|拍法|摄影|城市|街拍|随拍|构图|vlog|人像|延时/, '摄影拍摄 视频剪辑'],
  [/精油|香氛|香水|香薰/, '香氛香水'],
  [/保温杯|收纳|蜡烛|香薰机/, '家居好物'],
  [/儿童|宝宝/, '母婴 儿童营养 儿童液体钙 液体钙儿童'],
  [/开箱/, '好物开箱'],
  [/测评|横评|实测|对比|红黑榜/, '测评'],
]

export function matchKeyword(video: Inspo, keyword: string) {
  const terms = keyword.trim().split(/\s+/).map(normalize)
  const title = normalize(video.title)
  const tags = topics.filter(([pattern]) => pattern.test(title)).map(([, tag]) => tag)
  return terms.every(term =>
    title.includes(term) || normalize(video.author).includes(term) || tags.some(tag => tag.includes(term)),
  )
}

export function inPeriod(days: number, period: Filters['period'], today: number) {
  if (typeof period !== 'string') return today - days >= period.from && today - days <= period.to
  switch (period) {
    case '不限': return true
    case '近 1 天': return days < 1
    case '近 7 天': return days < 7
    case '近 30 天': return days < 30
    case '近半年': {
      const date = new Date(today * 86400000)
      const month = date.getUTCMonth() - 6
      const year = date.getUTCFullYear()
      const end = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
      return (today - days) * 86400000 >= Date.UTC(year, month, Math.min(end, date.getUTCDate()))
    }
  }
}

export function selectVideos(videos: Inspo[], today: number, keyword: string, filters: Filters) {
  const term = normalize(keyword)
  const score = (v: Inspo) => {
    const relevance = term && normalize(v.title).includes(term) ? 2 : 0
    return relevance + Math.log1p(v.likes) + Math.log1p(v.plays) * 0.5 - Math.log1p(v.days) * 0.65
  }
  return videos
    .filter(v => (!filters.category || v.categories?.includes(filters.category)) &&
      (!filters.videoTag || filters.videoTag === defaultVideoTag || v.videoTags?.includes(filters.videoTag)) &&
      inPeriod(v.days, filters.period, today) && (!term || matchKeyword(v, keyword)))
    .sort((a, b) => {
      if (filters.order === '点赞最多') return b.likes - a.likes
      if (filters.order === '播放量最多') return b.plays - a.plays
      return score(b) - score(a)
    })
}

/** 每个关键词按自己的配置选出前 20 条，再交替合并，避免热门行业挤掉小众订阅。 */
export function subscriptionFeed(videos: Inspo[], today: number, subscriptions: Subscription[]) {
  const groups = subscriptions.filter(s => !s.paused).map(s => selectVideos(videos, today, s.keyword, s).slice(0, 20))
  const unique = new Set<Inspo>()
  for (let i = 0; i < 20; i++) {
    for (const group of groups) if (group[i]) unique.add(group[i])
  }
  return [...unique]
}

export function readSubscriptions(key: string): Subscription[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(items)) {
      return items.filter(s => typeof s?.keyword === 'string' && s.keyword.trim() &&
        periods.includes(s.period) && orders.includes(s.order) && typeof s.paused === 'boolean')
    }
  } catch {
    // 预览环境可能禁用浏览器存储，仍可在当前页面试用。
  }
  return []
}
