import { useRef } from 'react'
import { Btn, IconBtn, Modal, ModalBody, ModalFoot, TitleHead } from '@/aurora-kit'
import salesQr from '@/assets/landing/enterprise-qr.png'
import type { Plan } from './data'

/** 联系销售支持：席位超出套餐可自助购买的上限时，展示企业顾问二维码（与官网企业咨询同一个） */
export default function SalesModal({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  // 关闭动画期间保留套餐内容
  const last = useRef(plan)
  if (plan) last.current = plan
  const p = last.current
  if (!p?.seats) return null
  return (
    <Modal open={!!plan} onClose={onClose} size="sm" label="联系销售支持">
      <TitleHead title="联系销售支持" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody className="pt-3">
        <p className="text-[14px] leading-6 text-fg-2">
          {p.name}最多可自助购买 <span className="num font-semibold text-fg">{p.seats.max}</span> 个席位。需要更多席位，请扫码添加销售顾问，为你定制企业方案与报价。
        </p>
        <div className="mt-6 flex flex-col items-center">
          {/* 二维码须保持白底黑码以便扫描，不随主题变化 */}
          <div className="rounded-lg bg-white p-3 shadow-[var(--shadow-3)]">
            <img src={salesQr} alt="万象拓影企业顾问二维码" draggable={false} className="block size-44 object-contain select-none" />
          </div>
          <p className="mt-4 text-[13px] font-semibold text-fg">微信扫码添加企业顾问</p>
          <p className="mt-1 text-[12px] text-fg-3">顾问将协助你开通更多席位</p>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn onClick={onClose}>我知道了</Btn>
      </ModalFoot>
    </Modal>
  )
}
