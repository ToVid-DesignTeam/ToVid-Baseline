import { useLayoutEffect, useRef, useState } from 'react'
import { Btn, PanelLeft, Repeat, Tag, WxElementLab, WxMaterialLibrary, X, toast } from '@/aurora-kit'
import { PreviewModal } from '@/pages/assets/Modals'
import type { Asset } from '@/pages/assets/store'
import { IconBtn } from '../element/ElementPanel'
import type { Act } from '../element/workshopData'
import { MAX_MATS, type BatchEl, type MatSource } from './data'
import { LibraryPickerModal, type PickRoot } from './LibraryPicker'

/** 选择弹窗默认打开的目录（三个目录均可浏览选择） */
const ROOT_OF: Record<BatchEl['type'], PickRoot> = { character: 'human', product: 'product', scene: 'material' }
/** 由素材类型推断来源 */
const sourceOf = (a: Asset): MatSource['id'] => (a.kind === 'human' ? 'human' : a.kind === 'product' ? 'product' : 'image')

/**
 * 左栏 · 全局元素替换（.br-materials，生成配置步骤；外壳同元素工坊左栏 ElementPanel，可折叠）：
 * 每个元素点击「批量替换元素」打开素材选择弹窗（商品库 / 数字人 / 素材库三个目录），可多选（最多 MAX_MATS 个），可预览、移除；各元素素材做笛卡尔积得到生成组合。
 */
export default function Materials({ acts, els, onEls }: { acts: Act[]; els: BatchEl[]; onEls: (f: (list: BatchEl[]) => BatchEl[]) => void }) {
  const [collapsed, setCollapsed] = useState(false)
  const [picking, setPicking] = useState<BatchEl | null>(null)
  const [preview, setPreview] = useState<Asset | null>(null)
  const list = useRef<HTMLUListElement>(null)
  const [tail, setTail] = useState(0)
  useLayoutEffect(() => {
    const first = list.current?.firstElementChild as HTMLElement | null
    if (!first) return
    const ro = new ResizeObserver(() => setTail(first.offsetHeight))
    ro.observe(first)
    return () => ro.disconnect()
  }, [collapsed, els.length])

  const patch = (id: string, f: (e: BatchEl) => Partial<BatchEl>) => onEls((l) => l.map((e) => (e.id === id ? { ...e, ...f(e) } : e)))
  const add = (el: BatchEl, picked: Asset[]) => {
    setPicking(null)
    const cur = els.find((e) => e.id === el.id)?.mats ?? []
    const fresh = picked.filter((a) => !cur.some((m) => m.asset.id === a.id)).slice(0, MAX_MATS - cur.length)
    if (fresh.length < picked.length) toast.info('已跳过重复选择的素材')
    if (!fresh.length) return
    patch(el.id, (e) => ({ mats: [...e.mats, ...fresh.map((asset) => ({ id: `${el.id}:${asset.id}`, source: sourceOf(asset), asset }))] }))
    toast.success(`已为「${el.name}」添加 ${fresh.length} 个素材`)
  }
  const used = els.filter((e) => e.mats.length > 0).length

  const modals = (
    <>
      <LibraryPickerModal
        open={!!picking}
        onClose={() => setPicking(null)}
        root={picking ? (picking.custom ? 'material' : ROOT_OF[picking.type]) : 'material'}
        max={picking ? MAX_MATS - picking.mats.length : MAX_MATS}
        title={picking ? `为「${picking.name || '未命名元素'}」批量替换元素` : '批量替换元素'}
        onPick={(l) => picking && add(picking, l)}
      />
      <PreviewModal a={preview} onClose={() => setPreview(null)} />
    </>
  )

  if (collapsed)
    return (
      <aside aria-label="全局元素替换（已收起）" className="br-materials flex w-14 shrink-0 flex-col items-center gap-2 rounded-t-lg bg-surface py-3 shadow-[var(--shadow-card)]">
        <IconBtn icon={PanelLeft} label="展开全局元素替换" onClick={() => setCollapsed(false)} />
        <span className="mt-2 text-[12px] font-medium tracking-[0.2em] text-fg-3 [writing-mode:vertical-rl]">全局元素替换</span>
        <span className="num mt-1 rounded-full bg-surface-2 px-1.5 py-1 text-[11px] font-semibold text-fg-2 [writing-mode:vertical-rl]">
          {used}/{els.length}
        </span>
        {modals}
      </aside>
    )
  return (
    <aside aria-label="全局元素替换" className="br-materials anim-fade-up flex w-[320px] shrink-0 flex-col rounded-t-lg bg-surface shadow-[var(--shadow-card)]">
      <header className="flex h-14 shrink-0 items-center gap-1 pr-2 pl-4">
        <h2 className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-semibold text-fg">
          <Repeat size={16} className="shrink-0 text-accent" />
          <span className="truncate">全局元素替换</span>
        </h2>
        <IconBtn icon={PanelLeft} label="收起" onClick={() => setCollapsed(true)} />
      </header>
      {els.length ? (
        <ul ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
          {els.map((el) => (
            <li key={el.id}>
              <ElementCard el={el} onPick={() => setPicking(el)} onPreview={setPreview} onRemove={(id) => patch(el.id, (e) => ({ mats: e.mats.filter((m) => m.id !== id) }))} />
            </li>
          ))}
          {/* 底部留白：多一个卡片高度的滚动距离，避免末尾卡片被底部悬浮操作栏遮挡 */}
          <li aria-hidden style={{ height: tail }} />
        </ul>
      ) : (
        <p className="mx-3 grid h-16 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">暂无复刻元素，请返回批量复刻新增</p>
      )}
      {modals}
    </aside>
  )
}

function ElementCard({ el, onPick, onPreview, onRemove }: { el: BatchEl; onPick: () => void; onPreview: (a: Asset) => void; onRemove: (id: string) => void }) {
  const full = el.mats.length >= MAX_MATS
  return (
    <div className={`br-element rounded-md p-3 transition-colors duration-200 ${el.mats.length ? 'bg-accent-soft' : 'bg-surface-2'}`}>
      {/* 标题行：左侧主色元素图标，右侧标题左对齐、类型标签右对齐 */}
      <div className="flex items-center gap-2.5">
        <ElIcon />
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-fg" title={el.name}>
          {el.name || '未命名元素'}
        </span>
        {/* 类型标签统一灰色：系统识别为「元素」，手动新增保持不变 */}
        <Tag>{el.custom ? '手动新增' : '元素'}</Tag>
      </div>

      {el.mats.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] text-fg-3">
            已选 <span className="num text-fg-2">{el.mats.length}</span>/{MAX_MATS} 个素材，将分别生成不同版本
          </div>
          <ul className="grid grid-cols-5 gap-1.5">
            {el.mats.map((m) => (
              <li key={m.id} className="group anim-fade-up relative aspect-square overflow-hidden rounded-xs bg-surface">
                {/* 整个缩略图点击预览 */}
                <button type="button" onClick={() => onPreview(m.asset)} aria-label={`预览 ${m.asset.name}`} title={m.asset.name} className="block size-full cursor-zoom-in">
                  {m.asset.src ? (
                    <img src={m.asset.src} alt="" draggable={false} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <span className="grid size-full place-items-center text-fg-3">
                      <WxMaterialLibrary size={16} />
                    </span>
                  )}
                </button>
                {/* 悬浮（或键盘聚焦）时右上角显示取消按钮 */}
                <button type="button" onClick={() => onRemove(m.id)} aria-label={`取消 ${m.asset.name}`} title="取消" className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-[var(--glass)] text-fg opacity-0 transition-[opacity,color,background-color] duration-200 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-danger hover:text-white">
                  <X size={10} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Btn v="secondary" s="sm" className="mt-3 w-full" disabled={full} title={full ? `每个元素最多选择 ${MAX_MATS} 个素材` : undefined} onClick={onPick}>
        <Repeat size={16} />
        批量替换元素
      </Btn>
    </div>
  )
}

/** 元素图标（批量复刻统一样式）：主色浅底 + 元素图标，不区分识别 / 手动新增与元素类型 */
export function ElIcon() {
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
      <WxElementLab size={20} />
    </span>
  )
}
