import { Drawer, Layers, Mic, ModalBody, Tag, TitleHead, WxMaterialLibrary } from '@/aurora-kit'
import { SectionTitle } from '../element/ActEditor'
import { OP_NAME } from '../element/workshopData'
import { pad2, type BatchEl, type Combo } from './data'

/** 句式中的只读字段（同元素工坊元素操作列表的填空样式，不可编辑） */
const chip = 'inline-flex h-8 min-w-0 items-center rounded-xs bg-surface px-2.5 text-[13px] text-fg'

/**
 * 组合详情（右侧抽屉）：该条视频使用的新口播文案（完整展示）+ 元素操作列表。
 * 元素操作样式同元素工坊的「替换」条目：将画面中的「元素卡片名称」替换为「素材缩略图 + 素材名称」。
 */
export function ComboDrawer({ open, onClose, combo, no, voice, els }: { open: boolean; onClose: () => void; combo: Combo | null; no: number; voice: string; els: BatchEl[] }) {
  const picks = combo?.picks ?? []
  return (
    <Drawer open={open} onClose={onClose} side="right" label="组合详情">
      <TitleHead title={`组合详情 · #${pad2(no)}`} />
      <ModalBody className="space-y-6">
        <section aria-label="新口播文案">
          <div className="mb-3 flex items-center gap-3">
            <SectionTitle icon={Mic} title="新口播文案" />
            <span className="num ml-auto shrink-0 text-[12px] text-fg-3">{voice.length} 字</span>
          </div>
          {voice.trim() ? (
            <p className="rounded-md bg-surface-2 px-3.5 py-3 text-[13px] leading-relaxed break-words whitespace-pre-wrap text-fg">{voice}</p>
          ) : (
            <div className="grid h-16 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">暂无口播文案</div>
          )}
        </section>

        <section aria-label="元素操作">
          <div className="mb-3 flex items-center gap-3">
            <SectionTitle icon={Layers} title="元素操作" />
            <span className="num ml-auto shrink-0 text-[12px] text-fg-3">{picks.length} 项</span>
          </div>
          {picks.length ? (
            <ul className="space-y-2">
              {picks.map(({ el, mat }) => {
                const name = els.find((e) => e.id === el)?.name || '未命名元素'
                return (
                  <li key={el} className="flex flex-wrap items-center gap-x-2 gap-y-2 rounded-md bg-surface-2 py-2.5 pr-3 pl-3 text-[13px] text-fg-2">
                    <Tag tone="accent">{OP_NAME.replace}</Tag>
                    将画面中的
                    <span className={`${chip} max-w-[160px]`} title={name}>
                      <span className="truncate">{name}</span>
                    </span>
                    替换为
                    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface text-fg-3">{mat.asset.src ? <img src={mat.asset.src} alt="" className="size-full object-cover" /> : <WxMaterialLibrary size={16} />}</span>
                    <span className={`${chip} flex-1`} title={mat.asset.name}>
                      <span className="truncate">{mat.asset.name}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="grid h-16 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">该组合未替换元素，保留原视频内容</div>
          )}
        </section>
      </ModalBody>
    </Drawer>
  )
}
