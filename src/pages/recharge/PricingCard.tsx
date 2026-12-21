import type { ReactNode } from 'react'
import { Btn, CheckIcon, Crown, Minus, Sparkles, Tag, WxBean, useCompact } from '@/aurora-kit'
import TierEmblem, { EditionEmblem } from '@/app/TierEmblem'
import { paid, planTitle, tools } from './benefits'
import type { Capacity, Edition, Plan } from './data'
import PerkList from './PerkList'

type Props = {
  product: Plan | Edition
  current?: boolean
  price: number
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
const creator = '[--offer:var(--blue)] [--offer-end:color-mix(in_srgb,var(--blue)_72%,var(--accent))]'
const flagship = '[--offer:color-mix(in_hsl,var(--warning)_58%,var(--danger))] [--offer-end:color-mix(in_hsl,var(--warning)_32%,var(--danger))]'
const promoFill = 'bg-linear-to-r from-(--offer) to-(--offer-end)'

function SpaceQuota({ name, value, expandable, tile }: { name: string; value?: Capacity; expandable: boolean; tile: string }) {
  return (
    <div className={`rounded-md px-4 py-2.5 ${tile}`}>
      <div className="text-xs text-fg-2">{name}</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 leading-5">
        {value ? (
          <>
            <span className="num text-lg leading-5 font-bold text-fg">{value}</span>
            {expandable && <span className="text-xs text-fg-2">可增购</span>}
          </>
        ) : <span className="text-sm text-fg-2">不包含</span>}
      </div>
    </div>
  )
}

export default function PricingCard({ product, current, price, original, unit, priceNote, seats, action, onAction, disabled, children }: Props) {
  const compact = useCompact()
  const subscription = 'tier' in product
  const recommended = subscription && product.recommended
  const isFlagship = subscription && product.tier === '旗舰'
  const saving = (original ?? price) - price
  const tile = recommended ? 'bg-(--offer)/10' : 'bg-surface-2'
  const title = subscription ? planTitle(product) : product.name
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
            {isFlagship ? `企业推荐 · ${product.storage} 团队存储空间` : '创作推荐 · 含编导产线与万象画布'}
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
      <div className="mt-4 grid grid-cols-2 gap-1">
        <div className={`col-span-2 rounded-md px-4 py-3 ${tile}`}>
          <div className="flex items-center gap-1.5 text-fg">
            <WxBean size={20} />
            <span className="num text-2xl leading-none font-bold">{product.beans.toLocaleString('zh-CN')}</span>
            <span className="text-sm">{subscription ? product.quota.unit : '万影豆 / 年'}</span>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-fg-2">
            {subscription ? `${product.quota.label}，${product.quota.note}` : `月均 ${product.monthly} 影豆`}
          </p>
        </div>
        {subscription && (
          <>
            <SpaceQuota name="存储空间" value={product.storage} expandable={paid(product)} tile={tile} />
            <SpaceQuota name="知识库空间" value={product.knowledge} expandable={paid(product)} tile={tile} />
          </>
        )}
      </div>

      <Btn
        v="secondary" s="lg" disabled={disabled} onClick={onAction}
        className={`mt-4 w-full rounded-full! enabled:hover:opacity-90 ${disabled ? '' : recommended ? `${promoFill} text-white!` : 'bg-fg! text-bg!'}`}
      >
        {action}
      </Btn>
      {subscription ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-fg-2">
          <span className="inline-flex items-center gap-1">
            <CheckIcon size={16} className="text-success" aria-hidden />
            {tools.filter(tool => tool.value(product)).length} 项创作工具
          </span>
          <span className="inline-flex items-center gap-1">
            {paid(product)
              ? <><CheckIcon size={16} className="text-success" aria-hidden />可去除水印</>
              : <><Minus size={16} className="text-fg-3" aria-hidden />不可去除水印</>}
          </span>
        </div>
      ) : <PerkList perks={product.perks} />}
      {children}
    </article>
  )
}
