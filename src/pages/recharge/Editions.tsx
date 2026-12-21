import { Headphones } from '@/aurora-kit'
import PricingCard from './PricingCard'
import type { Edition } from './data'

const wan = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 1 })

/** 定制采购只接受年度签约，不参与订阅折扣。 */
export function EditionCard({ e, onSales }: { e: Edition; onSales: () => void }) {
  return (
    <PricingCard
      product={e}
      price={Math.round(e.price * 10000)}
      unit="年"
      priceNote="年度签约 · 暂不支持在线购买"
      action={<><Headphones size={16} />联系销售</>}
      onAction={onSales}
    >
      <section aria-label={`${e.name}充值权益`} className="mt-3 rounded-md bg-surface-2 p-4">
        <div className="text-sm font-semibold text-fg">充值权益</div>
        <table className="mt-2 w-full text-xs">
          <thead>
            <tr className="text-fg-3">
              <th scope="col" className="pb-1 text-left font-normal">
                充值
              </th>
              <th scope="col" className="pb-1 text-right font-normal">
                得影豆
              </th>
            </tr>
          </thead>
          <tbody>
            {e.bonus.map(([pay, get]) => (
              <tr key={pay}>
                <td className="py-1 text-fg-2">
                  <span className="num text-sm font-bold text-fg">{wan(pay)}</span> 万元
                </td>
                <td className="py-1 text-right text-fg-2">
                  <span className="num text-sm font-bold text-accent">{wan(get)}</span> 万
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PricingCard>
  )
}
