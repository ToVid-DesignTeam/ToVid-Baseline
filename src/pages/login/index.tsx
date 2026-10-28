import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, Check, Eye, EyeOff, Field, Key, Loader2, Lock, Smartphone, User, WxLogoFullLight, WxLogoMarkLight, toast, type LucideIcon } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { setTheme, type Theme } from '@/app/theme'
import { NebulaBackdrop } from './NebulaBackdrop'

/**
 * 登录页（#/login，全屏，不显示导航）：「极光星云」动态背景铺满整屏（--canvas-bg 深空底），
 * 其上左侧为悬浮的 9:16 品牌视频卡片（距顶 / 底 / 左 20px，圆角 xl；无实线描边，靠顶部渐隐高光 + 5% 白色内切边 +
 * --shadow-xl 弥散投影浮起），右侧剩余空间（四周 20px）居中登录表单。窄屏（< 768）隐藏视频卡片，表单居中。
 * 登录页只有深色主题：进入时把全局主题锁定为深色（toast 等挂在 body 上的浮层同样为深色），离开时恢复用户原先的主题。
 * 品牌视频自动播放 / 静音 / 循环 / 无控件；减少动态效果、省流量或弱网时降级为封面静态图。
 */

/** 品牌背景视频与封面（替换为正式的 AI 生成竖屏短片时只需修改这里） */
const BRAND_VIDEO = 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4'
const BRAND_POSTER = 'https://images.unsplash.com/photo-1634481298300-00a65c50a3da?auto=format&fit=crop&w=1080&h=1920&q=80'
const BRAND = '万象拓影'

type Mode = 'phone' | 'account'
const MODES: { k: Mode; name: string }[] = [
  { k: 'phone', name: '手机登录' },
  { k: 'account', name: '账号登录' },
]
const PHONE_RE = /^1[3-9]\d{9}$/
const digits = (n: number) => (v: string) => v.replace(/\D/g, '').slice(0, n)
const COUNTDOWN = 60

/** 视口宽度不足时隐藏左侧品牌区（登录页不在 GridLayout 内，按窗口宽度判断） */
const BRAND_MIN = 768
function useWide() {
  const [wide, setWide] = useState(() => window.innerWidth >= BRAND_MIN)
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= BRAND_MIN)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return wide
}

/** 登录页期间锁定深色主题；首帧绘制前生效，避免浅色闪烁 */
function useDarkOnly() {
  const prev = useRef<Theme>(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
  useLayoutEffect(() => {
    const keep = prev.current
    setTheme('dark')
    return () => setTheme(keep)
  }, [])
}

export default function LoginPage() {
  useDarkOnly()
  const wide = useWide()
  return (
    <div className="relative isolate flex h-screen min-h-[600px] w-full overflow-hidden bg-[var(--canvas-bg)]">
      <NebulaBackdrop />
      {wide && <BrandPane />}
      <main className="relative flex min-w-0 flex-1 items-center justify-center overflow-y-auto p-5">
        {/* 表单后方柔和暗区：随表单区域居中，保证文字对比度 */}
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 46% 38% at 50% 50%, color-mix(in srgb, var(--canvas-bg) 40%, transparent) 0%, transparent 100%)' }} />
        <LoginForm showMark={!wide} />
      </main>
    </div>
  )
}

/* ======================= 左侧品牌区 ======================= */

/** 是否使用静态封面：系统开启「减少动态效果」、省流量模式或 2G / 3G 弱网 */
function useStaticMedia() {
  const check = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    return reduce || !!c?.saveData || ['slow-2g', '2g', '3g'].includes(c?.effectiveType ?? '')
  }
  const [lite, setLite] = useState(check)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const c = (navigator as Navigator & { connection?: EventTarget }).connection
    const on = () => setLite(check())
    mq.addEventListener('change', on)
    c?.addEventListener?.('change', on)
    return () => (mq.removeEventListener('change', on), c?.removeEventListener?.('change', on))
  }, [])
  return lite
}

function BrandPane() {
  const lite = useStaticMedia()
  const [failed, setFailed] = useState(false)
  const still = lite || failed
  return (
    <aside
      aria-label={`${BRAND} 品牌展示`}
      className="relative isolate my-5 ml-5 h-[calc(100%-2.5rem)] aspect-[9/16] self-start min-w-[340px] max-w-[46%] shrink-0 overflow-hidden rounded-xl bg-bg shadow-[var(--shadow-xl)] [transform:translateZ(0)]"
    >
      {/* 卡片高度随屏幕（上下各留 20px），宽度按 9:16 推算；受最小 / 最大宽度约束时由 object-cover 裁切保持竖屏观感。
          translateZ 让 Safari 正确按圆角裁切视频 */}
      <img src={BRAND_POSTER} alt="" aria-hidden className="absolute inset-0 size-full object-cover" />
      {!still && <video src={BRAND_VIDEO} poster={BRAND_POSTER} autoPlay muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" aria-hidden tabIndex={-1} onError={() => setFailed(true)} className="pointer-events-none absolute inset-0 size-full object-cover" />}
      {/* 遮罩：上下压暗保证 Logo 与版权文字清晰，叠加极淡品牌色 */}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/10 to-black/65" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-tr from-accent/20 via-transparent to-transparent mix-blend-screen" />

      <div className="relative flex h-full flex-col justify-between p-8">
        {/* 点击 Logo 返回落地页 */}
        <button type="button" onClick={() => navigate('landing')} aria-label={`返回${BRAND}官网`} className="self-start rounded-sm transition-opacity hover:opacity-80">
          <WxLogoFullLight size={32} />
        </button>
        <p className="text-[12px] text-white/55">© 2026 {BRAND}. All rights reserved.</p>
      </div>
      {/* 玻璃边缘（叠在视频之上，阴影画在背景层会被视频盖住）：5% 白色内切边 + 顶部 15% 白色高光、两端渐隐 */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-white/5 ring-inset" />
      <span aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
    </aside>
  )
}

/* ======================= 登录表单 ======================= */

function LoginForm({ showMark }: { showMark: boolean }) {
  const [mode, setMode] = useState<Mode>('phone')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [sec, setSec] = useState(0)
  const [account, setAccount] = useState('')
  const [pwd, setPwd] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [remember, setRemember] = useState(true)
  const [agree, setAgree] = useState(false)
  const [agreeErr, setAgreeErr] = useState(0)
  const [err, setErr] = useState<{ phone?: string; code?: string; account?: string; pwd?: string }>({})
  const [loading, setLoading] = useState(false)
  const codeRef = useRef<HTMLInputElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (sec <= 0) return
    const t = window.setTimeout(() => setSec((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [sec])
  useEffect(() => () => clearTimeout(timer.current), [])

  const phoneOk = PHONE_RE.test(phone)
  const sendCode = () => {
    if (sec > 0 || !phoneOk) return
    setSec(COUNTDOWN)
    setErr((e) => ({ ...e, phone: undefined }))
    codeRef.current?.focus()
    toast.success(`验证码已发送至 ${phone.slice(0, 3)}****${phone.slice(7)}`)
  }

  const switchMode = (m: Mode) => {
    if (m === mode) return
    setMode(m)
    setErr({})
  }

  const submit = () => {
    if (loading) return
    const e: typeof err =
      mode === 'phone'
        ? { phone: !phone ? '请输入手机号' : !phoneOk ? '请输入正确的 11 位手机号' : undefined, code: code.length !== 6 ? '请输入 6 位验证码' : undefined }
        : { account: !account.trim() ? '请输入账号' : undefined, pwd: !pwd ? '请输入密码' : undefined }
    setErr(e)
    // 协议校验：未勾选时温和提示并阻止提交
    if (!agree) setAgreeErr((n) => n + 1)
    if (!agree || Object.values(e).some(Boolean)) return
    setLoading(true)
    timer.current = window.setTimeout(() => {
      setLoading(false)
      toast.success('登录成功，欢迎回来')
      // 登录后默认进入万象智作（空路径会回到落地页，故显式指定；直接写 id 避免与路由表循环引用）
      navigate('smart-create')
    }, 1200)
  }

  const idx = MODES.findIndex((m) => m.k === mode)

  return (
    <div className="login-card relative isolate w-full max-w-[480px] rounded-lg bg-surface/[0.28] p-9 shadow-[var(--shadow-3)]">
      {/* 玻璃底：surface 28% 底色 + 40px 背景模糊（把背后的极光化为柔和色块，保证文字清晰），模糊放在 -z-10 衬底上（容器 isolate，衬底位于底色之上、内容之下）—— 若直接加在容器上，容器会成为内部输入框的 Backdrop Root，输入框就透不出背后的极光 */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-lg backdrop-blur-2xl" />
      {/* 玻璃反光：左上斜向光泽 + 顶部 20% 白色受光边（两端渐隐）+ 底部隐约的反射线 */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-br from-fg/[0.06] via-transparent to-transparent" />
      <span aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <span aria-hidden className="pointer-events-none absolute inset-x-16 bottom-0 h-px bg-gradient-to-r from-transparent via-fg/10 to-transparent" />
      {/* 窄屏左侧品牌区隐藏时，在表单上方补充 Logo */}
      {showMark && (
        <div className="mb-8">
          <WxLogoMarkLight size={40} />
        </div>
      )}

      <h1 className="t-h3 text-fg">欢迎回来</h1>
      <p className="mt-2 text-[14px] text-fg-2">登录您的账户，继续精彩创作</p>

      {/* 登录方式：分段选项卡（同规范「分段」样式），选中项为半透明主题色底并浮起 */}
      <div role="tablist" aria-label="登录方式" className="relative mt-8 grid grid-cols-2 rounded-sm border border-fg/15 bg-surface/40 p-1 backdrop-blur-lg">
        <span aria-hidden className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/2)] rounded-xs bg-accent/25 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)]" style={{ transform: `translateX(${idx * 100}%)` }} />
        {MODES.map((m) => (
          <Btn key={m.k} type="button" role="tab" aria-selected={mode === m.k} v="ghost" s="sm" onClick={() => switchMode(m.k)} className={`relative z-10 !h-9 !text-[13px] hover:!bg-transparent active:!bg-transparent ${mode === m.k ? '!text-fg' : '!text-fg-3 hover:!text-fg-2'}`}>
            {m.name}
          </Btn>
        ))}
      </div>

      <form
        noValidate
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {/* 切换登录方式时输入区淡入切换 */}
        <div key={mode} className="login-pane flex flex-col gap-4">
          {mode === 'phone' ? (
            <>
              <IconField icon={Smartphone} error={!!err.phone}>
                <Field layout="none" type="tel" inputMode="tel" autoComplete="tel" placeholder="请输入手机号" value={phone} format={digits(11)} state={err.phone ? 'error' : 'default'} error={err.phone} onChange={(v) => (setPhone(v), err.phone && setErr((e) => ({ ...e, phone: undefined })))} />
              </IconField>
              <div>
                <IconField icon={Key} error={!!err.code}>
                  <Field
                    layout="none"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="请输入验证码"
                    value={code}
                    format={digits(6)}
                    inputRef={codeRef}
                    state={err.code ? 'error' : 'default'}
                    error={err.code}
                    onChange={(v) => (setCode(v), err.code && setErr((e) => ({ ...e, code: undefined })))}
                    suffix={
                      <Btn type="button" v="ghost" s="sm" disabled={sec > 0 || !phoneOk} onClick={sendCode} title={!phoneOk && sec === 0 ? '请先输入正确的手机号' : undefined} className={`num mr-1 !h-8 !px-2.5 !text-[13px] ${sec > 0 || !phoneOk ? '' : '!text-accent hover:!bg-accent-soft'}`}>
                        {sec > 0 ? `${sec}s 后重试` : '获取验证码'}
                      </Btn>
                    }
                  />
                </IconField>
                <p className="mt-2 flex h-5 items-center text-[12px] text-fg-3">未注册的手机号验证后将自动创建新账号</p>
              </div>
            </>
          ) : (
            <>
              <IconField icon={User} error={!!err.account}>
                <Field layout="none" autoComplete="username" placeholder="请输入账号" value={account} state={err.account ? 'error' : 'default'} error={err.account} onChange={(v) => (setAccount(v), err.account && setErr((e) => ({ ...e, account: undefined })))} />
              </IconField>
              <div>
                <IconField icon={Lock} error={!!err.pwd}>
                  <Field
                    layout="none"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="请输入密码"
                    value={pwd}
                    state={err.pwd ? 'error' : 'default'}
                    error={err.pwd}
                    onChange={(v) => (setPwd(v), err.pwd && setErr((e) => ({ ...e, pwd: undefined })))}
                    suffix={
                      <Btn type="button" v="ghost" s="sm" aria-label={showPwd ? '隐藏密码' : '显示密码'} title={showPwd ? '隐藏密码' : '显示密码'} onClick={() => setShowPwd((s) => !s)} className="mr-1 !size-8 !px-0 !text-fg-3 hover:!text-fg">
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </Btn>
                    }
                  />
                </IconField>
                <div className="mt-2 flex h-5 items-center justify-between">
                  <span className="text-fg-3 [&_label]:gap-1.5 [&_label]:text-[12px]">
                    <Check on={remember} onChange={() => setRemember((r) => !r)} label="记住我" />
                  </span>
                  <Btn type="button" v="ghost" s="sm" onClick={() => toast.info('请联系管理员重置密码，或使用手机验证码登录')} className="!h-auto !px-0 !text-[12px] !font-normal !text-fg-3 hover:!bg-transparent hover:!text-accent">
                    忘记密码？
                  </Btn>
                </div>
              </div>
            </>
          )}
        </div>

        {/* 主按钮：实心主题紫 + 环境光投影（violet 30%，下移 8px、32px 柔化，等效 0 8px 32px），像漂浮在星云中；悬停时投影增强 */}
        <div className="group/cta relative mt-6">
          <span aria-hidden className="pointer-events-none absolute inset-0 translate-y-2 rounded-sm bg-violet/30 blur-lg transition-colors duration-300 ease-[var(--ease-ui8)] group-hover/cta:bg-violet/45" />
          <Btn type="submit" s="lg" aria-busy={loading} className="relative w-full overflow-hidden">
            {/* 顶部高光边：像玻璃体的受光面 */}
            <span aria-hidden className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? '登录中…' : mode === 'phone' ? '登录 / 注册' : '登录'}
          </Btn>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-fg-3">
          <span className="origin-right scale-[.85]">
            <Check on={agree} error={agreeErr > 0 && !agree} onChange={() => setAgree((a) => !a)} label="" />
          </span>
          <span>
            <span className="cursor-pointer select-none" onClick={() => setAgree((a) => !a)}>
              登录即表示您同意
            </span>
            <DocLink>服务条款</DocLink>和<DocLink>隐私政策</DocLink>
          </span>
        </div>
        {/* 协议未勾选：协议行下方温和红字提示（不预留高度，按钮与输入区保持紧凑） */}
        {agreeErr > 0 && !agree && (
          <p key={agreeErr} role="alert" className="field-err mt-2 text-center text-[12px] text-danger">
            请先阅读并同意服务条款和隐私政策
          </p>
        )}
      </form>
    </div>
  )
}

/** 只保留 padding 区域（1px 描边环）：内容区与边框区做差集遮罩 */
const RING_ONLY = {
  maskImage: 'linear-gradient(black, black), linear-gradient(black, black)',
  maskClip: 'content-box, border-box',
  maskComposite: 'exclude',
  WebkitMaskImage: 'linear-gradient(black, black), linear-gradient(black, black)',
  WebkitMaskClip: 'content-box, border-box',
  WebkitMaskComposite: 'xor',
} as const

/** 系统开启“减少动态效果”时，描边流光停在静态位置 */
const REDUCED_MOTION = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * 带左侧前缀图标的输入框：包裹 Field（layout=none），图标在聚焦时高亮为主题色。
 * - 登录页例外：框体加高到 50px（规范默认控件高度 40）。
 * - 毛玻璃（.login-glass，见 src/index.css）：surface 40% 半透明深底 + 16px 背景模糊 + 22% 前景色细描边，透出背后极光。
 * - 描边流光（规范动效 .spin-border）仅用于聚焦态：聚焦时衬在框体下方，框体描边透明并只绘制内容区背景，
 *   露出 1px 旋转渐变描边（.is-focus：1.6s / 圈），替代 Field 自带的聚焦描边。
 *   因框体半透明，流光层用遮罩只保留 1px 描边环（否则渐变会透进框内）；柔光环改由框体自身的 ring + --shadow-glow 绘制。
 *   未聚焦时保持 Field 默认描边；错误态不显示流光，保留规范的红色描边与光环。
 */
function IconField({ icon: I, error, children }: { icon: LucideIcon; error?: boolean; children: ReactNode }) {
  const [focus, setFocus] = useState(false)
  const sweep = focus && !error
  const frame = `login-glass ${sweep ? 'is-sweep [&>div>div:first-child]:shadow-[var(--shadow-glow)]' : ''} ${error ? 'is-error' : ''}`
  return (
    <div
      className={`group/i relative [&_input]:pl-10 ${frame}`}
      onFocus={() => setFocus(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocus(false)}
    >
      {sweep && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[50px]">
          <div className={`spin-border is-focus h-full !shadow-none ${REDUCED_MOTION ? 'is-paused' : ''}`} style={RING_ONLY} />
        </div>
      )}
      <span aria-hidden className="pointer-events-none absolute top-0 left-3.5 z-10 flex h-[50px] items-center text-fg-3 transition-colors group-focus-within/i:text-accent">
        <I size={16} />
      </span>
      {children}
    </div>
  )
}

function DocLink({ children }: { children: string }) {
  return (
    <Btn type="button" v="ghost" s="sm" onClick={() => toast.info(`《${children}》即将开放查看`)} className="!h-auto !px-0.5 !text-[12px] !text-accent hover:!bg-transparent hover:underline underline-offset-2">
      {children}
    </Btn>
  )
}
