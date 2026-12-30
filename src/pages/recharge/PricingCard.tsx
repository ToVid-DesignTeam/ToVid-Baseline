import type { ReactNode } from 'react'
import { Btn, Crown, Sparkles, Tag, useCompact } from '@/aurora-kit'
import TierEmblem, { EditionEmblem } from '@/app/TierEmblem'
import type { Edition, Plan } from './data'
import type { FestivalOffer } from './festival'
import PerkList from './PerkList'
import QuotaSummary, { quotaValue } from './QuotaSummary'

type Props = {
  product: Plan | Edition
  offer?: FestivalOffer
  festivalPerks?: boolean
  festivalPersonal?: boolean
  current?: boolean
  price: number
  months?: number
  original?: number
  unit?: string
  priceNote: ReactNode
  seats?: ReactNode
  action: ReactNode
  onAction: () => void
  disabled?: boolean
  children?: ReactNode
}

/** 主推色同时用于推荐条、卡面底色、额度区和购买按钮。 */
const creator = '[--offer:var(--accent-press)] [--offer-end:color-mix(in_srgb,var(--accent-press)_85%,var(--color-black))]'
const flagship = '[--offer:color-mix(in_hsl,var(--warning)_58%,var(--danger))] [--offer-end:color-mix(in_hsl,var(--warning)_32%,var(--danger))]'
const promoFill = 'bg-linear-to-r from-(--offer) to-(--offer-end)'

export default function PricingCard({ product, offer, festivalPerks, festivalPersonal, current, price, months, original, unit, priceNote, seats, action, onAction, disabled, children }: Props) {
  const compact = useCompact()
  const subscription = 'tier' in product
  const recommended = subscription && product.recommended
  const isFlagship = subscription && product.tier === '旗舰'
  const recommendedPrice = recommended && price > 0 ? quotaValue({ product, price, months, offer }).videoSecondPrice : null
  const saving = (original ?? price) - price
  const title = subscription && product.tier === '个人' ? '标准版' : product.name
  const label = `${title}${recommended ? '（推荐）' : ''}${current ? '（当前套餐）' : ''}${subscription ? '' : '（年度方案，联系销售开通）'}`

  return (
    <article
      aria-label={label}
      className={`relative isolate grid min-w-0 grid-rows-subgrid gap-y-0 ${seats || children ? 'row-span-5' : 'row-span-4'} ${subscription ? 'mt-9' : ''} ${compact ? 'p-5' : 'p-6'} ${recommended ? (isFlagship ? flagship : creator) : ''}`}
    >
      {recommended && (
        <div className={`absolute inset-x-0 -top-9 -z-20 h-14 rounded-t-xl ${promoFill}`}>
          <div className="flex h-9 items-center justify-center gap-2 text-sm font-semibold text-white">
            {isFlagship ? <Crown size={16} aria-hidden /> : <Sparkles size={16} aria-hidden />}
            <span className="whitespace-nowrap">{isFlagship ? '企业推荐' : '创作推荐'}</span>
            {recommendedPrice && (
              <>
                <span aria-hidden>·</span>
                <span className="whitespace-nowrap">低至 <span className="num">{recommendedPrice}</span>/秒</span>
              </>
            )}
          </div>
        </div>
      )}
      <div aria-hidden className={`absolute inset-0 -z-10 rounded-xl bg-surface ${recommended ? 'bg-linear-to-b from-(--offer)/15 to-transparent to-55% shadow-[var(--shadow-3)]' : 'shadow-[var(--shadow-card)]'}`} />

      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span role="heading" aria-level={3} className="text-xl font-bold text-fg">{title}</span>
              {current && <Tag tone="success">当前套餐</Tag>}
            </div>
            <p className="mt-1 text-sm text-fg-2">{product.desc}</p>
          </div>
          {subscription
            ? <TierEmblem tier={product.tier} size={64} className="-my-1" />
            : <EditionEmblem kind={product.emblem} size={64} className="-my-1" />}
        </div>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-1 text-fg">
          <span className="text-2xl font-semibold">¥</span>
          <span className="num text-5xl leading-none font-bold">{price.toLocaleString('zh-CN')}</span>
          {unit && <span className="ml-1 text-sm font-medium">/{unit}</span>}
          {saving > 0 && <s className="num ml-2 text-sm text-fg-3">¥{original?.toLocaleString('zh-CN')}</s>}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm leading-5 text-fg-2">
          {priceNote}
          {saving > 0 && (
            <span className={`rounded-xs px-2 text-xs leading-5 font-semibold ${recommended ? `${promoFill} text-white` : 'bg-surface-2 text-fg-2'}`}>
              立省 ¥{saving.toLocaleString('zh-CN')}
            </span>
          )}
        </div>
      </div>

      {seats}
      <QuotaSummary product={product} price={price} months={months} offer={offer} />

      <Btn
        v="secondary" s="lg" disabled={disabled} onClick={onAction}
        className={`mt-4 w-full rounded-full! enabled:hover:opacity-90 ${disabled ? '' : recommended ? `${promoFill} text-white!` : 'bg-fg! text-bg!'}`}
      >
        {action}
      </Btn>
      <PerkList product={product} festival={festivalPerks} festivalPersonal={festivalPersonal} />
      {children}
    </article>
  )
}
