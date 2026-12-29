import { useCallback, useRef, useState } from 'react'
import {
  AlertTriangle, ArrowDown, ArrowUp, AutoGrid, Btn, CHART_COLORS, ChevronDown, Clock, ConfirmModal, Field,
  Loader2, Modal, ModalBody, ModalFoot, Pencil, Play, Plus, TitleHead, Trash2, X, toast,
} from '@/aurora-kit'
import type { Clip } from '../hd/store'
import { clipMs, rangeText, seconds, type Segment } from './plan'
import { readClip } from './media'
import Duration from './Duration'

export const segmentColor = (index: number) => CHART_COLORS[index % CHART_COLORS.length]

type Props = {
  item: Segment
  index: number
  last: boolean
  available: number
  unmatched: boolean
  change: (patch: Partial<Segment>) => void
  move: (offset: number) => void
  remove: () => void
  preview: (clip: Clip) => void
  keepUrl: (url: string) => void
}

export default function SegmentRow({ item, index, last, available, unmatched, change, move, remove, preview, keepUrl }: Props) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState<string | null>(null)
  const closeName = useCallback(() => setName(null), [])
  const [over, setOver] = useState(false)
  const [reading, setReading] = useState(false)
  const [deleting, setDeleting] = useState<Clip | 'segment' | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const color = segmentColor(index)
  const upload = async (files: FileList | null) => {
    if (reading || !files?.length) return
    setReading(true)
    const selected = Array.from(files)
    const added: Clip[] = []
    for (const file of selected) {
      if (file.type && !file.type.startsWith('video/')) continue
      if ([...item.clips, ...added].some((c) => c.name === file.name && c.sizeMB === file.size / 1048576)) continue
      try {
        const clip = await readClip(file)
        if (!input.current) { URL.revokeObjectURL(clip.file); return }
        keepUrl(clip.file)
        added.push(clip)
      } catch { /* 其他文件仍可继续添加 */ }
    }
    if (added.length) change({ clips: [...item.clips, ...added] })
    if (added.length < selected.length) toast.warning(`已跳过 ${selected.length - added.length} 个重复或无法读取的文件`)
    setReading(false)
  }
  return (
    <section id={`remix-${item.id}`} aria-label={item.name} className={`@container/row scroll-mt-20 rounded-md px-4 py-3.5 transition-colors @max-xl/workspace:p-3 ${over ? 'bg-accent-soft' : 'bg-surface-2'}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) }}
      onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files) }}>
      <header className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="num grid h-6 min-w-6 place-items-center rounded-xs px-1 text-sm font-bold" style={{ color, backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }}>
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="min-w-0">
          <button title="重命名片段" className="flex items-center gap-1 text-sm font-semibold hover:text-accent" onClick={() => setName(item.name)}>
            <span className="max-w-32 truncate">{item.name}</span><Pencil size={16} className="text-fg-3" />
          </button>
        </h3>
        <span className="text-xs text-fg-2">{item.clips.length} 个素材</span>
        <div className="ml-auto flex items-center gap-2 @max-lg/row:order-last @max-lg/row:w-full">
          <span className="text-xs text-fg-2">时长范围</span>
          <Btn s="sm" v="secondary" aria-label={`调整${item.name}时长，当前 ${rangeText(item)}`} onClick={() => setEditing(true)}
            className="h-7! gap-1.5! px-2! hover:text-accent-hover">
            <Clock size={16} className="text-fg-2" />
            <span className="num min-w-12 text-[13px]">{seconds(item.min)}s – {seconds(item.max)}s</span>
            <ChevronDown size={16} />
          </Btn>
        </div>
        <div className="ml-1 flex items-center @max-lg/row:ml-auto">
          <Btn s="sm" v="ghost" title="上移片段" aria-label="上移片段" disabled={!index} className="size-7! hover:bg-surface-3! disabled:opacity-35" onClick={() => move(-1)}><ArrowUp size={16} /></Btn>
          <Btn s="sm" v="ghost" title="下移片段" aria-label="下移片段" disabled={last} className="size-7! hover:bg-surface-3! disabled:opacity-35" onClick={() => move(1)}><ArrowDown size={16} /></Btn>
          <Btn s="sm" v="ghost" title="删除片段" aria-label="删除片段" className="size-7! hover:bg-danger/10! hover:text-danger!" onClick={() => setDeleting('segment')}><Trash2 size={16} /></Btn>
        </div>
      </header>
      <input hidden multiple type="file" accept="video/*" ref={input} onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
      <AutoGrid min={104} max={4} gap={12} className={!item.clips.length ? '[&>div]:grid-cols-1!' : ''}>
        {item.clips.map((clip) => (
          <div key={clip.id} className="group/clip relative aspect-video w-full max-h-[clamp(80px,11vh,112px)] overflow-hidden rounded-sm bg-surface-3">
            <button className="relative block size-full" aria-label={`预览${clip.name}`} title={clip.name} onClick={() => preview(clip)}>
              <img src={clip.poster} className="size-full object-cover transition-transform duration-300 ease-[var(--ease-ui8)] group-hover/clip:scale-105" alt="" />
              <span data-theme="dark" className="absolute inset-0 grid place-items-center bg-bg/25 text-fg opacity-0 transition-opacity group-hover/clip:opacity-100 group-focus-within/clip:opacity-100">
                <Play size={24} variant="solid" />
              </span>
              <span data-theme="dark" className="num absolute right-1.5 bottom-1.5 rounded-xs bg-bg/70 px-1.5 py-0.5 text-xs font-medium text-fg">{seconds(clipMs(clip))}s</span>
            </button>
            <Btn data-theme="dark" s="sm" v="ghost" title="移除素材" aria-label={`移除${clip.name}`} disabled={reading}
              className="absolute top-1 right-1 size-6! rounded-full! bg-bg/70 text-fg! opacity-0 group-hover/clip:opacity-100 group-focus-within/clip:opacity-100"
              onClick={() => setDeleting(clip)}><X size={16} /></Btn>
          </div>
        ))}
        <button disabled={reading} onClick={() => input.current?.click()} title="点击选择或拖入多个视频"
          className={`flex w-full max-h-[clamp(80px,11vh,112px)] items-center justify-center gap-1.5 rounded-sm border border-dashed border-fg-3/50 text-[13px] text-fg-2 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent ${item.clips.length ? 'aspect-video flex-col' : 'h-24'}`}>
          {reading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={24} />}
          {reading ? '读取中' : item.clips.length ? '添加素材' : '点击添加或拖入多个视频'}
        </button>
      </AutoGrid>
      {unmatched && !!item.clips.length && (
        <div className="mt-3 flex flex-wrap items-center gap-1 text-xs text-warning">
          <AlertTriangle size={16} />{rangeText(item)} 内没有匹配的完整素材组合，请补充素材或
          <button className="font-medium underline underline-offset-2" onClick={() => setEditing(true)}>调整时长范围</button>
        </div>
      )}
      {editing && <Duration item={item} available={available} onClose={() => setEditing(false)} onApply={(min, max) => { change({ min, max }); setEditing(false) }} />}
      {name !== null && <Modal open label="重命名片段" size="sm" onClose={closeName}>
        <TitleHead title="重命名片段" />
        <ModalBody><Field label="片段名称" value={name} onChange={setName} max={12} /></ModalBody>
        <ModalFoot><Btn v="ghost" onClick={() => setName(null)}>取消</Btn><Btn disabled={!name.trim()} onClick={() => { change({ name: name.trim() }); setName(null) }}>确定</Btn></ModalFoot>
      </Modal>}
      <ConfirmModal open={!!deleting} onClose={() => setDeleting(null)} title={deleting === 'segment' ? `删除${item.name}？` : '移除素材？'}
        desc={deleting === 'segment' ? '该片段及其中的素材将从本次编排中移除。' : `将「${deleting?.name}」从该片段移除，不会删除原文件。`}
        confirm={deleting === 'segment' ? '删除' : '移除'}
        onConfirm={() => deleting === 'segment' ? remove() : change({ clips: item.clips.filter((clip) => clip !== deleting) })} />
    </section>
  )
}
