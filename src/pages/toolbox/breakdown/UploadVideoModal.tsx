import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { Btn, Check, CloudUpload, Field, Loader2, Modal, ModalBody, ModalFoot, RotateCcw, TitleHead, WxDelete } from '@/aurora-kit'
import { dur, sizeText, uid } from '../hd/store'
import { LIMIT, LIMIT_TEXT, type Video } from './store'

const extOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''
export const outOfRange = (s?: number) => s !== undefined && (s < LIMIT.minSec || s > LIMIT.maxSec)

/** 读取本地视频时长；浏览器无法解码（如部分 AVI）时返回 undefined，由服务端解析 */
function probe(url: string) {
  return new Promise<number | undefined>((done) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : undefined)
    v.onerror = () => done(undefined)
    v.src = url
  })
}

type Picked = { name: string; url: string; sizeMB: number; duration?: number }

/** 校验格式 / 大小 / 时长，通过后返回本地临时地址与元数据；不通过返回原因 */
async function readVideo(f: File): Promise<Picked | { error: string }> {
  if (!LIMIT.exts.includes(extOf(f.name))) return { error: '仅支持 MP4、MOV、AVI 格式的视频' }
  const sizeMB = f.size / 1048576
  if (sizeMB > LIMIT.maxMB) return { error: `「${f.name}」超过 ${LIMIT.maxMB}MB，请压缩后重新上传` }
  const url = URL.createObjectURL(f)
  const duration = await probe(url)
  if (outOfRange(duration)) {
    URL.revokeObjectURL(url)
    return { error: '视频时长需在 5 秒到 10 分钟之间' }
  }
  return { name: f.name, url, sizeMB, duration }
}

const ACCEPT = '.mp4,.mov,.avi,video/mp4,video/quicktime,video/x-msvideo'

/**
 * 上传视频弹窗（爆款拆解 · 本地上传）：视频名称（必填）/ 视频描述（选填）/ 有无口播（单选，默认无口播）/ 视频上传框。
 * file：从工作台拖入的文件，打开后直接读取；选择文件时若名称为空，自动以文件名（去扩展名）填充。
 */
export function UploadVideoModal({ open, file, onClose, onDone }: { open: boolean; file?: File; onClose: () => void; onDone: (v: Video) => void }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [speech, setSpeech] = useState(false)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [err, setErr] = useState('')
  const [reading, setReading] = useState(false)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const live = useRef(picked)
  live.current = picked
  const nameRef = useRef(name)
  nameRef.current = name
  const seq = useRef(0)

  const load = useCallback(async (f: File) => {
    const n = ++seq.current
    setErr('')
    setReading(true)
    const r = await readVideo(f)
    // 读取期间又选择了其他文件 / 弹窗已关闭：丢弃本次结果
    if (n !== seq.current) return 'url' in r && URL.revokeObjectURL(r.url)
    setReading(false)
    if ('error' in r) return setErr(r.error)
    if (live.current) URL.revokeObjectURL(live.current.url)
    setPicked(r)
    if (!nameRef.current.trim()) setName(r.name.replace(/\.[^.]+$/, '').slice(0, 40))
  }, [])

  // 每次打开都是新的表单；带入拖入的文件
  useEffect(() => {
    if (!open) return
    seq.current++
    setName('')
    setDesc('')
    setSpeech(false)
    setPicked(null)
    setErr('')
    setReading(false)
    setOver(false)
    if (file) void load(file)
  }, [open, file, load])

  const take = (files: FileList | File[] | null) => {
    const f = [...(files ?? [])][0]
    if (f) void load(f)
  }
  const drag = {
    onDragOver: (e: DragEvent) => (e.preventDefault(), setOver(true)),
    onDragLeave: (e: DragEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false),
    onDrop: (e: DragEvent) => (e.preventDefault(), setOver(false), take(e.dataTransfer.files)),
  }
  const pick = () => input.current?.click()
  const removeFile = () => {
    if (picked) URL.revokeObjectURL(picked.url)
    setPicked(null)
  }
  // 保持引用稳定：Modal 会在 onClose 变化时重新聚焦面板
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const close = useCallback(() => {
    seq.current++
    if (live.current) URL.revokeObjectURL(live.current.url)
    closeRef.current()
  }, [])

  const n = name.trim()
  const ok = !!n && !!picked && !reading
  const confirm = () => {
    if (!picked || !n) return
    onDone({ id: uid('v'), origin: 'local', name: n, desc: desc.trim() || undefined, speech, file: picked.url, duration: picked.duration, sizeMB: picked.sizeMB })
  }

  return (
    <Modal open={open} onClose={close} width={600} label="上传视频">
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => (take(e.target.files), (e.target.value = ''))} />
      <TitleHead title="上传视频" />
      <ModalBody className="flex flex-col gap-3">
        <Field label="视频名称" required value={name} onChange={setName} max={40} placeholder="请输入视频名称" />
        <Field kind="textarea" label="视频描述" value={desc} onChange={setDesc} max={200} rows={3} placeholder="选填，补充视频的内容、卖点或拆解关注点" />
        {/* 单选行：与内嵌标签输入框同一框体样式 */}
        <div role="radiogroup" aria-label="有无口播" className="flex h-10 items-center rounded-sm border border-line-2 bg-surface-2 text-[14px]">
          <span className="shrink-0 pl-3 whitespace-nowrap text-fg-3">
            有无口播<span className="ml-0.5 text-danger">*</span>
          </span>
          <span className="ml-3 h-5 w-px shrink-0 bg-fg-3/30" />
          <div className="flex items-center gap-6 pl-2.5">
            {([true, false] as const).map((v) => (
              <Check key={String(v)} radio label={v ? '有口播' : '无口播'} on={speech === v} onChange={() => setSpeech(v)} />
            ))}
          </div>
        </div>

        {picked ? (
          <div {...drag} className={`flex items-center gap-3 rounded-md border p-3 transition-colors ${over ? 'border-accent bg-accent-soft' : 'border-line bg-surface-2'}`}>
            <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-sm bg-surface-3">
              <video src={`${picked.url}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />
              {picked.duration !== undefined && <span className="num absolute right-1 bottom-1 rounded-xs bg-black/60 px-1 text-[11px] leading-4 text-white">{dur(picked.duration)}</span>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium text-fg" title={picked.name}>
                {picked.name}
              </div>
              <div className="num mt-1 text-[12px] text-fg-3">
                {sizeText(picked.sizeMB)} · {picked.duration !== undefined ? dur(picked.duration) : '时长上传后解析'}
              </div>
              {err && <div role="alert" className="mt-1 text-[12px] text-danger">{err}</div>}
            </div>
            <Btn v="ghost" s="sm" onClick={pick} disabled={reading} className="shrink-0">
              {reading ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
              重新选择
            </Btn>
            <button onClick={removeFile} disabled={reading} aria-label="移除视频" title="移除视频" className="grid size-8 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-danger/15 hover:text-danger disabled:pointer-events-none disabled:opacity-50">
              <WxDelete size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={pick}
            disabled={reading}
            {...drag}
            className={`flex h-44 flex-col items-center justify-center gap-3 rounded-md border border-dashed px-6 text-center transition-all duration-200 outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20 ${over ? 'border-accent bg-accent-soft' : err ? 'border-danger/60 bg-danger/5' : 'border-fg-3/40 bg-surface-2 hover:border-accent/70 hover:bg-surface-3/60'}`}
          >
            <span className={`grid size-11 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
              {reading ? <Loader2 size={22} className="animate-spin" /> : <CloudUpload size={22} />}
            </span>
            <span>
              <span className="block text-[14px] font-semibold text-fg">
                {reading ? '正在读取视频…' : over ? '松开即可上传' : (
                  <>
                    拖拽视频到此处，或 <span className="text-accent">点击上传</span>
                  </>
                )}
              </span>
              <span className={`mt-1.5 block text-[12px] ${err ? 'text-danger' : 'text-fg-3'}`} role={err ? 'alert' : undefined}>
                {err || LIMIT_TEXT}
              </span>
            </span>
          </button>
        )}
      </ModalBody>
      <ModalFoot note={!picked ? '请上传视频' : !n ? <span className="text-danger">请填写视频名称</span> : undefined}>
        <Btn v="ghost" onClick={close}>
          取消
        </Btn>
        <Btn disabled={!ok} onClick={confirm}>
          确定
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
