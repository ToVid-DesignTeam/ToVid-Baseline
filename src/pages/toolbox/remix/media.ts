import type { Clip } from '../hd/store'
import { ms } from './plan'

function ready(video: HTMLVideoElement, event: 'loadeddata' | 'seeked', signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const clear = () => {
      clearTimeout(timer)
      video.onloadeddata = video.onseeked = video.onerror = null
      signal?.removeEventListener('abort', fail)
    }
    const fail = () => { clear(); reject(new Error('无法解码视频')) }
    const timer = setTimeout(fail, 15000)
    if (signal?.aborted) return fail()
    signal?.addEventListener('abort', fail)
    video.onerror = fail
    video[`on${event}`] = () => { clear(); resolve() }
  })
}

async function open(file: File, signal?: AbortSignal) {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = URL.createObjectURL(file)
  try {
    await ready(video, 'loadeddata', signal)
    if (!video.videoWidth || !Number.isFinite(video.duration) || ms(video.duration) < 1) throw new Error('视频时长无效')
    return video
  } catch (error) {
    URL.revokeObjectURL(video.src)
    throw error
  }
}

export async function readClip(file: File): Promise<Clip> {
  const video = await open(file)
  const canvas = document.createElement('canvas')
  const w = video.videoWidth
  const h = video.videoHeight
  canvas.width = Math.round(384 * w / Math.max(w, h))
  canvas.height = Math.round(384 * h / Math.max(w, h))
  canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
  return {
    id: crypto.randomUUID(), name: file.name, file: video.src, duration: video.duration,
    poster: canvas.toDataURL('image/jpeg', 0.85), w, h, sizeMB: file.size / 1048576, fps: 0, source: '本地上传',
  }
}

function difference(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let delta = 0
  for (let i = 0; i < a.length; i++) delta += Math.abs(a[i] - b[i])
  return delta / (a.length * 0.75)
}

/** 先稀疏采样找明显镜头切换，再在变化区间内细化切点。未检测到切换时保留完整的一段。 */
export async function analyze(file: File, signal: AbortSignal, progress: (n: number) => void) {
  const video = await open(file, signal)
  try {
    const duration = ms(video.duration)
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 18
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const frame = async (time: number) => {
      if (time > 0) {
        video.currentTime = time / 1000
        await ready(video, 'seeked', signal)
      }
      ctx.drawImage(video, 0, 0, 32, 18)
      return ctx.getImageData(0, 0, 32, 18).data
    }
    const cuts = [0]
    const stride = Math.max(150, Math.floor(duration / 1000))
    let last = await frame(0)
    let baseline = 8
    for (let t = stride; t < duration; t += stride) {
      const next = await frame(t)
      const delta = difference(last, next)
      if (delta > Math.max(32, baseline * 2.4)) {
        let left = t - stride
        let right = t
        while (right - left > 1) {
          const mid = Math.floor((left + right) / 2)
          const sample = await frame(mid)
          if (difference(sample, last) < difference(sample, next)) left = mid
          else right = mid
        }
        if (right - cuts[cuts.length - 1] >= 200 && duration - right >= 200) cuts.push(right)
      } else {
        baseline = baseline * 0.7 + delta * 0.3
      }
      last = next
      progress(Math.round(t / duration * 100))
    }
    cuts.push(duration)
    return cuts.slice(1).map((end, i) => end - cuts[i])
  } finally {
    URL.revokeObjectURL(video.src)
  }
}
