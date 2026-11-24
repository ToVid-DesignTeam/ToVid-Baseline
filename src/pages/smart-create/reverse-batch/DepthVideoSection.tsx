import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import {
  Btn,
  CloudUpload,
  ConfirmModal,
  IconBtn as AuroraIconBtn,
  Loader2,
  Modal,
  ModalBody,
  ModalFoot,
  Play,
  Plus,
  RotateCcw,
  Save,
  Scissors,
  Tag,
  TitleHead,
  Trash2,
  UploadIcon,
  WxMaterialLibrary,
  toast,
  type LucideIcon,
} from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import type { Asset } from '@/pages/assets/store'
import type { VideoSource } from '../element/analyze'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'
import { GEN_CLIPS, oid } from '../element/workshopData'
import { pad2, type RBDepthVideo } from './data'

const MIN_DEPTH_SEC = 2
const MAX_DEPTH_SEC = 15
const EXTRACT_MS = 1800
const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm'

const roundMs = (v: number) => Math.round(v * 1000) / 1000
const fmtMs = (sec: number) => `${Math.max(0, sec).toFixed(3)}s`
const fmtMsCn = (sec: number) => `${Math.max(0, sec).toFixed(3)}秒`

function compactStamp() {
  const d = new Date()
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}`
}

type SourceMedia = {
  name: string
  fromLabel: '素材库' | '本地上传' | '原视频'
  file: string
  poster?: string
  duration: number
  w: number
  h: number
  isBlob?: boolean
}

function probeLocalVideo(file: File): Promise<SourceMedia | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () => {
      const rawDur = Number.isFinite(v.duration) && v.duration > 0 ? roundMs(v.duration) : 8
      resolve({
        name: file.name.replace(/\.[^.]+$/, ''),
        fromLabel: '本地上传',
        file: url,
        duration: rawDur,
        w: v.videoWidth || 1080,
        h: v.videoHeight || 1920,
        isBlob: true,
      })
    }
    v.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    v.src = url
  })
}

/**
 * 左栏「全局元素」下方的「深度视频」模块（样式对齐逆向工坊素材选择 + 图 1 / 图 2）：
 * - 三个操作按钮：选择深度视频（素材库选择）、创建深度视频（本地上传 / 素材库选择并截取 2–15s）、由原视频创建（直接截取当前原视频 2–15s）
 * - 回显卡片列表：灰度深度缩略图 + 居中播放按钮 + 名称 / 提取来源描述；鼠标移入右侧浮现「保存至素材库」与「删除」图标按钮
 */
export default function DepthVideoSection({
  originVideo,
  originTrim,
  originPoster,
  originFallbackClip,
  items,
  onChange,
}: {
  originVideo: VideoSource
  originTrim: [number, number]
  originPoster?: string
  originFallbackClip?: string
  items: RBDepthVideo[]
  onChange: (updater: (prev: RBDepthVideo[]) => RBDepthVideo[]) => void
}) {
  const [pickLibraryOpen, setPickLibraryOpen] = useState(false)
  const [createMode, setCreateMode] = useState<'custom' | 'origin' | null>(null)
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null)
  const [savingItem, setSavingItem] = useState<SaveItem | null>(null)
  const [removingItem, setRemovingItem] = useState<RBDepthVideo | null>(null)

  const timersRef = useRef<number[]>([])
  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  /* ---------- 1. 从素材库选择已有深度视频 ---------- */
  const handlePickFromLibrary = (picked: Asset[]) => {
    setPickLibraryOpen(false)
    const existingAssetIds = new Set(items.map((x) => x.assetId).filter(Boolean))
    const fresh = picked.filter((a) => !existingAssetIds.has(a.id))
    if (fresh.length < picked.length) {
      toast.info('已自动跳过重复选择的深度视频')
    }
    if (!fresh.length) return
    const mapped: RBDepthVideo[] = fresh.map((a, idx) => ({
      id: oid('rbdv'),
      name: a.name,
      desc: a.desc || `来自素材库「${a.name}」的深度视频`,
      poster: a.src,
      src: a.file ?? GEN_CLIPS[(items.length + idx) % GEN_CLIPS.length],
      duration: a.duration ?? 8,
      w: a.w ?? 1080,
      h: a.h ?? 1920,
      assetId: a.id,
    }))
    onChange((prev) => [...prev, ...mapped])
    toast.success(`已添加 ${mapped.length} 个深度视频`)
  }

  /* ---------- 2 & 3. 创建提取任务（本地/素材库截取 或 由原视频截取） ---------- */
  const handleCreateExtractTask = (source: SourceMedia, range: [number, number]) => {
    setCreateMode(null)
    const cleanBase = source.name.replace(/\.[^.]+$/, '')
    const clipDur = Math.max(1, Math.round(range[1] - range[0]))
    const id = oid('rbdv')
    const generatedName = `${cleanBase}_动作参考_${compactStamp()}`
    const generatedDesc = `提取自「${cleanBase}」的深度视频`
    const fallbackVideo = source.file || GEN_CLIPS[items.length % GEN_CLIPS.length]

    const pendingItem: RBDepthVideo = {
      id,
      name: generatedName,
      desc: generatedDesc,
      poster: source.poster ?? originPoster,
      src: fallbackVideo,
      duration: clipDur,
      w: source.w,
      h: source.h,
      extracting: true,
    }
    onChange((prev) => [pendingItem, ...prev])
    toast.info('已创建深度视频提取任务')

    const tid = window.setTimeout(() => {
      onChange((prev) => prev.map((x) => (x.id === id ? { ...x, extracting: false } : x)))
      toast.success(`深度视频「${generatedName}」提取完成`)
    }, EXTRACT_MS)
    timersRef.current.push(tid)
  }

  const openSaveModal = (d: RBDepthVideo) => {
    setSavingItem({
      kind: 'video',
      file: d.src,
      src: d.poster,
      w: d.w ?? 1080,
      h: d.h ?? 1920,
      duration: d.duration,
      format: 'MP4',
      name: d.name,
      desc: d.desc,
      meta: [
        ['类型', '深度视频'],
        ['时长', `${d.duration}s`],
      ],
    })
  }

  const openPreview = (d: RBDepthVideo) => {
    if (d.extracting) return
    setPreviewTarget({
      title: d.name,
      src: d.src,
      cover: d.poster,
      meta: [
        ['时长', `${d.duration}s`],
        ['说明', d.desc],
      ],
    })
  }

  const originMedia: SourceMedia = {
    name: originVideo.name.replace(/\.[^.]+$/, ''),
    fromLabel: '原视频',
    file: originVideo.file ?? originFallbackClip ?? GEN_CLIPS[0],
    poster: originVideo.thumb ?? originPoster,
    duration: Math.max(MIN_DEPTH_SEC, roundMs(originVideo.duration || 12)),
    w: 1080,
    h: 1920,
  }

  return (
    <section aria-label="深度视频">
      <div className="mb-2 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-fg">
        深度视频
        <span className="num text-[12px] font-normal text-fg-3">{items.length}</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Btn v="secondary" s="sm" onClick={() => setPickLibraryOpen(true)} className="font-normal!">
          <WxMaterialLibrary size={16} />
          选择深度视频
        </Btn>
        <Btn v="secondary" s="sm" onClick={() => setCreateMode('custom')} className="font-normal!">
          <Plus size={16} />
          创建深度视频
        </Btn>
        <Btn v="secondary" s="sm" onClick={() => setCreateMode('origin')} className="col-span-2 font-normal!">
          <Scissors size={16} />
          由原视频创建
        </Btn>
      </div>

      {items.length > 0 ? (
        <ul className="mt-2.5 space-y-2">
          {items.map((d) => (
            <li
              key={d.id}
              className="group anim-fade-up flex items-center gap-2.5 rounded-md bg-surface-2 p-2 pr-1"
            >
              {d.extracting ? (
                <span className="grid size-11 shrink-0 animate-pulse place-items-center rounded-sm bg-surface-3 text-accent">
                  <Loader2 size={16} className="animate-spin" />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openPreview(d)}
                  aria-label={`播放 ${d.name}`}
                  title="播放深度视频"
                  className="relative grid size-11 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-sm bg-surface-3"
                >
                  {d.poster ? (
                    <img
                      src={d.poster}
                      alt={d.name}
                      draggable={false}
                      className="size-full object-cover grayscale contrast-110"
                    />
                  ) : d.src ? (
                    <video
                      src={`${d.src}#t=0.1`}
                      muted
                      preload="metadata"
                      className="size-full object-cover grayscale contrast-110"
                    />
                  ) : null}
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid size-6 place-items-center rounded-full bg-black/60 text-white transition-transform duration-200 group-hover:scale-105">
                      <Play size={16} variant="solid" className="translate-x-px scale-75" />
                    </span>
                  </span>
                </button>
              )}

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-fg" title={d.name}>
                  {d.name}
                </span>
                <span className="mt-0.5 block truncate text-[11.5px] text-fg-3" title={d.desc}>
                  {d.extracting ? '正在提取深度视频，请稍候…' : d.desc}
                </span>
              </span>

              <span className="flex shrink-0 items-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                {!d.extracting && (
                  <TipIconBtn icon={Save} label="保存至素材库" onClick={() => openSaveModal(d)} />
                )}
                <TipIconBtn icon={Trash2} label="删除" tone="danger" onClick={() => setRemovingItem(d)} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 rounded-md border border-dashed border-line px-3 py-4 text-center text-[12px] text-fg-3">
          暂无深度视频，可选择已有深度视频或截取片段创建
        </p>
      )}

      {/* 选择深度视频（素材库选择） */}
      <MaterialPickerModal
        open={pickLibraryOpen}
        onClose={() => setPickLibraryOpen(false)}
        kind="video"
        multi
        max={Infinity}
        title="从素材库选择深度视频"
        onPick={handlePickFromLibrary}
      />

      {/* 创建深度视频 / 由原视频创建弹窗（对齐参考截图 1） */}
      <CreateDepthVideoModal
        mode={createMode}
        originMedia={originMedia}
        originTrim={originTrim}
        onClose={() => setCreateMode(null)}
        onSubmit={handleCreateExtractTask}
      />

      <ClipPreviewModal target={previewTarget} onClose={() => setPreviewTarget(null)} />
      <SaveToLibraryModal item={savingItem} title="保存深度视频至素材库" onClose={() => setSavingItem(null)} />

      <ConfirmModal
        open={!!removingItem}
        onClose={() => setRemovingItem(null)}
        title={`删除深度视频「${removingItem?.name ?? ''}」？`}
        desc="删除后将从当前列表中移除，已保存至素材库的内容不受影响。"
        confirm="删除"
        onConfirm={() => {
          if (removingItem) {
            onChange((prev) => prev.filter((x) => x.id !== removingItem.id))
            toast.success('已删除深度视频')
          }
          setRemovingItem(null)
        }}
      />
    </section>
  )
}

/** 带即时悬浮信息提示气泡的图标操作按钮（Portal 渲染，不受左栏滚动裁切影响） */
function TipIconBtn({
  icon: I,
  label,
  onClick,
  tone = 'default',
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  tone?: 'default' | 'danger'
}) {
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null)

  const showTip = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const clampedLeft = Math.max(48, Math.min(window.innerWidth - 48, r.left + r.width / 2))
    setTipPos({ left: clampedLeft, top: r.top - 6 })
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onMouseEnter={(e: ReactMouseEvent<HTMLButtonElement>) => showTip(e.currentTarget)}
        onMouseLeave={() => setTipPos(null)}
        onFocus={(e) => showTip(e.currentTarget)}
        onBlur={() => setTipPos(null)}
        onClick={() => {
          setTipPos(null)
          onClick()
        }}
        className={`grid size-8 shrink-0 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-3 ${
          tone === 'danger' ? 'hover:text-danger' : 'hover:text-fg'
        }`}
      >
        <I size={16} />
      </button>
      {tipPos &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: tipPos.left, top: tipPos.top }}
            className="anim-fade-up pointer-events-none fixed z-[1100] -translate-x-1/2 -translate-y-full rounded-xs bg-surface-3 px-2 py-1 text-[12px] whitespace-nowrap text-fg shadow-[var(--shadow-3)] ring-1 ring-line-2"
          >
            {label}
          </div>,
          document.body,
        )}
    </>
  )
}

/* ======================= 创建深度视频弹窗（支持本地/素材库选择 + 2–15s 滑块截取，对齐图 1） ======================= */

type TrimDrag = {
  mode: 'left' | 'right' | 'move'
  startX: number
  s0: number
  e0: number
}

function defaultDepthRange(total: number, preferred?: [number, number]): [number, number] {
  if (preferred) {
    const s = Math.max(0, Math.min(total - MIN_DEPTH_SEC, preferred[0]))
    const len = Math.max(MIN_DEPTH_SEC, Math.min(MAX_DEPTH_SEC, preferred[1] - preferred[0]))
    const e = Math.min(total, s + len)
    return [roundMs(Math.max(0, e - len)), roundMs(e)]
  }
  return [0, roundMs(Math.min(MAX_DEPTH_SEC, total))]
}

function CreateDepthVideoModal({
  mode,
  originMedia,
  originTrim,
  onClose,
  onSubmit,
}: {
  mode: 'custom' | 'origin' | null
  originMedia: SourceMedia
  originTrim: [number, number]
  onClose: () => void
  onSubmit: (source: SourceMedia, range: [number, number]) => void
}) {
  const open = mode !== null
  const [source, setSource] = useState<SourceMedia | null>(null)
  const [range, setRange] = useState<[number, number]>([0, 6])
  const [dragOver, setDragOver] = useState(false)
  const [subAssetOpen, setSubAssetOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!mode) return
    if (mode === 'origin') {
      setSource(originMedia)
      setRange(defaultDepthRange(originMedia.duration, originTrim))
    } else {
      setSource(null)
      setRange([0, MAX_DEPTH_SEC])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const applyPickedSource = (next: SourceMedia) => {
    if (next.duration < MIN_DEPTH_SEC) {
      if (next.isBlob) URL.revokeObjectURL(next.file)
      toast.warning(`视频时长不足 ${MIN_DEPTH_SEC} 秒，请选择至少 ${MIN_DEPTH_SEC} 秒的视频`)
      return
    }
    if (source?.isBlob) URL.revokeObjectURL(source.file)
    setSource(next)
    setRange(defaultDepthRange(next.duration))
  }

  const handleFiles = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    if (!f.type.startsWith('video/')) {
      toast.warning('仅支持 MP4、MOV、WebM 等视频文件')
      return
    }
    const probed = await probeLocalVideo(f)
    if (!probed) {
      toast.error('视频读取失败，请检查文件格式')
      return
    }
    applyPickedSource(probed)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    void handleFiles(e.dataTransfer.files)
  }

  const seekTo = (sec: number) => {
    const v = videoRef.current
    if (!v || !source) return
    try {
      v.currentTime = Math.max(0, Math.min(source.duration, sec))
    } catch {
      // 忽略元数据未就绪时的跳转异常
    }
  }

  const selDuration = source ? Math.max(0, roundMs(range[1] - range[0])) : 0

  return (
    <>
      <Modal open={open} onClose={onClose} width={680} label="创建深度视频">
        <TitleHead
          title="创建深度视频"
          right={<AuroraIconBtn n="x" label="关闭" onClick={onClose} />}
        />
        <div className="mt-4 border-t border-line" />

        <ModalBody className="pt-5">
          {!source ? (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragOver(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center gap-2 rounded-md py-12 transition-colors duration-200 ${
                dragOver ? 'bg-accent-soft' : 'bg-surface-2'
              }`}
            >
              <span
                className={`mb-1 grid size-12 place-items-center rounded-full transition-colors ${
                  dragOver ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'
                }`}
              >
                <CloudUpload size={24} />
              </span>
              <p className="text-[14px] font-semibold text-fg">
                {dragOver ? '松开即可添加视频' : '拖拽视频到这里，或选择视频来源'}
              </p>
              <p className="text-[12px] text-fg-3">
                支持 MP4 / MOV / WebM，时长至少 {MIN_DEPTH_SEC} 秒，单段限 {MIN_DEPTH_SEC}–{MAX_DEPTH_SEC} 秒
              </p>
              <div className="mt-3 flex items-center gap-2.5">
                <Btn v="secondary" s="sm" onClick={() => fileInputRef.current?.click()}>
                  <UploadIcon size={16} />
                  本地上传
                </Btn>
                <Btn v="secondary" s="sm" onClick={() => setSubAssetOpen(true)}>
                  <WxMaterialLibrary size={16} />
                  素材库选择
                </Btn>
              </div>
            </div>
          ) : (
            <div className="anim-fade-up">
              {/* 顶部文件信息与提示胶囊（对齐图 1） */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="max-w-[200px] truncate text-[14px] font-semibold text-fg" title={source.name}>
                  {source.name}
                </span>
                <Tag tone="accent">{source.fromLabel}</Tag>
                <span className="num text-[12px] text-fg-3">原片时长 {fmtMs(source.duration)}</span>
                <span className="ml-auto">
                  <Tag tone="warning">
                    单段限 {MIN_DEPTH_SEC}–{MAX_DEPTH_SEC} 秒，请拖动滑块截取片段
                  </Tag>
                </span>
              </div>

              {/* 视频预览区 */}
              <div className="relative overflow-hidden rounded-lg bg-surface-3 shadow-[var(--shadow-1)]">
                <video
                  ref={videoRef}
                  key={source.file}
                  src={source.file}
                  poster={source.poster}
                  controls
                  playsInline
                  onLoadedMetadata={(e) => {
                    if (Number.isFinite(e.currentTarget.duration) && range[0] > 0) {
                      e.currentTarget.currentTime = Math.min(range[0], e.currentTarget.duration - 0.1)
                    }
                  }}
                  onTimeUpdate={(e) => {
                    if (e.currentTarget.currentTime > range[1]) {
                      e.currentTarget.pause()
                      e.currentTarget.currentTime = range[0]
                    }
                  }}
                  className="aspect-video max-h-[300px] w-full object-contain"
                />
              </div>

              {/* 时间刻度 + 2–15s 双滑块截取器（对齐图 1） */}
              <DepthTrimSlider
                total={source.duration}
                range={range}
                onChange={(next) => {
                  setRange(next)
                  seekTo(next[0])
                }}
                className="mt-4"
              />

              {/* 底部居中重新选择 / 重置按钮 */}
              <div className="mt-4 flex justify-center">
                {mode === 'custom' ? (
                  <Btn
                    v="secondary"
                    s="sm"
                    onClick={() => {
                      if (source.isBlob) URL.revokeObjectURL(source.file)
                      setSource(null)
                    }}
                  >
                    <RotateCcw size={16} />
                    重新选择
                  </Btn>
                ) : (
                  <Btn
                    v="secondary"
                    s="sm"
                    onClick={() => {
                      const init = defaultDepthRange(source.duration, originTrim)
                      setRange(init)
                      seekTo(init[0])
                    }}
                  >
                    <RotateCcw size={16} />
                    重置选择
                  </Btn>
                )}
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFoot
          note={
            source ? (
              <>
                已截取片段{' '}
                <span className="num text-fg-2">
                  {fmtMs(range[0])} – {fmtMs(range[1])}
                </span>{' '}
                · 提取时长 <span className="num text-fg-2">{fmtMsCn(selDuration)}</span>
              </>
            ) : (
              `支持本地上传或从素材库选择视频，单段限 ${MIN_DEPTH_SEC}–${MAX_DEPTH_SEC} 秒`
            )
          }
        >
          <Btn v="ghost" onClick={onClose}>
            取消
          </Btn>
          <Btn
            v="primary"
            disabled={!source}
            onClick={() => source && onSubmit(source, range)}
          >
            确认创建
          </Btn>
        </ModalFoot>

        <input
          ref={fileInputRef}
          type="file"
          accept={VIDEO_ACCEPT}
          hidden
          onChange={(e) => {
            void handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </Modal>

      <MaterialPickerModal
        open={subAssetOpen}
        onClose={() => setSubAssetOpen(false)}
        kind="video"
        title="从素材库选择视频"
        onPick={(list) => {
          setSubAssetOpen(false)
          const a = list[0]
          if (!a) return
          applyPickedSource({
            name: a.name,
            fromLabel: '素材库',
            file: a.file ?? GEN_CLIPS[0],
            poster: a.src,
            duration: roundMs(a.duration ?? 6.067),
            w: a.w ?? 1080,
            h: a.h ?? 1920,
          })
        }}
      />
    </>
  )
}

function DepthTrimSlider({
  total: rawTotal,
  range,
  onChange,
  className = '',
}: {
  total: number
  range: [number, number]
  onChange: (next: [number, number]) => void
  className?: string
}) {
  const total = Math.max(0.1, rawTotal)
  const minLen = Math.min(MIN_DEPTH_SEC, total)
  const maxLen = Math.min(MAX_DEPTH_SEC, total)
  const [start, end] = range

  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<TrimDrag | null>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current
      const tr = trackRef.current
      if (!d || !tr) return
      const w = tr.clientWidth || 1
      const delta = ((e.clientX - d.startX) / w) * total
      if (d.mode === 'move') {
        const len = d.e0 - d.s0
        const ns = roundMs(Math.max(0, Math.min(total - len, d.s0 + delta)))
        onChange([ns, roundMs(ns + len)])
      } else if (d.mode === 'left') {
        const lo = Math.max(0, d.e0 - maxLen)
        const hi = d.e0 - minLen
        const ns = roundMs(Math.max(lo, Math.min(hi, d.s0 + delta)))
        onChange([ns, d.e0])
      } else {
        const lo = d.s0 + minLen
        const hi = Math.min(total, d.s0 + maxLen)
        const ne = roundMs(Math.max(lo, Math.min(hi, d.e0 + delta)))
        onChange([d.s0, ne])
      }
    }
    const onUp = () => {
      dragRef.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  })

  const beginDrag = (mode: TrimDrag['mode']) => (e: ReactPointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragRef.current = { mode, startX: e.clientX, s0: start, e0: end }
  }

  const leftPct = (start / total) * 100
  const widthPct = ((end - start) / total) * 100
  const majorTicks = Array.from({ length: 6 }, (_, i) => roundMs((total * i) / 5))

  return (
    <div className={`rounded-md bg-surface-2 px-4 pt-3 pb-3.5 ${className}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <span className="text-fg-2">
          截取范围：<span className="num font-semibold text-fg">{fmtMs(start)} – {fmtMs(end)}</span>
        </span>
        <span className="text-fg-3">
          已选时长 <span className="num font-semibold text-accent">{fmtMs(end - start)}</span>（支持{' '}
          {MIN_DEPTH_SEC}–{MAX_DEPTH_SEC}s，可拖动区间或两侧滑块）
        </span>
      </div>

      {/* 6 段均匀时间刻度线（对齐图 1） */}
      <div aria-hidden className="mb-1.5 select-none">
        <div className="flex justify-between text-[11px] text-fg-3">
          {majorTicks.map((t, i) => (
            <span key={i} className="num">
              {fmtMs(t)}
            </span>
          ))}
        </div>
        <div className="mt-1 flex h-2 items-end justify-between px-0.5">
          {majorTicks.map((_, i) => (
            <span key={i} className="h-1.5 w-px bg-fg-3/50" />
          ))}
        </div>
      </div>

      {/* 双滑块范围轨道 */}
      <div ref={trackRef} className="relative h-9 select-none overflow-hidden rounded-sm bg-surface-3">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 bg-bg/65"
          style={{ width: `${leftPct}%` }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 bg-bg/65"
          style={{ width: `${Math.max(0, 100 - leftPct - widthPct)}%` }}
        />

        <div
          role="group"
          aria-label="深度视频截取范围"
          onPointerDown={beginDrag('move')}
          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
          className="absolute inset-y-0 z-20 cursor-grab border-y-2 border-accent bg-accent/18 active:cursor-grabbing"
        >
          <div
            role="slider"
            tabIndex={0}
            aria-label="起始滑块"
            aria-valuemin={0}
            aria-valuemax={roundMs(end - minLen)}
            aria-valuenow={start}
            onPointerDown={beginDrag('left')}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const step = e.key === 'ArrowRight' ? 0.5 : -0.5
              const ns = roundMs(Math.max(Math.max(0, end - maxLen), Math.min(end - minLen, start + step)))
              onChange([ns, end])
            }}
            className="absolute inset-y-0 left-0 flex w-3.5 cursor-ew-resize items-center justify-center rounded-l-xs bg-accent text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="h-3.5 w-0.5 rounded-full bg-white/90" />
          </div>

          <div
            role="slider"
            tabIndex={0}
            aria-label="结束滑块"
            aria-valuemin={roundMs(start + minLen)}
            aria-valuemax={roundMs(Math.min(total, start + maxLen))}
            aria-valuenow={end}
            onPointerDown={beginDrag('right')}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const step = e.key === 'ArrowRight' ? 0.5 : -0.5
              const ne = roundMs(
                Math.max(start + minLen, Math.min(Math.min(total, start + maxLen), end + step)),
              )
              onChange([start, ne])
            }}
            className="absolute inset-y-0 right-0 flex w-3.5 cursor-ew-resize items-center justify-center rounded-r-xs bg-accent text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="h-3.5 w-0.5 rounded-full bg-white/90" />
          </div>
        </div>
      </div>
    </div>
  )
}
