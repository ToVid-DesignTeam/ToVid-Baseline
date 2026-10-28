import { useEffect, useMemo, useRef, useState } from 'react'
import { Panel, copyText } from './ui'
import { ICONS, ICON_CATEGORIES, ICON_SUBCATEGORIES, strokeFor, Search, X, ChevronDown, Check, type IconVariant } from './icons'
import { CUSTOM_ICONS, CUSTOM_SUBCATEGORIES } from './iconsCustom'

const SUBS: Record<string, readonly string[]> = { ...ICON_SUBCATEGORIES }
for (const [c, subs] of Object.entries(CUSTOM_SUBCATEGORIES)) SUBS[c] = [...(SUBS[c] ?? []), ...subs]

type IconEntry = (typeof ICONS)[number] & { line?: boolean; color?: boolean }
/** 生成图标 + 手工图标；手工图标插到所属分类/子类的首位 */
const ALL: IconEntry[] = (() => {
  const out: IconEntry[] = [...ICONS]
  for (const c of CUSTOM_ICONS) {
    const at = out.findIndex((i) => i.category === c.category && i.sub === c.sub)
    out.splice(at < 0 ? out.length : at, 0, c)
  }
  return out
})()

/** 预览颜色只取设计令牌 */
const COLORS: { k: string; v: string }[] = [
  { k: '主文字', v: 'var(--fg)' },
  { k: '次文字', v: 'var(--fg-2)' },
  { k: '辅助', v: 'var(--fg-3)' },
  { k: '强调', v: 'var(--accent)' },
  { k: '信息', v: 'var(--blue)' },
  { k: '成功', v: 'var(--success)' },
  { k: '警告', v: 'var(--warning)' },
  { k: '危险', v: 'var(--danger)' },
]
const RULE = [
  { r: '< 24', w: '0.75px', s: [16, 20] },
  { r: '24 – 31', w: '1px', s: [24, 28] },
  { r: '32 – 39', w: '1.75px', s: [32, 36] },
  { r: '40 – 60', w: '2px', s: [40, 48, 60] },
  { r: '> 60', w: '2px × 尺寸 / 60', s: [72, 96] },
]
const fmtW = (n: number) => `${+n.toFixed(2)}px`

function Seg<T extends string | number>({ items, value, onChange, render }: { items: T[]; value: T; onChange: (v: T) => void; render?: (v: T) => string }) {
  return (
    <div className="flex rounded-sm bg-surface-2 p-1">
      {items.map((it) => (
        <button key={String(it)} onClick={() => onChange(it)} className={`rounded-xs px-2.5 py-1 text-[12px] font-semibold transition-all duration-200 ${value === it ? 'bg-surface-3 text-fg shadow-[var(--shadow-1)]' : 'text-fg-3 hover:text-fg-2'}`}>
          {render ? render(it) : String(it)}
        </button>
      ))}
    </div>
  )
}

export function IconsDoc() {
  const [q, setQ] = useState('')
  const [size, setSize] = useState(24)
  const [color, setColor] = useState(COLORS[0].v)
  const [variant, setVariant] = useState<Style>('line')
  const [cat, setCat] = useState<string>('全部')

  const list = useMemo(() => {
    const k = q.trim().toLowerCase()
    return ALL.filter((i) => (variant !== 'solid' || i.solid) && (variant !== 'line' || i.line !== false) && (cat === '全部' || i.category === cat) && (!k || i.zh.includes(k) || i.name.toLowerCase().includes(k) || i.id.includes(k) || i.category.includes(k)))
  }, [q, cat, variant])
  // 面性模式下只统计具有面性版本的图标
  const pool = ALL.filter((i) => (variant !== 'solid' || i.solid) && (variant !== 'line' || i.line !== false))
  const counts: Record<string, number> = Object.fromEntries(['全部', ...ICON_CATEGORIES].map((c) => [c, c === '全部' ? pool.length : pool.filter((i) => i.category === c).length]))
  const tile = Math.max(96, size + 56) * (variant === 'all' ? 2 : 1)
  // 分组：分类 → 小分类（如 万象拓影 · 导航）
  const groups = useMemo(() => {
    const out: { key: string; title: string; items: typeof list }[] = []
    for (const c of ICON_CATEGORIES) {
      const subs = SUBS[c] ?? [undefined]
      for (const sub of subs) {
        const items = list.filter((i) => i.category === c && (sub === undefined || i.sub === sub))
        if (items.length) out.push({ key: `${c}-${sub ?? ''}`, title: sub ? `${c} · ${sub}` : c, items })
      }
    }
    return out
  }, [list])

  return (
    <div className="g-sec">
      {/* 工具栏：吸附在内容区顶栏下方 */}
      <div className="sticky top-[56px] z-20 space-y-3 rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
        <SearchWithCategory q={q} setQ={setQ} cat={cat} setCat={setCat} counts={counts} />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-fg-3">风格</span>
            <Seg items={['all', 'line', 'solid'] as Style[]} value={variant} onChange={setVariant} render={(v) => STYLE_LABEL[v]} />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-fg-3">尺寸</span>
            <input type="range" min={12} max={96} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="图标尺寸" className="ui8-range w-48" />
            <span className="num w-10 text-[13px] text-fg">{size}px</span>
            <span className="text-[12px] text-fg-3">
              线宽 <span className="num text-fg-2">{variant !== 'solid' ? fmtW(strokeFor(size)) : '—'}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-fg-3">颜色</span>
            <div className="flex gap-1.5">
              {COLORS.map((c) => (
                <button key={c.k} title={c.k} aria-label={c.k} onClick={() => setColor(c.v)} className={`size-6 rounded-full transition-transform hover:scale-110 ${color === c.v ? 'ring-2 ring-accent ring-offset-2 ring-offset-[var(--surface)]' : ''}`} style={{ background: c.v }} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <Panel title={`${cat === '全部' ? '全部图标' : cat} · ${list.length}`} meta={variant === 'solid' ? '仅显示具有面性版本的图标 · 点击复制 JSX' : variant === 'all' ? '线性 / 面性并排对比 · 点击任一侧复制 JSX' : '点击复制 JSX'}>
        {groups.length ? (
          <div className="space-y-6">
            {groups.map((g) => (
              <section key={g.key}>
                {groups.length > 1 || g.title.includes('·') ? (
                  <div className="mb-2.5 flex items-baseline gap-2">
                    <span className="text-[13px] font-semibold text-fg">{g.title}</span>
                    <span className="num text-[12px] text-fg-3">{g.items.length}</span>
                  </div>
                ) : null}
                <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${tile}px, 1fr))` }}>
                  {g.items.map((it) => (
                    <Tile key={it.name} it={it} size={size} color={color} style={variant} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="py-16 text-center text-[13px] text-fg-3">
            {q ? `没有匹配“${q}”的图标` : `该分类暂无${variant === 'solid' ? '面性' : ''}图标`}
            <button onClick={() => (setQ(''), setCat('全部'))} className="mt-2 block w-full text-accent hover:underline">
              清除筛选
            </button>
          </div>
        )}
      </Panel>

      <Panel title="线宽规范" meta="未传 strokeWidth 时自动套用" pad={false}>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-[12px] text-fg-3">
              <th className="px-5 py-3 font-normal">图标尺寸</th>
              <th className="px-5 py-3 font-normal">线宽</th>
              <th className="px-5 py-3 font-normal">示例</th>
            </tr>
          </thead>
          <tbody>
            {RULE.map((r) => (
              <tr key={r.r} className="border-t border-line">
                <td className="num px-5 py-3 text-fg">{r.r} px</td>
                <td className="num px-5 py-3 text-fg-2">{r.w}</td>
                <td className="px-5 py-3">
                  <div className="flex items-end gap-6">
                    {r.s.map((s) => (
                      <div key={s} className="flex flex-col items-center gap-1 text-fg">
                        <ICONS_SAMPLE size={s} />
                        <span className="num text-[11px] text-fg-3">
                          {s} · {fmtW(strokeFor(s))}
                        </span>
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-5 pt-1 pb-4 text-[12px] leading-relaxed text-fg-3">
          用法：<code className="mono text-accent">{'<Sparkles size={20} />'}</code> 自动得到 0.75px 线宽；面性 <code className="mono text-accent">{'variant="solid"'}</code>；特殊场景可显式传 <code className="mono text-accent">strokeWidth</code> 覆盖。图标全部内置于 kit，不外链任何图标库。
        </div>
      </Panel>
    </div>
  )
}

type Style = 'all' | IconVariant
const STYLE_LABEL: Record<Style, string> = { all: '全部', line: '线性', solid: '面性' }

/** 图标格：全部风格下线性与面性并排；无面性版本时标注“仅线性” */
function Tile({ it, size, color, style }: { it: IconEntry; size: number; color: string; style: Style }) {
  const { name, zh, C, solid } = it
  const onlySolid = it.line === false
  const dash = (t: string) => (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-1 text-[10px] text-fg-3">
      <span className="grid place-items-center" style={{ height: Math.max(size, 24) }}>—</span>
      {t}
    </div>
  )
  const cell = (v: IconVariant, label?: string) => (
    <button
      onClick={() => copyText(`<${name} size={${size}}${v === 'solid' ? ' variant="solid"' : ''} />`, '已复制')}
      title={`${zh} · ${name}${label ? ` · ${label}` : ''}`}
      className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-sm py-1 transition-colors hover:bg-surface-3"
    >
      <span className="grid place-items-center" style={{ height: Math.max(size, 24), color: it.color ? undefined : color }}>
        <C size={size} variant={v} />
      </span>
      {label && <span className="text-[10px] text-fg-3">{label}</span>}
    </button>
  )
  return (
    <div className="group flex flex-col items-center justify-center gap-2 rounded-md bg-surface-2 px-2 pt-3 pb-3 transition-all duration-200 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:bg-surface-3/60 hover:shadow-[var(--shadow-2)]">
      {style === 'all' ? (
        <div className="flex w-full items-stretch gap-1">
          {onlySolid ? dash('仅面性') : cell('line', '线性')}
          <span className="my-2 w-px bg-line" />
          {solid ? cell('solid', '面性') : dash('仅线性')}
        </div>
      ) : (
        cell(style)
      )}
      <span className="w-full truncate text-center text-[12px] text-fg-2 transition-colors group-hover:text-fg">{zh}</span>
      <span className="-mt-2 w-full truncate text-center text-[10px] text-fg-3 opacity-0 transition-opacity group-hover:opacity-100">{name}</span>
    </div>
  )
}

/** 搜索框 + 分类下拉 */
function SearchWithCategory({ q, setQ, cat, setCat, counts }: { q: string; setQ: (v: string) => void; cat: string; setCat: (v: string) => void; counts: Record<string, number> }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const on = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', on)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', on)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div ref={ref} className="group relative flex h-10 w-full max-w-[640px] items-center rounded-sm border border-line-2 bg-surface-2 transition-all duration-200 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="图标分类" className="flex h-full shrink-0 items-center gap-1.5 rounded-l-sm pr-2.5 pl-3 text-[14px] text-fg transition-colors hover:bg-surface-3">
        {cat}
        <span className="num text-[12px] text-fg-3">{counts[cat] ?? 0}</span>
        <ChevronDown size={16} className={`text-fg-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <span className="h-5 w-px bg-line-2" />
      <Search size={16} className="ml-3 shrink-0 text-fg-3 group-focus-within:text-accent" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索图标：中文名 / 英文名" className="min-w-0 flex-1 bg-transparent px-2 text-[14px] outline-none placeholder:text-fg-3" />
      {q && (
        <button onClick={() => setQ('')} aria-label="清除" className="mr-2 grid size-7 place-items-center rounded-xs text-fg-3 hover:bg-surface-3 hover:text-fg">
          <X size={16} />
        </button>
      )}
      {open && (
        <div className="anim-fade-up scroll-hover absolute top-[calc(100%+6px)] left-0 z-30 max-h-[360px] w-[220px] overflow-y-auto rounded-md bg-surface-2 p-1 shadow-[var(--shadow-4)]">
          {['全部', ...ICON_CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => {
                setCat(c)
                setOpen(false)
              }}
              className={`flex w-full items-center gap-2 rounded-xs px-2.5 py-2 text-left text-[14px] transition-colors hover:bg-surface-3 ${cat === c ? 'text-fg' : 'text-fg-2'}`}
            >
              <span className="flex-1">{c}</span>
              <span className="num text-[12px] text-fg-3">{counts[c] ?? 0}</span>
              <span className="w-4">{cat === c && <Check size={16} className="text-accent" />}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const SAMPLE = ICONS.find((i) => i.name === 'Sparkles')!.C
function ICONS_SAMPLE({ size }: { size: number }) {
  return <SAMPLE size={size} />
}

export default IconsDoc
