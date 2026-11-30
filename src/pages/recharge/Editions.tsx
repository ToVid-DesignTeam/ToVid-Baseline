import { ArrowRight, AutoGrid, Btn, CheckIcon, Headphones, WxBean, X } from '@/aurora-kit'
import { EDITIONS, type Edition, type EditionPerk } from './data'

/**
 * 企业年度方案（团队版 · 年付下展示）：3 张只读卡片，结构与会员卡片一致并跨卡片对齐——
 * 名称 → 年费 → 年度影豆 → 联系销售 → 权益 → 充值权益。不支持在线购买，统一引导联系销售。
 */
export default function Editions({ onSales }: { onSales: (e: Edition) => void }) {
  return (
    <AutoGrid min={208} max={3} gap={16} className="pt-3">
      {EDITIONS.map((e) => (
        <EditionCard key={e.name} e={e} onSales={() => onSales(e)} />
      ))}
    </AutoGrid>
  )
}

const wan = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 1 })

function EditionCard({ e, onSales }: { e: Edition; onSales: () => void }) {
  const Icon = e.icon
  return (
    <article
      aria-label={`${e.name}（年度方案，联系销售开通）`}
      className={`relative row-span-6 grid grid-rows-subgrid gap-y-0 rounded-lg border bg-[var(--glass)] p-5 backdrop-blur-xl transition-[border-color,box-shadow] duration-300 ease-[var(--ease-ui8)] ${e.featured ? 'border-accent/70 shadow-[var(--shadow-glow)]' : 'border-line-2 hover:border-[var(--border-strong)]'}`}
    >
      {/* ① 名称 + 适用客户 */}
      <div className="flex items-center gap-3">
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
      <div className="mt-4 rounded-md bg-surface-2/60 p-3.5">
        <div className="text-[12px] text-fg-3">年度影豆</div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <WxBean size={16} />
          <span className="num text-[24px] leading-none font-bold text-fg">{wan(e.beans)}</span>
          <span className="text-[12px] text-fg-2">万影豆 / 年</span>
        </div>
        <div className="mt-1.5 text-[12px] leading-5 text-fg-3">月均 {e.monthly}影豆</div>
      </div>

      {/* ④ 联系销售 */}
      <div className="mt-5">
        <Btn onClick={onSales} className="w-full gap-1.5">
          <Headphones size={16} />
          联系销售
        </Btn>
      </div>

      {/* ⑤ 权益 */}
      <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
        {e.perks.map((k) => (
          <li key={k.text} className={`flex items-start gap-2 text-[13px] leading-5 ${k.on ? 'text-fg-2' : 'text-fg-3 opacity-60'}`}>
            {k.on ? <CheckIcon size={16} className="mt-0.5 shrink-0 text-accent" /> : <X size={16} className="mt-0.5 shrink-0 opacity-60" />}
            <span className="sr-only">{k.on ? '包含：' : '不包含：'}</span>
            <Hi k={k} />
          </li>
        ))}
      </ul>

      {/* ⑥ 充值权益：充值金额 → 得影豆 */}
      <section aria-label={`${e.name}充值权益`} className="mt-5 rounded-md bg-surface-2/60 p-3.5">
        <div className="text-[12px] text-fg-3">充值权益</div>
        <ul className="mt-2.5 space-y-2">
          {e.bonus.map(([pay, get]) => (
            <li key={pay} className="flex items-center justify-between gap-2 rounded-sm bg-surface-3/60 px-3 py-2 text-[12px] text-fg-3">
              <span>
                充值 <span className="num text-[14px] font-bold text-fg">{wan(pay)} 万</span> 元
              </span>
              <ArrowRight size={16} className="shrink-0 text-fg-3" />
              <span>
                得 <span className="num text-[14px] font-bold text-accent">{wan(get)} 万</span> 影豆
              </span>
            </li>
          ))}
        </ul>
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
