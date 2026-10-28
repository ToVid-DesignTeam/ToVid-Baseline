import { useEffect, useRef, useState } from 'react'
import { Box, Btn, Icons, IconBtn, CircleAlert, MEDIA, MediaBlank, Modal, ModalBody, ModalFoot, Play, RotateCcw, ScrollText, Tag, TitleHead, WxQueue, toast } from '@/aurora-kit'
import { fmtSec, fmtSpan, type Segment, type Shot, type VideoSource } from '../element/analyze'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'

/** 片段列表：两列网格，片段间以虚线分割（行间横线 + 列间竖线），不再使用卡片容器以节省空间 */
const SEG_GRID = 'grid grid-cols-2'
/** 第 i 个片段（共 n 个）下方是否有横向分割线（非最后一行） */
const hasDividerBelow = (i: number, n: number) => Math.floor(i / 2) < Math.floor((n - 1) / 2)
/** 第 i 个片段（共 n 个）的分区样式 */
const segCell = (i: number, n: number) => {
  const row = Math.floor(i / 2)
  return ['min-w-0 border-dashed border-line-2', i % 2 ? 'border-l pl-5' : 'pr-5', row ? 'border-t pt-4' : '', hasDividerBelow(i, n) ? 'pb-4' : ''].join(' ')
}
/** 片段内分镜卡片：紧凑网格，单卡约 100px 宽 */
const SHOT_GRID = 'grid min-w-0 flex-1 content-start grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2'
/** 骨架片段分组：每组分镜数 */
const SKELETON_GROUPS = [3, 4, 2, 3]

/** 状态 4 · 拆解中（.ew-loading，同元素工坊）：状态文案 + 不定进度条 + 队列提示，下方为视频预览骨架（完成态为视频预览） */
export function ShotLoading() {
  return (
    <div className="ew-loading ew-fade-in">
      <div className="mx-auto flex max-w-[420px] flex-col items-center py-6 text-center" role="status" aria-live="polite">
        <p className="text-[14px] font-semibold text-fg">
          正在智能拆解视频，提取分镜中... <span className="font-normal text-fg-3">约需 1 分钟</span>
        </p>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <div className="ew-indeterminate h-full w-1/3 rounded-full bg-accent" />
        </div>
        <p className="mt-3 flex items-center gap-1 text-[12px] text-fg-3">
          可前往
          <button onClick={() => toast.info('队列管理即将开放')} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
            <WxQueue size={13} />
            【队列管理】
          </button>
          查看进度
        </p>
      </div>
      <div className="skeleton aspect-video w-full rounded-md" aria-hidden />
    </div>
  )
}

/** 分镜骨架：结构同完成态——两列片段卡片（标题行 + 左侧视频 + 右侧分镜卡片） */
export function ShotSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`ew-skeleton ${SEG_GRID} ${className}`} aria-hidden>
      {SKELETON_GROUPS.map((n, g) => (
        <div key={g} className={segCell(g, SKELETON_GROUPS.length)}>
          <div className="mb-3 flex h-7 items-center gap-2">
            <div className="skeleton h-3.5 w-14 rounded-xs" />
            <div className="skeleton h-3 w-16 rounded-xs" />
            <div className="skeleton h-3 w-20 rounded-xs" />
            <div className="skeleton ml-auto h-6 w-28 rounded-sm" />
          </div>
          <div className="flex items-start gap-3">
            <div className="skeleton h-[135px] w-[40%] shrink-0 rounded-md" />
            <div className={SHOT_GRID}>
              {Array.from({ length: n }, (_, i) => (
                <div key={i} className="skeleton h-[46px] rounded-sm" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/** 状态 5 · 拆解完成（.ew-done）：分镜按片段分组；骨架叠在上层 300ms 淡出，分镜网格同时淡入。已选数量在底部操作栏显示 */
export function ShotGrid({ video, segments, sel, onSel }: { video: VideoSource; segments: Segment[]; sel: Set<number>; onSel: (s: Set<number>) => void }) {
  const [ghost, setGhost] = useState(true)
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [script, setScript] = useState<SegRef | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setGhost(false), 300)
    return () => clearTimeout(t)
  }, [])
  const set = (nos: number[], on: boolean) => {
    const x = new Set(sel)
    nos.forEach((n) => (on ? x.add(n) : x.delete(n)))
    onSel(x)
  }
  return (
    <div className="ew-done relative">
      <div className="ew-fade-in">
        <div className={SEG_GRID}>
          {segments.map((g, i) => (
            <SegmentCard key={g.id} className={segCell(i, segments.length)} divided={hasDividerBelow(i, segments.length)} video={video} seg={g} index={i} sel={sel} onSet={set} onPreview={(title) => setPreview(segmentTarget(video, g, title))} onScript={(title) => setScript({ seg: g, title })} />
          ))}
        </div>
      </div>
      {ghost && <ShotSkeleton className="ew-fade-out pointer-events-none absolute inset-x-0 top-0" />}
      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <ScriptModal data={script} sel={sel} onSet={set} onClose={() => setScript(null)} />
    </div>
  )
}

const shotNo = (no: number) => `S${String(no).padStart(2, '0')}`

/** 片段预览目标：本地视频播放原视频对应时间段（#t=start,end），示例视频播放示例片段 */
function segmentTarget(video: VideoSource, seg: Segment, title: string): PreviewTarget {
  return { title, src: video.file ? `${video.file}#t=${seg.start},${seg.end}` : seg.shots[0]?.clip, cover: seg.shots[0]?.frame, meta: [] }
}

/** 片段分区：标题行（片段号 · 名称 · 时间戳 · 全选 / 脚本）+ 左侧视频（约 40%）+ 右侧分镜卡片（约 60%）；悬停分镜时左侧视频循环播放该分镜时间段 */
function SegmentCard({ className, divided, video, seg, index, sel, onSet, onPreview, onScript }: { className: string; divided: boolean; video: VideoSource; seg: Segment; index: number; sel: Set<number>; onSet: (nos: number[], on: boolean) => void; onPreview: (title: string) => void; onScript: (title: string) => void }) {
  const [hover, setHover] = useState<Shot | null>(null)
  const nos = seg.shots.map((s) => s.no)
  const n = nos.filter((x) => sel.has(x)).length
  const all = n === nos.length
  const no = String(index + 1).padStart(2, '0')
  const title = `片段 ${no} · ${seg.name}`
  return (
    <section className={`ew-segment ${className}`} aria-label={`片段 ${index + 1} ${seg.name}`}>
      <header className="mb-3 flex h-7 min-w-0 items-center gap-2">
        <span className="shrink-0 text-[14px] font-semibold text-fg">片段 {no}</span>
        <span className="min-w-0 truncate text-[13px] text-fg-2">{seg.name}</span>
        <span className="num shrink-0 text-[12px] text-fg-3">
          {fmtSec(seg.start)} - {fmtSec(seg.end)}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <Btn v="ghost" s="sm" aria-pressed={all} title={all ? '取消全选本片段分镜' : '全选本片段分镜'} className={`!px-2 ${all ? 'text-accent' : ''}`} onClick={() => onSet(nos, !all)}>
            <Icons.CheckCircle2 size={14} />
            全选
          </Btn>
          <Btn v="ghost" s="sm" title="查看分镜脚本" className="!px-2" onClick={() => onScript(title)}>
            <ScrollText size={14} />
            脚本
          </Btn>
        </div>
      </header>
      <div className="flex items-start gap-3">
        <SegmentThumb video={video} seg={seg} title={title} hover={hover} onPreview={() => onPreview(title)} />
        {/* 可视高度与左侧视频一致（两行半分镜：卡片 46px · 行距 8px = 135px），超出后内部滚动（滚动条全局隐藏）；内边距 2px 避免描边 / 焦点环被裁切，负外边距保持对齐。
            底部滚动裁切边缘受片段外层容器的底部内边距约束 */}
        <div className={`${SHOT_GRID} -m-0.5 max-h-[139px] overflow-y-auto overscroll-contain p-0.5`} role="group" aria-label={`${title} 分镜选择`} onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
          {seg.shots.map((s) => (
            <ShotTag key={s.no} s={s} seg={seg} on={sel.has(s.no)} onToggle={() => onSet([s.no], !sel.has(s.no))} onHover={() => setHover(s)} />
          ))}
        </div>
      </div>
    </section>
  )
}

/** 分镜循环预览：本地视频播放原视频中分镜对应的时间段，示例视频循环播放分镜示例片段的同等时长 */
function ShotLoop({ video, s }: { video: VideoSource; s: Shot }) {
  const ref = useRef<HTMLVideoElement>(null)
  const src = video.file ?? s.clip
  const [from, to] = video.file ? [s.start, s.end] : [0, s.end - s.start]
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const seek = () => {
      v.currentTime = from
      v.play().catch(() => {})
    }
    const tick = () => (v.currentTime >= to || v.currentTime < from - 0.25) && seek()
    if (v.readyState >= 1) seek()
    else v.addEventListener('loadedmetadata', seek, { once: true })
    v.addEventListener('timeupdate', tick)
    v.addEventListener('ended', seek)
    return () => {
      v.removeEventListener('loadedmetadata', seek)
      v.removeEventListener('timeupdate', tick)
      v.removeEventListener('ended', seek)
    }
  }, [src, from, to])
  if (!src) return null
  return <video ref={ref} key={src} src={src} muted playsInline preload="auto" poster={s.frame} className="absolute inset-0 size-full object-cover" />
}

/** 片段视频预览：圆角卡片（宽约 40%、高 135px，与右侧两行半分镜等高），悬停显示播放按钮、点击打开媒体预览；悬停右侧分镜时循环播放该分镜并提示「正在预览 Sxx」 */
function SegmentThumb({ video, seg, title, hover, onPreview }: { video: VideoSource; seg: Segment; title: string; hover: Shot | null; onPreview: () => void }) {
  const cover = (hover?.frame ?? seg.shots[0]?.frame) ?? (seg.start === 0 ? video.thumb : undefined)
  return (
    <button type="button" onClick={onPreview} aria-label={`预览${title}`} className={`group relative h-[135px] w-[40%] shrink-0 overflow-hidden rounded-md bg-surface-3 outline-none transition-shadow duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 ${hover ? 'ring-1 ring-accent' : 'ring-1 ring-line hover:ring-line-2'}`}>
      {cover ? <img src={cover} alt={`${title} 封面`} loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" /> : <MediaBlank size={32} />}
      {hover && <ShotLoop video={video} s={hover} />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
      {hover ? (
        <span className="ew-fade-in absolute top-2 left-2 flex items-center gap-1.5 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm" aria-live="polite">
          <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-accent" />
          正在预览 <span className="num">{shotNo(hover.no)}</span>
        </span>
      ) : (
        <span className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-all duration-200 group-hover:scale-110 group-hover:bg-black/70">
          <Play size={16} className="translate-x-px" />
        </span>
      )}
      <span className="num absolute right-2 bottom-2 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">{fmtSec(hover ? hover.end - hover.start : seg.end - seg.start)}</span>
    </button>
  )
}

/** 分镜卡片（约 100px 宽）：顶部 [分镜号 · 起止时间]，底部极细时间范围条；选中以底色 + 描边表示；点击切换选择，悬停联动左侧预览 */
function ShotTag({ s, seg, on, onToggle, onHover }: { s: Shot; seg: Segment; on: boolean; onToggle: () => void; onHover: () => void }) {
  const range = fmtSpan(s.start, s.end)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={`分镜 ${shotNo(s.no)} ${range}`}
      title={range}
      onClick={onToggle}
      onMouseEnter={onHover}
      onFocus={onHover}
      className={`ew-shot group/shot flex min-w-0 flex-col gap-2 rounded-sm px-2 py-2 text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'bg-accent-soft text-accent ring-1 ring-accent' : 'bg-surface-2 text-fg-2 ring-1 ring-line hover:bg-surface-3 hover:ring-line-2'}`}
    >
      <span className="flex w-full min-w-0 items-baseline justify-between gap-1.5 leading-[18px]">
        <span className={`num shrink-0 text-[13px] font-semibold ${on ? 'text-accent' : 'text-fg'}`}>{shotNo(s.no)}</span>
        <span aria-hidden className="num min-w-0 truncate text-[11px]">
          {fmtSpan(s.start, s.end, '-')}
        </span>
      </span>
      <ShotRange from={s.start - seg.start} to={s.end - seg.start} total={seg.end - seg.start} on={on} />
    </button>
  )
}

/**
 * 分镜时间范围条：整条代表所在片段总时长，分镜所处区间与两侧轨道断开（截断），加粗并变色突出。
 * 例：片段 15 秒、分镜 05 - 10 秒 → 轨道 0–5 细线 | 5–10 粗亮段 | 10–15 细线。
 */
function ShotRange({ from, to, total, on }: { from: number; to: number; total: number; on: boolean }) {
  const t = Math.max(total, 0.001)
  const a = Math.min(Math.max(from / t, 0), 1)
  const b = Math.min(Math.max(to / t, a), 1)
  const track = `h-px basis-0 rounded-full transition-colors duration-200 ${on ? 'bg-accent/30' : 'bg-line-2'}`
  return (
    <span aria-hidden className="mt-0.5 flex h-0.5 w-full items-center gap-0.5">
      {a > 0 && <span className={track} style={{ flexGrow: a }} />}
      <span className={`h-0.5 min-w-1 basis-0 rounded-full transition-colors duration-200 ${on ? 'bg-accent' : 'bg-fg-3 group-hover/shot:bg-fg-2'}`} style={{ flexGrow: b - a }} />
      {b < 1 && <span className={track} style={{ flexGrow: 1 - b }} />}
    </span>
  )
}

type SegRef = { seg: Segment; title: string }

/** 保留关闭动画期间的内容 */
function useLast<T>(data: T | null) {
  const [last, setLast] = useState(data)
  if (data && data !== last) setLast(data)
  return data ?? last
}

const th = 'h-10 border-b border-line bg-surface-2 px-3 text-left text-[12px] font-semibold whitespace-nowrap text-fg-3'
const td = 'border-b border-line px-3 py-3.5 align-top text-[13px] leading-relaxed transition-colors duration-150'

/** 分镜脚本悬浮窗：片段内分镜脚本表格；行首复选框与外部分镜标签共享同一选择状态 */
function ScriptModal({ data, sel, onSet, onClose }: { data: SegRef | null; sel: Set<number>; onSet: (nos: number[], on: boolean) => void; onClose: () => void }) {
  const d = useLast(data)
  if (!d) return null
  const { seg, title } = d
  const nos = seg.shots.map((s) => s.no)
  const n = nos.filter((x) => sel.has(x)).length
  const space = Object.keys(seg.space)
  return (
    // DS 面板尺寸最大 lg（920），脚本表格需要更宽：使用 bare 弹窗 + 自建面板，宽度取媒体弹窗规格（1120，视口不足时收窄）
    <Modal open={!!data} onClose={onClose} variant="bare" label={`${title} 分镜脚本`}>
      <div className="pointer-events-auto flex max-h-full flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-4)]" style={{ width: `min(${MEDIA.w}px, calc(100vw - ${MEDIA.gap * 2}px))` }}>
      <TitleHead title={`${title} · 分镜脚本`} right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody>
        <div className="overflow-hidden rounded-md ring-1 ring-line">
          <table className="w-full border-separate border-spacing-0">
            <thead>
              <tr>
                <th className={`${th} w-11`}>
                  <span className="flex items-center">
                    <Box on={n === nos.length} half={n > 0 && n < nos.length} onClick={() => onSet(nos, n < nos.length)} />
                  </span>
                </th>
                <th className={`${th} w-16`}>镜号</th>
                <th className={`${th} w-[120px]`}>时间轴</th>
                <th className={th}>画面描述</th>
                <th className={th}>口播</th>
                <th className={`${th} w-[150px]`}>骨架</th>
                <th className={`${th} w-[136px]`}>创作空间</th>
              </tr>
            </thead>
            <tbody>
              {seg.shots.map((s) => {
                const on = sel.has(s.no)
                const bg = on ? 'bg-accent-soft' : 'bg-surface group-hover/r:bg-surface-2'
                return (
                  <tr key={s.no} className="group/r cursor-pointer [&:last-child>td]:border-b-0" onClick={() => onSet([s.no], !on)}>
                    <td className={`${td} ${bg}`} onClick={(e) => e.stopPropagation()}>
                      <span className="flex h-[22px] items-center">
                        <Box on={on} onClick={() => onSet([s.no], !on)} />
                      </span>
                    </td>
                    <td className={`${td} ${bg} num font-bold text-accent`}>{shotNo(s.no)}</td>
                    <td className={`${td} ${bg} num whitespace-nowrap text-fg-2`}>
                      {fmtSpan(s.start, s.end)}
                    </td>
                    <td className={`${td} ${bg} text-fg`}>{s.desc}</td>
                    <td className={`${td} ${bg} text-fg`}>「{s.voice}」</td>
                    <td className={`${td} ${bg} text-fg-2`}>
                      <div>运镜：{s.camera}</div>
                      <div>动作：{s.action}</div>
                      <div>节奏：{s.rhythm}</div>
                    </td>
                    <td className={`${td} ${bg}`}>
                      <div className="flex flex-col items-start gap-1.5">
                        {space.length ? space.map((k) => <Tag key={k} tone="accent">{k}：可替换</Tag>) : <span className="text-fg-3">—</span>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </ModalBody>
      <ModalFoot
        note={
          <>
            已选 <span className="num font-bold text-accent">{n}</span> / <span className="num">{nos.length}</span> 个分镜 · 与片段内分镜标签同步
          </>
        }
      >
        <Btn onClick={onClose}>完成</Btn>
      </ModalFoot>
      </div>
    </Modal>
  )
}

/** 失败态（.ew-failed） */
export function ShotError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="ew-failed ew-fade-in flex min-h-[360px] flex-col items-center justify-center text-center" role="alert">
      <span className="grid size-14 place-items-center rounded-full bg-danger/12 text-danger">
        <CircleAlert size={26} />
      </span>
      <p className="mt-4 text-[15px] font-semibold text-fg">拆解失败，请重试</p>
      <p className="mt-1.5 text-[12px] text-fg-3">网络波动或视频解析异常，本次未扣除积分</p>
      <Btn className="mt-5" onClick={onRetry}>
        <RotateCcw size={15} />
        重新拆解
      </Btn>
    </div>
  )
}
