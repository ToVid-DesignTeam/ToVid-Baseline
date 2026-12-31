import { useState } from 'react'
import {
  Btn, ChevronDown, ChevronRight, Crown, Drawer, Gift, IconBtn, Info, Lock, ModalBody,
  Panel, Plus, Tag, TitleHead, Wallet, cols, useCompact,
} from '@/aurora-kit'
import TierEmblem from '@/app/TierEmblem'
import { tierName } from '@/app/VersionTag'
import { beansLeft, type Beans } from '@/app/beans'
import { goRecharge } from '@/app/recharge'
import { ymd } from '@/app/user'
import beanArt from '@/pages/recharge/assets/bean-599.webp'
import { buckets, formatBeans as num, sources, type Batch, type MembershipPlan } from './beanPlan'
import { SectionHead, fmtTime } from './parts'

const icons = {
  gift: { Icon: Gift, tone: 'bg-pink/10 text-pink' },
  member: { Icon: Crown, tone: 'bg-accent-soft text-accent' },
  recharge: { Icon: Wallet, tone: 'bg-warning/10 text-warning' },
  frozen: { Icon: Lock, tone: 'bg-blue/10 text-blue' },
}

function BalanceIcon({ kind }: { kind: keyof typeof icons }) {
  const { Icon, tone } = icons[kind]
  return <span className={`grid size-7 shrink-0 place-items-center rounded-sm ${tone}`}><Icon size={16} /></span>
}

type OverviewProps = {
  beans: Beans
  plan: MembershipPlan
  batches: Batch[]
  onFrozen: () => void
}

function expiryHint(lots: Batch[]) {
  const first = lots[0]
  if (!first) return '暂无余额'
  if (!first.until) return '有效期待确认'
  if (lots.length > 1) return `${num(first.left)} 于 ${ymd(first.until)} 到期`
  return first.bucket === 'member' ? `${fmtTime(first.until)} 清零` : `${ymd(first.until)} 到期`
}

export default function BeanOverview({ beans, plan, batches, onFrozen }: OverviewProps) {
  const compact = useCompact()
  const [open, setOpen] = useState(false)
  const { frozen } = plan
  return (
    <div style={cols(24, 24, compact)} aria-label="影豆总览">
      <Panel pad={false} className="col-span-8 relative isolate overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-br from-accent/5 via-accent/10 to-violet/20">
          <span className="absolute -right-6 -top-10 size-48 rounded-full bg-accent/15 blur-3xl" />
          <span className="absolute right-[10%] bottom-[18%] h-4 w-1/5 rounded-full bg-violet/30 blur-md" />
          <img src={beanArt} alt="" className="absolute top-1/2 left-[55%] w-[32%] max-w-40 -translate-x-1/2 -translate-y-1/2 -rotate-12 opacity-70" />
        </div>
        <div className={`flex min-h-40 flex-col justify-center gap-3 py-5 ${compact ? 'px-5' : 'px-7'}`}>
          <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-transparent from-30% via-surface/65 via-70% to-surface/75" />
          <span className="text-sm font-semibold text-fg-2">当前可用影豆</span>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <strong className="num text-5xl leading-none font-bold text-fg">{num(beansLeft(beans))}</strong>
            <Btn s="md" className="min-w-24 gap-1.5! text-sm! shadow-[var(--shadow-glow)]" onClick={() => goRecharge('beans')}><Plus size={20} />充值</Btn>
          </div>
          <div className="flex items-center gap-2 text-xs text-fg-2">
            <span className="inline-flex items-center gap-1 font-semibold text-fg"><TierEmblem tier={plan.tier} />{tierName(plan.tier)}</span>
            <span className="h-3 w-px bg-line-2" />
            <span>有效至 <span className="num">{plan.expire}</span></span>
          </div>
        </div>
      </Panel>

      <Panel pad={false} className="col-span-16">
        <div className={`${compact ? 'px-5' : 'px-7'} py-4`}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <strong className="text-base text-fg">余额构成</strong>
              <span className="text-xs text-fg-3">按赠送、会员、充值顺序扣除，同类优先扣除最早到期的影豆</span>
            </div>
            <Btn s="sm" v="ghost" className="-mr-2 gap-1! px-2! text-accent!" onClick={() => setOpen(true)}>
              有效期明细 <ChevronRight size={16} />
            </Btn>
          </div>
          <div style={cols(frozen ? 4 : 3, frozen ? 4 : 3, compact)}>
            {buckets.map((key) => (
              <div key={key} className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-fg-2">
                  <BalanceIcon kind={key} />{sources[key]}影豆
                </div>
                <div className="num mt-1 text-2xl font-bold leading-7 text-fg">{num(beans[key])}</div>
                <div className="num mt-1 text-xs text-fg-3">{expiryHint(batches.filter((b) => b.bucket === key))}</div>
              </div>
            ))}
            {frozen && (
              <div className={`border-l border-line ${compact ? 'pl-4' : 'pl-7'}`}>
                <Btn s="sm" v="ghost" aria-label="查看冻结权益" className="group -mx-1 h-7! gap-2! px-1! text-sm! font-medium!" onClick={onFrozen}>
                  <BalanceIcon kind="frozen" />已冻结<ChevronRight size={16} className="-ml-1 transition-transform group-hover:translate-x-0.5" />
                </Btn>
                <div className="num mt-1 text-2xl font-bold leading-7 text-fg">{num(frozen.balance)}</div>
                <div className="mt-1 text-xs text-fg-3">不计入可用余额</div>
              </div>
            )}
          </div>
        </div>
      </Panel>

      <Drawer open={open} onClose={() => setOpen(false)} side="right" width={520} label="有效期明细">
        <TitleHead title="有效期明细" right={<IconBtn n="x" label="关闭" onClick={() => setOpen(false)} />} />
        <ModalBody>
          <div className="rounded-md bg-accent-soft p-4">
            <div className="flex items-center justify-between text-sm font-semibold">当前可用影豆<strong className="num text-2xl">{num(beansLeft(beans))}</strong></div>
            <p className="mt-1 text-xs leading-5 text-fg-2">依次扣除赠送、会员、充值影豆。同一来源内，先扣最早到期的批次。</p>
          </div>
          {buckets.map((key) => {
            const lots = batches.filter((b) => b.bucket === key)
            return (
              <section key={key} className="mt-6" aria-label={`${sources[key]}影豆`}>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <BalanceIcon kind={key} />{sources[key]}影豆
                  <span className="ml-auto num text-base">{num(beans[key])}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-fg-2">{key === 'member'
                  ? plan.once ? '体验影豆一次性发放，有效期 7 天。' : '从购买日起按月发放，下个账单日 00:00 清零，不结转。'
                  : key === 'recharge' ? '每笔自充值日起有效一年，不受会员升级、冻结或恢复影响。' : '按各次赠送活动的有效期使用。'}</p>
                <div className="mt-2 divide-y divide-line rounded-md bg-surface-2 px-4">
                  {lots.map((lot, i) => (
                    <div key={i} className="py-3 text-sm">
                      <div className="flex justify-between gap-3">
                        <span>{lot.name}</span><span className="num font-semibold">剩余 {num(lot.left)}</span>
                      </div>
                      <div className="num mt-1 flex flex-wrap justify-between gap-1 text-xs text-fg-2">
                        <span>{ymd(lot.at)} 到账</span>
                        <span>{lot.until ? `${key === 'recharge' ? ymd(lot.until) : fmtTime(lot.until)} 到期` : '有效期待确认'}</span>
                      </div>
                    </div>
                  ))}
                  {!lots.length && <p className="py-3 text-xs text-fg-3">暂无可用影豆</p>}
                </div>
              </section>
            )
          })}
          {frozen && (
            <div className="mt-6 flex gap-2 rounded-md bg-blue/10 p-4 text-sm leading-6 text-fg-2">
              <Lock size={16} className="mt-1 shrink-0 text-blue" />
              <p>{tierName(frozen.tier)}的 {num(frozen.balance)} 会员影豆已冻结，不计入当前余额。恢复后仍可使用 {frozen.days} 天。</p>
            </div>
          )}
        </ModalBody>
      </Drawer>
    </div>
  )
}

type ScheduleProps = {
  plan: MembershipPlan
  expanded: 'current' | 'frozen' | null
  onExpand: (value: ScheduleProps['expanded']) => void
}

export function BeanSchedule({ plan, expanded, onExpand }: ScheduleProps) {
  const compact = useCompact()
  const { periods, future, frozen, current, amount, once } = plan
  const issued = periods.length - future.length
  const next = future[0]
  return (
    <Panel pad={false}>
      <div className={`${compact ? 'px-5 pb-5' : 'px-6 pb-6'} pt-3`}>
        <SectionHead title="发放安排" right={<span className="flex items-center gap-1.5 text-xs text-fg-3"><Info size={16} />未发放期数仅作预告，未发放和冻结的影豆不计入可用余额</span>} />
        <div className="mt-2 space-y-3">
          {(['current', 'frozen'] as const).map((id) => {
            const old = id === 'frozen' ? frozen : undefined
            if (id === 'frozen' && !old) return null
            const tier = old?.tier ?? plan.tier
            const open = expanded === id
            const pending = old?.pending ?? future.length
            const quota = old?.amount ?? amount
            // 演示快照：旧套餐发完首期后冻结，旗舰版年付示例另有每月活动赠豆。
            const delivered = old ? 1 : issued
            const total = delivered + pending
            const monthlyGift = !old && tier === '旗舰' && total === 12 ? 5000 : 0
            const status = old ? '后续发放已暂停' : next ? (current ? '发放中' : '待发放') : current ? '已全部发放' : '已结束'
            const beanValue = (value: number, tone: string) => (
              <span className={`num inline-flex items-center gap-1 font-bold ${tone}`}>
                <img src={beanArt} alt="" className="size-4 object-contain" />
                {num(value)}<span className="sr-only">影豆</span>
              </span>
            )
            const fields = [
              { label: once ? '一次性发放' : '每月会员豆', value: beanValue(quota, 'text-accent'), note: once ? '有效期 7 天' : '本期有效，不累积' },
              { label: '总期数', value: `${total} 期`, note: '本周期应发' },
              { label: '已发放期数/影豆', value: `${delivered} 期`, note: beanValue(delivered * quota, 'text-success') },
              { label: '未发放期数/影豆', value: `${pending} 期`, note: beanValue(pending * quota, pending ? 'text-warning' : 'text-fg-3') },
              {
                label: '下一期',
                value: old ? '恢复后继续发' : next ? ymd(next.at) : '无后续发放',
                note: old ? `${tierName(plan.tier)}结束后恢复` : next ? '按账单日发放' : current ? `${ymd(current.until)} 清零` : '本周期已结束',
              },
            ]
            return (
              <section key={id} aria-label={tierName(tier)} className="rounded-md bg-surface-2 px-3 pt-2 pb-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Tag tone={old ? 'neutral' : current ? 'accent' : 'neutral'}>{old ? '冻结' : current ? '当前' : next ? '待生效' : '已结束'}</Tag>
                  <strong className="flex items-center gap-1 text-sm text-fg"><TierEmblem tier={tier} />{tierName(tier)}</strong>
                  <span className={`ml-auto text-xs ${old || !next ? 'text-fg-3' : 'text-accent'}`}>{status}</span>
                  <Btn s="sm" v="ghost" className="-mr-2 gap-1! px-2! text-accent!" aria-expanded={open} aria-label={`${open ? '收起' : '展开'}${tierName(tier)}发放安排`} onClick={() => onExpand(open ? null : id)}>
                    {open ? '收起明细' : '展开明细'}<ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                  </Btn>
                </div>
                <dl className="gap-2!" style={cols(5, 5, compact)}>
                  {fields.map(({ label, value, note }) => (
                    <div key={label} className="min-w-0 rounded-sm bg-surface p-3">
                      <dt className="text-xs text-fg-3">{label}</dt>
                      <dd className="mt-1">
                        <div className="num flex items-center text-base leading-6 font-bold text-fg">{value}</div>
                        <div className="mt-1 flex items-center text-xs leading-5 text-fg-2">{note}</div>
                      </dd>
                    </div>
                  ))}
                </dl>
                {old ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-fg-2">
                    <Tag tone="blue">冻结影豆</Tag>
                    <strong className="num text-sm text-fg">{num(old.balance)}</strong>
                    <span>已到账的冻结影豆，恢复后还可用 {old.days} 天</span>
                    {old.tier === '团队' && <span>· 当天 1,000</span>}
                  </div>
                ) : !once && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-fg-2">
                    <Tag tone="pink">活动赠豆</Tag>
                    {monthlyGift ? (
                      <>
                        <span>每月 {num(monthlyGift)} · 共 {total} 期 · 已发 {delivered} 期 · 未发 {pending} 期</span>
                        <span className="ml-auto">{next ? `下一期 ${ymd(next.at)}` : '已全部发放'}</span>
                      </>
                    ) : '本周期暂无活动赠豆安排'}
                  </div>
                )}
                {open && (
                  <div className="anim-fade-down mt-3 rounded-sm bg-surface px-4 py-3 text-sm leading-6 text-fg-2">
                    {old ? (
                      <>
                        <p>升级至{tierName(plan.tier)}后，{tierName(old.tier)}原有权益被冻结。已到账的 {num(old.balance)} 影豆暂停计时，恢复后继续使用剩余 {old.days} 天。</p>
                        <p>剩余 {old.pending} 期将在恢复后按月发放，每期 {num(old.amount)} 影豆。单独充值的影豆仍按原有效期使用。</p>
                      </>
                    ) : (
                      <>
                        <p>{once ? '开通时一次性发放，有效期 7 天。' : '会员影豆按购买日逐月发放，每期未用完的影豆在下一账单日 00:00 清零。'}</p>
                        <div className="scroll-hover mt-3 max-h-56 divide-y divide-line overflow-y-auto">
                          {periods.map((p) => (
                            <div key={p.at} className="flex items-center gap-4 py-2">
                              <span className="w-20">第 {p.number} 期</span>
                              <span className="num flex-1">{ymd(p.at)} 发放</span>
                              <span className="num flex-1">{fmtTime(p.until)} 清零</span>
                              <strong className="num flex-1 text-fg">{num(amount)} 影豆</strong>
                              <Tag tone={p === current ? 'accent' : 'neutral'}>{p === current ? '本期已发' : future.includes(p) ? '待发放' : '已发放'}</Tag>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </div>
    </Panel>
  )
}
