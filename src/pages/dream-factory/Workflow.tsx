import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Btn, CalendarDays, CheckCircle2, ChevronDown, ChevronRight, Clock, Copy, Download, Eye, FileText, Film, Loader2, MediaDetail, Monitor, Play, RectangleVertical, Tag, copyText, toast } from '@/aurora-kit'
import { ACTIONS, AGENTS, VIDEO_TYPES, avatarUrl, stageOf, taskName, type AgentId, type Log, type Task, type Tone, type VideoType } from './store'
import { Bar, fmtStamp, hhmm, pad } from './parts'

const TONE: Record<Tone, { text: string; bg: string }> = {
  accent: { text: 'text-accent', bg: 'bg-accent' },
  blue: { text: 'text-blue', bg: 'bg-blue' },
  pink: { text: 'text-pink', bg: 'bg-pink' },
}
const agentOf = (id: AgentId) => AGENTS.find((a) => a.id === id) ?? AGENTS[0]
/** 阶段内进度 0–1：脚本 0–30 · 视频 30–80 · 剪辑 80–100 */
const localPct = (p: number) => {
  const st = stageOf(p)
  return st === 0 ? p / 30 : st === 1 ? (p - 30) / 50 : (p - 80) / 20
}

/* ================= 成果物（按任务确定性生成） ================= */

type Script = { no: number; type: VideoType; hook: string; angle: string; cta: string; shots: [string, string][] }
const HOOK: Record<VideoType, string> = {
  种草推荐: '最近被问爆的{p}，今天一次说清楚它好在哪',
  痛点打击: '还在为这件小事反复踩坑？{p}一招解决',
  测评对比: '同价位三款横评，{p}凭什么赢',
  知识科普: '一分钟看懂{p}的原理和正确用法',
  开箱测评: '拆开{p}的第一眼，细节比想象更用心',
  场景演绎: '把{p}放进真实的一天，看它在哪些时刻派上用场',
  剧情短片: '一场误会，因为{p}有了意想不到的结局',
  达人口播: '用了三个月，说说{p}的真实感受',
  产品展示: '360° 看清{p}的每一处细节',
  使用教程: '三步上手{p}，新手也能一次用对',
  前后对比: '用{p}前 vs 用{p}后，差别一眼可见',
  用户证言: '听听真实用户怎么评价{p}',
  直播切片: '直播间被抢空的{p}，到底有什么魔力',
  促销活动: '{p}限时福利来了，错过再等一年',
  品牌故事: '{p}背后，是一个团队十年的坚持',
  工厂溯源: '走进工厂，看{p}是怎样一步步做出来的',
  好物合集: '这份清单里，{p}是我回购最多的一件',
  搞笑段子: '自从有了{p}，家里每天都在上演名场面',
  '生活 Vlog': '记录有{p}陪伴的普通一天',
  挑战互动: '{p}挑战赛开始，你能坚持几秒',
  节日热点: '节日送礼不踩雷，{p}稳稳拿捏',
  问答解惑: '关于{p}你最关心的 5 个问题，一次回答',
  情感共鸣: '那些被{p}温柔接住的小时刻',
  价格对比: '同样的钱，买{p}到底值不值',
}
const ANGLES = ['核心卖点特写，搭配使用前后对比', '真实使用场景跟拍，关键细节放大', '参数数据卡片配合口播讲解', '用户高频问题逐条回应']
const CTAS = ['点击下方小黄车，今天下单有惊喜', '评论区告诉我你最想先试哪一点', '收藏这条，下次选购不踩坑']

function scriptsOf(t: Task): Script[] {
  const d = Math.max(2, Number(t.duration) || 15)
  const a = Math.max(1, Math.round(d * 0.2))
  const b = Math.max(a + 1, d - Math.max(1, Math.round(d * 0.25)))
  const seed = t.issue
  return Array.from({ length: t.scripts }, (_, i) => {
    const type = t.types[i % t.types.length] ?? t.type
    const hook = HOOK[type].replace('{p}', t.product || '这款商品')
    const angle = ANGLES[(seed + i) % ANGLES.length]
    const cta = CTAS[(seed + i) % CTAS.length]
    const cuts: [number, number, string][] = [
      [0, a, `开场钩子：${hook}`],
      [a, Math.min(b, d), `${angle}${t.human ? `，数字人「${t.human.name}」出镜口播` : '，商品实拍为主'}`],
      [Math.min(b, d), d, `结尾引导：${cta}`],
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

/* ================= 群聊时间线 ================= */

type Kind = 'scripts' | 'clips' | 'videos'
type Msg = { key: string; agent: AgentId; at: number; text: string; danger?: boolean; kind?: Kind }

function buildChat(t: Task, logs: Log[]): Msg[] {
  const S = t.startedAt
  if (!S) return []
  const [m0, m1] = t.marks
  const out: Msg[] = [
    { key: 's0', agent: 'script', at: S, text: `老板好，收到「${taskName(t)}」。已解析商品卖点，将按「${t.types.join('、')}」方向撰写 ${t.scripts} 份脚本，单条 ${t.duration} 秒、${t.ratio} 画幅。` },
  ]
  if (m0) {
    out.push({ key: 's1', agent: 'script', at: m0, text: `老板好，已生成 ${t.scripts} 份脚本。@Video Agent 交给你了。`, kind: 'scripts' })
    out.push({ key: 'v0', agent: 'video', at: m0 + 3000, text: `收到 @Script Agent。${t.human ? `已匹配数字人「${t.human.name}」出镜` : '未指定主角，采用商品实拍风格'}，开始生成 ${t.videos} 条视频素材。` })
  }
  if (m1) {
    out.push({ key: 'v1', agent: 'video', at: m1, text: `${t.videos} 条视频素材已全部生成，镜头与口播已对齐。@Edit Agent 请接手剪辑。`, kind: 'clips' })
    out.push({ key: 'e0', agent: 'edit', at: m1 + 3000, text: '收到 @Video Agent，开始添加字幕、匹配配乐节拍并处理转场。' })
  }
  if (t.status === 'done' && t.finishedAt) out.push({ key: 'e1', agent: 'edit', at: t.finishedAt, text: `老板好，${t.videos} 条成片已全部剪辑完成，请验收。`, kind: 'videos' })
  if (t.status === 'failed') out.push({ key: 'f', agent: AGENTS[stageOf(t.progress)].id, at: t.finishedAt ?? Date.now(), danger: true, text: `抱歉老板，${t.error ?? '任务执行异常'}。建议检查商品素材后重新启动，我们会从头接力。` })
  // 运行中的过程播报（模拟进度里随机产生）
  for (const l of logs) if (l.tid === t.id && l.at >= S && ACTIONS[l.agent].includes(l.text)) out.push({ key: `l${l.id}`, agent: l.agent, at: l.at, text: `进度汇报：${l.text}。` })
  return out.sort((x, y) => x.at - y.at)
}

/* ================= 成员状态 ================= */

type AState = 'idle' | 'work' | 'paused' | 'wait' | 'done' | 'fail' | 'stop'
const WORKING = ['正在撰写脚本', '正在生成视频', '正在剪辑合成']
const ASTATE: Record<Exclude<AState, 'work'>, { label: string; dot: string }> = {
  idle: { label: '待命中', dot: 'bg-fg-3' },
  paused: { label: '已暂停', dot: 'bg-warning' },
  wait: { label: '等待交接', dot: 'bg-fg-3' },
  done: { label: '已完成', dot: 'bg-success' },
  fail: { label: '执行失败', dot: 'bg-danger' },
  stop: { label: '已中止', dot: 'bg-fg-3' },
}
function stateOf(t: Task, idx: number): AState {
  if (t.status === 'config') return 'idle'
  if (t.status === 'done') return 'done'
  const st = stageOf(t.progress)
  if (idx < st) return 'done'
  if (idx > st) return t.status === 'failed' ? 'stop' : 'wait'
  return t.status === 'running' ? 'work' : t.status === 'paused' ? 'paused' : 'fail'
}

/* ================= 工作流实况区 ================= */

/** 任务详情页右侧主工作区左半部分（70%）：成员状态栏固定，群聊流独立滚动撑满剩余高度 */
export default function Workflow({ t, logs, compact }: { t: Task; logs: Log[]; compact: boolean }) {
  const msgs = useMemo(() => buildChat(t, logs), [t, logs])
  const scripts = useMemo(() => scriptsOf(t), [t.scripts, t.types, t.duration, t.product, t.human, t.issue]) // eslint-disable-line react-hooks/exhaustive-deps
  const live = t.status === 'running' || t.status === 'paused'

  // 贴底跟随：用户上翻查看历史时不打断
  const box = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  useLayoutEffect(() => {
    const el = box.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [msgs.length, live && stageOf(t.progress)])

  return (
    <section className="flex min-h-0 min-w-0 flex-[7] flex-col" aria-label="工作流实况">
      {/* 群成员状态栏（固定不滚动） */}
      <div className="flex shrink-0 items-center gap-1 px-5 pt-4 pb-4">
        {AGENTS.map((a, i) => (
          <div key={a.id} className="contents">
            {i > 0 && <Arrow lit={stateOf(t, i - 1) === 'done'} />}
            <Member t={t} idx={i} compact={compact} />
          </div>
        ))}
      </div>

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
            <Bubble m={m}>
              {m.kind === 'scripts' && <ScriptsFold t={t} list={scripts} />}
              {m.kind === 'clips' && <ClipsFold t={t} list={scripts} />}
              {m.kind === 'videos' && <Deliverables t={t} list={scripts} compact={compact} />}
            </Bubble>
          </Fragment>
        ))}
        {live && msgs.length > 0 && msgs[msgs.length - 1].agent !== AGENTS[stageOf(t.progress)].id && <Handoff t={t} id={AGENTS[stageOf(t.progress)].id} />}
        {live && <Working t={t} />}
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

/** 阶段交接分割线：时间取该阶段开始时刻（脚本 = 启动时间，其余 = 上一阶段完成时间） */
function Handoff({ t, id }: { t: Task; id: AgentId }) {
  const idx = AGENTS.findIndex((a) => a.id === id)
  const a = AGENTS[idx]
  return (
    <Divider at={idx === 0 ? t.startedAt : t.marks[idx - 1]}>
      进入「{a.stage}」阶段，{a.name} 接手
    </Divider>
  )
}

/** Video Agent 位于聊天右侧，与另外两位错开 */
const isRight = (id: AgentId) => id === 'video'

function Arrow({ lit }: { lit: boolean }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center transition-colors duration-300 ${lit ? 'text-accent' : 'text-fg-3'}`}>
      <span className={`h-px w-3 ${lit ? 'bg-accent' : 'bg-line-2'}`} />
      <ChevronRight size={16} className="-ml-1.5" />
    </span>
  )
}

function Member({ t, idx, compact }: { t: Task; idx: number; compact: boolean }) {
  const a = AGENTS[idx]
  const st = stateOf(t, idx)
  const work = st === 'work'
  const label = work ? WORKING[idx] : ASTATE[st].label
  const dim = st === 'idle' || st === 'wait' || st === 'stop'
  const extra = st === 'done' ? `${idx === 0 ? t.scripts : t.videos} ${a.done}` : work || st === 'paused' ? `${Math.floor(localPct(t.progress) * 100)}%` : ''
  return (
    <div className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-3 py-2.5 transition-colors duration-300 ${work ? 'bg-accent-soft' : 'bg-surface-2'}`}>
      <span className="relative shrink-0">
        <span className="block rounded-full" style={work ? { animation: 'node-breathe 2.4s ease-in-out infinite' } : undefined}>
          <img src={avatarUrl(a.avatar)} alt="" loading="lazy" draggable={false} className={`size-9 rounded-full bg-surface-3 object-cover transition-[filter,opacity] duration-300 ${dim ? 'opacity-60 grayscale' : ''}`} />
        </span>
        {st === 'done' && (
          <span className="absolute -right-1 -bottom-1 grid place-items-center rounded-full bg-surface text-success">
            <CheckCircle2 size={16} variant="solid" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[13px] font-semibold ${dim ? 'text-fg-2' : 'text-fg'}`}>{compact ? a.name.replace(' Agent', '') : a.name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11px]">
          {work ? <Loader2 size={16} className="-my-1 animate-spin text-accent" /> : <span className={`size-1.5 shrink-0 rounded-full ${ASTATE[st].dot}`} />}
          <span className={`truncate ${work ? 'text-accent' : st === 'fail' ? 'text-danger' : st === 'paused' ? 'text-warning' : 'text-fg-3'}`}>{label}</span>
        </span>
      </span>
      {extra && !compact && <span className="num shrink-0 text-[11px] text-fg-3">{extra}</span>}
    </div>
  )
}

/* ---------- 气泡 ---------- */

/** 高亮 @提及 */
function Text({ text }: { text: string }) {
  return (
    <>
      {text.split(/(@(?:Script|Video|Edit) Agent)/).map((s, i) =>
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

function Who({ id, at }: { id: AgentId; at?: number }) {
  const a = agentOf(id)
  return (
    <div className={`mb-1.5 flex items-center gap-2 text-[12px] ${isRight(id) ? 'flex-row-reverse' : ''}`}>
      <span className={`font-semibold ${TONE[a.tone].text}`}>{a.name}</span>
      <span className="text-fg-3">{a.role}</span>
      {at !== undefined && <span className="num text-[11px] text-fg-3">{hhmm(at)}</span>}
    </div>
  )
}

function Bubble({ m, children }: { m: Msg; children?: ReactNode }) {
  const a = agentOf(m.agent)
  return (
    <div className={`anim-fade-up flex items-start gap-3 ${isRight(m.agent) ? 'flex-row-reverse' : ''}`}>
      <img src={avatarUrl(a.avatar)} alt={a.name} loading="lazy" draggable={false} className="size-8 shrink-0 rounded-full bg-surface-3 object-cover" />
      <div className={`min-w-0 flex-1 ${children ? 'max-w-[600px]' : 'max-w-[560px]'}`}>
        <Who id={m.agent} at={m.at} />
        <div className={`rounded-md ${isRight(m.agent) ? 'rounded-tr-xs' : 'rounded-tl-xs'} px-3.5 py-2.5 text-[13px] leading-relaxed ${m.danger ? 'bg-danger/10 text-fg ring-1 ring-danger/30' : 'bg-surface-2 text-fg'}`}>
          <Text text={m.text} />
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
    </div>
  )
}

/** 处理中的 Agent：实时进度气泡 */
function Working({ t }: { t: Task }) {
  const st = stageOf(t.progress)
  const a = AGENTS[st]
  const pct = Math.min(1, Math.max(0, localPct(t.progress)))
  const total = st === 0 ? t.scripts : t.videos
  const k = Math.min(total, Math.floor(pct * total) + 1)
  const unit = ['份脚本', '条视频', '条成片'][st]
  const paused = t.status === 'paused'
  return (
    <div className={`flex items-start gap-3 ${isRight(a.id) ? 'flex-row-reverse' : ''}`} aria-live="polite">
      <span className="shrink-0 rounded-full" style={paused ? undefined : { animation: 'node-breathe 2.4s ease-in-out infinite' }}>
        <img src={avatarUrl(a.avatar)} alt={a.name} loading="lazy" draggable={false} className="size-8 rounded-full bg-surface-3 object-cover" />
      </span>
      <div className="w-full max-w-[360px] min-w-0">
        <Who id={a.id} />
        <div className={`rounded-md ${isRight(a.id) ? 'rounded-tr-xs' : 'rounded-tl-xs'} bg-surface-2 px-3.5 py-2.5`}>
          <div className="flex items-center gap-2 text-[12px]">
            {paused ? <span className="size-1.5 rounded-full bg-warning" /> : <Loader2 size={16} className="animate-spin text-accent" />}
            <span className={paused ? 'text-warning' : 'text-fg-2'}>
              {paused ? '已暂停，' : '正在'}
              {['撰写', '生成', '剪辑'][st]}第 <span className="num text-fg">{k}</span> / <span className="num">{total}</span> {unit}
            </span>
            <span className="num ml-auto text-[11px] text-fg-3">{Math.floor(pct * 100)}%</span>
          </div>
          <Bar value={pct * 100} tone={paused ? 'bg-warning' : TONE[a.tone].bg} className="mt-2" />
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

function ScriptsFold({ t, list }: { t: Task; list: Script[] }) {
  const file = `${taskName(t)}-脚本.txt`
  return (
    <Fold
      icon={<FileText size={16} />}
      label="查看脚本"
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

function ClipsFold({ t, list }: { t: Task; list: Script[] }) {
  const clips = clipsOf(t, list)
  const wide = t.ratio === '16:9' || t.ratio === '4:3'
  return (
    <Fold icon={<Film size={16} />} label="查看镜头素材" count={clips.length}>
      <div className="scroll-hover grid max-h-[320px] gap-2 overflow-y-auto border-t border-line p-3" style={{ gridTemplateColumns: `repeat(${wide ? 3 : 6}, minmax(0, 1fr))` }}>
        {clips.map((c) => (
          <Frame key={c.no} t={t} no={c.no} className="rounded-xs">
            <span className="num absolute bottom-1 left-1 rounded-xs bg-[var(--glass)] px-1 text-[10px] text-fg">{pad(c.no)}</span>
          </Frame>
        ))}
      </div>
    </Fold>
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
  const edit = AGENTS[2]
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
      source={{ name: edit.name, sub: `${edit.role} · 数字员工`, avatar: avatarUrl(edit.avatar) }}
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
