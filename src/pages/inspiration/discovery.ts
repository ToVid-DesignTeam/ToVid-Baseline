import type { DateRange } from '@/aurora-kit'
import type { Inspo } from './data'

export const periods = ['不限', '近 1 天', '近 7 天', '近 30 天', '近半年'] as const
export const orders = ['综合排序', '点赞最多', '播放量最多'] as const
export type Period = (typeof periods)[number]
export type Order = (typeof orders)[number]
export type Filters = { period: Period | DateRange; order: Order }
export type Subscription = { keyword: string; period: Period; order: Order; paused: boolean }
export const defaults: Filters = { period: '不限', order: '综合排序' }

export const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '')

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
    .filter(v => inPeriod(v.days, filters.period, today) && (!term || matchKeyword(v, keyword)))
    .sort((a, b) => {
      if (filters.order === '点赞最多') return b.likes - a.likes
      if (filters.order === '播放量最多') return b.plays - a.plays
      return score(b) - score(a)
    })
}

// 综合推荐每三条优先放一条订阅结果，小众关键词不会因为播放量低而被淹没。
export function recommendations(videos: Inspo[], today: number, filters: Filters, subscriptions: Subscription[]) {
  const ranked = selectVideos(videos, today, '', filters)
  if (filters.order !== '综合排序' || !subscriptions.length) return ranked
  const preferred = subscriptionFeed(ranked, today, subscriptions)
  const ids = new Set(preferred.map(v => v.id))
  const other = ranked.filter(v => !ids.has(v.id))
  const result: Inspo[] = []
  while (preferred.length && other.length) {
    result.push(...preferred.splice(0, 1), ...other.splice(0, 2))
  }
  return result.concat(preferred, other)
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
