import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ListFilter, Menu, X } from '@/aurora-kit'

/**
 * 列表页多行高级筛选（我的作品 / 万象画布 · 全部画布 / 万象智作 · 全部项目）：
 * 放在 TopBar 下方、卡片列表上方；默认只展示第一行维度 + 底部操作栏，「展开全部筛选」后平滑展开其余维度。
 * 每个维度首项为「全部」（未选任何项时选中）；视频类型全部展开、超出换行。
 * 筛选区滚出视口后，顶栏下方吸附一条极简的已选条件条，可随时移除条件或回到筛选区调整。
 */

export type FilterDim = { key: string; label: string; options: string[]; /** 单选维度（如时长） */ single?: boolean; /** 全部展开、超出换行，不收进「更多」 */ wrap?: boolean }
export type FilterValue = Record<string, string[]>

export const DURATIONS = ['0-15秒', '15-30秒', '30-60秒', '1分钟以上']
export const RESOLUTIONS = ['480P', '720P', '1080P', '2K', '4K']
export const RATIOS = ['1:1', '9:16', '16:9', '4:3', '3:4']
export const VIDEO_TYPES = [
  '痛点暴击型', '福利钩子型', '对比反差型', '沉浸式种草型', '剧情故事型', '测评开箱型', '清单合集型', '教程教学型',
  '口播讲解型', '产品展示型', '场景演绎型', '情绪共鸣型', '悬念揭秘型', '挑战互动型', '知识科普型', 'Vlog 记录型',
  '变装改造型', '达人背书型', '用户证言型', '直播切片型', '搞笑段子型', '节日营销型', '氛围大片型', '工厂溯源型',
]

/** 时长 / 分辨率 / 视频比例 / 视频类型四个通用维度（作品来源由页面按自身来源列表追加在最前） */
export const MEDIA_DIMS: FilterDim[] = [
  { key: 'dur', label: '时长', options: DURATIONS, single: true },
  { key: 'res', label: '分辨率', options: RESOLUTIONS },
  { key: 'ratio', label: '视频比例', options: RATIOS },
  { key: 'type', label: '视频类型', options: VIDEO_TYPES, wrap: true },
]

/** 用于匹配的视频元数据；缺失的字段在对应维度有筛选时视为不匹配 */
export type MediaMeta = { source?: string; dur?: number; w?: number; h?: number; type?: string }

export const durOf = (s: number) => (s < 15 ? DURATIONS[0] : s < 30 ? DURATIONS[1] : s < 60 ? DURATIONS[2] : DURATIONS[3])
export const resOf = (w: number, h: number) => {
  const m = Math.min(w, h)
  return m >= 2160 ? '4K' : m >= 1440 ? '2K' : m >= 1080 ? '1080P' : m >= 720 ? '720P' : '480P'
}
/** 取最接近的标准比例 */
export const ratioOf = (w: number, h: number) => {
  const r = w / h
  return RATIOS.reduce((best, x) => {
    const [a, b] = x.split(':').map(Number)
    const [c, d] = best.split(':').map(Number)
    return Math.abs(a / b - r) < Math.abs(c / d - r) ? x : best
  })
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
/** 示例数据尚未记录的字段（视频类型等）：按 id 稳定映射，接入后端后替换为真实字段 */
export const demoPick = <T,>(id: string, list: T[], salt = 0) => list[(hash(id) + salt) % list.length]

export const activeCount = (v: FilterValue) => Object.values(v).reduce((n, xs) => n + xs.length, 0)

/** 元数据是否满足全部已选维度（维度间为「且」，维度内为「或」） */
export function matchMeta(v: FilterValue, m: MediaMeta) {
  const ok = (key: string, val: string | undefined) => !v[key]?.length || (val !== undefined && v[key].includes(val))
  return (
    ok('source', m.source) &&
    ok('dur', m.dur === undefined ? undefined : durOf(m.dur)) &&
    ok('res', m.w && m.h ? resOf(m.w, m.h) : undefined) &&
    ok('ratio', m.w && m.h ? ratioOf(m.w, m.h) : undefined) &&
    ok('type', m.type)
  )
}

/** 单行最多直接展示的标签数（不含「全部」），其余收进「更多」浮层；wrap 维度不受限 */
const MAX_INLINE = 10
/** 顶栏吸顶高度：筛选区滚到它下方即视为离开视口 */
const BAR_OFFSET = 56

export function AdvancedFilter({ dims, value, onChange, total, unit }: { dims: FilterDim[]; value: FilterValue; onChange: (v: FilterValue) => void; total: number; unit: string }) {
  const [open, setOpen] = useState(false)
  // 展开动画结束后放开裁切，避免「更多」浮层被遮挡
  const [settled, setSettled] = useState(false)
  const [away, setAway] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const n = activeCount(value)

  useEffect(() => {
    const el = panel.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < BAR_OFFSET), { rootMargin: `-${BAR_OFFSET}px 0px 0px 0px` })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const toggle = (d: FilterDim, o: string) => {
    const cur = value[d.key] ?? []
    const next = cur.includes(o) ? cur.filter((x) => x !== o) : d.single ? [o] : [...cur, o]
    onChange({ ...value, [d.key]: next })
  }
  // 「全部」：清空该维度的已选项（未选任何项即为全部）
  const all = (d: FilterDim) => onChange({ ...value, [d.key]: [] })
  const clear = () => onChange({})
  const expand = (on: boolean) => {
    setSettled(false)
    setOpen(on)
  }
  const adjust = () => {
    expand(true)
    panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const [first, ...rest] = dims
  const count = n ? (
    <span className="text-[13px] text-fg-2">
      已筛选出 <span className="num font-semibold text-fg">{total}</span> 个{unit}
    </span>
  ) : (
    <span className="text-[13px] text-fg-3">
      共 <span className="num text-fg-2">{total}</span> 个{unit}
    </span>
  )
  const clearBtn = n > 0 && (
    <button onClick={clear} className="text-[13px] text-fg-2 transition-colors hover:text-accent">
      清空筛选
    </button>
  )

  return (
    <>
      <section ref={panel} aria-label="高级筛选" className="scroll-mt-[72px] rounded-lg bg-surface px-4 pt-2">
        {first && <Row d={first} sel={value[first.key] ?? []} onPick={(o) => toggle(first, o)} onAll={() => all(first)} />}
        <div className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease-ui8)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} onTransitionEnd={(e) => e.target === e.currentTarget && setSettled(open)}>
          <div className={`min-h-0 ${open && settled ? 'overflow-visible' : 'overflow-hidden'}`} inert={!open}>
            {rest.map((d) => (
              <Row key={d.key} d={d} sel={value[d.key] ?? []} onPick={(o) => toggle(d, o)} onAll={() => all(d)} />
            ))}
          </div>
        </div>
        <div className="mt-2 flex h-12 items-center gap-4 border-t border-line">
          {count}
          {n > 0 && <span className="h-3 w-px bg-line-2" />}
          {clearBtn}
          {rest.length > 0 && (
            <button onClick={() => expand(!open)} aria-expanded={open} className="ml-auto flex items-center gap-1 text-[13px] text-fg-2 transition-colors hover:text-fg">
              {open ? '收起筛选' : '展开全部筛选'}
              <ChevronDown size={14} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </section>

      {/* 极简已选条件条：高度为 0 的吸顶锚点，不挤占列表空间；-mt-4 抵消栅格行间距 */}
      <div className="sticky top-[72px] z-10 -mt-4 h-0">
        {away && (
          <div className="anim-fade-down flex h-12 min-w-0 items-center gap-3 rounded-lg bg-surface pr-2 pl-4 shadow-[var(--shadow-card)]">
            <ListFilter size={16} className="shrink-0 text-fg-3" />
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
              {n ? (
                dims.map((d) =>
                  (value[d.key] ?? []).map((o) => (
                    <span key={`${d.key}-${o}`} className="flex h-6 shrink-0 items-center gap-1 rounded-full border border-accent bg-accent-soft pr-1 pl-2.5 text-[12px] text-accent">
                      {o}
                      <button onClick={() => toggle(d, o)} aria-label={`移除${d.label}：${o}`} className="grid size-4 place-items-center rounded-full transition-colors hover:bg-accent-soft">
                        <X size={12} />
                      </button>
                    </span>
                  )),
                )
              ) : (
                <span className="text-[13px] text-fg-3">未设置筛选条件</span>
              )}
            </div>
            <span className="shrink-0">{count}</span>
            {n > 0 && <span className="h-3 w-px shrink-0 bg-line-2" />}
            <span className="shrink-0">{clearBtn}</span>
            <button onClick={adjust} className="flex h-8 shrink-0 items-center gap-1 rounded-sm px-2.5 text-[13px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
              调整筛选
              <ChevronDown size={14} />
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function Row({ d, sel, onPick, onAll }: { d: FilterDim; sel: string[]; onPick: (o: string) => void; onAll: () => void }) {
  const inline = !d.wrap && d.options.length > MAX_INLINE ? d.options.slice(0, MAX_INLINE - 1) : d.options
  const more = d.options.slice(inline.length)
  return (
    <div role="group" aria-label={d.label} className="flex items-start gap-4 py-1.5">
      <span className="flex h-7 w-16 shrink-0 items-center text-[13px] text-fg-3">{d.label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
        {/* 首项「全部」：该维度未选任何项时默认选中 */}
        <Chip on={sel.length === 0} radio={d.single} onClick={onAll}>
          全部
        </Chip>
        {inline.map((o) => (
          <Chip key={o} on={sel.includes(o)} radio={d.single} onClick={() => onPick(o)}>
            {o}
          </Chip>
        ))}
        {more.length > 0 && <More label={d.label} options={more} sel={sel} onPick={onPick} />}
      </div>
    </div>
  )
}

/** 筛选标签：未选中为极淡底 + 次要文字（浮层内底色上调一级），选中为主题色浅底 + 主题色文字 + 细边框 */
function Chip({ on, radio, raised, onClick, children }: { on: boolean; radio?: boolean; raised?: boolean; onClick: () => void; children: string }) {
  const idle = raised ? 'bg-surface-3 hover:bg-surface' : 'bg-surface-2 hover:bg-surface-3'
  return (
    <button
      role={radio ? 'radio' : 'checkbox'}
      aria-checked={on}
      onClick={onClick}
      className={`flex h-7 shrink-0 items-center rounded-full border px-3 text-[13px] whitespace-nowrap transition-colors ${on ? 'border-accent bg-accent-soft text-accent' : `border-transparent text-fg-2 hover:text-fg ${idle}`}`}
    >
      {children}
    </button>
  )
}

/** 「更多」轻量浮层：其余标签仍可多选，点击外部或 Esc 收起 */
function More({ label, options, sel, onPick }: { label: string; options: string[]; sel: string[]; onPick: (o: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const hidden = options.filter((o) => sel.includes(o)).length

  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex h-7 items-center gap-1 rounded-full border px-3 text-[13px] whitespace-nowrap transition-colors ${hidden || open ? 'border-accent bg-accent-soft text-accent' : 'border-transparent bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`}
      >
        更多{hidden > 0 && <span className="num">· {hidden}</span>}
        <ChevronDown size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <Menu className="right-0 w-[360px] p-3">
          <div role="dialog" aria-label={`更多${label}`} className="flex flex-wrap gap-2">
            {options.map((o) => (
              <Chip key={o} on={sel.includes(o)} raised onClick={() => onPick(o)}>
                {o}
              </Chip>
            ))}
          </div>
        </Menu>
      )}
    </div>
  )
}
