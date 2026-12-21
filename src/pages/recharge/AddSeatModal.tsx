import { useEffect, useState, type ReactNode } from 'react'
import { Btn, Headphones, IconBtn, Info, Modal, ModalBody, ModalFoot, TitleHead } from '@/aurora-kit'
import { daysToExpire, useUser } from '@/app/user'
import SeatStepper from './SeatStepper'
import { periodDiscount, periodOf, seatAddPrice, seatMonthly, type Plan } from './data'

const yuan = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })

/**
 * 添加席位（已购团队版 / 旗舰版）：当前席位与到期信息 → 选择加购后的席位数 → 费用明细 → 续费规则；
 * 确认购买后进入支付订单；超过套餐上限时改为联系销售。
 */
export default function AddSeatModal({ open, plan, owned, onClose, onConfirm, onSales }: { open: boolean; plan: Plan; owned: number; onClose: () => void; onConfirm: (add: number) => void; onSales: () => void }) {
  const user = useUser()
  const s = plan.seats!
  const [value, setValue] = useState(owned)
  // 每次打开从已有席位起选（不预选加购）
  useEffect(() => void (open && setValue(owned)), [open, owned])

  const add = Math.max(0, value - owned)
  const over = value > s.max
  const days = daysToExpire()
  const unit = seatMonthly(plan, user.period)
  const pay = seatAddPrice(plan, user.period, add, days)

  return (
    <Modal open={open} onClose={onClose} size="sm" width={540} label="添加席位">
      <TitleHead title={`添加席位 · ${plan.name}`} right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody className="pt-4">
        <div className="grid grid-cols-2 gap-3">
          <Stat k="当前席位" v={`${owned} 席`} sub="含管理员" />
          <Stat k="套餐到期" v={user.expire} sub={`${periodOf(user.period).name} · 剩余 ${days} 天`} />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between text-[12px]">
            <span className="text-fg-2">加购后席位数</span>
            <span className="text-fg-3">最多 {s.max} 席</span>
          </div>
          <SeatStepper value={value} min={owned} max={s.max} onChange={setValue} label={plan.name} />
          <p className={`mt-2 text-[12px] leading-5 ${over ? 'text-warning' : 'text-fg-3'}`}>{over ? `超过 ${s.max} 个席位，请联系销售支持` : `本次加购 ${add} 席`}</p>
        </div>

        {!over && (
          <dl className="mt-4 space-y-2.5 rounded-md bg-surface-2 p-4 text-[13px] leading-5">
            <Row k="加购单价">
              <span className="num">¥{yuan(unit)}</span> / 席 / 月
            </Row>
            <Row k="计费天数">
              剩余 <span className="num">{days}</span> 天
            </Row>
            <div className="flex items-baseline justify-between gap-4 pt-1">
              <dt className="text-fg-2">应付金额</dt>
              <dd className="num text-[24px] leading-none font-bold text-accent">¥{yuan(pay)}</dd>
            </div>
          </dl>
        )}

        <section aria-label="续费规则" className="mt-4 rounded-md bg-surface-2/60 p-4">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-fg-2">
            <Info size={16} className="shrink-0" />
            续费规则
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[12px] leading-5 text-fg-3">
            <li>加购席位按当前套餐剩余天数计费：每席 ¥{yuan(unit)}/月 × 剩余天数 ÷ 30。</li>
            <li>加购的席位与当前套餐同时到期（{user.expire}），不单独计算有效期。</li>
            <li>
              套餐续费时按全部席位一并续费，超出内含 {s.base} 席的部分每席 ¥{s.price}/月，季付 {periodDiscount('quarter')}、年付 {periodDiscount('year')}。
            </li>
            <li>
              席位付款后立即生效，可在「团队管理」中添加成员；{plan.name}最多 {s.max} 个席位，更多请联系销售。
            </li>
          </ul>
        </section>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        {over ? (
          <Btn onClick={onSales} className="gap-1.5">
            <Headphones size={16} />
            联系销售
          </Btn>
        ) : (
          <Btn onClick={() => onConfirm(add)} disabled={add === 0}>
            确认购买
          </Btn>
        )}
      </ModalFoot>
    </Modal>
  )
}

function Stat({ k, v, sub }: { k: string; v: string; sub: string }) {
  return (
    <div className="rounded-md bg-surface-2 p-3">
      <div className="text-[12px] text-fg-3">{k}</div>
      <div className="num mt-1 text-[16px] font-bold text-fg">{v}</div>
      <div className="mt-0.5 text-[12px] text-fg-3">{sub}</div>
    </div>
  )
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-fg-3">{k}</dt>
      <dd className="text-right text-fg-2">{children}</dd>
    </div>
  )
}
