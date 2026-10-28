import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AuroraBg, Btn, ExternalLink, LogOut, Menu, MenuItem, Ring, ShieldCheck, Users, WxAdCompass } from '@/aurora-kit'
import type { Account } from './data'

/** 账户菜单最多完整显示的选项数：露出半个提示可滚动 */
const VISIBLE = 7.5

/**
 * 千川账户切换（样式同顶栏 Dropdown）：菜单与按钮左对齐，最多显示 7.5 个账户，超出部分滚动（不显示滚动条）；
 * 底部固定「退出登录」。
 */
export function AccountSwitch({ accounts, value, onChange, onLogout }: { accounts: Account[]; value: string; onChange: (id: string) => void; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const [max, setMax] = useState<number>()
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const cur = accounts.find((a) => a.id === value) ?? accounts[0]
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => (document.removeEventListener('pointerdown', down), document.removeEventListener('keydown', key))
  }, [open])
  // 按实际选项高度计算可视高度，并把当前账户滚动到可见区域
  useLayoutEffect(() => {
    const el = list.current
    if (!open || !el) return
    const item = el.firstElementChild as HTMLElement | null
    if (item) setMax(item.offsetHeight * VISIBLE)
    ;(el.children[accounts.indexOf(cur)] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' })
  }, [open, accounts, cur])
  const pick = (id: string) => (onChange(id), setOpen(false))
  return (
    <div ref={root} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`千川账户：${cur.name}`}
        className={`flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-3 text-[13px] whitespace-nowrap transition-colors ${open ? 'bg-accent-soft text-accent' : 'bg-surface text-fg-2 shadow-[var(--shadow-card)] hover:bg-surface-2 hover:text-fg'}`}
      >
        <Users size={16} />
        <span className="font-medium text-fg">{cur.name}</span>
      </button>
      {open && (
        <Menu className="left-0">
          <div ref={list} role="menu" aria-label="切换千川账户" className="overflow-y-auto overscroll-contain" style={{ maxHeight: max }}>
            {accounts.map((a) => (
              <MenuItem key={a.id} on={a.id === cur.id} onClick={() => pick(a.id)}>
                {a.name}
              </MenuItem>
            ))}
          </div>
          <div role="separator" className="mx-1 my-1 h-px bg-line" />
          <MenuItem onClick={() => (setOpen(false), onLogout())}>
            <LogOut size={14} className="text-fg-3" />
            退出登录
          </MenuItem>
        </Menu>
      )}
    </div>
  )
}

/** 便当盒图表卡片：标题 + 说明 + 右侧工具 */
export function ChartCard({ title, desc, tools, children, className = '', style }: { title: string; desc?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-lg bg-surface p-5 shadow-[var(--shadow-card)] ${className}`} style={style}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="text-[14px] font-semibold tracking-[-0.01em] text-fg">{title}</div>
          {desc && <div className="mt-1 text-[12px] text-fg-3">{desc}</div>}
        </div>
        {tools && <div className="flex shrink-0 items-center gap-2">{tools}</div>}
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  )
}

/** 分段切换（Btn 组合）：当前项 secondary，其余 ghost */
export function Seg<T extends string>({ options, value, onChange, label }: { options: readonly { k: T; name: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex shrink-0 items-center gap-0.5 rounded-sm bg-surface-2 p-0.5">
      {options.map((o) => (
        <Btn key={o.k} role="radio" aria-checked={o.k === value} v={o.k === value ? 'secondary' : 'ghost'} s="sm" onClick={() => onChange(o.k)} className={o.k === value ? 'shadow-[var(--shadow-1)]' : ''}>
          {o.name}
        </Btn>
      ))}
    </div>
  )
}

const progressCss = `
@keyframes ac-progress { from { transform: scaleX(0) } 60% { transform: scaleX(.72) } to { transform: scaleX(.94) } }
@keyframes ac-shine { from { transform: translateX(-100%) } to { transform: translateX(300%) } }
`
/** 同步中：页面顶部细进度条 */
export function SyncProgress({ on }: { on: boolean }) {
  if (!on) return null
  return (
    <div role="progressbar" aria-label="正在同步数据" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden">
      <style>{progressCss}</style>
      <div className="relative h-full origin-left bg-accent shadow-[var(--shadow-glow)]" style={{ animation: 'ac-progress 2.2s cubic-bezier(.2,.8,.2,1) forwards' }}>
        <span className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-fg/60 to-transparent" style={{ animation: 'ac-shine 1.1s linear infinite' }} />
      </div>
    </div>
  )
}

/** 未绑定千川账号：全模块拦截态 */
export function ConnectGate({ authorizing, onBind }: { authorizing: boolean; onBind: () => void }) {
  return (
    <div className="anim-fade-up relative isolate flex flex-col items-center px-6 text-center">
      {/* 柔和底衬：在骨架屏之上托住文案，保证可读性 */}
      <span aria-hidden className="pointer-events-none absolute -inset-x-24 -inset-y-16 -z-10" style={{ background: 'radial-gradient(closest-side, var(--bg) 55%, transparent)' }} />
      <div className="relative grid size-56 place-items-center">
        <span className="absolute inset-0 rounded-full bg-accent-soft opacity-40" />
        <span className="absolute inset-7 rounded-full bg-accent-soft opacity-70" />
        <div className="relative grid size-28 place-items-center overflow-hidden rounded-full bg-surface shadow-[var(--shadow-glow)]">
          <AuroraBg speed={1.4} />
          <WxAdCompass size={48} className="relative text-fg" />
        </div>
        <span className="absolute top-8 right-6 grid size-10 place-items-center rounded-full bg-surface-3 text-success shadow-[var(--shadow-2)]">
          <ShieldCheck size={20} />
        </span>
      </div>
      <div className="mt-8 text-[24px] font-bold tracking-[-0.02em] text-fg">连接千川，开启投放罗盘</div>
      <p className="mt-3 text-[14px] text-fg-2">实时洞察投放数据，深度拆解素材表现</p>
      <Btn s="lg" className="mt-8" disabled={authorizing} onClick={onBind}>
        {authorizing ? <Ring size={16} stroke={2} /> : <ExternalLink size={16} />}
        {authorizing ? '正在等待千川授权…' : '前往绑定千川账号'}
      </Btn>
      <p className="mt-4 text-[12px] text-fg-3">授权页请将账户范围选为「当前用户全量账户」，已同步你名下全部可用投放账户</p>
    </div>
  )
}
