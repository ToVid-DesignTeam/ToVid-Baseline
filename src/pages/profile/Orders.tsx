import { useMemo, useState } from 'react'
import { ConfirmModal, Dropdown, SlidersHorizontal, Tag, WxBean, toast } from '@/aurora-kit'
import { Seg } from '@/pages/ad-compass/parts'
import { DataTable, LinkBtn, StatusText, copyText, fmtTime, type Col, type StatusTone } from './parts'

const TYPES = [
  { k: 'all', name: '全部' },
  { k: '充值', name: '充值' },
  { k: '续费', name: '续费' },
  { k: '升级', name: '升级' },
  { k: '购买', name: '购买' },
] as const
type OrderType = Exclude<(typeof TYPES)[number]['k'], 'all'>
const TYPE_TONE: Record<OrderType, 'warning' | 'success' | 'violet' | 'blue'> = { 充值: 'warning', 续费: 'success', 升级: 'violet', 购买: 'blue' }

type OrderStatus = '已完成' | '待支付' | '待确认' | '已取消' | '已拒绝'
const STATUS_TONE: Record<OrderStatus, StatusTone> = { 已完成: 'success', 待支付: 'warning', 待确认: 'blue', 已取消: 'muted', 已拒绝: 'danger' }
const STATUSES = ['全部状态', '已完成', '待支付', '待确认', '已取消', '已拒绝']

export type Order = { id: string; type: OrderType; content: string; amount: number; beans: number; at: number; status: OrderStatus; invoiced?: boolean }

const h = (n: number) => Date.now() - n * 3600_000
/** 订单示例数据（模块级保存：切换栏目后保留取消 / 开票等操作结果） */
let ORDERS: Order[] = [
  { id: 'OD20250618093012', type: '充值', content: '影豆充值 · 3,000 影豆', amount: 300, beans: 3000, at: h(2), status: '待支付' },
  { id: 'OD20250617152408', type: '升级', content: '个人会员升级创作者会员', amount: 168, beans: 6000, at: h(26), status: '待确认' },
  { id: 'OD20250612110233', type: '购买', content: '数字人形象 · 言 · 知识博主', amount: 99, beans: 0, at: h(150), status: '已完成' },
  { id: 'OD20250608201547', type: '续费', content: '创作者会员 · 月度续费', amount: 199, beans: 8000, at: h(246), status: '已完成', invoiced: true },
  { id: 'OD20250530184510', type: '充值', content: '影豆充值 · 1,000 影豆', amount: 100, beans: 1000, at: h(450), status: '已完成' },
  { id: 'OD20250526090144', type: '购买', content: '商用音效素材包 · 200 条', amount: 49, beans: 0, at: h(546), status: '已拒绝' },
  { id: 'OD20250521163322', type: '充值', content: '影豆充值 · 5,000 影豆', amount: 480, beans: 5000, at: h(666), status: '已取消' },
  { id: 'OD20250508102039', type: '续费', content: '创作者会员 · 月度续费', amount: 199, beans: 8000, at: h(978), status: '已完成', invoiced: true },
  { id: 'OD20250425141806', type: '购买', content: '影豆加量包 · 2,000 影豆', amount: 180, beans: 2000, at: h(1290), status: '已完成' },
  { id: 'OD20250408095911', type: '升级', content: '免费体验升级个人会员', amount: 68, beans: 3000, at: h(1698), status: '已完成' },
  { id: 'OD20250402215620', type: '充值', content: '影豆充值 · 500 影豆', amount: 50, beans: 500, at: h(1842), status: '已取消' },
]

const money = (n: number) => `¥${n.toFixed(2)}`

/** 新增订单（如充值中心提交转账确认后写入「待确认」订单），下次进入「我的订单」时显示在最前 */
export function addOrder(o: Order) {
  ORDERS = [o, ...ORDERS]
}

/** 我的订单：按类型分段筛选 + 状态下拉筛选；待支付可去支付 / 取消，已完成可申请发票 */
export default function OrdersSection() {
  const [rows, setRows] = useState(ORDERS)
  const [type, setType] = useState<(typeof TYPES)[number]['k']>('all')
  const [status, setStatus] = useState(STATUSES[0])
  const [canceling, setCanceling] = useState<Order | null>(null)

  const patch = (id: string, p: Partial<Order>) => setRows((rs) => (ORDERS = rs.map((r) => (r.id === id ? { ...r, ...p } : r))))
  const shown = useMemo(() => rows.filter((r) => (type === 'all' || r.type === type) && (status === STATUSES[0] || r.status === status)), [rows, type, status])

  const cols: Col<Order>[] = [
    {
      key: 'id',
      title: '订单编号',
      cell: (r) => (
        <button type="button" onClick={() => copyText(r.id, '订单编号')} title="复制订单编号" className="num text-fg-2 transition-colors hover:text-accent">
          {r.id}
        </button>
      ),
    },
    { key: 'type', title: '类型', cell: (r) => <Tag tone={TYPE_TONE[r.type]}>{r.type}</Tag> },
    { key: 'content', title: '内容', className: 'max-w-[240px] truncate', cell: (r) => <span title={r.content}>{r.content}</span> },
    { key: 'amount', title: '金额', align: 'right', cell: (r) => <span className="num font-semibold">{money(r.amount)}</span> },
    {
      key: 'beans',
      title: '影豆',
      align: 'right',
      cell: (r) =>
        r.beans ? (
          <span className="inline-flex items-center gap-1">
            <WxBean size={16} />
            <span className="num">+{r.beans.toLocaleString()}</span>
          </span>
        ) : (
          <span className="text-fg-3">—</span>
        ),
    },
    { key: 'at', title: '创建时间', cell: (r) => <span className="num text-fg-2">{fmtTime(r.at)}</span> },
    { key: 'status', title: '状态', cell: (r) => <StatusText tone={STATUS_TONE[r.status]}>{r.status}</StatusText> },
  ]

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Seg label="订单类型" options={TYPES} value={type} onChange={setType} />
        <Dropdown icon={<SlidersHorizontal size={16} />} label="订单状态" options={STATUSES} value={status} onChange={setStatus} />
      </div>
      <DataTable
        key={`${type}-${status}`}
        cols={cols}
        rows={shown}
        min={960}
        empty="暂无符合条件的订单"
        action={{
          title: '操作',
          w: 'w-[148px]',
          align: 'left',
          // 待支付：去支付 / 取消订单；待确认：取消订单；已完成：开发票；已拒绝 / 已取消：—
          cell: (r) => {
            const cancel = (
              <LinkBtn tone="danger" onClick={() => setCanceling(r)}>
                取消订单
              </LinkBtn>
            )
            if (r.status === '待支付')
              return (
                <>
                  <LinkBtn tone="accent" onClick={() => toast.info('支付通道即将开放')}>
                    去支付
                  </LinkBtn>
                  {cancel}
                </>
              )
            if (r.status === '待确认') return cancel
            if (r.status === '已完成')
              return (
                <LinkBtn
                  disabled={r.invoiced}
                  onClick={() => {
                    patch(r.id, { invoiced: true })
                    toast.success('开票申请已提交，开具后将发送至绑定邮箱')
                  }}
                >
                  {r.invoiced ? '已申请开票' : '开发票'}
                </LinkBtn>
              )
            return <span className="px-2 text-[12px] text-fg-3">—</span>
          },
        }}
      />
      <ConfirmModal
        open={!!canceling}
        onClose={() => setCanceling(null)}
        title="取消该订单？"
        desc={canceling ? `订单「${canceling.content}」取消后不可恢复，如需购买请重新下单。` : undefined}
        confirm="取消订单"
        cancel="保留"
        onConfirm={() => {
          if (!canceling) return
          patch(canceling.id, { status: '已取消' })
          toast.success('订单已取消')
        }}
      />
    </>
  )
}
