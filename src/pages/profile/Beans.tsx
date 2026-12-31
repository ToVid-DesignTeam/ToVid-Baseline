import { Fragment, useMemo, useRef, useState } from 'react'
import {
  Btn, ChevronRight, Copy, DateRangePicker, Dropdown, Gift, Hourglass, ListFilter, Panel,
  RotateCcw, Tag, Wallet, WxBatchReplicate, WxBean, WxDreamFactory, WxHitBreakdown, WxSliceFission,
  WxVideoGen, dayNo, lastDays, useCompact, type DateRange,
} from '@/aurora-kit'
import { beansLeft, initialBeans, useBeanChanges, useBeans } from '@/app/beans'
import { useUser, ymd } from '@/app/user'
import { tierName } from '@/app/VersionTag'
import { Seg } from '@/pages/ad-compass/parts'
import InlineSearch from '@/pages/assets/InlineSearch'
import BeanOverview, { BeanSchedule } from './BeanOverview'
import { availableBatches, buckets, formatBeans as num, giftReward, hoursAgo as h, membershipPlan, recharges, sources, type MembershipPlan } from './beanPlan'
import { DataTable, StatusText, copyText, fmtTime, type Col, type StatusTone } from './parts'

export type Source = '赠送' | '会员' | '充值' | '退回'
const SOURCE_TONE: Record<Source, 'pink' | 'violet' | 'warning' | 'blue'> = { 赠送: 'pink', 会员: 'violet', 充值: 'warning', 退回: 'blue' }
export type Status = '已扣除' | '预扣中' | '已退回' | '已到账' | '已完成' | '已过期'
const STATUS_TONE: Record<Status, StatusTone> = { 已扣除: 'success', 预扣中: 'warning', 已退回: 'muted', 已到账: 'success', 已完成: 'success', 已过期: 'muted' }

export type Entry = {
  id: string
  dir: 'spend' | 'gain'
  biz: string
  detail: string
  status: Status
  at: number
  amount: number
  source: Source[]
  refund?: boolean
  until?: number
  children?: { name: string; amount: number }[]
  snapshot: number
}

const RAW: Omit<Entry, 'id' | 'snapshot'>[] = [
  { dir: 'spend', biz: '视频生成', detail: '夏日防晒喷雾种草口播 · 15s', status: '预扣中', at: h(0.3), amount: 120, source: ['赠送'] },
  { dir: 'spend', biz: '视频拆解', detail: '竞品爆款拆解：保温杯开箱测评', status: '预扣中', at: h(0.4), amount: 40, source: ['赠送'] },
  { dir: 'spend', biz: '批量复刻', detail: '春季上新 · 连衣裙种草（4 条）', status: '已扣除', at: h(5), amount: 320, source: ['赠送'], children: [{ name: '复刻视频 1 · 9:16', amount: 80 }, { name: '复刻视频 2 · 9:16', amount: 80 }, { name: '复刻视频 3 · 1:1', amount: 80 }, { name: '复刻视频 4 · 16:9', amount: 80 }] },
  { dir: 'gain', biz: '任务失败退回', detail: '萌宠用品中秋节营销短片', status: '已到账', at: h(1.5), amount: 120, source: ['赠送'], refund: true },
  { dir: 'spend', biz: '视频生成', detail: '萌宠用品中秋节营销短片', status: '已退回', at: h(1.6), amount: 120, source: ['赠送'] },
  { dir: 'gain', biz: '活动赠送', detail: giftReward.name, status: '已到账', at: giftReward.at, amount: giftReward.amount, source: ['赠送'], until: giftReward.until },
  { dir: 'spend', biz: '影豆过期', detail: '活动赠送影豆到期清零', status: '已过期', at: h(12), amount: 200, source: ['赠送'] },
  { dir: 'spend', biz: '一键梦工厂', detail: '护肤精华 · 全流程成片', status: '已扣除', at: h(28), amount: 600, source: ['会员'] },
  { dir: 'spend', biz: '切片裂变', detail: '直播切片 · 5 月大促回放（3 条）', status: '已扣除', at: h(30), amount: 180, source: ['会员'], children: [{ name: '切片 1 · 开场福利', amount: 60 }, { name: '切片 2 · 产品讲解', amount: 60 }, { name: '切片 3 · 限时秒杀', amount: 60 }] },
  { dir: 'gain', biz: '活动赠送', detail: '新人创作挑战 · 完成奖励', status: '已到账', at: h(50), amount: 200, source: ['赠送'] },
  { dir: 'spend', biz: '数字人', detail: '数字人口播：瑜伽私教课推广', status: '已扣除', at: h(70), amount: 80, source: ['会员'] },
  { dir: 'spend', biz: '视频拆解', detail: '拆解：数码测评开箱节奏分析', status: '已扣除', at: h(96), amount: 40, source: ['会员'] },
  { dir: 'spend', biz: '爆款复刻', detail: '复刻：英伦风穿搭改造挑战', status: '已扣除', at: h(100), amount: 160, source: ['会员'] },
  { dir: 'spend', biz: '高清修复', detail: '产品展示视频 · 1080P → 4K', status: '已扣除', at: h(140), amount: 60, source: ['会员'] },
  ...recharges.map(({ name, at, amount, until }): Omit<Entry, 'id' | 'snapshot'> => ({ dir: 'gain', biz: '影豆充值', detail: name, status: '已到账', at, amount, until, source: ['充值'] })),
  { dir: 'spend', biz: '视频生成', detail: '二次元游戏新角色 PV · 30s', status: '已扣除', at: h(200), amount: 200, source: ['会员'] },
  { dir: 'spend', biz: '视频去水印', detail: '品牌宣传片素材 · 3 段', status: '已扣除', at: h(260), amount: 30, source: ['会员'] },
  { dir: 'spend', biz: '一键梦工厂', detail: '咖啡新品 · 门店引流短片', status: '已扣除', at: h(320), amount: 600, source: ['会员', '充值'] },
  { dir: 'spend', biz: '批量复刻', detail: '运动鞋测评 · 多平台分发（2 条）', status: '已扣除', at: h(420), amount: 160, source: ['充值'], children: [{ name: '复刻视频 1 · 9:16', amount: 80 }, { name: '复刻视频 2 · 3:4', amount: 80 }] },
  { dir: 'spend', biz: '视频拆解', detail: '拆解：美食探店爆款开头', status: '已扣除', at: h(500), amount: 40, source: ['充值'] },
  { dir: 'spend', biz: '数字人', detail: '数字人播报：门店开业公告', status: '已扣除', at: h(700), amount: 80, source: ['充值'] },
  { dir: 'gain', biz: '活动赠送', detail: '邀请好友注册奖励', status: '已到账', at: h(800), amount: 500, source: ['赠送'] },
]

/** 按时间倒序，从当前余额倒推每笔记录后的余额快照；idOf 生成业务编号 */
export function buildLedger(raw: Omit<Entry, 'id' | 'snapshot'>[], balance: number, idOf: (e: Omit<Entry, 'id' | 'snapshot'>, i: number) => string): Entry[] {
  let bal = balance
  return [...raw]
    .sort((a, b) => b.at - a.at)
    .map((e, i) => {
      const row = { ...e, id: idOf(e, i), snapshot: bal }
      bal += e.dir === 'spend' ? e.amount : -e.amount
      return row
    })
}
function personalLedger(plan: MembershipPlan, changes: ReturnType<typeof useBeanChanges>) {
  const records = [...RAW]
  if (plan.current) {
    records.push({
      dir: 'gain', biz: '会员发放', detail: `${tierName(plan.tier)} · 第 ${plan.current.number} 期权益`,
      status: '已到账', at: plan.current.at, amount: plan.amount, source: ['会员'], until: plan.current.until,
    })
  }
  const history = buildLedger(records, beansLeft(initialBeans), (e, i) => `BN${String(new Date(e.at).getFullYear()).slice(2)}${880412 - i * 137}`)
  const activity = changes.map(({ at, before, after }, i): Entry => {
    const amount = beansLeft(after) - beansLeft(before)
    const source = buckets.filter((k) => before[k] !== after[k]).map((k) => sources[k])
    return {
      id: `BN${at}-${changes.length - i}`, at, amount: Math.abs(amount), snapshot: beansLeft(after), source,
      dir: amount > 0 ? 'gain' : 'spend', status: amount > 0 ? '已到账' : '已扣除',
      biz: amount > 0 ? '影豆发放' : '创作消耗', detail: source.map((s) => `${s}影豆`).join('、'),
    }
  })
  return [...activity, ...history]
}

const DIRS = [
  { k: 'spend', name: '消耗' },
  { k: 'gain', name: '获取' },
] as const

const Beans = ({ n, sign, tone = '' }: { n: number; sign?: string; tone?: string }) => (
  <span className={`inline-flex items-center gap-1 ${tone}`}>
    <WxBean size={16} />
    <span className="num">
      {sign}
      {n.toLocaleString()}
    </span>
  </span>
)

/** 个人影豆账户与团队共用的明细表分开渲染，团队页保留原有视图。 */
export default function BeansSection() {
  const beans = useBeans()
  const changes = useBeanChanges()
  const user = useUser()
  const plan = useMemo(() => membershipPlan(user), [user])
  const batches = useMemo(() => availableBatches(plan, changes), [plan, changes])
  const ledger = useMemo(() => personalLedger(plan, changes), [plan, changes])
  const schedule = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState<'current' | 'frozen' | null>(null)
  const showFrozen = () => {
    setExpanded('frozen')
    requestAnimationFrame(() => {
      schedule.current?.focus({ preventScroll: true })
      schedule.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }
  return (
    <>
      <BeanOverview beans={beans} plan={plan} batches={batches} onFrozen={showFrozen} />
      <AccountLedger ledger={ledger} />
      <div ref={schedule} tabIndex={-1} className="scroll-mt-24 outline-none">
        <BeanSchedule plan={plan} expanded={expanded} onExpand={setExpanded} />
      </div>
    </>
  )
}

const TYPES = ['全部', '消耗', '获取', '退回', '过期'].map((name) => ({ k: name, name }))
const SOURCE_OPTIONS = ['全部来源', ...Object.values(sources)]
const kindOf = (e: Entry) => e.status === '已过期' ? '过期' : e.refund ? '退回' : e.dir === 'gain' ? '获取' : '消耗'

function Business({ row }: { row: Entry }) {
  const Icon = {
    视频拆解: WxHitBreakdown, 批量复刻: WxBatchReplicate, 切片裂变: WxSliceFission, 一键梦工厂: WxDreamFactory,
    任务失败退回: RotateCcw, 影豆过期: Hourglass, 活动赠送: Gift, 会员发放: Gift, 影豆充值: Wallet,
  }[row.biz] ?? WxVideoGen
  const tone = row.dir === 'gain' ? 'bg-success/10 text-success' : row.status === '已过期' ? 'bg-surface-2 text-fg-3' : 'bg-accent-soft text-accent'
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={`grid size-9 shrink-0 place-items-center rounded-sm ${tone}`}><Icon size={20} /></span>
      <div className="min-w-0">
        <div className="font-medium text-fg">{row.biz}</div>
        <div className="mt-0.5 truncate text-xs text-fg-3" title={row.detail}>{row.detail}</div>
      </div>
    </div>
  )
}

function AccountLedger({ ledger }: { ledger: Entry[] }) {
  const compact = useCompact()
  const [type, setType] = useState('全部')
  const [source, setSource] = useState(SOURCE_OPTIONS[0])
  const [range, setRange] = useState(() => lastDays(30))
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const keyword = query.trim().toLowerCase()
  const period = ledger.filter((r) => {
    const day = dayNo(new Date(r.at))
    return day >= range.from && day <= range.to
  })
  const rows = period.filter((r) => (type === '全部' || kindOf(r) === type)
    && (source === SOURCE_OPTIONS[0] || r.source.some((s) => s === source))
    && (!keyword || [r.biz, r.detail, r.id, ...(r.children?.map((c) => c.name) ?? [])].some((s) => s.toLowerCase().includes(keyword))))
  // 汇总跟随日期范围，原扣款和对应的退回相抵，避免重复计算。
  const sum = (kind: string) => period.reduce((n, r) => n + (kindOf(r) === kind && r.status !== '已退回' ? r.amount : 0), 0)
  const gain = sum('获取')
  const spend = sum('消耗')
  const expired = sum('过期')
  const net = period.reduce((n, r) => n + (r.dir === 'gain' ? r.amount : -r.amount), 0)
  const summary: [string, number][] = [['获取', gain], ['消耗', -spend], ['过期', -expired], ['净变化', net]]
  const cols: Col<Entry>[] = [
    { key: 'biz', title: '业务明细', className: 'max-w-72', cell: (r) => <Business row={r} /> },
    { key: 'type', title: '交易类型', cell: (r) => <span className="text-fg-2">{kindOf(r)}</span> },
    { key: 'source', title: '影豆来源', cell: (r) => <span className="flex gap-1">{r.source.map((s) => <Tag key={s} tone={SOURCE_TONE[s]}>{s}</Tag>)}</span> },
    { key: 'status', title: '状态', cell: (r) => (
      <StatusText tone={STATUS_TONE[r.status]} icon={<span className="size-2 rounded-full bg-current" />}>{r.status}</StatusText>
    ) },
    { key: 'time', title: '时间', cell: (r) => <span className="num text-fg-2">{fmtTime(r.at)}</span> },
    { key: 'amount', title: '影豆变动', align: 'right', cell: (r) => (
      <span className={`num text-base font-bold ${r.dir === 'gain' ? 'text-success' : r.status === '已退回' ? 'text-fg-3 line-through' : 'text-fg'}`}>
        {r.dir === 'gain' ? '+' : '−'}{num(r.amount)}
      </span>
    ) },
    { key: 'snapshot', title: '变动后余额', align: 'right', cell: (r) => <span className="num text-sm text-fg-2">{num(r.snapshot)}</span> },
    { key: 'expand', title: <span className="sr-only">详情</span>, className: 'w-14 pl-0!', cell: (r) => (
      <Btn s="sm" v="ghost" className="w-8 px-0!" aria-expanded={openId === r.id} aria-label={`${openId === r.id ? '收起' : '展开'}${r.biz}详情`}
        onClick={() => setOpenId(openId === r.id ? null : r.id)}>
        <ChevronRight size={16} className={`transition-transform ${openId === r.id ? 'rotate-90' : ''}`} />
      </Btn>
    ) },
  ]
  return (
    <Panel pad={false}>
      <div className={`space-y-3 pt-4 pb-4 ${compact ? 'px-5' : 'px-6'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-5">
            <strong className="text-base text-fg">影豆收支明细</strong>
            <span className="h-4 w-px bg-line-2" />
            <div aria-label="所选日期收支汇总" className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              {summary.map(([label, amount]) => (
                <span key={label} className="inline-flex items-baseline gap-2 text-xs text-fg-2">
                  {label}
                  <strong className={`num text-base ${amount > 0 ? 'text-success' : 'text-fg'}`}>
                    {amount > 0 ? '+' : amount < 0 ? '−' : ''}{num(Math.abs(amount))}
                  </strong>
                </span>
              ))}
            </div>
          </div>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Seg label="交易类型" options={TYPES} value={type} onChange={setType} />
          <div className="flex items-center gap-2">
            <InlineSearch size="md" value={query} onChange={setQuery} placeholder="搜索业务名称、内容或编号" />
            <Dropdown icon={<ListFilter size={16} />} label="影豆来源" options={SOURCE_OPTIONS} value={source} onChange={setSource} />
          </div>
        </div>
      </div>
      <div className="[&>section]:rounded-t-none [&>section]:shadow-none">
        <DataTable
          key={`${type}-${source}-${range.from}-${range.to}-${keyword}`} rows={rows} cols={cols} min={960} per={5}
          empty={
            <div className="flex flex-col items-center gap-3">
              <span>没有符合条件的影豆记录</span>
              <Btn s="sm" v="secondary" onClick={() => {
                setType('全部')
                setRange(lastDays(30))
                setQuery('')
                setSource(SOURCE_OPTIONS[0])
              }}>重置筛选</Btn>
            </div>
          }
          after={(r) => r.id === openId && (
            <tr>
              <td colSpan={cols.length} className="bg-surface-2/60 px-6 py-3 text-xs text-fg-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>{r.detail}</span>
                  <Btn s="sm" v="ghost" onClick={() => copyText(r.id, '业务编号')} title="复制业务编号">
                    业务编号 <span className="num">{r.id}</span><Copy size={16} />
                  </Btn>
                  {r.status === '预扣中' && <span>任务完成后确认扣除，失败后退回。</span>}
                  {r.status === '已退回' && <span>任务失败，影豆已退回原账户。</span>}
                  {r.until && <span>到期时间：<span className="num">{r.source.includes('充值') ? ymd(r.until) : fmtTime(r.until)}</span></span>}
                </div>
                {r.children?.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-6 border-t border-line py-2">
                    <span className="num">{r.id}-{i + 1}</span>{c.name}<span className="num ml-auto font-semibold">−{num(c.amount)}</span>
                  </div>
                ))}
              </td>
            </tr>
          )}
        />
      </div>
    </Panel>
  )
}

/** 团队影豆明细：消耗 / 获取切换 + 日期范围筛选；批量任务可展开查看子任务消耗 */
export function Ledger({ ledger }: { ledger: Entry[] }) {
  const [dir, setDir] = useState<'spend' | 'gain'>('spend')
  const [range, setRange] = useState<DateRange>(lastDays(30))
  const [open, setOpen] = useState<Set<string>>(new Set())
  const rows = useMemo(
    () =>
      ledger.filter((e) => {
        const d = dayNo(new Date(e.at))
        return e.dir === dir && d >= range.from && d <= range.to
      }),
    [ledger, dir, range],
  )
  const sum = rows.filter((e) => e.status !== '已退回').reduce((n, e) => n + e.amount, 0)
  const toggle = (id: string) =>
    setOpen((s) => {
      const x = new Set(s)
      x.has(id) ? x.delete(id) : x.add(id)
      return x
    })

  const spend = dir === 'spend'
  const cols: Col<Entry>[] = [
    ...(spend
      ? [
          {
            key: 'x',
            title: <span className="sr-only">展开</span>,
            className: 'w-12 !pr-0',
            cell: (r: Entry) =>
              r.children && (
                <button type="button" onClick={() => toggle(r.id)} aria-expanded={open.has(r.id)} aria-label={`${open.has(r.id) ? '收起' : '展开'}子任务`} className="grid size-7 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
                  <ChevronRight size={16} className={`transition-transform duration-200 ${open.has(r.id) ? 'rotate-90' : ''}`} />
                </button>
              ),
          },
        ]
      : []),
    { key: 'id', title: '业务编号', cell: (r) => <span className="num text-fg-2">{r.id}</span> },
    {
      key: 'biz',
      title: spend ? '业务' : '来源',
      className: 'max-w-[280px]',
      cell: (r) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-medium">{r.biz}</span>
            {r.children && <span className="num shrink-0 text-[12px] text-fg-3">×{r.children.length}</span>}
          </div>
          <div className="mt-0.5 truncate text-[12px] text-fg-3" title={r.detail}>
            {r.detail}
          </div>
        </div>
      ),
    },
    { key: 'status', title: '状态', cell: (r) => <StatusText tone={STATUS_TONE[r.status]}>{r.status}</StatusText> },
    { key: 'at', title: '时间', cell: (r) => <span className="num text-fg-2">{fmtTime(r.at)}</span> },
    {
      key: 'src',
      title: spend ? '扣除来源' : '入账类型',
      cell: (r) => (
        <span className="flex gap-1">
          {r.source.map((s) => (
            <Tag key={s} tone={SOURCE_TONE[s]}>
              {s}
            </Tag>
          ))}
        </span>
      ),
    },
    { key: 'amount', title: spend ? '消耗影豆' : '获得影豆', align: 'right', cell: (r) => <Beans n={r.amount} sign={spend ? '−' : '+'} tone={spend ? (r.status === '已退回' ? 'text-fg-3 line-through' : 'font-semibold') : 'font-semibold text-success'} /> },
    { key: 'snap', title: '余额快照', align: 'right', cell: (r) => <Beans n={r.snapshot} tone="text-fg-2" /> },
  ]

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Seg label="记录类型" options={DIRS} value={dir} onChange={(v) => (setDir(v), setOpen(new Set()))} />
          <span className="text-[12px] text-fg-3">
            共 <span className="num text-fg-2">{rows.length}</span> 笔 · {spend ? '消耗' : '获得'} <span className="num text-fg-2">{sum.toLocaleString()}</span> 影豆
          </span>
        </div>
        <DateRangePicker value={range} onChange={setRange} />
      </div>
      <DataTable
        key={`${dir}-${range.from}-${range.to}`}
        cols={cols}
        rows={rows}
        min={spend ? 980 : 920}
        empty="所选日期范围内暂无记录"
        after={(r) =>
          r.children &&
          open.has(r.id) && (
            <Fragment>
              {r.children.map((c, i) => (
                <tr key={c.name} className="h-11 text-[12px] text-fg-2">
                  <td className="bg-surface-2" />
                  <td className="num bg-surface-2 px-4 text-fg-3">
                    {r.id}-{i + 1}
                  </td>
                  <td className="truncate bg-surface-2 px-4" colSpan={4}>
                    {c.name}
                  </td>
                  <td className="bg-surface-2 px-4 text-right">
                    <Beans n={c.amount} sign="−" />
                  </td>
                  <td className="bg-surface-2 px-4 text-right text-fg-3">—</td>
                </tr>
              ))}
            </Fragment>
          )
        }
      />
    </>
  )
}
