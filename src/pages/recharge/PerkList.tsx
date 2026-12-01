import { CheckIcon, X } from '@/aurora-kit'
import type { Perk } from './data'

/**
 * 权益列表（会员卡片与企业年度方案卡片共用）：顶部分割线；拥有项主题色细线对勾，未拥有项低透明度叉号 + 文字降噪；
 * 拥有项中的重点片段（Perk.hi）以主题色加粗高亮。
 */
export default function PerkList({ perks }: { perks: Perk[] }) {
  return (
    <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
      {perks.map((k) => (
        <li key={k.text} className={`flex items-start gap-2 text-[13px] leading-5 ${k.on ? 'text-fg-2' : 'text-fg-3 opacity-60'}`}>
          {k.on ? <CheckIcon size={16} className="mt-0.5 shrink-0 text-accent" /> : <X size={16} className="mt-0.5 shrink-0 opacity-60" />}
          <span className="sr-only">{k.on ? '包含：' : '不包含：'}</span>
          <PerkText k={k} />
        </li>
      ))}
    </ul>
  )
}

function PerkText({ k }: { k: Perk }) {
  if (!k.hi?.length || !k.on) return <span>{k.text}</span>
  const re = new RegExp(`(${k.hi.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`)
  return (
    <span>
      {k.text.split(re).map((part, i) =>
        k.hi!.includes(part) ? (
          <span key={i} className="font-semibold text-accent">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  )
}
