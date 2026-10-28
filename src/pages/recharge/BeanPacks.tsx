import { AutoGrid, Btn, Gem } from '@/aurora-kit'
import { PACKS, orderId, type BadgeTone, type OrderDraft, type Pack } from './data'

/** 角标：半透明渐变底 + 同色系文字 */
const BADGE: Record<BadgeTone, string> = {
  hot: 'from-warning/30 to-pink/15 text-warning',
  value: 'from-blue/30 to-accent/15 text-blue',
  gift: 'from-pink/30 to-violet/15 text-pink',
  best: 'from-accent/35 to-blue/15 text-accent',
}

/** 影豆充值：5 张一体化微渐变卡片横向并排，3D 影豆图为视觉核心 */
export default function BeanPacks({ onBuy }: { onBuy: (d: OrderDraft) => void }) {
  return (
    <AutoGrid min={184} max={5} gap={16}>
      {PACKS.map((p) => (
        <PackCard key={p.price} pack={p} onBuy={onBuy} />
      ))}
    </AutoGrid>
  )
}

function PackCard({ pack, onBuy }: { pack: Pack; onBuy: (d: OrderDraft) => void }) {
  const total = pack.beans + pack.bonus
  const Icon = pack.badge?.icon
  const buy = () =>
    onBuy({
      id: orderId(),
      kind: 'beans',
      type: '充值',
      label: '影豆充值',
      content: `影豆充值 · ${total.toLocaleString()} 影豆`,
      beans: total,
      beansNote: pack.bonus ? `含赠送 ${pack.bonus.toLocaleString()}` : undefined,
      original: pack.beans / 10,
      pay: pack.price,
    })

  return (
    <article aria-label={`${total.toLocaleString()} 影豆，售价 ${pack.price} 元`} className="group relative flex flex-col items-center rounded-lg border border-line bg-linear-to-b from-surface-2 to-surface px-5 pt-10 pb-5 transition-[border-color,box-shadow,translate] duration-300 ease-[var(--ease-ui8)] hover:-translate-y-1 hover:border-accent/25 hover:shadow-[var(--shadow-3)]">
      {pack.badge && Icon && (
        <span className={`absolute top-3 left-3 inline-flex h-6 items-center gap-0.5 rounded-full bg-linear-to-r pr-2.5 pl-1.5 text-[11px] font-semibold ${BADGE[pack.badge.tone]}`}>
          <Icon size={16} className="scale-75" />
          {pack.badge.text}
        </span>
      )}

      {/* 3D 影豆图：约 100 × 100，背后衬一团极淡主题色柔光 */}
      <div className="relative grid h-28 w-full place-items-center">
        <span aria-hidden className="absolute size-24 rounded-full bg-accent/20 opacity-70 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
        <img src={pack.img} alt="" draggable={false} className="relative size-25 object-contain drop-shadow-lg transition-transform duration-500 ease-[var(--ease-ui8)] group-hover:-translate-y-1 group-hover:scale-105" />
      </div>

      {/* 数量（主题色大字 + 极小钻石符号）/ 赠送 / 价格 */}
      <div className="mt-4 flex items-center gap-0.5 text-accent">
        <Gem size={16} className="scale-75" />
        <span className="num text-[28px] leading-none font-bold">{total.toLocaleString()}</span>
      </div>
      <div className="mt-1.5 h-4 text-[11px] leading-4 text-fg-3">{pack.bonus > 0 && `含赠送 ${pack.bonus.toLocaleString()} 影豆`}</div>
      <div className="num mt-1.5 text-[15px] text-fg-2">¥{pack.price.toLocaleString()}</div>

      <Btn v="outline" onClick={buy} className="mt-5 w-full !border-accent/50 bg-bg/40 hover:!border-accent hover:!bg-accent-soft hover:shadow-[var(--shadow-glow)]">
        立即购买
      </Btn>
    </article>
  )
}
