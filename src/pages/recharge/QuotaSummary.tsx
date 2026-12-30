import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Btn, Gift, Info, WxBean } from '@/aurora-kit'
import { VIDEO_MODELS } from '@/app/videoModels'
import type { Edition, Plan } from './data'
import type { FestivalOffer } from './festival'

const number = (n: number) => n.toLocaleString('zh-CN')
const yuan = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`

// 480P 按模型基础费率计费。最多条数和最低秒价分别使用不同的生成配置。
function benchmark(id: string, seconds: number) {
  const model = VIDEO_MODELS.find(m => m.id === id)!
  const cost = model.price * seconds + (model.extra ?? 0)
  const modelLabel = `${model.base} · 480P`
  return {
    modelLabel,
    label: `${modelLabel} · ${seconds} 秒/条`,
    cost,
    perSecond: cost / seconds,
    clips: (beans: number) => Math.floor(beans / cost),
  }
}

const short = benchmark('balanced', 2)
const economy = benchmark('swift', 4)

function Metric({ label, value, unit, prefix, tile, children }: {
  label: string
  value: string
  unit: string
  prefix: string
  tile: string
  children: ReactNode
}) {
  const id = useId()
  const [side, setSide] = useState<'above' | 'below' | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const cancelClose = () => clearTimeout(closeTimer.current)
  const hide = () => {
    cancelClose()
    setSide(null)
  }
  const show = (el: HTMLElement) => {
    cancelClose()
    setSide(el.getBoundingClientRect().top < 220 ? 'below' : 'above')
  }
  const scheduleClose = () => {
    cancelClose()
    closeTimer.current = setTimeout(hide, 180)
  }
  useEffect(() => () => clearTimeout(closeTimer.current), [])
  return (
    <div className={`min-w-0 rounded-md ${tile}`}>
      <Btn
        v="ghost" s="sm" type="button" aria-describedby={side ? id : undefined}
        className="h-full! w-full flex-col items-start! gap-1! rounded-md! px-2! py-2.5! text-left font-normal! hover:bg-line! active:scale-100! @min-[264px]/quota:px-3! @min-[300px]/quota:px-4!"
        onFocus={event => show(event.currentTarget)}
        onClick={event => { event.currentTarget.focus(); show(event.currentTarget) }}
        onBlur={hide}
        onKeyDown={event => { if (event.key === 'Escape') hide() }}
      >
        <span className="flex items-center gap-1 text-xs text-fg-2">
          {label}
          <Info size={16} aria-hidden
            onMouseEnter={event => {
              const trigger = event.currentTarget.closest('button')
              if (trigger) show(trigger)
            }}
            onMouseLeave={scheduleClose}
          />
        </span>
        <span className="flex items-baseline gap-0.5 text-xs text-fg-2">
          {prefix}
          <strong className="num text-lg leading-6 text-[color:var(--offer,var(--fg))] @min-[280px]/quota:text-xl">{value}</strong>
          {unit}
        </span>
      </Btn>
      {side && (
        <div id={id} role="tooltip" onMouseEnter={cancelClose} onMouseLeave={scheduleClose} className={`absolute inset-x-0 z-10 ${side === 'above' ? 'bottom-full pb-2' : 'top-full pt-2'}`}>
          <div className="space-y-1 rounded-md bg-surface-3 px-4 py-3 text-xs leading-5 text-fg-2 shadow-[var(--shadow-4)]">
            {children}
          </div>
        </div>
      )}
    </div>
  )
}

type Props = {
  product: Plan | Edition
  price: number
  months?: number
  offer?: FestivalOffer
}

export function quotaValue({ product, price, months = 1, offer }: Props) {
  const allowance = offer?.monthly ?? product.beans
  const subscription = 'tier' in product
  // 订阅按当月实发额度计算条数，定制采购的额度单位为万影豆/年。
  const beans = subscription ? allowance : allowance * 10_000
  const total = offer?.total ?? (subscription ? beans * months : beans)
  const perBean = price / total
  return { allowance, beans, total, perBean, videoSecondPrice: yuan(perBean * economy.perSecond) }
}

export default function QuotaSummary({ product, price, months = 1, offer }: Props) {
  const subscription = 'tier' in product
  const trial = price === 0
  const tile = subscription && product.recommended ? 'bg-(--offer)/10' : 'bg-surface-2'
  const { allowance, beans, total, perBean, videoSecondPrice } = quotaValue({ product, price, months, offer })
  const period = trial ? '' : subscription ? '/月' : '/年'
  const count = short.clips(beans)
  const extra = offer ? count - short.clips(product.beans) : 0
  const cycle = months === 12 ? '全年' : '全季'

  return (
    <div className="@container/quota mt-4 flex min-w-0 flex-col gap-1">
      <div className={`flex flex-1 flex-col justify-center gap-1.5 rounded-md px-3 py-3 text-xs leading-5 text-fg-2 @min-[280px]/quota:px-4 ${tile}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div className="flex items-center gap-1.5 whitespace-nowrap text-fg">
            <WxBean size={20} />
            <span className="num text-2xl leading-none font-bold">{number(allowance)}</span>
            <span className="text-sm">{subscription ? product.quota.unit : '万影豆 / 年'}</span>
          </div>
          {!trial && <span className="whitespace-nowrap">1 影豆 ≈ <span className="num text-sm font-semibold text-fg">{yuan(perBean)}</span></span>}
        </div>
        {offer ? (
          <>
            <p className="flex flex-wrap items-baseline gap-x-1.5">
              <span>套餐 {number(product.beans)}</span>
              <span className="font-semibold text-[color:var(--offer,var(--accent))]">+ 每月加赠 {number(offer.monthlyGift)}</span>
              <span className="ml-auto">每月多 {number(extra)} 条</span>
            </p>
            <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-linear-to-r from-[color-mix(in_hsl,var(--warning)_45%,var(--danger))] to-danger px-2.5 py-1 font-semibold leading-4 text-white">
                <Gift size={16} variant="solid" aria-hidden />
                {cycle}加赠 {number(offer.totalGift)} 影豆
              </span>
              <span>{cycle}共 {number(total)} 影豆</span>
            </div>
          </>
        ) : (
          <p>{subscription ? `${product.quota.label}，${product.quota.note}` : `月均 ${product.monthly} 影豆`}</p>
        )}
      </div>
      <div className={`relative grid gap-1 ${trial ? 'grid-cols-1' : 'grid-cols-2'}`}>
        <Metric tile={tile} label="可生成视频" prefix="约" value={number(count)} unit={`条${period}`}>
          <p className="font-semibold text-fg">{short.label}</p>
          <p>按全部额度用于此配置测算，实际条数随模型、分辨率和时长变化。</p>
        </Metric>
        {!trial && (
          <Metric tile={tile} label="视频生成单价" prefix="低至" value={videoSecondPrice} unit="/秒">
            <p className="font-semibold text-fg">{economy.modelLabel}</p>
            <p>每秒消耗 {economy.perSecond} 影豆，折合约 {videoSecondPrice}/秒。</p>
            <p>按套餐价格折算，实际生成扣除影豆。</p>
          </Metric>
        )}
      </div>
    </div>
  )
}
