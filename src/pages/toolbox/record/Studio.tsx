import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Btn, CheckIcon, FIELD_GAP, Info, Mic as MicIcon, Modal, ModalBody, ModalFoot, Pause, Play, RotateCcw, Square, Tag, TipHead, toast } from '@/aurora-kit'
import { dur } from '../hd/store'
import { Mic, shrink, type MicError, type Player } from './audio'
import { EditableName } from './Name'
import { CPS, SCRIPT, nextName, toLines, type Take } from './store'

type Phase = { k: 'idle' } | { k: 'count' } | { k: 'rec' } | { k: 'review'; take: Take }
export type StudioPhase = Phase['k']

/** 倒计时秒数 */
const COUNT = 5
/** 「完成录音」最短录制时长（秒） */
const MIN_SEC = 5
/** 试听曲目 id（工作台当前录音） */
const TAKE = 'take'

/**
 * 在线录音工作台：初始 → 倒计时准备 → 录制中（KTV 字幕）→ 录制完成确认。
 * 工作台高度固定，状态切换只替换内部内容（淡入），页面不跳动。
 * 麦克风在点击「开始录音」时申请；倒计时期间持有音频流但不录制，倒计时结束才开始录制。
 * bare：嵌入弹窗使用（资产库 · 在线录音）——去掉卡片外框，录制完成后不显示内置保存按钮，
 * 由弹窗底部的保存按钮读取 onPhase 回传的录音结果完成保存。
 * review：录制完成后在音频卡片上方插入的内容（如资产库弹窗的音色名称 / 描述表单），传入时不显示「点击波形可跳转试听」提示，
 * 卡片名称改为只读显示 review.name（名称由外部表单编辑）。
 */
export function Studio({ player, onSave, bare, onPhase, review }: { player: Player; onSave?: (t: Take) => void; bare?: boolean; onPhase?: (k: StudioPhase, take?: Take) => void; review?: { top: ReactNode; name: string } }) {
  const mic = useRef(new Mic()).current
  const [phase, setPhase] = useState<Phase>({ k: 'idle' })
  const [checking, setChecking] = useState(false)
  const [err, setErr] = useState<MicError | null>(null)
  const report = useRef(onPhase)
  report.current = onPhase
  useEffect(() => report.current?.(phase.k, phase.k === 'review' ? phase.take : undefined), [phase])

  // 离开页面时释放麦克风
  useEffect(() => () => mic.release(), [mic])

  const start = async () => {
    setChecking(true)
    const e = await mic.open()
    setChecking(false)
    if (e) return setErr(e)
    setPhase({ k: 'count' })
  }
  const reset = () => {
    mic.release()
    setPhase({ k: 'idle' })
  }
  const discard = (take: Take) => {
    player.stop()
    if (take.file) URL.revokeObjectURL(take.file)
    setPhase({ k: 'idle' })
  }

  let view: ReactNode
  if (phase.k === 'idle') view = <Idle bare={bare} checking={checking} onStart={start} />
  else if (phase.k === 'count') view = <Countdown bare={bare} onCancel={reset} onDone={() => (mic.start(), setPhase({ k: 'rec' }))} />
  else if (phase.k === 'rec')
    view = (
      <Recording
        bare={bare}
        mic={mic}
        text={SCRIPT}
        onAbort={() => (reset(), toast.info('已中断录制，本次进度已清空'))}
        onDone={(take) => (mic.release(), setPhase({ k: 'review', take }))}
      />
    )
  else
    view = (
      <Review
        bare={bare}
        take={phase.take}
        player={player}
        onRetry={() => discard(phase.take)}
        onRename={(name) => setPhase({ k: 'review', take: { ...phase.take, name } })}
        onSave={bare ? undefined : () => (player.stop(), onSave?.(phase.take), setPhase({ k: 'idle' }))}
        top={review?.top}
        fixedName={review?.name}
      />
    )

  // 弹窗 / 抽屉（bare）内高度随内容自适应，避免撑破容器触发多余滚动；独立工作台保持 480 固定高度
  return (
    <section aria-label="录音工作台" className={`relative flex shrink-0 flex-col ${bare ? 'h-fit' : 'h-120 overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]'}`}>
      {/* key 随状态变化：内容整体淡入，外框尺寸不变 */}
      <div key={phase.k} className="anim-fade-up flex min-h-0 flex-1 flex-col">
        {view}
      </div>
      <MicModal
        err={err}
        onClose={() => setErr(null)}
        onRetry={() => (setErr(null), void start())}
        onDemo={() => {
          mic.demo = true
          setErr(null)
          toast.info('已进入演示模式：不会采集真实声音')
          setPhase({ k: 'count' })
        }}
      />
    </section>
  )
}

/* ================= 布局：顶部状态行 / 中央舞台 / 底部操作区 ================= */

type Tone = 'idle' | 'count' | 'rec' | 'done'
const DOT: Record<Tone, string> = { idle: 'bg-fg-3', count: 'bg-warning', rec: 'rec-dot bg-danger', done: 'bg-success' }

function Frame({ tone, status, meta, foot, bare, bodyClass = 'flex-1', children }: { tone: Tone; status: ReactNode; meta?: ReactNode; foot?: ReactNode; bare?: boolean; bodyClass?: string; children: ReactNode }) {
  return (
    <>
      <header className={`flex ${bare ? 'h-11' : 'h-14'} shrink-0 items-center gap-3 px-6`}>
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT[tone]}`} />
        <span className="text-[13px] font-semibold text-fg">{status}</span>
        <span className="ml-auto text-[12px] text-fg-3">{meta}</span>
      </header>
      <div className={`flex min-h-0 flex-col items-center justify-center px-6 ${bodyClass}`}>{children}</div>
      {foot && <footer className={`flex ${bare ? 'h-14' : 'h-20'} shrink-0 items-center justify-center gap-3 px-6`}>{foot}</footer>}
    </>
  )
}

/* ================= 状态 1：初始 ================= */

function Idle({ bare, checking, onStart }: { bare?: boolean; checking: boolean; onStart: () => void }) {
  const chars = SCRIPT.length
  return (
    <Frame
      tone="idle"
      status="待录制"
      bare={bare}
      bodyClass={bare ? 'h-fit grow-0 basis-auto py-4' : 'flex-1'}
      meta={
        <>
          约 <span className="num text-fg-2">{chars}</span> 字 · 预计用时 <span className="num text-fg-2">{dur(chars / CPS)}</span>
        </>
      }
      foot={
        <Btn s="lg" onClick={onStart} disabled={checking} className="!rounded-full px-8">
          <MicIcon size={20} />
          {checking ? '正在检测麦克风' : '开始录音'}
        </Btn>
      }
    >
      <p className="flex items-center gap-2 text-center text-[13px] text-fg-2">
        <Info size={16} className="shrink-0 text-accent" />
        为确保录制效果，请在安静环境中，以正常语速自然地念出字幕上的文字。
      </p>
      <div className="mt-5 w-full max-w-160">
        <div className="rounded-md bg-surface-2 px-6 py-5 text-[16px] leading-8 text-fg">{SCRIPT}</div>
      </div>
    </Frame>
  )
}

/* ================= 状态 2：倒计时准备 ================= */

function Countdown({ bare, onCancel, onDone }: { bare?: boolean; onCancel: () => void; onDone: () => void }) {
  const [n, setN] = useState(COUNT)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    // 显示到 1 后满一秒即开始录制
    const t = setTimeout(() => (n <= 1 ? done.current() : setN(n - 1)), 1000)
    return () => clearTimeout(t)
  }, [n])
  return (
    <Frame tone="count" status="准备中" bare={bare} bodyClass={bare ? 'h-fit grow-0 basis-auto py-2' : 'flex-1'} foot={<Btn v="ghost" onClick={onCancel}>取消</Btn>}>
      <div className={`relative grid ${bare ? 'size-32' : 'size-40'} place-items-center`} role="timer" aria-live="assertive" aria-label={`${n} 秒后开始录音`}>
        <svg aria-hidden viewBox="0 0 160 160" className="absolute inset-0 size-full -rotate-90">
          <circle cx="80" cy="80" r="74" fill="none" strokeWidth="4" className="stroke-surface-3" />
          {/* 每秒走完一圈：随数字重新开始 */}
          <circle key={n} cx="80" cy="80" r="74" fill="none" strokeWidth="4" strokeLinecap="round" pathLength={100} className="rec-ring stroke-accent" />
        </svg>
        <span key={n} className="rec-pop num text-[48px] leading-none font-bold text-fg">
          {n}
        </span>
      </div>
      <div className={`${bare ? 'mt-3' : 'mt-6'} text-[16px] font-semibold text-fg`}>请准备...</div>
      <div className={`${bare ? 'mt-1' : 'mt-2'} text-[12px] text-fg-3`}>倒计时结束后开始录音，字幕会随朗读进度向上滚动</div>
    </Frame>
  )
}

/* ================= 状态 3：录制中（KTV 字幕） ================= */

type RecProps = { bare?: boolean; mic: Mic; text: string; onAbort: () => void; onDone: (t: Take) => void }

/**
 * 字幕推进：按正常语速匀速推进；检测到拾音静默时放慢到约 0.6 倍，让字幕跟随用户的语速。
 * 读完最后一个字后稍作停留自动结束；也可手动「完成录音」。
 */
function Recording({ bare, mic, text, onAbort, onDone }: RecProps) {
  const lines = useMemo(() => toLines(text), [text])
  const total = lines.reduce((s, l) => s + l.length, 0)
  const [pos, setPos] = useState(0)
  const [sec, setSec] = useState(0)
  const st = useRef({ pos: 0, sec: 0, last: 0, end: 0, samples: [] as number[], done: false })
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const finish = async () => {
    const s = st.current
    if (s.done) return
    s.done = true
    const r = await mic.stop()
    doneRef.current({ file: r?.file, ext: r?.ext ?? 'webm', duration: Math.max(1, s.sec), wave: shrink(s.samples), text })
  }
  const finishRef = useRef(finish)
  finishRef.current = finish

  useEffect(() => {
    let raf = 0
    const loop = (now: number) => {
      const s = st.current
      if (s.done) return
      const dt = s.last ? Math.min(0.1, (now - s.last) / 1000) : 0
      s.last = now
      s.sec += dt
      const lv = mic.level(s.sec)
      s.samples.push(lv)
      s.pos = Math.min(total, s.pos + dt * CPS * (mic.demo || lv > 0.08 ? 1 : 0.6))
      setPos(s.pos)
      setSec(s.sec)
      if (s.pos >= total) {
        s.end ||= s.sec
        if (s.sec - s.end > 0.9) return void finishRef.current()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mic, total])

  let acc = 0
  const starts = lines.map((l) => ((acc += l.length), acc - l.length))
  let cur = 0
  while (cur < lines.length - 1 && starts[cur + 1] <= pos) cur++
  const short = sec < MIN_SEC

  return (
    <Frame
      tone="rec"
      bare={bare}
      bodyClass={bare ? 'h-fit grow-0 basis-auto py-1' : 'flex-1'}
      status={
        <span className="flex items-center gap-2">
          录制中 <span className="num text-danger">{dur(sec)}</span>
          {mic.demo && <Tag tone="neutral">演示模式</Tag>}
        </span>
      }
      meta={
        <>
          第 <span className="num text-fg-2">{cur + 1}</span> / <span className="num">{lines.length}</span> 行
        </>
      }
      foot={
        <>
          <Btn v="secondary" onClick={onAbort} className="w-32">
            <Square size={16} className="text-danger" />
            中断录制
          </Btn>
          <LiveWave mic={mic} />
          <span title={short ? `录制满 ${MIN_SEC} 秒后可完成` : undefined} className="flex">
            <Btn onClick={() => void finish()} disabled={short} className="w-32">
              <CheckIcon size={16} />
              完成录音
            </Btn>
          </span>
        </>
      }
    >
      <Lyrics bare={bare} lines={lines} starts={starts} cur={cur} pos={pos} />
    </Frame>
  )
}

const FADE = 'linear-gradient(to bottom, transparent, black 30%, black 70%, transparent)'

/**
 * KTV 字幕：固定 5 行窗口，当前行居中放大；已读部分逐字变为主题色（按字数比例裁切高亮层，平滑扫过），未读保持暗色。
 * 换行时整列向上平移一行。
 */
function Lyrics({ bare, lines, starts, cur, pos }: { bare?: boolean; lines: string[]; starts: number[]; cur: number; pos: number }) {
  return (
    <div className={`relative ${bare ? 'h-55' : 'h-70'} w-full overflow-hidden`} style={{ maskImage: FADE, WebkitMaskImage: FADE }}>
      {/* 行高 h-14（紧凑态 h-11）：当前行位于第 3 行（窗口正中） */}
      <div className="transition-transform duration-500 ease-[var(--ease-ui8)]" style={{ transform: `translateY(calc(${2 - cur} * var(--spacing) * ${bare ? 11 : 14}))` }}>
        {lines.map((l, i) => {
          const p = Math.max(0, Math.min(1, (pos - starts[i]) / l.length))
          const on = i === cur
          return (
            <div key={i} className={`flex ${bare ? 'h-11' : 'h-14'} items-center justify-center`}>
              <span
                className={`relative text-[24px] font-semibold tracking-wide whitespace-nowrap transition-[scale,opacity] duration-500 ease-[var(--ease-ui8)] ${on ? 'scale-100' : i < cur ? 'scale-[0.8] opacity-45' : 'scale-[0.8] opacity-70'}`}
              >
                <span className="text-fg-3">{l}</span>
                <span aria-hidden className="absolute inset-0 text-accent" style={{ clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>
                  {l}
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const BARS = 28

/** 拾音波形：逐帧读取麦克风频谱，直接写入柱高（不经过 React 渲染） */
function LiveWave({ mic }: { mic: Mic }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const loop = (now: number) => {
      const vals = mic.bands(BARS, (now - t0) / 1000)
      box.current?.childNodes.forEach((n, i) => {
        ;(n as HTMLElement).style.height = `${Math.max(10, Math.min(1, vals[i] * 1.25) * 100)}%`
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mic])
  return (
    <div ref={box} role="img" aria-label="正在拾音" className="mx-6 flex h-10 w-56 items-center justify-between">
      {Array.from({ length: BARS }, (_, i) => (
        <span key={i} className="h-[10%] w-1 rounded-full bg-accent transition-[height] duration-75" />
      ))}
    </div>
  )
}

/* ================= 状态 4：录制完成确认 ================= */

function Review({ bare, take, player, onRetry, onRename, onSave, top, fixedName }: { bare?: boolean; take: Take; player: Player; onRetry: () => void; onRename: (name: string) => void; /** 不传时不显示内置保存按钮（弹窗底部保存） */ onSave?: () => void; /** 音频卡片上方的内容，传入时替代试听提示 */ top?: ReactNode; /** 只读名称（由外部表单编辑） */ fixedName?: string }) {
  const track = { id: TAKE, file: take.file, duration: take.duration }
  const t = player.timeOf(TAKE)
  const on = player.isOn(TAKE)
  return (
    <Frame
      tone="done"
      status="录制完成"
      bare={bare}
      bodyClass={top ? 'h-fit grow-0 basis-auto' : 'flex-1'}
      meta={
        <>
          录音时长 <span className="num text-fg-2">{dur(take.duration)}</span>
        </>
      }
      foot={
        onSave && (
          <Btn onClick={onSave}>
            <CheckIcon size={16} />
            确认完成，保存录音
          </Btn>
        )
      }
    >
      <div className="w-full max-w-140">
        {top ? (
          <div className="mb-4 flex flex-col" style={{ gap: FIELD_GAP }}>
            {top}
          </div>
        ) : (
          <p className="mb-3 flex items-center justify-center gap-2 text-[12px] text-fg-3">
            <Info size={14} className="shrink-0" />
            点击波形可跳转试听
          </p>
        )}
        <div className="rounded-lg bg-surface-2 p-6">
          <div className="flex items-center gap-4">
            <Btn aria-label={on ? '暂停' : '播放'} onClick={() => player.toggle(track)} className="!size-12 shrink-0 !rounded-full !px-0">
              {on ? <Pause size={20} /> : <Play size={20} className="translate-x-px" />}
            </Btn>
            <div className="min-w-0 flex-1">
              {fixedName !== undefined ? (
                <div className={`truncate text-[14px] font-semibold ${fixedName ? 'text-fg' : 'text-fg-3'}`}>{fixedName || '未命名音色'}</div>
              ) : (
                <EditableName value={take.name ?? nextName()} onRename={onRename} />
              )}
              <div className="mt-1 truncate text-[12px] text-fg-3">{take.text}</div>
            </div>
            <span className="num shrink-0 text-[13px] text-fg-2">
              <span className={on || t > 0 ? 'text-accent' : ''}>{dur(t)}</span> / {dur(take.duration)}
            </span>
          </div>
          <WaveSeek compact={!!top} wave={take.wave} pct={take.duration ? t / take.duration : 0} onSeek={(f) => player.seek(track, f)} />
        </div>
        {/* 卡片操作：紧贴录音卡片，与主操作「确认完成」分开 */}
        <div className="mt-3 flex items-center justify-center gap-3">
          <Btn v="ghost" s="sm" onClick={onRetry}>
            <RotateCcw size={14} />
            重新录制
          </Btn>
          <Btn v="secondary" s="sm" onClick={() => player.toggle(track)}>
            {on ? <Pause size={14} /> : <Play size={14} />}
            {on ? '暂停试听' : '播放试听'}
          </Btn>
        </div>
      </div>
    </Frame>
  )
}

/** 可点击跳转的波形进度条（左右方向键每次 5%） */
function WaveSeek({ wave, pct, compact, onSeek }: { wave: number[]; pct: number; compact?: boolean; onSeek: (f: number) => void }) {
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    onSeek(pct + (e.key === 'ArrowRight' ? 0.05 : -0.05))
  }
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="试听进度"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
      onKeyDown={key}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        onSeek((e.clientX - r.left) / r.width)
      }}
      className={`mt-5 flex ${compact ? 'h-8' : 'h-16'} cursor-pointer items-center gap-1 rounded-xs outline-none focus-visible:shadow-[var(--shadow-focus)]`}
    >
      {wave.map((v, i) => (
        <span key={i} className={`flex-1 rounded-full transition-colors duration-150 ${(i + 0.5) / wave.length <= pct ? 'bg-accent' : 'bg-fg-3/30'}`} style={{ height: `${v * 100}%` }} />
      ))}
    </div>
  )
}

/* ================= 麦克风不可用：阻断提示 ================= */

const MIC_TEXT: Record<MicError, [string, string]> = {
  denied: ['麦克风权限未开启', '在线录音需要使用麦克风。请在浏览器设置中允许本站访问麦克风，然后重新检测。'],
  nodevice: ['未检测到麦克风', '请连接麦克风或耳机，并确认系统声音设置中已启用输入设备，然后重新检测。'],
  busy: ['麦克风被占用', '麦克风可能正被其他应用（如会议软件）使用，请关闭后重新检测。'],
  unsupported: ['当前环境不支持录音', '请使用最新版 Chrome、Edge 或 Safari，并通过 HTTPS 访问本站后重试。'],
}
const STEPS = ['点击浏览器地址栏左侧的「网站信息 / 锁形」图标', '找到「麦克风」，将权限设置为「允许」', '返回本页，点击「重新检测」']

function MicModal({ err, onClose, onRetry, onDemo }: { err: MicError | null; onClose: () => void; onRetry: () => void; onDemo: () => void }) {
  // 关闭动画期间保留上一次的内容
  const [last, setLast] = useState(err)
  if (err && err !== last) setLast(err)
  const cur = err ?? last ?? 'denied'
  const [title, desc] = MIC_TEXT[cur]
  return (
    <Modal open={!!err} onClose={onClose} size="md" label={title}>
      <TipHead tone="warning" title={title} />
      <ModalBody>
        <p className="text-[13px] leading-relaxed text-fg-2">{desc}</p>
        {cur === 'denied' && (
          <ol className="mt-4 flex flex-col gap-3 rounded-md bg-surface-2 p-4">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-[13px] whitespace-nowrap text-fg-2">
                <span className="num grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        )}
      </ModalBody>
      {/* 原型环境（如嵌入式预览）可能无法授权麦克风：提供不采集声音的演示流程 */}
      <ModalFoot
        note={
          <Btn v="ghost" s="sm" onClick={onDemo}>
            演示模式体验
          </Btn>
        }
      >
        <Btn v="ghost" onClick={onClose}>
          我知道了
        </Btn>
        <Btn onClick={onRetry}>重新检测</Btn>
      </ModalFoot>
    </Modal>
  )
}
