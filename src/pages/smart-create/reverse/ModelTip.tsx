import { useEffect, useRef, type ReactNode } from 'react'
import { Lightbulb, X } from '@/aurora-kit'

/** 展示时长：5 秒后自动淡出 */
export const TIP_MS = 5000

/**
 * 切换模型引导气泡（非阻断）：包裹底部操作栏的「输出设置」按钮，从按钮正上方弹出，底部小三角指向按钮。
 * 深色毛玻璃底 + 极细半透明描边 + 浅阴影；右上角关闭按钮。展示 5 秒后自动关闭，点击气泡以外任意位置（含输出设置按钮）立即关闭。
 */
export function ModelTip({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(onClose, TIP_MS)
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose()
    window.addEventListener('pointerdown', away, true)
    return () => (clearTimeout(t), window.removeEventListener('pointerdown', away, true))
  }, [open, onClose])
  return (
    <span className="relative inline-flex">
      {children}
      <div
        ref={box}
        role="status"
        aria-hidden={!open}
        className={`absolute right-0 bottom-full mb-3 w-[272px] transition-[opacity,translate] duration-300 ease-[var(--ease-ui8)] ${open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'}`}
      >
        <div className="relative flex items-start gap-2.5 rounded-md bg-[var(--glass)] py-3 pr-8 pl-3 shadow-[var(--shadow-3)] ring-1 ring-line-2 backdrop-blur-xl">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent shadow-[var(--glow-accent)]">
            <Lightbulb size={16} />
          </span>
          <p className="text-[12px] leading-5 text-fg">效果不佳？点击这里可切换模型重试，各模型适配场景有差异</p>
          <button type="button" onClick={onClose} aria-label="关闭提示" tabIndex={open ? 0 : -1} className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
            <X size={16} />
          </button>
        </div>
        {/* 指向输出设置按钮（宽 40，居中于按钮）的小三角 */}
        <span aria-hidden className="absolute right-[15px] -bottom-[5px] size-2.5 rotate-45 bg-[var(--glass)] ring-1 ring-line-2 backdrop-blur-xl [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
      </div>
    </span>
  )
}
