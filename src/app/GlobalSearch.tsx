import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Search, type NavGroup } from '@/aurora-kit'

/* ================= 打开状态（全局单例：入口按钮与 Ctrl+K 共用） ================= */
let shown = false
const subs = new Set<() => void>()
const setShown = (v: boolean) => ((shown = v), subs.forEach((f) => f()))
export const openSearch = () => setShown(true)
const useShown = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => shown)

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const KEY = isMac ? '⌘K' : 'Ctrl+K'
type Tip = (label: string) => { onMouseEnter: (e: MouseEvent<HTMLElement>) => void; onMouseLeave: () => void }

/** 左侧导航顶部搜索入口：展开时为伪输入框（放大镜 + 搜索功能 + 快捷键提示），收起时为放大镜图标按钮 */
export function SearchEntry({ open, tip }: { open: boolean; tip: Tip }) {
  if (!open)
    return (
      <button type="button" onClick={openSearch} {...tip(`搜索功能（${KEY}）`)} aria-label="搜索功能" className="grid size-10 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
        <Search size={16} />
      </button>
    )
  return (
    <button type="button" onClick={openSearch} aria-label="搜索功能" className="flex h-9 w-full items-center gap-2 rounded-sm bg-surface-2 px-2.5 text-left text-[13px] text-fg-3 ring-1 ring-line transition-colors hover:bg-surface-3 hover:text-fg-2">
      <Search size={16} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">搜索功能</span>
      <kbd className="num shrink-0 rounded-xs bg-surface-3 px-1.5 text-[11px] leading-5 font-medium text-fg-3">{KEY}</kbd>
    </button>
  )
}

/** 匹配文字高亮（不区分大小写） */
function Hl({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent text-accent">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}

/**
 * 功能模块全局搜索（居中悬浮面板 + 全屏遮罩）：Ctrl / ⌘ + K 或导航顶部入口唤起；输入实时过滤，结果保留导航分组（无匹配的分组整体隐藏），
 * ↑↓ 选择、Enter 跳转、Esc 关闭（不显示底部快捷键提示行）；无结果时显示兜底提示。点击遮罩关闭。
 */
export function SearchPalette({ groups, onGo }: { groups: NavGroup[]; onGo: (id: string) => void }) {
  const open = useShown()
  const [q, setQ] = useState('')
  const [cur, setCur] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  // 全局快捷键：Ctrl / ⌘ + K 切换
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') (e.preventDefault(), setShown(!shown))
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  useEffect(() => {
    if (!open) return
    setQ('')
    setCur(0)
    requestAnimationFrame(() => input.current?.focus())
  }, [open])

  const key = q.trim().toLowerCase()
  const matched = useMemo(
    () => groups.map((g) => ({ ...g, items: g.items.filter((it) => !key || it.label.toLowerCase().includes(key) || (it.en ?? '').toLowerCase().includes(key)) })).filter((g) => g.items.length),
    [groups, key],
  )
  const flat = matched.flatMap((g) => g.items)
  useEffect(() => setCur(0), [key])
  useEffect(() => list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }), [cur])

  if (!open) return null
  const close = () => setShown(false)
  const go = (id: string) => (close(), onGo(id))
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return e.preventDefault(), close()
    if (!flat.length) return
    if (e.key === 'ArrowDown') (e.preventDefault(), setCur((c) => (c + 1) % flat.length))
    if (e.key === 'ArrowUp') (e.preventDefault(), setCur((c) => (c - 1 + flat.length) % flat.length))
    if (e.key === 'Enter') (e.preventDefault(), go(flat[cur].id))
  }
  let n = -1
  const icon = (it: NavGroup['items'][number], on: boolean): ReactNode => {
    const cls = on ? 'text-accent' : 'text-fg-3'
    return typeof it.icon === 'function' ? it.icon({ size: 16, className: cls }) : <span className={cls}>{it.icon as ReactNode}</span>
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-6 pt-[14vh]" onKeyDown={onKey}>
      <div aria-hidden onClick={close} className="anim-fade-up absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div role="dialog" aria-label="搜索功能" className="anim-fade-down relative flex max-h-[min(560px,72vh)] w-full max-w-[600px] flex-col overflow-hidden rounded-lg bg-[var(--glass)] shadow-[var(--shadow-4)] ring-1 ring-line-2 backdrop-blur-xl">
        {/* 输入区 */}
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
          <Search size={20} className="shrink-0 text-fg-3" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索功能模块，如：资产库、百宝箱" aria-label="搜索功能模块" aria-controls="gs-list" aria-activedescendant={flat[cur] ? `gs-${flat[cur].id}` : undefined} className="min-w-0 flex-1 bg-transparent text-[16px] text-fg outline-none placeholder:text-fg-3" />
          <kbd className="num shrink-0 rounded-xs bg-surface-3 px-1.5 text-[11px] leading-5 text-fg-3">Esc</kbd>
        </div>

        {/* 结果列表：保留导航分组 */}
        <div ref={list} id="gs-list" role="listbox" className="scroll-hover min-h-0 flex-1 overflow-y-auto p-2">
          {matched.length ? (
            matched.map((g) => (
              <div key={g.id} role="group" aria-label={g.label} className="mb-1 last:mb-0">
                <div className="px-2.5 pt-2 pb-1 text-[12px] text-fg-3">{g.label}</div>
                {g.items.map((it) => {
                  const i = ++n
                  const on = i === cur
                  return (
                    <button key={it.id} id={`gs-${it.id}`} type="button" role="option" aria-selected={on} onMouseMove={() => cur !== i && setCur(i)} onClick={() => go(it.id)} className={`flex h-10 w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-[13px] font-medium transition-colors ${on ? 'bg-accent-soft text-accent' : 'text-fg hover:bg-surface-2'}`}>
                      {icon(it, on)}
                      <span className="min-w-0 flex-1 truncate">
                        <Hl text={it.label} q={q.trim()} />
                      </span>
                      {it.en && (
                        <span className={`shrink-0 text-[11px] ${on ? 'text-accent' : 'text-fg-3'}`}>
                          <Hl text={it.en} q={q.trim()} />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          ) : (
            <div className="grid justify-items-center gap-3 px-6 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-fg-3">
                <Search size={24} />
              </span>
              <p className="text-[13px] text-fg-2">未找到相关功能</p>
              <p className="text-[12px] text-fg-3">换个关键词试试，如「画布」「投放」</p>
            </div>
          )}
        </div>

      </div>
    </div>,
    document.body,
  )
}
