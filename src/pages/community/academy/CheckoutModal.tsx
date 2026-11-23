import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Btn,
  CheckCircle2,
  Copy,
  Download,
  GraduationCap,
  IconBtn,
  Modal,
  ModalBody,
  ModalFoot,
  Ring,
  TitleHead,
  WxLogoMarkDark,
  WxLogoMarkLight,
  copyText,
  toast,
} from '@/aurora-kit'
import { useTheme } from '@/app/theme'
import { useUser } from '@/app/user'
import type { Course } from './data'
import { makeCertId, makeOrderCode, purchaseCourse } from './store'

const CHECKOUT_STEPS = ['确认订单', '扫码支付', '支付成功']

/** 购买流程弹窗（涵盖页面 5 确认订单 → 页面 6 扫码支付 → 页面 7 支付成功） */
export function CheckoutModal({
  course,
  onClose,
  onStartLearning,
  onGoMyCourses,
}: {
  course: Course | null
  onClose: () => void
  onStartLearning: (c: Course) => void
  onGoMyCourses: (c: Course) => void
}) {
  const lastRef = useRef<Course | null>(course)
  if (course) lastRef.current = course
  const target = lastRef.current

  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [verifying, setVerifying] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(29 * 60 + 59)

  useEffect(() => {
    if (!course) return
    setStep(0)
    setVerifying(false)
    setSecondsLeft(29 * 60 + 59)
  }, [course])

  useEffect(() => {
    if (!course || step !== 1) return
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [course, step])

  if (!target) return null

  const orderId = makeOrderCode(target)
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  const handleSimulatePay = () => {
    if (verifying || secondsLeft === 0) return
    setVerifying(true)
    window.setTimeout(() => {
      purchaseCourse(target.id, orderId)
      setVerifying(false)
      setStep(2)
      toast.success(`已成功开通《${target.title}》`)
    }, 450)
  }

  return (
    <Modal open={!!course} onClose={onClose} size="md" label={CHECKOUT_STEPS[step]}>
      <TitleHead
        title={CHECKOUT_STEPS[step]}
        right={<IconBtn n="x" label="关闭" onClick={onClose} />}
      />
      <div className="mx-6 mt-4 h-px bg-line" />

      {step === 0 && (
        <ModalBody className="pt-5">
          <div key="confirm" className="anim-fade-up">
            <dl className="divide-y divide-line rounded-lg bg-surface-2 px-5 text-[13px]">
              <OrderRow label="订单编号">
                <span className="num font-bold text-fg">{orderId}</span>
              </OrderRow>
              <OrderRow label="订单类型">
                <span className="font-bold text-fg">购买课程</span>
              </OrderRow>
              <OrderRow label="课程">
                <span className="font-bold text-fg">{target.title}</span>
              </OrderRow>
              <OrderRow label="生效时间">
                <span className="font-bold text-fg">支付成功后立即生效（永久有效）</span>
              </OrderRow>
              <div className="flex items-center justify-between gap-4 py-4">
                <dt className="shrink-0 text-[14px] font-bold text-fg">应付金额</dt>
                <dd className="num text-[24px] leading-none font-bold text-accent">
                  ¥{target.price.toFixed(2)}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <Btn
                v="primary"
                s="lg"
                onClick={() => setStep(1)}
                className="w-full justify-center"
              >
                确认支付
              </Btn>
            </div>

            <p className="mt-3 text-center text-[12px] text-fg-3">
              请确认购买账号无误。购买后权益绑定当前账号,不可转移,不支持退款。
            </p>
          </div>
        </ModalBody>
      )}

      {step === 1 && (
        <ModalBody className="pt-5">
            <div key="qrcode" className="anim-fade-up flex flex-col items-center text-center">
              <div className="text-[12px] text-fg-3">
                订单编号 <span className="num text-fg-2">{orderId}</span>
              </div>
              <div className="mt-1.5 text-[14px] text-fg-2">
                应付{' '}
                <span className="num text-[22px] font-bold text-accent">¥{target.price}</span>
                ，开通《{target.title}》
              </div>

              {/* 白底高对比支付二维码卡片 */}
              <div
                className={`mt-5 rounded-lg bg-white p-5 shadow-[var(--shadow-3)] transition-opacity ${
                  secondsLeft === 0 ? 'opacity-35' : ''
                }`}
              >
                <AcademyQrCode seed={target.price + target.totalMinutes} />
              </div>

              <div className="mt-4 text-[12px] leading-5 text-fg-3">
                {secondsLeft > 0 ? (
                  <p>
                    请在 <span className="num font-semibold text-accent">{mm}:{ss}</span> 内使用微信或支付宝扫码支付。
                  </p>
                ) : (
                  <p className="text-danger">支付已超时，请关闭后重新下单。</p>
                )}
              </div>

              <div className="mt-5 w-full">
                <Btn
                  v="primary"
                  s="lg"
                  disabled={verifying || secondsLeft === 0}
                  onClick={handleSimulatePay}
                  className="w-full justify-center"
                >
                  {verifying ? (
                    <>
                      <Ring size={16} />
                      正在确认支付状态…
                    </>
                  ) : (
                    '模拟扫码支付成功'
                  )}
                </Btn>
              </div>
            </div>
        </ModalBody>
      )}

      {step === 2 && (
        <>
          <ModalBody className="pt-7">
            <div key="success" className="anim-fade-up flex flex-col items-center text-center">
              <span className="grid size-16 place-items-center rounded-full bg-success/15 text-success">
                <CheckCircle2 size={40} />
              </span>
              <h3 className="mt-4 text-[20px] font-bold tracking-[-0.02em] text-fg">课程购买成功</h3>
              <p className="mt-2 text-[14px] text-fg-2">
                《{target.title}》已加入「我的课程」，随时可按自己的节奏学习。
              </p>

              <div className="mt-5 w-full rounded-md bg-surface-2 p-4 text-left text-[13px] text-fg-2">
                <div className="flex items-center justify-between">
                  <span className="text-fg-3">已解锁内容</span>
                  <span className="num font-semibold text-fg">
                    全部 {target.lessons.length} 节高清课时（{target.durationText}）
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-fg-3">首节推荐</span>
                  <span className="font-medium text-accent">
                    第 01 节 · {target.lessons[0]?.title}
                  </span>
                </div>
              </div>
            </div>
          </ModalBody>
          <ModalFoot>
            <Btn
              v="secondary"
              onClick={() => {
                onClose()
                onGoMyCourses(target)
              }}
            >
              进入我的课程
            </Btn>
            <Btn
              v="primary"
              onClick={() => {
                onClose()
                onStartLearning(target)
              }}
            >
              立即开始学习
              <ArrowRight size={16} />
            </Btn>
          </ModalFoot>
        </>
      )}
    </Modal>
  )
}

/** 结业证书查看弹窗（完成全部课时 100% 后可随时查看与保存） */
export function CertificateModal({
  course,
  certId,
  onClose,
}: {
  course: Course | null
  certId?: string
  onClose: () => void
}) {
  const user = useUser()
  const theme = useTheme()
  const lastRef = useRef<Course | null>(course)
  if (course) lastRef.current = course
  const target = lastRef.current
  if (!target) return null

  const serial = certId ?? makeCertId(target.id)
  const LogoMark = theme === 'dark' ? WxLogoMarkLight : WxLogoMarkDark

  return (
    <Modal open={!!course} onClose={onClose} size="md" label="官方结业证书">
      <TitleHead title="结业认证证书" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody className="pt-5">
        <div className="anim-fade-up relative overflow-hidden rounded-lg bg-surface-2 p-6 shadow-[var(--shadow-card)]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
            style={{ background: 'linear-gradient(90deg, var(--accent), var(--blue))' }}
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <LogoMark size={28} />
              <div>
                <div className="text-[13px] font-bold text-fg">万象拓影 · 电商 Agent 学院</div>
                <div className="text-[11px] text-fg-3">TOVID ACADEMY CERTIFICATE</div>
              </div>
            </div>
            <span className="grid size-11 place-items-center rounded-full bg-success/15 text-success">
              <GraduationCap size={24} />
            </span>
          </div>

          <div className="mt-6 border-y border-line py-6 text-center">
            <div className="text-[12px] text-fg-3">兹证明学员</div>
            <div className="mt-1.5 text-[24px] font-bold tracking-[-0.02em] text-fg">{user.name}</div>
            <p className="mt-3 text-[13px] leading-relaxed text-fg-2">
              已完成体系实战课程全部 <span className="num font-semibold text-fg">{target.lessons.length}</span> 节课时（总计{' '}
              <span className="num font-semibold text-fg">{target.durationText}</span>），通过课程实操考核，特颁此证。
            </p>
            <div className="mt-4 inline-block rounded-md bg-surface px-4 py-2 text-[16px] font-bold text-accent shadow-[var(--shadow-1)]">
              《{target.title}》
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[12px] text-fg-3">
            <div>
              授课团队：<span className="text-fg-2">{target.instructor}</span>
            </div>
            <button
              type="button"
              onClick={() => copyText(serial, '证书编号已复制')}
              className="inline-flex items-center gap-1 text-fg-2 transition-colors hover:text-accent"
            >
              <span>证书编号：</span>
              <span className="num font-semibold">{serial}</span>
              <Copy size={16} className="scale-75" />
            </button>
          </div>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          关闭
        </Btn>
        <Btn
          v="primary"
          onClick={() => {
            toast.success(`《${target.title}》结业证书已保存至本地下载队列`)
            onClose()
          }}
        >
          <Download size={16} />
          保存高清证书
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

function OrderRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <dt className="shrink-0 text-fg-3">{label}</dt>
      <dd className="min-w-0 text-right text-fg-2">{children}</dd>
    </div>
  )
}

/** 确定性演示支付二维码矩阵（白底深色码点 + 品牌中心标识） */
function AcademyQrCode({ seed }: { seed: number }) {
  const n = 23
  let s = 20260801 + seed * 97
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const isFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8)
  const isCenter = (x: number, y: number) => x >= 8 && x <= 14 && y >= 8 && y <= 14
  let d = ''
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!isFinder(x, y) && !isCenter(x, y) && rand() < 0.52) d += `M${x} ${y}h1v1h-1z`
    }
  }
  for (const [x, y] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]) {
    d += `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`
  }
  return (
    <div role="img" aria-label="课程支付演示二维码" className="relative size-40">
      <svg viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" aria-hidden className="size-full text-black">
        <path d={d} fill="currentColor" fillRule="evenodd" />
      </svg>
      <span className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xs bg-white">
        <WxLogoMarkDark size={24} />
      </span>
    </div>
  )
}
