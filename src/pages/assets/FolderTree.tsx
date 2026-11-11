import { useMemo, useState, type ReactNode } from 'react'
import { ASSET_TONE, ChevronRight, DropZone, Folder, FolderOpen, Pin, TreeGroup, TreeRow } from '@/aurora-kit'
import { ALL_ROOT, ROOTS, ancestors, foldersOf, pinFirst, type Asset, type RootId, type ViewRoot } from './store'

export type Loc = { root: ViewRoot; folder: string | null }

const norm = (v: string) => v.trim().toLowerCase()

/* 压叠书签：标题行高、相邻层压叠量（与 -mt-2 一致）、自上而下递增的层级与底色色阶 */
const ROW = 40
const OVERLAP = 8
const Z = ['z-10', 'z-20', 'z-30', 'z-40']
/** 顶层为基础容器色，逐层向 surface-2 过渡（深色微亮、浅色微深，每阶约 1%） */
const LAYER = ['bg-surface', 'bg-[color-mix(in_srgb,var(--surface-2)_33%,var(--surface))]', 'bg-[color-mix(in_srgb,var(--surface-2)_66%,var(--surface))]', 'bg-surface-2']
/** 展开区内凹底色：向页面底色收一阶 */
const WELL = 'bg-[color-mix(in_srgb,var(--bg)_40%,var(--surface))]'

/** 命中文字高亮 */
function Hl({ text, kw }: { text: string; kw: string }) {
  if (!kw) return <>{text}</>
  const i = text.toLowerCase().indexOf(kw)
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-xs bg-accent/25 text-fg">{text.slice(i, i + kw.length)}</mark>
      {text.slice(i + kw.length)}
    </>
  )
}

/**
 * 资产目录树（统一卡片内的压叠书签式折叠）：根目录全部可见，同一时间只展开当前所在的根目录（loc.root）。
 * 自上而下层级递增，下层以向上投影压住上层底边；当前块 flex-grow 1 撑满中间并独立滚动；其余块收为 40px 标题行，
 * 因顺序固定，排在当前块之前的自然贴顶、之后的贴底；切换时过渡 flex-grow，形成卷轴式平滑展开 / 收起。
 * 子文件夹：根目录主题色图标；系统文件夹（爆点切片）置顶并带置顶标记；区分收起 / 打开（展开或正在查看时为打开）。
 * q：实时模糊查询，展开区只保留命中文件夹及其祖先并自动展开；折叠行显示命中数量。
 * 拖拽：列表卡片可拖到目录行（含折叠标题行）上移动（canDrop / onDrop），经过时目录行高亮。
 */
export type DropLoc = { root: RootId; folder: string | null }

export default function FolderTree({ items, loc, open, q, onGo, onToggle, canDrop, onDrop }: { items: Asset[]; loc: Loc; open: Set<string>; q: string; onGo: (l: Loc) => void; onToggle: (id: string, on?: boolean) => void; canDrop: (dragId: string, to: DropLoc) => boolean; onDrop: (dragId: string, to: DropLoc) => void }) {
  // 当前处于「全部资产」时，保持最近展开的分类树在手风琴中展开，选中高亮落在顶部「全部资产」
  const [expandedRoot, setExpandedRoot] = useState<RootId>(loc.root === 'all' ? 'product' : loc.root)
  if (loc.root !== 'all' && loc.root !== expandedRoot) setExpandedRoot(loc.root)

  const zone = (to: { root: RootId; folder: string | null }, row: ReactNode, className?: string) => (
    <DropZone id={`tree:${to.root}:${to.folder ?? ''}`} accept={(d) => canDrop(d, to)} onDrop={(d) => onDrop(d, to)} className={className}>
      {row}
    </DropZone>
  )
  const kw = norm(q)
  // 搜索时可见的文件夹：命中项 + 其祖先
  const hits = useMemo(() => {
    if (!kw) return null
    const keep = new Set<string>()
    items.filter((a) => a.kind === 'folder' && !a.deletedAt && norm(a.name).includes(kw)).forEach((f) => ancestors(items, f.id).forEach((x) => keep.add(x.id)))
    return keep
  }, [items, kw])

  const kidsOf = (root: RootId, parent: string | null) => foldersOf(items, root, parent).filter((f) => !hits || hits.has(f.id))
  // 各根目录下的命中数（只计名称命中的文件夹，不计祖先）
  const hitCount = (root: RootId) => (kw ? items.filter((a) => a.root === root && a.kind === 'folder' && !a.deletedAt && norm(a.name).includes(kw)).length : 0)

  const branch = (root: RootId, parent: string | null, depth: number): ReactNode =>
    kidsOf(root, parent)
      .sort((a, b) => pinFirst(a, b) || a.name.localeCompare(b.name, 'zh'))
      .map((f) => {
        const kids = kidsOf(root, f.id).length > 0
        const expanded = kids && (!!hits || open.has(f.id))
        const on = loc.root === root && loc.folder === f.id
        const Icon = expanded || on ? FolderOpen : Folder
        return (
          <div key={f.id}>
            {zone(
              { root, folder: f.id },
              <TreeRow
                depth={depth}
                open={expanded}
                expandable={kids}
                selected={on}
                icon={<Icon size={16} className={ASSET_TONE[root].text} />}
                onToggle={hits ? undefined : () => onToggle(f.id)}
                onClick={() => (onGo({ root, folder: f.id }), kids && !hits && onToggle(f.id, on ? !expanded : true))}
              >
                <Hl text={f.name} kw={kw} />
                {f.locked && <Pin size={12} aria-label="置顶" className="ml-1.5 inline-block align-[-1px] text-fg-3" />}
              </TreeRow>,
            )}
            {expanded && <TreeGroup depth={depth}>{branch(root, f.id, depth + 1)}</TreeGroup>}
          </div>
        )
      })

  const atAll = loc.root === 'all'
  const AllIcon = ALL_ROOT.icon

  return (
    // 统一导航卡片：大圆角 16 + surface + 卡片阴影，圆角裁切内部所有层
    <div role="tree" aria-label="资产目录" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      {/* 顶部总分类：全部资产 */}
      <div className={`relative z-10 flex h-10 shrink-0 items-center border-b border-line bg-surface ${atAll ? '' : 'px-1.5'}`}>
        <button
          type="button"
          role="treeitem"
          aria-selected={atAll}
          onClick={() => onGo({ root: 'all', folder: null })}
          className={`flex w-full items-center gap-2 text-left text-[14px] transition-colors duration-150 ${
            atAll ? 'h-10 rounded-t-lg bg-accent-soft px-3.5 font-bold text-fg' : 'h-9 rounded-sm px-2 font-medium text-fg-2 hover:bg-surface-3/50 hover:text-fg'
          }`}
        >
          <AllIcon size={16} variant="solid" className={`shrink-0 transition-colors duration-300 ${atAll ? 'text-accent' : 'text-fg-3'}`} />
          <span className="min-w-0 flex-1 truncate">{ALL_ROOT.name}</span>
        </button>
      </div>
      {ROOTS.map((r, i) => {
        const active = expandedRoot === r.id
        const atRoot = loc.root === r.id && loc.folder === null
        const tone = ASSET_TONE[r.id]
        const n = hitCount(r.id)
        const empty = kidsOf(r.id, null).length === 0
        const last = i === ROOTS.length - 1
        // 根目录被选中：高亮铺满标题行（尺寸、上圆角与本层卡片一致）；下方有子目录时底边为直角贴合展开区（子目录不加底色）
        const joined = atRoot && !empty
        // 「夹击」展开区的两层：展开项自身（压住上方）与紧随其后的一项（压住展开区底边）
        const pressing = active || ROOTS[i - 1]?.id === expandedRoot
        // 标题行 40；非末项多出 OVERLAP 被下一层压住
        const base = last ? ROW : ROW + OVERLAP
        return (
          <section
            key={r.id}
            aria-label={r.name}
            // 挤压折叠：flex-grow 0 ↔ 1（300ms，系统缓动）；自上而下 z-index 递增，-mt-2 让下层压住上层底边（含其底部圆角）
            className={`relative flex flex-col transition-[flex-grow] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none ${Z[i]} ${i > 0 ? '-mt-2' : ''}`}
            style={{ flex: `${active ? 1 : 0} ${active ? 1 : 0} ${base}px`, minHeight: base }}
          >
            {/* 向上投影：系统阴影令牌旋转 180° 即为向上投射（圆角随之翻到上方）；位于本层内容之下，只落在上一层表面 */}
            {i > 0 && (
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-0 -z-10 rotate-180 rounded-b-lg shadow-[var(--shadow-2)] transition-opacity duration-300 ease-[var(--ease-out)] motion-reduce:transition-none ${pressing ? 'opacity-100' : 'opacity-60'}`}
              />
            )}
            {/* 本层卡片：顶部圆角外露，底部圆角被下一层遮挡；越往下底色越亮 / 深一阶 */}
            <div className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-lg ${LAYER[i]}`}>
              {/* 标题行：收起态弱化文字 + 展开箭头；展开态加粗高亮，并向下投出细影压住自身展开区 */}
              {zone(
                { root: r.id, folder: null },
                <div className={`relative z-10 flex h-10 items-center transition-shadow duration-300 ease-[var(--ease-out)] motion-reduce:transition-none ${LAYER[i]} ${atRoot ? '' : 'px-1.5'} ${active && !joined ? 'shadow-[var(--shadow-1)]' : ''}`}>
                  <button
                    type="button"
                    role="treeitem"
                    aria-expanded={active}
                    aria-selected={atRoot}
                    onClick={() => onGo({ root: r.id, folder: null })}
                    className={`flex w-full items-center gap-2 text-left text-[14px] transition-colors duration-150 ${atRoot ? `h-10 rounded-t-lg px-3.5 ${joined ? 'rounded-b-none' : 'rounded-b-lg'}` : 'h-9 rounded-sm px-2'} ${atRoot ? 'bg-accent-soft text-fg' : active ? 'text-fg hover:bg-surface-3/50' : 'text-fg-2 hover:bg-surface-3/50 hover:text-fg'}`}
                  >
                    <r.icon size={16} variant="solid" className={`shrink-0 transition-colors duration-300 ${active ? tone.text : 'text-fg-3'}`} />
                    <span className={`min-w-0 flex-1 truncate ${active ? 'font-bold' : 'font-medium'}`}>{r.name}</span>
                    {!active && n > 0 && <span className="num rounded-full bg-surface-3 px-1.5 text-[11px] leading-[18px] text-fg-2">{n}</span>}
                    <ChevronRight size={14} className={`shrink-0 text-fg-3 transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none ${active ? 'rotate-90' : ''}`} />
                  </button>
                </div>,
                'shrink-0',
              )}
              {/* 展开区：内凹一阶的底色，上受标题行、下受后一层压叠；仅此区域纵向滚动；折叠项内容不可交互（inert） */}
              <div
                inert={!active}
                aria-hidden={!active}
                className={`scroll-hover min-h-0 flex-1 overflow-y-auto px-1.5 transition-colors duration-300 motion-reduce:transition-none pt-2 ${last ? 'pb-2' : 'pb-4'} ${active ? WELL : ''}`}
              >
                {!empty ? (
                  <div role="group" className="space-y-0.5 pl-2">
                    {branch(r.id, null, 0)}
                  </div>
                ) : (
                  <p className="px-4 py-2 text-[12px] text-fg-3">{hits ? `没有匹配「${q.trim()}」的目录` : '暂无文件夹'}</p>
                )}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
