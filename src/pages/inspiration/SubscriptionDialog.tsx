import { useState } from 'react'
import {
  BellRing, Btn, Check, ConfirmModal, Field, Modal, ModalBody, ModalFoot, TitleHead, X,
} from '@/aurora-kit'
import { INSPOS, TODAY } from './data'
import { normalize, orders, periods, selectVideos, type Filters, type Order, type Period, type Subscription } from './discovery'

const frequencies = [
  { days: 1, label: '每天更新', description: '每天获取一批最新结果' },
  { days: 7, label: '每 7 天更新', description: '每隔一周获取一次' },
] as const
type IntervalDays = (typeof frequencies)[number]['days']

type Props = {
  initial?: Subscription & { intervalDays?: IntervalDays }
  keyword: string
  filters: Filters
  subscriptions: Subscription[]
  onSave: (next: Subscription & { intervalDays: IntervalDays }) => void
  onRemove: () => void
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

export default function SubscriptionDialog({ initial, keyword, filters, subscriptions, onSave, onRemove, onClose }: Props) {
  const [text, setText] = useState(initial?.keyword ?? keyword)
  const [period, setPeriod] = useState<Period>(initial?.period ?? (typeof filters.period === 'string' ? filters.period : '不限'))
  const [order, setOrder] = useState(initial?.order ?? filters.order)
  const [intervalDays, setIntervalDays] = useState<IntervalDays>(initial?.intervalDays === 7 ? 7 : 1)
  const [confirm, setConfirm] = useState(false)
  const term = text.trim()
  const duplicate = subscriptions.some(item => item !== initial && normalize(item.keyword) === normalize(term))
  const error = duplicate ? '已订阅该关键词，可在「我的订阅」中修改' : term.length > 40 ? '关键词最多 40 个字符' : ''
  const count = term ? selectVideos(INSPOS, TODAY, term, { order, period }).length : 0
  const title = initial ? '编辑订阅' : '订阅关键词'
  const save = () => {
    if (!term || error) return
    onSave({ keyword: term, period, order, intervalDays, paused: initial?.paused ?? false })
  }

  if (confirm && initial) {
    return (
      <ConfirmModal
        open
        title="取消订阅？"
        desc={`将从「我的订阅」移除「${initial.keyword}」，不再优先推荐这个关键词的视频。`}
        confirm="取消订阅"
        cancel="保留订阅"
        onConfirm={onRemove}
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
          <div onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) save()
          }}>
            <Field
              label="关键词"
              required
              placeholder="输入商品、行业或达人名称"
              value={text}
              onChange={setText}
              state={error ? 'error' : 'default'}
              error={error}
            />
          </div>
          <Options label="发布时间" items={periods} value={period} onChange={setPeriod} />
          <Options label="排序方式" items={orders} value={order} onChange={setOrder} />
          <div role="radiogroup" aria-label="更新频率">
            <p className="mb-2 text-xs text-fg-2">更新频率</p>
            <div className="flex gap-3">
              {frequencies.map(({ days, label, description }) => {
                const selected = intervalDays === days
                return (
                  <div
                    key={days}
                    className={`relative flex-1 rounded-sm p-3 transition-colors [&>label]:after:absolute [&>label]:after:inset-0 ${
                      selected ? 'bg-accent-soft ring-1 ring-accent ring-inset' : 'bg-surface-2 hover:bg-surface-3'
                    }`}
                  >
                    <Check radio label={label} on={selected} onChange={() => setIntervalDays(days)} />
                    <p className="mt-1 pl-6.5 text-xs text-fg-3">{description}</p>
                  </div>
                )
              })}
            </div>
            <p className="mt-2 text-xs leading-5 text-fg-3">更新频率决定多久获取一次结果，发布时间决定每次查找哪个时间范围内的视频。</p>
          </div>
          <div className="mt-1 flex gap-3 rounded-md bg-accent-soft p-4 text-sm">
            <BellRing size={20} className="shrink-0 text-accent" aria-hidden />
            <div>
              <p className="font-semibold" aria-live="polite">
                {initial?.paused ? '订阅已暂停，保存后仍将保持暂停' : !term || error ? '在「我的订阅」中查看视频' :
                  count ? `当前匹配 ${count} 个视频` : '暂无匹配视频，仍可订阅'}
              </p>
              <p className="mt-1 text-xs leading-5 text-fg-2">
                {initial?.paused ? '恢复订阅后' : '保存后立即获取一次视频，之后'}{intervalDays === 1 ? '每天' : '每 7 天'}更新一次。「我的订阅」按上述条件展示最多 20 个视频。
              </p>
              {!initial && typeof filters.period !== 'string' && (
                <p className="mt-1 text-xs text-fg-2">订阅按相对时间更新，自定义日期不会沿用。</p>
              )}
            </div>
          </div>
        </div>
      </ModalBody>
      <ModalFoot note={initial && (
        <Btn v="ghost" className="px-0! text-danger! hover:bg-transparent!" onClick={() => setConfirm(true)}>取消订阅</Btn>
      )}>
        <Btn v="secondary" onClick={onClose}>取消</Btn>
        <Btn disabled={!term || !!error} onClick={save}>{initial ? '保存修改' : '确认订阅'}</Btn>
      </ModalFoot>
    </Modal>
  )
}
