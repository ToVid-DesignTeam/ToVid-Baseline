import { useEffect, useRef, useState } from 'react'
import { Btn, Mic, Modal, ModalBody, ModalFoot, Pause, Play, Square, TitleHead, toast } from '@/aurora-kit'
import { fmtDur, type Content } from '../types'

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
