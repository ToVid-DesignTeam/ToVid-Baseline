import { useRef, type ReactNode } from 'react'
import { Btn, IconBtn, Modal, ModalBody, ModalFoot, TitleHead } from '@/aurora-kit'
import salesQr from '@/assets/landing/enterprise-qr.png'

/** 咨询内容：说明文案 + 二维码下方的辅助说明 */
export type SalesTopic = { text: ReactNode; sub: string }

/** 联系销售支持：席位超出自助购买上限、企业年度方案开通等场景，展示企业顾问二维码（与官网企业咨询同一个） */
export default function SalesModal({ topic, onClose }: { topic: SalesTopic | null; onClose: () => void }) {
  // 关闭动画期间保留内容
  const last = useRef(topic)
  if (topic) last.current = topic
  const t = last.current
  if (!t) return null
  return (
    <Modal open={!!topic} onClose={onClose} size="sm" label="联系销售支持">
      <TitleHead title="联系销售支持" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody className="pt-3">
        <p className="text-[14px] leading-6 text-fg-2">{t.text}</p>
        <div className="mt-6 flex flex-col items-center">
          {/* 二维码须保持白底黑码以便扫描，不随主题变化 */}
          <div className="rounded-lg bg-white p-3 shadow-[var(--shadow-3)]">
            <img src={salesQr} alt="万象拓影企业顾问二维码" draggable={false} className="block size-44 object-contain select-none" />
          </div>
          <p className="mt-4 text-[13px] font-semibold text-fg">微信扫码添加企业顾问</p>
          <p className="mt-1 text-[12px] text-fg-3">{t.sub}</p>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn onClick={onClose}>我知道了</Btn>
      </ModalFoot>
    </Modal>
  )
}
