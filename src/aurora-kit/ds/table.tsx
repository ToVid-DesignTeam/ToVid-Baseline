import { useState, type ReactNode } from 'react'
import { Panel, Tag } from './ui'
import { ScrollArea } from './scroll'
import { G, IconBtn } from './glyphs'
import { Pager } from './pager'

import { toast } from './feedback'

type Status = '已上架' | '审核中' | '草稿' | '已下架'
type Row = { id: number; name: string; author: string; cat: string; status: Status; price: number; sales: number; rating: number; updated: string; format: string; license: string; size: string; screens: number; version: string; desc: string; tags: string[] }

const seed: Row[] = [
  { id: 1, name: '星云数据看板 UI 套件', author: 'Pixsellz', cat: 'UI 套件', status: '已上架', price: 48, sales: 3208, rating: 4.9, updated: '2025-06-12', format: 'Figma', license: '商业', size: '86 MB', screens: 120, version: '2.4.0', desc: '包含 120+ 数据看板页面、300+ 组件与深浅两套主题，适用于 SaaS 后台与数据分析产品。', tags: ['Dashboard', '深色', 'SaaS'] },
  { id: 2, name: '暖阳 3D 插画合集', author: 'Craftwork', cat: '3D 素材', status: '审核中', price: 29, sales: 1840, rating: 4.7, updated: '2025-06-09', format: 'Blender', license: '个人', size: '1.2 GB', screens: 48, version: '1.1.0', desc: '48 个暖色调 3D 场景，附 Blender 源文件与 4K 渲染图。', tags: ['3D', '插画'] },
  { id: 3, name: '记账移动应用模板', author: 'Aurora 团队', cat: '移动端', status: '已上架', price: 0, sales: 12450, rating: 4.8, updated: '2025-05-30', format: 'Figma', license: '免费', size: '24 MB', screens: 64, version: '3.0.2', desc: '面向个人理财场景的 64 屏 iOS / Android 模板，自动布局，变量驱动主题。', tags: ['iOS', 'Android', '金融', '免费'] },
  { id: 4, name: '黑曜石线框图套件', author: 'Orbit', cat: '线框图', status: '草稿', price: 64, sales: 0, rating: 0, updated: '2025-06-15', format: 'Sketch', license: '扩展', size: '52 MB', screens: 420, version: '0.9.0', desc: '420 个高保真线框模块，覆盖电商、社区、内容平台常见页面。', tags: ['Wireframe'] },
  { id: 5, name: 'Lumen 图标库', author: 'Iconly', cat: '图标', status: '已下架', price: 19, sales: 960, rating: 4.5, updated: '2025-03-02', format: 'SVG', license: '商业', size: '8 MB', screens: 0, version: '1.6.4', desc: '2,400 个 24px 线性图标，提供 1.5 / 2px 两种描边。', tags: ['Icon', 'SVG'] },
  { id: 6, name: 'Nova 品牌字体', author: 'Typelab', cat: '字体', status: '已上架', price: 39, sales: 712, rating: 4.6, updated: '2025-04-18', format: 'OTF', license: '商业', size: '3 MB', screens: 0, version: '1.0.0', desc: '几何无衬线字体，9 个字重，支持拉丁与西里尔字符集。', tags: ['Font', 'Sans'] },
]

const tone: Record<Status, 'success' | 'warning' | 'neutral' | 'danger'> = { 已上架: 'success', 审核中: 'warning', 草稿: 'neutral', 已下架: 'danger' }
const money = (n: number) => (n === 0 ? '免费' : `$${n}`)

/* ---------------- Table primitives ---------------- */
const th = 'h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const td = 'bg-surface px-4 text-[13px] transition-[background-color,box-shadow] duration-150 group-hover/r:bg-surface-2'
/**
 * 冻结列动态投影：替代竖向分割线，仅在该侧有被遮挡的滚动内容时显示，提示用户可横向滚动。
 * 由 ScrollArea 的 onEdge 驱动：start 为 false → 左侧冻结列投影；end 为 false → 右侧冻结列投影。
 * 冻结列单元格加 data-wheel-skip：滚轮只在活动列区域映射为横向滚动。
 */
type Edge = { start: boolean; end: boolean }
const useEdge = () => useState<Edge>({ start: true, end: true })
const freezeL = (e: Edge) => (e.start ? '' : 'shadow-[var(--shadow-freeze-l)]')
const freezeR = (e: Edge) => (e.end ? '' : 'shadow-[var(--shadow-freeze-r)]')

function Actions({ row, onDelete, extra }: { row: Row; onDelete?: () => void; extra?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      {extra}
      <IconBtn n="eye" label="查看" onClick={() => toast.info(`查看 · ${row.name}`)} />
      <IconBtn n="edit" label="编辑" onClick={() => toast.info(`编辑 · ${row.name}`)} />
      <IconBtn n="trash" label="删除" tone="danger" onClick={onDelete} />
    </div>
  )
}

function Shell({ title, meta, use, children }: { title: string; meta: string; use: string; children: ReactNode }) {
  return (
    <Panel title={title} meta={meta} pad={false}>
      <p className="px-4 pt-1 pb-3 text-[12px] text-fg-3">{use}</p>
      {children}
    </Panel>
  )
}

/* 1. 普通表格：单行、不折行，溢出省略；底部分页 */
const PER = 4
function BasicTable() {
  const [rows, setRows] = useState(seed)
  const [edge, setEdge] = useEdge()
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const cur = Math.min(page, pages)
  return (
    <Shell title="普通表格 · Basic" meta="单行 · 溢出省略 · 分页" use="单元格固定单行高度 48px，内容超出时以省略号截断，悬停查看完整内容；数据较多时底部放分页栏（Pager）。">
      <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge}>
        <table className="w-full min-w-[860px] border-separate border-spacing-0">
          <thead>
            <tr>
              {['资源名称', '作者', '分类', '状态', '价格', '销量', '更新时间'].map((h, i) => (
                <th key={h} className={`${th} ${i >= 4 && i <= 5 ? 'text-right' : ''}`}>{h}</th>
              ))}
              <th data-wheel-skip className={`${th} sticky right-0 w-[120px] text-right transition-shadow duration-150 ${freezeR(edge)}`}>操作</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line">
            {rows.slice((cur - 1) * PER, cur * PER).map((r) => (
              <tr key={r.id} className="group/r h-12">
                <td className={`${td} max-w-[220px] truncate font-medium`} title={r.name}>{r.name}</td>
                <td className={`${td} whitespace-nowrap text-fg-2`}>{r.author}</td>
                <td className={`${td} whitespace-nowrap text-fg-2`}>{r.cat}</td>
                <td className={`${td} whitespace-nowrap`}><Tag tone={tone[r.status]}>{r.status}</Tag></td>
                <td className={`${td} num text-right whitespace-nowrap`}>{money(r.price)}</td>
                <td className={`${td} num text-right whitespace-nowrap`}>{r.sales.toLocaleString()}</td>
                <td className={`${td} mono whitespace-nowrap text-fg-3`}>{r.updated}</td>
                <td data-wheel-skip className={`${td} sticky right-0 ${freezeR(edge)}`}>
                  <Actions row={r} onDelete={() => setRows((x) => x.filter((y) => y.id !== r.id))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
      <footer className="flex h-14 items-center gap-4 border-t border-line px-4">
        <Pager className="flex-1" total={rows.length} cur={cur} pages={pages} onGo={setPage} />
      </footer>
    </Shell>
  )
}

/* 2. 冻结列表格：左侧关键字段 + 右侧操作列固定，中间横向滚动 */
function FrozenTable() {
  const [sel, setSel] = useState<number[]>([1])
  const cols: [string, (r: Row) => ReactNode, string?][] = [
    ['分类', (r) => r.cat],
    ['状态', (r) => <Tag tone={tone[r.status]}>{r.status}</Tag>],
    ['价格', (r) => <span className="num">{money(r.price)}</span>, 'text-right'],
    ['销量', (r) => <span className="num">{r.sales.toLocaleString()}</span>, 'text-right'],
    ['评分', (r) => <span className="num">{r.rating ? r.rating.toFixed(1) : '—'}</span>, 'text-right'],
    ['格式', (r) => r.format],
    ['授权', (r) => r.license],
    ['文件大小', (r) => <span className="mono">{r.size}</span>, 'text-right'],
    ['页面数', (r) => <span className="mono">{r.screens || '—'}</span>, 'text-right'],
    ['版本', (r) => <span className="mono">v{r.version}</span>],
    ['更新时间', (r) => <span className="mono text-fg-3">{r.updated}</span>],
  ]
  const all = sel.length === seed.length
  const [edge, setEdge] = useEdge()
  return (
    <Shell title="冻结列表格 · Frozen" meta="左 2 列 + 操作列固定" use="字段过多时固定选择框、资源名称与作者等关键信息，其余字段横向滚动；固定列以动态投影代替分割线，仅在该侧有被遮挡内容时出现。鼠标位于活动列区域时，滚轮或 Shift+滚轮可横向滚动。">
      <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge}>
        <table className="w-max min-w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th data-wheel-skip className={`${th} sticky left-0 z-10 w-12`}>
                <Box on={all} half={!all && sel.length > 0} onClick={() => setSel(all ? [] : seed.map((r) => r.id))} />
              </th>
              <th data-wheel-skip className={`${th} sticky left-12 z-10 w-[240px] transition-shadow duration-150 ${freezeL(edge)}`}>资源名称 / 作者</th>
              {cols.map(([h, , a]) => (
                <th key={h} className={`${th} ${a ?? ''}`}>{h}</th>
              ))}
              <th data-wheel-skip className={`${th} sticky right-0 z-10 w-[120px] text-right transition-shadow duration-150 ${freezeR(edge)}`}>操作</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line">
            {seed.map((r) => {
              const on = sel.includes(r.id)
              const c = `${td} ${on ? '!bg-[color-mix(in_srgb,var(--accent)_12%,var(--surface))]' : ''}`
              return (
                <tr key={r.id} className="group/r h-14">
                  <td data-wheel-skip className={`${c} sticky left-0 z-[1]`}>
                    <Box on={on} onClick={() => setSel((s) => (on ? s.filter((x) => x !== r.id) : [...s, r.id]))} />
                  </td>
                  <td data-wheel-skip className={`${c} sticky left-12 z-[1] max-w-[240px] ${freezeL(edge)}`}>
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="truncate text-[11.5px] text-fg-3">{r.author}</div>
                  </td>
                  {cols.map(([h, f, a]) => (
                    <td key={h} className={`${c} whitespace-nowrap text-fg-2 ${a ?? ''}`}>{f(r)}</td>
                  ))}
                  <td data-wheel-skip className={`${c} sticky right-0 z-[1] ${freezeR(edge)}`}>
                    <Actions row={r} onDelete={() => toast(`已删除 · ${r.name}`)} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </ScrollArea>
      <div className="flex items-center gap-2 px-4 py-2.5 text-[12px] text-fg-3">
        已选 <span className="mono text-fg">{sel.length}</span> / {seed.length} 项
      </div>
    </Shell>
  )
}

/* 3. 多行表格：内容分行或折行 */
function MultiTable() {
  const [edge, setEdge] = useEdge()
  return (
    <Shell title="多行表格 · Multi-line" meta="分行 · 折行 · 顶部对齐" use="单元格内容需要分行展示（主次信息）或自然折行（描述、标签）时使用；单元格顶部对齐，行高随内容增长。">
      <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge}>
        <table className="w-full min-w-[900px] border-separate border-spacing-0">
          <thead>
            <tr>
              <th className={`${th} w-[280px]`}>资源</th>
              <th className={th}>简介</th>
              <th className={`${th} w-[180px]`}>标签</th>
              <th className={`${th} w-[150px]`}>销售</th>
              <th data-wheel-skip className={`${th} sticky right-0 w-[120px] text-right transition-shadow duration-150 ${freezeR(edge)}`}>操作</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line [&>tr>td]:py-3.5 [&>tr>td]:align-top">
            {seed.slice(0, 4).map((r, i) => (
              <tr key={r.id} className="group/r">
                <td className={td}>
                  <div className="flex gap-3">
                    <span className="size-10 shrink-0 rounded-sm" style={{ background: ['linear-gradient(135deg,#8261FF,#3D7BFF)', 'linear-gradient(120deg,#FFB547,#FF5FA2)', 'linear-gradient(135deg,#2FC77E,#3D7BFF)', 'linear-gradient(160deg,#3a3a52,#1a1a28)'][i] }} />
                    <div className="min-w-0">
                      <div className="font-medium leading-snug">{r.name}</div>
                      <div className="mt-0.5 text-[11.5px] text-fg-3">{r.author} · {r.cat}</div>
                      <div className="mono mt-0.5 text-[11px] text-fg-3">v{r.version} · {r.format}</div>
                    </div>
                  </div>
                </td>
                <td className={`${td} leading-relaxed text-fg-2`}>{r.desc}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {r.tags.map((t) => (
                      <Tag key={t}>{t}</Tag>
                    ))}
                  </div>
                </td>
                <td className={td}>
                  <div className="num font-semibold">{money(r.price)}</div>
                  <div className="mt-0.5 text-[11.5px] text-fg-3">已售 <span className="num">{r.sales.toLocaleString()}</span></div>
                  <div className="mt-1"><Tag tone={tone[r.status]}>{r.status}</Tag></div>
                </td>
                <td data-wheel-skip className={`${td} sticky right-0 ${freezeR(edge)}`}>
                  <Actions row={r} onDelete={() => toast(`已删除 · ${r.name}`)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
    </Shell>
  )
}

/* 4. 行内编辑表格 */
const cellInput = 'h-8 w-full min-w-0 rounded-xs border border-line-2 bg-surface-2 px-2 text-[13px] outline-none transition-all focus:border-accent focus:ring-4 focus:ring-accent/20'

function EditTable() {
  const [rows, setRows] = useState(seed.slice(0, 5))
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState<Row | null>(null)
  // 单元格级：双击直接修改单个字段
  const [cell, setCell] = useState<{ id: number; key: 'name' | 'price' } | null>(null)
  const [edge, setEdge] = useEdge()
  let nextId = Math.max(0, ...rows.map((r) => r.id)) + 1

  const start = (r: Row) => {
    setEditing(r.id)
    setDraft({ ...r })
    setCell(null)
  }
  const save = () => {
    if (!draft) return
    if (!draft.name.trim()) return void toast.error('资源名称不能为空')
    setRows((x) => x.map((r) => (r.id === draft.id ? draft : r)))
    setEditing(null)
    toast(`已保存 · ${draft.name}`)
  }
  const cancel = () => {
    setRows((x) => x.filter((r) => r.name !== '' || r.id !== editing))
    setEditing(null)
  }
  const add = () => {
    const r: Row = { ...seed[0], id: nextId++, name: '', author: '', status: '草稿', price: 0, sales: 0, updated: '2025-06-18' }
    setRows((x) => [r, ...x])
    start(r)
  }
  const patch = (id: number, k: keyof Row, v: string | number) => setRows((x) => x.map((r) => (r.id === id ? { ...r, [k]: v } : r)))

  return (
    <Shell title="行内编辑表格 · Editable" meta="双击单元格 · 或整行编辑" use="双击名称、价格单元格直接修改；点击操作列「编辑」进入整行编辑，回车保存、Esc 取消。">
      <div className="flex justify-end px-4 pb-3">
        <button onClick={add} disabled={editing !== null} className="flex h-8 items-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-semibold text-white transition-all hover:bg-accent-hover disabled:opacity-40">
          <G n="plus" size={13} />
          新增一行
        </button>
      </div>
      <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge}>
        <table className="w-full min-w-[820px] border-separate border-spacing-0" onKeyDown={(e) => { if (editing !== null) { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel() } }}>
          <thead>
            <tr>
              <th className={`${th} w-[260px]`}>资源名称</th>
              <th className={th}>作者</th>
              <th className={th}>状态</th>
              <th className={`${th} w-[120px] text-right`}>价格</th>
              <th className={th}>更新时间</th>
              <th data-wheel-skip className={`${th} sticky right-0 w-[120px] text-right transition-shadow duration-150 ${freezeR(edge)}`}>操作</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line">
            {rows.map((r) => {
              const ed = editing === r.id && draft
              const c = `${td} ${ed ? '!bg-surface-2' : ''}`
              const dbl = (key: 'name' | 'price') => () => editing === null && setCell({ id: r.id, key })
              const isCell = (key: 'name' | 'price') => cell?.id === r.id && cell.key === key
              return (
                <tr key={r.id} className="group/r h-12">
                  <td className={c} onDoubleClick={dbl('name')}>
                    {ed ? (
                      <input autoFocus className={cellInput} value={draft.name} placeholder="资源名称" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                    ) : isCell('name') ? (
                      <input autoFocus className={cellInput} defaultValue={r.name} onBlur={(e) => { patch(r.id, 'name', e.target.value || r.name); setCell(null) }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setCell(null) }} />
                    ) : (
                      <span className="group/c flex cursor-text items-center gap-1.5 truncate font-medium" title="双击编辑">
                        <span className="truncate">{r.name}</span>
                        <G n="edit" size={12} className="text-fg-3 opacity-0 transition-opacity group-hover/c:opacity-100" />
                      </span>
                    )}
                  </td>
                  <td className={`${c} text-fg-2`}>{ed ? <input className={cellInput} value={draft.author} placeholder="作者" onChange={(e) => setDraft({ ...draft, author: e.target.value })} /> : <span className="whitespace-nowrap">{r.author}</span>}</td>
                  <td className={c}>
                    {ed ? (
                      <select className={`${cellInput} pr-1`} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Status })}>
                        {(['已上架', '审核中', '草稿', '已下架'] as Status[]).map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <Tag tone={tone[r.status]}>{r.status}</Tag>
                    )}
                  </td>
                  <td className={`${c} text-right`} onDoubleClick={dbl('price')}>
                    {ed ? (
                      <input type="number" min={0} className={`${cellInput} mono text-right`} value={draft.price} onChange={(e) => setDraft({ ...draft, price: +e.target.value })} />
                    ) : isCell('price') ? (
                      <input autoFocus type="number" min={0} className={`${cellInput} mono text-right`} defaultValue={r.price} onBlur={(e) => { patch(r.id, 'price', Math.max(0, +e.target.value)); setCell(null) }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setCell(null) }} />
                    ) : (
                      <span className="num cursor-text" title="双击编辑">{money(r.price)}</span>
                    )}
                  </td>
                  <td className={`${c} mono whitespace-nowrap text-fg-3`}>{r.updated}</td>
                  <td data-wheel-skip className={`${c} sticky right-0 ${freezeR(edge)}`}>
                    {ed ? (
                      <div className="flex items-center justify-end gap-0.5">
                        <IconBtn n="check" label="保存" tone="accent" onClick={save} />
                        <IconBtn n="x" label="取消" onClick={cancel} />
                      </div>
                    ) : (
                      <div className={`flex items-center justify-end gap-0.5 ${editing !== null ? 'pointer-events-none opacity-30' : ''}`}>
                        <IconBtn n="edit" label="编辑" onClick={() => start(r)} />
                        <IconBtn n="trash" label="删除" tone="danger" onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} />
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </ScrollArea>
    </Shell>
  )
}

export function Box({ on, half, onClick }: { on: boolean; half?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={half ? 'mixed' : on} onClick={onClick} className={`grid size-[16px] place-items-center rounded-[4px] border-2 transition-all duration-150 ${on || half ? 'border-accent bg-accent' : 'border-fg-3/50 hover:border-fg-3'}`}>
      {on ? <G n="check" size={11} className="text-white [&_path]:[stroke-width:3.5]" /> : half ? <span className="h-0.5 w-2 rounded-full bg-white" /> : null}
    </button>
  )
}

export function Tables() {
  return (
    <div className="g-sec">
      <BasicTable />
      <FrozenTable />
      <MultiTable />
      <EditTable />
    </div>
  )
}
