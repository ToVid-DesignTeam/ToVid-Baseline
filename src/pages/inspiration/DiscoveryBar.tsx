import { useState, type RefObject } from 'react'
import {
  ArrowUpDown, Btn, CalendarDays, DateRangePicker, Dropdown, Field, Flame,
  RefreshCw, Search, Sparkles, X, gradients, lastDays,
} from '@/aurora-kit'
import { orders, periods, type Filters, type Order, type Period } from './discovery'

const suggestions = [
  ['通勤穿搭', '美妆护肤', '跑鞋', '液体钙儿童', '好物开箱'],
  ['羽绒服', '防晒', '香氛', '口红试色', '家居好物'],
  ['洗发水', '精华', '运动户外', '帆布鞋', '街拍'],
]

type SearchProps = {
  input: RefObject<HTMLInputElement | null>
  value: string
  onChange: (text: string) => void
  onSearch: (text: string) => void
}

export default function DiscoveryBar({ input, value, onChange, onSearch }: SearchProps) {
  const [batch, setBatch] = useState(0)
  const clear = () => {
    onSearch('')
    input.current?.focus()
  }
  return (
    <header className="anim-fade-up relative mx-auto w-full max-w-3xl pt-12 text-center">
      <div role="heading" aria-level={1} className="t-hero">
        <span className="text-brand mr-6">爆款灵感</span>一站汇集
      </div>
      <form
        role="search"
        aria-label="搜索全部灵感视频"
        onSubmit={event => {
          event.preventDefault()
          if (value.trim()) onSearch(value)
          else input.current?.focus()
        }}
        onKeyDown={event => {
          if (event.key === 'Escape' && !event.nativeEvent.isComposing) clear()
        }}
        className="mt-7 rounded-lg bg-linear-to-r from-accent/65 via-blue/40 to-accent/60 p-px shadow-[var(--shadow-3)] transition-shadow focus-within:shadow-[var(--shadow-glow)]"
      >
        <div className="flex items-center gap-1 rounded-lg bg-surface py-2 pr-2 pl-5">
          <Sparkles size={24} aria-hidden className="shrink-0 text-accent" />
          <Field
            layout="none"
            inputRef={input}
            value={value}
            autoComplete="off"
            onChange={onChange}
            placeholder="搜索视频、商品、行业或达人"
            className="flex-1 [&>div]:border-transparent! [&>div]:bg-transparent! [&>div]:ring-0! [&_input]:text-base"
            suffix={value && (
              <Btn type="button" v="ghost" s="sm" aria-label="清空搜索" className="w-8 px-0!" onClick={clear}>
                <X size={16} />
              </Btn>
            )}
          />
          <Btn type="submit" s="lg" className="h-11! rounded-md! px-7! hover:brightness-110" style={{ backgroundImage: gradients[0].css }}>
            <Search size={20} aria-hidden />搜索
          </Btn>
        </div>
      </form>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="mr-1 flex items-center gap-1 text-fg-2">
          <Flame size={16} className="text-warning" variant="solid" aria-hidden />热门搜索
        </span>
        {suggestions[batch].map(word => (
          <Btn
            key={word}
            v="ghost"
            s="sm"
            className="h-7! rounded-full! bg-surface/65 font-normal! hover:bg-surface! hover:text-accent!"
            onClick={() => onSearch(word)}
          >
            {word}
          </Btn>
        ))}
        <Btn s="sm" v="ghost" className="gap-1! px-2! font-normal! hover:text-accent!" onClick={() => setBatch((batch + 1) % suggestions.length)}>
          <RefreshCw size={16} aria-hidden />换一批
        </Btn>
      </div>
    </header>
  )
}

export function FeedFilters({ filters, onChange }: { filters: Filters; onChange: (next: Filters) => void }) {
  const { period, order } = filters
  const all = '发布时间不限'
  const custom = '自定义日期'
  return (
    <>
      {typeof period === 'string' ? (
        <Dropdown
          label="发布时间"
          icon={<CalendarDays size={16} />}
          options={[all, ...periods.slice(1), custom]}
          value={period === '不限' ? all : period}
          onChange={value => onChange({
            period: value === custom ? lastDays(30) : value === all ? '不限' : value as Period,
            order,
          })}
        />
      ) : (
        <div className="flex items-center">
          <DateRangePicker label="发布时间" value={period} onChange={value => onChange({ period: value, order })} />
          <Btn v="ghost" s="sm" className="w-8 px-0!" aria-label="清除自定义日期" onClick={() => onChange({ period: '不限', order })}>
            <X size={16} />
          </Btn>
        </div>
      )}
      <Dropdown
        icon={<ArrowUpDown size={16} />}
        label="排序方式"
        options={[...orders]}
        value={order}
        onChange={value => onChange({ period, order: value as Order })}
      />
    </>
  )
}
