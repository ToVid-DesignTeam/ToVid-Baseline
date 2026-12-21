import { useState } from 'react'
import {
  BellRing, Btn, Check, CheckIcon, ChevronDown, ConfirmModal, Dropdown, Field, Modal, ModalBody, ModalFoot, TitleHead, X,
} from '@/aurora-kit'
import { DOUYIN_SAMPLE, TODAY } from './data'
import { categories, defaultVideoTag, orders, periods, queryKey, queryLabel, selectVideos, SUBSCRIPTION_LIMIT, videoTags, type Category, type SearchQuery, type Subscription } from './discovery'

const frequencies = [
  { days: 1, label: '每天更新' },
  { days: 7, label: '每 7 天更新' },
] as const
type IntervalDays = (typeof frequencies)[number]['days']

function setupKeywordInput(input: HTMLInputElement | null) {
  if (!input) return
  input.setAttribute('aria-label', '订阅关键词')
  input.setAttribute('aria-required', 'true')
  requestAnimationFrame(() => input.focus({ preventScroll: true }))
}

type Props = {
  initial?: Subscription
  subscriptions: Subscription[]
  query: SearchQuery
  onSave: (next: Subscription, replace?: Subscription) => void
  onRemove: (sub: Subscription) => void
  onClose: () => void
}

function InlineSelect<T extends string>({ label, items, value, onChange }: {
  label: string; items: readonly T[]; value: T; onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label}>
      <Field
        kind="select"
        layout="inline"
        label={label}
        options={[...items]}
        value={value}
        className="[&>div]:min-h-11 [&>div:has(>button:focus-visible)]:ring-2 [&>div:has(>button:focus-visible)]:ring-accent"
        onChange={selected => {
          const option = items.find(item => item === selected)
          if (option !== undefined) onChange(option)
        }}
      />
    </div>
  )
}

export default function SubscriptionDialog({ initial, subscriptions, query, onSave, onRemove, onClose }: Props) {
  const direct = !initial && !query.keyword
  const [keyword, setKeyword] = useState(query.keyword)
  const [category, setCategory] = useState<Category | undefined>(query.category)
  const [period, setPeriod] = useState(query.period)
  const [order, setOrder] = useState(query.order)
  const [videoTag, setVideoTag] = useState(query.videoTag ?? defaultVideoTag)
  const [intervalDays, setIntervalDays] = useState<IntervalDays>(initial?.intervalDays === 7 ? 7 : 1)
  const [confirm, setConfirm] = useState(false)
  const [replace, setReplace] = useState<Subscription>()
  const full = !initial && subscriptions.length === SUBSCRIPTION_LIMIT
  const term = keyword.trim()
  const nextQuery = { keyword: term, category, period, order, videoTag }
  const count = term ? selectVideos(DOUYIN_SAMPLE, TODAY, term, nextQuery).slice(0, 20).length : 0
  const canSave = !!term && (!full || !!replace)
  const title = initial ? '编辑订阅' : full ? '替换订阅' : '订阅关键词'
  const save = () => {
    if (!canSave) return
    onSave({ ...nextQuery, intervalDays, paused: initial?.paused ?? false }, full ? replace : undefined)
  }

  if (confirm && initial) {
    return (
      <ConfirmModal
        open
        title="取消订阅？"
        desc={`将从「我的订阅」移除「${queryLabel(initial)}」，不再推送相关视频。`}
        confirm="取消订阅"
        cancel="保留订阅"
        onConfirm={() => onRemove(initial)}
        onClose={() => setConfirm(false)}
      />
    )
  }

  return (
    <Modal open width={520} label={title} onClose={onClose}>
      <TitleHead title={title} right={
        <Btn v="ghost" s="sm" className="w-8 px-0!" aria-label="关闭" onClick={onClose}><X size={20} /></Btn>
      } />
      <ModalBody>
        <div className="flex flex-col gap-3">
          {direct ? (
            <Field layout="inline" label="抖音关键词" required max={40} placeholder="输入商品、行业或达人关键词"
              value={keyword} onChange={setKeyword} inputRef={setupKeywordInput} autoComplete="off" className="[&>div]:min-h-11" />
          ) : (
            <div className="flex items-center gap-3 rounded-sm bg-surface-2 p-3 text-sm">
              <span className="shrink-0 text-fg-2">{full ? '新关键词' : '抖音关键词'}</span>
              <span className="break-all font-semibold">{query.keyword}</span>
              {!initial && !full && (
                <span className="ml-auto shrink-0 text-xs text-fg-2">
                  订阅后 <span className="num font-semibold text-accent">{subscriptions.length + 1}/{SUBSCRIPTION_LIMIT}</span>
                </span>
              )}
            </div>
          )}
          {full && (
            <div role="group" aria-label="选择要替换的订阅">
              <p className="mb-2 text-xs text-fg-2">已订满 {SUBSCRIPTION_LIMIT} 个关键词，请选择要替换的订阅</p>
              <div className="flex flex-wrap gap-2">
                {subscriptions.map(sub => (
                  <Btn
                    key={queryKey(sub)}
                    v="ghost"
                    s="sm"
                    aria-pressed={replace === sub}
                    className={`max-w-full ${replace === sub ? 'bg-accent-soft! text-accent!' : 'bg-surface-2'}`}
                    onClick={() => setReplace(sub)}
                  >
                    {replace === sub && <CheckIcon size={16} aria-hidden />}
                    <span className="truncate" title={queryLabel(sub)}>{queryLabel(sub)}</span>
                  </Btn>
                ))}
              </div>
              <p className="mt-2 break-all text-xs text-fg-2" role="status">
                {replace && term ? `确认后将取消「${queryLabel(replace)}」的订阅，改为订阅「${queryLabel(nextQuery)}」。` : '确认替换前，原订阅保持不变。'}
              </p>
            </div>
          )}
          <div className="[&>div>button]:relative [&>div>button]:h-11! [&>div>button]:w-full [&>div>button]:gap-3! [&>div>button]:border [&>div>button]:border-line-2 [&>div>button:hover]:border-fg-3/50 [&>div>button:is(:focus-visible,[aria-expanded=true])]:border-accent! [&>div>button:is(:focus-visible,[aria-expanded=true])]:ring-4 [&>div>button:is(:focus-visible,[aria-expanded=true])]:ring-accent/20 [&>div>button]:bg-surface-2! [&>div>button]:pr-9! [&>div>button]:text-sm! [&>div>button]:shadow-none [&>div>button>span]:font-normal [&>div>div]:left-0 [&>div>div]:max-h-[min(14rem,35dvh)] [&>div>div]:overflow-y-auto [&>div>div]:overscroll-contain [&>div>div>button]:min-h-11 [&>div>div>button]:text-sm! [&>div>div>button:focus-visible]:outline-2 [&>div>div>button:focus-visible]:outline-accent [&>div>div>button:focus-visible]:-outline-offset-2">
            <Dropdown
              label="垂类"
              icon={<>
                <span aria-hidden className="text-fg-3">垂类</span>
                <span aria-hidden className="h-5 w-px shrink-0 bg-fg-3/30" />
                <ChevronDown size={16} aria-hidden className="absolute right-3 text-fg-3" />
              </>}
              options={[...categories]}
              value={category ?? categories[0]}
              onChange={value => {
                const option = categories.find(item => item === value)
                setCategory(option === categories[0] ? undefined : option)
              }}
            />
          </div>
          <InlineSelect label="发布时间" items={periods} value={period} onChange={setPeriod} />
          <InlineSelect label="排序方式" items={orders} value={order} onChange={setOrder} />
          <InlineSelect label="视频标签" items={videoTags} value={videoTag} onChange={setVideoTag} />
          <div role="radiogroup" aria-label="更新频率">
            <p className="mb-2 text-xs text-fg-2">更新频率</p>
            <div className="flex gap-3">
              {frequencies.map(({ days, label }) => {
                const selected = intervalDays === days
                return (
                  <div
                    key={days}
                    className={`relative flex-1 rounded-sm p-3 transition-colors [&>label]:after:absolute [&>label]:after:inset-0 ${
                      selected ? 'bg-accent-soft ring-1 ring-accent ring-inset' : 'bg-surface-2 hover:bg-surface-3'
                    }`}
                  >
                    <Check radio label={label} on={selected} onChange={() => setIntervalDays(days)} />
                  </div>
                )
              })}
            </div>
          </div>
          <div className="mt-1 flex gap-3 rounded-md bg-accent-soft p-4 text-sm">
            <BellRing size={20} className="shrink-0 text-accent" aria-hidden />
            <div>
              <p className="font-semibold" aria-live="polite">
                {direct && !term ? '输入关键词后，可预览符合条件的视频数量' : initial?.paused ? '订阅已暂停，保存后仍将保持暂停' :
                  count ? `当前有 ${count} 个视频符合推送条件` : '当前条件下暂无视频，可调整垂类、视频标签或发布时间'}
              </p>
              <p className="mt-1 text-xs leading-5 text-fg-2">
                {direct ? '订阅保存在当前浏览器，可在「我的订阅」查看符合条件的示例视频。' :
                  `${initial?.paused ? '恢复后' : '订阅后'}，${intervalDays === 1 ? '每天' : '每 7 天'}从抖音更新一次，按所选条件向「我的订阅」推送最多 20 个视频。`}
              </p>
            </div>
          </div>
        </div>
      </ModalBody>
      <ModalFoot note={initial && (
        <Btn v="ghost" className="px-0! text-danger! hover:bg-transparent!" onClick={() => setConfirm(true)}>取消订阅</Btn>
      )}>
        <Btn v="secondary" onClick={onClose}>取消</Btn>
        <Btn onClick={save} disabled={!canSave}>{initial ? '保存修改' : full ? '确认替换' : '确认订阅'}</Btn>
      </ModalFoot>
    </Modal>
  )
}
