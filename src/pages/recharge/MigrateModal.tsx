import { useEffect, useMemo, useState } from 'react'
import { ASSET_TONE, ArrowLeft, ArrowRight, Box, Btn, Folder, IconBtn, Modal, ModalFoot, Tag, TitleHead, TreeGroup, TreeRow, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { setSpace } from '@/app/user'
import { ROOTS, countFiles, foldersOf, useAssets, type Asset, type RootId } from '@/pages/assets/store'
import { entChildren, entCreate, entReceive, useEntFolders } from '@/pages/assets/enterprise'

/**
 * 迁移资产（超大弹窗，四周距视口 24）：穿梭框，左侧个人空间资产库目录，右侧企业空间资产库目录。
 * 左侧勾选文件夹 → 「迁移」移入右侧对应资产库（待迁移），确认后在企业空间创建同名文件夹并进入企业空间资产库。
 */
export default function MigrateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items } = useAssets()
  const ent = useEntFolders()
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [pending, setPending] = useState<Asset[]>([])
  const [back, setBack] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!open) return
    setChecked(new Set())
    setPending([])
    setBack(new Set())
  }, [open])

  const pendingIds = useMemo(() => new Set(pending.map((p) => p.id)), [pending])
  const toggle = (set: Set<string>, id: string) => {
    const n = new Set(set)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  }

  // 只迁移最上层勾选的文件夹（子文件夹随父级一起迁移）
  const moveRight = () => {
    const picked = items.filter((a) => checked.has(a.id) && !pendingIds.has(a.id))
    const top = picked.filter((a) => !picked.some((p) => isAncestor(items, p.id, a)))
    setPending((l) => [...l, ...top])
    setChecked(new Set())
  }
  const moveLeft = () => {
    setPending((l) => l.filter((p) => !back.has(p.id)))
    setBack(new Set())
  }

  const confirm = () => {
    if (!pending.length) return toast.warning('请先在左侧选择要迁移的文件夹')
    for (const p of pending) entReceive(entCreate(p.root, null, p.name), countFiles(items, p))
    toast.success(`已迁移 ${pending.length} 个文件夹到企业空间`)
    onClose()
    setSpace('enterprise')
    navigate('assets')
  }

  const branch = (root: RootId, parent: string | null, depth: number): React.ReactNode =>
    foldersOf(items, root, parent).map((f) => {
      const moved = pendingIds.has(f.id) || isMovedUnder(items, pendingIds, f)
      const sub = foldersOf(items, root, f.id).length > 0
      return (
        <div key={f.id}>
          <TreeRow depth={depth} open expandable={sub} lead={<Box on={checked.has(f.id) || moved} onClick={() => !moved && setChecked((s) => toggle(s, f.id))} />} icon={<Folder size={16} className="text-fg-3" />} onClick={() => !moved && setChecked((s) => toggle(s, f.id))} tail={<span className="num text-[12px] text-fg-3">{countFiles(items, f)}</span>}>
            <span className={moved ? 'text-fg-3' : ''}>{f.name}</span>
          </TreeRow>
          {sub && <TreeGroup depth={depth}>{branch(root, f.id, depth + 1)}</TreeGroup>}
        </div>
      )
    })

  const entBranch = (root: RootId, parent: string | null, depth: number): React.ReactNode =>
    entChildren(ent, root, parent).map((f) => {
      const sub = entChildren(ent, root, f.id).length > 0
      return (
        <div key={f.id}>
          <TreeRow depth={depth} open expandable={sub} icon={<Folder size={16} className="text-fg-3" />} tail={<span className="num text-[12px] text-fg-3">{f.count}</span>}>
            {f.name}
          </TreeRow>
          {sub && <TreeGroup depth={depth}>{entBranch(root, f.id, depth + 1)}</TreeGroup>}
        </div>
      )
    })

  return (
    <Modal open={open} onClose={onClose} width={4000} label="迁移资产">
      <div className="flex h-[calc(100vh-48px)] flex-col">
        <TitleHead title="迁移资产到企业空间" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
        <p className="px-6 pt-1 text-[12px] text-fg-3">勾选个人空间的文件夹迁移到企业空间资产库，迁移后企业成员可共享使用。</p>
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_auto_1fr] gap-4 px-6 pt-4 pb-6">
          <Pane title="个人空间 · 资产库" meta={`已选 ${checked.size} 项`}>
            {ROOTS.map((r) => {
              const Icon = r.icon
              return (
                <div key={r.id}>
                  <TreeRow depth={0} open expandable icon={<Icon size={16} variant="solid" className={ASSET_TONE[r.id].text} />}>
                    {r.name}
                  </TreeRow>
                  <TreeGroup depth={0}>{branch(r.id, null, 1)}</TreeGroup>
                </div>
              )
            })}
          </Pane>
          <div className="flex flex-col items-center justify-center gap-2">
            <Btn s="sm" disabled={!checked.size} onClick={moveRight} aria-label="迁移到企业空间">
              迁移 <ArrowRight size={16} />
            </Btn>
            <Btn s="sm" v="secondary" disabled={!back.size} onClick={moveLeft} aria-label="撤回">
              <ArrowLeft size={16} /> 撤回
            </Btn>
          </div>
          <Pane title="企业空间 · 资产库" meta={`待迁移 ${pending.length} 项`}>
            {ROOTS.map((r) => {
              const Icon = r.icon
              const mine = pending.filter((p) => p.root === r.id)
              return (
                <div key={r.id}>
                  <TreeRow depth={0} open expandable icon={<Icon size={16} variant="solid" className={ASSET_TONE[r.id].text} />}>
                    {r.name}
                  </TreeRow>
                  <TreeGroup depth={0}>
                    {mine.map((p) => (
                      <TreeRow key={p.id} depth={1} selected={back.has(p.id)} lead={<Box on={back.has(p.id)} onClick={() => setBack((s) => toggle(s, p.id))} />} icon={<Folder size={16} className="text-accent" />} onClick={() => setBack((s) => toggle(s, p.id))} tail={<Tag tone="accent">待迁移</Tag>}>
                        {p.name}
                      </TreeRow>
                    ))}
                    {entBranch(r.id, null, 1)}
                  </TreeGroup>
                </div>
              )
            })}
          </Pane>
        </div>
        <ModalFoot>
          <Btn v="ghost" onClick={onClose}>
            取消
          </Btn>
          <Btn disabled={!pending.length} onClick={confirm}>
            确认迁移
          </Btn>
        </ModalFoot>
      </div>
    </Modal>
  )
}

function Pane({ title, meta, children }: { title: string; meta: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex min-h-0 flex-col rounded-md bg-surface-2">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <span className="text-[14px] font-semibold text-fg">{title}</span>
        <span className="text-[12px] text-fg-3">{meta}</span>
      </header>
      <div role="tree" className="scroll-hover min-h-0 flex-1 overflow-y-auto p-2">
        {children}
      </div>
    </section>
  )
}

/** p 是否为 a 的祖先 */
function isAncestor(items: Asset[], p: string, a: Asset) {
  for (let cur = items.find((x) => x.id === a.parent); cur; cur = items.find((x) => x.id === cur!.parent)) if (cur.id === p) return true
  return false
}
const isMovedUnder = (items: Asset[], ids: Set<string>, a: Asset) => [...ids].some((id) => isAncestor(items, id, a))
