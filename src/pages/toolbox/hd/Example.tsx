import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Btn, ChevronLeft, ChevronRight, Modal, ModalBody, ModalFoot, TitleHead } from '@/aurora-kit'
import { CLIPS, RULES } from './store'

/**
 * 查看示例：同一段素材左右对比（左原片 / 右高清），拖动中线查看差异。
 * 两路视频以高清路为主时钟，偏差超过 0.08 秒时校正原片路，避免画面错位。
 */
export function ExampleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pos, setPos] = useState(50)
  const box = useRef<HTMLDivElement>(null)
  const hd = useRef<HTMLVideoElement>(null)
  const low = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!open) return
    setPos(50)
    const a = hd.current
    if (!a) return
    const sync = () => {
      const b = low.current
      if (b && Math.abs(b.currentTime - a.currentTime) > 0.08) b.currentTime = a.currentTime
    }
    a.addEventListener('timeupdate', sync)
    return () => a.removeEventListener('timeupdate', sync)
  }, [open])

  const move = (x: number) => {
    const r = box.current?.getBoundingClientRect()
    if (r) setPos(Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100)))
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" label="一键高清效果示例">
      <TitleHead title="效果示例" />
      <ModalBody>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="text-[13px] text-fg-2">AI 超分辨率重建画面细节，按原片清晰度自动提升一档，无需任何设置。</p>
          <ul aria-label="高清规则" className="flex flex-wrap items-center gap-1.5">
            {Object.entries(RULES).map(([a, b]) => (
              <li key={a} className="num flex items-center gap-1 rounded-xs bg-surface-2 px-2 py-1 text-[12px] text-fg-3">
                {a}
                <ArrowRight size={12} />
                <span className="font-semibold text-fg">{b}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          ref={box}
          className="relative aspect-video cursor-ew-resize touch-none overflow-hidden rounded-md bg-bg select-none"
          onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), move(e.clientX))}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e.clientX)}
        >
          <video ref={low} src={CLIPS.sintel} autoPlay muted loop playsInline className="hd-lowres absolute inset-0 size-full object-cover" />
          <video ref={hd} src={CLIPS.sintel} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
          <span className="absolute top-3 left-3 rounded-xs bg-black/55 px-2 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">原片 720P</span>
          <span className="absolute top-3 right-3 rounded-xs bg-accent px-2 py-1 text-[11px] font-semibold text-white">高清 1080P</span>
          <div aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[var(--shadow-2)]" style={{ left: `${pos}%` }}>
            <span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 grid-cols-2 place-items-center rounded-full bg-white px-1.5 text-bg shadow-[var(--shadow-3)]">
              <ChevronLeft size={14} />
              <ChevronRight size={14} />
            </span>
          </div>
        </div>
        <p className="mt-3 text-center text-[12px] text-fg-3">拖动中线，对比处理前后的画面</p>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={onClose}>
          关闭
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
