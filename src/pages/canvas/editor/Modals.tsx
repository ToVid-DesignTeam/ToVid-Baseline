import { useEffect, useRef, useState } from 'react'
import { Btn, Check, Drawer, Info, Mic, Modal, ModalBody, ModalFoot, Pause, Play, RotateCcw, Square, TitleHead, X, toast } from '@/aurora-kit'
import { ModelCard } from '@/pages/smart-create/element/Picker'
import { videoModelLabel } from '@/app/videoModels'
import { DURATION_RANGE } from '@/pages/smart-create/free/data'
import { HUMAN_AGES } from '@/components/humanOptions'
import { DEFAULT_NODE_PRESETS, TYPES, fmtDur, normalizePresets, presetsEqual, type Content, type NodePresets } from '../types'
import { modelOpts } from './NodeCard'

type RecState = 'idle' | 'recording' | 'paused'
const BARS = 40

/** 在线录音：实时波形 + 开始 / 暂停 / 停止；无麦克风权限时使用演示波形 */
export function Recorder({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (c: Content) => void }) {
  const [st, setSt] = useState<RecState>('idle')
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.08))
  const [sec, setSec] = useState(0)
  const [demo, setDemo] = useState(false)
  const r = useRef<{ stream?: MediaStream; rec?: MediaRecorder; an?: AnalyserNode; ctx?: AudioContext; chunks: Blob[]; peaks: number[]; raf?: number; st: RecState }>({ chunks: [], peaks: [], st: 'idle' })

  const cleanup = () => {
    const x = r.current
    if (x.raf) cancelAnimationFrame(x.raf)
    x.stream?.getTracks().forEach((t) => t.stop())
    x.ctx?.close()
    r.current = { chunks: [], peaks: [], st: 'idle' }
  }
  useEffect(() => {
    if (!open) {
      cleanup()
      setSt('idle')
      setSec(0)
      setLevels(Array(BARS).fill(0.08))
    }
  }, [open])
  useEffect(() => cleanup, [])

  const loop = () => {
    const x = r.current
    let last = performance.now()
    const buf = x.an ? new Uint8Array(x.an.fftSize) : null
    const tick = (now: number) => {
      if (x.st === 'recording') {
        let v: number
        if (x.an && buf) {
          x.an.getByteTimeDomainData(buf)
          let m = 0
          for (const b of buf) m = Math.max(m, Math.abs(b - 128) / 128)
          v = Math.min(1, 0.08 + m * 1.6)
        } else v = 0.15 + Math.abs(Math.sin(now / 180) * Math.cos(now / 410)) * 0.8 * Math.random()
        if (now - last > 60) {
          last = now
          x.peaks.push(v)
          setLevels((l) => [...l.slice(1), v])
          setSec((s) => s + 0.06)
        }
      }
      x.raf = requestAnimationFrame(tick)
    }
    x.raf = requestAnimationFrame(tick)
  }

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const an = ctx.createAnalyser()
      an.fftSize = 1024
      ctx.createMediaStreamSource(stream).connect(an)
      const rec = new MediaRecorder(stream)
      rec.ondataavailable = (e) => r.current.chunks.push(e.data)
      rec.start()
      r.current = { ...r.current, stream, ctx, an, rec, st: 'recording' }
      setDemo(false)
    } catch {
      r.current.st = 'recording'
      setDemo(true)
    }
    setSt('recording')
    loop()
  }
  const pause = () => {
    const x = r.current
    const next = x.st === 'recording' ? 'paused' : 'recording'
    if (x.rec) next === 'paused' ? x.rec.pause() : x.rec.resume()
    x.st = next
    setSt(next)
  }
  const stop = () => {
    const x = r.current
    const peaks = x.peaks
    const n = 48
    const step = Math.max(1, Math.floor(peaks.length / n))
    const wave = Array.from({ length: n }, (_, i) => Math.max(0.12, ...peaks.slice(i * step, (i + 1) * step), 0.12))
    const finish = (url?: string) => {
      onDone({ kind: 'audio', url, duration: sec, wave, name: `录音 ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}` })
      cleanup()
      onClose()
      toast.success('录音已添加到节点')
    }
    if (x.rec) {
      x.rec.onstop = () => finish(URL.createObjectURL(new Blob(x.chunks, { type: x.rec!.mimeType })))
      x.rec.stop()
    } else finish()
  }

  return (
    <Modal open={open} onClose={onClose} size="sm" label="在线录音" dismissible={st === 'idle'}>
      <TitleHead title="在线录音" />
      <ModalBody>
        <div className="rounded-md bg-surface-2 p-4">
          <div className="flex h-20 items-center gap-[3px]">
            {levels.map((v, i) => (
              <span key={i} className={`flex-1 rounded-full transition-[height] duration-75 ${st === 'recording' ? 'bg-success' : 'bg-fg-3/40'}`} style={{ height: `${v * 100}%` }} />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-[12px]">
            <span className={`flex items-center gap-1.5 ${st === 'recording' ? 'text-danger' : 'text-fg-3'}`}>
              <span className={`size-2 rounded-full ${st === 'recording' ? 'animate-pulse bg-danger' : 'bg-fg-3'}`} />
              {st === 'idle' ? '准备就绪' : st === 'recording' ? '录音中' : '已暂停'}
              {demo && <span className="text-fg-3">· 未获得麦克风权限，使用演示波形</span>}
            </span>
            <span className="num text-[14px] text-fg">{fmtDur(sec)}</span>
          </div>
        </div>
      </ModalBody>
      <ModalFoot>
        {st === 'idle' ? (
          <>
            <Btn v="ghost" onClick={onClose}>取消</Btn>
            <Btn onClick={start}>
              <Mic size={16} />
              开始录音
            </Btn>
          </>
        ) : (
          <>
            <Btn v="secondary" onClick={pause}>
              {st === 'recording' ? <Pause size={16} /> : <Play size={16} />}
              {st === 'recording' ? '暂停' : '继续'}
            </Btn>
            <Btn onClick={stop} disabled={sec < 0.5}>
              <Square size={16} />
              停止并使用
            </Btn>
          </>
        )}
      </ModalFoot>
    </Modal>
  )
}

/* ================= 节点默认参数统一配置抽屉 ================= */
const ratioBox = (r: string, m = 22) => {
  const [w, h] = r.split(':').map(Number)
  const k = w && h ? w / h : 1
  return k >= 1 ? { width: m, height: Math.max(10, Math.round(m / k)) } : { width: Math.max(10, Math.round(m * k)), height: m }
}

/** 抽屉内紧凑分段滑块控制器（适配 2~4 个选项不拥挤折行） */
function PresetSeg({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  const idx = Math.max(0, options.indexOf(value))
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative grid rounded-sm bg-surface p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className=" absolute top-1 bottom-1 left-1 rounded-xs bg-surface-3 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)]"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((opt) => {
        const on = opt === value
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(opt)}
            className={`num relative z-10 flex h-7 items-center justify-center rounded-xs px-1.5 text-[12px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
              on ? 'text-fg' : 'text-fg-3 hover:text-fg-2'
            }`}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}

/** 可视化宽高比选择网格 */
function RatioGrid({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((r) => {
        const on = r === value
        return (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(r)}
            className={`flex h-15 flex-col items-center justify-center gap-1.5 rounded-sm border text-[12px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
              on ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-fg-2 hover:border-line-2 hover:text-fg'
            }`}
          >
            <span aria-hidden className="rounded-xs border-[1.5px] border-dashed border-current" style={ratioBox(r)} />
            <span className="num leading-none">{r}</span>
          </button>
        )
      })}
    </div>
  )
}

const QUICK_DURS = ['5 秒', '10 秒', '15 秒']

export function NodePresetDrawer({
  open,
  value,
  idleMediaCount,
  onClose,
  onSave,
}: {
  open: boolean
  value: NodePresets
  /** 当前画布中尚未生成内容的图片 / 音频 / 视频 / 数字人空节点数量 */
  idleMediaCount: number
  onClose: () => void
  onSave: (next: NodePresets, syncExisting: boolean) => void
}) {
  const [draft, setDraft] = useState<NodePresets>(() => normalizePresets(value))
  const [durInput, setDurInput] = useState(() => String(parseInt(value.video.duration) || 5))
  const [syncExisting, setSyncExisting] = useState(true)
  const [lo, hi] = DURATION_RANGE

  useEffect(() => {
    if (!open) return
    setDraft(normalizePresets(value))
    setDurInput(String(parseInt(value.video.duration) || 5))
    setSyncExisting(true)
  }, [open, value])

  const imgOpts = {
    ratio: TYPES.image.params.find((p) => p.key === 'ratio')?.options ?? ['1:1', '3:4', '4:3', '9:16', '16:9'],
    clarity: TYPES.image.params.find((p) => p.key === 'clarity')?.options ?? ['1K', '2K', '4K'],
  }
  const vidOpts = {
    ratio: TYPES.video.params.find((p) => p.key === 'ratio')?.options ?? ['9:16', '16:9', '1:1'],
    clarity: TYPES.video.params.find((p) => p.key === 'clarity')?.options ?? ['720p', '1080p'],
    models: modelOpts(TYPES.video.models),
  }
  const audOpts = {
    lang: TYPES.audio.params.find((p) => p.key === 'lang')?.options ?? ['中文', '英语', '粤语', '日语'],
    rate: TYPES.audio.params.find((p) => p.key === 'rate')?.options ?? ['16 kHz', '24 kHz', '44.1 kHz', '48 kHz'],
    format: TYPES.audio.params.find((p) => p.key === 'format')?.options ?? ['MP3', 'WAV', 'AAC'],
  }
  const avatarOpts = {
    gender: TYPES.avatar.params.find((p) => p.key === 'gender')?.options ?? ['女', '男'],
    age: TYPES.avatar.params.find((p) => p.key === 'age')?.options ?? [...HUMAN_AGES],
    humanType: TYPES.avatar.params.find((p) => p.key === 'humanType')?.options ?? ['真人', '动漫角色', '动物', '其他'],
  }
  const avatarHasDemographics = ['真人', '动漫角色'].includes(draft.avatar.humanType)

  const durNum = Number(durInput)
  const durInvalid = !durInput || durNum < lo || durNum > hi
  const isDefault = presetsEqual(draft, DEFAULT_NODE_PRESETS)

  const applyPresetTemplate = (p: NodePresets) => {
    setDraft(normalizePresets(p))
    setDurInput(String(parseInt(p.video.duration) || 5))
  }

  const ImageIcon = TYPES.image.icon
  const VideoIcon = TYPES.video.icon
  const AudioIcon = TYPES.audio.icon
  const AvatarIcon = TYPES.avatar.icon

  return (
    <Drawer open={open} onClose={onClose} side="right" label="节点默认参数">
      <header className="flex shrink-0 items-center justify-between gap-4 px-6 pt-6">
        <div className="flex min-w-0 items-center gap-1.5">
          <h3 className="truncate text-[16px] font-bold tracking-[-0.015em] text-fg">节点默认参数</h3>
          <span className="group/info relative inline-flex shrink-0">
            <button
              type="button"
              aria-label="参数预设说明"
              className="grid size-6 place-items-center rounded-full text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg focus-visible:text-fg"
            >
              <Info size={16} />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none invisible absolute top-full right-0 z-30 mt-1.5 w-72 translate-y-1 rounded-md bg-surface-3 px-3 py-2.5 text-[12px] leading-relaxed font-normal text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-all duration-150 group-hover/info:visible group-hover/info:translate-y-0 group-hover/info:opacity-100 group-focus-within/info:visible group-focus-within/info:translate-y-0 group-focus-within/info:opacity-100"
            >
              统一预设画布中新建节点的初始参数，后续添加的图片、视频、音频、数字人节点将自动按此配置初始化；单个节点仍可在节点对话框内独立微调。
            </span>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Btn
            v="ghost"
            s="sm"
            disabled={isDefault}
            onClick={() => applyPresetTemplate(DEFAULT_NODE_PRESETS)}
          >
            <RotateCcw size={16} />
            恢复默认
          </Btn>
          <Btn v="ghost" s="sm" aria-label="关闭" onClick={onClose} className="w-8 !px-0">
            <X size={16} />
          </Btn>
        </div>
      </header>

      <ModalBody className="flex flex-col gap-4">
        {/* 1. 图片节点参数 */}
        <section aria-label="图片节点参数" className="space-y-3.5 rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="grid size-7 place-items-center rounded-xs"
                style={{ background: `color-mix(in srgb, ${TYPES.image.color} 15%, var(--surface))` }}
              >
                <ImageIcon size={16} style={{ color: TYPES.image.color }} />
              </span>
              <h4 className="text-[14px] font-bold text-fg">图片节点</h4>
            </div>
            <span className="num rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-fg-2">
              {draft.image.ratio} · {draft.image.clarity}
            </span>
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">宽高比例</div>
            <RatioGrid
              label="图片宽高比例"
              options={imgOpts.ratio}
              value={draft.image.ratio}
              onChange={(ratio) => setDraft((d) => ({ ...d, image: { ...d.image, ratio } }))}
            />
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">清晰度</div>
            <PresetSeg
              label="图片清晰度"
              options={imgOpts.clarity}
              value={draft.image.clarity}
              onChange={(clarity) => setDraft((d) => ({ ...d, image: { ...d.image, clarity } }))}
            />
          </div>
        </section>

        {/* 2. 视频节点参数 */}
        <section aria-label="视频节点参数" className="space-y-3.5 rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex shrink-0 items-center gap-2">
              <span
                className="grid size-7 place-items-center rounded-xs"
                style={{ background: `color-mix(in srgb, ${TYPES.video.color} 15%, var(--surface))` }}
              >
                <VideoIcon size={16} style={{ color: TYPES.video.color }} />
              </span>
              <h4 className="text-[14px] font-bold text-fg">视频节点</h4>
            </div>
            <span className="num truncate rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-fg-2">
              {videoModelLabel(draft.video.model)} · {draft.video.duration} · {draft.video.ratio} · {draft.video.clarity}
            </span>
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">模型选择</div>
            <div className="[&>div>button]:bg-surface [&>div>button:enabled:hover]:bg-surface-3">
              <ModelCard
                price
                flip
                models={vidOpts.models}
                value={draft.video.model}
                onChange={(m) => setDraft((d) => ({ ...d, video: { ...d.video, model: m.name } }))}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-[12px]">
              <span className="text-fg-2">时长</span>
              <span className="num text-[11px] text-fg-3">支持 {lo}–{hi} 秒整数</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="grid flex-1 grid-cols-3 gap-1.5">
                {QUICK_DURS.map((qd) => {
                  const on = draft.video.duration === qd && !durInvalid
                  return (
                    <button
                      key={qd}
                      type="button"
                      onClick={() => {
                        setDurInput(String(parseInt(qd)))
                        setDraft((d) => ({ ...d, video: { ...d.video, duration: qd } }))
                      }}
                      className={`num h-8 rounded-sm border text-[12px] font-semibold transition-colors ${
                        on
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line bg-surface text-fg-2 hover:border-line-2 hover:text-fg'
                      }`}
                    >
                      {qd}
                    </button>
                  )
                })}
              </div>
              <label
                className={`flex h-8 w-24 shrink-0 items-center rounded-sm border bg-surface px-2.5 text-[12px] transition-colors ${
                  durInvalid ? 'border-danger ring-2 ring-danger/20' : 'border-line focus-within:border-accent'
                }`}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="自定义视频时长秒数"
                  value={durInput}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '').slice(0, 2)
                    setDurInput(raw)
                    const n = Number(raw)
                    if (raw && n >= lo && n <= hi) {
                      setDraft((d) => ({ ...d, video: { ...d.video, duration: `${n} 秒` } }))
                    }
                  }}
                  className="num min-w-0 flex-1 bg-transparent font-semibold text-fg outline-none"
                />
                <span className="ml-1 shrink-0 text-fg-3">秒</span>
              </label>
            </div>
            {durInvalid && (
              <p className="mt-1 text-[11px] text-danger">请输入 {lo}–{hi} 之间的整数秒</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">宽高比例</div>
            <RatioGrid
              label="视频宽高比例"
              options={vidOpts.ratio}
              value={draft.video.ratio}
              onChange={(ratio) => setDraft((d) => ({ ...d, video: { ...d.video, ratio } }))}
            />
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">清晰度</div>
            <PresetSeg
              label="视频清晰度"
              options={vidOpts.clarity}
              value={draft.video.clarity}
              onChange={(clarity) => setDraft((d) => ({ ...d, video: { ...d.video, clarity } }))}
            />
          </div>
        </section>

        {/* 3. 音频节点参数 */}
        <section aria-label="音频节点参数" className="space-y-3.5 rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="grid size-7 place-items-center rounded-xs"
                style={{ background: `color-mix(in srgb, ${TYPES.audio.color} 15%, var(--surface))` }}
              >
                <AudioIcon size={16} style={{ color: TYPES.audio.color }} />
              </span>
              <h4 className="text-[14px] font-bold text-fg">音频节点</h4>
            </div>
            <span className="num rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-fg-2">
              {draft.audio.lang} · {draft.audio.rate} · {draft.audio.format}
            </span>
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">语种</div>
            <PresetSeg
              label="音频语种"
              options={audOpts.lang}
              value={draft.audio.lang}
              onChange={(lang) => setDraft((d) => ({ ...d, audio: { ...d.audio, lang } }))}
            />
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">采样率</div>
            <PresetSeg
              label="音频采样率"
              options={audOpts.rate}
              value={draft.audio.rate}
              onChange={(rate) => setDraft((d) => ({ ...d, audio: { ...d.audio, rate } }))}
            />
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">输出格式</div>
            <PresetSeg
              label="音频输出格式"
              options={audOpts.format}
              value={draft.audio.format}
              onChange={(format) => setDraft((d) => ({ ...d, audio: { ...d.audio, format } }))}
            />
          </div>
        </section>

        {/* 4. 数字人节点参数 */}
        <section aria-label="数字人节点参数" className="space-y-3.5 rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="grid size-7 place-items-center rounded-xs"
                style={{ background: `color-mix(in srgb, ${TYPES.avatar.color} 15%, var(--surface))` }}
              >
                <AvatarIcon size={16} style={{ color: TYPES.avatar.color }} />
              </span>
              <h4 className="text-[14px] font-bold text-fg">数字人节点</h4>
            </div>
            <span className="num rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-fg-2">
              {avatarHasDemographics ? `${draft.avatar.humanType} · ${draft.avatar.gender} · ${draft.avatar.age}` : draft.avatar.humanType}
            </span>
          </div>

          <div>
            <div className="mb-1.5 text-[12px] text-fg-2">类型</div>
            <PresetSeg
              label="数字人类型"
              options={avatarOpts.humanType}
              value={draft.avatar.humanType}
              onChange={(humanType) => setDraft((d) => ({ ...d, avatar: { ...d.avatar, humanType } }))}
            />
          </div>

          {avatarHasDemographics && (
            <>
              <div>
                <div className="mb-1.5 text-[12px] text-fg-2">性别</div>
                <PresetSeg
                  label="数字人性别"
                  options={avatarOpts.gender}
                  value={draft.avatar.gender}
                  onChange={(gender) => setDraft((d) => ({ ...d, avatar: { ...d.avatar, gender } }))}
                />
              </div>

              <div>
                <div className="mb-1.5 text-[12px] text-fg-2">年龄段</div>
                <PresetSeg
                  label="数字人年龄段"
                  options={avatarOpts.age}
                  value={draft.avatar.age}
                  onChange={(age) => setDraft((d) => ({ ...d, avatar: { ...d.avatar, age } }))}
                />
              </div>
            </>
          )}
        </section>
      </ModalBody>

      <ModalFoot
        note={
          idleMediaCount > 0 ? (
            <Check
              on={syncExisting}
              onChange={() => setSyncExisting((v) => !v)}
              label={`同步应用至画布内 ${idleMediaCount} 个待生成节点`}
            />
          ) : (
            '保存后新建节点将自动套用'
          )
        }
      >
        <Btn
          v="primary"
          disabled={durInvalid}
          onClick={() => {
            onSave(draft, idleMediaCount > 0 && syncExisting)
            onClose()
          }}
        >
          保存设置
        </Btn>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
      </ModalFoot>
    </Drawer>
  )
}
