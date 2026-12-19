import { useSyncExternalStore } from 'react'
import { todayNo, type DateRange } from '@/aurora-kit'
import type { Reference, Scope } from '@/pages/knowledge/model'

/* ================= 数字员工（多智能体） ================= */
export type AgentId = 'script' | 'video' | 'edit'
export type Tone = 'accent' | 'blue' | 'pink'
export const AGENTS: { id: AgentId; name: string; role: string; stage: string; tone: Tone; avatar: string; done: string }[] = [
  { id: 'script', name: 'Script Agent', role: '脚本编剧', stage: '脚本撰写', tone: 'accent', avatar: 'photo-1740252117012-bb53ad05e370', done: '个脚本' },
  { id: 'video', name: 'Video Agent', role: '视频摄制', stage: '视频生成', tone: 'blue', avatar: 'photo-1740252117044-2af197eea287', done: '条视频' },
  { id: 'edit', name: 'Edit Agent', role: '剪辑合成', stage: '剪辑合成', tone: 'pink', avatar: 'photo-1740252117027-4275d3f84385', done: '条成片' },
]
/** 数字员工头像：本地文件 src/assets/crew/<Unsplash 图片 id>.jpg（Unsplash License，已随代码提交，不依赖外网） */
const CREW_AVATARS = import.meta.glob<string>('/src/assets/crew/*.jpg', { eager: true, query: '?url', import: 'default' })
export const avatarUrl = (id: string) => CREW_AVATARS[`/src/assets/crew/${id}.jpg`] ?? `https://images.unsplash.com/${id}?w=160&h=160&fit=crop&q=80`
/** 阶段区间：脚本 0–30 · 视频 30–80 · 剪辑 80–100 */
const STAGE_END = [30, 80, 100]
export const stageOf = (progress: number) => (progress < STAGE_END[0] ? 0 : progress < STAGE_END[1] ? 1 : 2)

/* ================= 任务 ================= */
/** config 配置中 → running / paused 进行中 → done 已完成 / failed 失败；启动即运行，无排队机制 */
export type Status = 'config' | 'running' | 'paused' | 'done' | 'failed'
/** 表单视频类型，按参考图逐行排列。 */
export const VIDEO_TYPES = [
  '痛点暴击型', '福利钩子型', '带货 · 对比反差型', '沉浸式种草型', '剧情故事型', '测评开箱型', '清单合集型', '教程教学型', '快切爆点型',
  '慢镜头氛围感型', '递进加速型', '循环钩子型', '问题-解决型', '产品演示型', '故事叙事型', '生活片段型', '广告 · 对比反差型', '悬念反转型',
  '证言口碑型', '名人代言型', '蒙太奇快剪型', '纪录片式结构', '概念隐喻型', '幽默喜剧型',
] as const
export type VideoType = (typeof VIDEO_TYPES)[number]
const DEFAULT_VIDEO_TYPE: VideoType = '沉浸式种草型'
const DEMO_VIDEO_TYPES: readonly VideoType[] = [DEFAULT_VIDEO_TYPE, '痛点暴击型', '带货 · 对比反差型', '教程教学型', '测评开箱型', '生活片段型']
export const SCRIPT_COUNTS = [1, 3, 5, 8, 10]
export const RATIOS = ['9:16', '16:9', '4:3', '3:4'] as const
export type Ratio = (typeof RATIOS)[number]
export const IDEA_MAX = 1000
export const DUR_MIN = 2
export const DUR_MAX = 30
/** 商品库 / 数字人库条目引用 */
export type Ref = { id: string; name: string; thumb?: string; sub?: string }
export type Task = {
  id: string
  /** 用户自定义的任务名称；留空时按「商品 - 1024期」自动命名 */
  title?: string
  /** 期号：自动命名用 */
  issue: number
  product: string
  productRef: Ref | null
  human: Ref | null
  idea: string
  knowledge?: { space: string; scope: Scope; references?: Reference[] }
  ratio: Ratio
  /** 多选视频类型；type 为主类型（types[0]），供看板分布统计 */
  types: VideoType[]
  type: VideoType
  /** 秒，保留输入原文以便校验 */
  duration: string
  status: Status
  /** 0–100 */
  progress: number
  /** 计划产出脚本 / 视频数 */
  scripts: number
  videos: number
  createdAt: number
  startedAt?: number
  finishedAt?: number
  /** 交接时间：[脚本→视频, 视频→剪辑]，供工作流实况区按时间线还原群聊 */
  marks: number[]
  error?: string
  /** 首次尝试启动后才展示字段校验 */
  tried?: boolean
}
export const autoName = (t: Task) => `${t.product || '未选择商品'} - ${t.issue}期`
export const taskName = (t: Task) => t.title?.trim() || autoName(t)
export const matchPrompt = (t: Task) => [t.title, t.idea, ...t.types].filter(Boolean).join(' ')
export const TITLE_MAX = 40

export type Log = { id: number; at: number; agent: AgentId; tid: string; task: string; text: string; tone?: 'success' | 'danger' }

type State = { tasks: Task[]; logs: Log[]; /** 今日各 Agent 已完成量 */ today: Record<AgentId, number> }

const PRODUCTS = ['玻尿酸补水面膜', '便携榨汁杯', '无线降噪耳机', '冻干咖啡粉', '氨基酸洗面奶', '智能体脂秤', '空气炸锅 5L', '儿童护眼台灯', '速干防晒衣', '筋膜按摩枪', '燕麦早餐脆', '香氛洗衣凝珠', '人体工学椅', '蓝牙小音箱']
const IDEAS = [
  '围绕「{p}」的核心卖点做种草：前 3 秒用真实使用场景抓住注意力，中段特写细节，结尾口播引导下单。',
  '从用户痛点切入，先还原踩坑场景，再用「{p}」给出解决方案；语气真诚像朋友分享，避免夸大功效。',
  '同价位横向测评：把「{p}」与两款竞品放在同一场景对比，用数据卡片突出优势，节奏明快。',
  '知识科普向：一分钟讲清「{p}」的原理与正确用法，搭配要点字幕，专业但不枯燥。',
]
let seq = 1
let logSeq = 1
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
/** 按序号确定性生成，刷新后配置保持一致 */
const makeTask = (i: number, status: Status, progress: number, ago: number, extra: Partial<Task> = {}): Task => {
  const product = PRODUCTS[i % PRODUCTS.length]
  const createdAt = Date.now() - ago * 60_000
  const scripts = [3, 5, 8, 3, 5][i % 5]
  const primaryType = DEMO_VIDEO_TYPES[i % DEMO_VIDEO_TYPES.length]
  const types = i % 3 === 0 ? [primaryType, DEMO_VIDEO_TYPES[(i + 2) % DEMO_VIDEO_TYPES.length]] : [primaryType]
  const started = status !== 'config'
  const ended = status === 'done' || status === 'failed'
  const startedAt = started ? createdAt + 60_000 : undefined
  const finishedAt = ended ? createdAt + (8 + (i % 5) * 3) * 60_000 : undefined
  // 按进度比例回推各阶段交接时间
  const span = startedAt ? (finishedAt ?? Date.now()) - startedAt : 0
  const marks = startedAt && progress > 0 ? STAGE_END.slice(0, 2).filter((b) => progress >= b).map((b) => startedAt + (span * b) / progress) : []
  return {
    id: `t${seq++}`,
    issue: 0,
    product,
    productRef: null,
    human: null,
    idea: IDEAS[i % IDEAS.length].replace('{p}', product),
    ratio: i % 3 ? '9:16' : RATIOS[i % 4],
    types,
    type: types[0],
    duration: String([15, 20, 12, 30, 10][i % 5]),
    status,
    progress,
    scripts,
    videos: scripts * 2,
    createdAt,
    startedAt,
    finishedAt,
    marks,
    ...extra,
  }
}

function seed(): State {
  const tasks: Task[] = [
    makeTask(0, 'running', 12, 6),
    makeTask(1, 'running', 46, 22),
    makeTask(2, 'running', 68, 31),
    makeTask(3, 'running', 88, 40),
    makeTask(4, 'paused', 54, 28),
    makeTask(5, 'running', 22, 12),
    makeTask(6, 'running', 8, 4),
    makeTask(8, 'config', 0, 3),
    makeTask(10, 'config', 0, 2),
    ...[9, 10, 11, 12, 13, 0, 1, 2, 3].map((i, k) => makeTask(i, 'done', 100, 60 + k * 35)),
    makeTask(5, 'failed', 41, 120, { error: '视频生成失败：商品主图分辨率不足' }),
    // 已选商品、尚未填写创作想法的草稿
    makeTask(7, 'config', 0, 1, { idea: '' }),
  ]
  // 期号按创建时间递增，最新任务期号最大
  ;[...tasks].sort((a, b) => a.createdAt - b.createdAt).forEach((t, k) => (t.issue = 1019 + k))
  const ago = (m: number) => Date.now() - m * 60_000
  const raw: { agent: AgentId; t: Task; text: string; at: number; tone?: Log['tone'] }[] = [
    { agent: 'script', t: tasks[0], text: '开始撰写脚本，已解析商品卖点 6 条', at: ago(5) },
    { agent: 'edit', t: tasks[3], text: '开始剪辑合成，套用「快节奏种草」模板', at: ago(9) },
    { agent: 'video', t: tasks[3], text: '完成视频生成，共 8 条镜头素材', at: ago(9.5) },
    { agent: 'video', t: tasks[2], text: '正在生成第 5 / 8 条视频', at: ago(12) },
    { agent: 'video', t: tasks[1], text: '开始生成视频，已匹配数字人「沉稳播报」', at: ago(16) },
    { agent: 'script', t: tasks[1], text: '完成脚本撰写，产出 4 个脚本', at: ago(16.5), tone: 'success' },
    { agent: 'edit', t: tasks[9], text: '完成剪辑合成，交付 10 条成片', at: ago(58), tone: 'success' },
    { agent: 'video', t: tasks[18], text: '视频生成失败：商品主图分辨率不足', at: ago(96), tone: 'danger' },
    { agent: 'script', t: tasks[2], text: '完成脚本撰写，产出 5 个脚本', at: ago(24), tone: 'success' },
  ]
  const logs: Log[] = raw
    .map(({ t, ...l }) => ({ ...l, tid: t.id, task: taskName(t) }))
    .sort((a, b) => b.at - a.at)
    .map((l) => ({ ...l, id: logSeq++ }))
  return { tasks, logs, today: { script: 34, video: 61, edit: 27 } }
}

let state = seed()
const subs = new Set<() => void>()
const set = (f: (s: State) => State) => {
  state = f(state)
  subs.forEach((x) => x())
}
/** 模拟进度仅在看板有订阅者时运行，离开页面即停止 */
let timer: ReturnType<typeof setInterval> | undefined
const subscribe = (f: () => void) => {
  subs.add(f)
  timer ??= setInterval(tick, 1800)
  return () => {
    subs.delete(f)
    if (!subs.size && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }
}
export const useFactory = () => useSyncExternalStore(subscribe, () => state)

const log = (s: State, agent: AgentId, t: Task, text: string, tone?: Log['tone']): State => ({ ...s, logs: [{ id: logSeq++, at: Date.now(), agent, tid: t.id, task: taskName(t), text, tone }, ...s.logs].slice(0, 200) })
const patch = (id: string, f: (t: Task) => Task) => set((s) => ({ ...s, tasks: s.tasks.map((x) => (x.id === id ? f(x) : x)) }))

/* ================= 商品库绑定 ================= */
let bound = false
/** 首次进入页面时，把示例任务映射到商品库 / 数字人库的真实条目（带缩略图），仅执行一次 */
export function bindLibrary(products: Ref[], humans: Ref[]) {
  if (bound || !products.length) return
  bound = true
  set((s) => {
    const tasks = s.tasks.map((t, i): Task => {
      if (t.productRef) return t
      const p = products[i % products.length]
      const human = humans.length && t.status !== 'config' && i % 2 === 0 ? humans[i % humans.length] : t.human
      return { ...t, product: p.name, productRef: p, human, idea: t.idea.split(t.product).join(p.name) }
    })
    const names = new Map(tasks.map((t) => [t.id, taskName(t)]))
    return { ...s, tasks, logs: s.logs.map((l) => ({ ...l, task: names.get(l.tid) ?? l.task })) }
  })
}

/* ================= 操作 ================= */
/** 启动配置中 / 失败的任务：立即进入运行 */
export function launch(id: string, knowledge: Task['knowledge']) {
  set((s) => {
    const t = s.tasks.find((x) => x.id === id)
    if (!t) return s
    const nt: Task = { ...t, knowledge, status: 'running', progress: 0, error: undefined, tried: false, startedAt: Date.now(), finishedAt: undefined, marks: [] }
    const next = { ...s, tasks: s.tasks.map((x) => (x.id === id ? nt : x)) }
    return log(next, 'script', nt, '接收任务，开始解析商品信息')
  })
}

type Editable = Partial<Pick<Task, 'title' | 'productRef' | 'human' | 'idea' | 'ratio' | 'types' | 'duration' | 'scripts' | 'knowledge'>>
export const updateConfig = (id: string, p: Editable) =>
  patch(id, (t) => {
    const n = { ...t, ...p }
    return { ...n, product: n.productRef?.name ?? '', type: n.types[0] ?? t.type, videos: n.scripts * 2 }
  })
export const markTried = (id: string) => patch(id, (t) => ({ ...t, tried: true }))

export type Errors = Partial<Record<'product' | 'idea' | 'types' | 'duration', string>>
export function validate(t: Task): Errors {
  const e: Errors = {}
  if (!t.productRef && !t.product) e.product = '请选择商品'
  if (!t.idea.trim()) e.idea = '请填写创作想法'
  if (!t.types.length) e.types = '请至少选择一种视频类型'
  const d = Number(t.duration)
  if (!t.duration) e.duration = '请填写视频时长'
  else if (!Number.isInteger(d) || d < DUR_MIN || d > DUR_MAX) e.duration = `时长需为 ${DUR_MIN}–${DUR_MAX} 秒`
  return e
}
/** 暂停 / 继续（仅看板提供） */
export function togglePause(id: string) {
  set((s) => ({ ...s, tasks: s.tasks.map((x) => (x.id === id && (x.status === 'running' || x.status === 'paused') ? { ...x, status: x.status === 'running' ? 'paused' : 'running' } : x)) }))
}
/** 新建任务：以「配置中」插入列表顶部 */
export function createTask(): Task {
  const issue = Math.max(1018, ...state.tasks.map((x) => x.issue)) + 1
  const t: Task = { ...makeTask(0, 'config', 0, 0), issue, product: '', productRef: null, human: null, idea: '', ratio: '9:16', types: [DEFAULT_VIDEO_TYPE], type: DEFAULT_VIDEO_TYPE, scripts: 3, videos: 6, duration: '5', marks: [] }
  set((s) => ({ ...s, tasks: [t, ...s.tasks] }))
  return t
}

/* ================= 模拟实时进度 ================= */
/** Agent 过程播报（工作流实况区据此区分进度汇报与交接里程碑） */
export const ACTIONS: Record<AgentId, string[]> = {
  script: ['提炼核心卖点与目标人群', '生成分镜脚本初稿', '优化开头 3 秒钩子文案', '校对口播字数与时长'],
  video: ['匹配数字人形象与音色', '生成口播镜头', '渲染商品特写镜头', '合成场景空镜'],
  edit: ['添加字幕与花字', '匹配背景音乐节拍', '调色与转场处理', '导出 9:16 成片'],
}
const AGENT_AT: AgentId[] = ['script', 'video', 'edit']
function tick() {
  set((s) => {
    let next = s
    for (const t of s.tasks) {
      if (t.status !== 'running') continue
      const before = stageOf(t.progress)
      const p = Math.min(100, t.progress + 0.4 + Math.random() * 1.4)
      let nt: Task = { ...t, progress: p }
      const agent = AGENT_AT[before]
      if (p >= 100) {
        nt = { ...nt, status: 'done', finishedAt: Date.now() }
        next = log(next, 'edit', nt, `完成剪辑合成，交付 ${nt.videos} 条成片`, 'success')
        next = { ...next, today: { ...next.today, edit: next.today.edit + nt.videos } }
      } else if (stageOf(p) !== before) {
        nt = { ...nt, marks: [...t.marks, Date.now()] }
        const done = before === 0 ? `完成脚本撰写，产出 ${t.scripts} 个脚本` : `完成视频生成，共 ${t.videos} 条视频`
        next = log(next, agent, nt, done, 'success')
        next = { ...next, today: { ...next.today, [agent]: next.today[agent] + (before === 0 ? t.scripts : t.videos) } }
        next = log(next, AGENT_AT[before + 1], nt, before === 0 ? '接收脚本，开始生成视频' : '接收视频素材，开始剪辑合成')
      } else if (Math.random() < 0.05) {
        next = log(next, agent, nt, pick(ACTIONS[agent]))
      }
      next = { ...next, tasks: next.tasks.map((x) => (x.id === t.id ? nt : x)) }
    }
    return next
  })
}

/* ================= 累积数据（受日期范围控制） ================= */
/** 历史日产能：按日序号生成稳定的伪随机数据 */
const hash = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}
const dayStats = (d: number) => {
  const tasks = 8 + Math.floor(hash(d) * 10)
  const scripts = tasks * (3 + Math.floor(hash(d + 0.5) * 3))
  return { tasks, scripts, videos: scripts * 2 - Math.floor(hash(d + 0.25) * 6) }
}
export function totals(s: State, r: DateRange) {
  const today = todayNo()
  const sum = { tasks: 0, scripts: 0, videos: 0 }
  for (let d = r.from; d <= Math.min(r.to, today); d++) {
    const x =
      d === today
        ? { tasks: s.tasks.length, scripts: s.today.script, videos: s.today.edit }
        : dayStats(d)
    sum.tasks += x.tasks
    sum.scripts += x.scripts
    sum.videos += x.videos
  }
  return sum
}
