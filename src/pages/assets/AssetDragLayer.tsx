import { createPortal } from 'react-dom'
import { Ban, FolderInput, Move } from '@/aurora-kit'
import { MiniThumb } from './AssetItem'
import { dropLabel, setDragGhost, useAssetDragState } from './drag'

/** 拖拽跟随预览：缩略图 + 名称 + 实时目标状态；多选时叠放卡片并显示数量 */
export default function AssetDragLayer() {
  const { asset, count, over, blocked } = useAssetDragState()
  if (!asset) return null
  const status = over
    ? { icon: <FolderInput size={16} />, text: `移动到「${dropLabel(over)}」`, tone: 'text-accent' }
    : blocked
      ? { icon: <Ban size={16} />, text: blocked, tone: 'text-fg-3' }
      : { icon: <Move size={16} />, text: '拖到左侧文件夹', tone: 'text-fg-3' }
  return createPortal(
    <div ref={setDragGhost} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[90]">
      <div className={`anim-fade-up relative w-64 transition-transform duration-200 ease-[var(--ease-ui8)] ${over ? 'scale-100' : 'scale-95'}`}>
        {count > 1 && (
          <>
            <span className="absolute inset-0 translate-x-2 translate-y-2 rotate-3 rounded-md bg-surface-2 shadow-[var(--shadow-1)]" />
            <span className="absolute inset-0 translate-x-1 translate-y-1 rotate-1 rounded-md bg-surface-2 shadow-[var(--shadow-1)]" />
          </>
        )}
        <div className={`relative flex items-center gap-3 rounded-md bg-surface-3 p-2 pr-3 shadow-[var(--shadow-drag)] transition-transform duration-200 ${over ? 'rotate-0' : '-rotate-2'}`}>
          <span className="shrink-0 overflow-hidden rounded-sm">
            <MiniThumb a={asset} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-fg">{asset.name}</p>
            <p className={`mt-0.5 flex min-w-0 items-center gap-1 text-[12px] font-medium transition-colors duration-150 ${status.tone}`}>
              <span className="shrink-0">{status.icon}</span>
              <span className="truncate">{status.text}</span>
            </p>
          </div>
        </div>
        {count > 1 && <span className="num absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white shadow-[var(--shadow-glow)]">{count}</span>}
      </div>
    </div>,
    document.body,
  )
}
