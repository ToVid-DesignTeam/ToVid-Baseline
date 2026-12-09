import { toast } from '@/aurora-kit'
import logoOnDark from '@/assets/logo/logo-on-dark.png'

/**
 * 作品视频片源（演示）：仅使用允许跨域读取的公开视频，
 * 这样预览与下载使用同一片源，下载时才能把水印逐帧写入画面。
 */
const WORK_VIDEOS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
]
export const workVideoOf = (w: { id: string }) => WORK_VIDEOS[[...w.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % WORK_VIDEOS.length]

/** 万象拓影 Logo 原图宽高比（2624 × 758） */
const LOGO_RATIO = 2624 / 758

/**
 * 水印使用统一固定规格，不再随视频比例或画面短边缩放。
 * 预览统一使用适中的屏幕尺寸；下载导出统一使用同一组源视频像素尺寸。
 */
export function watermarkLayout(w: number, h: number, mode: 'preview' | 'export' = 'preview') {
  const preview = mode === 'preview'
  const logoH = preview ? 26 : 36
  const padX = logoH * 0.55
  const padY = logoH * 0.35
  const width = logoH * LOGO_RATIO + padX * 2
  const height = logoH + padY * 2
  const margin = preview ? 16 : 24
  return {
    x: w - margin - width,
    y: h - margin - height,
    width,
    height,
    logoW: logoH * LOGO_RATIO,
    logoH,
    padX,
    padY,
    radius: height / 2,
    stroke: preview ? 1 : 2,
    blur: preview ? 6 : 10,
  }
}

/** 白色单色 Logo（离屏画布，source-in 着色，兼容不支持 ctx.filter 的浏览器） */
let whiteLogo: Promise<HTMLCanvasElement> | null = null
function loadWhiteLogo() {
  whiteLogo ??= new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      ctx.globalCompositeOperation = 'source-in'
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, c.width, c.height)
      resolve(c)
    }
    img.onerror = () => reject(new Error('logo'))
    img.src = logoOnDark
  })
  return whiteLogo
}

/** 在画布上绘制水印：模糊背景 + 45% 黑色胶囊 + 25% 白色描边 + 95% 白色 Logo（与预览样式一致） */
function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, frame: CanvasImageSource, logo: HTMLCanvasElement) {
  const L = watermarkLayout(w, h, 'export')
  const pill = () => {
    ctx.beginPath()
    ctx.roundRect(L.x, L.y, L.width, L.height, L.radius)
  }
  ctx.save()
  pill()
  ctx.clip()
  if ('filter' in ctx) {
    ctx.filter = `blur(${L.blur}px)`
    ctx.drawImage(frame, 0, 0, w, h)
    ctx.filter = 'none'
  }
  ctx.globalAlpha = 0.45
  ctx.fillStyle = 'black'
  ctx.fillRect(L.x, L.y, L.width, L.height)
  ctx.restore()

  ctx.save()
  pill()
  ctx.globalAlpha = 0.25
  ctx.lineWidth = L.stroke
  ctx.strokeStyle = 'white'
  ctx.stroke()
  ctx.globalAlpha = 0.95
  ctx.drawImage(logo, L.x + L.padX, L.y + L.padY, L.logoW, L.logoH)
  ctx.restore()
}

const MIME_TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
const pickMime = () => MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t))

/** 把水印逐帧写入视频并下载（实时录制，耗时约等于视频时长） */
async function exportWatermarked(src: string, name: string) {
  const logo = await loadWhiteLogo()
  const video = document.createElement('video')
  video.crossOrigin = 'anonymous'
  video.preload = 'auto'
  video.playsInline = true
  video.src = src
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve()
    video.onerror = () => reject(new Error('load'))
  })

  const w = video.videoWidth
  const h = video.videoHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const draw = () => {
    ctx.drawImage(video, 0, 0, w, h)
    drawWatermark(ctx, w, h, video, logo)
  }
  draw()

  const stream = canvas.captureStream(30)
  // 音轨：经 WebAudio 接入录制流（不输出到扬声器）；不支持时导出无声视频
  let audio: AudioContext | undefined
  try {
    audio = new AudioContext()
    const dest = audio.createMediaStreamDestination()
    audio.createMediaElementSource(video).connect(dest)
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t))
    await audio.resume()
  } catch {
    video.muted = true
  }

  const mimeType = pickMime()
  const rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 8_000_000 } : undefined)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const stopped = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || 'video/webm' }))
  })

  let alive = true
  const loop = () => {
    if (!alive) return
    draw()
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(loop)
    else requestAnimationFrame(loop)
  }
  const ended = new Promise<void>((resolve) => (video.onended = () => resolve()))
  rec.start(250)
  try {
    await video.play()
  } catch {
    video.muted = true
    await video.play()
  }
  loop()
  await ended
  alive = false
  draw()
  rec.stop()
  const blob = await stopped
  stream.getTracks().forEach((t) => t.stop())
  void audio?.close()

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** 下载作品（逐个生成带万象拓影水印的视频） */
export async function downloadWorks(works: { id: string; name: string }[]) {
  if (!works.length) return void toast.warning('没有可下载的视频')
  if (typeof MediaRecorder === 'undefined') return void toast.error('当前浏览器不支持生成带水印视频')
  const t = toast.loading(works.length > 1 ? `正在生成带水印视频 1/${works.length}…` : '正在生成带水印视频…')
  let ok = 0
  for (const [i, w] of works.entries()) {
    if (works.length > 1) t.update(`正在生成带水印视频 ${i + 1}/${works.length}…`, 'loading')
    try {
      await exportWatermarked(workVideoOf(w), w.name)
      ok++
    } catch {
      /* 单个失败不影响其余视频 */
    }
  }
  if (ok === works.length) t.update(works.length > 1 ? `已下载 ${ok} 个带水印视频` : '已下载带水印视频', 'success')
  else if (ok) t.update(`已下载 ${ok} 个，${works.length - ok} 个生成失败`, 'warning')
  else t.update('带水印视频生成失败，请稍后重试', 'error')
}
