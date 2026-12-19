import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AudioWaveform, Btn, Camera, ChevronRight, Clapperboard, Clock, CreditCard, Crown, Download, ELEMENT_TONE, Eye, Gem, Lightbulb, Play, ShotDetail, Shuffle, Sparkles, Tag, Timer, WxElementLab, WxReverseLab, X, Zap, toast } from '@/aurora-kit'
import { timeText } from '../hd/store'
import { ORIGIN, type Task, type Video } from './store'
import { Poster } from './Workbench'

/**
 * 拆解报告超大弹窗：固定在视口中央，四周距视口边缘 24px（inset-6，同数字人衍生形象弹窗）。
 * 三段式：顶部标题 + 关闭 / 内容区（内部纵向滚动）/ 底部操作栏（固定在底部）。
 * 报告正文暂以分区骨架占位，后续填入分镜拆解、数据指标与 AI 建议。
 */
/** onReplicate 未传时（如万象智作 · 元素工坊内查看），底部不显示「逆向工坊 / 元素工坊」跳转复刻按钮 */
export function ReportModal({ task, onClose, onReplicate }: { task: Task | null; onClose: () => void; onReplicate?: (t: Task) => void }) {
  // 关闭动画期间保留上一次的内容
  const [last, setLast] = useState(task)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    if (task) return void (setLast(task), setClosing(false))
    if (!last) return
    setClosing(true)
    const t = setTimeout(() => setLast(null), 160)
    return () => clearTimeout(t)
  }, [task]) // eslint-disable-line react-hooks/exhaustive-deps
  const cur = task ?? last
  if (!cur) return null
  return createPortal(<Panel key={cur.id} task={cur} closing={closing} onClose={onClose} onReplicate={onReplicate && (() => onReplicate(cur))} />, document.body)
}

function Panel({ task, closing, onClose, onReplicate }: { task: Task; closing: boolean; onClose: () => void; onReplicate?: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const v = task.video
  const title = `爆款拆解报告 - ${v.name}`
  // 片段详情（叠在报告之上）：clip 保留最后一次内容，供关闭动画使用
  const [clip, setClip] = useState<number[] | null>(null)
  const [clipOpen, setClipOpen] = useState(false)
  const clipRef = useRef(false)
  clipRef.current = clipOpen
  const play = (segs: number[]) => (setClip(segs), setClipOpen(true))

  // 锁定页面滚动；Esc 关闭（片段详情打开时 Esc 只关闭片段详情）
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !clipRef.current && onClose()
    window.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', key)
    }
  }, [onClose])

  const at = timeText(task.at)
  const r = report(v)
  const d = deep(KINDS.findIndex((k) => k.tags === r.tags), r.flow)
  return (
    <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true" aria-label={title}>
      <div onClick={onClose} className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-150 ${closing ? 'opacity-0' : 'opacity-100'}`} />
      <div
        ref={panel}
        tabIndex={-1}
        className={`anim-fade-up absolute inset-6 flex flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-4)] outline-none transition-[opacity,scale] duration-150 ${closing ? 'scale-[.98] opacity-0' : ''}`}
      >
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-line px-6">
          <h2 className="min-w-0 truncate text-[16px] font-bold tracking-[-0.015em] text-fg" title={title}>
            {title}
          </h2>
          <Tag tone={ORIGIN[v.origin].tone}>{ORIGIN[v.origin].name}</Tag>
          <Btn v="secondary" s="sm" aria-label="关闭" title="关闭" onClick={onClose} className="ml-auto w-8 shrink-0 !px-0">
            <X size={16} />
          </Btn>
        </header>

        <div className="scroll-hover min-h-0 flex-1 overflow-y-auto">
          {/* 详情各模块为隐形容器，彼此以 48px 隔开；摘要区额外下沉 16px，与详情区形成 64px 切割 */}
          <div className="mx-auto flex max-w-300 flex-col gap-12 px-6 py-8">
            {/* 摘要区：封面 + 基本信息 + AI 总结 / 数据指标 / 视频结构 */}
            <section className="mb-4 flex flex-col gap-6">
              {/* 封面与右侧（信息行 + 结论卡片）等高：封面拉伸至右侧内容总高度（画面裁切填充），结论卡片撑满剩余高度 */}
              <div className="flex items-stretch gap-6">
                <Poster video={v} className="w-80 !aspect-auto self-stretch rounded-md" />
                <div className="flex min-w-0 flex-1 flex-col gap-4">
                  <div className="flex h-7 min-w-0 items-center gap-3">
                    <div className="min-w-0 truncate text-[20px] leading-7 font-bold tracking-[-0.02em] text-fg" title={v.name}>
                      {v.name}
                    </div>
                    <span className="num shrink-0 text-[12px] text-fg-3">
                      拆解于 {at.date} {at.time.slice(0, 5)}
                    </span>
                    <div className="ml-auto flex shrink-0 items-center gap-2">
                      {r.tags.map((t, i) => (
                        <Tag key={t} tone={i === 0 ? 'accent' : 'neutral'}>
                          {t}
                        </Tag>
                      ))}
                    </div>
                  </div>

                  {/* AI 总结：报告定调，用页面最深底板 + 顶部主题色渐变边缘包裹 */}
                  <div className="relative flex flex-1 flex-col gap-3 overflow-hidden rounded-lg bg-bg p-6">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-accent to-transparent" />
                    <span aria-hidden className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-accent/10 to-transparent" />
                    <div className="relative flex items-center gap-2 text-[12px] leading-5 font-medium text-accent">
                      <Sparkles size={16} />
                      AI 总结
                    </div>
                    <div className="relative flex gap-3">
                      <span aria-hidden className="h-6 shrink-0 font-serif text-[32px] leading-none text-accent/40">
                        “
                      </span>
                      <Rich segs={r.summary} className="text-[14px] leading-7 text-fg" />
                    </div>
                  </div>
                </div>
              </div>

              {/* 数据指标矩阵：四列等宽，空间不足时自动折行（纯 CSS 自适应，不依赖尺寸监听） */}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                {r.metrics.map((m) => (
                  <Metric key={m.label} {...m} filled />
                ))}
              </div>

              {/* 视频结构：节点去卡片化融入背景，仅靠顶部色条（由浅到深推进至转化）、片段时长与名称传达；
                  各节点等分整行宽度（不出现水平滚动），箭头与节点垂直居中对齐 */}
              <ol className="flex items-center gap-3 pt-2">
                {r.flow.map((n, i) => (
                  <li key={n.name} className="flex min-w-0 flex-1 items-center gap-3">
                    {i > 0 && <ChevronRight size={20} aria-hidden className="shrink-0 text-fg-2" />}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="h-1 rounded-full bg-accent" style={{ opacity: 0.3 + (0.7 * i) / (r.flow.length - 1) }} />
                      <span className="num mt-3 text-[12px] leading-4 font-bold text-accent">{secs(n.to - n.from)}</span>
                      <div className="mt-1.5 truncate text-[14px] leading-5 font-semibold text-fg" title={n.name}>
                        {n.name}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* 详情区 · 第二部分：产品出场节奏（指标矩阵 + 展示形式 / AI 分析结论双栏） */}
            <Section icon={<Clock size={16} />} title="产品出场节奏" desc="核心卖点与出场方式分析">
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                  {r.debut.metrics.map((m) => (
                    <Metric key={m.label} {...m} />
                  ))}
                </div>

                {/* 双栏主次分明：展示形式为辅助信息（低亮底 + 低调标签），AI 结论为重点（主题色浅底 + 左侧强调竖线） */}
                <div className="grid grid-cols-5 gap-4">
                  <div className="col-span-2 flex flex-col gap-4 rounded-lg bg-surface-2/50 p-6">
                    <h4 className="text-[13px] leading-5 font-medium text-fg-2">展示形式</h4>
                    <div className="flex flex-wrap gap-2">
                      {r.debut.forms.map((f) => (
                        <Tag key={f}>{f}</Tag>
                      ))}
                    </div>
                  </div>
                  <div className="relative col-span-3 flex flex-col gap-4 overflow-hidden rounded-lg bg-accent/5 p-6 pl-7">
                    <span aria-hidden className="absolute inset-y-0 left-0 w-0.75 bg-accent" />
                    <h4 className="flex items-center gap-2 text-[14px] leading-5 font-semibold text-fg">
                      <Sparkles size={16} className="text-accent" />
                      AI 分析结论
                    </h4>
                    <Rich segs={r.debut.conclusion} className="text-[14px] leading-[1.7] text-fg" />
                  </div>
                </div>
              </div>
            </Section>

            <Section icon={<Clapperboard size={16} />} title="分镜核心拆解表" desc="逐镜头还原画面、口播与运镜">
              <StoryTable d={d} video={v} onPlay={play} />
            </Section>

            <Section icon={<Shuffle size={16} />} title="片段可替换元素表" desc="人物、道具、场景与文案的替换建议">
              <SwapTable d={d} video={v} onPlay={play} />
            </Section>

            <Section
              icon={<Gem size={16} />}
              title="黄金爆款复刻点"
              desc="高光片段深度诊断"
              extra={d.gold.tags.map((t, i) => (
                <Tag key={t} tone={i === 0 ? 'accent' : 'neutral'}>
                  {t}
                </Tag>
              ))}
            >
              <GoldPoint d={d} video={v} onPlay={play} />
            </Section>

            <Section icon={<Crown size={16} />} title="复刻模式选择" desc="AI 综合评估两种复刻方式">
              <ModePick d={d} />
            </Section>
          </div>
        </div>

        <footer className="flex shrink-0 items-center gap-3 border-t border-line bg-surface-2 px-6 py-3">
          <Btn v="secondary" onClick={() => toast.info('Excel 报告导出即将上线')}>
            <Download size={16} />
            下载 Excel 报告
          </Btn>
          {onReplicate && (
            <>
              <Btn onClick={() => toast.info('逆向工坊即将上线')} className="ml-auto">
                <WxReverseLab size={16} />
                逆向工坊
              </Btn>
              <Btn onClick={onReplicate}>
                <WxElementLab size={16} />
                元素工坊
              </Btn>
            </>
          )}
        </footer>
      </div>
      {clip && <ClipDetail d={d} video={v} segs={clip} open={clipOpen} onClose={() => setClipOpen(false)} />}
    </div>
  )
}

/** 片段详情：片段内各镜头画面 + 口播合集 + 可替换元素 */
function ClipDetail({ d, video, segs, open, onClose }: { d: DeepReport; video: Video; segs: number[]; open: boolean; onClose: () => void }) {
  const list = segs.map((i) => d.segs[i])
  const from = list[0].from
  const to = list[list.length - 1].to
  const shots = list.flatMap((s) => s.shots)
  const els = list.flatMap((s) => s.els)
  const name = list.length > 1 ? `片段${segs[0] + 1}–${segs[segs.length - 1] + 1}` : `片段${segs[0] + 1}`
  return (
    <ShotDetail
      open={open}
      onClose={onClose}
      label={`${name}详情`}
      heading="片段详情"
      title={`${name} · ${list.map((s) => s.name).join(' → ')}`}
      meta={[span(from, to), `${shots.length} 个镜头`]}
      media={
        video.file ? (
          <video key={`${from}-${to}`} src={`${video.file}#t=${from},${to}`} autoPlay controls playsInline className="max-h-full max-w-full rounded-sm" />
        ) : (
          video.poster && <img src={video.poster} alt="" className="max-h-full max-w-full rounded-sm object-contain" />
        )
      }
      sections={[
        ...shots.map((sh) => ({ title: `${sh.no} · ${sh.cam} · ${span(sh.from, sh.to)}`, text: sh.desc })),
        { title: '口播 / 旁白', quote: shots.map((sh) => <div key={sh.no}>{sh.voice}</div>) },
        ...(els.length ? [{ title: '可替换元素', slots: els.map((e): [string, ReactNode] => [`${e.cat} · ${e.name}`, e.tip]) }] : []),
      ]}
    />
  )
}

/** 片段时长：整数秒直接显示，否则保留一位小数（如「3 秒」「2.5 秒」） */
const secs = (s: number) => `${+s.toFixed(1)} 秒`

/** 基础指标卡：默认去底色仅保留极细描边；filled 为浅底色卡片（摘要区）。图标放入主题色浅底方块，数值放大加粗突出数据本身 */
function Metric({ icon: I, label, value, unit, filled }: { icon: typeof Camera; label: string; value: string; unit: string; filled?: boolean }) {
  return (
    <div className={`flex items-center gap-4 rounded-lg p-5 ${filled ? 'bg-surface-2' : 'border border-line'}`}>
      {/* 图标方块高度 = 标签行 20 + 间距 4 + 数值行 40 */}
      <span className="grid size-16 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
        <I size={24} />
      </span>
      <div className="min-w-0">
        <div className="truncate text-[12px] leading-5 text-fg-3">{label}</div>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="num text-[32px] leading-10 font-bold tracking-[-0.02em] text-fg">{value}</span>
          <span className="text-[12px] text-fg-3">{unit}</span>
        </div>
      </div>
    </div>
  )
}

/** 结论正文：常规文本色，仅核心业务词用主题色 */
function Rich({ segs, className }: { segs: Seg[]; className: string }) {
  return (
    <p className={className}>
      {segs.map((s, i) =>
        typeof s === 'string' ? (
          s
        ) : (
          <span key={i} className="font-medium text-accent">
            {s[0]}
          </span>
        ),
      )}
    </p>
  )
}

/** 报告分区（隐形容器）：图标 + 标题 + 说明；extra 为标题行右侧的可选内容（如标签） */
function Section({ icon, title, desc, extra, children }: { icon: ReactNode; title: string; desc: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <header className="mb-4 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-sm bg-accent-soft text-accent">{icon}</span>
        <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
        <span className="text-[12px] text-fg-3">{desc}</span>
        {extra && <div className="ml-auto flex shrink-0 items-center gap-2">{extra}</div>}
      </header>
      {children}
    </section>
  )
}

/* ---------- 报告内容（模拟）：按视频稳定生成，同一视频每次打开一致 ---------- */

/** 结论片段：字符串为常规正文，单元素元组为高亮的核心业务词 */
type Seg = string | [string]
type Kind = { tags: [string, string]; summary: Seg[]; flow: [string, string, number][]; forms: string[]; conclusion: Seg[] }

const KINDS: Kind[] = [
  {
    tags: ['带货视频', '痛点暴击型'],
    summary: ['该视频以', ['痛点开场'], '在前 3 秒直击用户困扰，随后通过真实场景放大焦虑、强化代入；产品登场后以', ['前后对比'], '直观呈现效果，再借助', ['用户证言'], '建立信任，结尾用', ['限时逼单'], '完成转化闭环。整体节奏紧凑、信息密度高，适合快消与美妆类目复刻。'],
    flow: [['钩子', '反常识提问，3 秒抓住注意力', 1], ['痛点放大', '还原真实困扰，强化代入感', 2], ['产品登场', '特写镜头突出核心卖点', 2], ['效果展示', '前后对比直观呈现变化', 3], ['信任背书', '销量数据与用户证言加持', 2], ['逼单', '限时优惠与库存提示促成下单', 1.5]],
    forms: ['特写镜头', '前后对比', '手持演示', '价格贴片', '销量角标', '用户证言'],
    conclusion: ['产品在痛点铺垫后集中登场，首次出场即以特写锁定视线；中段反复切入', ['前后对比'], '强化效果感知，结尾以', ['低价'], '贴片配合销量角标叠加', ['安全感'], '，降低决策门槛，出场节奏与情绪曲线高度同步。'],
  },
  {
    tags: ['种草视频', '场景代入型'],
    summary: ['视频以', ['生活化场景'], '切入，用第一人称视角营造沉浸感，在自然使用过程中植入', ['核心卖点'], '、弱化广告感；中段通过', ['细节特写'], '提升质感，结尾以', ['行动引导'], '推动收藏与购买。情绪铺垫充分，适合家居、服饰类目复刻。'],
    flow: [['场景钩子', '日常片段引发情绪共鸣', 1.5], ['需求唤起', '自然带出使用场景与需求', 2], ['产品植入', '使用过程中展示核心卖点', 2.5], ['细节特写', '材质与做工近景提升质感', 2], ['体验反馈', '真实感受强化种草说服力', 2], ['行动引导', '口播引导收藏与购买', 1]],
    forms: ['场景植入', '第一视角', '细节微距', '上身展示', '环境音'],
    conclusion: ['产品随生活场景自然出现，前段弱化露出、中段以细节微距集中呈现质感，用', ['感官替代口播'], '传递材质与触感；整体出场克制、广告感低，借助', ['真实体验'], '营造', ['安全感'], '，更易引发收藏与种草。'],
  },
  {
    tags: ['知识口播', '干货清单型'],
    summary: ['视频以', ['悬念开场'], '抛出高频问题，快速建立“看完有收获”的预期；主体采用', ['清单式拆解'], '逐条输出要点，并穿插', ['案例佐证'], '降低理解门槛，结尾以', ['关注引导'], '沉淀粉丝。结构清晰、复用门槛低，适合教育与职场类账号复刻。'],
    flow: [['悬念开场', '抛出反直觉结论制造好奇', 1], ['问题抛出', '点明受众普遍遇到的困扰', 1.5], ['要点拆解', '清单式逐条输出核心方法', 3.5], ['案例佐证', '真实案例降低理解门槛', 2], ['总结升华', '一句话提炼可执行结论', 1], ['关注引导', '预告下期内容引导关注', 1]],
    forms: ['口播讲解', '字幕强调', '清单卡片', '屏幕录制'],
    conclusion: ['产品以工具身份嵌入要点拆解，在讲到对应方法时', ['顺势露出'], '，用屏幕录制演示实际效果；口播与字幕双重强调核心卖点，最后以', ['低价'], '体验入口承接转化，专业感带来的', ['信任感'], '是主要说服力来源。'],
  },
]

export function report(v: Video) {
  const h = [...v.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const kind = KINDS[h % KINDS.length]
  const d = v.duration ?? 30
  const shots = Math.max(4, Math.round(d / (1.4 + (h % 9) / 10)))
  const total = kind.flow.reduce((a, [, , w]) => a + w, 0)
  let t = 0
  const flow = kind.flow.map(([name, desc, w]) => {
    const from = t
    t += (w / total) * d
    return { name, desc, from, to: t }
  })
  return {
    tags: kind.tags,
    summary: kind.summary,
    metrics: [
      { icon: Camera, label: '镜头数', value: String(shots), unit: '个' },
      { icon: Timer, label: '平均镜头时长', value: (d / shots).toFixed(1), unit: '秒' },
      { icon: Zap, label: '前 3 秒留存', value: String(72 + (h % 21)), unit: '%' },
      { icon: AudioWaveform, label: '口播语速', value: (3.6 + (h % 13) / 10).toFixed(1), unit: '字/秒' },
    ],
    flow,
    debut: {
      forms: kind.forms,
      conclusion: kind.conclusion,
      metrics: [
        { icon: Clock, label: '首次出场', value: (flow[2]?.from ?? d * 0.3).toFixed(1), unit: '秒' },
        { icon: AudioWaveform, label: '出场次数', value: String(3 + (h % 5)), unit: '次' },
        { icon: CreditCard, label: '卖点露出', value: String(2 + (h % 4)), unit: '个' },
        { icon: Eye, label: '产品画面占比', value: String(28 + (h % 31)), unit: '%' },
      ],
    },
  }
}

/* ================= 摘要区 · 详情模块（分镜表 / 可替换元素 / 黄金复刻点 / 复刻模式）================= */

/** 秒数（一位小数） */
const sec = (s: number) => s.toFixed(1)
/** 时间轴区间：0.0 – 3.2s */
const span = (a: number, b: number) => `${sec(a)} – ${sec(b)}s`

/* ---------- 数据模型 ---------- */

/** 可替换元素类别：统一取 ELEMENT_TONE（背景 → 场景分类） */
type Cat = '人物' | '道具' | '背景' | '文案'
const CAT_TONE = { 人物: ELEMENT_TONE.character.tone, 道具: ELEMENT_TONE.prop.tone, 背景: ELEMENT_TONE.scene.tone, 文案: ELEMENT_TONE.copy.tone } as const satisfies Record<Cat, string>

/** 分镜：[所属片段序号, 画面描述, 口播 / 旁白, 运镜] */
type RawShot = [number, string, string, string]
/** 可替换元素：[所属片段序号, 元素名称, 类别, 片中定位, 原视频元素, 复刻素材建议] */
type RawEl = [number, string, Cat, string, string, string]
type Mode = { score: number; reason: string; materials: string[] }
type Deep = {
  shots: RawShot[]
  els: RawEl[]
  gold: {
    tags: string[]
    hook: Seg[]
    /** 钩子话术原文；为空时显示「暂无数据」 */
    line: string
    opening: string
    clip: string
    /** 类型专属诊断：[维度, 结论] */
    dims: [string, string][]
    fit: string[]
    unfit: string[]
  }
  modes: { element: Mode; reverse: Mode }
}

/** 与 Report.tsx 的 KINDS 按序号一一对应 */
const DEEP: Deep[] = [
  {
    shots: [
      [0, '古风厅堂内，年轻女子戴金色发冠猛然回头，发丝毛躁炸开，镜头急推至面部', '“戴了十万的发冠，头发却像枯草？”', '急推特写'],
      [0, '发冠特写下，毛躁发丝在逆光中根根分明，画面骤停半拍', '（音效：瓷器碎裂声）', '微距固定'],
      [1, '女子对镜梳头，梳齿卡在打结处，眉头紧皱', '“换季一到，梳一次断一把，扎什么发型都显乱。”', '过肩镜头'],
      [1, '掌心摊开大把断发，镜头缓慢下摇至地面落发', '“越护越干，钱全白花了。”', '俯拍下摇'],
      [2, '侍女托盘呈上精油瓶，金色液体在烛光下缓缓流动', '“直到我遇到这瓶宫廷同款发油。”', '环绕运镜'],
      [2, '滴管挤出精油于掌心，揉开后抚过发梢', '“两滴就够，轻薄不油，一抹就顺。”', '手部特写'],
      [3, '分屏对比：左侧毛躁干枯，右侧柔顺垂坠、泛出光泽', '“同一个人，用前用后，差别你自己看。”', '分屏固定'],
      [3, '女子甩发转身，发丝如瀑布般散开', '（音乐：鼓点重音）', '升格慢动作'],
      [4, '画面叠加「月销 10w+」角标与买家秀拼贴', '“已经有十万姐妹回购，评论区全是真实反馈。”', '推镜叠化'],
      [5, '产品居中定格，价格贴片弹出，倒计时闪烁', '“今天直播间买一送一，只剩最后 300 单！”', '固定定格'],
    ],
    els: [
      [0, '年轻女子', '人物', '画面中央，回头特写的主体', '20 岁出头的古风扮相女子，长发及腰、发质毛躁', '选择发量充足、表情张力强的女演员，开场需完成回头 + 惊愕表情'],
      [0, '金色发冠', '道具', '头顶正中，开场逆光高光点', '镂空金色凤纹发冠，逆光下反射强光', '可替换为任意高反光头饰（珍珠发箍、金属发夹），保留逆光打光'],
      [0, '古风厅堂', '背景', '全景背景，烛光与木格窗', '暖色调木质厅堂，烛台与纱幔营造宫廷感', '可用古风影棚或新中式茶室替代，保持暖光与纵深层次'],
      [2, '精油瓶', '道具', '托盘中央，环绕镜头的视觉焦点', '琥珀色玻璃滴管瓶，金色瓶盖', '替换为自家产品，建议透明或琥珀色瓶身，便于呈现液体流动感'],
      [3, '前后对比素材', '背景', '画面左右对半分屏', '同一演员使用前 / 使用后的发质对比', '准备同机位、同光线的前后两组素材，确保对比真实可信'],
      [5, '价格贴片', '文案', '画面下方三分之一处', '红底金字「买一送一」+ 倒计时', '替换为实际优惠信息，保留倒计时动效以制造紧迫感'],
    ],
    gold: {
      tags: ['视觉冲击型', '护发产品', '古风场景'],
      hook: ['开场以', ['强反差画面'], '制造认知冲突：华贵发冠与毛躁发质同框，配合', ['反问式话术'], '直击“花大钱却护不好头发”的痛点，前 3 秒即完成情绪锚定。'],
      line: '戴了十万的发冠，头发却像枯草？',
      opening: '古风厅堂暖光、金色发冠逆光高光、回头瞬间的毛躁发丝特写，叠加瓷器碎裂音效强化停顿。',
      clip: '回头急推 + 发丝微距，两个镜头完成钩子',
      dims: [
        ['视觉冲击力拆解', '开场 0.5 秒内完成「华贵 → 狼狈」的视觉反差，逆光让毛躁发丝形成高对比轮廓，配合急推镜头与音效重音，冲击力集中且直接。'],
        ['画面-产品关联度', '冲击点落在“发质”本身，与护发产品的核心卖点完全重合；观众被吸引的同时已经接收到问题，产品登场时无需额外解释。'],
        ['视觉可复制性评估', '核心依赖古风妆造与逆光布光，道具成本中等；发冠可用任意高反光头饰替代，演员表情张力是关键，整体可复制性较高。'],
      ],
      fit: ['护发洗护', '美妆个护', '头饰配饰', '国风服饰'],
      unfit: ['数码 3C', '食品饮料', '家居日用'],
    },
    modes: {
      element: { score: 92, reason: '视频结构标准、元素边界清晰：人物、道具、场景均可独立替换，保留原有节奏即可快速复刻同款爆点，制作成本最低。', materials: ['1 名擅长情绪爆发的女演员（古风扮相）', '古风厅堂或新中式场景', '高反光头饰 1 件', '自家护发产品及前后对比素材', '「买一送一」价格贴片'] },
      reverse: { score: 76, reason: '若希望在原视频基础上做差异化，可逆向提取脚本与分镜节奏后重写剧情；创意空间更大，但对拍摄与表演要求更高。', materials: ['原视频脚本与分镜表', '改写后的剧情大纲', '演员 2 名（主角 + 侍女）', '完整拍摄团队与灯光'] },
    },
  },
  {
    shots: [
      [0, '清晨阳光透过纱帘洒在床铺上，女生伸着懒腰坐起', '“周末的仪式感，从一张好床开始。”', '缓推中景'],
      [0, '第一视角赤脚踩上地毯，走向窗边拉开窗帘', '（环境音：鸟鸣与窗帘滑动声）', '第一视角跟拍'],
      [1, '女生抱着旧被子皱眉，被面起球、微微发黄', '“之前的被子盖久了闷汗又起球。”', '中景固定'],
      [2, '换上新四件套，双手抚平床面，布料泛出柔光', '“这套是 100 支长绒棉，摸上去像丝一样。”', '俯拍平移'],
      [2, '女生扑倒在床上，被子轻盈回弹', '“扑上去那一下真的会上瘾。”', '升格慢动作'],
      [3, '微距扫过布料纹理与包边走线', '“针脚细密，洗了十几次都不变形。”', '微距平移'],
      [4, '睡前打开台灯靠在床头看书，神情放松', '“用了一个月，入睡都变快了。”', '侧面中景'],
      [5, '床铺全景定格，画面出现收藏引导动画', '“链接放在左下角，先收藏再说！”', '拉镜全景'],
    ],
    els: [
      [0, '女生', '人物', '画面右侧，中景起身动作', '20 多岁素颜女生，宽松家居服', '选择气质自然、生活感强的素人或博主，避免过度妆造'],
      [0, '卧室场景', '背景', '全景，纱帘逆光', '白色系北欧风卧室，清晨侧逆光', '任意明亮卧室均可，确保有窗户自然光与浅色软装'],
      [2, '四件套', '道具', '画面中央，铺床动作的焦点', '奶油白长绒棉四件套', '替换为自家床品，优先选择浅色、有光泽感的面料'],
      [3, '面料纹理', '道具', '微距画面满屏', '包边走线与织纹细节', '准备产品最具卖点的细节部位，用微距 + 侧光拍摄'],
      [5, '收藏引导', '文案', '画面左下角', '「先收藏」手势动画 + 链接指引', '按投放平台替换为对应的收藏 / 购物车引导样式'],
    ],
    gold: {
      tags: ['氛围沉浸型', '家居床品', '生活场景'],
      hook: ['开场用', ['清晨逆光'], '与伸懒腰的松弛动作营造理想生活画面，以', ['陈述式话术'], '代替推销，让观众先“向往”再“需要”，广告感极低。'],
      line: '周末的仪式感，从一张好床开始。',
      opening: '纱帘逆光、白色系卧室、女生伸懒腰起身的松弛动作，配合鸟鸣环境音营造沉浸感。',
      clip: '中景缓推 + 第一视角跟拍，营造沉浸式起床体验',
      dims: [
        ['氛围感营造拆解', '以自然光和环境音构建“理想周末”的情绪场景，镜头节奏舒缓、色调统一，让观众在前 3 秒产生代入与向往。'],
        ['场景-产品关联度', '卧室是床品的天然使用场景，产品在铺床、扑床等动作中自然露出，场景与产品强绑定，种草路径顺畅。'],
        ['场景可复制性评估', '对场地要求低，任意采光良好的卧室即可；关键在于光线时段与软装色调的统一，素人也能完成拍摄，可复制性高。'],
      ],
      fit: ['家居床品', '香薰日用', '居家服饰', '生活家电'],
      unfit: ['美妆功效', '数码 3C', '知识付费'],
    },
    modes: {
      element: { score: 88, reason: '场景与人物均为通用元素，替换为自家床品与卧室即可复刻同款氛围；保留镜头节奏与环境音，就能还原原片的沉浸感。', materials: ['1 名生活感强的素人 / 博主', '采光良好的卧室', '自家床品及细节微距素材', '收藏引导贴片'] },
      reverse: { score: 81, reason: '逆向提取「场景—需求—体验」叙事结构后，可迁移到香薰、家居服等相近品类，适合需要批量产出系列内容的账号。', materials: ['原视频分镜节奏表', '新品类的使用场景脚本', '1 名出镜演员', '环境音与配乐素材'] },
    },
  },
  {
    shots: [
      [0, '博主正对镜头，手举白板写着「90% 的人都做错了」', '“你每天加班，可能只是因为这一个习惯。”', '正面近景'],
      [1, '屏幕录制：密密麻麻的待办清单不断滚动', '“任务越列越多，结果一件也没做完？”', '屏幕录制'],
      [2, '清单卡片逐条弹出：四象限、番茄钟、批处理', '“三个方法，第一个，用四象限排优先级……”', '图文叠加'],
      [2, '屏幕录制演示 App 内一键生成四象限', '“用这个工具，三秒就能把清单自动分好类。”', '屏幕录制'],
      [2, '博主切换至侧身机位，手指数着要点讲解', '“第二，25 分钟专注 + 5 分钟休息……”', '侧面中景'],
      [3, '前后对比数据卡：日均下班时间 21:30 → 18:40', '“我的学员用了两周，平均每天早下班近 3 小时。”', '数据动画'],
      [4, '博主回到正面机位，字幕放大关键句', '“记住：先做重要的事，而不是紧急的事。”', '推镜近景'],
      [5, '结尾卡片预告下期主题，引导关注', '“下期教你用 AI 写周报，关注别错过。”', '固定全景'],
    ],
    els: [
      [0, '博主', '人物', '画面中央，正面近景', '30 岁左右的职场博主，衬衫搭配白板道具', '选择表达清晰、有可信度的讲解者，服装偏职业风'],
      [0, '白板标语', '文案', '博主手持，画面下方', '手写「90% 的人都做错了」', '替换为与选题相关的反常识结论，字数控制在 10 字以内'],
      [1, '待办清单录屏', '背景', '满屏屏幕录制', '密集待办列表快速滚动', '使用自家产品或通用待办 App 录屏，突出「多而乱」'],
      [2, '工具演示', '道具', '屏幕录制主体', '某效率 App 一键生成四象限', '替换为自家产品的核心功能演示，3 秒内展示结果'],
      [3, '数据对比卡', '文案', '画面中央，动画卡片', '下班时间 21:30 → 18:40', '替换为真实用户数据，保留前后对比结构'],
    ],
    gold: {
      tags: ['认知反差型', '效率工具', '口播讲解'],
      hook: ['开场以', ['反常识结论'], '抛出“加班是因为习惯错了”，配合白板标语形成', ['视听双重钩子'], '，迅速建立“看完就能解决问题”的收益预期。'],
      line: '你每天加班，可能只是因为这一个习惯。',
      opening: '正面近景博主、手持白板标语、反问式口播，字幕放大关键词强化记忆点。',
      clip: '单镜头正面口播，白板标语强化记忆点',
      dims: [
        ['认知冲击力拆解', '用“90% 的人都做错了”制造自我怀疑，再以加班这一高频痛点收窄受众，冲击来自观点而非画面，完播动机强。'],
        ['内容-产品关联度', '产品作为“方法的执行工具”出现在要点拆解中，与内容逻辑紧密咬合，用户接受度高，不显生硬。'],
        ['口播可复制性评估', '拍摄门槛极低，单机位即可完成；难点在于脚本结构与选题质量，替换选题后可批量复用，可复制性很高。'],
      ],
      fit: ['效率工具', '知识付费', '职场教育', 'SaaS 软件'],
      unfit: ['服饰穿搭', '食品饮料', '美妆个护'],
    },
    modes: {
      element: { score: 72, reason: '可替换博主与录屏素材快速复刻，但口播内容需要重写，单纯替换元素带来的提升有限。', materials: ['1 名职场形象讲解者', '白板标语道具', '产品功能录屏素材', '数据对比卡片'] },
      reverse: { score: 90, reason: '口播类视频的价值在于脚本结构：逆向提取「悬念—问题—清单—案例」框架后替换选题，复用率最高、起量最稳。', materials: ['原视频口播逐字稿', '新选题与 3 条核心方法', '1 名出镜讲解者', '产品功能录屏素材'] },
    },
  },
]

type Shot = { no: string; desc: string; voice: string; cam: string; from: number; to: number }
type SwapEl = { name: string; cat: Cat; pos: string; orig: string; tip: string }
type DeepSeg = { name: string; from: number; to: number; shots: Shot[]; els: SwapEl[] }

/** 按片段组装分镜与可替换元素：片段内各镜头均分片段时长，镜号全片连续编号 */
function deep(kind: number, flow: { name: string; from: number; to: number }[]) {
  const K = DEEP[kind % DEEP.length]
  let no = 0
  const segs: DeepSeg[] = flow.map((f, i) => {
    const raw = K.shots.filter((s) => s[0] === i)
    const step = (f.to - f.from) / Math.max(1, raw.length)
    return {
      ...f,
      shots: raw.map(([, desc, voice, cam], j) => ({ no: `S${String(++no).padStart(2, '0')}`, desc, voice, cam, from: f.from + j * step, to: f.from + (j + 1) * step })),
      els: K.els.filter((e) => e[0] === i).map(([, name, cat, pos, orig, tip]) => ({ name, cat, pos, orig, tip })),
    }
  })
  return { segs, gold: K.gold, modes: K.modes }
}
type DeepReport = ReturnType<typeof deep>

/* ---------- 片段缩略图：封面 + 播放按钮，点击打开片段详情 ---------- */

/** 同一封面按片段取不同裁切，避免整列缩略图完全相同 */
const CROPS = ['50% 50%', '30% 40%', '70% 35%', '45% 70%', '65% 60%', '35% 25%']
function ClipThumb({ video, at, index, label, big, onPlay, className = '' }: { video: Video; at: number; index: number; label: string; big?: boolean; onPlay: () => void; className?: string }) {
  const crop = index ? { transform: 'scale(1.25)', transformOrigin: CROPS[index % CROPS.length] } : undefined
  return (
    <div className={`group/t relative w-full overflow-hidden bg-surface-3 ${big ? 'aspect-[3/4] rounded-md' : 'aspect-video rounded-sm'} ${className}`}>
      {video.file ? (
        <video src={`${video.file}#t=${at}`} preload="metadata" muted playsInline className="size-full object-cover" />
      ) : (
        video.poster && <img src={video.poster} alt="" loading="lazy" draggable={false} className="size-full object-cover" style={crop} />
      )}
      {/* 整张缩略图为播放热区（DS 幽灵按钮铺满，覆盖其默认悬浮底色为暗色蒙层） */}
      <Btn v="ghost" onClick={onPlay} aria-label={`播放${label}`} title={`播放${label}`} className="!absolute inset-0 !h-full !w-full !rounded-none !bg-black/15 !p-0 hover:!bg-black/35 active:!scale-100">
        <span className={`grid place-items-center rounded-full bg-black/50 text-white backdrop-blur-md transition-transform duration-200 ease-[var(--ease-ui8)] group-hover/t:scale-110 ${big ? 'size-14' : 'size-7'}`}>
          <Play size={big ? 22 : 12} className="translate-x-px" />
        </span>
      </Btn>
    </div>
  )
}

/* ---------- 第三部分：分镜核心拆解表 ---------- */

// 短文本 / 编号列居中，长文本列（画面描述、口播）左对齐并加大内边距、行高 1.6；表头与内容对齐一致
const STORY_COLS: [string, string, 'center' | 'left'][] = [
  ['片段', 'w-24', 'center'],
  ['片段视频', 'w-36', 'center'],
  ['镜号', 'w-18', 'center'],
  ['时间轴', 'w-30', 'center'],
  ['画面描述', '', 'left'],
  ['口播 / 旁白', '', 'left'],
  ['镜头', 'w-28', 'center'],
]
const ALIGN = { center: 'text-center', left: 'text-left' }
/** 行悬浮高亮：本行单元格随行高亮；跨行的片段单元格随整个片段高亮 */
const ROW_HOVER = 'transition-colors duration-150 group-hover/r:bg-surface-2/70'
const SEG_HOVER = 'transition-colors duration-150 group-hover/s:bg-surface-2/70'

function StoryTable({ d, video, onPlay }: { d: DeepReport; video: Video; onPlay: (segs: number[]) => void }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
        <colgroup>
          {STORY_COLS.map(([h, w]) => (
            <col key={h} className={w} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {STORY_COLS.map(([h, , a]) => (
              <th key={h} scope="col" className={`h-10 bg-surface-2 px-4 text-[12px] font-medium whitespace-nowrap text-fg-3 ${ALIGN[a]}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        {d.segs.map((s, si) =>
          s.shots.length ? (
            <tbody key={s.name} className="group/s">
              {s.shots.map((sh, j) => (
                <tr key={sh.no} className="group/r">
                  {j === 0 && (
                    <>
                      <td rowSpan={s.shots.length} className={`border-t border-line px-4 py-4 text-center align-middle ${SEG_HOVER}`}>
                        <div className="text-[13px] font-semibold text-fg">片段{si + 1}</div>
                        <div className="mt-1 text-[12px] text-fg-3">{s.name}</div>
                      </td>
                      <td rowSpan={s.shots.length} className={`border-t border-line px-4 py-4 align-middle ${SEG_HOVER}`}>
                        <ClipThumb video={video} at={s.from} index={si} label={`片段${si + 1}`} onPlay={() => onPlay([si])} />
                      </td>
                    </>
                  )}
                  <td className={`num border-t border-line px-4 py-4 text-center align-top leading-[1.6] font-semibold text-fg-2 ${ROW_HOVER}`}>{sh.no}</td>
                  <td className={`num border-t border-line px-4 py-4 text-center align-top leading-[1.6] whitespace-nowrap text-fg-3 ${ROW_HOVER}`}>{span(sh.from, sh.to)}</td>
                  <td className={`border-t border-line px-5 py-4 text-left align-top leading-[1.6] text-fg ${ROW_HOVER}`}>{sh.desc}</td>
                  <td className={`border-t border-line px-5 py-4 text-left align-top leading-[1.6] text-fg-2 ${ROW_HOVER}`}>{sh.voice}</td>
                  <td className={`border-t border-line px-4 py-4 text-center align-top leading-[1.6] text-fg-2 ${ROW_HOVER}`}>{sh.cam}</td>
                </tr>
              ))}
            </tbody>
          ) : null,
        )}
      </table>
    </div>
  )
}

/* ---------- 第四部分：片段可替换元素表（轻量：无外框、弱化分割线） ---------- */

const SWAP_COLS: [string, string][] = [
  ['片段', 'w-20'],
  ['时间轴', 'w-30'],
  ['片段视频', 'w-32'],
  ['可替换元素', 'w-44'],
  ['片中定位', ''],
  ['原视频元素', ''],
  ['复刻素材建议', ''],
]

function SwapTable({ d, video, onPlay }: { d: DeepReport; video: Video; onPlay: (segs: number[]) => void }) {
  const cell = 'border-t border-line/50 px-4 py-4 text-left align-top leading-[1.6]'
  return (
    <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
      <colgroup>
        {SWAP_COLS.map(([h, w]) => (
          <col key={h} className={w} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {SWAP_COLS.map(([h]) => (
            <th key={h} scope="col" className="h-10 px-4 text-left text-[12px] font-medium whitespace-nowrap text-fg-3">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      {d.segs.map((s, si) =>
        s.els.length ? (
          <tbody key={s.name}>
            {s.els.map((e, j) => (
              <tr key={e.name}>
                {j === 0 && (
                  <>
                    <td rowSpan={s.els.length} className={`${cell} font-semibold text-fg`}>
                      片段{si + 1}
                    </td>
                    <td rowSpan={s.els.length} className={`${cell} num whitespace-nowrap text-fg-3`}>
                      {span(s.from, s.to)}
                    </td>
                    <td rowSpan={s.els.length} className={cell}>
                      <ClipThumb video={video} at={s.from} index={si} label={`片段${si + 1}`} onPlay={() => onPlay([si])} />
                    </td>
                  </>
                )}
                <td className={cell}>
                  {/* 元素名称为主文本，紧跟类别小标签（标签外层 flex，与 20px 行高垂直居中） */}
                  <div className="flex min-h-5 flex-wrap items-center gap-2">
                    <span className="font-semibold text-fg">{e.name}</span>
                    <Tag tone={CAT_TONE[e.cat]}>{e.cat}</Tag>
                  </div>
                </td>
                <td className={`${cell} text-fg-2`}>{e.pos}</td>
                <td className={`${cell} text-fg-2`}>{e.orig}</td>
                <td className={`${cell} text-fg`}>{e.tip}</td>
              </tr>
            ))}
          </tbody>
        ) : null,
      )}
    </table>
  )
}

/* ---------- 第五部分：黄金爆款复刻点（左 2/3 深度分析 / 右 1/3 高光片段吸顶预览） ---------- */

/** 分析模块：小标题（默认左侧主题色竖线，可替换为图标）+ 内容；去色块，仅靠标题与留白分隔 */
function Block({ title, icon, extra, children }: { title: string; icon?: ReactNode; extra?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        {icon ?? <span aria-hidden className="h-3.5 w-0.75 rounded-full bg-accent" />}
        <h4 className="text-[14px] leading-5 font-semibold text-fg">{title}</h4>
        {extra}
      </div>
      {children}
    </div>
  )
}
const Label = ({ children }: { children: ReactNode }) => <div className="text-[12px] leading-5 text-fg-3">{children}</div>

/** 高光片段：钩子 + 下一片段（最多两段） */
const highlightSegs = (d: DeepReport) => d.segs.slice(0, 2).map((_, i) => i)

function GoldPoint({ d, video, onPlay }: { d: DeepReport; video: Video; onPlay: (segs: number[]) => void }) {
  const g = d.gold
  const hook = d.segs[0]
  const hs = highlightSegs(d)
  return (
    <div className="flex flex-col gap-8">
      {/* 首行：左侧「钩子话术与画面 + 开场画面拆解」，右侧高光视频与左侧总高度始终一致（绝对定位铺满，不参与撑高） */}
      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-8 flex flex-col gap-8">
          <Block title="钩子话术与画面">
            {/* 半透明主色卡片：结论 + 话术原文 */}
            <div className="flex flex-col gap-4 rounded-lg bg-accent/5 p-5">
              <Rich segs={g.hook} className="text-[14px] leading-[1.6] text-fg-2" />
              <blockquote className={`rounded-r-sm border-l-2 border-accent bg-accent/5 px-4 py-3 text-[14px] leading-[1.6] ${g.line ? 'text-fg' : 'text-fg-3'}`}>{g.line || '暂无数据'}</blockquote>
            </div>
          </Block>

          <Block title="开场画面拆解">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2 rounded-lg bg-surface-2/50 p-5">
                <Label>开场画面核心元素</Label>
                <p className="text-[14px] leading-[1.6] text-fg-2">{g.opening}</p>
              </div>
              <div className="flex flex-col gap-2 rounded-lg bg-surface-2/50 p-5">
                <Label>钩子视频剪裁片段</Label>
                <p className="text-[14px] leading-[1.6] text-fg-2">
                  <span className="num mr-2 font-semibold text-accent">{span(hook.from, hook.to)}</span>
                  {g.clip}
                </p>
              </div>
            </div>
          </Block>
        </div>

        <div className="relative col-span-4">
          <ClipThumb video={video} at={hook.from} index={0} label="高光片段" big onPlay={() => onPlay(hs)} className="!absolute inset-0 !aspect-auto" />
        </div>
      </div>

      {/* 类型专属诊断：三个维度各自一张通栏卡片 */}
      <Block title="类型专属诊断" extra={<Tag tone="accent">{g.tags[0]}</Tag>}>
        <div className="flex flex-col gap-3">
          {g.dims.map(([t, x]) => (
            <div key={t} className="rounded-lg bg-surface-2/50 p-5">
              <div className="flex items-center gap-2 text-[14px] leading-5 font-medium text-fg">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />
                {t}
              </div>
              <p className="mt-2 pl-3.5 text-[14px] leading-[1.6] text-fg-2">{x}</p>
            </div>
          ))}
        </div>
      </Block>

      {/* 匹配类目：提示色卡片，以一句话说明适合与不适合的品类 */}
      <div className="flex gap-3 rounded-lg border border-warning/20 bg-warning/5 p-5">
        <Lightbulb size={16} className="mt-0.5 shrink-0 text-warning" />
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-[14px] leading-5 font-semibold text-fg">匹配类目</h4>
          <p className="text-[14px] leading-[1.6] text-fg-2">
            该爆点模型最适合复刻到<span className="font-medium text-fg">{g.fit.join('、')}</span>等品类；而<span className="font-medium text-fg">{g.unfit.join('、')}</span>
            与这一爆点的关联较弱，不建议直接套用。
          </p>
        </div>
      </div>
    </div>
  )
}

/* ---------- 第六部分：复刻模式选择（对比卡片） ---------- */

const MODES = [
  { id: 'element', name: '元素工坊', icon: WxElementLab, tint: 'bg-pink/15 text-pink' },
  { id: 'reverse', name: '逆向工坊', icon: WxReverseLab, tint: 'bg-warning/15 text-warning' },
] as const
/** 得分色：≥ 85 成功色 · ≥ 70 主题色 · 其余提示色 */
const scoreTone = (s: number) => (s >= 85 ? 'text-success' : s >= 70 ? 'text-accent' : 'text-warning')

/** 两张工坊卡片（名称 + 得分 / 需准备物料）+ 下方通栏 AI 推荐理由；操作入口统一在弹窗底部操作栏 */
function ModePick({ d }: { d: DeepReport }) {
  const top = d.modes.element.score >= d.modes.reverse.score ? 'element' : 'reverse'
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        {MODES.map((m) => {
          const x = d.modes[m.id]
          const rec = m.id === top
          const I = m.icon
          return (
            <div key={m.id} className={`relative flex flex-col gap-5 overflow-hidden rounded-lg p-6 ${rec ? 'bg-accent/5 ring-1 ring-accent/40' : 'ring-1 ring-line'}`}>
              {rec && <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-accent to-transparent" />}
              {/* 名称行：工坊图标 + 名称 + AI 推荐标签，得分居右 */}
              <header className="flex items-center gap-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-md ${m.tint}`}>
                  <I size={22} />
                </span>
                <div className="text-[20px] leading-7 font-bold tracking-[-0.02em] text-fg">{m.name}</div>
                {rec && (
                  <Tag tone="accent">
                    <Sparkles size={12} />
                    AI 推荐
                  </Tag>
                )}
                <div className="ml-auto flex shrink-0 items-baseline gap-1" aria-label={`推荐得分 ${x.score} 分`}>
                  <span className={`num text-[32px] leading-10 font-bold tracking-[-0.02em] ${scoreTone(x.score)}`}>{x.score}</span>
                  <span className="text-[13px] text-fg-3">分</span>
                </div>
              </header>

              {/* 需准备物料：内嵌整行文本 */}
              <p className="border-t border-line pt-4 text-[14px] leading-[1.6] text-fg-2">
                <span className="font-medium text-fg">需准备物料：</span>
                {x.materials.join('、')}
              </p>
            </div>
          )
        })}
      </div>

      {/* 推荐理由：两个工坊合并为一张半透明主题色通栏卡片 */}
      <div className="flex flex-col gap-3 rounded-lg bg-accent/5 p-5">
        <div className="flex items-center gap-2 text-[12px] leading-5 font-medium text-accent">
          <Sparkles size={14} />
          AI 推荐理由
        </div>
        {MODES.map((m) => (
          <p key={m.id} className="text-[14px] leading-[1.6] text-fg-2">
            <span className="font-semibold text-fg">{m.name}：</span>
            {d.modes[m.id].reason}
          </p>
        ))}
      </div>
    </div>
  )
}
