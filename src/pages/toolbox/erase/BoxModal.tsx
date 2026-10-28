import { useState } from 'react'
import { BoxSelect, Btn, MEDIA, Modal, RotateCcw, X } from '@/aurora-kit'
import { FramePreview, type Box } from '@/pages/smart-create/element/editor/EraseModal'
import { type Item } from './store'

/**
 * 手动框选弹窗：外框、框选画布与交互沿用元素工坊剪辑合成的字幕擦除弹窗（左侧深色媒体区 + 右侧信息栏）。
 * 打开时带入该视频上一次的框选；未框选时禁用「确认框选」。
 */
export function BoxModal({ item, onClose, onConfirm }: { item: Item | null; onClose: () => void; onConfirm: (id: string, box: Box) => void }) {
  const [last, setLast] = useState(item)
  const [box, setBox] = useState<Box | null>(null)
  // 每次打开（切换视频）时以该视频已有框选为初值；关闭动画期间沿用上一次内容
  if (item && item !== last) {
    setLast(item)
    setBox(item.box ?? null)
  }
  const it = item ?? last
  const c = it?.clip
  const pct = (n: number) => `${Math.round(n)}%`

  return (
    <Modal open={!!item} onClose={onClose} variant="media" label="手动框选">
      <div className="flex size-full min-h-0">
        <div className="relative flex min-w-0 flex-1 items-center justify-center bg-black p-6">
          {c && <FramePreview src={c.file} cover={c.poster} ratio={c.w / c.h} manual box={box} onBox={setBox} />}
        </div>
        <aside className="flex min-h-0 shrink-0 flex-col bg-surface" style={{ width: MEDIA.side }}>
          <div className="flex shrink-0 items-center justify-between px-6 pt-6 pb-2">
            <div className="text-[15px] font-bold tracking-[-0.01em]">手动框选</div>
            <Btn v="ghost" s="sm" aria-label="关闭" onClick={onClose} className="-mr-1.5 !px-2 text-fg-3">
              <X size={16} />
            </Btn>
          </div>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pt-4">
            <p className="truncate text-[12px] text-fg-3" title={c?.name}>
              {c?.name}
            </p>
            <section>
              <div className="mb-2 text-[12px] text-fg-2">框选说明</div>
              <div className="flex items-start gap-3 rounded-md bg-surface-2 p-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-sm bg-surface-3 text-fg-2">
                  <BoxSelect size={16} />
                </span>
                <span className="text-[12px] leading-relaxed text-fg-3">在左侧画面上按住拖拽，框出字幕所在区域；重新拖拽即可覆盖原框选。框选区域将应用于整段视频的深度去除。</span>
              </div>
            </section>
            <section>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] text-fg-2">框选区域</span>
                {box && (
                  <Btn v="ghost" s="sm" onClick={() => setBox(null)} className="-mr-2 !px-2">
                    <RotateCcw size={14} />
                    清除框选
                  </Btn>
                )}
              </div>
              {box ? (
                <dl className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['左边距', box.x],
                      ['上边距', box.y],
                      ['宽度', box.w],
                      ['高度', box.h],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="rounded-sm bg-surface-2 px-3 py-2">
                      <dt className="text-[11px] text-fg-3">{k}</dt>
                      <dd className="num mt-0.5 text-[13px] font-semibold text-fg">{pct(v)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="rounded-sm bg-surface-2 px-3 py-3 text-[12px] text-fg-3">尚未框选</p>
              )}
            </section>
          </div>
          <div className="shrink-0 space-y-2 px-6 pt-2 pb-6">
            {!box && <p className="text-[12px] text-warning">请先在左侧框选字幕区域</p>}
            <div className="flex justify-end gap-2">
              <Btn v="secondary" onClick={onClose}>
                取消
              </Btn>
              <Btn disabled={!box} onClick={() => it && box && onConfirm(it.id, box)}>
                <BoxSelect size={16} />
                确认框选
              </Btn>
            </div>
          </div>
        </aside>
      </div>
    </Modal>
  )
}
