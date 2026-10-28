import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpDown, Check, ChevronRight, HardDrive, LayoutGrid, ListFilter, MoreHorizontal, Search, X } from './icons'
import { Panel } from './ui'
import { Btn } from './components'

/* 与内容区顶栏一致：高 56，控件 36，静止时可见内容距顶 24（外边距 = 24 − 10 内衬 = 14），
   滚动 14px 内吸顶并淡入毛玻璃 */
const BAR_H = 56
const CTRL_H = 36
const OFFSET = 24 - (BAR_H - CTRL_H) / 2

const PATH = ['资源库', '视频素材', '城市街景', '东京', '雨夜街景', '4K 原片']
const STEPS = ['选择模板', '填写脚本', '配置数字人', '生成预览', '发布']

/* ---------------- hooks ---------------- */
export function useOutside<T extends HTMLElement>(open: boolean, close: () => void): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!open) return
    const on = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', on)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', on)
      document.removeEventListener('keydown', key)
    }
  }, [open, close])
  return ref
}

/* ---------------- 左侧：标题 / 面包屑 / 返回 + 步骤 ---------------- */
export function PageTitle({ name }: { name: string }) {
  return <h2 className="truncate text-[16px] font-bold tracking-[-0.02em]">{name}</h2>
}

/** 最多完整显示三级：超出时折叠中间层，保留 [第一级 … 倒数第二级 当前] */
/** last：自定义当前层级的渲染（如行内改名），默认显示加粗文字 */
export function Breadcrumb({ path, onGo, last: lastNode }: { path: string[]; onGo: (depth: number) => void; last?: ReactNode }) {
  const [more, setMore] = useState(false)
  const ref = useOutside<HTMLDivElement>(more, () => setMore(false))
  const folded = path.length > 3
  const hidden = folded ? path.slice(1, path.length - 2) : []
  const shown: (number | 'more')[] = folded ? [0, 'more', path.length - 2, path.length - 1] : path.map((_, i) => i)
  return (
    <div className="flex min-w-0 items-center gap-3">
    {path.length > 1 && (
      <button onClick={() => onGo(path.length - 2)} aria-label="返回上一级" title="返回上一级" className="grid size-9 shrink-0 place-items-center rounded-sm bg-surface text-fg-2 shadow-[var(--shadow-card)] transition-colors hover:bg-surface-2 hover:text-fg">
        <ArrowLeft size={16} />
      </button>
    )}
    <nav aria-label="面包屑" className="flex min-w-0 items-center gap-1 text-[13px]">
      {shown.map((it, k) => {
        const sep = k > 0 && <ChevronRight size={13} className="shrink-0 text-fg-3" />
        if (it === 'more')
          return (
            <span key="more" className="flex items-center gap-1">
              {sep}
              <div ref={ref} className="relative">
                <button onClick={() => setMore(!more)} aria-label={`展开 ${hidden.length} 个隐藏层级`} className={`grid h-7 w-7 place-items-center rounded-xs transition-colors ${more ? 'bg-surface-3 text-fg' : 'text-fg-3 hover:bg-surface-2 hover:text-fg'}`}>
                  <MoreHorizontal size={15} />
                </button>
                {more && (
                  <Menu className="left-0">
                    {hidden.map((h, j) => (
                      <MenuItem key={h} onClick={() => { setMore(false); onGo(j + 1) }}>
                        <span className="num w-4 text-[11px] text-fg-3">{j + 2}</span>
                        {h}
                      </MenuItem>
                    ))}
                  </Menu>
                )}
              </div>
            </span>
          )
        const last = it === path.length - 1
        return (
          <span key={it} className="flex min-w-0 items-center gap-1">
            {sep}
            {last ? (
              (lastNode ?? <span aria-current="page" className="truncate px-1 font-bold text-fg">{path[it]}</span>)
            ) : (
              <button onClick={() => onGo(it)} className="max-w-[140px] truncate rounded-xs px-1 py-0.5 whitespace-nowrap text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
                {path[it]}
              </button>
            )}
          </span>
        )
      })}
    </nav>
    </div>
  )
}

/** 步骤条：放在 TopBar 右侧 */
export function BackSteps({ step, onJump }: { step: number; onBack?: () => void; onJump: (i: number) => void }) {
  return (
    <div className="flex shrink-0 items-center">
      <ol className="flex min-w-0 items-center gap-2">
        {STEPS.map((s, i) => {
          const done = i < step
          const cur = i === step
          return (
            <li key={s} className="flex shrink-0 items-center gap-2">
              {i > 0 && <span className={`h-px w-5 transition-colors ${done || cur ? 'bg-accent' : 'bg-line-2'}`} />}
              <button disabled={i > step} onClick={() => onJump(i)} className="flex items-center gap-1.5 whitespace-nowrap disabled:cursor-default">
                <span className={`num grid size-5 place-items-center rounded-full text-[11px] font-bold transition-all duration-300 ${done ? 'bg-accent text-white' : cur ? 'bg-accent text-white shadow-[0_0_0_4px_rgba(130,97,255,.22)]' : 'bg-surface-3 text-fg-3'}`}>
                  {done ? <Check size={11} strokeWidth={3} /> : i + 1}
                </span>
                <span className={`text-[13px] ${cur ? 'font-bold text-fg' : done ? 'text-fg-2' : 'text-fg-3'}`}>{s}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ---------------- 右侧：页面操作 ---------------- */
export function Menu({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`anim-fade-up absolute top-[calc(100%+6px)] z-40 min-w-[168px] rounded-md bg-surface-2 p-1 shadow-[var(--shadow-4)] ${className}`}>{children}</div>
}
export function MenuItem({ children, on, onClick }: { children: ReactNode; on?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-2 rounded-xs px-2.5 py-2 text-left text-[13px] whitespace-nowrap transition-colors hover:bg-surface-3 ${on ? 'text-fg' : 'text-fg-2'}`}>
      {children}
      {on && <Check size={14} className="ml-auto text-accent" />}
    </button>
  )
}

/** 下划线选项卡（与顶栏控件同高 36，14px Semibold）：选中项 fg + 底部 2px accent 下划线（自中心展开），其余 fg-3；一级页面以选项卡代替标题时放在 TopBar 左侧，或作为分类切换放在右侧（如精选作品） */
export function UnderlineTabs({ tabs, value, onChange }: { tabs: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <div role="tablist" className="flex h-9 shrink-0 items-stretch gap-6">
      {tabs.map((t, i) => (
        <button key={t} role="tab" aria-selected={value === i} onClick={() => onChange(i)} className={`relative text-[14px] font-semibold whitespace-nowrap transition-colors duration-200 ${value === i ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
          {t}
          <span className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-accent transition-transform duration-300 ease-[var(--ease-ui8)] ${value === i ? 'scale-x-100' : 'scale-x-0'}`} />
        </button>
      ))}
    </div>
  )
}

/** 列表排序规则（全站统一）：名称 / 创建时间 / 更新时间 / 类型 + 正序 / 倒序 */
export const SORT_KEYS = ['名称', '创建时间', '更新时间', '类型']
export const SORT_DIRS = ['正序', '倒序']

/** 顶栏排序：按钮只显示「排序」，不显示当前规则与方向；菜单内为排序规则，分割线下方为正序 / 倒序，当前项打勾 */
export function SortAction({ value, dir, onChange, onDir, options = SORT_KEYS, dirs = SORT_DIRS }: { value: string; dir: string; onChange: (v: string) => void; onDir: (v: string) => void; options?: string[]; dirs?: string[] }) {
  const [open, setOpen] = useState(false)
  const ref = useOutside<HTMLDivElement>(open, () => setOpen(false))
  const pick = (f: (v: string) => void, v: string) => {
    f(v)
    setOpen(false)
  }
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={`排序：${value} · ${dir}`} className={`${ctrl} ${open ? ctrlOn : ctrlIdle}`}>
        <ArrowUpDown size={16} />
        <span className={`font-medium ${open ? '' : 'text-fg'}`}>排序</span>
      </button>
      {open && (
        <Menu className="right-0">
          {options.map((k) => (
            <MenuItem key={k} on={k === value} onClick={() => pick(onChange, k)}>{k}</MenuItem>
          ))}
          <div role="separator" className="mx-1 my-1 h-px bg-line" />
          {dirs.map((d) => (
            <MenuItem key={d} on={d === dir} onClick={() => pick(onDir, d)}>{d}</MenuItem>
          ))}
        </Menu>
      )}
    </div>
  )
}

/** 顶栏主操作色：accent 默认主色；pink / blue 用于资产库（商品库 / 数字人）等按业务主题着色的场景 */
const ctrlPrimary = {
  accent: 'bg-accent font-semibold text-white hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] active:bg-accent-press',
  pink: 'bg-pink font-semibold text-white hover:bg-[color-mix(in_srgb,var(--pink)_86%,white)] hover:shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--pink)_70%,transparent)]',
  blue: 'bg-blue font-semibold text-white hover:bg-[color-mix(in_srgb,var(--blue)_86%,white)] hover:shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--blue)_70%,transparent)]',
  success: 'bg-success font-semibold text-white hover:bg-[color-mix(in_srgb,var(--success)_86%,white)] hover:shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--success)_70%,transparent)]',
}

/** 顶栏页面操作按钮（与 Dropdown 同款外观），如「新建文件夹」；primary 为主按钮样式（顶栏同高 36，按传入主题色填充），如「新建商品」「上传素材」 */
export function ActionBtn({ icon, children, onClick, active, primary }: { icon?: ReactNode; children: ReactNode; onClick?: () => void; active?: boolean; primary?: keyof typeof ctrlPrimary }) {
  return (
    <button onClick={onClick} className={`${ctrl} ${primary ? `${ctrlPrimary[primary]} active:scale-[.97]` : active ? ctrlOn : ctrlIdle}`}>
      {icon}
      {children}
    </button>
  )
}

/** 顶栏控件外观（kit 内部共用，如日期范围选择器） */
export const ctrl = 'flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-3 text-[13px] whitespace-nowrap transition-colors'
export const ctrlIdle = 'bg-surface text-fg-2 shadow-[var(--shadow-card)] hover:bg-surface-2 hover:text-fg'
export const ctrlOn = 'bg-accent-soft text-accent'

/** 点击展开的搜索框；传 value / onChange 即为受控用法 */
export function SearchAction({ value, onChange, placeholder = '搜索当前目录' }: { value?: string; onChange?: (v: string) => void; placeholder?: string } = {}) {
  const [open, setOpen] = useState(!!value)
  const [inner, setInner] = useState('')
  const q = value ?? inner
  const setQ = (v: string) => (onChange ? onChange(v) : setInner(v))
  const input = useRef<HTMLInputElement>(null)
  const ref = useOutside<HTMLDivElement>(open && !q, () => setOpen(false))
  return (
    <div ref={ref} className={`flex h-9 shrink-0 items-center overflow-hidden rounded-sm transition-[width,background] duration-300 ease-[var(--ease-ui8)] ${open ? 'w-56 bg-surface-2 ring-1 ring-accent' : 'w-9 bg-surface shadow-[var(--shadow-card)] hover:bg-surface-2'}`}>
      <button aria-label="搜索" onClick={() => { setOpen(true); requestAnimationFrame(() => input.current?.focus()) }} className={`grid size-9 shrink-0 place-items-center ${open ? 'text-accent' : 'text-fg-2'}`}>
        <Search size={16} />
      </button>
      <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && (setQ(''), setOpen(false))} tabIndex={open ? 0 : -1} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-fg-3" />
      {open && q && (
        <button aria-label="清除" onClick={() => setQ('')} className="grid size-7 shrink-0 place-items-center text-fg-3 hover:text-fg">
          <X size={14} />
        </button>
      )}
    </div>
  )
}

/**
 * 只显示值的下拉。extra：分割线下方的第二组选项（如排序方向「正序 / 倒序」），按钮同时显示两组的当前值。
 */
export function Dropdown({ icon, label, options, value, onChange, extra }: { icon: ReactNode; label: string; options: string[]; value: string; onChange: (v: string) => void; extra?: { options: string[]; value: string; onChange: (v: string) => void } }) {
  const [open, setOpen] = useState(false)
  const ref = useOutside<HTMLDivElement>(open, () => setOpen(false))
  const shown = extra ? `${value} · ${extra.value}` : value
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${label}：${shown}`} className={`${ctrl} ${open ? ctrlOn : ctrlIdle}`}>
        {icon}
        <span className="font-medium text-fg">{shown}</span>
      </button>
      {open && (
        <Menu className="right-0">
          {options.map((o) => (
            <MenuItem key={o} on={o === value} onClick={() => { onChange(o); setOpen(false) }}>{o}</MenuItem>
          ))}
          {extra && (
            <>
              <div role="separator" className="mx-1 my-1 h-px bg-line" />
              {extra.options.map((o) => (
                <MenuItem key={o} on={o === extra.value} onClick={() => { extra.onChange(o); setOpen(false) }}>{o}</MenuItem>
              ))}
            </>
          )}
        </Menu>
      )}
    </div>
  )
}

const FILTERS = { 分辨率: ['4K', '1080p', '720p'], 时长: ['< 30 秒', '30 秒–3 分钟', '> 3 分钟'], 授权: ['商用', '个人'] }
/** 筛选：groups 自定义筛选分组（默认演示分组）；传 value / onChange 即为受控用法（值为已选项数组） */
export function FilterAction({ groups = FILTERS, value, onChange }: { groups?: Record<string, string[]>; value?: string[]; onChange?: (v: string[]) => void } = {}) {
  const [open, setOpen] = useState(false)
  const [inner, setInner] = useState<string[]>(['4K', '商用'])
  const sel = value ?? inner
  const setSel = (f: (s: string[]) => string[]) => (onChange ? onChange(f(sel)) : setInner(f))
  const ref = useOutside<HTMLDivElement>(open, () => setOpen(false))
  const toggle = (v: string) => setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className={`${ctrl} ${open || sel.length ? ctrlOn : ctrlIdle}`}>
        <ListFilter size={15} />
        筛选
        {sel.length > 0 && <span className="num grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">{sel.length}</span>}
      </button>
      {open && (
        <div className="anim-fade-up absolute top-[calc(100%+6px)] right-0 z-40 w-[280px] rounded-md bg-surface-2 p-4 shadow-[var(--shadow-4)]">
          <div className="space-y-3">
            {Object.entries(groups).map(([k, vs]) => (
              <div key={k}>
                <div className="text-[12px] text-fg-3">{k}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {vs.map((v) => {
                    const on = sel.includes(v)
                    return (
                      <button key={v} onClick={() => toggle(v)} className={`rounded-full px-3 py-1 text-[12px] whitespace-nowrap transition-colors ${on ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2 hover:text-fg'}`}>
                        {v}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between">
            <Btn v="ghost" s="sm" onClick={() => setSel(() => [])}>重置</Btn>
            <Btn s="sm" onClick={() => setOpen(false)}>完成</Btn>
          </div>
        </div>
      )}
    </div>
  )
}

const SPACE = [
  { k: '视频', v: 38.6, c: '#8261FF' },
  { k: '图片', v: 21.4, c: '#3D7BFF' },
  { k: '音频', v: 8.2, c: '#22C3A6' },
  { k: '其他', v: 10.0, c: '#6B6B80' },
]
const SPACE_TOTAL = 100
export function SpaceAction() {
  const used = SPACE.reduce((a, b) => a + b.v, 0)
  const pct = used / SPACE_TOTAL
  return (
    <div className="group/space relative">
      <button aria-label={`空间已用 ${Math.round(pct * 100)}%`} className={`${ctrl} ${ctrlIdle}`}>
        <HardDrive size={15} />
        <span className="num text-[13px] text-fg">{Math.round(pct * 100)}%</span>
      </button>
      {/* 悬浮框：pt 作为指针过渡区，避免移入时闪断 */}
      <div className="pointer-events-none absolute top-full right-0 z-40 w-[260px] translate-y-1 pt-1.5 opacity-0 transition-all duration-200 ease-[var(--ease-ui8)] group-focus-within/space:pointer-events-auto group-focus-within/space:translate-y-0 group-focus-within/space:opacity-100 group-hover/space:pointer-events-auto group-hover/space:translate-y-0 group-hover/space:opacity-100">
        <div className="rounded-md bg-surface-2 p-4 shadow-[var(--shadow-4)]">
          <div className="flex items-baseline justify-between">
            <span className="num text-[20px] leading-none font-bold">{used.toFixed(1)} <span className="text-[12px] font-normal text-fg-3">GB</span></span>
            <span className="num text-[12px] text-fg-3">/ {SPACE_TOTAL} GB</span>
          </div>
          <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-surface-3">
            {SPACE.map((c) => <span key={c.k} className="h-full" style={{ width: `${(c.v / SPACE_TOTAL) * 100}%`, background: c.c }} />)}
          </div>
          <ul className="mt-3 space-y-2">
            {SPACE.map((c) => (
              <li key={c.k} className="flex items-center gap-2 text-[12px]">
                <span className="size-2 rounded-full" style={{ background: c.c }} />
                <span className="flex-1 text-fg-2">{c.k}</span>
                <span className="num text-fg">{c.v} GB</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between pt-1 text-[12px]">
            <span className="text-fg-3">剩余 <span className="num text-fg-2">{(SPACE_TOTAL - used).toFixed(1)} GB</span></span>
            <button className="font-semibold text-accent hover:underline">扩容</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Actions() {
  const [cat, setCat] = useState('全部')
  const [sort, setSort] = useState('更新时间')
  const [dir, setDir] = useState('倒序')
  return (
    <div className="flex shrink-0 items-center gap-2">
      <SearchAction />
      <Dropdown icon={<LayoutGrid size={15} />} label="分类" value={cat} onChange={setCat} options={['全部', '视频', '图片', '音频', '数字人']} />
      <FilterAction />
      <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
      <span className="mx-1 h-5 w-px bg-line-2" />
      <SpaceAction />
    </div>
  )
}

/* ---------------- 步骤操作栏 · 收起 / 展开 ---------------- */
// 收起状态全局共享：同一流程内任一步骤收起 / 展开，其余步骤的操作栏同步
let dockCollapsed = false
const dockSubs = new Set<() => void>()
const setDock = (v: boolean) => ((dockCollapsed = v), dockSubs.forEach((f) => f()))
/** 步骤操作栏收起状态：[collapsed, setCollapsed]（全局共享） */
export function useStepDock() {
  const v = useSyncExternalStore(
    (cb) => (dockSubs.add(cb), () => void dockSubs.delete(cb)),
    () => dockCollapsed,
  )
  return [v, setDock] as const
}

/** 操作栏末尾的收起按钮（前置分割线） */
export function StepCollapse({ onClick }: { onClick: () => void }) {
  return (
    <>
      <span aria-hidden className="h-5 w-px bg-line-2" />
      <button onClick={onClick} aria-label="收起操作栏" title="收起" className="grid size-9 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
        <ChevronRight size={16} />
      </button>
    </>
  )
}

/** 收起后的圆形按钮：固定在页面右下角，显示步骤进度「N/M」+ 进度环，点击展开回底部中央 */
export function StepFab({ step, total, onClick }: { step: number; total: number; onClick: () => void }) {
  const r = 25
  const c = 2 * Math.PI * r
  return (
    <button
      onClick={onClick}
      aria-label={`展开操作栏（第 ${step + 1} / ${total} 步）`}
      title="展开操作栏"
      className="anim-fade-up fixed right-6 bottom-6 z-40 grid size-14 place-items-center rounded-full bg-surface-3 shadow-[var(--shadow-4)] ring-1 ring-line-2 transition-transform duration-200 ease-[var(--ease-ui8)] hover:scale-105 active:scale-95"
    >
      <svg viewBox="0 0 56 56" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx={28} cy={28} r={r} fill="none" stroke="var(--line-2)" strokeWidth={3} />
        <circle cx={28} cy={28} r={r} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - (step + 1) / total)} className="transition-[stroke-dashoffset] duration-300" />
      </svg>
      <span className="num relative text-[14px] font-bold text-fg">
        {step + 1}
        <span className="text-fg-3">/{total}</span>
      </span>
    </button>
  )
}

export function StepActions({ step, setStep }: { step: number; setStep: (i: number) => void }) {
  const last = step === STEPS.length - 1
  const [collapsed, setCollapsed] = useStepDock()
  if (collapsed) return <StepFab step={step} total={STEPS.length} onClick={() => setCollapsed(false)} />
  return (
    <div className="anim-fade-up pointer-events-none sticky bottom-4 z-30 flex justify-center px-6">
      <div className="pointer-events-auto flex items-center gap-4 rounded-lg bg-[var(--glass)] py-2 pr-2 pl-4 shadow-[var(--shadow-4)] ring-1 ring-line backdrop-blur-xl">
        <span className="text-[13px] whitespace-nowrap text-fg-2">第 <span className="num font-bold text-fg">{step + 1}</span> / {STEPS.length} 步 · {STEPS[step]}</span>
        <div className="flex items-center gap-2">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} aria-label="上一步" title="上一步" className="grid size-9 place-items-center rounded-sm bg-surface-2 text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-40 disabled:hover:bg-surface-2">
            <ArrowLeft size={16} />
          </button>
          <Btn onClick={() => !last && setStep(step + 1)}>{last ? '完成发布' : '下一步'}{!last && <ArrowRight size={15} />}</Btn>
          <StepCollapse onClick={() => setCollapsed(true)} />
        </div>
      </div>
    </div>
  )
}

/* ---------------- 顶栏 ---------------- */
type Mode = { kind: 'path'; depth: number } | { kind: 'steps' }

/** 内容区吸顶顶栏。scroller 可省略：默认自动查找最近的纵向滚动父级 */
/** 左右不加内边距：内容区已有栅格边距，标题直接对齐页面 24 列；在无栅格的容器里使用时自行传 className（如 px-6）。
    毛玻璃背景不受栅格边距限制：左右延伸至滚动容器边缘（左侧贴齐导航栏，右侧贴齐页面边缘） */
export function TopBar({ scroller, left, right, className = '' }: { scroller?: RefObject<HTMLElement | null>; left: ReactNode; right?: ReactNode; className?: string }) {
  const self = useRef<HTMLDivElement>(null)
  const [p, setP] = useState(0)
  const [bleed, setBleed] = useState({ l: 0, r: 0 })
  useEffect(() => {
    let sc: HTMLElement | null = scroller?.current ?? null
    if (!sc) {
      sc = self.current?.parentElement ?? null
      while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
    }
    if (!sc) return
    const el = sc
    const on = () => setP(Math.min(1, el.scrollTop / OFFSET))
    const measure = () => {
      const me = self.current
      if (!me) return
      const a = me.getBoundingClientRect()
      const b = el.getBoundingClientRect()
      const l = Math.max(0, a.left - b.left)
      const r = Math.max(0, b.right - a.right)
      setBleed((o) => (o.l === l && o.r === r ? o : { l, r }))
    }
    on()
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (self.current) ro.observe(self.current)
    el.addEventListener('scroll', on, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', on)
    }
  }, [scroller])
  return (
    <div ref={self} className={`sticky top-0 z-30 ${className}`} style={{ marginTop: OFFSET }}>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 border-b border-line bg-[var(--glass)]" style={{ left: -bleed.l, right: -bleed.r, opacity: p, backdropFilter: `blur(${24 * p}px)`, WebkitBackdropFilter: `blur(${24 * p}px)` }} />
      <div className="relative flex min-w-0 items-center justify-between gap-4" style={{ height: BAR_H }}>
        <div className="min-w-0 flex-1">{left}</div>
        {right}
      </div>
    </div>
  )
}

function useMode(init: Mode) {
  const [mode, setMode] = useState<Mode>(init)
  const [step, setStep] = useState(1)
  const left =
    mode.kind === 'steps' ? (
      <Breadcrumb path={PATH.slice(0, 3)} onGo={(d) => setMode({ kind: 'path', depth: d + 1 })} />
    ) : mode.depth === 1 ? (
      <PageTitle name={PATH[0]} />
    ) : (
      <Breadcrumb path={PATH.slice(0, mode.depth)} onGo={(d) => setMode({ kind: 'path', depth: d + 1 })} />
    )
  const right = mode.kind === 'steps' ? <BackSteps step={step} onJump={setStep} /> : <Actions />
  const bottom = mode.kind === 'steps' ? <StepActions step={step} setStep={setStep} /> : null
  return { mode, setMode, step, setStep, left, right, bottom }
}

const MODES: { id: string; label: string; m: Mode }[] = [
  { id: 'l1', label: '一级', m: { kind: 'path', depth: 1 } },
  { id: 'l2', label: '二级', m: { kind: 'path', depth: 2 } },
  { id: 'l3', label: '三级', m: { kind: 'path', depth: 3 } },
  { id: 'l5', label: '五级 · 折叠', m: { kind: 'path', depth: 5 } },
  { id: 'st', label: '步骤流', m: { kind: 'steps' } },
]
const sameMode = (a: Mode, b: Mode) => a.kind === b.kind && (a.kind === 'steps' || a.depth === (b as { depth: number }).depth)

function Playground() {
  const scroller = useRef<HTMLDivElement>(null)
  const { mode, setMode, left, right, bottom } = useMode({ kind: 'path', depth: 5 })
  return (
    <Panel title="交互演示" meta="在框内滚动查看吸顶 · 点击面包屑跳转层级" pad={false}>
      <div className="flex flex-wrap items-center gap-1 px-4 pt-2 pb-4">
        <div role="tablist" className="flex gap-1 rounded-full bg-surface-2 p-1">
          {MODES.map((x) => {
            const on = sameMode(mode, x.m)
            return (
              <button key={x.id} role="tab" aria-selected={on} onClick={() => setMode(x.m)} className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-all duration-200 ${on ? 'bg-accent text-white shadow-[var(--shadow-glow)]' : 'text-fg-2 hover:text-fg'}`}>
                {x.label}
              </button>
            )
          })}
        </div>
      </div>
      <div ref={scroller} className="relative h-[460px] overflow-y-auto rounded-b-lg bg-bg">
        <TopBar scroller={scroller} left={left} right={right} className="px-6" />
        <div className="grid grid-cols-4 gap-4 px-6 pt-4 pb-6">
          {Array.from({ length: 16 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
              <div className="aspect-[2/1]" style={{ background: `linear-gradient(135deg, hsl(${250 + ((i * 17) % 60)} 45% 22%), hsl(${220 + ((i * 23) % 50)} 40% 14%))` }} />
              <div className="space-y-1.5 p-3">
                <div className="h-2.5 w-3/4 rounded-full bg-surface-3" />
                <div className="h-2 w-1/2 rounded-full bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
        {bottom}
      </div>
    </Panel>
  )
}

function Variant({ title, desc, init }: { title: string; desc: string; init: Mode }) {
  const { left, right } = useMode(init)
  return (
    <div>
      <div className="mb-2 flex items-baseline gap-2">
        <span className="text-[13px] font-semibold">{title}</span>
        <span className="text-[12px] text-fg-3">{desc}</span>
      </div>
      <div className="flex min-w-0 items-center justify-between gap-4 rounded-md bg-bg px-6" style={{ height: BAR_H }}>
        <div className="min-w-0 flex-1">{left}</div>
        {right}
      </div>
    </div>
  )
}

export function TopBars() {
  return (
    <div className="g-sec">
      <Playground />
      <Panel title="左侧形态" meta="按页面层级自动切换">
        <div className="space-y-5">
          <Variant title="一级页面" desc="仅显示当前页面名称" init={{ kind: 'path', depth: 1 }} />
          <Variant title="二级页面" desc="完整面包屑 · 当前层级加粗" init={{ kind: 'path', depth: 2 }} />
          <Variant title="三级页面" desc="面包屑上限，三级全部显示" init={{ kind: 'path', depth: 3 }} />
          <Variant title="四级及以上" desc="超出三级：折叠中间层为 …，点击展开" init={{ kind: 'path', depth: 5 }} />
          <Variant title="步骤流页面" desc="左侧返回 + 步骤条，右侧上一步 / 下一步" init={{ kind: 'steps' }} />
        </div>
      </Panel>
      <Panel title="规格" meta="与内容区顶栏一致" pad={false}>
        <table className="w-full text-[13px]">
          <tbody>
            {[
              ['尺寸', `高 ${BAR_H}px · 控件 ${CTRL_H}px · 左右内边距跟随页面`],
              ['静止', `透明无背景，可见内容距顶 24px（外边距 ${OFFSET}px + 内衬 ${(BAR_H - CTRL_H) / 2}px）`],
              ['滚动', `前 ${OFFSET}px 随内容上移并淡入毛玻璃 + 底部分割线，之后吸顶`],
              ['面包屑', '最多完整显示三级，超出折叠为 [第一级 … 倒数第二级 当前]；当前层级 Bold，其余可点击'],
              ['步骤流', '左侧返回按钮 + 步骤条；右侧为上一步 / 下一步（末步为完成），不显示页面操作'],
              ['操作', '搜索（点击展开）· 分类值 · 筛选（显示已选数量）· 排序值 · 空间图标 + 百分比（悬浮显示用量）'],
            ].map(([k, v]) => (
              <tr key={k} className="border-t border-line first:border-t-0">
                <td className="w-28 px-5 py-3 text-fg-3">{k}</td>
                <td className="px-5 py-3 text-fg-2">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  )
}

export default TopBars
