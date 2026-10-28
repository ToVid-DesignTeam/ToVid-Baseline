import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Eye, EyeOff, Loader2, User } from '../ds/icons'
import { Field, Check } from '../ds/forms'
import { Btn } from '../ds/components'
import { AuroraLogo } from '../ds/logo'

type Mode = 'phone' | 'account'
const PHONE_RE = /^1[3-9]\d{9}$/
const digits = (n: number) => (v: string) => v.replace(/\D/g, '').slice(0, n)

/** 断点按登录页所在容器宽度计算，而不是视口宽度（页面嵌在文档外壳中） */
function useFrameWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(1200)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/* 第三方标识：单色 currentColor，跟随文字令牌 */
const brands: { name: string; icon: ReactNode }[] = [
  {
    name: 'Google',
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
        <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.6-.07-1.06-.15-1.51Z" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
        <path d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.09.65-.2.65-.46v-1.6c-2.64.57-3.2-1.27-3.2-1.27-.43-1.1-1.06-1.39-1.06-1.39-.86-.59.07-.58.07-.58.95.07 1.45.98 1.45.98.85 1.45 2.22 1.03 2.76.79.09-.61.33-1.03.6-1.27-2.1-.24-4.32-1.05-4.32-4.68 0-1.03.37-1.88.98-2.54-.1-.24-.43-1.2.09-2.5 0 0 .8-.26 2.62.97a9.1 9.1 0 0 1 4.76 0c1.82-1.23 2.62-.97 2.62-.97.52 1.3.19 2.26.1 2.5.6.66.97 1.51.97 2.54 0 3.64-2.22 4.44-4.34 4.67.34.3.65.88.65 1.77v2.63c0 .26.17.56.66.46A9.5 9.5 0 0 0 12 2.5Z" />
      </svg>
    ),
  },
  {
    name: '微信',
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
        <path d="M9.1 4C5.18 4 2 6.65 2 9.92c0 1.86 1.03 3.52 2.64 4.6l-.66 1.98 2.3-1.15c.88.25 1.83.4 2.82.4l.5-.01a5.2 5.2 0 0 1-.2-1.41c0-3.17 3.06-5.73 6.84-5.73l.5.01C16.2 6.03 12.98 4 9.1 4Zm-2.4 3.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Zm4.8 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8ZM16.24 9.6c-3.2 0-5.76 2.12-5.76 4.73s2.57 4.73 5.76 4.73c.67 0 1.32-.1 1.92-.27l1.86.93-.52-1.6C20.88 17.27 22 15.9 22 14.33c0-2.61-2.57-4.73-5.76-4.73Zm-1.92 2.7a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Zm3.84 0a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5Z" />
      </svg>
    ),
  },
]

const linkCls = 'font-semibold text-accent transition-colors duration-[var(--dur-base)] ease-[var(--ease-out)] hover:text-accent-hover hover:underline underline-offset-2 outline-none focus-visible:underline'

function BrandPane({ width }: { width: string }) {
  return (
    <aside className="relative flex flex-col justify-between overflow-hidden border-r border-line" style={{ width, padding: 'calc(var(--card-pad) * 1.5)' }}>
      {/* 品牌色渐变光晕：极低透明度、大模糊，缓慢漂移（浅色主题静止、透明度减半） */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="login-glow absolute top-[10%] left-[5%] size-[70%] rounded-full blur-[110px]" style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 65%)' }} />
        <div className="login-glow absolute right-[-10%] bottom-[0%] size-[55%] rounded-full blur-[120px] [animation-delay:-12s]" style={{ background: 'radial-gradient(circle, var(--accent-hover) 0%, transparent 65%)' }} />
      </div>
      <div className="relative flex items-center gap-3">
        <AuroraLogo size={40} className="login-breath rounded-md" />
        <span className="t-h3 text-[var(--text-primary)]">Aurora UI</span>
      </div>
      <div className="relative">
        <h1 className="t-display max-w-[12ch] text-[var(--text-primary)]">一句话，生成你的下一支视频</h1>
      </div>
      <ul className="relative flex flex-wrap gap-x-5 gap-y-2">
        {['文本生成视频', 'AI 剪辑', '智能配乐'].map((k) => (
          <li key={k} className="t-micro flex items-center gap-2 text-[var(--text-tertiary)] uppercase">
            <span className="size-1 rounded-full bg-[var(--text-tertiary)]" />
            {k}
          </li>
        ))}
      </ul>
    </aside>
  )
}

export function Login() {
  const [frameRef, fw] = useFrameWidth()
  const brandW = fw >= 1024 ? '55%' : fw >= 768 ? '45%' : null

  const [mode, setMode] = useState<Mode>('phone')
  const [phone, setPhone] = useState('')
  const [phoneErr, setPhoneErr] = useState(false)
  const [code, setCode] = useState('')
  const [sec, setSec] = useState(0)
  const codeRef = useRef<HTMLInputElement>(null)
  const [account, setAccount] = useState('')
  const [pwd, setPwd] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [remember, setRemember] = useState(true)
  const [agree, setAgree] = useState(false)
  const [flash, setFlash] = useState(0)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (sec <= 0) return
    const t = setTimeout(() => setSec((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [sec])

  const sendCode = () => {
    if (sec > 0) return
    if (!PHONE_RE.test(phone)) {
      setPhoneErr(true)
      return
    }
    setPhoneErr(false)
    setSec(60)
    codeRef.current?.focus()
  }

  const canFill = mode === 'phone' ? PHONE_RE.test(phone) && code.length === 6 : account.trim() !== '' && pwd !== ''
  const disabled = !agree || loading

  const submit = () => {
    if (loading) return
    if (!agree) {
      setFlash((f) => f + 1)
      return
    }
    if (mode === 'phone' && !PHONE_RE.test(phone)) {
      setPhoneErr(true)
      return
    }
    if (!canFill) {
      setMsg(mode === 'phone' ? '请输入 6 位验证码' : '请输入账号和密码')
      return
    }
    setMsg('')
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setMsg('登录成功（演示）')
    }, 1600)
  }

  const pad = brandW ? 'var(--card-pad)' : 'var(--space-mobile)'

  return (
    <div ref={frameRef} className="flex min-h-[720px] overflow-hidden rounded-lg border border-line bg-[var(--canvas-bg)]">
      {brandW && <BrandPane width={brandW} />}

      <main className="flex flex-1 items-center justify-center" style={{ padding: pad }}>
        <div className={`login-card w-full rounded-lg bg-[var(--surface)] ${brandW ? 'max-w-[400px] shadow-[var(--shadow-lg)]' : 'shadow-[var(--shadow-md)]'}`} style={{ padding: pad }}>
          {!brandW && (
            <div className="mb-6 flex items-center gap-2.5">
              <AuroraLogo size={28} />
              <span className="t-body font-bold text-[var(--text-primary)]">Aurora UI</span>
            </div>
          )}
          <h2 className="t-h3 text-[var(--text-primary)]">欢迎回来</h2>
          <p className="t-body mt-1 text-[var(--text-secondary)]">登录以继续创作</p>

          {/* 登录方式切换：激活项强调色 + 下划线指示器 */}
          <div role="tablist" className="relative mt-6 flex gap-6 border-b border-line">
            {(['phone', 'account'] as Mode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m)
                  setMsg('')
                }}
                className={`t-body relative pb-2.5 font-semibold outline-none transition-colors duration-[var(--dur-base)] ease-[var(--ease-out)] focus-visible:text-[var(--text-primary)] ${mode === m ? 'text-accent' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                {m === 'phone' ? '手机号登录' : '账号密码登录'}
                <span className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-accent transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] ${mode === m ? 'scale-x-100' : 'scale-x-0'}`} />
              </button>
            ))}
          </div>

          <form
            noValidate
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <div key={mode} className="login-pane flex flex-col gap-3.5">
              {mode === 'phone' ? (
                <>
                  <Field
                    layout="inline"
                    label="+86"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="请输入手机号"
                    value={phone}
                    format={digits(11)}
                    state={phoneErr ? 'error' : 'default'}
                    error="请输入正确的手机号"
                    onChange={(v) => {
                      setPhone(v)
                      if (phoneErr && PHONE_RE.test(v)) setPhoneErr(false)
                    }}
                  />
                  <Field
                    layout="none"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6 位验证码"
                    value={code}
                    format={digits(6)}
                    inputRef={codeRef}
                    onChange={setCode}
                    suffix={
                      <button
                        type="button"
                        onClick={sendCode}
                        disabled={sec > 0}
                        className={`t-body mr-1.5 shrink-0 rounded-xs px-2.5 py-1 font-semibold whitespace-nowrap tabular-nums outline-none transition-colors duration-[var(--dur-base)] ease-[var(--ease-out)] focus-visible:bg-[var(--surface-hover)] ${sec > 0 ? 'cursor-not-allowed text-[var(--text-tertiary)]' : 'text-accent hover:bg-[var(--accent-soft)]'}`}
                      >
                        {sec > 0 ? `${sec}s 后重发` : '获取验证码'}
                      </button>
                    }
                  />
                </>
              ) : (
                <>
                  <Field layout="none" autoComplete="username" placeholder="邮箱 / 手机号 / 用户名" value={account} onChange={setAccount} suffix={<User size={16} className="mr-3 shrink-0 text-[var(--text-tertiary)]" />} />
                  <Field
                    layout="none"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="请输入密码"
                    value={pwd}
                    onChange={setPwd}
                    suffix={
                      <button type="button" onClick={() => setShowPwd((s) => !s)} aria-label={showPwd ? '隐藏密码' : '显示密码'} className="mr-1.5 grid size-8 shrink-0 place-items-center rounded-xs text-[var(--text-tertiary)] outline-none transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus-visible:bg-[var(--surface-hover)]">
                        <span key={String(showPwd)} className="login-eye grid">
                          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                        </span>
                      </button>
                    }
                  />
                  <div className="flex items-center justify-between">
                    <Check on={remember} onChange={() => setRemember((r) => !r)} label="记住我" />
                    <a href="#" onClick={(e) => e.preventDefault()} className={`t-body ${linkCls}`}>
                      忘记密码？
                    </a>
                  </div>
                </>
              )}
            </div>

            {/* 同意条款：未勾选时登录禁用，点击禁用按钮让复选框闪烁一次 */}
            <div key={flash} className={`-mx-1.5 mt-5 flex items-start gap-0 rounded-xs px-1.5 py-1 ${flash ? 'login-flash' : ''}`}>
              <Check on={agree} onChange={() => setAgree((a) => !a)} label="" />
              <p className="text-[12px] leading-[1.5] text-[var(--text-secondary)]">
                <span className="cursor-pointer select-none" onClick={() => setAgree((a) => !a)}>
                  我已阅读并同意
                </span>
                <a href="#" onClick={(e) => e.preventDefault()} className={linkCls}>
                  《服务条款》
                </a>
                和
                <a href="#" onClick={(e) => e.preventDefault()} className={linkCls}>
                  《隐私政策》
                </a>
              </p>
            </div>

            <Btn
              type="submit"
              s="lg"
              aria-disabled={disabled}
              aria-busy={loading}
              className={`group relative mt-3 w-full overflow-hidden active:scale-[.98] ${disabled ? '!cursor-not-allowed !bg-surface-3 !text-fg-3 !shadow-none active:scale-100' : ''}`}
            >
              <span aria-hidden className="login-sweep pointer-events-none absolute inset-y-0 left-0 w-full" style={{ background: 'linear-gradient(100deg, transparent 30%, rgba(255,255,255,1) 50%, transparent 70%)' }} />
              {loading && <Loader2 size={16} className="animate-spin" />}
              <span className="relative">{loading ? '登录中…' : '登录'}</span>
            </Btn>
            {msg && (
              <p role="status" className={`field-err mt-2 text-center text-[12px] ${msg.includes('成功') ? 'text-success' : 'text-danger'}`}>
                {msg}
              </p>
            )}
          </form>

          <div className="mt-6 flex items-center gap-3 text-[12px] text-[var(--text-tertiary)]">
            <span className="h-px flex-1 bg-line" />
            其他方式登录
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {brands.map((b) => (
              <Btn key={b.name} type="button" v="outline" className="group/b !bg-[var(--surface)] px-2 !duration-[var(--dur-fast)] !ease-[var(--ease-out)] hover:!bg-[var(--surface-hover)]">
                <span className="grid transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)] group-hover/b:scale-110">{b.icon}</span>
                {b.name}
              </Btn>
            ))}
          </div>

          <p className="t-body mt-6 text-center text-[var(--text-secondary)]">
            还没有账号？
            <a href="#" onClick={(e) => e.preventDefault()} className={linkCls}>
              立即注册
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}

export default Login
