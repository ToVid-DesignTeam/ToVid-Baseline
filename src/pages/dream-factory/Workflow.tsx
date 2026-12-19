import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { scriptLines } from '@/pages/knowledge/model'
import { Btn, CalendarDays, ChevronDown, Clock, Copy, Download, Eye, FileText, Film, Loader2, MediaDetail, Monitor, Play, RectangleVertical, Tag, copyText, toast } from '@/aurora-kit'
import { ACTIONS, VIDEO_TYPES, avatarUrl, taskName, type AgentId, type Log, type Task, type Tone, type VideoType } from './store'
import { Bar, fmtStamp, hhmm, pad } from './parts'

const TONE: Record<Tone, { text: string; bg: string }> = {
  accent: { text: 'text-accent', bg: 'bg-accent' },
  blue: { text: 'text-blue', bg: 'bg-blue' },
  pink: { text: 'text-pink', bg: 'bg-pink' },
}

/* ================= 成果物（按任务确定性生成） ================= */

type Script = { no: number; type: VideoType; hook: string; angle: string; cta: string; shots: [string, string][] }
const HOOK: Record<VideoType, string> = {
  痛点暴击型: '还在为这件小事反复踩坑？看看{p}能怎么帮忙',
  福利钩子型: '想入手{p}？先看这份选购福利清单',
  '带货 · 对比反差型': '同一个场景，用{p}前后有什么区别？',
  沉浸式种草型: '先别听我介绍，跟着镜头体验一次{p}',
  剧情故事型: '一场误会，因为{p}有了意想不到的结局',
  测评开箱型: '拆开{p}的第一眼，先从三个细节看起',
  清单合集型: '这份好物清单里，为什么有{p}？',
  教程教学型: '三步上手{p}，新手也能轻松跟做',
  快切爆点型: '三个镜头，快速看懂{p}最值得关注的地方',
  慢镜头氛围感型: '慢一点，看光线划过{p}的表面',
  递进加速型: '从一个细节开始，镜头越切越快，带你看完{p}',
  循环钩子型: '记住这个开场画面，等{p}再次出现你就懂了',
  '问题-解决型': '这个问题为什么总解决不了？拿{p}现场试一次',
  产品演示型: '不背参数，直接演示{p}怎么用',
  故事叙事型: '第一次用{p}，是从一件小事开始的',
  生活片段型: '把{p}放进普通的一天，看它在哪些时刻派上用场',
  '广告 · 对比反差型': '同一画面分成两半，看看{p}带来的变化',
  悬念反转型: '你以为{p}会在这时登场？转折还在后面',
  证言口碑型: '先看一条关于{p}的用户体验，再把细节演示给你看',
  名人代言型: '从代言人拿起{p}的镜头切入，再接产品特写',
  蒙太奇快剪型: '动作、特写和环境声，拼出{p}的使用体验',
  纪录片式结构: '把镜头对准一个真实场景，记录{p}如何被使用',
  概念隐喻型: '用一个熟悉的画面，说清{p}想表达的概念',
  幽默喜剧型: '以为事情会按计划进行？{p}一出现，画风就变了',
}
const ANGLES = ['核心卖点特写，搭配使用前后对比', '真实使用场景跟拍，关键细节放大', '参数数据卡片配合口播讲解', '用户高频问题逐条回应']
const CTAS = ['点击下方小黄车，今天下单有惊喜', '评论区告诉我你最想先试哪一点', '收藏这条，下次选购不踩坑']

function scriptsOf(t: Task): Script[] {
  const d = Math.max(2, Number(t.duration) || 15)
  const a = Math.max(1, Math.round(d * 0.2))
  const b = d === 2 ? 1.5 : Math.max(a + 1, d - Math.max(1, Math.round(d * 0.25)))
  const seed = t.issue
  const refs = t.knowledge?.references
  const lines = refs?.length ? scriptLines(refs, t.product) : null
  return Array.from({ length: t.scripts }, (_, i) => {
    const type = t.types[i % t.types.length] ?? t.type
    const hook = lines && i === 0 ? lines.opening : HOOK[type].replace('{p}', t.product || '这款商品')
    const angle = ANGLES[(seed + i) % ANGLES.length]
    const cta = lines?.closing ?? CTAS[(seed + i) % CTAS.length]
    const cuts: [number, number, string][] = [
      [0, a, `开场钩子：${hook}${lines?.scene ? `。场景参考：${lines.scene}` : ''}`],
      [a, Math.min(b, d), `${angle}${t.human ? `，数字人「${t.human.name}」出镜口播` : '，商品实拍为主'}${lines ? `。${lines.direction} 口播：${lines.body}` : ''}`],
      [Math.min(b, d), d, `结尾引导：${cta}${lines?.review ? ` 发布前核对：${lines.review}` : ''}`],
    ]
    return { no: i + 1, type, hook, angle, cta, shots: cuts.filter(([s, e]) => e > s).map(([s, e, x]) => [`${s}–${e}s`, x]) }
  })
}
const scriptText = (t: Task, list: Script[]) =>
  [`${taskName(t)} · 脚本合集（${list.length} 份）`, `创作想法：${t.idea}`, '', ...list.map((s) => [`【脚本 ${pad(s.no)} · ${s.type}】`, `开场：${s.hook}`, ...s.shots.map(([k, v]) => `${k}  ${v}`), ''].join('\n'))].join('\n')

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

type Clip = { no: number; script: Script; take: number }
const clipsOf = (t: Task, list: Script[]): Clip[] => Array.from({ length: t.videos }, (_, i) => ({ no: i + 1, script: list[i % list.length], take: Math.floor(i / list.length) + 1 }))
const ASPECT = { '9:16': '9 / 16', '16:9': '16 / 9', '4:3': '4 / 3', '3:4': '3 / 4' } as const
const FOCUS = ['50% 50%', '30% 40%', '70% 45%', '50% 25%', '45% 70%']

/* ================= 6 位数字员工（任务详情页展示层） =================
 * 数据层仍为 脚本 0–30 · 视频 30–80 · 剪辑 80–100 三段；展示层按进度细分为 6 位 Agent：
 * 选题 0–8 · 编导 8–18 · 分镜 18–30（原 Script Agent）· 生成 30–80（原 Video Agent）· 剪辑 80–90 · 校准 90–100（原 Edit Agent）
 */
export type CrewId = 'select' | 'director' | 'storyboard' | 'generate' | 'clip' | 'calibrate'
type Crew = { id: CrewId; name: string; stage: string; intro: string; verb: string; avatar: string; tone: Tone; from: number; to: number }
export const CREW: Crew[] = [
  { id: 'select', name: '选题', stage: '选题策划', intro: '全网热点、新近爆款、政策动向，产出选题池', verb: '扫描热点趋势', avatar: 'photo-1740252117070-7aa2955b25f8', tone: 'pink', from: 0, to: 8 },
  { id: 'director', name: '编导', stage: '脚本编导', intro: '选题变脚本：结构、钩子、卖点、口播', verb: '撰写口播脚本', avatar: 'photo-1740252117013-4fb21771e7ca', tone: 'blue', from: 8, to: 18 },
  { id: 'storyboard', name: '分镜', stage: '分镜拆解', intro: '脚本拆镜头：景别、时长、节奏', verb: '拆分镜头', avatar: 'photo-1740252117012-bb53ad05e370', tone: 'accent', from: 18, to: 30 },
  { id: 'generate', name: '生成', stage: '画面生成', intro: '调模型出画面，数字人出境', verb: '生成视频画面', avatar: 'photo-1740252117044-2af197eea287', tone: 'blue', from: 30, to: 80 },
  { id: 'clip', name: '剪辑', stage: '剪辑粗剪', intro: '素材混插，完成粗剪', verb: '混插素材、粗剪', avatar: 'photo-1772371272141-0fbd644b65c4', tone: 'pink', from: 80, to: 90 },
  { id: 'calibrate', name: '校准', stage: '成片校准', intro: '画面、字幕、合规校验', verb: '校验画面与字幕', avatar: 'photo-1740252117027-4275d3f84385', tone: 'accent', from: 90, to: 100 },
]
const crewOf = (id: CrewId) => CREW.find((c) => c.id === id) ?? CREW[0]
const crewIdx = (p: number) => Math.max(0, CREW.findIndex((c) => p < c.to)) // p=100 时回落到最后一位
const crewNow = (t: Task) => (t.progress >= 100 ? CREW.length - 1 : crewIdx(t.progress))
/** 当前 Agent 的阶段内进度 0–1 */
const crewPct = (t: Task) => {
  const c = CREW[crewNow(t)]
  return Math.min(1, Math.max(0, (t.progress - c.from) / (c.to - c.from)))
}
/** 进度到达 p 的时刻：30 / 80 用真实交接时间，其余按进度线性插值 */
function timeAt(t: Task, p: number) {
  const S = t.startedAt ?? Date.now()
  if (p === 30 && t.marks[0]) return t.marks[0]
  if (p === 80 && t.marks[1]) return t.marks[1]
  const end = t.finishedAt ?? Date.now()
  return S + ((end - S) * p) / Math.max(1, t.progress)
}
/** 数据层 Agent → 展示层（过程播报归属） */
export const CREW_OF_AGENT: Record<AgentId, CrewId> = { script: 'storyboard', video: 'generate', edit: 'calibrate' }

/* ================= 群聊时间线 ================= */

type Kind = 'scripts' | 'videos'
type Msg = { key: string; agent: CrewId; at: number; text: string; danger?: boolean; kind?: Kind }

function buildChat(t: Task, logs: Log[]): Msg[] {
  const S = t.startedAt
  if (!S) return []
  const fin = t.status === 'done'
  const cur = crewNow(t)
  const passed = (i: number) => fin || i < cur // 该 Agent 已完成
  const begun = (i: number) => fin || i <= cur // 该 Agent 已开始
  const out: Msg[] = []
  // 形态 1：纯状态汇报（正在做什么 → 完成后 @ 下一位交接）
  if (passed(0)) out.push({ key: 'sel', agent: 'select', at: timeAt(t, 8), text: '正在全网扫描近期爆款趋势及政策动向... 已为您产出 5 个优质选题，@编导 Agent 请开始创作。' })
  if (passed(1)) out.push({ key: 'dir', agent: 'director', at: timeAt(t, 18), text: '正在基于选题撰写口播脚本，打磨前 3 秒钩子... 脚本已定稿，@分镜 Agent 请开始拆分镜头。' })
  // 形态 2：分镜（原 Script Agent 气泡与交互不变）
  if (begun(2)) out.push({ key: 's0', agent: 'storyboard', at: timeAt(t, 18) + 1500, text: `老板好，收到「${taskName(t)}」。已解析商品卖点，将按「${t.types.join('、')}」方向撰写 ${t.scripts} 份脚本，单条 ${t.duration} 秒、${t.ratio} 画幅。` })
  if (passed(2)) out.push({ key: 's1', agent: 'storyboard', at: timeAt(t, 30), text: `老板好，已生成 ${t.scripts} 份脚本。@生成 Agent 交给你了。`, kind: 'scripts' })
  if (passed(3)) out.push({ key: 'gen', agent: 'generate', at: timeAt(t, 80), text: `正在调用万象视频模型生成画面，${t.human ? `数字人「${t.human.name}」已就位` : '数字人已就位'}... 所有分镜视频已生成完毕。@剪辑 Agent 请开始对视频素材混插、粗剪。` })
  if (passed(4)) out.push({ key: 'clip', agent: 'clip', at: timeAt(t, 90), text: '正在混插提供的画面素材并进行粗剪... 粗剪完成，@校准 Agent 请进行最终合规与画面校验。' })
  // 形态 2：校准（原 Edit Agent 气泡与交互不变）
  if (begun(5)) out.push({ key: 'e0', agent: 'calibrate', at: timeAt(t, 90) + 1500, text: '收到 @剪辑 Agent，开始校验画面、字幕与合规项。' })
  if (fin && t.finishedAt) out.push({ key: 'e1', agent: 'calibrate', at: t.finishedAt, text: `老板好，${t.videos} 条成片已全部剪辑完成，请验收。`, kind: 'videos' })
  if (t.status === 'failed') out.push({ key: 'f', agent: CREW[cur].id, at: t.finishedAt ?? Date.now(), danger: true, text: `抱歉老板，${t.error ?? '任务执行异常'}。建议检查商品素材后重新启动，我们会从头接力。` })
  // 运行中的过程播报（模拟进度里随机产生）：归属到对应展示层 Agent，且该 Agent 已开始
  for (const l of logs) {
    if (l.tid !== t.id || l.at < S || !ACTIONS[l.agent].includes(l.text)) continue
    const id = CREW_OF_AGENT[l.agent]
    if (begun(CREW.findIndex((c) => c.id === id))) out.push({ key: `l${l.id}`, agent: id, at: l.at, text: `进度汇报：${l.text}。` })
  }
  return out.sort((x, y) => x.at - y.at)
}

/* ================= 成员状态 ================= */

type AState = 'work' | 'paused' | 'wait' | 'done' | 'fail' | 'stop'
const ASTATE: Record<AState, string> = { work: '进行中', paused: '已暂停', wait: '待交接', done: '已完成', fail: '失败', stop: '已终止' }
function stateOf(t: Task, idx: number): AState {
  if (t.status === 'config') return 'wait'
  if (t.status === 'done') return 'done'
  const st = crewNow(t)
  if (idx < st) return 'done'
  if (idx > st) return t.status === 'failed' ? 'stop' : 'wait'
  return t.status === 'running' ? 'work' : t.status === 'paused' ? 'paused' : 'fail'
}

/* ================= 工作流实况区 ================= */

const firstId = (id: CrewId) => `msg-agent-${id}-first`

/** 任务详情页右侧主工作区左半部分（70%）：成员状态栏固定，群聊流独立滚动撑满剩余高度 */
export default function Workflow({ t, logs, compact }: { t: Task; logs: Log[]; compact: boolean }) {
  const msgs = useMemo(() => buildChat(t, logs), [t, logs])
  const scripts = useMemo(() => scriptsOf(t), [t.scripts, t.types, t.duration, t.product, t.human, t.issue, t.knowledge]) // eslint-disable-line react-hooks/exhaustive-deps
  const live = t.status === 'running' || t.status === 'paused'
  const cur = CREW[crewNow(t)]
  // 分镜阶段已写完的份数：写完第 1 份即可在进度气泡中查看
  const ready = live && cur.id === 'storyboard' ? doneScripts(t) : 0

  // 贴底跟随：用户上翻查看历史时不打断
  const box = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  useLayoutEffect(() => {
    const el = box.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [msgs.length, live && cur.id, ready])

  // 每位 Agent 的第一条气泡（含正在工作的进度气泡）绑定 id，供顶部点击定位
  const firsts = new Set<string>()
  const markFirst = (id: CrewId) => (firsts.has(id) ? undefined : (firsts.add(id), firstId(id)))

  /** 点击顶部 Agent：平滑滚动到其第一条气泡并闪烁 1 秒主题色微光 */
  const locate = (id: CrewId) => {
    const el = document.getElementById(firstId(id))
    if (!el) return toast.info(`${crewOf(id).name} Agent 尚未发言`)
    stick.current = false
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const target = el.querySelector<HTMLElement>('[data-bubble]') ?? el
    const flash = () => {
      target.classList.remove('flash-highlight')
      void target.offsetWidth // 重新触发动画
      target.classList.add('flash-highlight')
      window.setTimeout(() => target.classList.remove('flash-highlight'), 1000)
    }
    // 等待平滑滚动结束（scrollend 不可用时 450ms 兜底）后再闪烁
    const sc = box.current
    let done = false
    const go = () => !done && ((done = true), flash())
    sc?.addEventListener('scrollend', go, { once: true })
    window.setTimeout(go, 450)
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-[7] flex-col" aria-label="工作流实况">
      {/* 群成员状态栏（固定不滚动）：强制单行，溢出时横向滑动 + 右侧渐隐 */}
      <AgentRail t={t} onPick={locate} />

      <div className="h-px shrink-0 bg-line" />

      {/* 群聊流：撑满剩余高度，内部独立滚动 */}
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
        }}
        className="scroll-hover min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5"
      >
        <Divider at={t.startedAt}>任务启动，数字员工群聊已建立</Divider>
        {msgs.map((m, i) => (
          <Fragment key={m.key}>
            {/* 切换发言的数字员工时插入阶段分割线，显示该阶段开始时间 */}
            {i > 0 && msgs[i - 1].agent !== m.agent && <Handoff t={t} id={m.agent} />}
            <Bubble m={m} id={markFirst(m.agent)}>
              {m.kind === 'scripts' && <ScriptsFold t={t} list={scripts} />}
              {m.kind === 'videos' && <Deliverables t={t} list={scripts} compact={compact} />}
            </Bubble>
          </Fragment>
        ))}
        {live && msgs.length > 0 && msgs[msgs.length - 1].agent !== cur.id && <Handoff t={t} id={cur.id} />}
        {live && <Working t={t} scripts={scripts.slice(0, ready)} id={markFirst(cur.id)} />}
      </div>
    </section>
  )
}

/** 群聊时间分割线 */
function Divider({ at, children }: { at?: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-[11px] text-fg-3">
      <span className="h-px flex-1 bg-line" />
      <span className="num">{at ? fmtStamp(at) : ''}</span> {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

/** 阶段交接分割线：时间取该阶段开始时刻 */
function Handoff({ t, id }: { t: Task; id: CrewId }) {
  const c = crewOf(id)
  return (
    <Divider at={c.from === 0 ? t.startedAt : timeAt(t, c.from)}>
      进入「{c.stage}」阶段，{c.name} Agent 接手
    </Divider>
  )
}

/* ---------- 顶部 Agent 列表 ---------- */

/** 单行横向排列：溢出时可横向滑动（隐藏滚动条），未滚到最右侧时右边缘渐隐 */
function AgentRail({ t, onPick }: { t: Task; onPick: (id: CrewId) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () => setFade(el.scrollWidth - el.clientWidth - el.scrollLeft > 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    el.addEventListener('scroll', check, { passive: true })
    return () => (ro.disconnect(), el.removeEventListener('scroll', check))
  }, [])
  return (
    <div
      ref={ref}
      role="list"
      aria-label="数字员工"
      className="flex shrink-0 flex-nowrap items-center justify-between overflow-x-auto px-5 pt-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={fade ? { maskImage: 'linear-gradient(to right, black 85%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to right, black 85%, transparent 100%)' } : undefined}
    >
      {CREW.map((c, i) => (
        <Fragment key={c.id}>
          {i > 0 && <Arrow />}
          <Member c={c} st={stateOf(t, i)} onPick={() => onPick(c.id)} />
        </Fragment>
      ))}
    </div>
  )
}

/** 无尾巴的实心小三角（极弱化中性色） */
function Arrow() {
  return (
    <svg aria-hidden width="8" height="10" viewBox="0 0 8 10" className="mx-2 mb-5 shrink-0 text-line-2">
      <path d="M0 0 L8 5 L0 10 Z" fill="currentColor" />
    </svg>
  )
}

/** 状态圆点：已完成（绿 ✓）· 进行中（主色 + 旋转 Loading 环）· 失败（红 ✕）· 终止（灰 ✕）· 待交接（灰色空心） */
function StatusDot({ st }: { st: AState }) {
  const box = 'relative grid size-3.5 shrink-0 place-items-center rounded-full'
  const X = <path d="M3.5 3.5 6.5 6.5M6.5 3.5 3.5 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  if (st === 'done')
    return (
      <span className={`${box} bg-success text-white`}>
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2.8 5.2 4.3 6.6 7.2 3.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    )
  if (st === 'work' || st === 'paused')
    return (
      <span className={box}>
        <span className="size-2 rounded-full bg-accent" />
        <span className={`absolute inset-0 rounded-full border-[1.5px] border-accent/25 border-t-accent ${st === 'work' ? 'animate-spin' : ''}`} />
      </span>
    )
  if (st === 'fail' || st === 'stop')
    return (
      <span className={`${box} ${st === 'fail' ? 'bg-danger' : 'bg-fg-3'} text-white`}>
        <svg width="10" height="10" viewBox="0 0 10 10">{X}</svg>
      </span>
    )
  return <span className={`${box} border-[1.5px] border-fg-3/60`} />
}

/** 单体：上方圆形头像，下方名称 + 状态圆点；悬浮显示介绍（渲染到 body，避免被横向滚动容器裁切），点击定位到其第一条气泡 */
function Member({ c, st, onPick }: { c: Crew; st: AState; onPick: () => void }) {
  const dim = st === 'wait' || st === 'stop'
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null)
  const show = (e: { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ x: r.left + r.width / 2, y: r.bottom + 6 })
  }
  return (
    // 大屏均分：每位 Agent 等分剩余宽度；小屏不小于 60px，空间不足时撑破容器横向滚动
    <div role="listitem" className="flex min-w-[60px] flex-1 justify-center">
      <button
        type="button"
        onClick={onPick}
        onMouseEnter={show}
        onMouseLeave={() => setTip(null)}
        onFocus={show}
        onBlur={() => setTip(null)}
        aria-label={`${c.name} Agent · ${ASTATE[st]}：${c.intro}`}
        className="flex flex-col items-center gap-1.5 rounded-md px-2.5 py-1.5 outline-none transition-colors duration-200 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <span className="block rounded-full" style={st === 'work' ? { animation: 'node-breathe 2.4s ease-in-out infinite' } : undefined}>
          <img src={avatarUrl(c.avatar)} alt="" loading="lazy" draggable={false} className={`size-10 rounded-full bg-surface-3 object-cover transition-[filter,opacity] duration-300 ${dim ? 'opacity-60 grayscale' : ''}`} />
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap">
          <span className={`text-[12px] font-semibold ${dim ? 'text-fg-2' : 'text-fg'}`}>{c.name}</span>
          <StatusDot st={st} />
        </span>
      </button>
      {tip &&
        createPortal(
          <span role="tooltip" className="anim-fade-up pointer-events-none fixed z-[950] w-max max-w-56 -translate-x-1/2 rounded-sm bg-surface-3 px-2.5 py-1.5 text-[12px] leading-relaxed text-fg shadow-[var(--shadow-md)]" style={{ left: tip.x, top: tip.y }}>
            <span className="font-semibold">{c.name} Agent</span>
            <span className="text-fg-3"> · {ASTATE[st]}</span>
            <span className="mt-0.5 block text-fg-2">{c.intro}</span>
          </span>,
          document.body,
        )}
    </div>
  )
}

/* ---------- 气泡 ---------- */

/** 高亮 @提及 */
function Text({ text }: { text: string }) {
  return (
    <>
      {text.split(/(@(?:选题|编导|分镜|生成|剪辑|校准) Agent)/).map((s, i) =>
        i % 2 ? (
          <span key={i} className="rounded-xs bg-accent-soft px-1 font-medium text-accent">
            {s}
          </span>
        ) : (
          s
        ),
      )}
    </>
  )
}

/** 编导 / 生成 / 校准（序号为奇数）的气泡位于右侧，与左侧的选题 / 分镜 / 剪辑交错 */
const isRight = (id: CrewId) => CREW.findIndex((c) => c.id === id) % 2 === 1
/** 右侧气泡底色：带极淡主色倾向，区分对话双方 */
const RIGHT_BG = 'bg-[color-mix(in_srgb,var(--accent)_7%,var(--surface-2))]'

/** 气泡头部：名称紧贴头像一侧，时间戳位于另一端（两端对齐） */
function Who({ id, at }: { id: CrewId; at?: number }) {
  const c = crewOf(id)
  return (
    <div className={`mb-1.5 flex items-center justify-between gap-3 text-[12px] ${isRight(id) ? 'flex-row-reverse' : ''}`}>
      <span className={`font-semibold ${TONE[c.tone].text}`}>{c.name} Agent</span>
      {at !== undefined && <span className="num text-[11px] text-fg-3">{hhmm(at)}</span>}
    </div>
  )
}

function Bubble({ m, id, children }: { m: Msg; id?: string; children?: ReactNode }) {
  const c = crewOf(m.agent)
  const right = isRight(m.agent)
  return (
    <div id={id} data-agent={m.agent} className={`anim-fade-up flex scroll-my-6 items-start gap-3 ${right ? 'flex-row-reverse' : ''}`}>
      <img src={avatarUrl(c.avatar)} alt={`${c.name} Agent`} loading="lazy" draggable={false} className="size-8 shrink-0 rounded-full bg-surface-3 object-cover" />
      <div className={`min-w-0 flex-1 ${children ? 'max-w-[600px]' : 'max-w-[560px]'}`}>
        <Who id={m.agent} at={m.at} />
        {/* 右侧气泡文字仍左对齐 */}
        <div data-bubble className={`rounded-md px-3.5 py-2.5 text-left text-[13px] leading-relaxed ${right ? 'rounded-tr-xs' : 'rounded-tl-xs'} ${m.danger ? 'bg-danger/10 text-fg ring-1 ring-danger/30' : `${right ? RIGHT_BG : 'bg-surface-2'} text-fg`}`}>
          <Text text={m.text} />
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
    </div>
  )
}

/** 分镜阶段已写完的份数（按阶段内进度折算） */
const doneScripts = (t: Task) => Math.min(t.scripts, Math.floor(crewPct(t) * t.scripts))

/** 处理中的 Agent：实时进度气泡；分镜 Agent 写完的脚本即时追加到气泡内，可随时展开查看 */
function Working({ t, scripts, id }: { t: Task; scripts: Script[]; id?: string }) {
  const c = CREW[crewNow(t)]
  const pct = crewPct(t)
  const count = c.id === 'storyboard' ? { total: t.scripts, unit: '份脚本', verb: '撰写' } : c.id === 'generate' ? { total: t.videos, unit: '条视频', verb: '生成' } : c.id === 'calibrate' ? { total: t.videos, unit: '条成片', verb: '校验' } : null
  const k = count ? Math.min(count.total, Math.floor(pct * count.total) + 1) : 0
  const partial = c.id === 'storyboard' && scripts.length > 0
  const paused = t.status === 'paused'
  return (
    <div id={id} data-agent={c.id} className={`flex scroll-my-6 items-start gap-3 ${isRight(c.id) ? 'flex-row-reverse' : ''}`} aria-live="polite">
      <span className="shrink-0 rounded-full" style={paused ? undefined : { animation: 'node-breathe 2.4s ease-in-out infinite' }}>
        <img src={avatarUrl(c.avatar)} alt={`${c.name} Agent`} loading="lazy" draggable={false} className="size-8 rounded-full bg-surface-3 object-cover" />
      </span>
      <div className={`w-full min-w-0 ${partial ? 'max-w-[600px]' : 'max-w-[360px]'}`}>
        <Who id={c.id} />
        <div data-bubble className={`rounded-md px-3.5 py-2.5 text-left ${isRight(c.id) ? `rounded-tr-xs ${RIGHT_BG}` : 'rounded-tl-xs bg-surface-2'}`}>
          <div className="flex items-center gap-2 text-[12px]">
            {paused ? <span className="size-1.5 rounded-full bg-warning" /> : <Loader2 size={16} className="animate-spin text-accent" />}
            <span className={paused ? 'text-warning' : 'text-fg-2'}>
              {paused ? '已暂停，' : '正在'}
              {count ? (
                <>
                  {count.verb}第 <span className="num text-fg">{k}</span> / <span className="num">{count.total}</span> {count.unit}
                </>
              ) : (
                `${c.verb}...`
              )}
            </span>
            <span className="num ml-auto text-[11px] text-fg-3">{Math.floor(pct * 100)}%</span>
          </div>
          <Bar value={pct * 100} tone={paused ? 'bg-warning' : TONE[c.tone].bg} className="mt-2" />
          {partial && (
            <div className="mt-3">
              <ScriptsFold t={t} list={scripts} label="查看已生成脚本" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- 折叠块 ---------- */

function Fold({ icon, label, count, right, children }: { icon: ReactNode; label: string; count: number; right?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="overflow-hidden rounded-sm bg-surface-3">
      <div className="flex items-center gap-1 pr-1.5">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-10 min-w-0 flex-1 items-center gap-2 px-3 text-left text-[12px] text-fg-2 transition-colors duration-200 hover:text-fg">
          <span className="text-fg-3">{icon}</span>
          <span className="font-medium text-fg">{open ? `收起${label.slice(2)}` : label}</span>
          <span className="num text-fg-3">{count}</span>
          <ChevronDown size={16} className={`text-fg-3 transition-transform duration-300 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`} />
        </button>
        {right}
      </div>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease-ui8)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  )
}

const TYPE_TONE = ['accent', 'pink', 'blue', 'success', 'violet', 'warning'] as const
const typeTone = (v: VideoType) => TYPE_TONE[VIDEO_TYPES.indexOf(v) % TYPE_TONE.length]

function ScriptsFold({ t, list, label = '查看脚本' }: { t: Task; list: Script[]; label?: string }) {
  const file = `${taskName(t)}-脚本.txt`
  return (
    <Fold
      icon={<FileText size={16} />}
      label={label}
      count={list.length}
      right={
        <Btn v="ghost" s="sm" onClick={() => downloadText(file, scriptText(t, list))}>
          <Download size={16} />
          下载
        </Btn>
      }
    >
      <ol className="scroll-hover max-h-[360px] divide-y divide-line overflow-y-auto border-t border-line">
        {list.map((s) => (
          <li key={s.no} className="px-3 py-3">
            <div className="flex items-center gap-2">
              <span className="num text-[12px] font-semibold text-fg">脚本 {pad(s.no)}</span>
              <Tag tone={typeTone(s.type)}>{s.type}</Tag>
              <Btn v="ghost" s="sm" aria-label={`复制脚本 ${s.no}`} className="ml-auto w-8 px-0" onClick={() => copyText(scriptText(t, [s]), '脚本已复制')}>
                <Copy size={16} />
              </Btn>
            </div>
            <p className="mt-1.5 border-l-2 border-accent pl-2.5 text-[12px] leading-relaxed text-fg">“{s.hook}”</p>
            <dl className="mt-2 space-y-1">
              {s.shots.map(([k, v]) => (
                <div key={k} className="flex gap-3 text-[12px] leading-relaxed">
                  <dt className="num w-12 shrink-0 text-fg-3">{k}</dt>
                  <dd className="min-w-0 text-fg-2">{v}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </Fold>
  )
}

/** 视频帧：以商品图为底，按序号变换取景 */
function Frame({ t, no, className = '', children }: { t: Task; no: number; className?: string; children?: ReactNode }) {
  const src = t.productRef?.thumb
  return (
    <span className={`relative block overflow-hidden bg-surface-2 ${className}`} style={{ aspectRatio: ASPECT[t.ratio] }}>
      {src ? (
        <img src={src} alt="" loading="lazy" draggable={false} className="size-full object-cover" style={{ objectPosition: FOCUS[no % FOCUS.length], transform: `scale(${1 + (no % 3) * 0.12})` }} />
      ) : (
        <span className="grid size-full place-items-center text-fg-3">
          <Film size={20} />
        </span>
      )}
      {children}
    </span>
  )
}

/* ---------- 交付成片：卡片预览 + 下载 ---------- */

function Deliverables({ t, list, compact }: { t: Task; list: Script[]; compact: boolean }) {
  const clips = clipsOf(t, list)
  const wide = t.ratio === '16:9' || t.ratio === '4:3'
  const cols = wide ? 2 : compact ? 3 : 4
  const [all, setAll] = useState(false)
  const [view, setView] = useState<number | null>(null)
  const shown = all ? clips : clips.slice(0, cols)
  const download = (c: Clip[]) => toast.success(c.length > 1 ? `已开始打包下载 ${c.length} 条成片` : `「成片 ${pad(c[0].no)}」已开始下载`)

  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-[12px]">
        <Film size={16} className="text-fg-3" />
        <span className="font-medium text-fg">交付成片</span>
        <span className="num text-fg-3">
          {clips.length} 条 · {t.ratio} · {t.duration}s
        </span>
        <Btn v="secondary" s="sm" className="ml-auto" onClick={() => download(clips)}>
          <Download size={16} />
          全部下载
        </Btn>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {shown.map((c) => (
          <div key={c.no} className="group min-w-0 overflow-hidden rounded-sm bg-surface-3">
            <button type="button" onClick={() => setView(c.no)} aria-label={`预览成片 ${c.no}`} className="block w-full">
              <Frame t={t} no={c.no}>
                <span className="absolute inset-0 grid place-items-center bg-[var(--glass)] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <span className="grid size-10 place-items-center rounded-full bg-surface/80 text-fg">
                    <Play size={16} variant="solid" />
                  </span>
                </span>
                <span className="num absolute right-1.5 bottom-1.5 rounded-xs bg-[var(--glass)] px-1.5 text-[10px] text-fg">00:{pad(Number(t.duration) || 15)}</span>
              </Frame>
            </button>
            <div className="flex items-center gap-1 py-1 pr-1 pl-2">
              <span className="min-w-0 flex-1">
                <span className="num block truncate text-[12px] font-medium text-fg">成片 {pad(c.no)}</span>
                <span className="block truncate text-[10px] text-fg-3">{c.script.type}</span>
              </span>
              <Btn v="ghost" s="sm" aria-label={`预览成片 ${c.no}`} className="w-8 px-0" onClick={() => setView(c.no)}>
                <Eye size={16} />
              </Btn>
              <Btn v="ghost" s="sm" aria-label={`下载成片 ${c.no}`} className="w-8 px-0" onClick={() => download([c])}>
                <Download size={16} />
              </Btn>
            </div>
          </div>
        ))}
      </div>
      {clips.length > cols && (
        <Btn v="ghost" s="sm" className="mt-2 w-full" onClick={() => setAll(!all)}>
          {all ? '收起' : `展开全部 ${clips.length} 条成片`}
          <ChevronDown size={16} className={`transition-transform duration-300 ${all ? 'rotate-180' : ''}`} />
        </Btn>
      )}
      <Preview t={t} clips={clips} no={view} onPick={setView} onDownload={(c) => download([c])} />
    </div>
  )
}

function Preview({ t, clips, no, onPick, onDownload }: { t: Task; clips: Clip[]; no: number | null; onPick: (n: number | null) => void; onDownload: (c: Clip) => void }) {
  // 关闭动画期间保留最后一条内容
  const [last, setLast] = useState(clips[0])
  useEffect(() => {
    const c = clips.find((x) => x.no === no)
    if (c) setLast(c)
  }, [no, clips])
  const c = clips.find((x) => x.no === no) ?? last
  if (!c) return null
  const edit = crewOf('calibrate')
  const wide = t.ratio === '16:9' || t.ratio === '4:3'
  const voice = `${c.script.hook}。${c.script.angle}。${c.script.cta}。`
  return (
    <MediaDetail
      open={no !== null}
      onClose={() => onPick(null)}
      label={`成片 ${c.no} 预览`}
      media={
        <Frame t={t} no={c.no} className={`rounded-md ${wide ? 'w-full max-w-full' : 'h-full max-h-full'}`}>
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-16 place-items-center rounded-full bg-[var(--glass)] text-fg">
              <Play size={24} variant="solid" />
            </span>
          </span>
        </Frame>
      }
      strip={
        clips.length > 1 &&
        clips.slice(0, 10).map((x) => (
          <button key={x.no} type="button" aria-label={`切换到成片 ${x.no}`} onClick={() => onPick(x.no)} className={`w-10 overflow-hidden rounded-xs transition-opacity duration-200 ${x.no === c.no ? 'ring-2 ring-accent' : 'opacity-50 hover:opacity-100'}`}>
            <Frame t={t} no={x.no} />
          </button>
        ))
      }
      title={`${taskName(t)} · 成片 ${pad(c.no)}`}
      meta={[{ icon: CalendarDays, text: `生成于 ${t.finishedAt ? fmtStamp(t.finishedAt) : '--'}` }]}
      source={{ name: `${edit.name} Agent`, sub: `${edit.stage} · 数字员工`, avatar: avatarUrl(edit.avatar) }}
      stats={[
        { icon: Clock, label: '时长', value: `${t.duration}s` },
        { icon: RectangleVertical, label: '宽高比例', value: t.ratio },
        { icon: Monitor, label: '清晰度', value: '1080P' },
        { icon: FileText, label: '对应脚本', value: `${pad(c.script.no)} · 第 ${c.take} 版` },
      ]}
      tags={[{ label: c.script.type, tone: typeTone(c.script.type) }, 'MP4', t.human ? `数字人 · ${t.human.name}` : '商品实拍']}
      desc={voice}
      descLabel="口播文案"
      actions={[{ icon: <Copy size={16} />, label: '复制文案', onClick: () => copyText(voice, '文案已复制') }]}
      primary={
        <Btn v="primary" onClick={() => onDownload(c)}>
          <Download size={16} />
          下载成片
        </Btn>
      }
    />
  )
}
