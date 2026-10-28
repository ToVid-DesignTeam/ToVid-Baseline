import { useMemo, useState, type ReactNode } from 'react'
import { Panel } from './ui'
import { nn, useCompact } from './layout'
import { G, IconBtn } from './glyphs'
import { Box } from './table'

type Node = { id: string; name: string; type: 'folder' | 'figma' | 'image' | 'font' | 'cube' | 'file'; children?: Node[] }

const data: Node[] = [
  {
    id: 'ui',
    name: 'UI 套件',
    type: 'folder',
    children: [
      {
        id: 'ui-dash',
        name: '星云数据看板',
        type: 'folder',
        children: [
          { id: 'ui-dash-1', name: '看板 · 深色.fig', type: 'figma' },
          { id: 'ui-dash-2', name: '看板 · 浅色.fig', type: 'figma' },
          { id: 'ui-dash-3', name: '封面预览.png', type: 'image' },
        ],
      },
      { id: 'ui-mobile', name: '记账移动应用', type: 'folder', children: [{ id: 'ui-mobile-1', name: 'iOS 64 屏.fig', type: 'figma' }] },
    ],
  },
  {
    id: '3d',
    name: '3D 素材',
    type: 'folder',
    children: [
      { id: '3d-1', name: '暖阳场景 01.blend', type: 'cube' },
      { id: '3d-2', name: '暖阳场景 02.blend', type: 'cube' },
    ],
  },
  { id: 'font', name: '字体', type: 'folder', children: [{ id: 'font-1', name: 'Nova Sans.otf', type: 'font' }] },
  { id: 'readme', name: '授权说明.pdf', type: 'file' },
]

const clone = (n: Node[]): Node[] => n.map((x) => ({ ...x, children: x.children && clone(x.children) }))
const iconOf = (n: Node, open: boolean) => (n.type === 'folder' ? (open ? 'folderOpen' : 'folder') : n.type)
const tint: Record<Node['type'], string> = { folder: 'text-warning', figma: 'text-accent', image: 'text-success', font: 'text-pink', cube: 'text-blue', file: 'text-fg-3' }
const leaves = (n: Node): string[] => (n.children?.length ? n.children.flatMap(leaves) : [n.id])

/** 缩进：每级 18px；首级左内边距 6px；展开箭头 16px（引导线对齐箭头中心） */
export const TREE_INDENT = 18
const TREE_PAD = 6

/**
 * 目录树节点行（规范组件）：缩进 + 展开箭头 + 图标 + 名称 + 尾部操作。行高 36，圆角 8，选中只显示 accent-soft 背景（无左侧指示条）。
 * expandable：是否显示展开箭头（无子级时占位隐藏，保证同级图标对齐）；点击箭头只切换展开（onToggle），点击行触发 onClick。
 */
export function TreeRow({ depth, open, expandable, selected, icon, lead, tail, onClick, onToggle, children }: { depth: number; open?: boolean; expandable?: boolean; selected?: boolean; icon?: ReactNode; lead?: ReactNode; tail?: ReactNode; onClick?: () => void; onToggle?: () => void; children: ReactNode }) {
  return (
    <div
      role="treeitem"
      aria-expanded={expandable ? !!open : undefined}
      aria-selected={selected}
      onClick={onClick}
      className={`group/n relative flex h-9 cursor-pointer items-center gap-1.5 rounded-sm pr-1.5 text-[14px] transition-colors duration-150 select-none ${selected ? 'bg-accent-soft text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}
      style={{ paddingLeft: TREE_PAD + depth * TREE_INDENT }}
    >
      <span
        onClick={onToggle ? (e) => (e.stopPropagation(), onToggle()) : undefined}
        className={`grid size-4 shrink-0 place-items-center rounded-xs text-fg-3 transition-transform duration-200 hover:text-fg ${open ? 'rotate-90' : ''} ${expandable ? '' : 'invisible'}`}
      >
        <G n="chevR" size={12} />
      </span>
      {lead}
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {tail}
    </div>
  )
}

/** 子级容器：带竖向引导线（对齐父级展开箭头中心，1px line-2）；depth 为父级层级 */
export function TreeGroup({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <div role="group" className="relative">
      {children}
      <span aria-hidden className="pointer-events-none absolute top-0 bottom-1 w-px bg-line-2" style={{ left: TREE_PAD + depth * TREE_INDENT + 7.5 }} />
    </div>
  )
}

/* 演示数据节点行 */
function Row({ depth, node, open, selected, onClick, lead, tail, children }: { depth: number; node: Node; open: boolean; selected?: boolean; onClick?: () => void; lead?: ReactNode; tail?: ReactNode; children?: ReactNode }) {
  return (
    <TreeRow depth={depth} open={open} expandable={!!node.children} selected={selected} onClick={onClick} lead={lead} tail={tail} icon={<G n={iconOf(node, open)} size={15} className={tint[node.type]} />}>
      {children ?? node.name}
    </TreeRow>
  )
}

/* 1. 普通目录树：单击展开 / 折叠并选中 */
function BasicTree() {
  const [open, setOpen] = useState<Set<string>>(new Set(['ui', 'ui-dash']))
  const [sel, setSel] = useState('ui-dash-1')
  const render = (list: Node[], d = 0): ReactNode =>
    list.map((n) => (
      <div key={n.id}>
        <Row
          depth={d}
          node={n}
          open={open.has(n.id)}
          selected={sel === n.id}
          onClick={() => {
            setSel(n.id)
            if (n.children) setOpen((s) => { const x = new Set(s); x.has(n.id) ? x.delete(n.id) : x.add(n.id); return x })
          }}
        />
        {n.children && open.has(n.id) && <TreeGroup depth={d}>{render(n.children, d + 1)}</TreeGroup>}
      </div>
    ))
  return (
    <Panel title="普通目录树 · Basic" meta="单击展开 · 选中">
      <div role="tree">{render(data)}</div>
    </Panel>
  )
}

/* 2. 带操作目录树：查找 / 新增 / 重命名 / 删除 */
function ActionTree() {
  const [tree, setTree] = useState(() => clone(data))
  const [open, setOpen] = useState<Set<string>>(new Set(['ui', '3d']))
  const [sel, setSel] = useState('')
  const [edit, setEdit] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [seq, setSeq] = useState(1)

  const map = (list: Node[], f: (n: Node) => Node | null): Node[] =>
    list.flatMap((n) => {
      const r = f(n)
      if (!r) return []
      return [{ ...r, children: r.children && map(r.children, f) }]
    })
  const rename = (id: string, name: string) => setTree((t) => map(t, (n) => (n.id === id ? { ...n, name: name.trim() || n.name } : n)))
  const remove = (id: string) => setTree((t) => map(t, (n) => (n.id === id ? null : n)))
  const add = (pid: string | null) => {
    const id = `new-${seq}`
    setSeq((s) => s + 1)
    const node: Node = { id, name: '新建文件夹', type: 'folder', children: [] }
    if (!pid) setTree((t) => [...t, node])
    else {
      setTree((t) => map(t, (n) => (n.id === pid ? { ...n, children: [...(n.children ?? []), node] } : n)))
      setOpen((s) => new Set(s).add(pid))
    }
    setEdit(id)
    setSel(id)
  }

  // 查找：保留命中节点及其祖先，并自动展开
  const kw = q.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!kw) return tree
    const f = (list: Node[]): Node[] =>
      list.flatMap((n) => {
        const kids = n.children ? f(n.children) : undefined
        return n.name.toLowerCase().includes(kw) || kids?.length ? [{ ...n, children: kids ?? n.children }] : []
      })
    return f(tree)
  }, [tree, kw])

  const hl = (name: string) => {
    if (!kw) return name
    const i = name.toLowerCase().indexOf(kw)
    if (i < 0) return name
    return (
      <>
        {name.slice(0, i)}
        <mark className="rounded-[2px] bg-accent/30 text-fg">{name.slice(i, i + kw.length)}</mark>
        {name.slice(i + kw.length)}
      </>
    )
  }

  const render = (list: Node[], d = 0): ReactNode =>
    list.map((n) => {
      const isOpen = !!kw || open.has(n.id)
      return (
        <div key={n.id}>
          <Row
            depth={d}
            node={n}
            open={isOpen}
            selected={sel === n.id}
            onClick={() => {
              if (edit === n.id) return
              setSel(n.id)
              if (n.children && !kw) setOpen((s) => { const x = new Set(s); x.has(n.id) ? x.delete(n.id) : x.add(n.id); return x })
            }}
            tail={
              edit !== n.id && (
                <span className="flex opacity-0 transition-opacity duration-150 group-hover/n:opacity-100" onClick={(e) => e.stopPropagation()}>
                  {n.children && <IconBtn n="plus" label="新增子文件夹" onClick={() => add(n.id)} />}
                  <IconBtn n="edit" label="重命名" onClick={() => setEdit(n.id)} />
                  <IconBtn n="trash" label="删除" tone="danger" onClick={() => remove(n.id)} />
                </span>
              )
            }
          >
            {edit === n.id ? (
              <input
                autoFocus
                defaultValue={n.name}
                onFocus={(e) => e.target.select()}
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => { rename(n.id, e.target.value); setEdit(null) }}
                onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEdit(null) }}
                className="h-6 w-full rounded-xs border border-accent bg-surface-2 px-1.5 text-[14px] text-fg ring-4 ring-accent/20 outline-none"
              />
            ) : (
              hl(n.name)
            )}
          </Row>
          {n.children && isOpen && <TreeGroup depth={d}>{render(n.children, d + 1)}</TreeGroup>}
        </div>
      )
    })

  return (
    <Panel title="带操作目录树 · Actions" meta="增 · 删 · 改 · 查">
      <div className="mb-2 flex gap-1.5">
        <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-sm border border-line-2 bg-surface-2 px-2.5 text-fg-3 transition-all focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20 focus-within:text-accent">
          <G n="search" size={14} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="查找节点" className="min-w-0 flex-1 bg-transparent text-[12.5px] text-fg outline-none placeholder:text-fg-3" />
          {q && (
            <button onClick={() => setQ('')} className="text-fg-3 hover:text-fg">
              <G n="x" size={12} />
            </button>
          )}
        </label>
        <button onClick={() => add(null)} title="新增根目录" className="grid size-8 place-items-center rounded-sm bg-accent text-white transition-colors hover:bg-accent-hover">
          <G n="plus" size={14} />
        </button>
      </div>
      <div role="tree">{filtered.length ? render(filtered) : <div className="py-6 text-center text-[12px] text-fg-3">没有匹配「{q}」的节点</div>}</div>
      <div className="mt-2 text-[11px] text-fg-3">悬停节点显示操作 · 回车确认 · Esc 取消</div>
    </Panel>
  )
}

/* 3. 可选中目录树：复选框，父子联动 + 半选态 */
function CheckTree() {
  const [open, setOpen] = useState<Set<string>>(new Set(['ui', 'ui-dash', '3d']))
  const [checked, setChecked] = useState<Set<string>>(new Set(['ui-dash-1', 'ui-dash-2', '3d-1']))
  const total = data.flatMap(leaves).length

  const toggle = (n: Node) => {
    const ids = leaves(n)
    const all = ids.every((i) => checked.has(i))
    setChecked((s) => {
      const x = new Set(s)
      ids.forEach((i) => (all ? x.delete(i) : x.add(i)))
      return x
    })
  }
  const render = (list: Node[], d = 0): ReactNode =>
    list.map((n) => {
      const ids = leaves(n)
      const c = ids.filter((i) => checked.has(i)).length
      const isOpen = open.has(n.id)
      return (
        <div key={n.id}>
          <Row
            depth={d}
            node={n}
            open={isOpen}
            onClick={() => (n.children ? setOpen((s) => { const x = new Set(s); x.has(n.id) ? x.delete(n.id) : x.add(n.id); return x }) : toggle(n))}
            lead={
              <span onClick={(e) => e.stopPropagation()} className="grid place-items-center">
                <Box on={c === ids.length} half={c > 0 && c < ids.length} onClick={() => toggle(n)} />
              </span>
            }
            tail={n.children && c > 0 ? <span className="num text-[11.5px] text-fg-3">{c}/{ids.length}</span> : null}
          />
          {n.children && isOpen && <TreeGroup depth={d}>{render(n.children, d + 1)}</TreeGroup>}
        </div>
      )
    })
  return (
    <Panel title="可选中目录树 · Checkable" meta="父子联动 · 半选态">
      <div role="tree">{render(data)}</div>
      <div className="mt-2 flex items-center justify-between text-[11.5px] text-fg-3">
        <span>
          已选 <span className="num text-fg">{checked.size}</span> / <span className="num">{total}</span> 个文件
        </span>
        <span className="flex gap-3">
          <button className="hover:text-accent" onClick={() => setChecked(new Set(data.flatMap(leaves)))}>全选</button>
          <button className="hover:text-accent" onClick={() => setChecked(new Set())}>清空</button>
        </span>
      </div>
    </Panel>
  )
}

export function Trees() {
  const compact = useCompact()
  return (
    <div className="g-sec">
      <div className="g-row" style={nn(8, 12, compact)}>
        <BasicTree />
        <ActionTree />
        <CheckTree />
      </div>
    </div>
  )
}
