import { useEffect, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { BoxSelect, Btn, Eraser, MEDIA, Modal, ScanFace, Sparkles, X } from '@/aurora-kit'
import type { Clip } from './model'

export type EraseOpts = { mode: 'normal' | 'deep'; method: 'auto' | 'manual'; box?: Box }
export type Box = { x: number; y: number; w: number; h: number }
/** 智能识别的预估字幕位置（画面百分比） */
export const AUTO_BOX: Box = { x: 8, y: 74, w: 84, h: 9 }

/**
 * 字幕擦除弹窗：外框沿用多媒体详情弹窗（左侧深色媒体区 + 右侧信息栏），右侧为擦除设置。
 * 手动框选仅深度去除支持；未框选时禁用「开始擦除」。
 */
export function EraseModal({ clip, ratio, onClose, onStart }: { clip: Clip | null; ratio: number; onClose: () => void; onStart: (id: string, o: EraseOpts) => void }) {
  const [mode, setMode] = useState<EraseOpts['mode']>('normal')
  const [method, setMethod] = useState<EraseOpts['method']>('auto')
  const [box, setBox] = useState<Box | null>(null)
  const [last, setLast] = useState(clip)
  if (clip && clip !== last) setLast(clip)
  const c = clip ?? last
  useEffect(() => {
    if (clip) setBox(null)
  }, [clip?.id])
  const manual = method === 'manual'
  const blocked = manual && !box

  return (
    <Modal open={!!clip} onClose={onClose} variant="media" label="字幕擦除">
      <div className="flex size-full min-h-0">
        <div className="relative flex min-w-0 flex-1 items-center justify-center bg-black p-6">
          {c && <FramePreview src={c.src} cover={c.cover} ratio={ratio} manual={manual} box={box} onBox={setBox} />}
        </div>
        <aside className="flex min-h-0 shrink-0 flex-col bg-surface" style={{ width: MEDIA.side }}>
          <div className="flex shrink-0 items-center justify-between px-6 pt-6 pb-2">
            <h3 className="text-[15px] font-bold tracking-[-0.01em]">字幕擦除</h3>
            <button onClick={onClose} aria-label="关闭" className="-mr-1.5 grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
              <X size={16} />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pt-4">
            <p className="truncate text-[12px] text-fg-3">{c?.name}</p>
            <Choice title="去除模式">
              <Opt on={mode === 'normal'} icon={<Eraser size={16} />} title="普通去除" desc="适合纯色、虚化等简单背景" onClick={() => (setMode('normal'), setMethod('auto'))} />
              <Opt on={mode === 'deep'} icon={<Sparkles size={16} />} title="深度去除" desc="适合人物、纹理、运动等复杂画面" onClick={() => setMode('deep')} />
            </Choice>
            <Choice title="识别方式">
              <Opt on={method === 'auto'} icon={<ScanFace size={16} />} title="智能识别" desc="自动识别字幕位置，预览中以虚线框显示" onClick={() => setMethod('auto')} />
              <Opt on={manual} disabled={mode !== 'deep'} icon={<BoxSelect size={16} />} title="手动框选" desc={mode === 'deep' ? '在左侧画面上拖拽框选字幕区域' : '仅深度去除支持'} onClick={() => setMethod('manual')} />
            </Choice>
          </div>
          <div className="shrink-0 space-y-2 px-6 pt-2 pb-6">
            {blocked && <p className="text-[12px] text-warning">请先在左侧框选字幕区域</p>}
            <div className="flex justify-end gap-2">
              <Btn v="secondary" onClick={onClose}>
                取消
              </Btn>
              <Btn disabled={blocked} onClick={() => c && onStart(c.id, { mode, method, box: manual ? box! : AUTO_BOX })}>
                <Eraser size={16} />
                开始擦除
              </Btn>
            </div>
          </div>
        </aside>
      </div>
    </Modal>
  )
}

/**
 * 字幕框选画布：视频按比例铺满媒体区高度；手动模式下在画面上拖拽框选（坐标为画面百分比），
 * 智能模式显示预估字幕位置。元素工坊字幕擦除与百宝箱消除字幕共用。
 */
export function FramePreview({ src, cover, ratio, manual, box, onBox }: { src?: string; cover?: string; ratio: number; manual: boolean; box: Box | null; onBox: (b: Box | null) => void }) {
  const draw = (e: RPointerEvent<HTMLDivElement>) => {
    if (!manual || e.button !== 0) return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    const p = (x: number, y: number) => ({ x: Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100)), y: Math.min(100, Math.max(0, ((y - r.top) / r.height) * 100)) })
    const a = p(e.clientX, e.clientY)
    let cur: Box | null = null
    const mv = (ev: PointerEvent) => {
      const b = p(ev.clientX, ev.clientY)
      cur = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
      onBox(cur)
    }
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
      // 过小的框视为误触；单击未拖动时保留原有框选
      if (cur) onBox(cur.w > 1 && cur.h > 1 ? cur : null)
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }
  const shown = manual ? box : AUTO_BOX
  return (
    <div className={`relative h-full max-w-full overflow-hidden rounded-xs bg-surface-2 select-none ${manual ? 'cursor-crosshair' : ''}`} style={{ aspectRatio: ratio }} onPointerDown={draw}>
      {src ? <video src={src} poster={cover} autoPlay muted loop playsInline className="pointer-events-none size-full object-cover" /> : <img src={cover} alt="" className="size-full object-cover" />}
      {shown && (
        <span className={`pointer-events-none absolute rounded-xs border-2 border-dashed ${manual ? 'border-accent bg-accent/15' : 'border-white/90 bg-white/10'}`} style={{ left: `${shown.x}%`, top: `${shown.y}%`, width: `${shown.w}%`, height: `${shown.h}%` }}>
          <span className={`absolute -top-6 left-0 rounded-xs px-1.5 py-0.5 text-[11px] whitespace-nowrap ${manual ? 'bg-accent text-white' : 'bg-black/60 text-white'}`}>{manual ? '框选区域' : '预估字幕位置'}</span>
        </span>
      )}
      {manual && !box && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-[13px] text-white backdrop-blur-sm">
            <BoxSelect size={16} />
            在画面上拖拽框选字幕区域
          </span>
        </span>
      )}
    </div>
  )
}

function Choice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section role="radiogroup" aria-label={title}>
      <h4 className="mb-2 text-[12px] text-fg-2">{title}</h4>
      <div className="space-y-2">{children}</div>
    </section>
  )
}
function Opt({ on, disabled, icon, title, desc, onClick }: { on: boolean; disabled?: boolean; icon: ReactNode; title: string; desc: string; onClick: () => void }) {
  return (
    <button role="radio" aria-checked={on} disabled={disabled} onClick={onClick} className={`flex w-full items-start gap-3 rounded-md p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${on ? 'bg-accent-soft ring-1 ring-accent ring-inset' : 'bg-surface-2 hover:bg-surface-3 disabled:hover:bg-surface-2'}`}>
      <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-sm ${on ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>{icon}</span>
      <span className="min-w-0">
        <span className={`block text-[13px] font-semibold ${on ? 'text-accent' : 'text-fg'}`}>{title}</span>
        <span className="mt-0.5 block text-[12px] leading-relaxed whitespace-normal text-fg-3">{desc}</span>
      </span>
    </button>
  )
}
