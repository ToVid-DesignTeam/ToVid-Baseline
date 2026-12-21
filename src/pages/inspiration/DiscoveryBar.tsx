import { useEffect, useId, useRef, useState } from 'react'
import {
  ArrowUpDown, AuroraBg, Btn, CalendarDays, CheckIcon, ChevronDown, Clock, DateRangePicker, Dropdown, Field, Menu,
  RefreshCw, Search, X, useCompact, type DateRange,
} from '@/aurora-kit'
import { categories, defaultVideoTag, orders, periods, queryKey, SUBSCRIPTION_LIMIT, type Category, type SearchQuery, type Subscription } from './discovery'
import VideoTagFilter from './VideoTagFilter'

const suggestions = [
  ['通勤穿搭', '美妆护肤', '跑鞋', '液体钙儿童'],
  ['羽绒服', '防晒', '香氛', '好物开箱'],
  ['洗发水', '精华', '运动户外', '街拍'],
]

function CategorySelect({ value, onChange }: { value?: Category; onChange: (category?: Category) => void }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const selected = value ?? categories[0]

  useEffect(() => {
    if (!open) return
    const option = root.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    option?.focus({ preventScroll: true })
    option?.scrollIntoView({ block: 'nearest' })
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  return (
    <div
      ref={root}
      className="shrink-0"
      onBlur={e => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={e => {
        if (open && e.key === 'Escape') {
          e.preventDefault()
          setOpen(false)
          root.current?.querySelector('button')?.focus()
        }
      }}
    >
      <Btn
        type="button" v="ghost" aria-label={`检索垂类：${selected}`} aria-haspopup="listbox"
        aria-expanded={open} aria-controls={open ? id : undefined}
        className={`h-11! gap-1.5! px-3! text-sm! font-medium! focus-visible:ring-accent/25 ${open || value ? 'text-accent!' : 'text-fg!'}`}
        onClick={() => setOpen(!open)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setOpen(true)
          }
        }}
      >
        <span className="min-w-14 text-left">{selected}</span>
        <ChevronDown size={16} aria-hidden className={`transition-transform ${open ? 'rotate-180' : 'text-fg-2'}`} />
      </Btn>
      {open && (
        <Menu className="left-0 w-full max-w-md bg-surface! p-2!">
          <div
            id={id} role="listbox" aria-label="检索垂类"
            className="scroll-hover grid max-h-[45dvh] grid-cols-2 gap-1 overflow-y-auto overscroll-contain @min-xs:grid-cols-3 @min-md:grid-cols-4"
            onKeyDown={e => {
              const list = e.currentTarget
              const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length
              const index = Array.from(list.children).indexOf(e.target as Element)
              const next: Record<string, number> = {
                ArrowDown: index + columns, ArrowUp: index - columns,
                ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: categories.length - 1,
              }
              if (next[e.key] === undefined) return
              e.preventDefault()
              const option = list.children[next[e.key]] as HTMLElement | undefined
              option?.focus()
            }}
          >
            {categories.map(category => (
              <Btn
                key={category} type="button" role="option" aria-selected={category === selected}
                tabIndex={category === selected ? 0 : -1} v="ghost"
                className={`justify-between! gap-1! px-2! text-sm! font-normal! focus-visible:ring-2! focus-visible:ring-accent/50! focus-visible:ring-inset ${category === selected ? 'bg-accent-soft! font-medium! text-accent!' : ''}`}
                onClick={() => {
                  setOpen(false)
                  onChange(category === categories[0] ? undefined : category)
                }}
              >
                {category}
                {category === selected && <CheckIcon size={16} aria-hidden />}
              </Btn>
            ))}
          </div>
        </Menu>
      )}
    </div>
  )
}

type Props = {
  initial: SearchQuery
  onSubmit: (query: SearchQuery) => void
  subscriptions: Subscription[]
  onSelect: (sub: Subscription) => void
  onClose?: () => void
  fullBleed?: boolean
  inResults?: boolean
  paddingClassName?: string
}

export default function DiscoveryBar({ initial, onSubmit, subscriptions, onSelect, onClose, fullBleed = false, inResults = false, paddingClassName }: Props) {
  const [batch, setBatch] = useState(0)
  const [value, setValue] = useState(initial.keyword)
  const [category, setCategory] = useState(initial.category)
  const [period, setPeriod] = useState(initial.period)
  const [videoTag, setVideoTag] = useState(initial.videoTag ?? defaultVideoTag)
  const [order, setOrder] = useState(initial.order)
  const input = useRef<HTMLInputElement>(null)
  const compact = useCompact()
  const term = value.trim()
  const query = { keyword: term, category, period, videoTag, order }
  const key = queryKey(query)
  const subscribed = !inResults && subscriptions.find(s => queryKey(s) === key && s.period === period &&
    (s.videoTag ?? defaultVideoTag) === videoTag && s.order === order)
  const action = subscribed ? '查看订阅' : '一键检索'
  const fill = (word: string) => {
    setValue(word)
    input.current?.focus()
  }
  useEffect(() => {
    if (!inResults && initial.keyword) input.current?.focus()
  }, [initial.keyword, inResults])
  return (
    <section className={`anim-fade-up relative focus-within:z-20 ${fullBleed ? '' : 'rounded-xl bg-surface px-6'} ${paddingClassName ?? (inResults ? 'py-3' : compact ? 'py-8' : 'py-12')}`}>
      {!fullBleed && <AuroraBg speed={0.5} className="opacity-70" />}
      {onClose && (
        <Btn v="ghost" s="sm" className="absolute top-3 right-3 w-8 px-0!" aria-label="收起检索" onClick={onClose}><X size={20} /></Btn>
      )}
      <div className="@container relative mx-auto max-w-2xl text-center">
        {!inResults && (
          <>
            <div style={{ fontSize: "48px" }} role="heading" aria-level={2} className={`font-bold tracking-tight ${compact ? 'text-2xl' : 'text-3xl'}`}>
              {fullBleed ? <>发现 <span className="text-brand">新灵感</span></> : <>从<span className="text-brand">站外</span>发现新灵感</>}
            </div>
            <p className="mt-2 text-sm text-fg-2">
              {subscriptions.length >= SUBSCRIPTION_LIMIT
                ? `已达 ${SUBSCRIPTION_LIMIT} 个关键词的订阅上限，仍可检索和预览视频。`
                : `检索站外视频，并可订阅关键词，最多可订阅 ${SUBSCRIPTION_LIMIT} 个。`}
            </p>
          </>
        )}
        <form
          role="search"
          aria-label="从抖音检索视频"
          onSubmit={event => {
            event.preventDefault()
            if (!term || term.length > 40) return
            if (subscribed) onSelect(subscribed)
            else onSubmit(query)
          }}
          className={`relative ${inResults ? '' : 'mt-6'} flex items-center gap-1 rounded-lg bg-surface p-2 text-left shadow-[var(--shadow-2)] transition-shadow focus-within:shadow-[var(--shadow-glow)] ${fullBleed ? 'border border-transparent [background:linear-gradient(var(--surface),var(--surface))_padding-box,linear-gradient(105deg,var(--accent),var(--blue)_52%,var(--pink))_border-box] focus-within:[background:var(--surface)] focus-within:border-[color-mix(in_srgb,var(--accent)_55%,var(--color-white))] focus-within:ring-4 focus-within:ring-accent/25 motion-reduce:transition-none' : ''}`}
        >
          <CategorySelect value={category} onChange={next => {
            setCategory(next)
            input.current?.focus()
          }} />
          <span aria-hidden className="h-5 w-px shrink-0 bg-fg-3/30" />
          <Field
            layout="none" inputRef={input} value={value} autoComplete="off" onChange={setValue}
            placeholder="输入商品、行业或达人关键词"
            className="min-w-0 flex-1 [&>div]:border-transparent! [&>div]:bg-transparent! [&>div]:ring-0!"
            suffix={value && (
              <Btn type="button" v="ghost" s="sm" aria-label="清空关键词" className="w-8 px-0!" onClick={() => fill('')}>
                <X size={16} />
              </Btn>
            )}
          />
          <Btn
            type="submit"
            aria-label={action}
            disabled={!term || term.length > 40}
            className={`rounded-md! @max-md:w-11 @max-md:px-0! ${fullBleed ? 'min-h-11 bg-linear-to-br from-[color-mix(in_srgb,var(--accent)_91%,var(--color-black))] to-[color-mix(in_srgb,var(--blue)_87%,var(--color-black))] text-sm text-white! disabled:shadow-none enabled:hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none' : 'px-6!'}`}
          >
            <Search size={16} aria-hidden />
            <span className="hidden @min-md:inline">{action}</span>
          </Btn>
        </form>
        <div role="group" aria-label="检索条件" className="mt-4 flex flex-wrap items-center justify-center gap-3 [&_button]:text-sm [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-accent">
          {[
            <Dropdown
              key="period"
              label="发布时间"
              icon={<CalendarDays size={16} aria-hidden />}
              options={periods.map(item => item === '不限' ? '发布时间不限' : item)}
              value={period === '不限' ? '发布时间不限' : period}
              onChange={value => setPeriod(periods.find(item => item === value) ?? '不限')}
            />,
            <VideoTagFilter key="tag" value={videoTag} onChange={setVideoTag} />,
            <Dropdown
              key="order"
              label="排序方式"
              icon={<ArrowUpDown size={16} aria-hidden />}
              options={[orders[0], ...orders.slice(1).reverse()]}
              value={order}
              onChange={value => setOrder(orders.find(item => item === value) ?? orders[0])}
            />,
          ].map(filter => (
            <div key={filter.key} className="relative [&>div>button]:relative [&>div>button]:h-9 [&>div>button]:rounded-sm [&>div>button]:border [&>div>button]:border-line-2 [&>div>button]:bg-surface [&>div>button]:pr-9 [&>div>button]:shadow-none [&>div>button]:after:absolute [&>div>button]:after:inset-x-0 [&>div>button]:after:-inset-y-1 [&>div>button:hover]:border-fg-3/50 [&>div>button[aria-expanded=true]]:border-accent [&>div>button[aria-expanded=true]]:bg-accent-soft [&:has(button[aria-expanded=true])>svg]:rotate-180">
              {filter}
              <ChevronDown size={16} aria-hidden className="pointer-events-none absolute top-2.5 right-3 text-fg-2 motion-safe:transition-transform" />
            </div>
          ))}
        </div>
        {(!inResults || term.length > 40) && <div role="status" className={`mt-3 flex items-center justify-center gap-1 text-fg-2 ${inResults ? 'text-sm' : 'text-xs'}`}>
          {term.length > 40 ? <span className="text-danger">关键词最多 40 个字符</span> : subscribed ? '已订阅该关键词，可直接查看订阅内容。' : (
            <><Clock size={16} />检索完成后自动显示结果，离开此页也会收到站内通知。</>
          )}
        </div>}
        {!fullBleed && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-fg-2">
            <span>试试</span>
            {suggestions[batch].map(word => (
              <Btn key={word} v="ghost" s="sm" className="rounded-full! bg-surface/65 font-normal! hover:bg-surface! hover:text-accent!" onClick={() => fill(word)}>{word}</Btn>
            ))}
            <Btn s="sm" v="ghost" className="gap-1! px-2! font-normal!" onClick={() => setBatch((batch + 1) % suggestions.length)}>
              <RefreshCw size={16} />换一批
            </Btn>
          </div>
        )}
      </div>
    </section>
  )
}

export function FeedDateFilter({ range, max, onChange }: { range: DateRange; max: number; onChange: (next: DateRange) => void }) {
  const compact = useCompact()
  return (
    <div className={`[&>div>div:has(>[role=dialog])]:max-h-[80dvh] [&>div>div:has(>[role=dialog])]:overflow-y-auto [&_[role=dialog]>div:first-child>button]:h-9 ${compact ? '[&>div>button]:max-w-30 [&>div>button]:px-2 [&>div>button>svg]:shrink-0 [&>div>button>span]:truncate' : ''}`}>
      <DateRangePicker label="发布日期" value={range} max={max} onChange={onChange} />
    </div>
  )
}
