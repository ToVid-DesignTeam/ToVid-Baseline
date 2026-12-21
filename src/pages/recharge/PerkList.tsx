import { CheckIcon, X } from '@/aurora-kit'
import type { Perk } from './data'

/** 权益列表沿用主推卡片的色调，未包含的权益用叉号区分。 */
export default function PerkList({ perks }: { perks: Perk[] }) {
  return (
    <div className="mt-5 rounded-md bg-[color-mix(in_srgb,var(--offer,var(--surface-2))_8%,var(--surface-2))] p-4">
      <div className="text-sm font-semibold text-fg">版本权益</div>
      <ul className="mt-3 space-y-2.5">
        {perks.map((k) => (
          <li key={k.text} className={`flex items-start gap-2 text-sm leading-5 ${k.on ? 'text-fg-2' : 'text-fg-3'}`}>
            {k.on ? <CheckIcon size={16} className="mt-0.5 shrink-0 text-[color:var(--offer,var(--fg))]" /> : <X size={16} className="mt-0.5 shrink-0" />}
            <span className="sr-only">{k.on ? '包含：' : '不包含：'}</span>
            <PerkText k={k} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function PerkText({ k }: { k: Perk }) {
  if (!k.hi?.length || !k.on) return <span>{k.text}</span>
  const re = new RegExp(`(${k.hi.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`)
  return (
    <span>
      {k.text.split(re).map((part, i) =>
        k.hi!.includes(part) ? (
          <span key={i} className="font-semibold text-fg">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  )
}
