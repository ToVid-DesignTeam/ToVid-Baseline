import { useRef, type ReactNode } from 'react'
import { Btn, Copy, IconBtn, Info, Modal, ModalBody, TitleHead, WxLogoMarkDark, toast, useCompact } from '@/aurora-kit'
import { addOrder } from '@/pages/profile/Orders'
import { copyText } from '@/pages/profile/parts'
import { money, type OrderDraft } from './data'

/** 确认订单：左栏订单详情，右栏支付操作（线上支付上线前为扫码添加客服微信转账） */
export default function OrderModal({ draft, onClose }: { draft: OrderDraft | null; onClose: () => void }) {
  const compact = useCompact()
  // 关闭动画期间保留最后一笔订单内容，避免弹窗内容先于弹窗消失
  const last = useRef(draft)
  if (draft) last.current = draft
  const d = last.current

  const confirm = () => {
    if (!d) return
    addOrder({ id: d.id, type: d.type, content: d.content, amount: d.pay, beans: d.beans, at: Date.now(), status: '待确认' })
    toast.success('已提交，客服确认到账后将尽快为你处理，可在「我的订单」查看进度')
    onClose()
  }

  return (
    <Modal open={!!draft} onClose={onClose} size="lg" label="确认订单">
      <TitleHead title="确认订单" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      {d && (
        <ModalBody className="pt-5">
          <div className={`grid gap-5 ${compact ? '' : 'grid-cols-2'}`}>
            {/* 左栏：订单详情 */}
            <section aria-label="订单详情" className="flex flex-col rounded-md bg-surface-2 p-5">
              <div role="heading" aria-level={4} className="text-[14px] font-semibold text-fg">
                订单详情
              </div>
              <dl className="mt-4 space-y-3.5 text-[13px] leading-5">
                <Row k="订单编号">
                  <span className="inline-flex items-center gap-1">
                    <span className="num">{d.id}</span>
                    <Btn v="ghost" s="sm" aria-label="复制订单编号" title="复制订单编号" onClick={() => copyText(d.id, '订单编号')} className="!h-6 !px-1">
                      <Copy size={16} className="scale-75" />
                    </Btn>
                  </span>
                </Row>
                <Row k="订单类型">{d.label}</Row>
                <Row k="到账影豆">
                  <span className="num">{d.beans.toLocaleString()}</span>
                  {d.beansNote && <span className="block text-[12px] text-fg-3">{d.beansNote}</span>}
                </Row>
                <Row k="原价">
                  <span className="num">{money(d.original)}</span>
                </Row>
              </dl>
              <div className="mt-auto pt-8">
                <div className="flex items-end justify-between gap-4 border-t border-line pt-5">
                  <span className="pb-1.5 text-[13px] text-fg-2">应付金额</span>
                  <div className="text-right">
                    <div className="num text-[40px] leading-none font-bold text-accent">{money(d.pay)}</div>
                    {d.original > d.pay && <div className="mt-2 text-[12px] text-success">已优惠 {money(d.original - d.pay)}</div>}
                  </div>
                </div>
              </div>
            </section>

            {/* 右栏：支付操作 */}
            <section aria-label="支付操作" className="flex flex-col">
              <div className="flex items-start gap-2 rounded-sm bg-blue/10 px-3 py-2.5 text-[12px] leading-5 text-fg-2">
                <Info size={16} className="mt-0.5 shrink-0 text-blue" />
                <p>线上支付即将上线：扫码添加客服微信，完成转账后由客服为你确认订单。</p>
              </div>
              <div className="mt-5 self-center rounded-lg bg-white p-5 shadow-[var(--shadow-3)]">
                <QrPlaceholder />
              </div>
              <div className="mt-4 space-y-1 text-center text-[12px] leading-5 text-fg-3">
                <p>
                  转账时请备注订单编号 <span className="num text-fg-2">{d.id}</span>
                </p>
                <p>客服确认到账后 10 分钟内{d.kind === 'vip' ? '开通会员权益' : '发放影豆'}</p>
                <p>客服时间：每日 09:00 – 22:00（节假日照常）</p>
              </div>
              <Btn s="lg" onClick={confirm} className="mt-auto w-full">
                我已转账，等待确认
              </Btn>
            </section>
          </div>
        </ModalBody>
      )}
    </Modal>
  )
}

/** 键值行：键名与键值左右两端对齐 */
function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-fg-3">{k}</dt>
      <dd className="min-w-0 text-right text-fg-2">{children}</dd>
    </div>
  )
}

/* 二维码占位：固定种子生成的示意码点 + 三个定位角 + 中心 LOGO，不可扫描；接入正式客服微信二维码后替换为图片。
   二维码须保持白底黑码以便扫描，因此不随主题变化 */
const QR_N = 25
const QR_PATH = (() => {
  let s = 20250618
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  const nearFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= QR_N - 8 && y < 8) || (x < 8 && y >= QR_N - 8)
  const nearLogo = (x: number, y: number) => x >= 9 && x <= 15 && y >= 9 && y <= 15
  let d = ''
  for (let y = 0; y < QR_N; y++) for (let x = 0; x < QR_N; x++) if (!nearFinder(x, y) && !nearLogo(x, y) && rand() < 0.5) d += `M${x} ${y}h1v1h-1z`
  // 定位角：7 × 7 外框 + 3 × 3 实心
  for (const [x, y] of [
    [0, 0],
    [QR_N - 7, 0],
    [0, QR_N - 7],
  ])
    d += `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`
  return d
})()

function QrPlaceholder() {
  return (
    <div role="img" aria-label="客服微信二维码（示例）" className="relative size-40">
      <svg viewBox={`0 0 ${QR_N} ${QR_N}`} shapeRendering="crispEdges" aria-hidden className="size-full text-black">
        <path d={QR_PATH} fill="currentColor" fillRule="evenodd" />
      </svg>
      <span className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-sm bg-white">
        <WxLogoMarkDark size={32} />
      </span>
    </div>
  )
}
