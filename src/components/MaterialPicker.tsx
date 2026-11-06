import { useMemo, useState, type ReactNode } from 'react'
import { ASSET_TONE, AssetCard, AssetFolder, AutoGrid, Breadcrumb, Btn, Field, FilterAction, Folder, FolderOpen, Modal, SearchAction, SortAction, Tag, TreeGroup, TreeRow, X } from '@/aurora-kit'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { mediaOf, subOf } from '@/pages/assets/AssetItem'
import { KIND_NAME, ancestors, childrenOf, foldersOf, pinFirst, rootOf, useAssets, type Asset, type Kind, type RootId } from '@/pages/assets/store'

/**
 * 素材库 / 数字人库 / 商品库选择（全站共用，root 指定资产根目录，默认素材库）：与资产库素材库一致——左侧目录搜索 + 目录树、右侧面包屑 + 文件夹 / 文件卡片（AssetCard）、顶部搜索 / 排序 / 筛选。
 * 点击文件夹进入；点击文件卡片选中（multi 时可多选，最多 max 个）。
 */

/** 弹窗骨架：标题 + 搜索筛选 / 内容 / 底部（已选信息 + 取消 / 确定） */
export function PickerFrame({ title, tools, children, note, ok, onClose, onOk }: { title: string; tools: ReactNode; children: ReactNode; note: ReactNode; ok: boolean; onClose: () => void; onOk: () => void }) {
  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h3 className="text-[16px] font-bold tracking-[-0.015em]">{title}</h3>
        <div className="flex shrink-0 items-center gap-2">
          {tools}
          <span className="mx-1 h-5 w-px bg-line-2" />
          <button onClick={onClose} aria-label="关闭" className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
            <X size={16} />
          </button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">{children}</div>
      <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-line px-6 py-4">
        <span className="min-w-0 truncate text-[13px] text-fg-3">{note}</span>
        <div className="flex shrink-0 gap-2">
          <Btn v="ghost" onClick={onClose}>
            取消
          </Btn>
          <Btn disabled={!ok} onClick={onOk}>
            确定
          </Btn>
        </div>
      </footer>
    </>
  )
}

export const PickerEmpty = ({ children }: { children: ReactNode }) => <div className="grid h-60 place-items-center rounded-lg bg-surface-2 text-[13px] text-fg-3">{children}</div>

/** 素材库目录树：样式同资产库目录（TreeRow，素材库主题色，根目录面性图标，子文件夹收起 / 打开图标）；q 实时过滤并保留祖先 */
export function MaterialTree({ root: rootId = 'material', items, folder, open, q, onGo, onToggle, tail, nameOf }: { root?: RootId; items: Asset[]; folder: string | null; open: Set<string>; q: string; onGo: (id: string | null) => void; onToggle: (id: string, on?: boolean) => void; tail?: (id: string | null) => ReactNode; nameOf?: (f: Asset) => ReactNode }) {
  const kw = q.trim().toLowerCase()
  const hits = useMemo(() => {
    if (!kw) return null
    const keep = new Set<string>()
    items.filter((a) => a.root === rootId && a.kind === 'folder' && !a.deletedAt && a.name.toLowerCase().includes(kw)).forEach((f) => ancestors(items, f.id).forEach((x) => keep.add(x.id)))
    return keep
  }, [items, kw, rootId])
  const kids = (parent: string | null) => foldersOf(items, rootId, parent).filter((f) => !hits || hits.has(f.id))
  const tone = ASSET_TONE[rootId].text
  const branch = (parent: string | null, depth: number): ReactNode =>
    kids(parent)
      .sort((a, b) => pinFirst(a, b) || a.name.localeCompare(b.name, 'zh'))
      .map((f) => {
        const has = kids(f.id).length > 0
        const expanded = has && (!!hits || open.has(f.id))
        const on = folder === f.id
        const Icon = expanded || on ? FolderOpen : Folder
        return (
          <div key={f.id}>
            <TreeRow depth={depth} open={expanded} expandable={has} selected={on} icon={<Icon size={16} className={tone} />} tail={tail?.(f.id)} onToggle={hits ? undefined : () => onToggle(f.id)} onClick={() => (onGo(f.id), has && !hits && onToggle(f.id, on ? !expanded : true))}>
              {nameOf?.(f) ?? f.name}
            </TreeRow>
            {expanded && <TreeGroup depth={depth}>{branch(f.id, depth + 1)}</TreeGroup>}
          </div>
        )
      })
  const root = rootOf(rootId)
  const rootOpen = kids(null).length > 0 && (!!hits || open.has(rootId))
  return (
    <div role="tree" aria-label={`${root.name}目录`} className="space-y-1">
      <TreeRow depth={0} open={rootOpen} expandable={kids(null).length > 0} selected={folder === null} icon={<root.icon size={16} variant="solid" className={tone} />} tail={tail?.(null)} onToggle={hits ? undefined : () => onToggle(rootId)} onClick={() => onGo(null)}>
        <span className="font-semibold text-fg">{root.name}</span>
      </TreeRow>
      {rootOpen && <TreeGroup depth={0}>{branch(null, 1)}</TreeGroup>}
      {hits && hits.size === 0 && <div className="px-2 pt-2 text-[12px] text-fg-3">没有匹配「{q.trim()}」的目录</div>}
    </div>
  )
}

/** 固定分组目录（替代真实文件夹树）：根目录下只列出各分组，q 实时过滤分组名称 */
function ScopeTree({ root: rootId, scopes, current, open, q, onGo, onToggle }: { root: RootId; scopes: BrowserScope[]; current: string | null; open: boolean; q: string; onGo: (id: string | null) => void; onToggle: () => void }) {
  const kw = q.trim().toLowerCase()
  const shown = kw ? scopes.filter((s) => s.name.toLowerCase().includes(kw)) : scopes
  const root = rootOf(rootId)
  const tone = ASSET_TONE[rootId].text
  const expanded = shown.length > 0 && (!!kw || open)
  return (
    <div role="tree" aria-label={`${root.name}目录`} className="space-y-1">
      <TreeRow depth={0} open={expanded} expandable={shown.length > 0} selected={current === null} icon={<root.icon size={16} variant="solid" className={tone} />} onToggle={kw ? undefined : onToggle} onClick={() => onGo(null)}>
        <span className="font-semibold text-fg">{root.name}</span>
      </TreeRow>
      {expanded && (
        <TreeGroup depth={0}>
          {shown.map((s) => {
            const Icon = current === s.id ? FolderOpen : Folder
            return (
              <TreeRow key={s.id} depth={1} selected={current === s.id} icon={<Icon size={16} className={tone} />} onClick={() => onGo(s.id)}>
                {s.name}
              </TreeRow>
            )
          })}
        </TreeGroup>
      )}
      {kw && shown.length === 0 && <div className="px-2 pt-2 text-[12px] text-fg-3">没有匹配「{q.trim()}」的目录</div>}
    </div>
  )
}

/** 目录展开状态：toggle(id, on?) */
export function useTreeOpen(init: string[] = ['material', 'human', 'product']) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(init))
  const toggle = (id: string, on?: boolean) =>
    setOpen((s) => {
      const x = new Set(s)
      ;(on ?? !x.has(id)) ? x.add(id) : x.delete(id)
      return x
    })
  const reveal = (ids: string[]) => setOpen((s) => new Set([...s, ...ids]))
  return { open, toggle, reveal }
}

/** 目录搜索框（同资产库） */
export function DirSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field
      layout="icon"
      icon="search"
      placeholder="搜索目录"
      value={value}
      onChange={onChange}
      className="shrink-0"
      suffix={
        value && (
          <button onClick={() => onChange('')} aria-label="清除" className="mr-2 grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg">
            <X size={16} />
          </button>
        )
      }
    />
  )
}

/** 额外筛选（如视频「拆解状态」）：分组选项 + 判断函数 */
export type PickerFilter = { groups: Record<string, string[]>; test: (a: Asset, values: string[]) => boolean }

type FileKind = Exclude<Kind, 'folder'>

/** 素材库选择弹窗（固定 MEDIA 尺寸）；kind 可传数组，同时浏览多种素材（如图片 / 视频 / 音频） */
/** browse：浏览内容的附加设置（固定分组 / 附加筛选栏 / 自定义缩略区），如选择音色传 useVoiceBrowse() 的返回值 */
export function MaterialPickerModal({ open, onClose, onPick, kind, root = 'material', title = `从${rootOf(root).name}选择`, multi, max = 1, filter, browse }: { open: boolean; onClose: () => void; onPick: (list: Asset[]) => void; kind: FileKind | FileKind[]; root?: RootId; title?: string; multi?: boolean; max?: number; filter?: PickerFilter; browse?: BrowseExtras }) {
  return (
    <Modal open={open} onClose={onClose} variant="media" label={title}>
      {open && <MaterialPicker root={root} kind={kind} title={title} multi={multi} max={max} filter={filter} browse={browse} onClose={onClose} onPick={onPick} />}
    </Modal>
  )
}

/** 资产库浏览：目录搜索 + 目录树（左）/ 面包屑 + 文件夹与文件卡片（右）+ 顶部搜索 / 排序 / 筛选。返回 tools（放标题栏右侧）与 body（放 flex 行容器内） */
/** 固定分组：test 决定文件是否属于该分组（不论所在文件夹，平铺展示） */
export type BrowserScope = { id: string; name: string; test: (a: Asset, items: Asset[]) => boolean }
export type BrowserOpts = {
  root: RootId
  kinds: Exclude<Kind, 'folder'>[]
  filter?: PickerFilter
  /** 多选：已选 id + 切换（卡片常显复选） */
  sel?: string[]
  onToggle?: (a: Asset, on: boolean) => void
  /** 单选即用：点击文件卡片直接选用（不显示复选） */
  onPick?: (a: Asset) => void
  /** 单选即用时标记当前已选项 */
  current?: string
  /** 自定义文件缩略区（如音色试听） */
  media?: (a: Asset) => ReactNode
  /** 不参与选择的文件（如选择基底形象时排除衍生形象） */
  hide?: (a: Asset) => boolean
  /** 只按固定分组浏览（如选择音色：系统预设音色 / 自定义音色）：目录树只显示这些分组，默认进入第一个分组 */
  scopes?: BrowserScope[]
  /** 列表上方的附加筛选（如音色性别 / 语种 / 年龄段）：bar 渲染筛选栏（传入当前文件数），test 过滤文件，active 为有筛选条件；分组模式下只在分组内显示 */
  refine?: { bar: (total: number) => ReactNode; test: (a: Asset) => boolean; active: boolean }
}
export type BrowseExtras = Pick<BrowserOpts, 'scopes' | 'refine' | 'media'>

export function useLibraryBrowser({ root, kinds, filter, sel = [], onToggle, onPick, current, media, hide, scopes, refine }: BrowserOpts) {
  const { items } = useAssets()
  const noun = kinds.map((k) => KIND_NAME[k]).join(' / ')
  // 分组模式下 folder 存分组 id
  const [folder, setFolder] = useState<string | null>(scopes?.[0]?.id ?? null)
  const tree = useTreeOpen()
  const [dirQ, setDirQ] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [flt, setFlt] = useState<string[]>([])
  const scope = scopes?.find((s) => s.id === folder)
  const go = (id: string | null) => (setFolder(id), setQ(''), !scopes && tree.reveal(ancestors(items, id).slice(0, -1).map((a) => a.id)))
  const trail = scopes ? [] : ancestors(items, folder)
  const kw = q.trim().toLowerCase()
  const usable = (a: Asset) => (kinds as Kind[]).includes(a.kind) && !a.gen && !hide?.(a)
  const inScope = (s: BrowserScope) => items.filter((a) => !a.deletedAt && a.root === root && usable(a) && s.test(a, items))
  const list = useMemo(() => {
    const cmp = sorter<Asset>(sort, dir, (a) => (a.kind === 'folder' ? 0 : 1 + kinds.indexOf(a.kind as Exclude<Kind, 'folder'>)))
    // 分组模式：分组内平铺文件；根目录只显示分组卡片（另行渲染）
    const base = scopes ? (scope ? inScope(scope) : []) : childrenOf(items, root, folder)
    return base
      // AI 生图中的图片尚无内容，不可选用
      .filter((a) => a.kind === 'folder' || ((kinds as Kind[]).includes(a.kind) && !a.gen))
      .filter((a) => !hide?.(a))
      .filter((a) => !kw || a.name.toLowerCase().includes(kw))
      .filter((a) => !flt.length || a.kind === 'folder' || !filter || filter.test(a, flt))
      // 附加筛选有条件时只看符合条件的文件，隐藏文件夹
      .filter((a) => !refine?.active || (a.kind !== 'folder' && refine.test(a)))
      .sort((a, b) => pinFirst(a, b) || Number(b.kind === 'folder') - Number(a.kind === 'folder') || cmp(a, b))
  }, [items, root, folder, kinds, kw, flt, filter, sort, dir, hide, scopes, refine?.active, refine?.test]) // eslint-disable-line react-hooks/exhaustive-deps
  const scopeCards = scopes && !scope ? scopes.filter((s) => !kw || s.name.toLowerCase().includes(kw)) : []
  const showRefine = !!refine && (!scopes || !!scope)
  const path = [rootOf(root).name, ...(scope ? [scope.name] : trail.map((a) => a.name))]
  const badge = (a: Asset) => (a.id === current ? <Tag tone="accent">当前</Tag> : a.kind === 'video' && a.analyzed ? <Tag tone="accent">已拆解</Tag> : undefined)
  const tools = (
    <>
      <SearchAction value={q} onChange={setQ} placeholder={`搜索${path[path.length - 1]}`} />
      <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
      {filter && <FilterAction groups={filter.groups} value={flt} onChange={setFlt} />}
    </>
  )
  const body = (
    <>
      <aside className="flex w-60 shrink-0 flex-col gap-3 border-r border-line py-4 pr-4 pl-6">
        <DirSearch value={dirQ} onChange={setDirQ} />
        <div className="-mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
          {scopes ? (
            <ScopeTree root={root} scopes={scopes} current={folder} open={tree.open.has(root)} q={dirQ} onGo={go} onToggle={() => tree.toggle(root)} />
          ) : (
            <MaterialTree root={root} items={items} folder={folder} open={tree.open} q={dirQ} onGo={go} onToggle={tree.toggle} />
          )}
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-4">
        <Breadcrumb path={path} onGo={(d) => go(d === 0 ? null : scopes ? folder : trail[d - 1].id)} />
        {showRefine && refine.bar(list.filter((a) => a.kind !== 'folder').length)}
        {scopeCards.length ? (
          <AutoGrid min={180} max={8} gap={8} className="-mx-2">
            {scopeCards.map((s) => (
              <AssetCard key={s.id} media={<AssetFolder kind={root} />} title={s.name} sub={`${inScope(s).length} 个${noun}`} onOpen={() => go(s.id)} />
            ))}
          </AutoGrid>
        ) : list.length ? (
          <AutoGrid min={180} max={8} gap={8} className="-mx-2">
            {list.map((a) =>
              a.kind === 'folder' ? (
                <AssetCard key={a.id} media={mediaOf(a)} title={a.name} sub={subOf(a, items)} onOpen={() => go(a.id)} />
              ) : onPick ? (
                <AssetCard key={a.id} media={media?.(a) ?? mediaOf(a)} title={a.name} badge={badge(a)} sub={subOf(a, items)} onOpen={() => onPick(a)} />
              ) : (
                <AssetCard key={a.id} media={media?.(a) ?? mediaOf(a)} title={a.name} badge={badge(a)} sub={subOf(a, items)} selecting selected={sel.includes(a.id)} onSelect={(on) => onToggle?.(a, on)} />
              ),
            )}
          </AutoGrid>
        ) : (
          <PickerEmpty>{kw || flt.length || (showRefine && refine.active) ? `没有找到符合条件的${noun}` : `这个文件夹里还没有${noun}`}</PickerEmpty>
        )}
      </main>
    </>
  )
  return { tools, body }
}

function MaterialPicker({ root, kind, title, multi, max, filter, browse, onClose, onPick }: { root: RootId; kind: FileKind | FileKind[]; title: string; multi?: boolean; max: number; filter?: PickerFilter; browse?: BrowseExtras; onClose: () => void; onPick: (list: Asset[]) => void }) {
  const { items } = useAssets()
  const key = String(kind)
  const kinds = useMemo(() => (Array.isArray(kind) ? kind : [kind]), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const noun = kinds.length > 1 ? '素材' : KIND_NAME[kinds[0]]
  const [sel, setSel] = useState<string[]>([])
  const picked = sel.map((id) => items.find((a) => a.id === id)).filter((a): a is Asset => !!a)
  const toggle = (id: string, on: boolean) => {
    if (!multi) return setSel(on ? [id] : [])
    if (on && sel.length >= max) return
    setSel((s) => (on ? [...s, id] : s.filter((x) => x !== id)))
  }
  const b = useLibraryBrowser({ root, kinds, filter, sel, onToggle: (a, on) => toggle(a.id, on), ...browse })
  const note = multi ? (
    <>
      已选择 <span className="num font-medium text-fg">{sel.length}</span>
      {Number.isFinite(max) ? ` / ${max}` : ''} 个{sel.length >= max && '（已达上限）'}
    </>
  ) : picked[0] ? (
    <>
      已选择：<span className="font-medium text-fg">{picked[0].name}</span>
    </>
  ) : (
    `请选择一个${noun}`
  )
  return (
    <PickerFrame title={title} note={note} ok={picked.length > 0} onClose={onClose} onOk={() => onPick(picked)} tools={b.tools}>
      {b.body}
    </PickerFrame>
  )
}
