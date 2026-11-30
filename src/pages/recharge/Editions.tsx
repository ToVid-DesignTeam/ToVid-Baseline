import { AutoGrid, Btn, Building2, CheckIcon, Headphones, WxBean, X } from '@/aurora-kit'
import { EDITIONS, type Edition, type EditionPerk } from './data'

/** 大卡片顶部色块条高度（与左侧会员卡片顶对齐时向上让出的高度，需与 VipPlans 中的偏移一致） */
export const EDITION_BAND = 40

/**
 * 企业年度方案（团队版 · 年付下展示）：品牌渐变外框的大卡片，顶部色块条说明「需单独联系销售」，
 * 内含 3 张只读方案卡片（名称 → 年费 → 年度影豆 → 联系销售 → 权益 → 充值权益，跨卡片对齐）；每个方案单独联系销售，不支持在线购买。
 */
export default function Editions({ onSales, min = 176 }: { onSales: (e: Edition) => void; min?: number }) {
  return (
    <section aria-labelledby="ent-editions" className="rounded-lg bg-linear-to-r from-accent to-blue p-px shadow-[var(--shadow-glow)]">
      <header id="ent-editions" className="flex items-center justify-center gap-1.5 px-4 text-[13px] font-semibold text-white" style={{ height: EDITION_BAND - 1 }}>
        <Building2 size={16} className="shrink-0" />
        <span className="truncate">企业年度方案 · 年度签约，需单独联系销售开通</span>
      </header>
      <div className="rounded-lg bg-surface p-4">
        <AutoGrid min={min} max={3} gap={12}>
          {EDITIONS.map((e) => (
            <EditionCard key={e.name} e={e} onSales={() => onSales(e)} />
          ))}
        </AutoGrid>
      </div>
    </section>
  )
}

const wan = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 1 })

function EditionCard({ e, onSales }: { e: Edition; onSales: () => void }) {
  const Icon = e.icon
  return (
    <article
      aria-label={`${e.name}（年度方案，联系销售开通）`}
      className={`relative row-span-6 grid grid-rows-subgrid gap-y-0 rounded-md bg-surface-2/60 p-4 transition-[box-shadow] duration-300 ease-[var(--ease-ui8)] ${e.featured ? 'ring-1 ring-accent/70' : ''}`}
    >
      {/* ① 名称 + 适用客户 */}
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
          <Icon size={24} />
        </span>
        <div className="min-w-0">
          <div className="truncate text-[16px] font-bold text-fg">{e.name}</div>
          <p className="mt-0.5 truncate text-[12px] text-fg-3">{e.desc}</p>
        </div>
      </div>

      {/* ② 年费 */}
      <div className="mt-4">
        <div className="flex items-baseline gap-1">
          <span className="text-[16px] font-bold text-fg">¥</span>
          <span className="num text-[36px] leading-none font-bold text-fg">{wan(e.price)}</span>
          <span className="text-[16px] font-bold text-fg">万</span>
          <span className="text-[12px] text-fg-3">/年</span>
        </div>
        <div className="mt-2 text-[12px] leading-5 text-fg-3">年度签约 · 暂不支持在线购买</div>
      </div>

      {/* ③ 年度影豆 */}
      <div className="mt-4 rounded-sm bg-surface-3/60 p-3">
        <div className="text-[12px] text-fg-3">年度影豆</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <WxBean size={16} />
          <span className="num text-[24px] leading-none font-bold text-fg">{wan(e.beans)}</span>
          <span className="text-[12px] text-fg-2">万影豆 / 年</span>
        </div>
        <div className="mt-1.5 text-[12px] leading-5 text-fg-3">月均 {e.monthly}影豆</div>
      </div>

      {/* ④ 单独联系销售 */}
      <div className="mt-4">
        <Btn onClick={onSales} className="w-full gap-1.5">
          <Headphones size={16} />
          联系销售
        </Btn>
      </div>

      {/* ⑤ 权益 */}
      <ul className="mt-4 space-y-2.5 border-t border-line pt-4">
        {e.perks.map((k) => (
          <li key={k.text} className={`flex items-start gap-2 text-[13px] leading-5 ${k.on ? 'text-fg-2' : 'text-fg-3 opacity-60'}`}>
            {k.on ? <CheckIcon size={16} className="mt-0.5 shrink-0 text-accent" /> : <X size={16} className="mt-0.5 shrink-0 opacity-60" />}
            <span className="sr-only">{k.on ? '包含：' : '不包含：'}</span>
            <Hi k={k} />
          </li>
        ))}
      </ul>

      {/* ⑥ 充值权益：充值金额 → 得影豆（窄卡片下也不折行） */}
      <section aria-label={`${e.name}充值权益`} className="mt-4 rounded-sm bg-surface-3/60 p-3">
        <div className="text-[12px] text-fg-3">充值权益</div>
        <table className="mt-2 w-full text-[12px]">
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
                  <span className="num text-[14px] font-bold text-fg">{wan(pay)}</span> 万元
                </td>
                <td className="py-1 text-right text-fg-2">
                  <span className="num text-[14px] font-bold text-accent">{wan(get)}</span> 万
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </article>
  )
}

/** 权益文案：强调片段用主题色加粗 */
function Hi({ k }: { k: EditionPerk }) {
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
