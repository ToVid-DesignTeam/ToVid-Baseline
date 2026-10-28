/**
 * 元素工坊 · 选择爆款：视频来源与分镜拆解（演示实现，接入拆解接口后替换 analyzeVideo）。
 * 片段时长 4–15 秒，分镜时间点均为整数秒；本地上传的视频在浏览器内抽取每个分镜首帧，素材库 / 我的作品的示例视频使用示例画面。
 */

export type VideoSource = {
  id: string
  name: string
  from: 'local' | 'asset' | 'work'
  /** 缩略图（素材库 / 我的作品） */
  thumb?: string
  /** 视频文件地址（本地上传为 object URL） */
  file?: string
  /** 秒 */
  duration: number
  /** 素材库中已做过爆款拆解 */
  analyzed: boolean
}

/** 创作空间：片段中可替换的元素 */
export type Space = { 人物?: string; 产品?: string; 背景?: string; 口播?: string }
export type Shot = {
  no: number
  start: number
  end: number
  frame?: string
  clip?: string
  /** 画面描述 */
  desc: string
  /** 口播 */
  voice: string
  /** 骨架 */
  camera: string
  action: string
  rhythm: string
}
/** 片段：一段完整叙事单元，包含一个或多个分镜 */
export type Segment = { id: string; name: string; start: number; end: number; shots: Shot[]; space: Space }

const POOL = [
  'photo-1590886157883-2c3fafa47223', 'photo-1560769629-975ec94e6a86', 'photo-1764694187721-a5035d777fdf', 'photo-1679212839469-fb16a48919ce',
  'photo-1600185365483-26d7a4cc7519', 'photo-1773567844398-debd18f215b4', 'photo-1590886157530-87e1b5b671e9', 'photo-1766142167641-507c80e35eb9',
  'photo-1525966222134-fcfa99b8ae77', 'photo-1507752533523-5186b0bc4c43', 'photo-1615900119312-2acd3a71f3aa', 'photo-1631883958724-4aebab11b6a9',
]
/** 示例视频片段（分镜预览用；本地上传的视频直接播放原视频对应时间段） */
const CLIPS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
const frameUrl = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=360&q=70`

/** mm:ss；分镜时间点均为整数秒 */
export const fmtSec = (s: number) => {
  const t = Math.max(0, Math.round(s))
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
/** 起止时间 */
export const fmtSpan = (a: number, b: number, sep = ' - ') => `${fmtSec(a)}${sep}${fmtSec(b)}`

/** 分镜时长（秒）循环取值，模拟真实剪辑节奏 */
const LENS = [3, 2, 4, 3, 2, 5, 3, 4]
/** 演示：最多切出的片段数（用于检验幕标签栏的横向滚动） */
const TARGET_SEGS = 10
/** 片段时长范围（秒） */
const SEG_MIN = 4
const SEG_MAX = 15
const SEG = ['开场钩子', '痛点引入', '产品亮相', '卖点讲解', '细节特写', '使用场景', '效果对比', '口碑背书', '促单引导', '结尾号召']
const DESC = ['人物正面特写，表情惊讶看向镜头', '产品置于桌面中央，柔光侧逆光勾勒轮廓', '手部拿起产品缓慢旋转，展示细节纹理', '户外街景跟拍人物行走，背景虚化', '分屏对比使用前后效果，字幕强调差异', '产品使用过程微距特写，质感突出', '人物坐在沙发上自然讲述，暖色调居家环境', '多人围坐体验产品，互动氛围轻松', '产品与赠品平铺俯拍，价格贴纸弹出', '人物举起产品对镜头微笑，品牌 Logo 定格']
const VOICE = ['你还在为这件事发愁吗？', '我试了不下十款，直到遇见它。', '看这个细节，做工真的没话说。', '出门随手一带，一整天都够用。', '用之前和用之后，差别一眼就能看出来。', '这个质感，上手就知道值不值。', '我妈用了都说好，已经回购三次了。', '朋友来家里，第一句话就问链接。', '今天下单还送同款赠品，库存不多了。', '点击下方小黄车，现在就带它回家！']
const CAMERA = ['固定机位', '缓推', '环绕', '跟拍', '分屏', '微距', '固定机位', '横移', '俯拍', '缓拉']
const ACTION = ['惊讶转头', '静置展示', '拿起旋转', '行走', '对比展示', '涂抹 / 使用', '讲述', '互动传递', '道具弹出', '举起微笑']
const RHYTHM = ['快切 · 强节拍', '慢 · 铺垫', '中速 · 卡点', '中速', '快切', '慢 · 特写停留', '平稳叙述', '中速 · 轻快', '快 · 卡点', '慢 · 定格收尾']
const SPACE: Space[] = [
  { 人物: '惊讶表情的女主播', 口播: '开场提问句' },
  { 人物: '讲述者', 背景: '居家客厅', 口播: '痛点描述' },
  { 产品: '主推商品', 背景: '纯色桌面' },
  { 产品: '主推商品', 口播: '卖点话术' },
  { 人物: '出行人物', 背景: '城市街景' },
  { 人物: '用户形象', 口播: '口碑评价' },
  { 产品: '商品 + 赠品', 口播: '优惠信息' },
  { 人物: '主播', 产品: '主推商品', 口播: '行动号召' },
]

/** 演示：快切片段（下标 → 分镜数），片段 02 / 04 / 05 / 06 细分为 7–10 个分镜（每个分镜 ≥ 1 秒），用于检验分镜较多时的交互效果 */
const DENSE = new Map([
  [1, 8],
  [3, 10],
  [4, 7],
  [5, 9],
])
/** 快切片段分得的时长权重（相对普通片段） */
const DENSE_WEIGHT = 2

/** 片段分组 + 分镜切分：片段时长 4–15 秒，所有时间点均为整数秒 */
export function splitSegments(duration: number): Segment[] {
  const total = Math.max(1, Math.round(duration))
  // 每个片段的最短时长：快切片段需保证每个分镜至少 1 秒
  const lo = (g: number) => Math.max(SEG_MIN, DENSE.get(g) ?? 0)
  // 片段数：在不超过 TARGET_SEGS 的前提下尽量多，且至少 ceil(总时长 / 15)，保证每段不超过 15 秒
  let n = 1
  for (let k = 2, sum = lo(0); k <= TARGET_SEGS && (sum += lo(k - 1)) <= total; k++) n = k
  n = Math.max(n, Math.ceil(total / SEG_MAX))
  // 片段时长：先给每段最短时长（不足 4 秒的视频整体为一段），余量按权重逐秒补给差额最大且未满 15 秒的片段
  const weight = Array.from({ length: n }, (_, g) => (DENSE.has(g) ? DENSE_WEIGHT : 1))
  const wsum = weight.reduce((x, y) => x + y, 0)
  const lens = Array.from({ length: n }, (_, g) => Math.min(lo(g), Math.floor(total / n)))
  for (let left = total - lens.reduce((x, y) => x + y, 0); left > 0; left--) {
    let best = -1
    for (let g = 0; g < n; g++) {
      if (lens[g] >= SEG_MAX) continue
      if (best < 0 || (total * weight[g]) / wsum - lens[g] > (total * weight[best]) / wsum - lens[best]) best = g
    }
    lens[best < 0 ? n - 1 : best]++
  }
  let no = 0
  let li = 0
  const shot = ([start, end]: [number, number]): Shot => {
    const k = no++ % DESC.length
    return { no, start, end, desc: DESC[k], voice: VOICE[k], camera: CAMERA[k], action: ACTION[k], rhythm: RHYTHM[k] }
  }
  const segs: Segment[] = []
  for (let g = 0, a = 0; g < n; a += lens[g], g++) {
    const len = lens[g]
    const cuts: [number, number][] = []
    const k = Math.min(DENSE.get(g) ?? 0, len)
    if (k > 1) {
      // 快切片段：均分为 K 个分镜，切点取整秒（len ≥ K，切点互不重合）
      const at = (j: number) => a + Math.round((len * j) / k)
      for (let j = 0; j < k; j++) cuts.push([at(j), at(j + 1)])
    } else {
      // 普通片段：按剪辑节奏循环取分镜时长，剩余不足 2 秒时并入当前分镜
      for (let t = a; t < a + len; ) {
        let l = LENS[li++ % LENS.length]
        if (a + len - t - l < 2) l = a + len - t
        cuts.push([t, t + l])
        t += l
      }
    }
    const list = cuts.map(shot)
    const name = g < SEG.length - 1 ? SEG[g] : SEG[1 + ((g - 1) % (SEG.length - 2))]
    segs.push({ id: `seg${g + 1}`, name, start: a, end: a + len, shots: list, space: SPACE[g % SPACE.length] })
  }
  // 最后一个片段始终为「结尾号召」
  if (segs.length > 1) (segs[segs.length - 1].name = SEG[SEG.length - 1]), (segs[segs.length - 1].space = SPACE[SPACE.length - 1])
  return segs
}

export const shotsOf = (segs: Segment[]) => segs.flatMap((g) => g.shots)

/** 本地视频：逐个分镜抽取首帧（同源 object URL，canvas 不会被污染）；失败的帧留空，显示缺省缩略图 */
async function extractFrames(file: string, shots: Shot[]): Promise<(string | undefined)[]> {
  const v = document.createElement('video')
  v.muted = true
  v.preload = 'auto'
  v.src = file
  await new Promise((ok) => ((v.onloadeddata = ok), (v.onerror = ok)))
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 360
  const g = c.getContext('2d')
  const out: (string | undefined)[] = []
  for (const s of shots) {
    try {
      await new Promise<void>((ok, fail) => {
        v.onseeked = () => ok()
        v.onerror = () => fail()
        v.currentTime = Math.min(s.start + 0.1, Math.max(0, v.duration - 0.1))
      })
      // 等比铺满 16:9
      const r = Math.max(c.width / v.videoWidth, c.height / v.videoHeight)
      const w = v.videoWidth * r
      const h = v.videoHeight * r
      g?.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h)
      out.push(c.toDataURL('image/jpeg', 0.75))
    } catch {
      out.push(undefined)
    }
  }
  return out
}

/** 本次会话中拆解过的视频：再次选择时直接加载历史分镜 */
const history = new Map<string, Segment[]>()
/** 演示用：我的作品「城市黄金时刻 · 品牌片」首次拆解失败，点击「重新拆解」后成功 */
const failOnce = new Set<string>()

export const historyOf = (v: VideoSource) => history.get(v.id) ?? (v.analyzed ? demoSegments(v) : undefined)

function demoSegments(v: VideoSource): Segment[] {
  const seed = [...v.id].reduce((n, ch) => n + ch.charCodeAt(0), 0)
  const segs = splitSegments(v.duration)
  shotsOf(segs).forEach((s, i) => ((s.frame = i === 0 && v.thumb ? v.thumb : frameUrl(POOL[(seed + i * 5) % POOL.length])), (s.clip = CLIPS[(seed + i) % CLIPS.length])))
  return segs
}

/** 拆解视频（模拟耗时约 4 秒；真实接口约 1 分钟，可在队列管理查看） */
export async function analyzeVideo(v: VideoSource): Promise<Segment[]> {
  const wait = new Promise((ok) => setTimeout(ok, 4000))
  if (v.name === '城市黄金时刻 · 品牌片' && !failOnce.has(v.id)) {
    failOnce.add(v.id)
    await wait
    throw new Error('拆解失败')
  }
  let segs: Segment[]
  if (v.file && v.from === 'local') {
    segs = splitSegments(v.duration)
    const all = shotsOf(segs)
    const [frames] = await Promise.all([extractFrames(v.file, all), wait])
    all.forEach((s, i) => (s.frame = frames[i]))
  } else {
    await wait
    segs = demoSegments(v)
  }
  history.set(v.id, segs)
  return segs
}

/** 读取本地视频：时长取自元数据 */
export async function readLocalVideo(f: File): Promise<VideoSource | null> {
  if (!f.type.startsWith('video/')) return null
  const url = URL.createObjectURL(f)
  const el = document.createElement('video')
  el.preload = 'metadata'
  await new Promise((ok) => ((el.onloadedmetadata = ok), (el.onerror = ok), (el.src = url)))
  const duration = Number.isFinite(el.duration) ? Math.round(el.duration) : 0
  return { id: `local-${f.name}-${f.size}-${f.lastModified}`, name: f.name.replace(/\.[^.]+$/, ''), from: 'local', file: url, duration: duration || 5, analyzed: false }
}
