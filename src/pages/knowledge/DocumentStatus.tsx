import { CheckCircle2, CircleAlert, Clock, Loader2 } from '@/aurora-kit'
import type { Doc } from './model'

const states = {
  '待解析': { label: '排队中', icon: Clock, tone: '[--status-tone:var(--warning)]' },
  '解析中': { label: '解析中', icon: Loader2, tone: '[--status-tone:var(--accent)]' },
  '已完成': { label: '已完成', icon: CheckCircle2, tone: '[--status-tone:var(--success)]' },
  '解析失败': { label: '解析失败', icon: CircleAlert, tone: '[--status-tone:var(--danger)]' },
} as const

export const documentStatusOptions = Object.values(states).map(({ label }) => label)
export const documentStatusLabel = (state: Doc['state']) => states[state].label

export default function DocumentStatus({ state }: { state: Doc['state'] }) {
  const { label, icon: StatusIcon, tone } = states[state]
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[color:color-mix(in_srgb,var(--status-tone)_24%,transparent)] bg-[color:color-mix(in_srgb,var(--status-tone)_10%,var(--surface))] px-2.5 py-1 text-sm font-medium leading-5 text-[color:color-mix(in_srgb,var(--status-tone)_60%,var(--fg))] ${tone}`}>
      <StatusIcon size={16} aria-hidden className={state === '解析中' ? 'shrink-0 motion-safe:animate-spin' : 'shrink-0'} />
      {label}
    </span>
  )
}
