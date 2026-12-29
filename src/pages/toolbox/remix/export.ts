import type { Clip } from '../hd/store'
import { version, type Plan } from './plan'

// 与作品下载一样使用浏览器实时编码。每次仅处理一个版本，片段结束由 ended 事件决定。
async function render(clips: Clip[], audio: AudioContext, signal: AbortSignal) {
  const canvas = document.createElement('canvas')
  canvas.width = clips[0].w
  canvas.height = clips[0].h
  const ctx = canvas.getContext('2d', { alpha: false })!
  const stream = canvas.captureStream(30)
  const dest = audio.createMediaStreamDestination()
  stream.addTrack(dest.stream.getAudioTracks()[0])
  const mimeType = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type))
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6000000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
  const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve() })
  const video = document.createElement('video')
  video.playsInline = true
  const source = audio.createMediaElementSource(video)
  source.connect(dest)
  let raf = 0
  const paint = () => {
    if (video.readyState >= 2) {
      const ratio = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight)
      const w = video.videoWidth * ratio
      const h = video.videoHeight * ratio
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
    }
    raf = requestAnimationFrame(paint)
  }
  try {
    paint()
    for (const clip of clips) {
      signal.throwIfAborted()
      video.src = clip.file
      await new Promise<void>((resolve, reject) => {
        const fail = () => reject(new Error('视频编码失败'))
        signal.addEventListener('abort', fail, { once: true })
        video.onerror = recorder.onerror = fail
        video.onplaying = () => {
          if (recorder.state === 'inactive') recorder.start(500)
          else if (recorder.state === 'paused') recorder.resume()
        }
        video.onended = () => {
          signal.removeEventListener('abort', fail)
          if (recorder.state === 'recording') recorder.pause()
          resolve()
        }
        video.play().catch(fail)
      })
    }
    recorder.stop()
    await stopped
    signal.throwIfAborted()
    if (!chunks.length) throw new Error('视频编码失败')
    return new Blob(chunks, { type: recorder.mimeType })
  } finally {
    cancelAnimationFrame(raf)
    video.pause()
    video.removeAttribute('src')
    video.load()
    if (recorder.state !== 'inactive') recorder.stop()
    source.disconnect()
    stream.getTracks().forEach((t) => t.stop())
  }
}

export async function download(plan: Plan, indexes: bigint[] | 'all', signal: AbortSignal, progress: (n: bigint) => void) {
  const audio = new AudioContext()
  try {
    await audio.resume()
    const end = indexes === 'all' ? plan.total : BigInt(indexes.length)
    for (let i = 0n; i < end; i++) {
      signal.throwIfAborted()
      progress(i)
      const n = indexes === 'all' ? i : indexes[Number(i)]
      const blob = await render(version(plan, n).flat(), audio, signal)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.download = `智能混剪-${n + 1n}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`
      a.href = url
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
  } finally {
    void audio.close()
  }
}
