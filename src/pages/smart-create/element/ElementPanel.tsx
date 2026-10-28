import { useLayoutEffect, useRef, useState } from 'react'
import { Btn, ELEMENT_TONE, Grid3x3, Image as ImageIcon, Mic, Package, PanelLeft, Repeat, Tag, Type, Unlink, UploadIcon, User, WandSparkles, WxDigitalHuman, WxMaterialLibrary, Plus, type LucideIcon } from '@/aurora-kit'
import { TONE } from './WorkshopModals'
import type { Act, ElType, Element, Material } from './workshopData'

/** 素材来源（由工作台统一挂载弹窗）：回调返回选中的素材 */
export type Sources = {
  pickImage: (cb: (m: Material) => void) => void
  uploadImage: (cb: (m: Material) => void) => void
  pickHuman: (cb: (m: Material) => void) => void
  createHuman: (cb: (m: Material) => void) => void
}

const ICON: Record<ElType, LucideIcon> = { voice: Mic, character: User, product: Package, scene: ImageIcon }
const TINT: Record<ElType, string> = { voice: ELEMENT_TONE.copy.tint, character: ELEMENT_TONE.character.tint, product: ELEMENT_TONE.product.tint, scene: ELEMENT_TONE.scene.tint }
/** 帧截图特写：按类型放大裁切（人物取上半身、商品取中部、场景保持全景） */
const CROP: Partial<Record<ElType, { scale: number; origin: string }>> = { character: { scale: 1.6, origin: '50% 28%' }, product: { scale: 1.8, origin: '50% 60%' } }

/**
 * 左栏 · 批量替换元素（.ew-elements）：可折叠；元素卡片按类型提供操作，选定素材后批量应用到该元素出现的所有幕。
 */
export function ElementPanel({ elements, acts, collapsed, onCollapse, onTable, sources, onApply, onRevoke, onAiVoice, voiceDone }: { elements: Element[]; acts: Act[]; collapsed: boolean; onCollapse: (v: boolean) => void; onTable: () => void; sources: Sources; onApply: (el: Element, m: Material) => void; onRevoke: (el: Element) => void; onAiVoice: () => void; voiceDone: boolean }) {
  const replaced = elements.filter((e) => e.result).length
  const list = useRef<HTMLUListElement>(null)
  const [tail, setTail] = useState(0)
  useLayoutEffect(() => {
    const first = list.current?.firstElementChild as HTMLElement | null
    if (!first) return
    const ro = new ResizeObserver(() => setTail(first.offsetHeight))
    ro.observe(first)
    return () => ro.disconnect()
  }, [collapsed, elements.length])
  if (collapsed)
    return (
      <aside aria-label="批量替换元素（已收起）" className="ew-elements flex w-14 shrink-0 flex-col items-center gap-2 rounded-t-lg bg-surface py-3 shadow-[var(--shadow-card)]">
        <IconBtn icon={PanelLeft} label="展开批量替换元素" onClick={() => onCollapse(false)} />
        <span className="mt-2 text-[12px] font-medium tracking-[0.2em] text-fg-3 [writing-mode:vertical-rl]">批量替换元素</span>
        <button onClick={onTable} title="查看分镜拆解表" className="num mt-1 rounded-full bg-surface-2 px-1.5 py-1 text-[11px] font-semibold text-fg-2 transition-colors [writing-mode:vertical-rl] hover:text-accent">
          {replaced}/{elements.length}
        </button>
      </aside>
    )
  return (
    <aside aria-label="批量替换元素" className="ew-elements anim-fade-up flex w-[320px] shrink-0 flex-col rounded-t-lg bg-surface shadow-[var(--shadow-card)]">
      <header className="flex h-14 shrink-0 items-center gap-1 pr-2 pl-4">
        <h2 className="flex min-w-0 items-center gap-2 text-[14px] font-semibold text-fg">
          <Repeat size={16} className="shrink-0 text-accent" />
          <span className="truncate">全局元素替换</span>
        </h2>
        {/* 标题右侧：分镜拆解表（同逆向工坊全局绑定元素） */}
        <IconBtn icon={Grid3x3} label="分镜拆解表" onClick={onTable} />
        <span className="flex-1" />
        <IconBtn icon={PanelLeft} label="收起" onClick={() => onCollapse(true)} />
      </header>
      <ul ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {elements.map((el) => (
          <li key={el.id}>
            <ElementCard el={el} frame={acts.find((a) => el.acts.includes(a.id) && (a.cover || a.clip))} sources={sources} onApply={(m) => onApply(el, m)} onRevoke={() => onRevoke(el)} onAiVoice={onAiVoice} voiceDone={voiceDone} />
          </li>
        ))}
        {/* 底部留白：多一个卡片高度的滚动距离，避免末尾卡片被底部悬浮操作栏遮挡 */}
        <li aria-hidden style={{ height: tail }} />
      </ul>
    </aside>
  )
}

function ElementCard({ el, frame, sources, onApply, onRevoke, onAiVoice, voiceDone }: { el: Element; frame?: Act; sources: Sources; onApply: (m: Material) => void; onRevoke: () => void; onAiVoice: () => void; voiceDone: boolean }) {
  const voice = el.type === 'voice'
  return (
    <div className={`ew-element rounded-md p-3 transition-colors duration-200 ${el.result && !voice ? 'bg-accent-soft' : 'bg-surface-2'}`}>
      {/* 标题行：左侧元素帧截图特写（口播为文字图标），右侧标题左对齐、类型标签右对齐 */}
      <div className="flex items-center gap-2.5">
        <Frame el={el} act={voice ? undefined : frame} />
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-fg" title={el.original}>
          {el.original}
        </span>
        <Tag tone={TONE[el.type]}>{el.typeName}</Tag>
      </div>

      <div className="mt-3">
        {voice ? (
          <>
            <Btn v="secondary" s="sm" className="w-full" disabled={voiceDone} onClick={onAiVoice}>
              <WandSparkles size={16} />
              {voiceDone ? '批量生成口播已完成' : 'AI批量生成文案'}
            </Btn>
            {el.result && !voiceDone && (
              <p className="mt-2 truncate text-[11px] text-fg-3">
                已按「<span className="text-fg-2">{el.result.name}</span>」生成全部片段口播
              </p>
            )}
          </>
        ) : el.result ? (
          <div className="anim-fade-up flex items-center gap-2.5 rounded-sm bg-surface p-1.5 pr-1">
            <span className="size-9 shrink-0 overflow-hidden rounded-xs bg-surface-2">{el.result.thumb && <img src={el.result.thumb} alt="" className="size-full object-cover" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium text-fg">{el.result.name}</span>
              <span className="block text-[11px] text-fg-3">已应用到 {el.acts.length} 个片段</span>
            </span>
            <IconBtn icon={Unlink} label="撤销替换" onClick={onRevoke} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {el.type === 'character' ? (
              <>
                <Btn v="secondary" s="sm" onClick={() => sources.pickHuman(onApply)}>
                  <WxDigitalHuman size={16} />
                  选择数字人
                </Btn>
                <Btn v="secondary" s="sm" onClick={() => sources.createHuman(onApply)}>
                  <Plus size={16} />
                  创建数字人
                </Btn>
              </>
            ) : (
              <>
                <Btn v="secondary" s="sm" onClick={() => sources.pickImage(onApply)}>
                  <WxMaterialLibrary size={16} />
                  选择图片
                </Btn>
                <Btn v="secondary" s="sm" onClick={() => sources.uploadImage(onApply)}>
                  <UploadIcon size={16} />
                  上传图片
                </Btn>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** 元素在原视频中的帧截图（取首个出现片段的封面 / 起始帧），无画面时回退为类型图标；逆向工坊全局绑定元素卡片共用 */
export function Frame({ el, act }: { el: Pick<Element, 'type' | 'original'>; act?: Act }) {
  const I = el.type === 'voice' ? Type : ICON[el.type]
  const crop = CROP[el.type]
  const style = crop ? { transform: `scale(${crop.scale})`, transformOrigin: crop.origin } : undefined
  if (!act)
    return (
      <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-sm ${TINT[el.type]}`}>
        <I size={18} />
      </span>
    )
  return (
    <span className="size-10 shrink-0 overflow-hidden rounded-sm bg-surface-3">
      {act.cover ? (
        <img src={act.cover} alt={`${el.original}画面`} loading="lazy" draggable={false} className="size-full object-cover" style={style} />
      ) : (
        <video src={act.clip} preload="metadata" muted playsInline aria-label={`${el.original}画面`} className="size-full object-cover" style={style} />
      )}
    </span>
  )
}

export function IconBtn({ icon: I, label, onClick, tone = 'default' }: { icon: LucideIcon; label: string; onClick: () => void; tone?: 'default' | 'danger' }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={`grid size-8 shrink-0 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-3 ${tone === 'danger' ? 'hover:text-danger' : 'hover:text-fg'}`}>
      <I size={16} />
    </button>
  )
}
