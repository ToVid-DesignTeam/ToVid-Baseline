import { useState } from 'react'
import {
  BarChart3, Btn, CheckIcon, ChevronDown, Minus, Switch, Tag, Wand2, WxAssetLibrary,
} from '@/aurora-kit'
import TierEmblem from '@/app/TierEmblem'
import { assets, operations, paid, planTitle, tools, type BenefitValue } from './benefits'
import { PLANS, type Plan } from './data'

const sections = [
  { name: '灵感与作品资产', icon: WxAssetLibrary, rows: assets },
  { name: '创作与制作工具', icon: Wand2, rows: tools },
  { name: '提效与经营数据', icon: BarChart3, rows: operations },
]

function Access({ included }: { included: boolean }) {
  return (
    <span className={`inline-grid size-5 place-items-center rounded-full align-middle ${included ? 'bg-success/12 text-success' : 'text-fg-3'}`}>
      {included ? <CheckIcon size={16} aria-hidden /> : <Minus size={16} aria-hidden />}
      <span className="sr-only">{included ? '包含' : '不包含'}</span>
    </span>
  )
}

function Value({ value, plan }: { value: BenefitValue; plan: Plan }) {
  if (typeof value === 'boolean') return <Access included={value} />
  if (value === 'pending') return <Tag tone="warning">个人版待开发</Tag>
  if (typeof value === 'string') {
    return (
      <>
        <span className="num text-base font-semibold">{value}</span>
        {paid(plan) && <span className="ml-1.5 text-xs text-fg-2">可增购</span>}
      </>
    )
  }
  return (
    <div className="py-2">
      <div className="font-medium">含 {value.base} 席，最多 {value.max} 席</div>
      <div className="mt-1 text-xs text-fg-2">月付加购 ¥{value.price} / 席</div>
    </div>
  )
}

function columnTone(plan: Plan) {
  if (plan.tier === '创作者') return 'bg-blue/5'
  if (plan.tier === '旗舰') return 'bg-warning/5'
  return ''
}

function BenefitSection({ section, differences }: { section: typeof sections[number]; differences: boolean }) {
  const [open, setOpen] = useState(true)
  const Icon = section.icon
  // 游客始终不包含会员功能；差异仅在五个会员版本之间计算。
  const rows = section.rows.filter(row => !differences || new Set(PLANS.map(row.value)).size > 1)
  const columns = PLANS.length + (differences ? 1 : 2)
  return (
    <tbody>
      <tr>
        <th scope="rowgroup" colSpan={columns} className="bg-surface-2/80">
          <Btn
            v="ghost" aria-expanded={open} onClick={() => setOpen(!open)}
            className="h-12! w-full justify-start! gap-2.5 px-5! text-sm! text-fg! focus-visible:ring-inset"
          >
            <Icon size={20} className="text-accent" aria-hidden />
            {section.name}
            <span className="text-xs font-normal text-fg-2">{rows.length} 项</span>
            <ChevronDown size={16} className={`ml-auto text-fg-2 motion-safe:transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden />
          </Btn>
        </th>
      </tr>
      {open && rows.map(row => (
        <tr key={row.name} className="h-11 transition-colors hover:bg-surface-2/60 [&>*]:border-b [&>*]:border-line">
          <th scope="row" className="pl-5 text-left font-normal text-fg-2">{row.name}</th>
          {!differences && <td><Access included={false} /></td>}
          {PLANS.map(plan => (
            <td key={plan.tier} className={columnTone(plan)}>
              <Value value={row.value(plan)} plan={plan} />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

export default function BenefitComparison() {
  const [differences, setDifferences] = useState(false)
  const [trial, ...subscriptions] = PLANS
  return (
    <section aria-labelledby="membership-benefits" className="mx-auto mt-10 max-w-7xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div id="membership-benefits" role="heading" aria-level={3} className="text-2xl font-bold tracking-tight text-fg">会员权益对比</div>
        <div className="flex items-center gap-5 text-sm text-fg-2">
          <div aria-hidden className="flex items-center gap-1.5"><Access included />包含</div>
          <div aria-hidden className="flex items-center gap-1.5"><Access included={false} />不包含</div>
          <label className="flex cursor-pointer items-center gap-2 font-medium text-fg">
            只看版本差异
            <Switch on={differences} onChange={setDifferences} />
          </label>
        </div>
      </div>
      <div className="rounded-xl bg-surface pb-2 shadow-[var(--shadow-card)]">
        <table aria-labelledby="membership-benefits" className="w-full table-fixed border-separate border-spacing-0 text-center text-sm text-fg">
          <thead className="sticky top-14 z-10 bg-surface shadow-[var(--shadow-1)]">
            <tr>
              <th rowSpan={2} scope="col" className="w-1/5 pl-5 text-left font-semibold">功能权益</th>
              {!differences && <th scope="col" rowSpan={2} className="w-20 font-medium text-fg-2">游客</th>}
              <th scope="col" rowSpan={2} className="font-semibold">
                {planTitle(trial)}
                <div className="num mt-1 text-xs font-normal text-fg-2">7 天</div>
              </th>
              <th scope="colgroup" colSpan={2} className="pt-3 text-xs font-medium text-fg-2">个人订阅</th>
              <th scope="colgroup" colSpan={2} className="pt-3 text-xs font-medium text-fg-2">企业订阅</th>
            </tr>
            <tr>
              {subscriptions.map(plan => (
                <th key={plan.tier} scope="col" className="pt-1 pb-3">
                  <div className="flex items-center justify-center gap-1.5 font-semibold">
                    <TierEmblem tier={plan.tier} size={32} />{planTitle(plan)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {sections.map(section => <BenefitSection key={section.name} section={section} differences={differences} />)}
        </table>
      </div>
    </section>
  )
}
