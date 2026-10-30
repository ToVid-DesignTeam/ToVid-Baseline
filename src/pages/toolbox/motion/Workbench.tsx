import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Btn, CloudUpload, CreditBtn, Play, RotateCcw, Tag, UploadIcon, WxMaterialLibrary, X, toast } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { type Asset } from '@/pages/assets/store'
import { CLIPS, dur, sizeText, uid, type Clip } from '../hd/store'
import { costOf } from './store'

const MIN_SEC = 2
const MAX_SEC = 30
const DEMO = Object.values(CLIPS)

export type PickedVideo = {
  clip: Clip
  from: 'local' | 'asset'
}

/** 读取本地视频尺寸与时长 */
function probe(f: File) {
  return new Promise<Clip | null>((done) => {
    const url = URL.createObjectURL(f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () =>
      done({
        id: uid('mc'),
        name: f.name,
        file: url,
        w: v.videoWidth || 1280,
        h: v.videoHeight || 720,
        duration: Number.isFinite(v.duration) ? Math.max(1, Math.round(v.duration)) : 15,
        fps: 30,
        sizeMB: +(f.size / 1048576).toFixed(1),
      })
    v.onerror = () => (URL.revokeObjectURL(url), done(null))
    v.src = url
  })
}

const fromAsset = (a: Asset): Clip => {
  const duration = a.duration ?? 15
  return {
    id: uid('mc'),
    name: a.name,
    file: a.file ?? DEMO[0],
    poster: a.src,
    w: a.w ?? 1280,
    h: a.h ?? 720,
    duration,
    fps: 30,
    sizeMB: +(duration * 0.45).toFixed(1),
  }
}

type Props = {
  onPlay: (clip: Clip) => void
  onSubmit: (clip: Clip, range?: [number, number]) => void
}

/**
 * 百宝箱 · 提取动作工作区：
 * 1. 默认状态：同一键高清默认状态，[本地上传] + [素材库选择]，注明单段 2–30 秒；
 * 2. 选择后且时长合规（2–30s）：回显同爆款拆解的视频卡片，缩略图悬浮出现播放按钮，点击触发纯预览弹窗；
 * 3. 选择后且时长超出（> 30s）：回显视频播放区域 + 时间刻度 + 双滑块范围选择器（默认 [0, 30s] 居左，可拖动区间或左右滑块调整 2–30s）+ [重新选择]；
 * 4. 底部操作栏：右侧 [创建提取任务]。
 */
export function Workbench({ onPlay, onSubmit }: Props) {
  const [over, setOver] = useState(false)
  const [assetOpen, setAssetOpen] = useState(false)
  const [picked, setPicked] = useState<PickedVideo | null>(null)
  const [range, setRange] = useState<[number, number]>([0, MAX_SEC])

  const chooseVideo = (clip: Clip, from: 'local' | 'asset') => {
    if (clip.duration < MIN_SEC) {
      if (from === 'local' && clip.file.startsWith('blob:')) URL.revokeObjectURL(clip.file)
      toast.warning(`视频时长不足 ${MIN_SEC} 秒，请选择 ${MIN_SEC} 秒以上的视频`)
      return
    }
    if (picked?.from === 'local' && picked.clip.file.startsWith('blob:')) URL.revokeObjectURL(picked.clip.file)
    setPicked({ clip, from })
    setRange([0, Math.min(MAX_SEC, clip.duration)])
  }

  const reset = () => {
    if (picked?.from === 'local' && picked.clip.file.startsWith('blob:')) URL.revokeObjectURL(picked.clip.file)
    setPicked(null)
  }

  const upload = async (files: FileList | File[] | null) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('video/'))
    if (!list.length) return files?.length ? toast.warning('仅支持视频文件') : undefined
    if (list.length > 1) toast.info('一次提取一个视频，已选取第一个文件')
    const c = await probe(list[0])
    if (!c) return toast.error('视频读取失败，请检查文件格式')
    chooseVideo(c, 'local')
  }

  const pickLocal = () => {
    const el = document.createElement('input')
    el.type = 'file'
    el.accept = 'video/mp4,video/quicktime,video/webm'
    el.onchange = () => upload(el.files)
    el.click()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    upload(e.dataTransfer.files)
  }

  const overLimit = !!picked && picked.clip.duration > MAX_SEC
  const segSec = picked ? (overLimit ? Math.round(range[1] - range[0]) : picked.clip.duration) : 0
  const cost = picked ? costOf(segSec) : 0

  const handleCreate = () => {
    if (!picked) return
    onSubmit(picked.clip, overLimit ? range : undefined)
    setPicked(null)
  }

  return (
    <section
      aria-label="提取动作工作区"
      className={`relative flex shrink-0 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)] transition-shadow duration-200 ${over ? 'ring-2 ring-accent/50' : ''}`}
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={onDrop}
    >
      {!picked ? (
        <div className={`mx-6 mt-5 mb-5 flex flex-col items-center gap-2 rounded-md py-10 transition-colors duration-200 ${over ? 'bg-accent-soft' : 'bg-surface-2'}`}>
          <span className={`mb-1 grid size-12 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>
            <CloudUpload size={22} />
          </span>
          <div className="text-[14px] font-semibold text-fg">{over ? '松开即可添加' : '拖拽视频到这里，或选择视频来源'}</div>
          <div className="text-[12px] text-fg-3">支持 MP4 / MOV / WebM，单段 2–30 秒；超出 30 秒可自由截取片段</div>
          <div className="mt-3 flex items-center gap-2">
            <Btn v="secondary" s="sm" onClick={pickLocal}>
              <UploadIcon size={14} />
              本地上传
            </Btn>
            <Btn v="secondary" s="sm" onClick={() => setAssetOpen(true)}>
              <WxMaterialLibrary size={14} />
              素材库选择
            </Btn>
          </div>
        </div>
      ) : !overLimit ? (
        <CompliantCard picked={picked} onPlay={() => onPlay(picked.clip)} onReset={reset} />
      ) : (
        <TrimmerArea picked={picked} range={range} onChangeRange={setRange} onReset={reset} />
      )}

      {/* 底部操作区：与百宝箱一键高清 / 消除字幕结算栏一致 */}
      <footer className="sticky bottom-0 z-10 flex items-center gap-6 rounded-b-lg border-t border-line bg-surface-2 px-6 py-3 [[data-theme=light]_&]:bg-surface-3">
        <div className="text-[12px] text-fg-3">
          {!picked ? (
            <>
              已选 <span className="num text-fg-2">0</span> 个 · 单段支持 <span className="num text-fg-2">2–30</span> 秒
            </>
          ) : overLimit ? (
            <>
              已截取片段 <span className="num text-fg-2">{dur(range[0])} – {dur(range[1])}</span> · 提取时长 <span className="num text-fg-2">{dur(segSec)}</span>
            </>
          ) : (
            <>
              已选 <span className="num text-fg-2">1</span> 个 · 提取时长 <span className="num text-fg-2">{dur(segSec)}</span>
            </>
          )}
        </div>
        <div className="ml-auto">
          <CreditBtn label="创建提取任务" cost={cost} disabled={!picked} onClick={handleCreate} />
        </div>
      </footer>

      <MaterialPickerModal
        open={assetOpen}
        onClose={() => setAssetOpen(false)}
        kind="video"
        title="素材库选择"
        onPick={(list) => {
          setAssetOpen(false)
          if (list[0]) chooseVideo(fromAsset(list[0]), 'asset')
        }}
      />
    </section>
  )
}

/* ================= 状态 2A：视频长度合规（2–30s），回显爆款拆解同款视频卡片 ================= */

function CompliantCard({ picked, onPlay, onReset }: { picked: PickedVideo; onPlay: () => void; onReset: () => void }) {
  const { clip, from } = picked
  return (
    <div className="anim-fade-up flex flex-col items-center justify-center px-6 py-8">
      <div className="flex w-full max-w-160 items-center gap-5 rounded-lg bg-surface-2 p-4">
        <div
          role="button"
          tabIndex={0}
          aria-label={`播放「${clip.name}」`}
          onClick={onPlay}
          onKeyDown={(e: ReactKeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPlay())}
          className="group/t relative aspect-video w-44 shrink-0 cursor-pointer overflow-hidden rounded-sm bg-surface-3 outline-none focus-visible:shadow-[var(--shadow-focus)]"
        >
          {clip.poster ? (
            <img src={clip.poster} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <video src={`${clip.file}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />
          )}
          <span className="num absolute right-1 bottom-1 rounded-xs bg-black/60 px-1 text-[11px] leading-4 text-white">{dur(clip.duration)}</span>
          <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-all duration-200 group-hover/t:bg-black/35 group-hover/t:opacity-100">
            <span className="grid size-9 place-items-center rounded-full bg-[var(--glass)] text-white backdrop-blur-sm">
              <Play size={16} variant="solid" className="translate-x-px" />
            </span>
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold text-fg" title={clip.name}>
            {clip.name}
          </div>
          <div className="mt-2 flex min-w-0 items-center gap-2">
            <Tag tone={from === 'asset' ? 'accent' : 'neutral'}>{from === 'asset' ? '素材库' : '本地上传'}</Tag>
            <span className="num truncate text-[12px] text-fg-3">
              {clip.w}×{clip.h} · {sizeText(clip.sizeMB)}
            </span>
          </div>
          <div className="mt-2 text-[12px] text-fg-3">
            视频时长 <span className="num text-fg-2">{dur(clip.duration)}</span>
          </div>
        </div>
        <Btn v="ghost" s="sm" onClick={onReset} className="shrink-0 self-start">
          <X size={16} />
          移除
        </Btn>
      </div>
      <p className="mt-4 text-[12px] text-fg-3">将提取视频中的人物肢体与关节轨迹，生成可复用的动作参考视频</p>
    </div>
  )
}

/* ================= 状态 2B：视频长度超出（> 30s），回显播放器 + 时间刻度 + 双滑块范围选择器 ================= */

type DragState = {
  mode: 'left' | 'right' | 'move'
  startX: number
  initStart: number
  initEnd: number
}

function TrimmerArea({
  picked,
  range,
  onChangeRange,
  onReset,
}: {
  picked: PickedVideo
  range: [number, number]
  onChangeRange: (r: [number, number]) => void
  onReset: () => void
}) {
  const { clip, from } = picked
  const total = clip.duration
  const [start, end] = range
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playTime, setPlayTime] = useState(0)

  const seekVideo = (sec: number) => {
    const v = videoRef.current
    if (!v) return
    try {
      v.currentTime = Math.max(0, Math.min(total, sec))
    } catch {
      // 忽略未加载完成时的 seek 异常
    }
  }

  return (
    <div className="anim-fade-up flex flex-col items-center px-6 py-6">
      <div className="w-full max-w-180">
        {/* 顶部文件信息行 */}
        <div className="mb-3 flex items-center gap-2.5">
          <span className="truncate text-[14px] font-semibold text-fg" title={clip.name}>
            {clip.name}
          </span>
          <Tag tone={from === 'asset' ? 'accent' : 'neutral'}>{from === 'asset' ? '素材库' : '本地上传'}</Tag>
          <span className="num text-[12px] text-fg-3">原片时长 {dur(total)}</span>
          <span className="ml-auto">
            <Tag tone="warning">单段限 2–30 秒，请拖动滑块截取片段</Tag>
          </span>
        </div>

        {/* 视频播放区域 */}
        <div className="relative overflow-hidden rounded-md bg-bg shadow-[var(--shadow-1)]">
          <video
            ref={videoRef}
            src={clip.file}
            poster={clip.poster}
            controls
            playsInline
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime
              setPlayTime(t)
              if (t > end) {
                e.currentTarget.pause()
                e.currentTarget.currentTime = start
              }
            }}
            className="aspect-video max-h-64 w-full object-contain"
          />
        </div>

        {/* 时间刻度 + 双滑块范围选择器 */}
        <RangeSelector total={total} range={range} onChange={onChangeRange} poster={clip.poster} playTime={playTime} onSeek={seekVideo} className="mt-4" />

        {/* 最下方 [重新选择] 按钮 */}
        <div className="mt-4 flex justify-center">
          <Btn v="secondary" s="sm" onClick={onReset}>
            <RotateCcw size={14} />
            重新选择
          </Btn>
        </div>
      </div>
    </div>
  )
}

/**
 * 时间刻度 + 双滑块范围选择器（最短 MIN_SEC、最长 MAX_SEC）：可拖动中间区间整体平移，或拖动左右滑块调整长度。
 * 百宝箱 · 提取动作工作区与万象画布「提取动作」节点共用。
 */
export function RangeSelector({
  total,
  range,
  onChange,
  poster,
  playTime,
  onSeek,
  className = '',
}: {
  total: number
  range: [number, number]
  onChange: (r: [number, number]) => void
  /** 轨道底纹（模拟视频帧条） */
  poster?: string
  /** 当前播放进度（秒）；缺省时不显示进度指示线 */
  playTime?: number
  /** 拖动滑块时同步跳转视频 */
  onSeek?: (sec: number) => void
  className?: string
}) {
  const [start, end] = range
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current
      const tr = trackRef.current
      if (!d || !tr) return
      const w = tr.clientWidth || 1
      const deltaSec = ((e.clientX - d.startX) / w) * total
      if (d.mode === 'move') {
        const len = d.initEnd - d.initStart
        const ns = Math.round(Math.max(0, Math.min(total - len, d.initStart + deltaSec)))
        const ne = ns + len
        onChange([ns, ne])
        onSeek?.(ns)
      } else if (d.mode === 'left') {
        const minS = Math.max(0, d.initEnd - MAX_SEC)
        const maxS = d.initEnd - MIN_SEC
        const ns = Math.round(Math.max(minS, Math.min(maxS, d.initStart + deltaSec)))
        onChange([ns, d.initEnd])
        onSeek?.(ns)
      } else {
        const minE = d.initStart + MIN_SEC
        const maxE = Math.min(total, d.initStart + MAX_SEC)
        const ne = Math.round(Math.max(minE, Math.min(maxE, d.initEnd + deltaSec)))
        onChange([d.initStart, ne])
        onSeek?.(ne)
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

  const beginDrag = (mode: DragState['mode']) => (e: ReactPointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragRef.current = { mode, startX: e.clientX, initStart: start, initEnd: end }
  }

  const leftPct = (start / total) * 100
  const widthPct = ((end - start) / total) * 100
  const playPct = playTime === undefined ? null : Math.max(0, Math.min(100, (playTime / total) * 100))
  // 生成 6 个主时间刻度与细分刻度
  const majorCount = 5
  const ticks = Array.from({ length: majorCount + 1 }, (_, i) => Math.round((total * i) / majorCount))

  return (
    <div className={`rounded-md bg-surface-2 px-4 pt-3 pb-4 ${className}`}>
      <div className="mb-2 flex items-center justify-between text-[12px]">
        <span className="text-fg-2">
          截取范围：<span className="num font-semibold text-fg">{dur(start)} – {dur(end)}</span>
        </span>
        <span className="text-fg-3">
          已选时长 <span className="num font-semibold text-accent">{Math.round(end - start)}s</span>（支持 2–30s，可拖动区间或两侧滑块）
        </span>
      </div>

      {/* 时间刻度尺 */}
      <div aria-hidden className="mb-1.5 select-none">
        <div className="flex justify-between text-[11px] text-fg-3">
          {ticks.map((t, i) => (
            <span key={i} className="num">
              {dur(t)}
            </span>
          ))}
        </div>
        <div className="mt-1 flex h-2 items-end justify-between px-0.5">
          {Array.from({ length: 21 }, (_, i) => (
            <span key={i} className={`w-px ${i % 4 === 0 ? 'h-2 bg-fg-3/60' : 'h-1 bg-line-2'}`} />
          ))}
        </div>
      </div>

      {/* 双滑块轨道 */}
      <div ref={trackRef} className="relative h-10 select-none overflow-hidden rounded-sm bg-surface-3">
        {/* 轨道底纹：模拟视频帧条 */}
        <div aria-hidden className="absolute inset-0 flex opacity-25">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="flex-1 border-r border-line last:border-r-0">
              {poster && <img src={poster} alt="" className="size-full object-cover" draggable={false} />}
            </div>
          ))}
        </div>

        {/* 左右未选中遮罩 */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 bg-bg/70" style={{ width: `${leftPct}%` }} />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 bg-bg/70" style={{ width: `${Math.max(0, 100 - leftPct - widthPct)}%` }} />

        {/* 当前播放进度指示线 */}
        {playPct !== null && <div aria-hidden className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white/75" style={{ left: `${playPct}%` }} />}

        {/* 选中范围框（中间可整体拖动平移，左右两个滑块调整宽度） */}
        <div
          role="group"
          aria-label="截取片段范围"
          onPointerDown={beginDrag('move')}
          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
          className="absolute inset-y-0 z-20 cursor-grab border-y-2 border-accent bg-accent/15 active:cursor-grabbing"
        >
          {/* 左滑块 */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="起始时间滑块"
            aria-valuemin={0}
            aria-valuemax={end - MIN_SEC}
            aria-valuenow={start}
            onPointerDown={beginDrag('left')}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const step = e.key === 'ArrowRight' ? 1 : -1
              const ns = Math.max(Math.max(0, end - MAX_SEC), Math.min(end - MIN_SEC, start + step))
              onChange([ns, end])
              onSeek?.(ns)
            }}
            className="absolute inset-y-0 left-0 flex w-3.5 cursor-ew-resize items-center justify-center rounded-l-xs bg-accent text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="h-4 w-0.5 rounded-full bg-white/90" />
          </div>

          {/* 右滑块 */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="结束时间滑块"
            aria-valuemin={start + MIN_SEC}
            aria-valuemax={Math.min(total, start + MAX_SEC)}
            aria-valuenow={end}
            onPointerDown={beginDrag('right')}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const step = e.key === 'ArrowRight' ? 1 : -1
              const ne = Math.max(start + MIN_SEC, Math.min(Math.min(total, start + MAX_SEC), end + step))
              onChange([start, ne])
              onSeek?.(ne)
            }}
            className="absolute inset-y-0 right-0 flex w-3.5 cursor-ew-resize items-center justify-center rounded-r-xs bg-accent text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="h-4 w-0.5 rounded-full bg-white/90" />
          </div>
        </div>
      </div>
    </div>
  )
}
