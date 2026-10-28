import { Fragment, useMemo, useState } from 'react'
import { ChevronRight, DateRangePicker, Tag, WxBean, dayNo, lastDays, type DateRange } from '@/aurora-kit'
import { beansLeft } from '@/app/beans'
import { Seg } from '@/pages/ad-compass/parts'
import { BeansCard, DataTable, StatusText, fmtTime, type Col, type StatusTone } from './parts'

export type Source = '赠送' | '会员' | '充值' | '退回'
const SOURCE_TONE: Record<Source, 'pink' | 'violet' | 'warning' | 'blue'> = { 赠送: 'pink', 会员: 'violet', 充值: 'warning', 退回: 'blue' }
export type Status = '已扣除' | '预扣中' | '已退回' | '已到账' | '已完成'
const STATUS_TONE: Record<Status, StatusTone> = { 已扣除: 'success', 预扣中: 'warning', 已退回: 'muted', 已到账: 'success', 已完成: 'success' }

export type Entry = { id: string; dir: 'spend' | 'gain'; biz: string; detail: string; status: Status; at: number; amount: number; source: Source[]; children?: { name: string; amount: number }[]; snapshot: number }

const h = (n: number) => Date.now() - n * 3600_000
const RAW: Omit<Entry, 'id' | 'snapshot'>[] = [
  { dir: 'spend', biz: '视频生成', detail: '夏日防晒喷雾种草口播 · 15s', status: '预扣中', at: h(0.3), amount: 120, source: ['赠送'] },
  { dir: 'spend', biz: '视频拆解', detail: '竞品爆款拆解：保温杯开箱测评', status: '预扣中', at: h(0.4), amount: 40, source: ['赠送'] },
  { dir: 'spend', biz: '批量复刻', detail: '春季上新 · 连衣裙种草（4 条）', status: '已扣除', at: h(5), amount: 320, source: ['赠送', '会员'], children: [{ name: '复刻视频 1 · 9:16', amount: 80 }, { name: '复刻视频 2 · 9:16', amount: 80 }, { name: '复刻视频 3 · 1:1', amount: 80 }, { name: '复刻视频 4 · 16:9', amount: 80 }] },
  { dir: 'gain', biz: '任务失败退回', detail: '萌宠用品中秋节营销短片', status: '已到账', at: h(1.5), amount: 120, source: ['退回'] },
  { dir: 'spend', biz: '视频生成', detail: '萌宠用品中秋节营销短片', status: '已退回', at: h(1.6), amount: 120, source: ['赠送'] },
  { dir: 'spend', biz: '一键梦工厂', detail: '护肤精华 · 全流程成片', status: '已扣除', at: h(28), amount: 600, source: ['会员'] },
  { dir: 'spend', biz: '切片裂变', detail: '直播切片 · 5 月大促回放（3 条）', status: '已扣除', at: h(30), amount: 180, source: ['会员'], children: [{ name: '切片 1 · 开场福利', amount: 60 }, { name: '切片 2 · 产品讲解', amount: 60 }, { name: '切片 3 · 限时秒杀', amount: 60 }] },
  { dir: 'gain', biz: '活动赠送', detail: '新人创作挑战 · 完成奖励', status: '已到账', at: h(50), amount: 200, source: ['赠送'] },
  { dir: 'spend', biz: '数字人', detail: '数字人口播：瑜伽私教课推广', status: '已扣除', at: h(70), amount: 80, source: ['会员'] },
  { dir: 'spend', biz: '视频拆解', detail: '拆解：数码测评开箱节奏分析', status: '已扣除', at: h(96), amount: 40, source: ['会员'] },
  { dir: 'spend', biz: '爆款复刻', detail: '复刻：英伦风穿搭改造挑战', status: '已扣除', at: h(100), amount: 160, source: ['会员'] },
  { dir: 'spend', biz: '高清修复', detail: '产品展示视频 · 1080P → 4K', status: '已扣除', at: h(140), amount: 60, source: ['会员'] },
  { dir: 'gain', biz: '影豆充值', detail: '订单 OD20250530184510', status: '已到账', at: h(170), amount: 1000, source: ['充值'] },
  { dir: 'spend', biz: '视频生成', detail: '二次元游戏新角色 PV · 30s', status: '已扣除', at: h(200), amount: 200, source: ['会员'] },
  { dir: 'spend', biz: '视频去水印', detail: '品牌宣传片素材 · 3 段', status: '已扣除', at: h(260), amount: 30, source: ['会员'] },
  { dir: 'gain', biz: '会员发放', detail: '创作者会员 · 6 月权益', status: '已到账', at: h(246), amount: 8000, source: ['会员'] },
  { dir: 'spend', biz: '一键梦工厂', detail: '咖啡新品 · 门店引流短片', status: '已扣除', at: h(320), amount: 600, source: ['会员', '充值'] },
  { dir: 'spend', biz: '批量复刻', detail: '运动鞋测评 · 多平台分发（2 条）', status: '已扣除', at: h(420), amount: 160, source: ['充值'], children: [{ name: '复刻视频 1 · 9:16', amount: 80 }, { name: '复刻视频 2 · 3:4', amount: 80 }] },
  { dir: 'spend', biz: '视频拆解', detail: '拆解：美食探店爆款开头', status: '已扣除', at: h(500), amount: 40, source: ['充值'] },
  { dir: 'gain', biz: '影豆充值', detail: '订单 OD20250425141806', status: '已到账', at: h(620), amount: 2000, source: ['充值'] },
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
const LEDGER = buildLedger(RAW, beansLeft(), (e, i) => `BN${String(new Date(e.at).getFullYear()).slice(2)}${String(880412 - i * 137).padStart(6, '0')}`)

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

/** 影豆记录：余额概览 + 消耗 / 获取明细 */
export default function BeansSection() {
  return (
    <>
      <BeansCard />
      <Ledger ledger={LEDGER} />
    </>
  )
}

/** 影豆明细（影豆记录 / 团队管理共用）：消耗 / 获取切换 + 日期范围筛选；批量任务可展开查看子任务消耗 */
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
