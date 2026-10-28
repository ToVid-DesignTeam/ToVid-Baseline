import { useEffect, useState } from 'react'
import { Btn, Field, IconBtn, Loader2, Modal, ModalBody, ModalFoot, ShieldCheck, Sparkles, WxBean } from '@/aurora-kit'
import { Confetti, GiftBox } from './art'
import { WELFARE_BEANS, WELFARE_DAYS, claimWelfare, closeWelfare, useWelfare, type WelfareProfile } from './store'

const ROLES = ['电商达人', 'MCN机构', '品牌方', '其他']
const INDUSTRIES = ['美妆', '服饰', '食品', '3C', '其他']
const SIZES = ['个人', '1-10人', '11-50人', '51-200人', '200人以上']
const CHANNELS = ['朋友推荐', '公众号', '短视频', '搜索引擎', '其他']

const EMPTY: WelfareProfile = { role: '', company: '', industry: '', size: '', name: '', phone: '', channel: '' }
const PHONE = /^1[3-9]\d{9}$/
/** 机构 / 品牌方需填写公司名称；达人与其他身份可不填 */
const needCompany = (role: string) => role === 'MCN机构' || role === '品牌方'

function errorsOf(f: WelfareProfile) {
  const e: Partial<Record<keyof WelfareProfile, string>> = {}
  if (!f.role) e.role = '请选择身份'
  if (needCompany(f.role) && !f.company.trim()) e.company = '请输入公司名称'
  if (!f.industry) e.industry = '请选择所属行业'
  if (!f.size) e.size = '请选择团队规模'
  if (!f.name.trim()) e.name = '请输入联系人姓名'
  if (!PHONE.test(f.phone)) e.phone = f.phone ? '请输入 11 位有效手机号' : '请输入手机号'
  return e
}

/** 成功态：原地替换表单，撒花 + 到账提示，2s 后自动关闭（底部进度条示意倒计时） */
function Success() {
  return (
    <div className="flex min-h-96 flex-1 flex-col items-center justify-center px-6 pt-10 pb-8 text-center">
      <div className="relative grid size-20 place-items-center">
        <span className="wf-ring absolute inset-0 rounded-full border-2 border-accent/60" />
        <span className="wf-ring absolute inset-0 rounded-full border border-pink/50 [animation-delay:.25s]" />
        <span className="wf-pop grid size-16 place-items-center rounded-full bg-linear-135 from-accent to-blue text-white shadow-[var(--shadow-glow)]">
          <Sparkles size={28} />
        </span>
      </div>
      <div role="status" className="wf-pop mt-6 flex items-center gap-2 text-[20px] font-bold tracking-[-0.015em] text-fg [animation-delay:.1s]">
        <WxBean size={24} />
        <span className="num bg-linear-to-r from-blue via-accent-hover to-pink bg-clip-text text-[24px] text-transparent">{WELFARE_BEANS}</span>
        影豆已存入账户
      </div>
      <p className="mt-2 text-[13px] text-fg-2">
        有效期 {WELFARE_DAYS} 天，可在个人中心「影豆明细」中查看
      </p>
      <div className="mt-8 h-0.5 w-32 overflow-hidden rounded-full bg-surface-3">
        <div className="wf-count h-full origin-left rounded-full bg-linear-to-r from-accent to-blue" />
      </div>
    </div>
  )
}

/** 新人专属见面礼：标准 Modal 内的资料表单，提交后发放影豆 */
export default function WelfareModal() {
  const { open } = useWelfare()
  const [form, setForm] = useState(EMPTY)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const errs = errorsOf(form)
  const bad = (k: keyof WelfareProfile) => (tried && errs[k] ? errs[k] : undefined)
  const st = (k: keyof WelfareProfile) => (bad(k) ? 'error' : 'default') as 'error' | 'default'
  const put = (k: keyof WelfareProfile) => (v: string) => setForm((f) => ({ ...f, [k]: v }))
  const close = () => !busy && closeWelfare()

  useEffect(() => {
    if (!busy) return
    const t = setTimeout(() => {
      claimWelfare(form)
      setBusy(false)
      setDone(true)
    }, 700)
    return () => clearTimeout(t)
  }, [busy]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!done) return
    const t = setTimeout(closeWelfare, 2000)
    return () => clearTimeout(t)
  }, [done])

  const submit = () => {
    setTried(true)
    if (Object.keys(errs).length === 0) setBusy(true)
  }
  const co = needCompany(form.role)

  return (
    <Modal open={open} onClose={close} size="md" label="新人专属见面礼" dismissible={!busy}>
      <div className="relative isolate flex min-h-0 flex-1 flex-col">
        <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-64" />
        <div className="absolute top-4 right-4 z-30">
          <IconBtn n="x" label="关闭" onClick={close} />
        </div>

        {done ? (
          <>
            <Success />
            <Confetti />
          </>
        ) : (
          <>
            <header className="shrink-0 px-6 pt-7 text-center">
              <GiftBox />
              <div role="heading" aria-level={2} className="mt-2 text-[20px] font-bold tracking-[-0.015em] text-fg">
                新人专属见面礼
              </div>
              <p className="mx-auto mt-2 text-[13px] leading-relaxed text-fg-2">
                提交资料通过审核后，即可获赠
                <span className="num mx-1 text-[15px] font-bold text-accent-hover">{WELFARE_BEANS}</span>
                试用影豆（有效期 {WELFARE_DAYS} 天）
              </p>
            </header>

            <ModalBody className="!pt-5">
              <div className="flex flex-col gap-3">
                <Field kind="select" label="身份" required options={ROLES} value={form.role} onChange={put('role')} state={st('role')} error={bad('role')} />
                <Field label="公司名称" required={co} max={40} placeholder={co ? '请输入公司 / 机构全称' : '个人可不填'} value={form.company} onChange={put('company')} state={st('company')} error={bad('company')} />
                <Field kind="select" label="所属行业" required options={INDUSTRIES} value={form.industry} onChange={put('industry')} state={st('industry')} error={bad('industry')} />
                <Field kind="select" label="团队规模" required options={SIZES} value={form.size} onChange={put('size')} state={st('size')} error={bad('size')} />
                <Field label="联系人姓名" required max={20} placeholder="请输入真实姓名" autoComplete="name" value={form.name} onChange={put('name')} state={st('name')} error={bad('name')} />
                <Field label="手机号" required inputMode="tel" autoComplete="tel" placeholder="用于审核结果通知" format={(v) => v.replace(/\D/g, '').slice(0, 11)} value={form.phone} onChange={put('phone')} state={st('phone')} error={bad('phone')} />
                <Field kind="select" label="获知渠道" placeholder="选填" options={CHANNELS} value={form.channel} onChange={put('channel')} />
              </div>
            </ModalBody>

            <ModalFoot
              note={
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={16} />
                  资料仅用于资质审核
                </span>
              }
            >
              <Btn v="ghost" onClick={close} disabled={busy}>
                暂不领取
              </Btn>
              <Btn onClick={submit} disabled={busy} className="min-w-28">
                {busy ? <Loader2 size={16} className="animate-spin" /> : null}
                {busy ? '提交中' : '提交并领取'}
              </Btn>
            </ModalFoot>
          </>
        )}
      </div>
    </Modal>
  )
}
