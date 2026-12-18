import { useEffect, useRef, useState } from 'react'
import {
  AuroraBg, Btn, Clock, DateRangePicker, Field,
  RefreshCw, Search, X, useCompact, type DateRange,
} from '@/aurora-kit'
import { normalize, SUBSCRIPTION_LIMIT, type Subscription } from './discovery'
import { useSearchTasks, type SearchTask } from './SearchTasks'

const suggestions = [
  ['通勤穿搭', '美妆护肤', '跑鞋', '液体钙儿童'],
  ['羽绒服', '防晒', '香氛', '好物开箱'],
  ['洗发水', '精华', '运动户外', '街拍'],
]

type Props = {
  initial: string
  onSubmit: (text: string) => void
  subscriptions: Subscription[]
  onSelect: (sub: Subscription) => void
  onView: (task: SearchTask) => void
  onClose?: () => void
  fullBleed?: boolean
}

export default function DiscoveryBar({ initial, onSubmit, subscriptions, onSelect, onView, onClose, fullBleed = false }: Props) {
  const { tasks } = useSearchTasks()
  const [batch, setBatch] = useState(0)
  const [value, setValue] = useState(initial)
  const input = useRef<HTMLInputElement>(null)
  const compact = useCompact()
  const term = value.trim()
  const subscribed = subscriptions.find(s => normalize(s.keyword) === normalize(term))
  const existing = tasks.find(t => normalize(t.keyword) === normalize(term))
  const pending = existing?.state === 'pending'
  const ready = existing?.state === 'ready'
  const fill = (word: string) => {
    setValue(word)
    input.current?.focus()
  }
  useEffect(() => {
    if (initial) input.current?.focus()
  }, [initial])
  return (
    <section className={`anim-fade-up relative ${fullBleed ? '' : 'overflow-hidden rounded-xl bg-surface px-6'} ${compact ? 'py-8' : 'py-12'}`}>
      {!fullBleed && <AuroraBg speed={0.5} className="opacity-70" />}
      {onClose && (
        <Btn v="ghost" s="sm" className="absolute top-3 right-3 w-8 px-0!" aria-label="收起检索" onClick={onClose}><X size={20} /></Btn>
      )}
      <div className="relative mx-auto max-w-2xl text-center">
        <div style={{ fontSize: "40px" }} role="heading" aria-level={2} className={`font-bold tracking-tight ${compact ? 'text-2xl' : 'text-3xl'}`}>
          从<span className="text-brand">站外</span>发现新灵感
        </div>
        <p className="mt-2 text-sm text-fg-2">
          {subscriptions.length >= SUBSCRIPTION_LIMIT
            ? `已达 ${SUBSCRIPTION_LIMIT} 个关键词的订阅上限，仍可检索和预览视频。`
            : `先检索站外视频，再从结果中订阅关键词，最多可订阅 ${SUBSCRIPTION_LIMIT} 个。`}
        </p>
        <form
          role="search"
          aria-label="从抖音检索视频"
          onSubmit={event => {
            event.preventDefault()
            if (!term || term.length > 40 || pending) return
            if (subscribed) onSelect(subscribed)
            else if (ready) onView(existing)
            else {
              onSubmit(term)
              setValue('')
            }
          }}
          className={`mt-6 flex items-center gap-1 rounded-lg bg-surface py-2 pr-2 pl-4 text-left shadow-[var(--shadow-2)] transition-shadow focus-within:shadow-[var(--shadow-glow)] ${fullBleed ? 'border border-transparent [background:linear-gradient(var(--surface),var(--surface))_padding-box,linear-gradient(105deg,var(--accent),var(--blue)_52%,var(--pink))_border-box] focus-within:[background:var(--surface)] focus-within:border-[color-mix(in_srgb,var(--accent)_55%,var(--color-white))] focus-within:ring-4 focus-within:ring-accent/25 motion-reduce:transition-none' : ''}`}
        >
          <Search size={20} aria-hidden className="shrink-0 text-fg-3" />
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
            disabled={!term || term.length > 40 || pending}
            className={`rounded-md! ${fullBleed ? 'min-h-11 bg-linear-to-br from-[color-mix(in_srgb,var(--accent)_91%,var(--color-black))] to-[color-mix(in_srgb,var(--blue)_87%,var(--color-black))] text-sm text-white! disabled:shadow-none enabled:hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none' : 'px-6!'}`}
          >
            {subscribed ? '查看订阅' : pending ? '检索中' : ready ? '查看结果' : existing ? '重新检索' : '一键检索'}
          </Btn>
        </form>
        <div role="status" className="mt-3 flex items-center justify-center gap-1 text-xs text-fg-2">
          {term.length > 40 ? <span className="text-danger">关键词最多 40 个字符</span> : subscribed ? '已订阅该关键词，可直接查看订阅内容。' : pending ? '已有相同的检索任务，无需重复提交。' : ready ? '该关键词已有检索结果，可直接查看。' : (
            <><Clock size={16} />检索可能需要十几分钟，可离开此页，完成后会在站内通知你。</>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-fg-2">
          <span>试试</span>
          {suggestions[batch].map(word => (
            <Btn key={word} v="ghost" s="sm" className="rounded-full! bg-surface/65 font-normal! hover:bg-surface! hover:text-accent!" onClick={() => fill(word)}>{word}</Btn>
          ))}
          <Btn s="sm" v="ghost" className="gap-1! px-2! font-normal!" onClick={() => setBatch((batch + 1) % suggestions.length)}>
            <RefreshCw size={16} />换一批
          </Btn>
        </div>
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
