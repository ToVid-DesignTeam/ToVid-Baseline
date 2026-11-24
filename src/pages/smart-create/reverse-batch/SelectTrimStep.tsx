import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  Btn,
  CreditBtn,
  Info,
  MediaBlank,
  Modal,
  Play,
  RotateCcw,
  Scissors,
  Tag,
  UploadIcon,
  WxMaterialLibrary,
  WxMyWorks,
  X,
  toast,
  type LucideIcon,
} from '@/aurora-kit'
import { MaterialPickerModal, type PickerFilter } from '@/components/MaterialPicker'
import type { Asset } from '@/pages/assets/store'
import { fmtSec, readLocalVideo, shotsOf, type Segment, type VideoSource } from '../element/analyze'
import { FloatBar } from '../element/Chrome'
import {
  CostRow,
  MODELS,
  ModelCard,
  ResolutionSelect,
  WorkPicker,
  costPerSec,
  type Model,
  type Resolution,
} from '../element/Picker'
import { ReportCard, ReportModal } from '../element/Report'
import { ShotError, ShotGrid, ShotLoading } from '../element/Shots'
import {
  ANALYZE_COST,
  MAX_TRIM_SEC,
  MIN_TRIM_SEC,
  RB_STEP,
  analyzeTrimmedClip,
  defaultTrimRange,
  isVideoAlreadyAnalyzed,
  type RBTrimAnalysis,
} from './data'

type Phase = 'idle' | 'picked' | 'analyzing' | 'done' | 'failed'

const ACCEPT = 'video/mp4,video/quicktime,video/webm'

const FROM_META: Record<VideoSource['from'], { name: string; icon: LucideIcon }> = {
  local: { name: '本地上传', icon: UploadIcon },
  asset: { name: '素材库', icon: WxMaterialLibrary },
  work: { name: '我的作品', icon: WxMyWorks },
}

const ANALYZED_FILTER: PickerFilter = {
  groups: { 拆解状态: ['已拆解', '未拆解'] },
  test: (a, v) => v.includes(a.analyzed ? '已拆解' : '未拆解'),
}

const assetToVideo = (a: Asset): VideoSource => ({
  id: `asset-${a.id}`,
  name: a.name,
  from: 'asset',
  thumb: a.src,
  file: a.file,
  duration: a.duration ?? 18,
  analyzed: !!a.analyzed,
})

/**
 * Step 1：选择爆款 + 视频范围截取（4–15s）+ 单片段多分镜拆解
 * - 选取大于 15s 的视频时显著提示截取 4–15s 片段用于批量逆向生成与拆解
 * - 原视频已拆解过（含素材库已标记拆解或本会话已拆解）时本次不扣影豆（0 豆）
 * - 拆解结果严格仅生成 1 个截取片段（内含多个分镜 S01..S0N），视觉与交互复用元素工坊 ShotGrid
 */
export default function SelectTrimStep({
  step,
  onGo,
  onResult,
}: {
  step: number
  onGo: (i: number) => void
  onResult: (r: RBTrimAnalysis) => void
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [video, setVideo] = useState<VideoSource | null>(null)
  const [trim, setTrim] = useState<[number, number]>([0, 12])
  const [segments, setSegments] = useState<Segment[]>([])
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [model, setModel] = useState<Model>(MODELS[0])
  const [res, setRes] = useState<Resolution>('720P')
  const [pickerFrom, setPickerFrom] = useState<'asset' | 'work' | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewVideoRef = useRef<HTMLVideoElement>(null)
  const runIdRef = useRef(0)

  const split = phase === 'analyzing' || phase === 'done' || phase === 'failed'
  const freeAnalyze = isVideoAlreadyAnalyzed(video)
  const analyzeBeanCost = freeAnalyze ? 0 : ANALYZE_COST

  const handlePickVideo = (v: VideoSource) => {
    const dur = Math.max(4, Math.round(v.duration || 12))
    const normalized = { ...v, duration: dur }
    setVideo(normalized)
    const initRange = defaultTrimRange(dur)
    setTrim(initRange)
    setPhase('picked')
    if (dur > MAX_TRIM_SEC) {
      toast.info(`该视频总长 ${fmtSec(dur)}（大于 15s），已为你默认框选前 15s，可拖动滑块调整截取片段`)
    }
  }

  const handleLocalFiles = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    const v = await readLocalVideo(f)
    if (!v) {
      toast.error('仅支持 MP4、MOV、WebM 格式的视频')
      return
    }
    if (v.duration < MIN_TRIM_SEC) {
      toast.warning(`视频时长不足 ${MIN_TRIM_SEC} 秒，请选择至少 ${MIN_TRIM_SEC} 秒的视频`)
      return
    }
    handlePickVideo(v)
  }

  const startAnalyze = async () => {
    if (!video) return
    const rid = ++runIdRef.current
    setPhase('analyzing')
    try {
      const list = await analyzeTrimmedClip(video, trim[0], trim[1])
      if (rid !== runIdRef.current) return
      setSegments(list)
      setSel(new Set(shotsOf(list).map((s) => s.no)))
      setPhase('done')
      if (freeAnalyze) {
        toast.success('原视频已拆解过，本次免扣影豆并完成截取片段分镜提取')
      } else {
        toast.success('片段拆解完成，请确认参与批量逆向生成的分镜')
      }
    } catch {
      if (rid === runIdRef.current) setPhase('failed')
    }
  }

  const handleReselect = () => {
    runIdRef.current++
    setVideo(null)
    setSegments([])
    setSel(new Set())
    setPhase('idle')
  }

  const handleBackToTrim = () => {
    runIdRef.current++
    setPhase(video ? 'picked' : 'idle')
  }

  const pickModel = (m: Model) => {
    setModel(m)
    if (!(m.res as readonly Resolution[]).includes(res)) {
      setRes(m.def)
      toast.info(`${m.name} 不支持 ${res}，已切换为 ${m.def}`)
    }
  }

  const busy = phase === 'analyzing' || phase === 'failed'
  const costFooter = <CostRow price={costPerSec(model.id, res)} />
  const totalShots = shotsOf(segments).length
  const readyNext = phase === 'done' && sel.size > 0 && segments.length > 0

  const handleNext = () => {
    if (!video || !segments[0]) return
    onResult({
      video,
      trim,
      segment: segments[0],
      sel: new Set(sel),
      model: model.id,
      res,
    })
    onGo(RB_STEP.config)
  }

  return (
    <div
      hidden={step !== RB_STEP.select}
      className="ew-select flex flex-col"
      style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}
    >
      {split ? (
        /* ================= 左右分栏：单片段多分镜拆解结果（参考元素工坊） ================= */
        <div className="ew-fade-in grid flex-1 content-start items-start grid-cols-[minmax(0,1fr)_300px] gap-4">
          <section aria-label="截取片段分镜拆解" className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
            <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
                  <Scissors size={16} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-semibold text-fg">{video?.name}</span>
                    <Tag tone="accent">
                      截取范围 {fmtSec(trim[0])} - {fmtSec(trim[1])}（{trim[1] - trim[0]}s）
                    </Tag>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Btn v="secondary" s="sm" disabled={phase === 'analyzing'} onClick={handleBackToTrim}>
                  <Scissors size={16} />
                  调整截取范围
                </Btn>
                <Btn v="secondary" s="sm" onClick={handleReselect}>
                  <RotateCcw size={16} />
                  重选视频
                </Btn>
              </div>
            </header>

            {phase === 'analyzing' && <ShotLoading />}
            {phase === 'failed' && <ShotError onRetry={startAnalyze} />}
            {phase === 'done' && video && (
              /* 传入仅含 1 个截取片段的 segments，利用全宽单列让单个截取片段及其多分镜完整舒展呈现 */
              <div className="[&_.ew-done_.grid-cols-2]:grid-cols-1 [&_.ew-segment]:pr-0!">
                <ShotGrid video={video} segments={segments} sel={sel} onSel={setSel} />
              </div>
            )}
          </section>

          <aside aria-label="输出设置" className="sticky top-[88px] w-[300px] space-y-4">
            <div className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
              <h3 className="mb-4 text-[14px] font-semibold text-fg">输出设置</h3>
              <div className="mb-4">
                <ModelCard
                  maxRows={5.5}
                  footer={costFooter}
                  value={model.id}
                  onChange={pickModel}
                  disabled={busy}
                />
              </div>
              <div className={busy ? 'opacity-50' : ''}>
                <ResolutionSelect
                  value={res}
                  onChange={setRes}
                  disabled={busy}
                  allowed={model.res}
                  footer={costFooter}
                />
              </div>
            </div>

            <ReportCard ready={phase === 'done'} onOpen={() => setReportOpen(true)} />
          </aside>
        </div>
      ) : (
        /* ================= 居中大框：上传/选择视频 & 视频范围裁剪（图 1 & 图 2） ================= */
        <div className="mx-auto flex w-full max-w-[880px] flex-1 flex-col pt-[4vh]">
          <section
            aria-label="选择爆款视频并截取片段"
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              void handleLocalFiles(e.dataTransfer.files)
            }}
            className={`rounded-lg border-2 border-dashed bg-surface px-8 py-8 transition-colors duration-200 ${
              dragOver ? 'border-accent bg-accent-soft/30' : 'border-line-2'
            }`}
          >
            {video ? (
              /* 状态 2（图 2）：视频预览 + 4–15s 范围裁剪 + 大于 15s 与免扣豆提醒 */
              <div className="anim-fade-up flex flex-col items-center">
                <TrimVideoPreview
                  video={video}
                  trim={trim}
                  videoRef={previewVideoRef}
                  freeAnalyze={freeAnalyze}
                  onClear={handleReselect}
                />

                <div className="mt-5 w-full max-w-[560px]">
                  <TrimRangeBar
                    total={video.duration}
                    value={trim}
                    poster={video.thumb}
                    freeAnalyze={freeAnalyze}
                    onChange={(next) => {
                      setTrim(next)
                      const el = previewVideoRef.current
                      if (el && Number.isFinite(el.duration)) {
                        el.currentTime = Math.min(next[0], Math.max(0, el.duration - 0.1))
                      }
                    }}
                  />
                </div>
              </div>
            ) : (
              /* 状态 1（图 1）：空态拖拽与选择引导 */
              <div className="anim-fade-up flex flex-col items-center py-4 text-center">
                <span
                  className={`grid size-14 place-items-center rounded-full transition-colors duration-200 ${
                    dragOver ? 'bg-accent text-white' : 'bg-surface-2 text-fg-2'
                  }`}
                >
                  <UploadIcon size={24} />
                </span>
                <p className="mt-4 text-[16px] font-semibold text-fg">拖拽视频到这里，或选择视频来源</p>
                <p className="mt-1.5 text-[12px] text-fg-3">
                  支持 MP4 / MOV / WebM，时长至少 {MIN_TRIM_SEC} 秒，超过 {MAX_TRIM_SEC} 秒可截取 {MIN_TRIM_SEC}–{MAX_TRIM_SEC} 秒片段进行批量逆向生成与拆解（原视频拆解过不扣豆），单文件 ≤ 500MB
                </p>
              </div>
            )}

            {/* 三个统一来源按钮（同拓影元素工坊 / 逆向工坊） */}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Btn v="secondary" onClick={() => fileInputRef.current?.click()}>
                <UploadIcon size={16} />
                本地上传
              </Btn>
              <Btn v="secondary" onClick={() => setPickerFrom('asset')}>
                <WxMaterialLibrary size={16} />
                素材库选择
              </Btn>
              <Btn v="secondary" onClick={() => setPickerFrom('work')}>
                <WxMyWorks size={16} />
                我的作品选择
              </Btn>
            </div>

            <div className="my-7 border-t border-dashed border-line-2" />

            {/* 模型与输出分辨率选择（同逆向工坊双列同行居中） */}
            <div className="flex flex-wrap items-center justify-center gap-6">
              <div className="w-[240px] shrink-0">
                <ModelCard compact maxRows={5.5} footer={costFooter} value={model.id} onChange={pickModel} />
              </div>
              <div className="w-[240px] shrink-0">
                <ResolutionSelect
                  compact
                  value={res}
                  onChange={setRes}
                  allowed={model.res}
                  footer={costFooter}
                />
              </div>
            </div>
          </section>

          <div className="mt-7 flex flex-col items-center gap-2">
            <CreditBtn
              label={video && freeAnalyze ? '开始拆解（已拆解免豆）' : '开始拆解'}
              cost={analyzeBeanCost}
              disabled={phase !== 'picked'}
              onClick={startAnalyze}
            />
            {video && freeAnalyze && (
              <span className="text-[12px] text-success">该原视频已拆解过，本次截取拆解不扣除影豆</span>
            )}
          </div>
        </div>
      )}

      {split && (
        <FloatBar
          className="ew-fade-in mt-6"
          step={RB_STEP.select}
          showPrev
          prevLabel="返回选择视频"
          onPrev={handleBackToTrim}
          nextDisabled={!readyNext}
          hint={
            phase !== 'done' ? (
              '正在拆解所截取的视频片段，请稍候...'
            ) : !sel.size ? (
              '请至少勾选 1 个需要逆向生成的分镜'
            ) : (
              <>
                当前截取片段共拆解出 <span className="num font-semibold text-fg">{totalShots}</span> 个分镜，已选{' '}
                <span className="num font-semibold text-accent">{sel.size}</span> 个，确认后进入批量生成
              </>
            )
          }
          onNext={handleNext}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          void handleLocalFiles(e.target.files)
          e.target.value = ''
        }}
      />

      <MaterialPickerModal
        open={pickerFrom === 'asset'}
        onClose={() => setPickerFrom(null)}
        kind="video"
        filter={ANALYZED_FILTER}
        onPick={(list) => {
          if (list[0]) handlePickVideo(assetToVideo(list[0]))
          setPickerFrom(null)
        }}
      />

      <Modal open={pickerFrom === 'work'} onClose={() => setPickerFrom(null)} variant="media" label="从我的作品选择">
        {pickerFrom === 'work' && (
          <WorkPicker
            onClose={() => setPickerFrom(null)}
            onPick={(v) => {
              handlePickVideo(v)
              setPickerFrom(null)
            }}
          />
        )}
      </Modal>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} video={video} />
    </div>
  )
}

/** 已选视频播放器 / 预览视窗（对应图 2 上半部） */
function TrimVideoPreview({
  video,
  trim,
  videoRef,
  freeAnalyze,
  onClear,
}: {
  video: VideoSource
  trim: [number, number]
  videoRef: React.RefObject<HTMLVideoElement | null>
  freeAnalyze: boolean
  onClear: () => void
}) {
  const [playing, setPlaying] = useState(false)
  const srcInfo = FROM_META[video.from]

  useEffect(() => {
    setPlaying(false)
  }, [video.id])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      if (el.currentTime < trim[0] || el.currentTime >= trim[1]) el.currentTime = trim[0]
      void el.play().then(() => setPlaying(true)).catch(() => {})
    } else {
      el.pause()
      setPlaying(false)
    }
  }

  return (
    <div className="flex w-full max-w-[560px] flex-col items-center">
      <div className="relative aspect-video w-full max-w-[380px] overflow-hidden rounded-lg bg-surface-3 shadow-[var(--shadow-2)]">
        {video.file ? (
          <video
            ref={videoRef}
            src={video.file}
            poster={video.thumb}
            playsInline
            controls
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => {
              const el = e.currentTarget
              if (el.currentTime >= trim[1]) {
                el.pause()
                el.currentTime = trim[0]
                setPlaying(false)
              }
            }}
            className="size-full object-cover"
          />
        ) : video.thumb ? (
          <div onClick={togglePlay} className="group relative size-full cursor-pointer">
            <img src={video.thumb} alt={video.name} className="size-full object-cover" />
            <span className="absolute inset-0 grid place-items-center bg-black/25 transition-colors group-hover:bg-black/35">
              <span className="grid size-11 place-items-center rounded-full bg-[var(--glass)] text-white backdrop-blur-md">
                <Play size={16} variant="solid" />
              </span>
            </span>
            <span className="num absolute right-2.5 bottom-2.5 rounded-xs bg-black/65 px-2 py-0.5 text-[11px] text-white">
              总长 {fmtSec(video.duration)}
            </span>
          </div>
        ) : (
          <MediaBlank size={40} />
        )}
        {playing && !video.file && null}
      </div>

      <div className="mt-3 flex max-w-full items-center gap-2">
        <span className="truncate text-[15px] font-semibold text-fg">{video.name}</span>
        <Tag>{srcInfo.name}</Tag>
        {freeAnalyze && <Tag tone="accent">已拆解 · 免扣豆</Tag>}
        <button
          type="button"
          onClick={onClear}
          aria-label="移除所选视频"
          title="移除所选视频"
          className="grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}

type DragMode = 'move' | 'left' | 'right'

/** 视频范围截取双滑块组件（样式与交互对齐百宝箱「动作复刻」截取器） */
function TrimRangeBar({
  total: rawTotal,
  value,
  poster,
  freeAnalyze,
  onChange,
}: {
  total: number
  value: [number, number]
  poster?: string
  freeAnalyze: boolean
  onChange: (next: [number, number]) => void
}) {
  const total = Math.max(1, rawTotal)
  const minLen = Math.min(MIN_TRIM_SEC, total)
  const maxLen = Math.min(MAX_TRIM_SEC, total)
  const [start, end] = value
  const selectedLen = Math.max(1, end - start)
  const over15 = total > MAX_TRIM_SEC

  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ mode: DragMode; startX: number; s0: number; e0: number } | null>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current
      const tr = trackRef.current
      if (!d || !tr) return
      const w = tr.clientWidth || 1
      const delta = ((e.clientX - d.startX) / w) * total
      if (d.mode === 'move') {
        const len = d.e0 - d.s0
        const ns = Math.round(Math.max(0, Math.min(total - len, d.s0 + delta)))
        onChange([ns, ns + len])
      } else if (d.mode === 'left') {
        const lo = Math.max(0, d.e0 - maxLen)
        const hi = d.e0 - minLen
        const ns = Math.round(Math.max(lo, Math.min(hi, d.s0 + delta)))
        onChange([ns, d.e0])
      } else {
        const lo = d.s0 + minLen
        const hi = Math.min(total, d.s0 + maxLen)
        const ne = Math.round(Math.max(lo, Math.min(hi, d.e0 + delta)))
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

  const beginDrag = (mode: DragMode) => (e: ReactPointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragRef.current = { mode, startX: e.clientX, s0: start, e0: end }
  }

  const leftPct = (start / total) * 100
  const widthPct = ((end - start) / total) * 100

  return (
    <div className="space-y-2.5">
      {/* 大于 15s 时的显著提醒条 */}
      {over15 && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md bg-accent-soft px-3.5 py-2.5 text-left text-[12px] leading-relaxed text-fg"
        >
          <Info size={16} className="mt-0.5 shrink-0 text-accent" />
          <span>
            当前视频时长大于 <span className="num font-semibold text-accent">15s</span>（总长{' '}
            <span className="num font-semibold">{fmtSec(total)}</span>），请截取{' '}
            <span className="num font-semibold">4–15s</span> 片段进行批量逆向生成与拆解
            {freeAnalyze ? '（原视频拆解过，本次不扣豆）' : '（原视频若已拆解过则不扣豆）'}。
          </span>
        </div>
      )}

      <div className="rounded-md bg-surface-2 px-4 pt-3 pb-3.5 text-left">
        <div className="mb-2.5 flex items-center justify-between text-[12px]">
          <span className="text-fg-2">
            截取范围{' '}
            <span className="num font-semibold text-fg">
              {fmtSec(start)} – {fmtSec(end)}
            </span>
          </span>
          <span className="num font-semibold text-accent">已选 {selectedLen} 秒</span>
        </div>

        {/* 双滑块轨道 */}
        <div ref={trackRef} className="relative h-9 select-none overflow-hidden rounded-sm bg-surface-3">
          <div aria-hidden className="absolute inset-0 flex opacity-25">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="flex-1 border-r border-line last:border-r-0">
                {poster && <img src={poster} alt="" className="size-full object-cover" draggable={false} />}
              </div>
            ))}
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 bg-bg/70"
            style={{ width: `${leftPct}%` }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 bg-bg/70"
            style={{ width: `${Math.max(0, 100 - leftPct - widthPct)}%` }}
          />

          <div
            role="group"
            aria-label="截取片段选区"
            onPointerDown={beginDrag('move')}
            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
            className="absolute inset-y-0 z-20 cursor-grab border-y-2 border-accent bg-accent/18 active:cursor-grabbing"
          >
            <div
              role="slider"
              tabIndex={0}
              aria-label="截取起点滑块"
              aria-valuemin={0}
              aria-valuemax={end - minLen}
              aria-valuenow={start}
              onPointerDown={beginDrag('left')}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                e.preventDefault()
                const delta = e.key === 'ArrowRight' ? 1 : -1
                const ns = Math.max(Math.max(0, end - maxLen), Math.min(end - minLen, start + delta))
                onChange([ns, end])
              }}
              className="absolute inset-y-0 left-0 flex w-3 cursor-ew-resize items-center justify-center rounded-l-xs bg-accent text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="h-3.5 w-0.5 rounded-full bg-white/90" />
            </div>

            <div
              role="slider"
              tabIndex={0}
              aria-label="截取终点滑块"
              aria-valuemin={start + minLen}
              aria-valuemax={Math.min(total, start + maxLen)}
              aria-valuenow={end}
              onPointerDown={beginDrag('right')}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                e.preventDefault()
                const delta = e.key === 'ArrowRight' ? 1 : -1
                const ne = Math.max(start + minLen, Math.min(Math.min(total, start + maxLen), end + delta))
                onChange([start, ne])
              }}
              className="absolute inset-y-0 right-0 flex w-3 cursor-ew-resize items-center justify-center rounded-r-xs bg-accent text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="h-3.5 w-0.5 rounded-full bg-white/90" />
            </div>
          </div>
        </div>

        <p className="mt-2 text-[12px] text-fg-3">
          拖动选区或两端滑块，可截取 {MIN_TRIM_SEC}–{MAX_TRIM_SEC} 秒片段进行批量逆向生成与拆解（原视频拆解过，不扣豆）
        </p>
      </div>
    </div>
  )
}
