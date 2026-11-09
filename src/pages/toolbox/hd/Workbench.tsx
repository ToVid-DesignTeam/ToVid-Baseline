import { useEffect, useRef, useState, type DragEvent, type ReactNode, type Ref } from 'react'
import { ArrowRight, Btn, ChevronDown, CloudUpload, CreditBtn, Menu, MenuItem, Modal, Plus, Trash2, UploadIcon, WxBean, WxMaterialLibrary, WxMyWorks, X, toast } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { type Asset } from '@/pages/assets/store'
import { type VideoSource } from '@/pages/smart-create/element/analyze'
import { WorkPicker } from '@/pages/smart-create/element/Picker'
import { useWorks } from '@/pages/works/store'
import { Thumb } from './parts'
import { CLIPS, costOf, dur, outSize, sizeText, targetOf, tierOf, uid, type Clip } from './store'

/** 单个视频时长上限（秒） */
export const MAX_SEC = 600
const DEMO = Object.values(CLIPS)
const isVideo = (s?: string) => !!s && /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(s)

/** 读取本地视频的尺寸与时长 */
function probe(f: File) {
  return new Promise<Clip | null>((done) => {
    const url = URL.createObjectURL(f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () =>
      done({ id: uid('c'), name: f.name, file: url, w: v.videoWidth || 1280, h: v.videoHeight || 720, duration: Number.isFinite(v.duration) ? v.duration : 10, fps: 30, sizeMB: f.size / 1048576, source: '本地上传' })
    v.onerror = () => (URL.revokeObjectURL(url), done(null))
    v.src = url
  })
}

/** 素材库视频：src 为封面，file 为播放地址；演示数据缺少文件时用公开示例视频代替 */
const fromAsset = (a: Asset, i: number): Clip => {
  const duration = a.duration ?? 15
  return { id: uid('c'), name: a.name, file: a.file ?? DEMO[i % DEMO.length], poster: a.src, w: a.w ?? 1280, h: a.h ?? 720, duration, fps: 30, sizeMB: duration * 0.4, source: '素材库' }
}

type Source = 'asset' | 'work'
type BenchProps = {
  ref?: Ref<HTMLElement>
  /** 区域无障碍名称 */
  label: string
  count: number
  /** 已选数量右侧的说明（如「每个视频单独填写配乐提示词」） */
  hint?: ReactNode
  /** 新增视频（已读取元数据，由页面自行过滤） */
  onAdd: (list: Clip[]) => void
  onClear: () => void
  /** 空态：标题 / 说明；dashed 为虚线上传框 */
  emptyTitle: string
  emptyHint: string
  dashed?: boolean
  /** 结算栏左侧汇总 / 右侧主操作 */
  summary: ReactNode
  action: ReactNode
  /** 已选列表（纵向排列） */
  children: ReactNode
}

/**
 * 百宝箱视频工作台外壳（一键高清、消除字幕共用）：视频确认列表（空态为拖放区）/ 底部结算栏（吸底）。
 * 视频来源：本地上传 / 素材库 / 我的作品。高度随内容自然撑开、不在内部滚动；视频较多时由页面整体滚动。
 */
export function ClipBench({ ref, label, count, hint, onAdd, onClear, emptyTitle, emptyHint, dashed, summary, action, children }: BenchProps) {
  const works = useWorks()
  const [over, setOver] = useState(false)
  const [from, setFrom] = useState<Source | null>(null)

  const upload = async (files: FileList | File[] | null) => {
    const vids = [...(files ?? [])].filter((f) => f.type.startsWith('video/'))
    if (!vids.length) return files?.length ? toast.warning('仅支持视频文件') : undefined
    onAdd((await Promise.all(vids.map(probe))).filter((c): c is Clip => !!c))
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    upload([...e.dataTransfer.files])
  }
  /** 系统文件选择框（临时创建，不在界面中渲染原生控件） */
  const pick = () => {
    const el = document.createElement('input')
    el.type = 'file'
    el.accept = 'video/*'
    el.multiple = true
    el.onchange = () => upload(el.files)
    el.click()
  }
  /** 我的作品：按作品 id 取回原始尺寸；演示数据缺少视频文件时用公开示例视频代替 */
  const fromWork = (v: VideoSource): Clip => {
    const w = works.find((x) => `work-${x.id}` === v.id)
    const duration = v.duration || 15
    const own = isVideo(w?.src) ? w?.src : undefined
    const demo = DEMO[Math.max(0, w ? works.indexOf(w) : 0) % DEMO.length]
    return { id: uid('c'), name: v.name, file: own ?? demo, poster: own ? undefined : v.thumb, w: w?.w ?? 1280, h: w?.h ?? 720, duration, fps: 30, sizeMB: duration * 0.4, source: '我的作品' }
  }

  const items: [Source | 'local', string, typeof UploadIcon][] = [
    ['local', '本地上传', UploadIcon],
    ['asset', '素材库选择', WxMaterialLibrary],
    ['work', '我的作品选择', WxMyWorks],
  ]
  const choose = (k: Source | 'local') => (k === 'local' ? pick() : setFrom(k))

  return (
    <section
      ref={ref}
      aria-label={label}
      className={`relative flex shrink-0 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)] transition-shadow duration-200 ${over ? 'ring-2 ring-accent/50' : ''}`}
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={onDrop}
    >
      {count ? (
        <div className="px-6 pt-4">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <span className="text-[13px] font-semibold text-fg">
              已选 <span className="num">{count}</span> 个
            </span>
            {hint && <span className="truncate text-[12px] text-fg-3">{hint}</span>}
            <div className="ml-auto flex items-center gap-2">
              <AddMenu items={items} onPick={choose} />
              <Btn v="ghost" s="sm" onClick={onClear}>
                <Trash2 size={14} />
                清空
              </Btn>
            </div>
          </div>
          {children}
        </div>
      ) : (
        <div
          className={`mx-6 mt-5 mb-5 flex flex-col items-center gap-2 rounded-md py-10 transition-colors duration-200 ${dashed ? `border-2 border-dashed ${over ? 'border-accent' : 'border-line-2'}` : ''} ${over ? 'bg-accent-soft' : 'bg-surface-2'}`}
        >
          <span className={`mb-1 grid size-12 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>
            <CloudUpload size={22} />
          </span>
          <div className="text-[14px] font-semibold text-fg">{over ? '松开即可添加' : emptyTitle}</div>
          <div className="text-[12px] text-fg-3">{emptyHint}</div>
          <div className="mt-3 flex items-center gap-2">
            {items.map(([k, label, Icon]) => (
              <Btn key={k} v="secondary" s="sm" onClick={() => choose(k)}>
                <Icon size={14} />
                {label}
              </Btn>
            ))}
          </div>
        </div>
      )}

      {/* 结算栏：吸附在视口底部，左侧汇总与右侧按钮水平对齐 */}
      <footer className="sticky bottom-0 z-10 flex items-center gap-6 rounded-b-lg border-t border-line bg-surface-2 px-6 py-3 [[data-theme=light]_&]:bg-surface-3">
        <div className="text-[12px] text-fg-3">{summary}</div>
        <div className="ml-auto">{action}</div>
      </footer>

      <MaterialPickerModal open={from === 'asset'} onClose={() => setFrom(null)} kind="video" multi max={Infinity} title="素材库选择" onPick={(list) => (onAdd(list.map(fromAsset)), setFrom(null))} />
      <Modal open={from === 'work'} onClose={() => setFrom(null)} variant="media" label="我的作品选择">
        <WorkPicker multi title="我的作品选择" onClose={() => setFrom(null)} onPick={(list) => (onAdd(list.map(fromWork)), setFrom(null))} />
      </Modal>
    </section>
  )
}

type Props = {
  ref?: Ref<HTMLElement>
  clips: Clip[]
  setClips: (f: (cs: Clip[]) => Clip[]) => void
  onPlay: (c: Clip) => void
  onSubmit: () => void
}

/**
 * 一键高清工作台：输出清晰度按固定规则自动提升一档（480P→720P / 720P→1080P / 1080P→2K / 2K→4K），用户不可调整。
 */
export function Workbench({ ref, clips, setClips, onPlay, onSubmit }: Props) {
  const total = clips.reduce((s, c) => s + costOf(c), 0)
  const seconds = clips.reduce((s, c) => s + c.duration, 0)

  const add = (list: Clip[]) => {
    const long = list.filter((c) => c.duration > MAX_SEC).length
    const top = list.filter((c) => c.duration <= MAX_SEC && !targetOf(c)).length
    const ok = list.filter((c) => c.duration <= MAX_SEC && targetOf(c))
    if (long) toast.warning(`${long} 个视频超过 10 分钟，已跳过`)
    if (top) toast.warning(`${top} 个视频已是 4K 清晰度，无需高清处理，已跳过`)
    if (ok.length) setClips((cs) => [...cs, ...ok])
  }

  return (
    <ClipBench
      ref={ref}
      label="一键高清工作台"
      count={clips.length}
      onAdd={add}
      onClear={() => setClips(() => [])}
      emptyTitle="拖拽视频到这里，或选择视频来源"
      emptyHint="支持 MP4 / MOV / WebM，单个时长不超过 10 分钟；按原片清晰度自动提升一档，最高 4K"
      summary={
        <>
          已选 <span className="num text-fg-2">{clips.length}</span> 个 · 总时长 <span className="num text-fg-2">{dur(seconds)}</span>
        </>
      }
      action={<CreditBtn label="开始处理" cost={total} disabled={!clips.length} onClick={onSubmit} />}
    >
      <div className="-mx-2 py-2">
        {clips.map((c) => (
          <ClipRow key={c.id} clip={c} onPlay={() => onPlay(c)} onRemove={() => setClips((cs) => cs.filter((x) => x.id !== c.id))} />
        ))}
      </div>
    </ClipBench>
  )
}

/** 继续添加：下拉选择视频来源，点击外部或 Esc 收起 */
function AddMenu({ items, onPick }: { items: [Source | 'local', string, typeof UploadIcon][]; onPick: (k: Source | 'local') => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => (document.removeEventListener('pointerdown', down), document.removeEventListener('keydown', key))
  }, [open])
  return (
    <div ref={box} className="relative">
      <Btn v="secondary" s="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Plus size={14} />
        继续添加
        <ChevronDown size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </Btn>
      {open && (
        <Menu className="right-0">
          {items.map(([k, label, Icon]) => (
            <MenuItem key={k} onClick={() => (setOpen(false), onPick(k))}>
              <Icon size={14} />
              {label}
            </MenuItem>
          ))}
        </Menu>
      )}
    </div>
  )
}

function ClipRow({ clip: c, onPlay, onRemove }: { clip: Clip; onPlay: () => void; onRemove: () => void }) {
  const res = targetOf(c)
  const o = res && outSize(c.w, c.h, res)
  return (
    <div className="group/r flex items-center gap-4 rounded-md px-2 py-2 transition-colors duration-150 hover:bg-surface-2">
      <Thumb clip={c} onPlay={onPlay} w="w-28" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-fg" title={c.name}>
          {c.name}
        </div>
        <div className="num mt-1 text-[12px] text-fg-3">
          {c.w}×{c.h} · {dur(c.duration)} · {c.fps}fps · {sizeText(c.sizeMB)}
        </div>
      </div>
      <div className="flex w-56 shrink-0 items-center gap-2 text-[12px]">
        <span className="rounded-xs bg-surface-3 px-1.5 py-0.5 font-semibold text-fg-2">{tierOf(c.w, c.h)}</span>
        <ArrowRight size={14} className="text-fg-3" />
        <span className="rounded-xs bg-info/15 px-1.5 py-0.5 font-semibold text-info">{res}</span>
        {o && (
          <span className="num text-fg-2">
            {o.w}×{o.h}
          </span>
        )}
      </div>
      <div className="flex w-14 shrink-0 items-center justify-end gap-1">
        <WxBean size={14} />
        <span className="num text-[13px] font-semibold text-fg">{costOf(c)}</span>
      </div>
      <Btn v="ghost" s="sm" aria-label="移除" title="移除" onClick={onRemove} className="!px-2 opacity-60 group-hover/r:opacity-100">
        <X size={14} />
      </Btn>
    </div>
  )
}
