import type { ReactNode } from 'react'
import { Btn, MediaBlank, Package, Tag, dayNo, todayNo } from '@/aurora-kit'
import type { Status, Task } from './store'

/* ---------- 时间格式 ---------- */
export const pad = (n: number) => String(n).padStart(2, '0')
export const hhmm = (ts: number) => {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
/** 今天 HH:mm · 昨天 HH:mm · 更早 MM-DD */
export function fmtStamp(ts: number) {
  const d = dayNo(new Date(ts))
  const today = todayNo()
  if (d === today) return hhmm(ts)
  if (d === today - 1) return `昨天 ${hhmm(ts)}`
  const x = new Date(ts)
  return `${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
export function fmtSpan(ms: number) {
  const m = Math.max(1, Math.round(ms / 60_000))
  return m < 60 ? `${m} 分钟` : `${Math.floor(m / 60)} 小时 ${m % 60} 分钟`
}

type TagTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
/** 列表 / 头部状态：仅 配置中 / 进行中 / 已完成 / 失败 四种；暂停（看板操作）仍属「进行中」 */
export const STATUS: Record<Status, { name: string; tone: TagTone; dot: string }> = {
  config: { name: '配置中', tone: 'neutral', dot: 'bg-fg-3' },
  running: { name: '进行中', tone: 'accent', dot: 'bg-accent' },
  paused: { name: '进行中', tone: 'accent', dot: 'bg-accent' },
  done: { name: '已完成', tone: 'success', dot: 'bg-success' },
  failed: { name: '失败', tone: 'danger', dot: 'bg-danger' },
}

/** 商品 / 数字人缩略图；无图时商品回退为万象智作同款缺省图，数字人回退为图标占位 */
export function Thumb({ src, size = 40, round }: { src?: string; size?: number; round?: boolean }) {
  const shape = round ? 'rounded-full' : 'rounded-sm'
  if (src) return <img src={src} alt="" loading="lazy" draggable={false} className={`shrink-0 bg-surface-3 object-cover ${shape}`} style={{ width: size, height: size }} />
  if (!round)
    return (
      <span className={`block shrink-0 overflow-hidden ${shape}`} style={{ width: size, height: size }}>
        <MediaBlank size={Math.round(size * 0.5)} />
      </span>
    )
  return (
    <span className={`grid shrink-0 place-items-center bg-surface-3 text-fg-3 ${shape}`} style={{ width: size, height: size }}>
      <Package size={16} />
    </span>
  )
}

/** 细进度条（使用 span，可安全放在按钮内） */
export function Bar({ value, tone = 'bg-accent', className = '' }: { value: number; tone?: string; className?: string }) {
  return (
    <span className={`block h-1.5 overflow-hidden rounded-full bg-surface-3 ${className}`}>
      <span className={`block h-full rounded-full transition-[width] duration-700 ease-[var(--ease-ui8)] ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  )
}

export function StatusTag({ t }: { t: Task }) {
  return <Tag tone={STATUS[t.status].tone}>{STATUS[t.status].name}</Tag>
}

/** 分段选择（与看板筛选同款） */
export function Seg<T extends string>({ options, value, onChange, label, className = '' }: { options: { k: T; name: ReactNode }[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex items-center gap-0.5 rounded-sm bg-surface-2 p-0.5 ${className}`}>
      {options.map((o) => (
        <Btn key={o.k} role="radio" aria-checked={o.k === value} v={o.k === value ? 'secondary' : 'ghost'} s="sm" onClick={() => onChange(o.k)} className={`flex-1 ${o.k === value ? 'shadow-[var(--shadow-1)]' : ''}`}>
          {o.name}
        </Btn>
      ))}
    </div>
  )
}
