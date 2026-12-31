import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Btn, Image as ImageIcon, Maximize, Modal } from '@/aurora-kit'
import type { KnowledgeImage } from './model'
import sleeve from './images/sleeve.svg'
import storyboard from './images/storyboard.svg'

const sources = { sleeve, storyboard }

export function PointImage({ image, className, compact = false }: { image: KnowledgeImage; className: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false)
  const src = sources[image.id]
  if (failed || !src) return (
    <span className={`grid w-full place-content-center justify-items-center gap-2 bg-surface-3 text-sm text-fg-2 ${className}`} role="img" aria-label={`${image.alt}，图片无法加载`}>
      <ImageIcon size={20} aria-hidden />
      {!compact && <span>图片无法加载</span>}
    </span>
  )
  return <img src={src} alt={compact ? '' : image.alt} width={720} height={405} onError={() => setFailed(true)} className={`block w-full ${className}`} />
}

function previewPosition(anchor: DOMRect) {
  const gap = 12
  const width = Math.min(320, window.innerWidth - gap * 2)
  const height = Math.min(width * 9 / 16, window.innerHeight - gap * 2)
  const right = window.innerWidth - anchor.right >= width + gap
  const left = anchor.left >= width + gap
  if (right || left) return {
    width, height,
    left: right ? anchor.right : anchor.left - width,
    top: Math.max(gap, Math.min(anchor.top, window.innerHeight - gap - height)),
  }
  const below = window.innerHeight - anchor.bottom - gap
  const above = anchor.top - gap
  const placeBelow = below >= height || below >= above
  const availableHeight = Math.min(height, placeBelow ? below : above)
  return {
    width, height: availableHeight,
    left: Math.max(gap, Math.min(anchor.left, window.innerWidth - gap - width)),
    top: placeBelow ? anchor.bottom : anchor.top - availableHeight,
  }
}

export function PointThumbnail({ image, onOpen }: { image: KnowledgeImage; onOpen: () => void }) {
  const id = useId()
  const anchor = useRef<HTMLSpanElement>(null)
  const [position, setPosition] = useState<ReturnType<typeof previewPosition> | null>(null)
  const show = () => { if (anchor.current) setPosition(previewPosition(anchor.current.getBoundingClientRect())) }
  const hide = () => setPosition(null)
  useEffect(() => {
    if (!position) return
    const dismiss = () => setPosition(null)
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss() }
    window.addEventListener('keydown', escape)
    window.addEventListener('scroll', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      window.removeEventListener('keydown', escape)
      window.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [position])
  return (
    <span ref={anchor} className="inline-flex shrink-0" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      <Btn type="button" v="ghost" className="h-11! w-14 overflow-hidden rounded-sm! bg-surface-2 p-0! focus-visible:outline-2 focus-visible:outline-accent"
        aria-label={`查看知识点图片：${image.alt}`} aria-describedby={position ? id : undefined}
        onClick={event => { event.stopPropagation(); hide(); onOpen() }}>
        <PointImage image={image} compact className="h-full rounded-sm object-cover" />
      </Btn>
      {position && createPortal(
        <span id={id} role="tooltip" className="fixed z-50 block overflow-hidden rounded-md bg-surface-2 p-1 shadow-[var(--shadow-3)]"
          style={position} onClick={event => event.stopPropagation()}>
          <PointImage image={image} className="h-full rounded-sm object-contain" />
        </span>,
        document.body,
      )}
    </span>
  )
}

export function PointImageTrigger({ image, triggerRef, onOpen }: { image: KnowledgeImage; triggerRef: RefObject<HTMLDivElement | null>; onOpen: () => void }) {
  return (
    <div ref={triggerRef} className="relative [&>button]:h-auto!">
      <Btn type="button" v="ghost" aria-label={`全屏预览：${image.alt}`} aria-haspopup="dialog" onClick={onOpen}
        className="group w-full cursor-zoom-in overflow-hidden rounded-md! bg-surface-3 p-0! focus-visible:outline-2 focus-visible:outline-accent">
        <PointImage image={image} className="aspect-video max-h-64 object-contain" />
        <span aria-hidden className="relative -ml-11 grid size-9 shrink-0 -translate-2 place-items-center self-end rounded-sm bg-surface text-fg shadow-[var(--shadow-1)] group-hover:text-accent">
          <Maximize size={16} />
        </span>
      </Btn>
    </div>
  )
}

export function PointImagePreview({ image, onClose }: { image: KnowledgeImage; onClose: () => void }) {
  const media = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // The drawer and modal both handle Escape at window level; only dismiss the topmost layer.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      } else if (event.key === 'Tab') {
        event.preventDefault()
        media.current?.closest('[role="dialog"]')?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onClose])
  return (
    <Modal open variant="bare" label="知识点图片全屏预览" onClose={onClose}>
      <div ref={media} className="pointer-events-auto w-[min(90vw,72rem)]">
        <PointImage image={image} className="max-h-[78dvh] rounded-md object-contain" />
      </div>
    </Modal>
  )
}
