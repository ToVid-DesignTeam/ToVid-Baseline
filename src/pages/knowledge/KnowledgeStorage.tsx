import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Btn, Database, FileText, HardDrive, Panel } from '@/aurora-kit'
import { goRecharge } from '@/app/recharge'
import type { SpaceInfo } from '@/app/user'
import { PLANS } from '../recharge/data'
import type { KnowledgeExpiry } from './expiry'
import type { Base } from './model'

const units = ['B', 'KB', 'MB', 'GB'] as const
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })

function formatBytes(bytes: number) {
  const index = bytes > 0 ? Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024))) : 0
  return `${number.format(bytes / 1024 ** index)} ${units[index]}`
}

export default function KnowledgeStorage({ bases, space, expiry }: { bases: Base[]; space: SpaceInfo; expiry: KnowledgeExpiry }) {
  const { remainingDays, expired, retentionDays, showReminder } = expiry
  // 个人订阅共享当前双旦版的 60 MB 智库额度；企业空间按当前空间的会员版本读取套餐额度。
  const allowance = PLANS.find(plan => plan.tier === space.tier)?.knowledge ?? PLANS[0].knowledge ?? '60 MB'
  const [quantity, unit] = allowance.split(' ')
  const capacity = Number(quantity) * 1024 ** units.indexOf(unit as (typeof units)[number])
  const { bytes, count } = useMemo(() => {
    const encoding = new TextEncoder()
    let bytes = 0, count = 0
    for (const base of bases) {
      for (const doc of base.docs) {
        count++
        if (typeof doc.sizeBytes === 'number' && Number.isFinite(doc.sizeBytes) && doc.sizeBytes >= 0) {
          bytes += doc.sizeBytes
        } else {
          bytes += encoding.encode(JSON.stringify(doc.source)).byteLength
        }
      }
    }
    return { bytes, count }
  }, [bases])
  const percent = bytes / capacity * 100
  const shownPercent = percent > 0 && percent < 0.01 ? '<0.01%' : `${number.format(percent)}%`
  const id = useId()
  const anchor = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const [primed, setPrimed] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [position, setPosition] = useState({ left: 0, top: 0, width: 0, maxHeight: 0 })
  const open = primed || pinned

  useEffect(() => {
    if (pinned) layer.current?.querySelector('button')?.focus()
  }, [pinned])

  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const bounds = anchor.current?.getBoundingClientRect()
      if (!bounds) return
      const width = Math.min(360, window.innerWidth - 32)
      const left = Math.max(16, Math.min(bounds.right - width, window.innerWidth - width - 16))
      const above = window.innerHeight - bounds.bottom < 280 && bounds.top > window.innerHeight - bounds.bottom
      const maxHeight = (above ? bounds.top : window.innerHeight - bounds.bottom) - 16
      setPosition({ left, top: above ? bounds.top : bounds.bottom, width, maxHeight })
      if (layer.current) layer.current.style.translate = above ? '0 -100%' : 'none'
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const dismiss = () => { setPrimed(false); setPinned(false) }
    const outside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!anchor.current?.contains(target) && !layer.current?.contains(target)) dismiss()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (layer.current?.contains(document.activeElement)) anchor.current?.querySelector('button')?.focus()
      dismiss()
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div ref={anchor} onPointerEnter={event => { if (event.pointerType === 'mouse') setPrimed(true) }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !layer.current?.contains(event.relatedTarget as Node) && !anchor.current?.contains(document.activeElement)) setPrimed(false)
      }}>
      <Btn type="button" v="ghost" className="relative size-9! bg-surface p-0! text-fg! shadow-[var(--shadow-card)] after:absolute after:-inset-1 focus-visible:outline-2 focus-visible:outline-accent"
        aria-label="知识库存储空间" aria-expanded={open} aria-controls={open ? id : undefined}
        onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setPrimed(true) }}
        onBlur={event => {
          if (!layer.current?.contains(event.relatedTarget as Node)) { setPrimed(false); setPinned(false) }
        }}
        onClick={() => { setPinned(!pinned); if (pinned) setPrimed(false) }}>
        <HardDrive size={16} aria-hidden />
      </Btn>
      {open && createPortal(
        <div ref={layer} className="fixed z-50 py-2" style={{ left: position.left, top: position.top, width: position.width }}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) { setPinned(false); setPrimed(false) }
          }}>
          <Panel pad={false} className="overflow-y-auto shadow-[var(--shadow-3)]" >
            <section id={id} aria-label="知识库空间" className="space-y-4 overflow-y-auto p-4" style={{ maxHeight: Math.max(0, position.maxHeight - 16) }}>
              <div className="flex items-center gap-3">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><Database size={20} /></span>
                <div className="min-w-0">
                  <p className="font-semibold text-fg">知识库空间</p>
                  <p className="text-sm break-words text-fg-2">{space.name}</p>
                </div>
              </div>
              <div className="space-y-2 rounded-md bg-surface-2 p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <span className="text-sm text-fg-2">已用容量</span>
                  <span className="num text-lg font-bold text-fg">{formatBytes(bytes)} <span className="text-sm font-medium text-fg-2">/ {allowance}</span></span>
                </div>
                <div role="progressbar" aria-label="知识库空间使用量" aria-valuenow={Math.min(100, percent)} aria-valuetext={`已用 ${formatBytes(bytes)}，总容量 ${allowance}`}
                  className="h-2 overflow-hidden rounded-full bg-surface-3">
                  <div className={`h-full rounded-full ${percent >= 100 ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${Math.min(100, percent)}%` }} />
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 text-sm text-fg-2">
                  <span>剩余 {formatBytes(Math.max(0, capacity - bytes))}</span><span className="num">{shownPercent}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm text-fg-2">
                <span className="flex items-center gap-2"><FileText size={16} aria-hidden />文档 <span className="num font-semibold text-fg">{count}</span> 份</span>
                <span className="text-right">
                  {remainingDays > 0 ? <>还有 <strong className="num font-semibold text-fg">{remainingDays}</strong> 天到期</> : '已到期'}
                </span>
              </div>
              {showReminder && pinned && (
                <div className="space-y-2">
                  {expired && <p className="text-sm text-fg-2">{retentionDays > 0 ? `内容还有 ${retentionDays} 天保留期` : '内容保留期已结束'}</p>}
                  <Btn type="button" v="secondary" className="min-h-11 w-full text-sm focus-visible:outline-2 focus-visible:outline-accent" onClick={() => goRecharge('enterprise')}>
                    {space.role === '管理员' ? '前往续费' : '查看企业套餐'}<ArrowRight size={16} aria-hidden />
                  </Btn>
                </div>
              )}
            </section>
          </Panel>
        </div>, document.body)}
    </div>
  )
}
