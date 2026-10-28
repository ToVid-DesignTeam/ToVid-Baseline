import { MediaBlank, Play } from '@/aurora-kit'
import type { CNode } from './types'

/** 画布封面：取最近一个带图片 / 视频内容的节点；没有时显示缺省缩略图（LOGO 烙印，同万象智作） */
export default function CanvasCover({ nodes }: { nodes: CNode[] }) {
  const c = [...nodes].reverse().map((n) => n.content).find((x) => x?.kind === 'image' || x?.kind === 'video')
  const img = c?.kind === 'image' ? c.url : c?.kind === 'video' ? c.poster : undefined
  const video = c?.kind === 'video' && !c.poster ? c.url : undefined
  return (
    <div className="relative size-full overflow-hidden bg-surface">
      {img ? (
        <img src={img} alt="" loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]" />
      ) : video ? (
        <video src={video} muted preload="metadata" className="absolute inset-0 size-full object-cover" />
      ) : (
        <MediaBlank />
      )}
      {c?.kind === 'video' && (
        <span className="absolute top-1/2 left-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--glass)] text-fg backdrop-blur-md">
          <Play size={16} className="translate-x-px" />
        </span>
      )}
    </div>
  )
}
