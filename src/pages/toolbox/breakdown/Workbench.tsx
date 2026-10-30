import { useCallback, useEffect, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Btn, CheckIcon, CreditBtn, CloudUpload, Field, FileText, Loader2, Play, RotateCcw, Tag, UploadIcon, WxMaterialLibrary, X, toast } from '@/aurora-kit'
import { spendBeans } from '@/app/beans'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { type Asset } from '@/pages/assets/store'
import { VideoPreview } from '../hd/parts'
import { CLIPS, dur, sizeText, uid, type Clip } from '../hd/store'
import { LIMIT_TEXT, ORIGIN, parseLink, retry, videoFromLink, type Task, type Video } from './store'
import { UploadVideoModal, outOfRange } from './UploadVideoModal'

type Props = {
  tasks: Task[]
  /** 创建任务，返回任务 id */
  onSubmit: (v: Video) => string
  onReport: (t: Task) => void
}

/** 单次拆解消耗影豆 */
const BREAKDOWN_COST = 10

type Phase = { k: 'pick' } | { k: 'ready'; video: Video } | { k: 'task'; id: string }

/**
 * 爆款拆解工作台：选择视频（链接 / 本地上传 / 素材库）→ 待提交确认 → 任务处理中 / 完成。
 * 外框高度固定，状态切换只替换内部内容（淡入），历史区位置不跳动。
 * 任务在后台推进：离开页面再回来，结果出现在下方拆解记录中。
 */
export function Workbench({ tasks, onSubmit, onReport }: Props) {
  const [phase, setPhase] = useState<Phase>({ k: 'pick' })
  const [creating, setCreating] = useState(false)
  const task = phase.k === 'task' ? tasks.find((t) => t.id === phase.id) : undefined

  // 当前任务被删除时回到初始状态
  useEffect(() => {
    if (phase.k === 'task' && !task) setPhase({ k: 'pick' })
  }, [phase, task])

  const create = (v: Video) => {
    if (!spendBeans(BREAKDOWN_COST)) return void toast.warning('影豆余额不足')
    setCreating(true)
    // 模拟提交请求
    setTimeout(() => {
      const id = onSubmit(v)
      setCreating(false)
      setPhase({ k: 'task', id })
    }, 700)
  }

  /** 移除未提交的视频：释放本地文件的临时地址（已提交的任务继续使用） */
  const remove = (v: Video) => {
    if (v.origin === 'local' && v.file?.startsWith('blob:')) URL.revokeObjectURL(v.file)
    setPhase({ k: 'pick' })
  }

  return (
    <section aria-label="爆款拆解工作台" className="relative flex h-110 shrink-0 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      <div key={phase.k} className="anim-fade-up flex min-h-0 flex-1 flex-col">
        {phase.k === 'pick' && <Picker onPick={(video) => setPhase({ k: 'ready', video })} />}
        {phase.k === 'ready' && <Ready video={phase.video} creating={creating} onRemove={() => remove(phase.video)} />}
        {phase.k === 'task' && task && <Progress task={task} onReport={() => onReport(task)} onNew={() => setPhase({ k: 'pick' })} />}
      </div>
      {/* 结算栏：同一键高清工作台，默认状态也常驻（未选择视频时按钮不可用） */}
      {phase.k !== 'task' && (
        <footer className="flex shrink-0 items-center gap-6 border-t border-line bg-surface-2 px-6 py-3 [[data-theme=light]_&]:bg-surface-3">
          <div className="text-[12px] text-fg-3">{phase.k === 'ready' ? '预计 1–3 分钟完成 · 完成后可在下方拆解记录中查看报告' : '请先添加需要拆解的视频'}</div>
          <div className="ml-auto">
            <CreditBtn
              cost={BREAKDOWN_COST}
              disabled={phase.k !== 'ready' || creating}
              onClick={() => phase.k === 'ready' && create(phase.video)}
              label={
                creating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    正在创建
                  </>
                ) : (
                  '创建拆解任务'
                )
              }
            />
          </div>
        </footer>
      )}
    </section>
  )
}

/* ================= 状态 1：选择视频 ================= */

function Picker({ onPick }: { onPick: (v: Video) => void }) {
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')
  const [parsing, setParsing] = useState(false)
  const [over, setOver] = useState(false)
  const [asset, setAsset] = useState(false)
  /** 上传视频弹窗：file 为拖入工作台的文件（打开后直接读取） */
  const [up, setUp] = useState<{ file?: File } | null>(null)
  const closeUp = useCallback(() => setUp(null), [])
  const input = useRef<HTMLInputElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const later = (f: () => void, ms: number) => timers.current.push(setTimeout(f, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  /** 解析链接：未识别到网址 / 非支持平台时在输入框下方提示 */
  const parse = (text = link, quiet = false) => {
    const r = parseLink(text)
    if (!r) return quiet || setErr(text.trim() ? '未识别到视频链接，请粘贴完整的分享链接' : '请粘贴视频链接')
    if (!r.platform) return setErr('暂不支持该平台，请粘贴抖音、快手或小红书的视频链接')
    setErr('')
    setParsing(true)
    const p = r.platform
    later(() => (setParsing(false), onPick(videoFromLink(r.url, p))), 900)
  }
  const change = (v: string) => {
    setLink(v)
    setErr('')
    // 粘贴完整链接后自动解析
    if (parseLink(v)?.platform && !parsing) parse(v, true)
  }
  // Field 不暴露键盘事件：通过 inputRef 监听回车
  useEffect(() => {
    const el = input.current
    if (!el) return
    const key = (e: KeyboardEvent) => e.key === 'Enter' && !parsing && parse(el.value)
    el.addEventListener('keydown', key)
    return () => el.removeEventListener('keydown', key)
  })

  /** 本地上传 / 拖入文件：打开上传视频弹窗填写信息（多个文件时取第一个） */
  const take = (files: FileList | File[] | null) => {
    const list = [...(files ?? [])]
    if (!list[0]) return
    if (list.length > 1) toast.info('一次拆解一个视频，已选取第一个文件')
    setUp({ file: list[0] })
  }
  const fromAsset = (a: Asset) => {
    if (outOfRange(a.duration)) return toast.warning('视频时长需在 5 秒到 10 分钟之间')
    onPick({ id: uid('v'), origin: 'asset', name: a.name, file: a.file ?? CLIPS.flower, poster: a.src, duration: a.duration, sizeMB: a.duration ? a.duration * 0.6 : undefined })
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    take(e.dataTransfer.files)
  }

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center p-6">
      <div
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
        onDrop={drop}
        className="flex w-full max-w-180 flex-col gap-6 px-10 py-8"
      >
        <Field
          layout="inline"
          label="视频链接"
          value={link}
          onChange={change}
          inputRef={input}
          state={parsing ? 'disabled' : err ? 'error' : 'default'}
          error={err}
          placeholder="粘贴抖音/快手/小红书 视频链接"
          suffix={
            <Btn v="secondary" s="sm" disabled={parsing || !link.trim()} onClick={() => parse()} className="shrink-0">
              {parsing && <Loader2 size={16} className="animate-spin" />}
              {parsing ? '解析中' : '解析'}
            </Btn>
          }
        />

        <div className="flex items-center gap-3 text-[12px] text-fg-3">
          <span className="h-px flex-1 bg-line" />
          或上传本地文件 / 选择素材
          <span className="h-px flex-1 bg-line" />
        </div>

        <div className="flex flex-col items-center gap-2 text-center">
          <span className={`mb-1 grid size-12 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>
            <CloudUpload size={22} />
          </span>
          <div className="text-[14px] font-semibold text-fg">{over ? '松开即可添加' : '拖拽文件到此处，或从本地、素材库选择'}</div>
          <div className="text-[12px] text-fg-3">{LIMIT_TEXT}</div>
          <div className="mt-3 flex items-center gap-2">
            <Btn v="secondary" s="sm" onClick={() => setUp({})}>
              <UploadIcon size={16} />
              本地上传
            </Btn>
            <Btn v="secondary" s="sm" onClick={() => setAsset(true)}>
              <WxMaterialLibrary size={16} />
              素材库选择
            </Btn>
          </div>
        </div>
      </div>
      <UploadVideoModal open={!!up} file={up?.file} onClose={closeUp} onDone={(v) => (setUp(null), onPick(v))} />
      <MaterialPickerModal open={asset} onClose={() => setAsset(false)} kind="video" title="素材库选择" onPick={(list) => (setAsset(false), list[0] && fromAsset(list[0]))} />
    </div>
  )
}

/* ================= 状态 2：待提交 ================= */

/** 视频缩略图：有封面用封面，否则取视频首帧；右下角时长；传入 onPlay 时悬浮出现播放按钮。宽度与圆角由 className 指定 */
export function Poster({ video, className, onPlay }: { video: Video; className: string; onPlay?: () => void }) {
  return (
    <div
      onClick={onPlay}
      {...(onPlay && {
        role: 'button',
        tabIndex: 0,
        'aria-label': `播放「${video.name}」`,
        onKeyDown: (e: ReactKeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), e.stopPropagation(), onPlay()),
      })}
      className={`group/t relative aspect-video shrink-0 overflow-hidden bg-surface-3 ${className} ${onPlay ? 'cursor-pointer' : ''}`}
    >
      {video.poster ? (
        <img src={video.poster} alt="" loading="lazy" className="size-full object-cover" />
      ) : video.file ? (
        <video src={`${video.file}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />
      ) : null}
      {video.duration !== undefined && <span className="num absolute right-1 bottom-1 rounded-xs bg-black/60 px-1 text-[11px] leading-4 text-white">{dur(video.duration)}</span>}
      {onPlay && (
        <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-all duration-200 group-hover/t:bg-black/35 group-hover/t:opacity-100">
          <span className="grid size-9 place-items-center rounded-full bg-[var(--glass)] text-white backdrop-blur-sm">
            <Play size={16} variant="solid" className="translate-x-px" />
          </span>
        </span>
      )}
    </div>
  )
}

/** 来源说明：链接显示地址，文件显示大小 */
export const sourceText = (v: Video) => v.url ?? (v.sizeMB !== undefined ? sizeText(v.sizeMB) : '')

function Ready({ video, creating, onRemove }: { video: Video; creating: boolean; onRemove: () => void }) {
  const [playing, setPlaying] = useState(false)
  const clip: Clip = {
    id: video.id,
    name: video.name,
    file: video.file ?? CLIPS.flower,
    poster: video.poster,
    w: 1280,
    h: 720,
    duration: video.duration ?? 15,
    fps: 30,
    sizeMB: video.sizeMB ?? 8,
  }
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
        <div className="flex w-full max-w-160 items-center gap-5 rounded-lg bg-surface-2 p-4">
          <Poster video={video} className="w-44 rounded-sm" onPlay={() => setPlaying(true)} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold text-fg" title={video.name}>
              {video.name}
            </div>
            <div className="mt-2 flex min-w-0 items-center gap-2">
              <Tag tone={ORIGIN[video.origin].tone}>{ORIGIN[video.origin].name}</Tag>
              {video.speech !== undefined && <Tag>{video.speech ? '有口播' : '无口播'}</Tag>}
              <span className="num truncate text-[12px] text-fg-3" title={sourceText(video)}>
                {sourceText(video)}
              </span>
            </div>
            {video.desc && (
              <div className="mt-2 truncate text-[12px] text-fg-2" title={video.desc}>
                {video.desc}
              </div>
            )}
            <div className="mt-2 text-[12px] text-fg-3">
              视频时长 <span className="num text-fg-2">{video.duration !== undefined ? dur(video.duration) : '上传后解析'}</span>
            </div>
          </div>
          <Btn v="ghost" s="sm" onClick={onRemove} disabled={creating} className="shrink-0 self-start">
            <X size={16} />
            移除
          </Btn>
        </div>
        <p className="mt-4 text-[12px] text-fg-3">将解析视频的脚本结构、镜头节奏、口播文案与爆点设计，生成拆解报告</p>
      </div>
      <VideoPreview clip={playing ? clip : null} onClose={() => setPlaying(false)} />
    </>
  )
}

/* ================= 状态 3：任务处理中 / 完成 ================= */

function Progress({ task, onReport, onNew }: { task: Task; onReport: () => void; onNew: () => void }) {
  const v = task.video
  const done = task.status === 'done'
  const failed = task.status === 'failed'
  const pct = Math.floor(task.progress)
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6 text-center">
      <div className="relative">
        <Poster video={v} className="w-56 rounded-md" />
        <span
          className={`absolute -right-3 -bottom-3 grid size-10 place-items-center rounded-full ring-4 ring-surface ${done ? 'bg-success text-white' : failed ? 'bg-danger text-white' : 'bg-accent text-white'}`}
        >
          {done ? <CheckIcon size={20} /> : failed ? <X size={20} /> : <Loader2 size={20} className="animate-spin" />}
        </span>
      </div>
      <div className="mt-6 text-[16px] font-semibold text-fg" aria-live="polite">
        {done ? '拆解完成' : failed ? '拆解失败' : '任务已进入队列，正在拆解中...'}
      </div>
      <div className="mt-2 max-w-140 truncate text-[12px] text-fg-3" title={v.name}>
        {failed ? task.error : v.name}
      </div>
      {!done && !failed && (
        <div className="mt-4 flex w-80 items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="拆解进度">
            <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-linear" style={{ width: `${Math.max(2, pct)}%` }} />
          </div>
          <span className="num w-10 text-right text-[12px] text-fg-2">{task.status === 'queued' ? '排队' : `${pct}%`}</span>
        </div>
      )}
      <div className="mt-6 flex items-center gap-3">
        <Btn v="secondary" onClick={onNew}>
          拆解新视频
        </Btn>
        {done && (
          <Btn onClick={onReport}>
            <FileText size={16} />
            查看报告
          </Btn>
        )}
        {failed && (
          <Btn onClick={() => retry(task.id)}>
            <RotateCcw size={16} />
            重新拆解
          </Btn>
        )}
      </div>
      {!done && !failed && <p className="mt-4 text-[12px] text-fg-3">你可以离开此页面，拆解完成后结果会出现在下方的拆解记录中</p>}
    </div>
  )
}
