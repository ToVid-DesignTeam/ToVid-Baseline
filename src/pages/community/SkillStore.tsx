import { useMemo, useRef, useState } from 'react'
import { Clapperboard, MessagesSquare, Mic, ShieldCheck, type LucideIcon, AuroraBg, AutoGrid, Btn, MediaBlank, Search, Tag, TopBar, UnderlineTabs, X, toast, useGrid, WxHitReplicate } from '@/aurora-kit'

/** 技能示例数据（临时数据，接入接口后替换） */
type Cat = 'open' | 'trust' | 'dialog' | 'talk'
type Skill = { id: string; cat: Cat; name: string; tags: string[]; desc?: string; img?: string; video?: string; stats?: [string, string, string] }

const CATS: { id: Cat; tab: string; q: string; icon: LucideIcon }[] = [
  { id: 'open', tab: '开场可复制', q: '有哪些 AI 视频开场可以复刻？', icon: Clapperboard },
  { id: 'trust', tab: '信任素材', q: '有哪些信任类视频素材可以复刻？', icon: ShieldCheck },
  { id: 'dialog', tab: '对话长视频', q: '对话类长视频可以用 AI 怎么做？', icon: MessagesSquare },
  { id: 'talk', tab: '口播长视频', q: '口播类长视频可以用 AI 怎么做？', icon: Mic },
]
const TABS = ['全部', ...CATS.map((c) => c.tab)]

const IMG = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=480&h=640&q=75`
const CLIPS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
const PHOTOS = ['photo-1779228900994-5b055597a0ec', 'photo-1560769629-975ec94e6a86', 'photo-1590886157883-2c3fafa47223', 'photo-1764694187721-a5035d777fdf', 'photo-1600185365483-26d7a4cc7519', 'photo-1773567844398-debd18f215b4']

const RAW: [Cat, string, string[], string, [string, string, string]?][] = [
  ['open', '3 秒反差开场', ['爆款公式', '开场'], '前 3 秒用强烈反差制造悬念，完播率平均提升 40%，适合美妆、服饰类目。', ['1.2M', '32K', '5.36']],
  ['open', '痛点直击提问', ['爆款公式', '开场'], '以用户痛点提问开头，迅速建立代入感，引导继续观看。', ['860K', '21K', '4.12']],
  ['open', '产品特写炸场', ['开场'], '微距特写 + 快节奏卡点，突出产品质感与细节。', ['2.4M', '58K', '6.08']],
  ['open', '数字悬念开场', ['开场'], ''],
  ['trust', '工厂溯源实拍', ['信任素材'], '实拍生产线与质检流程，打消用户对品质的顾虑。', ['640K', '18K', '3.94']],
  ['trust', '真人试用对比', ['爆款公式', '信任素材'], '使用前后同框对比，直观呈现效果，转化率显著提升。', ['1.6M', '44K', '5.71']],
  ['trust', '权威检测报告', ['信任素材'], ''],
  ['dialog', '主播与顾客问答', ['对话'], 'AI 生成双人问答脚本，自然穿插卖点，适合 1–3 分钟长视频。', ['420K', '9.8K', '3.20']],
  ['dialog', '闺蜜种草对谈', ['爆款公式', '对话'], '闺蜜聊天式种草，弱化推销感，提升信任与互动。', ['980K', '26K', '4.65']],
  ['dialog', '专家访谈拆解', ['对话'], ''],
  ['talk', '数字人口播讲解', ['口播'], '一键生成数字人口播，支持多语种与多音色，批量产出长视频。', ['1.1M', '30K', '4.88']],
  ['talk', '知识型卖点口播', ['口播'], '以知识科普切入卖点，提升停留时长与专业感。', ['720K', '15K', '3.76']],
  ['talk', '直播切片口播', ['口播'], ''],
]
const SKILLS: Skill[] = RAW.map(([cat, name, tags, desc, stats], i) =>
  stats ? { id: `s${i}`, cat, name, tags, desc, stats, img: IMG(PHOTOS[i % PHOTOS.length]), video: CLIPS[i % CLIPS.length] } : { id: `s${i}`, cat, name, tags: [] },
)

/** 社区 · 电商技能商店：标题区 + 下划线选项卡 / 搜索；「全部」按反问式分组纵向排列，其余选项卡平铺该分类卡片 */
export default function SkillStorePage() {
  const { PAD } = useGrid()
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')
  const list = useMemo(() => SKILLS.filter((s) => s.name.includes(q.trim())), [q])

  return (
    <div className="g-sec relative content-start pb-16">
      {/* 顶部背景：同精选作品 */}
      <div aria-hidden className="pointer-events-none absolute top-0 h-[520px]" style={{ left: -PAD, right: -PAD, WebkitMaskImage: 'linear-gradient(to bottom, black 40%, transparent)', maskImage: 'linear-gradient(to bottom, black 40%, transparent)' }}>
        <AuroraBg speed={4} veil="linear-gradient(180deg, color-mix(in srgb, var(--bg) 25%, transparent), color-mix(in srgb, var(--bg) 60%, transparent))" />
      </div>

      <TopBar left={<UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />} right={<SearchBox value={q} onChange={setQ} />} />

      {/* 标题区：同精选作品 */}
      <header className="anim-fade-up relative pt-10 pb-14 text-center">
        <h1 className="t-hero">
          <span className="text-brand mr-6">电商视频</span>可直接复用的拍法与讲法配方
        </h1>
      </header>

      <div className="relative grid gap-12" style={{ gridColumn: '1 / -1' }}>
        {(tab === 0 ? CATS : [CATS[tab - 1]]).map((c) => {
          const items = list.filter((s) => s.cat === c.id)
          if (!items.length && tab === 0) return null
          return (
            <section key={c.id} className="anim-fade-up grid gap-4">
              {tab === 0 && (
                <h2 className="flex items-center gap-2 text-[20px] font-bold tracking-[-0.02em] text-fg">
                  <span className="grid size-8 place-items-center rounded-sm bg-accent-soft text-accent"><c.icon size={20} /></span>
                  {c.q}
                </h2>
              )}
              {items.length ? (
                <AutoGrid min={240} max={4}>
                  {items.map((s) => <SkillCard key={s.id} s={s} />)}
                </AutoGrid>
              ) : (
                <Empty />
              )}
            </section>
          )
        })}
        {tab === 0 && !list.length && <Empty />}
      </div>
    </div>
  )
}

/** 常驻展开的搜索框（同精选作品）：按技能名称搜索，Esc 清空 */
function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div onClick={() => input.current?.focus()} className="group/s flex h-9 w-64 shrink-0 cursor-text items-center rounded-sm bg-surface shadow-[var(--shadow-card)] transition-[background,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:bg-surface-2 focus-within:bg-surface-2 focus-within:ring-1 focus-within:ring-accent">
      <span className="grid size-9 shrink-0 place-items-center text-fg-3 transition-colors group-focus-within/s:text-accent">
        <Search size={16} />
      </span>
      <input ref={input} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && onChange('')} aria-label="搜索技能" placeholder="搜索技能名称" className="h-full min-w-0 flex-1 bg-transparent pr-2 text-[13px] text-fg outline-none placeholder:text-fg-3" />
      {value && (
        <button aria-label="清除" onClick={() => (onChange(''), input.current?.focus())} className="mr-1 grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg">
          <X size={14} />
        </button>
      )}
    </div>
  )
}

function Empty() {
  return <div className="grid place-items-center rounded-lg bg-surface py-20 text-[13px] text-fg-3">没有找到相关技能</div>
}

/** 技能卡片：已发布（静帧 + 悬浮播放、展开介绍与做同款）/ 未发布（网格占位，无交互）；9:16 */
function SkillCard({ s }: { s: Skill }) {
  const v = useRef<HTMLVideoElement>(null)
  const [hot, setHot] = useState(false)
  const [onStats, setOnStats] = useState(false)
  const show = hot && !onStats

  if (!s.stats)
    return (
      <div aria-disabled className="relative aspect-[9/16] cursor-not-allowed overflow-hidden rounded-lg border border-dashed border-line-2 bg-surface select-none">
        {/* 极淡科技网格线 + 微弱极光 */}
        <div aria-hidden className="absolute inset-0 opacity-40"><AuroraBg speed={0.5} veil="color-mix(in srgb, var(--surface) 85%, transparent)" /></div>
        <div aria-hidden className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)', backgroundSize: '24px 24px', WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black, transparent 75%)', maskImage: 'radial-gradient(circle at 50% 45%, black, transparent 75%)' }} />
        <div className="absolute inset-0 grid place-items-center"><MediaBlank size={64} /></div>
        <div className="absolute top-3 left-3"><Tag tone="neutral">即将上线</Tag></div>
        <div className="absolute inset-x-4 bottom-4 truncate text-[18px] font-bold tracking-[-0.02em] text-fg-3">{s.name}</div>
      </div>
    )

  const enter = () => { setHot(true); const el = v.current; if (el) { el.currentTime = 0; el.play().catch(() => {}) } }
  const leave = () => { setHot(false); setOnStats(false); v.current?.pause() }
  const fade = 'transition-[opacity,transform] duration-200 ease-[var(--ease-ui8)]'

  return (
    <div onMouseEnter={enter} onMouseLeave={leave} className="relative aspect-[9/16] cursor-pointer overflow-hidden rounded-lg bg-surface-2 shadow-[var(--shadow-card)]">
      <img src={s.img} alt="" className="absolute inset-0 size-full object-cover" />
      <video ref={v} src={s.video} muted loop playsInline preload="none" className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${hot ? 'opacity-100' : 'opacity-0'}`} />
      {/* 默认遮罩：仅底部托到标题，保证名称可读 */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[148px]" style={{ background: 'linear-gradient(to top, color-mix(in srgb, var(--bg) 75%, transparent), transparent)' }} />
      {/* 整卡遮罩：显示介绍与做同款时出现 */}
      <div aria-hidden className={`absolute inset-0 ${fade} ${show ? 'opacity-100' : 'opacity-0'}`} style={{ background: 'linear-gradient(to top, color-mix(in srgb, var(--bg) 90%, transparent), color-mix(in srgb, var(--bg) 45%, transparent))' }} />

      {/* 标签：同万象智作任务卡片（不透明底衬） */}
      <div className="absolute top-2.5 left-2.5 flex gap-1.5">
        {s.tags.slice(0, 2).map((t) => (
          <span key={t} className="flex rounded-xs bg-surface shadow-[var(--shadow-1)]"><Tag tone={t === '爆款公式' ? 'accent' : 'neutral'}>{t}</Tag></span>
        ))}
      </div>

      {/* 技能名称：固定位置 */}
      <div className="absolute inset-x-4 bottom-[80px] truncate text-[18px] font-bold tracking-[-0.02em] text-fg">{s.name}</div>

      {/* 悬浮浮层：仅鼠标在卡片内且不在数据卡片上时显示 */}
      <div className={`absolute inset-x-4 top-12 bottom-[116px] flex flex-col items-center justify-center gap-4 text-center ${fade} ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'}`}>
        <p className="line-clamp-2 text-[12px] leading-relaxed text-fg">{s.desc}</p>
        <Btn v="primary" s="sm" className="px-6 shadow-[var(--glow-accent)]" onClick={() => toast.success(`已基于「${s.name}」创建同款`)}>
          <WxHitReplicate size={16} variant="solid" />做同款
        </Btn>
      </div>

      {/* 数据卡片：左右下各留 12px，毛玻璃；鼠标停留在此不显示浮层 */}
      <div onMouseEnter={() => setOnStats(true)} onMouseLeave={() => setOnStats(false)} className="absolute inset-x-3 bottom-3 grid h-14 grid-cols-3 rounded-md bg-[var(--glass)] backdrop-blur-[12px]">
        {s.stats.map((n, i) => (
          <div key={i} className="grid content-center justify-items-center gap-0.5">
            <span className="num text-[16px] font-bold text-fg">{n}</span>
            <span className="text-[11px] text-fg-2">{['展示数', '点击数', 'ROI'][i]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
