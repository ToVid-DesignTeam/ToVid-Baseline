import { useCallback, useEffect, useRef, useState } from 'react'

/* ================= 在线录音 · 麦克风采集与试听播放 ================= */

/** 麦克风不可用原因：未授权 / 无设备 / 被占用 / 浏览器不支持（含非安全上下文） */
export type MicError = 'denied' | 'nodevice' | 'busy' | 'unsupported'

const MIMES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm']

/**
 * 麦克风会话：open 申请权限并持有音频流（倒计时期间不录制）→ start 开始录制与拾音分析 → stop 得到录音文件 / release 丢弃。
 * demo 为演示模式（无法使用麦克风的环境）：不采集声音，拾音电平为模拟值。
 */
export class Mic {
  demo = false
  private stream?: MediaStream
  private ctx?: AudioContext
  private an?: AnalyserNode
  private rec?: MediaRecorder
  private chunks: Blob[] = []
  private freq = new Uint8Array(256)
  private time = new Uint8Array(512)

  async open(): Promise<MicError | null> {
    if (this.demo || this.stream) return null
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return 'unsupported'
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      return null
    } catch (e) {
      const n = (e as DOMException).name
      return n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nodevice' : n === 'NotReadableError' || n === 'AbortError' ? 'busy' : 'denied'
    }
  }

  start() {
    if (this.demo || !this.stream) return
    const ctx = new AudioContext()
    const an = ctx.createAnalyser()
    an.fftSize = 512
    an.smoothingTimeConstant = 0.7
    ctx.createMediaStreamSource(this.stream).connect(an)
    this.ctx = ctx
    this.an = an
    const mime = MIMES.find((m) => MediaRecorder.isTypeSupported(m))
    const rec = new MediaRecorder(this.stream, mime ? { mimeType: mime } : undefined)
    this.chunks = []
    rec.ondataavailable = (e) => void (e.data.size && this.chunks.push(e.data))
    rec.start(250)
    this.rec = rec
  }

  /** 当前音量（0–1）；t 为录制秒数，演示模式按时间模拟说话起伏 */
  level(t: number) {
    if (!this.an) return this.demo ? Math.max(0, 0.45 + 0.4 * Math.sin(t * 7.3) * Math.sin(t * 1.9)) : 0
    this.an.getByteTimeDomainData(this.time)
    let sum = 0
    for (const v of this.time) sum += ((v - 128) / 128) ** 2
    return Math.min(1, Math.sqrt(sum / this.time.length) * 5)
  }

  /** 拾音波形：n 根柱，取人声频段，左右对称（低频在中间） */
  bands(n: number, t: number) {
    const half = Math.ceil(n / 2)
    const vals: number[] = []
    if (this.an) {
      this.an.getByteFrequencyData(this.freq)
      const span = Math.floor(this.freq.length * 0.45)
      for (let i = 0; i < half; i++) vals.push(this.freq[Math.floor((i / half) * span)] / 255)
    } else {
      const lv = this.level(t)
      for (let i = 0; i < half; i++) vals.push(lv * (0.55 + 0.45 * Math.abs(Math.sin(t * 11 + i * 1.3))) * (1 - i / half / 1.6))
    }
    return [...vals.slice(0, n - half).reverse(), ...vals]
  }

  /** 结束录制：返回录音文件（演示模式为空） */
  stop() {
    const rec = this.rec
    if (!rec || rec.state === 'inactive') return Promise.resolve(null)
    return new Promise<{ file: string; ext: string } | null>((done) => {
      rec.onstop = () => {
        const type = rec.mimeType || 'audio/webm'
        done(this.chunks.length ? { file: URL.createObjectURL(new Blob(this.chunks, { type })), ext: type.includes('mp4') ? 'm4a' : 'webm' } : null)
      }
      rec.stop()
    })
  }

  /** 释放麦克风：停止录制（丢弃数据）、关闭音频流与分析器 */
  release() {
    if (this.rec && this.rec.state !== 'inactive') {
      this.rec.onstop = null
      this.rec.stop()
    }
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close()
    this.rec = this.stream = this.ctx = this.an = undefined
    this.chunks = []
  }
}

/** 把录制过程中的音量采样压缩为 n 根波形柱，并归一化 */
export function shrink(samples: number[], n = 56) {
  if (!samples.length) return Array.from({ length: n }, () => 0.2)
  const out = Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i / n) * samples.length)
    const b = Math.max(a + 1, Math.floor(((i + 1) / n) * samples.length))
    let m = 0
    for (let j = a; j < b; j++) m = Math.max(m, samples[j] ?? 0)
    return m
  })
  const top = Math.max(...out, 0.01)
  return out.map((v) => Math.max(0.12, v / top))
}

export type Track = { id: string; file?: string; duration: number }
export type Player = ReturnType<typeof usePlayer>

/**
 * 页面级单实例试听播放器（工作台与历史记录共用，同一时间只播放一条）。
 * 有文件时用 audio 元素播放；演示数据无文件时按时长模拟播放进度。
 */
export function usePlayer() {
  const [st, setSt] = useState<{ id: string | null; t: number; on: boolean }>({ id: null, t: 0, on: false })
  const cur = useRef<{ track: Track; on: boolean; from: number; at: number } | null>(null)
  const el = useRef<HTMLAudioElement | null>(null)
  const raf = useRef(0)

  const pos = () => {
    const c = cur.current
    if (!c) return 0
    if (c.track.file && el.current) return el.current.currentTime
    return c.on ? c.from + (performance.now() - c.at) / 1000 : c.from
  }

  /** 播放结束：回到开头，保留当前曲目 */
  const end = useCallback(() => {
    cancelAnimationFrame(raf.current)
    const c = cur.current
    if (!c) return
    c.on = false
    c.from = 0
    if (el.current) {
      el.current.pause()
      el.current.currentTime = 0
    }
    setSt({ id: c.track.id, t: 0, on: false })
  }, [])

  const loop = useCallback(() => {
    const c = cur.current
    if (!c?.on) return
    const t = pos()
    if (!c.track.file && t >= c.track.duration) return end()
    setSt({ id: c.track.id, t: Math.min(t, c.track.duration), on: true })
    raf.current = requestAnimationFrame(loop)
  }, [end])

  const load = (track: Track) => {
    if (cur.current?.track.id === track.id) return cur.current
    cancelAnimationFrame(raf.current)
    el.current?.pause()
    cur.current = { track, on: false, from: 0, at: 0 }
    if (track.file) {
      const a = (el.current ??= new Audio())
      a.src = track.file
      a.onended = end
    }
    return cur.current
  }

  const play = (track: Track) => {
    const c = load(track)
    c.on = true
    c.at = performance.now()
    if (track.file) void el.current?.play().catch(end)
    raf.current = requestAnimationFrame(loop)
  }

  const pause = () => {
    const c = cur.current
    if (!c) return
    c.from = pos()
    c.on = false
    el.current?.pause()
    cancelAnimationFrame(raf.current)
    setSt({ id: c.track.id, t: c.from, on: false })
  }

  const seek = (track: Track, frac: number) => {
    const c = load(track)
    const t = Math.max(0, Math.min(1, frac)) * track.duration
    c.from = t
    c.at = performance.now()
    if (track.file && el.current) el.current.currentTime = t
    setSt({ id: track.id, t, on: c.on })
  }

  /** 停止并清空当前曲目（如删除记录、保存或重新录制） */
  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current)
    el.current?.pause()
    cur.current = null
    setSt({ id: null, t: 0, on: false })
  }, [])

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      el.current?.pause()
    },
    [],
  )

  return {
    id: st.id,
    /** 播放 / 暂停指定曲目 */
    toggle: (track: Track) => (st.on && st.id === track.id ? pause() : play(track)),
    seek,
    stop,
    /** 某曲目的当前进度（非当前曲目为 0） */
    timeOf: (id: string) => (st.id === id ? st.t : 0),
    isOn: (id: string) => st.on && st.id === id,
  }
}
