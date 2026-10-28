import { useState, type MouseEvent, type ReactNode } from 'react'
import type { GridState } from '../grid-kit'
import { Icon } from './ui'
import { AuroraLogo } from './logo'

export type NavItem = { id: string; label: string; en?: string; icon: ReactNode | ((p: { size: number; className: string }) => ReactNode) }
export type NavGroup = { id: string; label: string; items: NavItem[] }

/**
 * 应用左侧导航：放入 <GridLayout nav={(g) => <AppNav g={g} … />}>。
 * 展开 240 / 折叠 64（仅图标 + 悬浮提示）；覆盖式状态下点击项目后自动收起。
 */
export function AppNav({ g, groups, active, onGo, brand = 'Aurora UI', logo, footer, empty }: { g: GridState; groups: NavGroup[]; active: string; onGo: (id: string) => void; brand?: string; logo?: ReactNode; footer?: (open: boolean, tip: (label: string) => { onMouseEnter: (e: MouseEvent<HTMLElement>) => void; onMouseLeave: () => void }) => ReactNode; empty?: ReactNode }) {
  const open = g.navOpen
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null)
  const tipFor = (label: string) => ({
    onMouseEnter: (e: MouseEvent<HTMLElement>) => {
      if (open) return
      const r = e.currentTarget.getBoundingClientRect()
      setTip({ label, top: r.top + r.height / 2 })
    },
    onMouseLeave: () => setTip(null),
  })
  const go = (id: string) => {
    onGo(id)
    if (g.overlay) g.setNavOpen(false)
  }
  const renderIcon = (it: NavItem, on: boolean) => {
    const cls = on ? 'text-accent' : 'text-fg-3 transition-colors group-hover:text-fg-2'
    const size = open ? 15 : 17
    return typeof it.icon === 'function' ? it.icon({ size, className: cls }) : typeof it.icon === 'string' ? <Icon name={it.icon} size={size} className={cls} /> : <span className={cls}>{it.icon}</span>
  }
  const visible = groups.filter((grp) => grp.items.length)

  return (
    <div className="group/nav flex h-full flex-col" style={{ width: g.navShown }}>
      <div className={`flex h-14 shrink-0 items-center border-b border-line ${open ? 'gap-2 pr-3 pl-4' : 'justify-center'}`}>
        {open || !g.canToggle ? (
          logo ?? <AuroraLogo size={32} />
        ) : (
          /* 折叠时：悬浮 LOGO 位置，LOGO 淡出并替换为展开按钮 */
          <button
            onClick={() => {
              setTip(null)
              g.toggleNav()
            }}
            {...tipFor('展开导航')}
            aria-label="展开导航"
            className="group/logo relative grid size-10 place-items-center rounded-sm transition-colors hover:bg-surface-2"
          >
            <span className="grid place-items-center transition-opacity duration-200 ease-[var(--ease-ui8)] group-hover/logo:opacity-0">{logo ?? <AuroraLogo size={32} />}</span>
            <span className="absolute inset-0 grid place-items-center text-fg-2 opacity-0 transition-opacity duration-200 ease-[var(--ease-ui8)] group-hover/logo:opacity-100">
              <Icon name="sidebar" size={16} />
            </span>
          </button>
        )}
        {open && <div className="min-w-0 flex-1 truncate text-[14px] font-extrabold tracking-[-0.03em]">{brand}</div>}
        {g.canToggle ? (
          open && (
            <button
              onClick={() => {
                setTip(null)
                g.toggleNav()
              }}
              aria-label="收起导航"
              className="grid size-8 shrink-0 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <Icon name="sidebar" size={15} />
            </button>
          )
        ) : (
          open && (
            /* > 1920 常驻展开：不显示收起操作 */
            g.mode !== "wide" && (
              <div {...tipFor('< 1280 锁定折叠')} className="grid size-8 shrink-0 place-items-center text-fg-3 opacity-50">
                <Icon name="sidebar" size={15} />
              </div>
            )
          )
        )}
      </div>

      <nav className={`flex-1 overflow-x-hidden overflow-y-auto ${open ? 'p-2' : 'px-3 py-2'}`}>
        {visible.map((grp, gi) => (
          <div key={grp.id} className="mb-3">
            {open ? <div className="truncate px-2.5 pt-2 pb-1.5 text-[12px] font-semibold tracking-[0.06em] text-fg-3 uppercase">{grp.label}</div> : gi > 0 && <div className="mx-auto my-2 h-px w-6 bg-line" />}
            {grp.items.map((it) => {
              const on = it.id === active
              return [
                <button
                  key={it.id}
                  onClick={() => go(it.id)}
                  {...tipFor(it.label)}
                  aria-label={it.label}
                  aria-current={on ? 'page' : undefined}
                  className={`group relative flex items-center rounded-sm text-left text-[13px] font-semibold transition-all duration-200 ease-[var(--ease-ui8)] ${open ? 'h-10 w-full gap-2.5 px-2.5' : 'size-10 justify-center'} mb-0.5 last:mb-0 ${on ? 'bg-[var(--nav-active)] text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}
                >
                  {on && <span className="absolute top-2 bottom-2 left-0 w-[2px] rounded-r-full bg-accent" />}
                  {renderIcon(it, on)}
                  {open && (
                    <>
                      <span className="min-w-0 flex-1 truncate">{it.label}</span>
                      {it.en && <span className={`shrink-0 text-[10.5px] font-medium ${on ? 'text-accent' : 'text-fg-3'}`}>{it.en}</span>}
                    </>
                  )}
                </button>
                ,
                it.id === 'ad-compass' ? (
                  <button
                    key="test"
                    type="button"
                    aria-label="测试"
                    aria-disabled="true"
                    {...tipFor('测试')}
                    className={`group relative mb-0.5 flex cursor-default items-center rounded-sm text-left text-[13px] font-semibold text-fg-2 ${open ? 'h-10 w-full gap-2.5 px-2.5' : 'size-10 justify-center'}`}
                  >
                    <Icon name="sparkle" size={open ? 15 : 17} className="text-fg-3" />
                    {open && <span className="min-w-0 flex-1 truncate">测试</span>}
                  </button>
                ) : null,
              ]
            })}
          </div>
        ))}
        {!visible.length && open && empty}
      </nav>

      {footer && <div className={`shrink-0 space-y-2 border-t border-line ${open ? 'p-3' : 'flex flex-col items-center px-3 py-3'}`}>{footer(open, tipFor)}</div>}

      {tip && !open && (
        <div className="anim-fade-up pointer-events-none fixed z-[70] -translate-y-1/2 rounded-xs bg-surface-3 px-2 py-1 text-[12px] font-semibold whitespace-nowrap text-fg shadow-[var(--shadow-3)]" style={{ left: g.navShown + 8, top: tip.top }}>
          {tip.label}
        </div>
      )}
    </div>
  )
}

/** 深 / 浅主题切换，配合 AppNav footer 使用 */
export function ThemeSwitch({ open, theme, setTheme, tip }: { open: boolean; theme: 'dark' | 'light'; setTheme: (t: 'dark' | 'light') => void; tip?: (label: string) => object }) {
  return open ? (
    <div className="flex rounded-sm bg-surface-2 p-1">
      {(['dark', 'light'] as const).map((t) => (
        <button key={t} onClick={() => setTheme(t)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xs py-1.5 text-[12px] font-semibold transition-all duration-200 ${theme === t ? 'bg-surface-3 text-fg shadow-[var(--shadow-1)]' : 'text-fg-3 hover:text-fg-2'}`}>
          <Icon name={t === 'dark' ? 'moon' : 'sun'} size={13} />
          {t === 'dark' ? '深色' : '浅色'}
        </button>
      ))}
    </div>
  ) : (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} {...(tip?.(theme === 'dark' ? '切换浅色' : '切换深色') ?? {})} aria-label="切换主题" className="grid size-10 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
      <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={17} />
    </button>
  )
}
