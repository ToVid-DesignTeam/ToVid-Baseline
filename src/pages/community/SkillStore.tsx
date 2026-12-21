import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, Clapperboard, MessagesSquare, Mic, Play, ShieldCheck, type LucideIcon, AuroraBg, AutoGrid, Btn, Search, Tag, TopBar, UnderlineTabs, X, toast, useGrid, WxHitReplicate } from '@/aurora-kit'
import { VideoPreview } from '@/pages/toolbox/hd/parts'
import { navigate } from '@/app/router'

/** 技能示例数据（临时数据，接入接口后替换） */
type Cat = 'open' | 'trust' | 'dialog' | 'talk'
type Example = { id: string; name: string; poster: string; video: string }
type Skill = { id: string; cat: Cat; name: string; tags: string[]; desc?: string; examples?: [Example, Example] }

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

const RAW: ([Cat, string] | [Cat, string, string[], string])[] = [
  ['open', '3 秒反差开场', ['爆款公式', '开场'], '前 3 秒用强烈反差制造悬念，快速抓住注意力并提高完播率，适合美妆、服饰等视觉差异明显的品类。'],
  ['open', '痛点直击提问', ['爆款公式', '开场'], '以用户最熟悉的痛点提问开头，让目标人群立刻产生代入感，再顺势给出产品解决方案。'],
  ['open', '产品特写炸场', ['开场'], '用微距特写和快节奏卡点突出产品质感与关键细节，适合新品发布、开箱和强视觉卖点展示。'],
  ['open', '数字悬念开场'],
  ['trust', '工厂溯源实拍', ['信任素材'], '通过生产线、原材料与质检流程建立真实感，快速打消用户对来源、品质和安全性的顾虑。'],
  ['trust', '真人试用对比', ['爆款公式', '信任素材'], '把使用前后效果放在同一叙事中直观对比，用真实体验代替硬性宣传，增强说服力和转化意愿。'],
  ['trust', '权威检测报告'],
  ['dialog', '主播与顾客问答', ['对话'], '用一问一答自然回应购买顾虑，并在对话中穿插卖点，适合信息量较大的 1–3 分钟讲解视频。'],
  ['dialog', '闺蜜种草对谈', ['爆款公式', '对话'], '用朋友聊天式的真实交流分享使用感受，弱化推销感，适合生活方式、美妆和母婴品类。'],
  ['dialog', '专家访谈拆解'],
  ['talk', '数字人口播讲解', ['口播'], '以稳定的数字人口播承载密集信息，适合多语种、多音色和批量内容生产，持续建立账号辨识度。'],
  ['talk', '知识型卖点口播', ['口播'], '先提供有用的行业知识，再自然引出产品卖点，在提升停留时长的同时建立专业可信的账号形象。'],
  ['talk', '直播切片口播'],
]
export const SKILLS: Skill[] = RAW.map(([cat, name, tags = [], desc], i) =>
  desc
    ? {
        id: `s${i}`,
        cat,
        name,
        tags,
        desc,
        examples: [0, 1].map((n) => ({
          id: `s${i}-e${n + 1}`,
          name: `${name} · 热门案例 ${n + 1}`,
          poster: IMG(PHOTOS[(i * 2 + n) % PHOTOS.length]),
          video: CLIPS[(i + n) % CLIPS.length],
        })) as [Example, Example],
      }
    : { id: `s${i}`, cat, name, tags },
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

      <TopBar left={<FormulaTabs tabs={TABS} value={tab} onChange={setTab} />} right={<SearchBox value={q} onChange={setQ} />} />

      {/* 标题区：同精选作品 */}
      <header className="anim-fade-up relative pt-10 pb-14 text-center">
        <h1 className="t-hero">
          <span className="text-brand mr-6">爆款公式</span>可直接复用的拍法与讲法配方
        </h1>
      </header>

      <div className="relative grid gap-12" style={{ gridColumn: '1 / -1' }}>
        {list.some((s) => s.examples && (tab === 0 || s.cat === CATS[tab - 1].id)) ? (
          <AutoGrid min={340} max={3}>
            {list
              .filter((s) => s.examples && (tab === 0 || s.cat === CATS[tab - 1].id))
              .map((s) => <SkillCard key={s.id} s={s} />)}
          </AutoGrid>
        ) : (
          <Empty />
        )}
      </div>
    </div>
  )
}

/** 分类较多时保持单行，通过两侧按钮横向翻页；选中项始终滚入可视区。 */
function FormulaTabs({ tabs, value, onChange }: { tabs: string[]; value: number; onChange: (i: number) => void }) {
  const viewport = useRef<HTMLDivElement>(null)
  const previewTabs = [...tabs, '开箱测评', '剧情演绎', '知识科普', '热点借势', '直播切片', 'UGC 种草']
  const [active, setActive] = useState(value)
  const [edge, setEdge] = useState({ left: false, right: false })
  useEffect(() => setActive(value), [value])
  useEffect(() => {
    const el = viewport.current
    if (!el) return
    const sync = () => setEdge({ left: el.scrollLeft > 1, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 })
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    el.addEventListener('scroll', sync, { passive: true })
    sync()
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', sync)
    }
  }, [previewTabs.length])
  useEffect(() => {
    viewport.current?.querySelectorAll<HTMLElement>('[role="tab"]')[active]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
  }, [active])
  const move = (dir: -1 | 1) => {
    const el = viewport.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: 'smooth' })
  }
  const overflow = edge.left || edge.right
  const maskImage =
    edge.left && edge.right
      ? 'linear-gradient(to right, transparent, var(--fg) 5%, var(--fg) 95%, transparent)'
      : edge.left
        ? 'linear-gradient(to right, transparent, var(--fg) 5%, var(--fg))'
        : edge.right
          ? 'linear-gradient(to right, var(--fg), var(--fg) 95%, transparent)'
          : 'none'
  const pick = (i: number) => {
    setActive(i)
    if (i < tabs.length) onChange(i)
    else toast.info('演示分类，暂无内容')
  }
  return (
    <div className="flex w-full min-w-0 items-center gap-1">
      {overflow && (
        <Btn v="ghost" s="sm" disabled={!edge.left} aria-label="查看前面的分类" onClick={() => move(-1)} className="w-7 !px-0">
          <ChevronLeft size={16} />
        </Btn>
      )}
      <div
        ref={viewport}
        className="min-w-0 flex-1 overflow-x-auto"
        style={{ WebkitMaskImage: maskImage, maskImage }}
      >
        <UnderlineTabs tabs={previewTabs} value={active} onChange={pick} />
      </div>
      {overflow && (
        <Btn v="ghost" s="sm" disabled={!edge.right} aria-label="查看更多分类" onClick={() => move(1)} className="w-7 !px-0">
          <ChevronRight size={16} />
        </Btn>
      )}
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
      <input ref={input} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && onChange('')} aria-label="搜索爆款公式" placeholder="搜索爆款公式" className="h-full min-w-0 flex-1 bg-transparent pr-2 text-[13px] text-fg outline-none placeholder:text-fg-3" />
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

/** 爆款公式卡片：信息常驻 + 双热门案例（悬浮播放 / 点击预览）+ 做同款。 */
function SkillCard({ s }: { s: Skill }) {
  const [preview, setPreview] = useState<Example | null>(null)
  if (!s.examples) return null
  const category = CATS.find((c) => c.id === s.cat)!
  const tone: Record<Cat, 'accent' | 'success' | 'blue' | 'violet'> = {
    open: 'accent',
    trust: 'success',
    dialog: 'blue',
    talk: 'violet',
  }

  return (
    <article className="anim-fade-up flex min-w-0 flex-col rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
      <div className="flex"><Tag tone={tone[s.cat]}>{category.tab}</Tag></div>
      <div className="mt-3">
        <h2 className="text-[18px] font-bold tracking-[-0.02em] text-fg">{s.name}</h2>
        <p className="mt-1.5 min-h-10 text-[13px] leading-relaxed text-fg-2">{s.desc}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {s.examples.map((example) => (
          <ExampleVideo key={example.id} example={example} onPreview={() => setPreview(example)} />
        ))}
      </div>

      <Btn v="primary" className="mt-4 w-full shadow-[var(--glow-accent)]" onClick={() => navigate(`director-workflow/skill/${s.id}`)}>
        <WxHitReplicate size={16} variant="solid" />
        立即使用
      </Btn>

      <VideoPreview
        clip={
          preview
            ? { id: preview.id, name: preview.name, file: preview.video, poster: preview.poster, w: 720, h: 1280, duration: 10, fps: 30, sizeMB: 8 }
            : null
        }
        onClose={() => setPreview(null)}
      />
    </article>
  )
}

function ExampleVideo({ example, onPreview }: { example: Example; onPreview: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [hovered, setHovered] = useState(false)
  const enter = () => {
    setHovered(true)
    const el = video.current
    if (el) {
      el.currentTime = 0
      el.play().catch(() => {})
    }
  }
  const leave = () => {
    setHovered(false)
    video.current?.pause()
  }
  const key = (event: KeyboardEvent) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), onPreview())
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`预览${example.name}`}
      onClick={onPreview}
      onKeyDown={key}
      onMouseEnter={enter}
      onMouseLeave={leave}
      className="group/v relative aspect-[9/16] cursor-pointer overflow-hidden rounded-md bg-surface-2 outline-none transition-transform duration-200 ease-[var(--ease-ui8)] hover:-translate-y-1 focus-visible:shadow-[var(--shadow-focus)]"
    >
      <img src={example.poster} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      <video ref={video} src={example.video} muted loop playsInline preload="none" className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${hovered ? 'opacity-100' : 'opacity-0'}`} />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg/85 to-transparent" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-10 place-items-center rounded-full bg-[var(--glass)] text-fg shadow-[var(--shadow-2)] backdrop-blur-md transition-transform duration-200 group-hover/v:scale-110">
          <Play size={20} variant="solid" />
        </span>
      </span>
      <span className="absolute inset-x-3 bottom-3 truncate text-center text-[12px] font-semibold text-fg">点击查看完整视频</span>
    </div>
  )
}
