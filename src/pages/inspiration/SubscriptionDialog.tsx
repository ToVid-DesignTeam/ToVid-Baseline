import { useState } from 'react'
import {
  BellRing, Btn, Check, CheckIcon, ConfirmModal, Modal, ModalBody, ModalFoot, TitleHead, X,
} from '@/aurora-kit'
import { TODAY, type Inspo } from './data'
import { defaultVideoTag, orders, periods, queryKey, queryLabel, selectVideos, SUBSCRIPTION_LIMIT, type Period, type SearchQuery, type Subscription } from './discovery'
import VideoTagFilter from './VideoTagFilter'

const frequencies = [
  { days: 1, label: '每天更新' },
  { days: 7, label: '每 7 天更新' },
] as const
type IntervalDays = (typeof frequencies)[number]['days']

type Props = {
  initial?: Subscription
  subscriptions: Subscription[]
  query: SearchQuery
  videos: Inspo[]
  onSave: (next: Subscription, replace?: Subscription) => void
  onRemove: (sub: Subscription) => void
  onClose: () => void
}

function Options<T extends string>({ label, items, value, onChange }: {
  label: string; items: readonly T[]; value: T; onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-xs text-fg-2">{label}</p>
      <div className="flex gap-1 rounded-sm bg-surface-2 p-1">
        {items.map(item => (
          <Btn
            key={item}
            v="ghost"
            s="sm"
            aria-pressed={item === value}
            className={`flex-1 px-1! font-normal! ${item === value ? 'bg-surface-3! text-accent! shadow-[var(--shadow-1)]' : ''}`}
            onClick={() => onChange(item)}
          >
            {item}
          </Btn>
        ))}
      </div>
    </div>
  )
}

export default function SubscriptionDialog({ initial, subscriptions, query, videos, onSave, onRemove, onClose }: Props) {
  const label = queryLabel(query)
  const [period, setPeriod] = useState<Period>(initial?.period ?? '不限')
  const [order, setOrder] = useState(initial?.order ?? orders[0])
  const [videoTag, setVideoTag] = useState(initial?.videoTag ?? defaultVideoTag)
  const [intervalDays, setIntervalDays] = useState<IntervalDays>(initial?.intervalDays === 7 ? 7 : 1)
  const [confirm, setConfirm] = useState(false)
  const [replace, setReplace] = useState<Subscription>()
  const full = !initial && subscriptions.length === SUBSCRIPTION_LIMIT
  const count = selectVideos(videos, TODAY, '', { order, period, videoTag }).slice(0, 20).length
  const title = initial ? '编辑订阅' : full ? '替换订阅' : '订阅关键词'
  const save = () => {
    onSave({ keyword: query.keyword, category: query.category, period, order, videoTag, intervalDays, paused: initial?.paused ?? false }, full ? replace : undefined)
  }

  if (confirm && initial) {
    return (
      <ConfirmModal
        open
        title="取消订阅？"
        desc={`将从「我的订阅」移除「${label}」，不再推送相关视频。`}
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
          <div className="flex items-center gap-3 rounded-sm bg-surface-2 p-3 text-sm">
            <span className="shrink-0 text-fg-2">{full ? '新关键词' : '抖音关键词'}</span>
            <span className="break-all font-semibold">{label}</span>
            {!initial && !full && (
              <span className="ml-auto shrink-0 text-xs text-fg-2">
                订阅后 <span className="num font-semibold text-accent">{subscriptions.length + 1}/{SUBSCRIPTION_LIMIT}</span>
              </span>
            )}
          </div>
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
                {replace ? `确认后将取消「${queryLabel(replace)}」的订阅，改为订阅「${label}」。` : '确认替换前，原订阅保持不变。'}
              </p>
            </div>
          )}
          <Options label="发布时间" items={periods} value={period} onChange={setPeriod} />
          <Options label="排序方式" items={orders} value={order} onChange={setOrder} />
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-surface-2 px-3 py-1 [&_button]:min-h-11 [&_button]:text-sm [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-accent">
            <span className="text-sm text-fg-2">视频标签</span>
            <VideoTagFilter value={videoTag} onChange={setVideoTag} />
          </div>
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
                {initial?.paused ? '订阅已暂停，保存后仍将保持暂停' :
                  count ? `当前有 ${count} 个视频符合推送条件` : '当前条件下暂无视频，可调整视频标签或发布时间'}
              </p>
              <p className="mt-1 text-xs leading-5 text-fg-2">
                {initial?.paused ? '恢复后' : '订阅后'}，{intervalDays === 1 ? '每天' : '每 7 天'}从抖音更新一次，按所选条件向「我的订阅」推送最多 20 个视频。
              </p>
            </div>
          </div>
        </div>
      </ModalBody>
      <ModalFoot note={initial && (
        <Btn v="ghost" className="px-0! text-danger! hover:bg-transparent!" onClick={() => setConfirm(true)}>取消订阅</Btn>
      )}>
        <Btn v="secondary" onClick={onClose}>取消</Btn>
        <Btn onClick={save} disabled={full && !replace}>{initial ? '保存修改' : full ? '确认替换' : '确认订阅'}</Btn>
      </ModalFoot>
    </Modal>
  )
}
