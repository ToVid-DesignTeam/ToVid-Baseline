import type { VideoSource, Segment, Shot as SegShot } from '../element/analyze'
import { MODELS, type Resolution } from '../element/Picker'
import type { Output } from '../element/OutputSettings'
import type { Analysis } from '../element/Workshop'
import { AVATAR, STYLES, cnNum, lineOf, sceneOf, styleCover, type Params } from '../free/data'
import type { Brief } from '../free/SelectScript'

/**
 * 自主创作 v2 四步流程（顶栏步骤条 / 底部操作栏共用）。
 * 序号与元素工坊 Chrome 的 STEP（select 0 / workshop 1 / editor 2）对齐：
 * 第二步直接复用逆向工坊步骤（其内部「上一步 / 下一步」按 0 / 2 跳转），正好对应「生成脚本 / 片段生成」。
 */
export const STEPS = ['生成脚本', '脚本编辑', '片段生成', '剪辑合成'] as const
export const STEP = { script: 0, edit: 1, clips: 2, compose: 3 } as const

/** 第一步的创作参数 → 逆向工坊步骤 / 片段生成使用的输出设置（模型 id + 分辨率） */
export const outputOf = (p: Params): Output => ({ model: (MODELS.find((m) => m.name === p.model) ?? MODELS[0]).id, res: p.resolution as Resolution })

/** 示例片段视频（同元素工坊拆解演示片源） */
const CLIPS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
/** 分镜时长循环取值（秒），剩余不足 2 秒时并入当前分镜 */
const LENS = [3, 2, 4]
const DETAIL = ['产品特写，柔光勾勒轮廓，突出材质细节', '人物手持产品向镜头展示，背景虚化', '真实使用场景中自然使用产品，画面温暖明亮', '产品多角度旋转展示，卖点字幕依次弹出']
const CAMERA = ['缓推', '固定机位', '环绕', '跟拍', '微距', '缓拉']
const ACTION = ['开场亮相', '展示细节', '使用体验', '卖点强调', '互动讲述', '收尾定格']
const RHYTHM = ['中速 · 卡点', '慢 · 特写停留', '平稳叙述', '快切']
const SCENES = ['纯色棚拍背景', '居家客厅', '城市街景', '自然光窗边', '桌面静物台']

/**
 * 生成的脚本 → 逆向工坊步骤的拆解结果（演示）：每幕为一个片段（片段 id 沿用幕 id），按 2–4 秒切分镜；
 * 第一镜为该幕画面描述 + 口播，其余为细节镜头；人物 / 商品 / 场景作为可绑定元素。
 */
export function toAnalysis(b: Brief, rev: number): Analysis {
  const product = b.productName || b.product?.name || '主推商品'
  const start = Math.max(0, STYLES.findIndex((s) => s.id === b.style?.id))
  let t = 0
  let no = 0
  const segments: Segment[] = b.shots.map((s, i) => {
    const len = Math.max(1, Math.round(s.sec))
    const shots: SegShot[] = []
    for (let a = t, k = 0; a < t + len; k++) {
      let l = LENS[(i + k) % LENS.length]
      if (t + len - a - l < 2) l = t + len - a
      const j = no++
      shots.push({
        no,
        start: a,
        end: a + l,
        frame: styleCover(STYLES[(start + j) % STYLES.length], 16 / 9, 640),
        clip: CLIPS[j % CLIPS.length],
        desc: k === 0 ? sceneOf(s) : DETAIL[(i + k) % DETAIL.length],
        voice: k === 0 ? lineOf(s) : '',
        camera: CAMERA[j % CAMERA.length],
        action: ACTION[(i + k) % ACTION.length],
        rhythm: RHYTHM[j % RHYTHM.length],
      })
      a += l
    }
    const seg: Segment = { id: s.id, name: `第${cnNum(i + 1)}幕`, start: t, end: t + len, shots, space: { 人物: AVATAR, 产品: product, 背景: SCENES[i % SCENES.length] } }
    t += len
    return seg
  })
  const video: VideoSource = { id: `free-v2-${rev}`, name: b.productName || b.product?.name || '自主创作', from: 'work', duration: t, analyzed: true }
  return { video, segments, sel: new Set(segments.flatMap((g) => g.shots.map((x) => x.no))), res: b.params.resolution, model: outputOf(b.params).model }
}
