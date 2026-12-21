import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, CheckCircle2, Copy, FIELD_GAP, Field, G, IconBtn, Info, Modal, ModalBody, ModalFoot, TitleHead, WxBean, WxLogoMarkDark, toast } from '@/aurora-kit'
import { addOrder } from '@/pages/profile/Orders'
import { grantBeans } from '@/app/beans'
import { copyText } from '@/pages/profile/parts'
import { navigate } from '@/app/router'
import { isEntTier, setProfileSection, setSpace, updateUser, useUser, ymd } from '@/app/user'
import { DEFAULT_ENT_NAME, money, periodOf, type OrderDraft } from './data'

const STEPS = ['企业名称', '支付订单', '开通完成']

/**
 * 确认订单：
 * - 个人版 / 创作者版 / 影豆 / 已购套餐增加席位：单页（左栏订单详情 + 右栏支付二维码）
 * - 团队版 / 旗舰版：步骤弹窗「企业名称 → 支付订单 → 开通 / 升级完成」
 */
export default function OrderModal({ draft, onClose, onMigrate }: { draft: OrderDraft | null; onClose: () => void; onMigrate: () => void }) {
  const user = useUser()
  // 关闭动画期间保留最后一笔订单内容，避免弹窗内容先于弹窗消失
  const last = useRef(draft)
  if (draft) last.current = draft
  const d = last.current
  const hasEnt = user.tier === '团队' || user.tier === '旗舰'
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [tried, setTried] = useState(false)
  // 下单时的个人会员等级（付款后企业订单不影响个人订户）
  const [personal, setPersonal] = useState(user.tier)

  useEffect(() => {
    if (!draft) return
    setStep(0)
    setTried(false)
    setName(hasEnt ? DEFAULT_ENT_NAME : '')
    setPersonal(user.tier)
  }, [draft]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!d) return null
  const ent = !!d.enterprise
  const verb = d.type === '续费' ? '续费' : hasEnt || user.tier !== '免费体验' ? '升级' : '开通'

  const paid = () => {
    addOrder({ id: d.id, type: d.type, content: d.content, amount: d.pay, beans: d.beans, at: Date.now(), status: '已完成' })
    // 模拟支付仅发放本月的加赠部分，不能把整个周期的赠豆一次发完。
    if (d.offer) grantBeans(d.offer.monthlyGift)
    if (d.kind === 'seats' && d.seatAdd) {
      updateUser({ seats: d.seatAdd.to })
      toast.success(`支付成功，已增加 ${d.seatAdd.to - d.seatAdd.from} 个席位，团队现有 ${d.seatAdd.to} 个席位`)
      return onClose()
    }
    if (ent) {
      // 已有企业空间时续费 / 升级：同步套餐、席位与到期日（续费顺延，升级从今天起算）
      if (hasEnt && d.tier && d.periodKey) {
        const days = periodOf(d.periodKey).months * 30
        const from = d.type === '续费' ? new Date(`${user.expire}T00:00:00`).getTime() : Date.now()
        updateUser({ tier: d.tier, seats: d.seats ?? user.seats, period: d.periodKey, expire: ymd(Math.max(from, Date.now()) + days * 864e5) })
      }
      return setStep(2)
    }
    // 企业会员开通个人套餐：个人订户单独生效，不覆盖企业套餐
    if (d.kind === 'vip' && d.tier && !(isEntTier(user.tier) && !isEntTier(d.tier))) updateUser({ tier: d.tier })
    toast.success(d.kind === 'beans' ? '支付成功，影豆已到账' : '支付成功，会员已生效')
    onClose()
  }

  const nameErr = !name.trim() ? '请输入企业名称' : undefined
  const next = () => {
    setTried(true)
    if (!nameErr) setStep(1)
  }

  const enterSpace = () => {
    onClose()
    setSpace('enterprise')
    setProfileSection('team')
    navigate('profile')
  }

  const pay = <PayPanel d={d} entName={ent ? name.trim() : undefined} onPaid={paid} />

  if (!ent)
    return (
      <Modal open={!!draft} onClose={onClose} size="lg" label="确认订单">
        <TitleHead title="确认订单" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
        <ModalBody className="pt-5">{pay}</ModalBody>
      </Modal>
    )

  return (
    <Modal open={!!draft} onClose={onClose} size={step === 1 ? 'lg' : 'md'} label={`${verb}${d.plan ?? ''}`} dismissible={step !== 2}>
      {/* 步骤流弹窗：标题位置放步骤条，不显示弹窗标题 */}
      <header className="flex shrink-0 items-center justify-between gap-6 px-6 pt-6">
        <StepBar cur={step} labels={STEPS.map((s, i) => (i === 2 ? `${verb}完成` : s))} />
        <IconBtn n="x" label="关闭" onClick={onClose} />
      </header>
      {step === 0 && (
        <>
          <ModalBody className="pt-5">
            <div key="name" className="anim-fade-up grid" style={{ rowGap: FIELD_GAP }}>
              <Field label="企业名称" required value={name} onChange={setName} max={30} placeholder="输入企业或团队名称" state={tried && nameErr ? 'error' : 'default'} error={nameErr} />
              <p className="flex items-start gap-1.5 text-[12px] leading-5 text-fg-3">
                <Info size={16} className="mt-0.5 shrink-0" />
                {hasEnt ? '已为你带出当前企业空间名称，可直接下一步去支付。' : '付款成功后将以此名称创建企业空间，你将成为企业空间管理员。'}
              </p>
            </div>
          </ModalBody>
          <ModalFoot>
            <Btn v="ghost" onClick={onClose}>
              取消
            </Btn>
            <Btn onClick={next}>下一步去支付</Btn>
          </ModalFoot>
        </>
      )}
      {step === 1 && (
        <>
          <ModalBody className="pt-5">
            <div key="pay" className="anim-fade-up">
              {pay}
            </div>
          </ModalBody>
          <ModalFoot>
            <Btn v="ghost" onClick={() => setStep(0)}>
              上一步
            </Btn>
          </ModalFoot>
        </>
      )}
      {step === 2 && (
        <>
          <ModalBody className="pt-8">
            <div key="done" className="anim-fade-up flex flex-col items-center text-center">
              <span className="grid size-16 place-items-center rounded-full bg-success/15 text-success">
                <CheckCircle2 size={40} />
              </span>
              <div className="mt-4 text-[20px] font-bold tracking-[-0.015em] text-fg">支付成功</div>
              <p className="mt-2 text-[14px] text-fg-2">
                {hasEnt ? `企业空间「${name.trim()}」已${verb}为${d.plan}` : `企业空间「${name.trim()}」已创建，你已成为管理员`}
              </p>
              <div className="mt-5 w-full space-y-2 rounded-md bg-surface-2 p-4 text-left text-[13px] leading-5 text-fg-2">
                <p className="flex items-center gap-2">
                  <WxBean size={16} />
                  <span>
                    开通当月已到账 <span className="num font-semibold text-fg">{(d.monthBeans ?? 0).toLocaleString()}</span> 影豆（企业池）
                  </span>
                </p>
                {personal !== '免费体验' && personal !== '团队' && personal !== '旗舰' && (
                  <p className="flex items-center gap-2">
                    <Info size={16} className="shrink-0 text-fg-3" />
                    个人空间的{personal}版订户继续有效，可随时顶栏切换。
                  </p>
                )}
              </div>
            </div>
          </ModalBody>
          <ModalFoot>
            <Btn v="secondary" onClick={onMigrate}>
              迁移资产
            </Btn>
            <Btn onClick={enterSpace}>进入企业空间</Btn>
          </ModalFoot>
        </>
      )}
    </Modal>
  )
}

/** 步骤条：弹窗标题区右侧 */
function StepBar({ cur, labels }: { cur: number; labels: string[] }) {
  return (
    <ol className="flex shrink-0 items-center gap-2" aria-label="步骤">
      {labels.map((s, i) => (
        <li key={s} className="flex items-center gap-2" aria-current={i === cur ? 'step' : undefined}>
          {i > 0 && <span className={`h-px w-5 ${i <= cur ? 'bg-accent' : 'bg-line-2'}`} />}
          <span className={`num grid size-5 place-items-center rounded-full text-[11px] font-bold transition-colors ${i < cur ? 'bg-accent text-white' : i === cur ? 'bg-accent-soft text-accent ring-1 ring-accent' : 'bg-surface-3 text-fg-3'}`}>
            {i < cur ? <G n="check" size={12} /> : i + 1}
          </span>
          <span className={`text-[12px] font-semibold ${i === cur ? 'text-fg' : 'text-fg-3'}`}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

/** 支付倒计时：29:23 起，每秒递减 */
function useCountdown(start = 29 * 60 + 23) {
  const [left, setLeft] = useState(start)
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [])
  const p = (n: number) => String(n).padStart(2, '0')
  return { left, text: `${p(Math.floor(left / 60))}:${p(left % 60)}` }
}

/** 订单详情 + 支付二维码 */
function PayPanel({ d, entName, onPaid }: { d: OrderDraft; entName?: string; onPaid: () => void }) {
  const { left, text } = useCountdown()
  const vip = d.kind === 'vip'
  const seats = d.kind === 'seats' ? d.seatAdd : undefined
  return (
    <div className="grid grid-cols-2 gap-5">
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
          <Row k="订单类型">{seats ? '增加席位' : vip ? `会员${d.type === '购买' ? '开通' : d.type}` : '影豆充值'}</Row>
          {seats ? (
            <>
              <Row k="会员等级">{d.plan}</Row>
              <Row k="企业空间">{DEFAULT_ENT_NAME}</Row>
              <Row k="席位数">
                <span className="num">{seats.from}</span> → <span className="num">{seats.to}</span> 席（加购 <span className="num">{seats.to - seats.from}</span> 席）
              </Row>
              <Row k="加购单价">
                <span className="num">¥{seats.unit.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}</span> / 席 / 月
              </Row>
              <Row k="计费天数">
                剩余 <span className="num">{seats.days}</span> 天
              </Row>
            </>
          ) : vip ? (
            <>
              <Row k="会员等级">{d.plan}</Row>
              <Row k="购买方案">{d.period}</Row>
              {d.seats && (
                <Row k="席位数">
                  <span className="num">{d.seats}</span> 席（含管理员）
                </Row>
              )}
              <Row k={d.offer ? '每月影豆' : '开通当月影豆'}>
                <span className="num">{(d.monthBeans ?? 0).toLocaleString('zh-CN')}</span>
                {d.offer && <span className="block text-xs font-medium text-accent">含双旦加赠 {d.offer.monthlyGift.toLocaleString('zh-CN')}</span>}
              </Row>
              {d.offer && (
                <Row k="本期影豆合计">
                  <span className="num">{d.beans.toLocaleString('zh-CN')}</span>
                  <span className="block text-xs text-fg-2">含加赠 {d.offer.totalGift.toLocaleString('zh-CN')}</span>
                </Row>
              )}
              <Row k="企业空间">{d.enterprise ? entName || '—' : '不涉及（个人空间）'}</Row>
            </>
          ) : (
            <Row k="到账影豆">
              <span className="num">{d.beans.toLocaleString()}</span>
              {d.beansNote && <span className="block text-[12px] text-fg-3">{d.beansNote}</span>}
            </Row>
          )}
          {!seats && (
            <Row k="原价">
              <span className="num">{money(d.original)}</span>
            </Row>
          )}
        </dl>
        <div className="mt-auto pt-6">
          <div className="flex items-end justify-between gap-4 border-t border-line pt-5">
            <span className="pb-1.5 text-[13px] text-fg-2">应付金额</span>
            <div className="text-right">
              <div className="num text-[40px] leading-none font-bold text-accent">{money(d.pay)}</div>
              {d.original > d.pay && <div className="mt-2 text-[12px] text-success">已优惠 {money(d.original - d.pay)}</div>}
            </div>
          </div>
          {(vip || seats) && (
            <p className="mt-4 flex items-start gap-1.5 text-[12px] leading-5 text-fg-3">
              <Info size={16} className="mt-0.5 shrink-0" />
              {seats ? '加购席位按当前套餐剩余天数折算，付款后立即生效，到期后随套餐一并续费。'
                : d.offer ? '首月影豆付款后立即到账，之后每月随套餐发放，含双旦加赠。当月有效，不累计。'
                : '会员影豆按月发放，开通当月立即到账（入企业影豆池）。付款成功后创建企业空间，个人订户仍挂在个人空间。'}
            </p>
          )}
        </div>
      </section>

      <section aria-label="支付二维码" className="flex flex-col items-center justify-center py-2">
        <div className={`rounded-lg bg-white p-5 shadow-[var(--shadow-3)] ${left === 0 ? 'opacity-30' : ''}`}>
          <QrPlaceholder />
        </div>
        <div className="mt-5 max-w-72 space-y-1 text-center text-[12px] leading-5 text-fg-3">
          {left > 0 ? (
            <p>
              请在 <span className="num font-semibold text-accent">{text}</span> 内使用微信或支付宝扫码支付。
            </p>
          ) : (
            <p className="text-danger">支付已超时，请关闭后重新下单。</p>
          )}
          <p>付款成功后{seats ? '席位' : '会员'}立即生效。</p>
          <p>订单已付款后，此码不能再次支付。</p>
        </div>
        <Btn v="ghost" s="sm" disabled={left === 0} onClick={onPaid} className="mt-4">
          模拟扫码支付成功（演示）
        </Btn>
      </section>
    </div>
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

/* 二维码占位：固定种子生成的示意码点 + 三个定位角 + 中心 LOGO，不可扫描；接入支付后替换为支付二维码。
   二维码须保持白底黑码以便扫描，因此不随主题变化 */
const QR_N = 25
const QR_PATH = (() => {
  let s = 20250618
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  const nearFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= QR_N - 8 && y < 8) || (x < 8 && y >= QR_N - 8)
  const nearLogo = (x: number, y: number) => x >= 9 && x <= 15 && y >= 9 && y <= 15
  let d = ''
  for (let y = 0; y < QR_N; y++) for (let x = 0; x < QR_N; x++) if (!nearFinder(x, y) && !nearLogo(x, y) && rand() < 0.5) d += `M${x} ${y}h1v1h-1z`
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
    <div role="img" aria-label="支付二维码（示例）" className="relative size-40">
      <svg viewBox={`0 0 ${QR_N} ${QR_N}`} shapeRendering="crispEdges" aria-hidden className="size-full text-black">
        <path d={QR_PATH} fill="currentColor" fillRule="evenodd" />
      </svg>
      <span className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-sm bg-white">
        <WxLogoMarkDark size={32} />
      </span>
    </div>
  )
}
