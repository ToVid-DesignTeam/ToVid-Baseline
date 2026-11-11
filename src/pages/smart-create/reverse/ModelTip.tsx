import { useEffect, useRef, type ReactNode } from 'react'
import { X } from '@/aurora-kit'

/** 展示时长：5 秒后自动淡出 */
export const TIP_MS = 5000

/**
 * 切换模型引导气泡（非阻断）：包裹底部操作栏的「输出设置」按钮，从按钮正上方弹出（与按钮水平居中对齐），底部小三角指向按钮。
 * 不透明 surface-3 底 + 极细半透明描边 + 浅阴影；右上角关闭按钮。展示 5 秒后自动关闭，点击气泡以外任意位置（含输出设置按钮）立即关闭。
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
        className={`absolute bottom-full left-1/2 mb-3.5 w-[248px] -translate-x-1/2 transition-[opacity,translate] duration-300 ease-[var(--ease-ui8)] ${open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'}`}
      >
        <div className="relative rounded-md bg-surface-3 py-3 pr-8 pl-3 shadow-[var(--shadow-3)] ring-1 ring-line-2">
          <p className="text-[12px] leading-5 text-fg">效果不佳？点击这里可切换模型重试，各模型适配场景有差异</p>
          <button type="button" onClick={onClose} aria-label="关闭提示" tabIndex={open ? 0 : -1} className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
            <X size={16} />
          </button>
        </div>
        {/* 指向输出设置按钮的三角（与气泡同为水平居中） */}
        <span aria-hidden className="absolute -bottom-2 left-1/2 size-4 -translate-x-1/2 rotate-45 bg-surface-3 ring-1 ring-line-2 [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
      </div>
    </span>
  )
}
