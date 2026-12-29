import { useState } from 'react'
import { Btn, Field, Modal, ModalBody, ModalFoot, TitleHead } from '@/aurora-kit'
import { clipMs, formatCount, makePlan, ms, seconds, type Segment } from './plan'

export const decimal = (value: string) => value.replace(/[^\d.]/g, '').match(/^\d{0,7}(?:\.\d{0,3})?/)?.[0] ?? ''

export default function Duration({ item, available, onClose, onApply }: {
  item: Segment; available: number; onClose: () => void; onApply: (min: number, max: number) => void
}) {
  const [low, setLow] = useState(seconds(item.min))
  const [high, setHigh] = useState(seconds(item.max))
  const min = ms(Number(low))
  const max = ms(Number(high))
  const valid = low !== '' && min >= 0 && max >= min && max > 0
  const count = valid ? makePlan([{ ...item, min, max }], max).total : 0n
  const lengths = item.clips.map(clipMs)
  const scale = Math.max(1000, available, item.max, ...lengths, valid ? max : 0)
  const left = (valid ? min : item.min) / scale * 100
  const right = (valid ? max : item.max) / scale * 100
  const update = (side: 'low' | 'high', time: number) => {
    if (side === 'low') setLow(seconds(Math.min(time, valid ? max : item.max)))
    else setHigh(seconds(Math.max(time, valid ? min : item.min, 1)))
  }
  return (
    <Modal open label="设置片段时长" onClose={onClose}>
      <TitleHead title={`${item.name} · 设置时长范围`} />
      <ModalBody>
        <p className="mb-5 text-sm leading-6 text-fg-2">素材整条拼接，不会截短。只保留总时长在下方范围内的排法。</p>
        <div className="flex items-center gap-3">
          <Field label="最短" value={low} format={decimal} onChange={setLow} suffix={<span className="mr-3 shrink-0">秒</span>} className="min-w-0 flex-1" />
          <span className="text-fg-3">至</span>
          <Field label="最长" value={high} format={decimal} onChange={setHigh} suffix={<span className="mr-3 shrink-0">秒</span>} className="min-w-0 flex-1" />
        </div>
        <div className="relative mx-2 mt-5 h-7 touch-none select-none"
          onPointerDown={(e) => {
            const el = e.currentTarget
            const box = el.getBoundingClientRect()
            const start = (e.clientX - box.left) / box.width * 100
            const nearest = start < (left + right) / 2 ? 'low' : 'high'
            el.setPointerCapture(e.pointerId)
            const move = (event: PointerEvent) => {
              const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
              const side = left === right ? (x * 100 < left ? 'low' : 'high') : nearest
              update(side, Math.min(scale, Math.round(x * scale / 100) * 100))
            }
            if (Math.min(Math.abs(left - start), Math.abs(right - start)) > 2) move(e.nativeEvent)
            el.onpointermove = move
            el.onlostpointercapture = () => { el.onpointermove = null }
          }}>
          <div className="absolute inset-x-0 top-3 h-1 rounded-full bg-surface-3" />
          <div className="absolute top-3 h-1 bg-accent" style={{ left: `${left}%`, width: `${right - left}%` }} />
          {(['low', 'high'] as const).map((side) => {
            const value = side === 'low' ? min : max
            return (
              <span key={side} role="slider" tabIndex={0} aria-label={side === 'low' ? '最短秒数' : '最长秒数'} aria-valuemin={0} aria-valuemax={scale / 1000} aria-valuenow={valid ? value / 1000 : 0}
                className="absolute top-1.5 size-4 -translate-x-1/2 cursor-grab rounded-full border-4 border-accent bg-surface shadow-[var(--shadow-2)]"
                style={{ left: `${side === 'low' ? left : right}%` }}
                onKeyDown={(e) => {
                  if (valid && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
                    e.preventDefault()
                    update(side, Math.max(0, Math.min(scale, value + (e.key === 'ArrowLeft' ? -100 : 100))))
                  }
                }} />
            )
          })}
        </div>
        <div className="num mb-5 flex justify-between text-xs text-fg-2"><span>0s</span><span>{seconds(scale)}s</span></div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          {!valid ? <span className="text-danger">最长时长需大于 0 且不小于最短时长</span>
            : <span className={count ? 'text-accent' : 'text-warning'}>{formatCount(count)} 种可用排法</span>}
          {!!lengths.length && <Btn v="secondary" s="sm" onClick={() => { setLow(seconds(Math.min(...lengths))); setHigh(seconds(Math.max(...lengths))) }}>匹配所有单条素材</Btn>}
        </div>
        {valid && max > available && <p className="mt-3 text-xs text-warning">应用后将超出成片时长上限，请同步调整其他片段或成片上限。</p>}
      </ModalBody>
      <ModalFoot><Btn v="ghost" onClick={onClose}>取消</Btn><Btn disabled={!valid} onClick={() => onApply(min, max)}>应用</Btn></ModalFoot>
    </Modal>
  )
}
