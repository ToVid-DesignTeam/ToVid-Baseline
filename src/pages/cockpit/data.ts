import { fmtDay, type DateRange } from '@/aurora-kit'

/*
 * 企业驾驶舱示例数据：按「日 × 员工」确定性生成（同一天每次结果一致），所有面板都由同一份日数据汇总，
 * 因此切换统计时间范围后各模块数字保持自洽。企业开通于 START_AGO 天前，更早的范围没有数据（用于演示兜底态）。
 * 接入真实接口后替换本文件的生成函数即可，组件只依赖导出的类型与汇总函数。
 */

/* ================= 基础工具 ================= */
/** 确定性随机数 */
function rng(seed: number) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const total = (a: number[]) => a.reduce((x, y) => x + y, 0)
const hash = (str: string) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7)
/** 按权重抽取下标 */
const pick = (weights: number[], u: number) => {
  let t = u * total(weights)
  for (let i = 0; i < weights.length; i++) if ((t -= weights[i]) < 0) return i
  return weights.length - 1
}
const pad2 = (n: number) => String(n).padStart(2, '0')
/** 保留 d 位小数并去掉末尾的 0 */
export const dec = (v: number, d = 1) => {
  const s = v.toFixed(d)
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s
}

export const fmtInt = (n: number) => Math.round(n).toLocaleString('zh-CN')
/** 大数缩写：1.2万 / 3.4亿 */
export const fmtWan = (n: number) => (n >= 1e8 ? `${dec(n / 1e8)}亿` : n >= 1e4 ? `${dec(n / 1e4)}万` : fmtInt(n))
export const fmtClock = (s: number) => `${pad2(Math.floor(s / 60))}:${pad2(Math.round(s % 60))}`
/** 总时长：≥ 1 小时按小时，否则按分钟；返回 [数值, 单位] */
export const fmtHours = (s: number): [string, string] => (s >= 3600 ? [dec(s / 3600), '小时'] : [fmtInt(s / 60), '分钟'])

/** 企业开通天数：更早的日期没有任何数据 */
export const START_AGO = 150
/** 统计数据批量更新时间（实时大盘除外） */
export const UPDATED_AT = Date.now() - 10 * 60_000

/* ================= 功能 / 员工 ================= */
export type FnId = 'element' | 'reverse' | 'free' | 'slice' | 'batch' | 'dream'
export type Tone = 'accent' | 'pink' | 'warning' | 'violet' | 'blue' | 'success'
/** 六种创作功能（顺序即柱状图 X 轴顺序）；来源色与「我的作品」来源标签一致 */
export const FUNCS: { id: FnId; name: string; tone: Tone; cost: number; dur: number }[] = [
  { id: 'element', name: '元素工坊', tone: 'pink', cost: 36, dur: 14 },
  { id: 'reverse', name: '逆向工坊', tone: 'warning', cost: 52, dur: 22 },
  { id: 'free', name: '自主创作', tone: 'accent', cost: 68, dur: 31 },
  { id: 'slice', name: '切片裂变', tone: 'blue', cost: 14, dur: 17 },
  { id: 'batch', name: '批量复刻', tone: 'violet', cost: 22, dur: 15 },
  { id: 'dream', name: '一键梦工厂', tone: 'success', cost: 96, dur: 42 },
]
export const fnOf = (id: FnId) => FUNCS.find((f) => f.id === id)!

export type Staff = {
  id: string
  name: string
  dept: string
  /** 工作日出勤产出概率 */
  rate: number
  /** 产出系数 */
  prod: number
  /** 任务失败概率 */
  fail: number
  /** 影豆消耗系数（> 1 为高消耗） */
  costX: number
  /** 六种功能的使用偏好 */
  mix: number[]
  /** 投放转化能力 */
  skill: number
  /** 最近 N 天无产出（休假 / 停用） */
  idle?: number
}
export const STAFF: Staff[] = [
  { id: 's1', name: '林晓棠', dept: '内容一组', rate: 0.96, prod: 1.5, fail: 0.04, costX: 1, mix: [3, 1, 2, 2, 1, 1], skill: 1.3 },
  { id: 's2', name: '周以宁', dept: '投放组', rate: 0.9, prod: 1.3, fail: 0.05, costX: 1, mix: [1, 2, 2, 1, 3, 0], skill: 1.5 },
  { id: 's3', name: '陈墨', dept: '剪辑组', rate: 0.88, prod: 1.6, fail: 0.03, costX: 0.9, mix: [1, 0, 1, 4, 2, 0], skill: 0.9 },
  { id: 's4', name: '许嘉禾', dept: '内容二组', rate: 0.82, prod: 1.2, fail: 0.26, costX: 1, mix: [2, 3, 1, 1, 1, 1], skill: 1 },
  { id: 's5', name: '宋知夏', dept: '直播组', rate: 0.75, prod: 1.1, fail: 0.06, costX: 1.1, mix: [1, 1, 3, 1, 1, 1], skill: 1.1 },
  { id: 's6', name: '顾言', dept: '内容一组', rate: 0.7, prod: 1, fail: 0.07, costX: 2.1, mix: [0, 1, 2, 0, 0, 4], skill: 0.8 },
  { id: 's7', name: '沈南乔', dept: '投放组', rate: 0.62, prod: 1, fail: 0.05, costX: 1, mix: [2, 1, 1, 2, 2, 0], skill: 1.2 },
  { id: 's8', name: '陆星野', dept: '剪辑组', rate: 0.5, prod: 0.9, fail: 0.08, costX: 1, mix: [1, 1, 1, 3, 1, 0], skill: 0.7 },
  { id: 's9', name: '唐若溪', dept: '内容二组', rate: 0.38, prod: 0.8, fail: 0.06, costX: 1, mix: [2, 2, 1, 1, 1, 1], skill: 0.9 },
  { id: 's10', name: '叶舟', dept: '直播组', rate: 0.3, prod: 0.8, fail: 0.05, costX: 1, mix: [1, 1, 2, 1, 1, 1], skill: 0.8, idle: 9 },
]
export const staffOf = (id: string) => STAFF.find((s) => s.id === id)!

/* ================= 日数据 ================= */
/** 一天 24 小时的产出分布（上午、下午两个高峰） */
const HOUR_W = [0.2, 0.1, 0.05, 0.05, 0.05, 0.1, 0.3, 0.6, 1.2, 2.2, 3, 3.2, 2, 1.6, 2.8, 3.2, 3.1, 2.8, 2, 1.4, 1.2, 1, 0.7, 0.4]
/** 今天已过去部分占全天产出的比例 */
function todayProgress() {
  const now = new Date()
  const h = now.getHours()
  return Math.max(0.02, (total(HOUR_W.slice(0, h)) + HOUR_W[h] * (now.getMinutes() / 60)) / total(HOUR_W))
}

/** fn：按功能模式（顺序同 FUNCS）拆分的作品数 */
type StaffDay = { works: number; beans: number; revenue: number; tasks: number; fails: number; fn: number[] }
type Day = { fnWorks: number[]; fnBeans: number[]; dur: number; materials: number; staff: StaffDay[] }
const dayCache = new Map<number, Day>()

function dayOf(d: number, today: number): Day {
  const hit = dayCache.get(d)
  if (hit) return hit
  const day: Day = { fnWorks: FUNCS.map(() => 0), fnBeans: FUNCS.map(() => 0), dur: 0, materials: 0, staff: STAFF.map(() => ({ works: 0, beans: 0, revenue: 0, tasks: 0, fails: 0, fn: FUNCS.map(() => 0) })) }
  if (d <= today && d > today - START_AGO) {
    const r = rng(d * 7919 + 104729)
    const weekend = (d + 3) % 7 >= 5
    const p = d === today ? todayProgress() : 1
    STAFF.forEach((s, i) => {
      const act = r()
      const cnt = r()
      if ((s.idle && d > today - s.idle) || act > s.rate * (weekend ? 0.55 : 1)) return
      // 每人每天 20–80 个作品（批量复刻 / 切片裂变一次产出多条），企业周产出在千级
      const n = Math.round((20 + cnt * 60) * s.prod * p)
      const row = day.staff[i]
      for (let k = 0; k < n; k++) {
        const f = pick(s.mix, r())
        const beans = Math.round(FUNCS[f].cost * (0.85 + r() * 0.4) * s.costX)
        day.fnWorks[f]++
        day.fnBeans[f] += beans
        day.dur += FUNCS[f].dur * (0.75 + r() * 0.6)
        row.works++
        row.fn[f]++
        row.beans += beans
        if (r() < 0.36) row.revenue += Math.round((600 + r() * 5400) * s.skill)
        if (r() < s.fail) row.fails++
      }
      row.tasks = row.works + row.fails
    })
    day.materials = Math.round(total(day.fnWorks) * (2.2 + r() * 0.9) + (5 + r() * 12) * p)
  }
  // 今天的数据仍在增长，不缓存
  if (d !== today) dayCache.set(d, day)
  return day
}

/* ================= 区间汇总 ================= */
export type StaffRow = { s: Staff; works: number; beans: number; revenue: number; tasks: number; fails: number; fn: number[] }
export type Summary = {
  /** 区间内的自然日数（截至今天） */
  days: number
  works: number
  dur: number
  beans: number
  materials: number
  fnWorks: number[]
  fnBeans: number[]
  /** 单日范围按小时，多日范围按天 */
  trend: { hourly: boolean; labels: string[]; works: number[]; materials: number[] }
  /** 有产出的员工，按带来收益降序 */
  staff: StaffRow[]
  /** 全部员工（含无产出），顺序同 STAFF */
  all: StaffRow[]
  /** 上一周期（等长）的作品数，用于环比 */
  prevWorks: number
}

export function summarize(range: DateRange, today: number): Summary {
  const to = Math.min(range.to, today)
  const list: Day[] = []
  for (let d = range.from; d <= to; d++) list.push(dayOf(d, today))
  const all: StaffRow[] = STAFF.map((s, i) => {
    const row = { s, works: 0, beans: 0, revenue: 0, tasks: 0, fails: 0, fn: FUNCS.map(() => 0) }
    for (const day of list) {
      const x = day.staff[i]
      row.works += x.works
      row.beans += x.beans
      row.revenue += x.revenue
      row.tasks += x.tasks
      row.fails += x.fails
      x.fn.forEach((v, f) => (row.fn[f] += v))
    }
    return row
  })
  const fnWorks = FUNCS.map((_, f) => total(list.map((x) => x.fnWorks[f])))
  const fnBeans = FUNCS.map((_, f) => total(list.map((x) => x.fnBeans[f])))
  const works = total(fnWorks)

  // 趋势：单日范围拆成 24 小时（今天只画到当前小时），多日范围按天
  const hourly = range.from === range.to
  let trend: Summary['trend']
  if (hourly) {
    const day = list[0]
    const now = range.from === today ? new Date().getHours() : 23
    const w = HOUR_W.slice(0, now + 1)
    const sw = total(w) || 1
    const dw = day ? total(day.fnWorks) : 0
    trend = {
      hourly,
      labels: HOUR_W.map((_, h) => `${pad2(h)}:00`),
      works: day ? w.map((x) => (dw * x) / sw) : [],
      materials: day ? w.map((x) => (day.materials * x) / sw) : [],
    }
  } else {
    const days: number[] = []
    for (let d = range.from; d <= range.to; d++) days.push(d)
    trend = {
      hourly,
      labels: days.map((d) => fmtDay(d)),
      works: list.map((x) => total(x.fnWorks)),
      materials: list.map((x) => x.materials),
    }
  }

  // 环比：上一个等长周期；单日（今天）与昨天同一时刻比较
  const len = range.to - range.from + 1
  let prevWorks = 0
  for (let d = range.from - len; d < range.from; d++) prevWorks += total(dayOf(d, today).fnWorks)
  if (hourly && range.from === today) prevWorks = Math.round(prevWorks * todayProgress())

  return {
    days: Math.max(0, to - range.from + 1),
    works,
    dur: total(list.map((x) => x.dur)),
    beans: total(fnBeans),
    materials: total(list.map((x) => x.materials)),
    fnWorks,
    fnBeans,
    trend,
    staff: all.filter((r) => r.works > 0).sort((a, b) => b.revenue - a.revenue || b.works - a.works),
    all,
    prevWorks,
  }
}

/* ================= 需要关注 ================= */
export type Alert = { id: string; level: 'danger' | 'warning' | 'idle'; who: string; text: string; value: string }
const LEVEL_ORDER = { danger: 0, warning: 1, idle: 2 }

/** limit：驾驶舱告警卡片最多 12 条；数据下钻弹窗传 Infinity 取全部 */
export function alertsOf(sum: Summary, range: DateRange, today: number, limit = 12): Alert[] {
  const out: Alert[] = []
  const end = Math.min(range.to, today)
  const avg = sum.works ? sum.beans / sum.works : 0
  // 企业开通满 7 天后才判断「连续无产出」
  const judgeIdle = end - 6 > today - START_AGO
  sum.all.forEach((r, i) => {
    if (r.tasks >= 4 && r.fails / r.tasks >= 0.15) out.push({ id: `${r.s.id}-f`, level: 'danger', who: r.s.name, text: '失败率过高', value: `${dec((r.fails / r.tasks) * 100)}%` })
    if (r.works >= 3 && avg && r.beans / r.works >= avg * 1.6) out.push({ id: `${r.s.id}-c`, level: 'warning', who: r.s.name, text: '消耗异常', value: `均值 ${dec(r.beans / r.works / avg)} 倍` })
    if (!judgeIdle) return
    let streak = 0
    while (streak < 30 && dayOf(end - streak, today).staff[i].works === 0) streak++
    if (streak >= 7) out.push({ id: `${r.s.id}-i`, level: 'idle', who: r.s.name, text: `连续 ${streak >= 30 ? '30+' : streak} 天无产出`, value: streak >= 30 ? '' : `末次 ${fmtDay(end - streak)}` })
  })
  // 账户 / 资源类告警（示例）：区间内有产出时才出现，与员工告警合并后最多 12 条
  if (sum.works > 0) out.push(...ACCOUNT_ALERTS)
  return out.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]).slice(0, limit)
}

const ACCOUNT_ALERTS: Alert[] = [
  { id: 'a1', level: 'danger', who: '千川账户 · 旗舰店', text: '授权即将过期', value: '2 天' },
  { id: 'a2', level: 'danger', who: '渲染队列', text: '积压任务过多', value: '23 个' },
  { id: 'a3', level: 'warning', who: '影豆余额', text: '预计即将耗尽', value: '6 天' },
  { id: 'a4', level: 'warning', who: '千川账户 · 美妆号', text: '消耗速度异常', value: '+68%' },
  { id: 'a5', level: 'warning', who: '数字人 · 林夏', text: '形象授权到期', value: '5 天' },
  { id: 'a6', level: 'warning', who: '千川账户 · 运动号', text: 'ROI 连续下滑', value: '1.12' },
  { id: 'a7', level: 'idle', who: '千川账户 · 家居号', text: '连续 7 天无投放', value: '' },
  { id: 'a8', level: 'idle', who: '素材库', text: '存储空间偏高', value: '82%' },
  { id: 'a9', level: 'idle', who: '音色 · 温柔女声', text: '30 天未使用', value: '' },
]

/* ================= 资产库存 ================= */
export const ASSET_KINDS = [
  { k: '视频', base: 820, grow: 9.6 },
  { k: '图片', base: 1460, grow: 14.2 },
  { k: '商品', base: 180, grow: 1.1 },
  { k: '数字人', base: 26, grow: 0.12 },
  { k: '音频', base: 340, grow: 2.4 },
  { k: '音色', base: 48, grow: 0.3 },
]
/** 截至某天的资产库存；企业开通前为 0 */
export function assetsAt(d: number, today: number) {
  const t = d - (today - START_AGO)
  return ASSET_KINDS.map((a) => ({ k: a.k, v: t <= 0 ? 0 : Math.round(a.base + a.grow * t) }))
}

/* ================= 热门作品 ================= */
export type Dim = 'revenue' | 'roi' | 'shows' | 'clicks'
export const DIMS: { k: Dim; name: string; label: string }[] = [
  { k: 'revenue', name: '按收益', label: '收益' },
  { k: 'roi', name: '按ROI', label: 'ROI' },
  { k: 'shows', name: '按展示次数', label: '展示次数' },
  { k: 'clicks', name: '按点击次数', label: '点击次数' },
]
export const fmtDim = (k: Dim, v: number) => (k === 'revenue' ? `¥${fmtWan(v)}` : k === 'roi' ? v.toFixed(2) : fmtWan(v))

export type HotWork = {
  id: string
  title: string
  img: string
  thumb: string
  /** 关联素材（作品的原始拍摄 / 上传素材） */
  material: { title: string; thumb: string }
  video: string
  fn: FnId
  staff: string
  dur: number
  created: number
  /** 千川投放数据；内部作品为 null */
  biz: Record<Dim, number> | null
}

const IMG = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75`
/** 悬浮预览的示例视频（CC0 / 公开测试片源），接入后替换为作品真实地址 */
const CLIPS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
]
/** 千川素材投放周期（天）：创建后持续产生投放数据，按天衰减 */
const LIFE = 14

type Seed = [title: string, img: string, fn: FnId, staff: number, dur: number, ago: number]
const QC: Seed[] = [
  ['玫瑰果油 · 种草口播', 'photo-1779228900994-5b055597a0ec', 'free', 0, 32, 3],
  ['跑鞋复刻 · 版本 A', 'photo-1560769629-975ec94e6a86', 'batch', 1, 15, 5],
  ['精华滴管 · 元素合成', 'photo-1764694187721-a5035d777fdf', 'element', 0, 12, 9],
  ['窗边自然光 · 主播口播', 'photo-1632571370770-706af0e6c17e', 'free', 4, 49, 14],
  ['琥珀精油 · 氛围短片', 'photo-1617800553712-2db4ebd9d908', 'dream', 5, 24, 18],
  ['花束出街 · 约会穿搭', 'photo-1631884884183-84a8d1f9220b', 'reverse', 3, 27, 24],
  ['精华复刻 · 版本 B', 'photo-1615900119312-2acd3a71f3aa', 'batch', 6, 13, 31],
  ['洗护套装 · 场景替换', 'photo-1766142167641-507c80e35eb9', 'element', 2, 10, 37],
  ['城市黄金时刻 · 品牌片', 'photo-1507752533523-5186b0bc4c43', 'free', 4, 45, 44],
  ['跑鞋复刻 · 版本 C', 'photo-1525966222134-fcfa99b8ae77', 'batch', 1, 16, 52],
  ['夜景车流 · 切片精选', 'photo-1603793510575-a8cf24361baa', 'slice', 2, 18, 60],
  ['黑色指甲油 · 黄皮实测', 'photo-1664198874755-e07f2695e663', 'element', 8, 35, 68],
  ['按压瓶分装 · 出差好物', 'photo-1771519902689-0a5c7be8efe6', 'dream', 5, 44, 77],
  ['栏杆街拍 · 一周穿搭', 'photo-1669901165514-e30072ec8dc9', 'reverse', 6, 34, 86],
  ['洗护平铺 · 主图构图', 'photo-1714761693838-e58d9b8677cc', 'element', 0, 20, 95],
  ['精华水乳 · 懒人护肤', 'photo-1773567844398-debd18f215b4', 'free', 1, 28, 104],
  ['高楼夜景 · 延时混剪', 'photo-1645451365229-676df30167f0', 'slice', 7, 22, 113],
  ['跑鞋测评 · 缓震实测', 'photo-1631883958724-4aebab11b6a9', 'reverse', 3, 26, 122],
  ['街头穿搭 · 逆向复刻', 'photo-1590886157883-2c3fafa47223', 'reverse', 6, 21, 131],
  ['城市骑行 · 周末路线', 'photo-1679212839469-fb16a48919ce', 'slice', 2, 19, 140],
]
const INNER: Seed[] = [
  ['夜景切片 01 · 开场', 'photo-1679212839469-fb16a48919ce', 'slice', 2, 18, 0],
  ['街拍切片 02 · 街角', 'photo-1632570866116-c999906df7bf', 'slice', 7, 11, 0],
  ['涂鸦墙穿搭 · 逆向复刻', 'photo-1760050516416-5013f983b941', 'reverse', 3, 18, 1],
  ['精华复刻 · 版本 A', 'photo-1773567844398-debd18f215b4', 'batch', 6, 12, 2],
  ['跑鞋复刻 · 版本 D', 'photo-1631883958724-4aebab11b6a9', 'batch', 1, 14, 4],
  ['高楼夜景 · 竖版切片', 'photo-1535391879778-3bae11d29a24', 'slice', 7, 19, 5],
  ['洗护套装 · 平铺展示', 'photo-1714761693838-e58d9b8677cc', 'element', 8, 16, 8],
  ['琥珀精油 · 夜间助眠', 'photo-1617800553712-2db4ebd9d908', 'dream', 5, 38, 12],
  ['黑色指甲油 · 试色合集', 'photo-1664198874755-e07f2695e663', 'element', 8, 22, 17],
  ['花束出街 · 备选版', 'photo-1631884884183-84a8d1f9220b', 'reverse', 3, 25, 23],
  ['玫瑰果油 · 口播备选', 'photo-1779228900994-5b055597a0ec', 'free', 0, 30, 30],
  ['城市黄金时刻 · 竖版', 'photo-1507752533523-5186b0bc4c43', 'free', 4, 40, 38],
  ['按压瓶 · 场景替换', 'photo-1771519902689-0a5c7be8efe6', 'element', 2, 12, 47],
  ['车流切片 · 夜色', 'photo-1603793510575-a8cf24361baa', 'slice', 2, 15, 58],
  ['窗边人像 · 补光教学', 'photo-1632571370770-706af0e6c17e', 'free', 4, 46, 84],
  ['栏杆街拍 · 混剪', 'photo-1669901165514-e30072ec8dc9', 'batch', 6, 20, 115],
]

const make = ([title, img, fn, staff, dur, ago]: Seed, i: number, today: number, qc: boolean): HotWork => ({
  id: `${qc ? 'q' : 'n'}${i}`,
  title,
  img: IMG(img, 540, 960),
  thumb: IMG(img, 120, 214),
  material: { title: `${title.split(' · ')[0]}_原始素材_${pad2(i + 1)}.mp4`, thumb: IMG((qc ? QC : INNER)[(i + 5) % (qc ? QC : INNER).length][1], 120, 214) },
  video: CLIPS[i % CLIPS.length],
  fn,
  staff: STAFF[staff].id,
  dur,
  created: today - ago,
  biz: null,
})

/**
 * 区间内的热门作品：千川作品取与区间有投放重叠的（指标按日累计、随投放天数衰减，今天按已过去比例）；
 * 内部作品取区间内创建的（按创建时间倒序）。
 */
export function hotWorks(range: DateRange, today: number): { qc: HotWork[]; inner: HotWork[] } {
  const to = Math.min(range.to, today)
  const p = todayProgress()
  const qc = QC.flatMap((seed, i) => {
    const w = make(seed, i, today, true)
    const from = Math.max(range.from, w.created)
    const last = Math.min(to, w.created + LIFE - 1)
    if (from > last) return []
    const r = rng(hash(w.title))
    const rev = 1500 + r() * 8500
    const roi = 1.3 + r() * 3.6
    const shows = 2.5e4 + r() * 2.2e5
    const ctr = 0.012 + r() * 0.05
    let f = 0
    for (let d = from; d <= last; d++) f += (1 - (0.45 * (d - w.created)) / LIFE) * (d === today ? p : 1)
    return [{ ...w, biz: { revenue: rev * f, roi, shows: shows * f, clicks: shows * ctr * f } }]
  })
  const inner = INNER.map((seed, i) => make(seed, i, today, false))
    .filter((w) => w.created >= range.from && w.created <= to)
    .sort((a, b) => b.created - a.created)
  return { qc, inner }
}

/** 作品素材池（标题 + 封面）：数据下钻的近期作品列表按此循环生成示例作品 */
export const WORK_POOL = [...QC, ...INNER].map(([title, img]) => ({ title, thumb: IMG(img, 360, 640) }))
