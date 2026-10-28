import { useState, type KeyboardEvent } from 'react'
import { Modal, Play } from '@/aurora-kit'
import { type Clip } from './store'

/** 视频缩略图：有封面用封面，否则取视频首帧；悬停出现播放提示 */
export function Thumb({ clip, onPlay, w = 'w-24' }: { clip: Clip; onPlay?: () => void; w?: string }) {
  return (
    <div
      onClick={onPlay}
      {...(onPlay && { role: 'button', tabIndex: 0, 'aria-label': `播放「${clip.name}」`, onKeyDown: (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPlay()) })}
      className={`group/t relative aspect-video shrink-0 overflow-hidden rounded-xs bg-surface-3 ${w} ${onPlay ? 'cursor-pointer' : ''}`}
    >
      {clip.poster ? (
        <img src={clip.poster} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <video src={`${clip.file}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />
      )}
      {onPlay && (
        <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-all duration-200 group-hover/t:bg-black/35 group-hover/t:opacity-100">
          <Play size={16} className="text-white" />
        </span>
      )}
    </div>
  )
}

/** 最近的纵向滚动祖先（GridLayout 内容区，而非 window） */
export function scrollParent(el: HTMLElement | null) {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if (o === 'auto' || o === 'scroll') return p
  }
  return null
}

/**
 * 纯视频预览（规范「媒体预览弹窗 · 纯预览」）：bare 变体，无标题区与按钮区，视频直接落在遮罩上，点击遮罩、Esc 或右上角关闭。
 * 关闭动画期间沿用上一次的视频（React「保存上一次渲染信息」写法，仅在 clip 变化时更新一次）。
 */
export function VideoPreview({ clip, onClose }: { clip: Clip | null; onClose: () => void }) {
  const [last, setLast] = useState(clip)
  if (clip && clip !== last) setLast(clip)
  const cur = clip ?? last
  const tall = !!cur && cur.w < cur.h
  return (
    <Modal open={!!clip} onClose={onClose} variant="bare" label={cur?.name ?? '视频预览'}>
      {cur && (
        <video
          key={cur.id}
          src={cur.file}
          controls
          autoPlay
          playsInline
          className="pointer-events-auto block rounded-md bg-bg shadow-[var(--shadow-4)]"
          style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)', ...(tall ? { height: 'calc(100vh - 128px)' } : { width: 960 }) }}
        />
      )}
    </Modal>
  )
}
