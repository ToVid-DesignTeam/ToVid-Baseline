/**
 * 信息反馈 · 全局唯一实现
 * 系统内所有全局提示、站内通知、需确认提醒、活动卡片都必须通过本文件的 API 触发，
 * 由 <FeedbackHost /> 统一渲染位置、层级、时长与动效。禁止在业务代码中自行拼装同类浮层。
 */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AlertTriangle, Bell, CheckCircle2, Info, Loader2, X, XCircle } from './icons'

/* ---------------- 规格常量 ---------------- */
export const FEEDBACK = {
  toast: { duration: 2400, max: 3, top: 24 },
  notify: { duration: 4500, max: 4, width: 360, inset: 24 },
  z: { toast: 90, notify: 85, activity: 80 },
} as const

export type Tone = 'success' | 'info' | 'warning' | 'error' | 'loading'

export const toneStyle: Record<Tone, { icon: typeof Info; fg: string; soft: string; label: string }> = {
  success: { icon: CheckCircle2, fg: 'text-success', soft: 'bg-success/15', label: '成功' },
  info: { icon: Info, fg: 'text-accent', soft: 'bg-accent-soft', label: '信息' },
  warning: { icon: AlertTriangle, fg: 'text-warning', soft: 'bg-warning/15', label: '警告' },
  error: { icon: XCircle, fg: 'text-danger', soft: 'bg-danger/15', label: '错误' },
  loading: { icon: Loader2, fg: 'text-accent', soft: 'bg-accent-soft', label: '处理中' },
}

export function ToneIcon({ tone, size = 16 }: { tone: Tone; size?: number }) {
  const { icon: I, fg } = toneStyle[tone]
  return <I size={size} className={`shrink-0 ${fg} ${tone === 'loading' ? 'animate-spin' : ''}`} />
}

/* ---------------- store ---------------- */
type ToastItem = { id: number; kind: 'toast'; text: string; tone: Tone }
type NotifyItem = { id: number; kind: 'notify'; title: string; desc?: string; tone?: Tone; avatar?: string; time?: string; action?: { label: string; onClick?: () => void } }
type RemindItem = { id: number; kind: 'remind'; title: string; desc?: string; confirm: string; cancel: string; danger?: boolean; resolve: (ok: boolean) => void }
type Item = ToastItem | NotifyItem | RemindItem

let items: Item[] = []
let seq = 0
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const set = (next: Item[]) => {
  items = next
  emit()
}
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f))

export function dismiss(id: number) {
  set(items.filter((i) => i.id !== id))
}

/** 全局提示：轻量结果反馈，顶部居中，自动消失（loading 需手动 update / dismiss） */
export function toast(text: string, tone: Tone = 'success') {
  const id = ++seq
  const list = items.filter((i) => i.kind === 'toast')
  const drop = list.length >= FEEDBACK.toast.max ? list[0].id : -1
  set([...items.filter((i) => i.id !== drop), { id, kind: 'toast', text, tone }])
  if (tone !== 'loading') setTimeout(() => dismiss(id), FEEDBACK.toast.duration)
  return {
    id,
    update(text: string, tone: Tone = 'success') {
      set(items.map((i) => (i.id === id ? { ...i, text, tone } : i)))
      setTimeout(() => dismiss(id), FEEDBACK.toast.duration)
    },
    close: () => dismiss(id),
  }
}
toast.success = (t: string) => toast(t, 'success')
toast.info = (t: string) => toast(t, 'info')
toast.warning = (t: string) => toast(t, 'warning')
toast.error = (t: string) => toast(t, 'error')
toast.loading = (t: string) => toast(t, 'loading')

/** 站内消息通知：右上角堆叠，悬停暂停计时，可带一个文字操作 */
export function notify(n: Omit<NotifyItem, 'id' | 'kind'>) {
  const id = ++seq
  const list = items.filter((i) => i.kind !== 'toast')
  const drop = list.length >= FEEDBACK.notify.max ? list.find((i) => i.kind === 'notify')?.id ?? -1 : -1
  set([...items.filter((i) => i.id !== drop), { ...n, id, kind: 'notify' }])
  return id
}

/** 需确认站内提醒：右上角常驻，不自动消失，必须由用户做出选择；返回用户选择 */
export function remind(r: { title: string; desc?: string; confirm?: string; cancel?: string; danger?: boolean }) {
  return new Promise<boolean>((resolve) => {
    const id = ++seq
    set([...items, { confirm: '确认', cancel: '稍后', ...r, id, kind: 'remind', resolve }])
  })
}

/* ---------------- 视图（页面中展示规范时也复用这些视图） ---------------- */
export function ToastView({ text, tone }: { text: string; tone: Tone }) {
  return (
    <div role="status" className="flex h-10 max-w-[480px] items-center gap-2 rounded-md bg-surface-3 px-3.5 text-[14px] whitespace-nowrap text-fg shadow-[var(--shadow-4)]">
      <ToneIcon tone={tone} />
      <span className="truncate">{text}</span>
    </div>
  )
}

const card = 'relative w-full rounded-lg bg-surface-2 p-4 shadow-[var(--shadow-4)]'

export function NotifyView({ n, onClose }: { n: Omit<NotifyItem, 'id' | 'kind'>; onClose?: () => void }) {
  return (
    <div role="status" className={card}>
      <div className="flex gap-3">
        {n.avatar ? (
          <img src={n.avatar} alt="" className="size-9 shrink-0 rounded-full object-cover" />
        ) : (
          <span className={`grid size-9 shrink-0 place-items-center rounded-full ${toneStyle[n.tone ?? 'info'].soft}`}>
            {n.tone ? <ToneIcon tone={n.tone} size={17} /> : <Bell size={17} className="text-accent" />}
          </span>
        )}
        <div className="min-w-0 flex-1 pr-5">
          <div className="flex items-baseline gap-2">
            <span className="truncate text-[14px] font-semibold">{n.title}</span>
            {n.time && <span className="num shrink-0 text-[12px] text-fg-3">{n.time}</span>}
          </div>
          {n.desc && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-fg-2">{n.desc}</p>}
          {n.action && (
            <button onClick={n.action.onClick} className="mt-2 text-[13px] font-semibold text-accent hover:underline">
              {n.action.label}
            </button>
          )}
        </div>
      </div>
      {onClose && <CloseBtn onClick={onClose} />}
    </div>
  )
}

export function RemindView({ r, onPick }: { r: Omit<RemindItem, 'id' | 'kind' | 'resolve'>; onPick?: (ok: boolean) => void }) {
  return (
    <div role="alertdialog" aria-label={r.title} className={`${card} overflow-hidden`}>
      <span className={`absolute inset-y-0 left-0 w-[3px] ${r.danger ? 'bg-danger' : 'bg-warning'}`} />
      <div className="flex gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-full ${r.danger ? 'bg-danger/15' : 'bg-warning/15'}`}>
          <ToneIcon tone={r.danger ? 'error' : 'warning'} size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold">{r.title}</div>
          {r.desc && <p className="mt-1 text-[13px] leading-relaxed text-fg-2">{r.desc}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button onClick={() => onPick?.(false)} className="h-8 rounded-xs bg-surface-3 px-3 text-[12px] font-semibold whitespace-nowrap text-fg transition-colors hover:bg-line-2">
              {r.cancel}
            </button>
            <button onClick={() => onPick?.(true)} className={`h-8 rounded-xs px-3 text-[12px] font-semibold whitespace-nowrap text-white transition-all hover:brightness-110 ${r.danger ? 'bg-danger' : 'bg-accent'}`}>
              {r.confirm}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CloseBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="关闭" className="absolute top-3 right-3 grid size-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
      <X size={14} />
    </button>
  )
}

/** 活动信息卡片：运营活动 / 新功能推广。可内嵌页面，也可作为右下角浮层 */
export function ActivityCard({ img, tag, title, desc, cta, deadline, onCta, onClose, className = '' }: { img: string; tag: string; title: string; desc: string; cta: string; deadline?: number; onCta?: () => void; onClose?: () => void; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-surface-2 shadow-[var(--shadow-4)] ${className}`}>
      <div className="relative aspect-[2/1] overflow-hidden">
        <img src={img} alt="" className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(10,10,15,.75)] to-transparent" />
        <span className="absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[12px] font-semibold text-white" style={{ background: 'linear-gradient(135deg,#8261FF,#3D7BFF)' }}>
          {tag}
        </span>
        {deadline && <Countdown to={deadline} />}
      </div>
      <div className="p-4">
        <div className="text-[16px] font-bold tracking-[-0.01em]">{title}</div>
        <p className="mt-1 text-[13px] leading-relaxed text-fg-2">{desc}</p>
        <button onClick={onCta} className="mt-3 h-9 w-full rounded-sm bg-accent text-[13px] font-semibold whitespace-nowrap text-white transition-all hover:bg-accent-hover hover:shadow-[var(--shadow-glow)]">
          {cta}
        </button>
      </div>
      {onClose && (
        <button onClick={onClose} aria-label="关闭" className="absolute top-3 right-3 grid size-7 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/60">
          <X size={14} />
        </button>
      )}
    </div>
  )
}

function Countdown({ to }: { to: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = Math.max(0, Math.floor((to - now) / 1000))
  const parts = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60]
  return (
    <div className="absolute bottom-3 left-3 flex items-center gap-1 text-[12px] text-white/80">
      距结束
      {parts.map((v, i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="num rounded-xs bg-black/45 px-1.5 py-0.5 text-[13px] text-white backdrop-blur-md">{String(v).padStart(2, '0')}</span>
          {i === 0 ? '天' : i < 3 ? ':' : ''}
        </span>
      ))}
    </div>
  )
}

/* ---------------- 宿主 ---------------- */
function TimedNotify({ n }: { n: NotifyItem }) {
  const timer = useRef<number>(0)
  const start = () => (timer.current = window.setTimeout(() => dismiss(n.id), FEEDBACK.notify.duration))
  const stop = () => clearTimeout(timer.current)
  useEffect(() => {
    start()
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div onMouseEnter={stop} onMouseLeave={start} className="anim-slide-l">
      <NotifyView n={n} onClose={() => dismiss(n.id)} />
    </div>
  )
}

/** 应用根部挂载一次 */
export function FeedbackHost({ children }: { children?: ReactNode }) {
  const list = useSyncExternalStore(subscribe, () => items)
  // 兼容旧的事件调用：window.dispatchEvent(new CustomEvent('ui8-toast', { detail }))
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<string | { text: string; tone?: Tone }>).detail
      typeof d === 'string' ? toast(d) : toast(d.text, d.tone)
    }
    window.addEventListener('ui8-toast', on)
    return () => window.removeEventListener('ui8-toast', on)
  }, [])
  const toasts = list.filter((i): i is ToastItem => i.kind === 'toast')
  const stack = list.filter((i): i is NotifyItem | RemindItem => i.kind !== 'toast')
  return (
    <>
      {children}
      <div className="pointer-events-none fixed inset-x-0 flex flex-col items-center gap-2" style={{ top: FEEDBACK.toast.top, zIndex: FEEDBACK.z.toast }}>
        {toasts.map((t) => (
          <div key={t.id} className="anim-fade-down pointer-events-auto">
            <ToastView text={t.text} tone={t.tone} />
          </div>
        ))}
      </div>
      <div className="pointer-events-none fixed flex flex-col gap-3" style={{ top: FEEDBACK.notify.inset, right: FEEDBACK.notify.inset, width: FEEDBACK.notify.width, zIndex: FEEDBACK.z.notify }}>
        {stack.map((i) => (
          <div key={i.id} className="pointer-events-auto">
            {i.kind === 'notify' ? (
              <TimedNotify n={i} />
            ) : (
              <div className="anim-slide-l">
                <RemindView
                  r={i}
                  onPick={(ok) => {
                    dismiss(i.id)
                    i.resolve(ok)
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
