import { ASSET_IMAGES, wave } from '../store'
import { HUMAN_IMAGES } from '@/pages/assets/humans'
import { ratioSize, type CNode, type Content } from '../types'

export type MediaKind = 'image' | 'audio' | 'video'
export const ACCEPT: Record<MediaKind, string> = {
  image: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',
  audio: '.mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-m4a,audio/mp4',
  video: '.mp4,.mov,.webm,video/mp4,video/quicktime,video/webm',
}
const EXT: Record<MediaKind, RegExp> = { image: /\.(jpe?g|png|webp)$/i, audio: /\.(mp3|wav|m4a)$/i, video: /\.(mp4|mov|webm)$/i }
export const kindOf = (f: File): MediaKind | null => (Object.keys(EXT) as MediaKind[]).find((k) => EXT[k].test(f.name)) ?? null

/** 触发系统文件选择 */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.click()
  })
}

async function peaks(f: File, n = 48) {
  try {
    const ctx = new AudioContext()
    const buf = await ctx.decodeAudioData(await f.arrayBuffer())
    const data = buf.getChannelData(0)
    const step = Math.floor(data.length / n)
    const out = Array.from({ length: n }, (_, i) => {
      let m = 0
      for (let j = i * step; j < (i + 1) * step; j += 64) m = Math.max(m, Math.abs(data[j]))
      return m
    })
    ctx.close()
    const max = Math.max(...out, 0.01)
    return out.map((v) => 0.15 + 0.85 * (v / max))
  } catch {
    return wave(n, f.size % 7)
  }
}

/** 读取本地文件为节点内容 */
export async function readFile(f: File, kind: MediaKind): Promise<Content> {
  const url = URL.createObjectURL(f)
  const name = f.name
  if (kind === 'image')
    return new Promise((res, rej) => {
      const img = new Image()
      img.onload = () => res({ kind: 'image', url, w: img.naturalWidth, h: img.naturalHeight, name })
      img.onerror = rej
      img.src = url
    })
  if (kind === 'audio') {
    const duration = await new Promise<number>((res) => {
      const a = new Audio()
      a.onloadedmetadata = () => res(a.duration || 0)
      a.onerror = () => res(0)
      a.src = url
    })
    return { kind: 'audio', url, duration, wave: await peaks(f), name }
  }
  return new Promise((res, rej) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => res({ kind: 'video', url, w: v.videoWidth, h: v.videoHeight, duration: v.duration || 0, name })
    v.onerror = rej
    v.src = url
  })
}

/* ================= 生成（演示：模拟模型返回） ================= */
const topicOf = (n: CNode, ups: CNode[]) => {
  const p = n.prompt.replace(/@\S+/g, '').trim()
  const t = ups.map((u) => (u.content?.kind === 'text' ? u.content.text : '')).find(Boolean)
  return (p || t || '这款宝藏好物').split(/[，。,.\n]/)[0].slice(0, 16)
}

export function generate(n: CNode, ups: CNode[]): Content {
  const topic = topicOf(n, ups)
  const p = n.params
  switch (n.type) {
    case 'script':
      return {
        kind: 'text',
        text: [`镜头1｜特写开场：产品在柔光中缓缓旋转，字幕「${topic}」`, '镜头2｜痛点：模特对镜皱眉，画外音「换季总是踩坑？」', '镜头3｜卖点：微距展示质地与细节，叠加三条核心卖点', '镜头4｜使用：手部演示 3 秒上手，节奏加快', '镜头5｜收尾：产品居中定格，弹出「点击下方购物车」'].join('\n'),
      }
    case 'image': {
      const [bw, bh] = ratioSize(p.ratio)
      const scale = p.clarity === '4K' ? 4 : p.clarity === '2K' ? 2 : 1
      const [w, h] = [bw * scale, bh * scale]
      const ref = ups.find((u) => u.content?.kind === 'image')?.content
      const pick = p.mode === 'i2i' && ref?.kind === 'image' ? ref.url : ASSET_IMAGES[Math.floor(Math.random() * ASSET_IMAGES.length)].url
      return { kind: 'image', url: pick, w, h, name: `${topic}.png` }
    }
    case 'avatar': {
      const [w, h] = ratioSize(p.ratio)
      const ref = ups.find((u) => u.content?.kind === 'image')?.content
      if (p.mode !== 't2a' && ref?.kind === 'image') return { kind: 'image', url: ref.url, w, h, name: `${topic}·数字人.png` }
      // 数字人产出：取数字人形象图（设定图保持原始比例）
      const hm = HUMAN_IMAGES[Math.floor(Math.random() * HUMAN_IMAGES.length)]
      return { kind: 'image', url: hm.src, w: hm.w, h: hm.h, name: `${topic}·数字人.png` }
    }
    case 'audio': {
      const len = ups.reduce((a, u) => a + (u.content?.kind === 'text' ? u.content.text.length : 0), n.prompt.length)
      return { kind: 'audio', duration: Math.max(8, Math.min(60, Math.round(len / 4.5) || 32)), wave: wave(48, Math.random() * 10) }
    }
    case 'video': {
      const sec = parseInt(p.duration) || 5
      const hi = p.clarity === '1080p' ? 1080 : 720
      const r = p.ratio ?? '9:16'
      const [w, h] = r === '16:9' ? [Math.round((hi * 16) / 9), hi] : r === '1:1' ? [hi, hi] : [hi, Math.round((hi * 16) / 9)]
      const img = ups.find((u) => u.content?.kind === 'image')?.content
      return { kind: 'video', poster: img?.kind === 'image' ? img.url : ASSET_IMAGES[4].url, w, h, duration: sec }
    }
    default:
      return {
        kind: 'text',
        text: `【${topic}】姐妹们这次真的被种草了！${p.style === '测评' ? '实测两周，' : ''}质地轻薄不黏腻，上脸秒吸收，换季敏感肌也能放心用。现在下单还送同款小样，库存不多，冲就完事～ #好物分享 #${topic}`,
      }
  }
}

/** 任意素材格式（图片 / 音频 / 视频） */
export const ASSET_KINDS_ALL = [ACCEPT.image, ACCEPT.audio, ACCEPT.video].join(',')
