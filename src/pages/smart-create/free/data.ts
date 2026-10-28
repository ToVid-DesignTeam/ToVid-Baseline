import { thumb } from '@/pages/inspiration/data'
import { MODELS } from '../element/Picker'

/** 自主创作六步流程（顶栏步骤条 / 底部操作栏共用） */
export const STEPS = ['生成脚本', '脚本编辑', '分镜清单', '资产绑定', '画板与视频', '剪辑合成'] as const
export const STEP = { script: 0, edit: 1, board: 2, assets: 3, clips: 4, compose: 5 } as const

/* ---------------- 视频风格 ---------------- */
export type Style = { id: string; name: string; desc: string; cat: string; photo: string; video: string }
export const STYLE_TABS = ['全部', '带货视频', '商业广告']
/** 示例视频（CC0 / 公开测试片源，同灵感中心）；接入风格库后替换为各风格真实示例 */
const DEMO = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
/** 12 个风格：「全部」下为 4 列 × 3 行，带货视频 / 商业广告各 6 个；封面复用灵感页示例图 */
export const STYLES: Style[] = (
  [
    ['talk', '真人口播', '主播出镜讲解，亲和可信', '带货视频', 'photo-1632571370770-706af0e6c17e'],
    ['unbox', '开箱测评', '拆箱上手，真实体验', '带货视频', 'photo-1766142167641-507c80e35eb9'],
    ['seed', '好物种草', '突出质感与使用感受', '带货视频', 'photo-1779228900994-5b055597a0ec'],
    ['howto', '教程讲解', '步骤清晰，干货密集', '带货视频', 'photo-1764694187721-a5035d777fdf'],
    ['compare', '横评对比', '多款同测，结论直给', '带货视频', 'photo-1597317628840-d3472f7aa7fc'],
    ['vlog', '生活 Vlog', '一天日常，软性植入', '带货视频', 'photo-1590886157883-2c3fafa47223'],
    ['street', '街头随拍', '路人视角，自然松弛', '商业广告', 'photo-1590886157530-87e1b5b671e9'],
    ['drama', '情景短剧', '小剧情带出使用场景', '商业广告', 'photo-1631884884183-84a8d1f9220b'],
    ['retro', '复古胶片', '颗粒色调，怀旧氛围', '商业广告', 'photo-1760050516416-5013f983b941'],
    ['night', '城市夜景', '霓虹光影，高级质感', '商业广告', 'photo-1679212839469-fb16a48919ce'],
    ['still', '产品静物', '棚拍布光，细节特写', '商业广告', 'photo-1635178792420-b90837a4e5d0'],
    ['sport', '运动活力', '快节奏剪辑，动感十足', '商业广告', 'photo-1560769629-975ec94e6a86'],
  ] as const
).map(([id, name, desc, cat, photo], i) => ({ id, name, desc, cat, photo, video: DEMO[i % DEMO.length] }))
export const styleCover = (s: Style, ratio = 4 / 3, w = 480) => thumb(s.photo, ratio, w)

/* ---------------- 创作参数（对话框底部设置） ---------------- */
export const MODEL_NAMES = MODELS.map((m) => m.name)
export const RATIOS = ['9:16', '16:9', '4:3', '3:4']
export const RESOLUTIONS = ['480P', '720P', '1080P']
/** 视频时长（秒）可输入范围 */
export const DURATION_RANGE = [5, 60] as const
export const GOALS = ['带货转化', '品牌宣传', '种草推荐', '知识科普']
/** 视频风格参考图：素材库选择 / 本地上传 / AI 生图 */
export type StyleRef = { name: string; src: string; from: 'library' | 'upload' | 'ai' }
/** duration 为秒数；goal 仅生成脚本模式使用 */
export type Params = { model: string; ratio: string; duration: number; resolution: string; goal: string; look: StyleRef | null }
export const DEFAULT_PARAMS: Params = { model: MODEL_NAMES[0], ratio: RATIOS[0], duration: 30, resolution: RESOLUTIONS[1], goal: GOALS[0], look: null }
/** '9:16' → 宽 / 高 */
export const ratioOf = (r: string) => {
  const [w, h] = r.split(':').map(Number)
  return w / h
}

/* ---------------- 脚本（按幕） ---------------- */
/** 一幕脚本：一段连贯的纯文本描述（画面、运镜与引号内的口播融为一段），sec 为预估时长 */
export type Shot = { id: string; text: string; sec: number }
let seq = 0
export const newShot = (text = '', sec = 5): Shot => ({ id: `shot-${Date.now().toString(36)}-${++seq}`, text, sec })
export const totalSec = (list: Shot[]) => list.reduce((s, x) => s + x.sec, 0)

const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
/** 1 → 一，12 → 十二 */
export const cnNum = (n: number) => (n <= 10 ? CN[n] : n < 20 ? `十${CN[n - 10]}` : String(n))
export const actTitle = (i: number, s: Shot) => `第${cnNum(i + 1)}幕 · 约${s.sec}秒`

/** 口播：段落中第一处引号内的内容 */
const QUOTE = /[“"]([^”"]+)[”"]/
/** 口播引导语（含前面的逗号），用于把段落切成「画面描述」与「口播」两部分 */
const LEAD = /[，,。]?\s*(配合口播|口播|旁白|台词|主播说|说)?[：:]?\s*[“"]/
const TRIM = /^[\s，,。]+|[\s，,。]+$/g
/** 拆分一幕：head 为口播之前的画面描述，tail 为口播及其后内容 */
function split(t: string) {
  const i = t.search(LEAD)
  return i < 0 ? { head: t, tail: '' } : { head: t.slice(0, i), tail: t.slice(i) }
}
/** 画面描述：口播之前的文字 */
export const sceneOf = (s: Shot) => {
  const t = s.text.replace(/\s*\n\s*/g, '')
  return split(t).head.replace(TRIM, '') || t.replace(TRIM, '')
}
/** 口播：引号内的台词；没有引号时为 ''（不显示字幕） */
export const lineOf = (s: Shot) => s.text.match(QUOTE)?.[1].trim() ?? ''
const compose = (scene: string, camera: string, line: string) => `${[scene, camera].filter(Boolean).join('，')}${line ? `，配合口播“${line}”` : ''}${/[。！？!?]$/.test(line) ? '' : '。'}`

const BEATS: [(p: string) => string, string, (p: string) => string][] = [
  [(p) => `${p}特写居中，背景虚化，画面定格弹出标题字「今日好物」`, '镜头快速推近到特写', (p) => `别划走！今天这款${p}真的值得你看完`],
  [() => '主角面对日常困扰，表情无奈，画面色调偏冷，节奏放慢', '固定机位拍摄中景', () => '你是不是也经常遇到这种情况？'],
  [(p) => `${p}多角度旋转展示，依次叠加三条核心卖点字幕`, '镜头以近景环绕产品一周', (p) => `${p}最打动我的，就是这三个细节`],
  [(p) => `真实生活场景中使用${p}，自然光，主角神情放松`, '手持跟拍中景', () => '早上出门前用一下，整天都很安心'],
  [() => '左右分屏对比使用前后，差异处高亮圈出', '固定机位拍摄近景', () => '前后对比，一眼就能看出来'],
  [() => '弹幕式好评从右向左飘过，叠加销量与回购数据', '镜头缓慢拉远至全景', () => '已经有上万人回购，好评率超过 98%'],
  [(p) => `${p}与赠品组合摆拍，价格标签从顶部弹出`, '俯拍近景', () => '现在下单还送同款小样，限时优惠'],
  [() => '主角对镜头微笑，屏幕下方出现点击购物车动画', '镜头轻推至近景', () => '点击下方链接，马上带回家'],
]
/** 按目标时长决定幕数：15 秒内 3 幕、30 秒内 5 幕，更长 8 幕 */
const countOf = (sec: number) => (sec <= 15 ? 3 : sec <= 30 ? 5 : 8)
/** 智能生成（演示）：按商品 / 风格 / 时长生成分幕脚本；所选风格写入第一幕画面 */
export function draftShots({ product, style, params }: { product?: string; style?: Style | null; params: Params }): Shot[] {
  const n = countOf(params.duration)
  const p = product ?? '这款好物'
  const sec = Math.max(2, Math.round(params.duration / n))
  const picks = n >= BEATS.length ? BEATS : [BEATS[0], ...BEATS.slice(1, n - 1), BEATS[BEATS.length - 1]]
  return picks.map(([scene, camera, line], i) => newShot(compose(`${i === 0 && style ? `【${style.name}】` : ''}${scene(p)}`, camera, line(p)), sec))
}
const FIELD = /^(画面|运镜|镜头|口播|台词|旁白)[：:]\s*/
/** 多行 / 分字段的一幕合并为一段纯文本：「画面：」「运镜：」等前缀去掉，口播统一放进引号 */
function flatten(b: string) {
  const rows = b.split('\n').map((x) => x.trim()).filter(Boolean)
  const get = (re: RegExp) => rows.find((x) => re.test(x))?.replace(FIELD, '').replace(/^[“"]|[”"]$/g, '') ?? ''
  if (rows.some((x) => FIELD.test(x))) {
    const line = get(/^(口播|台词|旁白)[：:]/)
    const rest = rows.filter((x) => FIELD.test(x) && !/^(口播|台词|旁白)[：:]/.test(x)).map((x) => x.replace(FIELD, '').replace(TRIM, ''))
    const other = rows.filter((x) => !FIELD.test(x)).map((x) => x.replace(TRIM, ''))
    return compose([...rest, ...other].join('，'), '', line)
  }
  return rows.reduce((acc, x) => (!acc ? x : /[，,。！？!?；;：:]$/.test(acc) ? acc + x : `${acc}，${x}`), '')
}
/**
 * 解析已有脚本（演示）：含空行时每段为一幕，否则每个非空行为一幕；去掉「第一幕」「镜头 1：」等序号前缀，
 * 每幕合并为一段纯文本（单行「画面｜台词」中台词放进引号），最多 12 幕
 */
export function parseShots(text: string): Shot[] {
  const head = /^\s*((第.{1,3}[幕场])|(镜头|分镜|场景)?\s*\d+)\s*[.、：:)·]?\s*/
  const blocks = /\n\s*\n/.test(text.trim()) ? text.split(/\n\s*\n/) : text.split(/\n+/)
  return blocks
    .map((b) => b.trim().replace(head, '').trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((b) => {
      if (b.includes('\n') || !/[｜|]/.test(b)) return newShot(flatten(b), 5)
      const [scene, ...rest] = b.split(/[｜|]/)
      return newShot(compose(scene.trim().replace(TRIM, ''), '', rest.join(' ').trim().replace(/^[“"]|[”"]$/g, '')), 5)
    })
}

/* ---------------- AI 脚本助手（演示：按需求关键词改写各幕） ---------------- */
export type Change = { shot: number; field: string; before: string; after: string }
const HOOKS = ['家人们注意了，', '说真的，', '你看，', '重点来了，']
const strip = (t: string) => HOOKS.reduce((s, h) => (s.startsWith(h) ? s.slice(h.length) : s), t)
export function reviseShots(prompt: string, shots: Shot[]) {
  const wantLine = /台词|口播|文案|话术|口语|语气/.test(prompt)
  const wantShort = /短|精简|简洁|压缩/.test(prompt)
  const wantCam = /镜头|运镜|景别|节奏|紧凑/.test(prompt)
  const wantDesc = /画面|描述|场景|氛围|开场|吸引|钩子|质感/.test(prompt)
  const none = !wantLine && !wantShort && !wantCam && !wantDesc
  const changes: Change[] = []
  const next = shots.map((s, i) => {
    const what: string[] = []
    let { head, tail } = split(s.text)
    // 口播：只改引号内的台词
    const line = lineOf(s)
    const to = !line ? '' : wantShort ? `${strip(line).split(/[，,]/)[0].replace(/[。！？!?]+$/, '')}！` : wantLine || (none && i === 0) ? HOOKS[i % HOOKS.length] + strip(line) : ''
    if (to && to !== line) (tail = tail.replace(line, to), what.push('台词'))
    // 画面与运镜：改写口播之前的描述
    const add = i === 0 ? '开场 1 秒内给出强视觉钩子' : '光线更通透，突出质感细节'
    if ((wantDesc || (none && i === 0)) && !head.includes(add)) (head = i === 0 ? `${add}，${head}` : `${head.replace(/[，,。]+$/, '')}，${add}`, what.push('画面'))
    if (wantCam && !head.includes('节奏更紧凑')) (head = `${head.replace(/[，,。]+$/, '')}，镜头节奏更紧凑`, what.push('运镜'))
    if (!what.length) return s
    // 没有口播时补回句末标点
    const text = tail ? head + tail : /[。！？!?]$/.test(head) ? head : `${head.replace(/[，,]+$/, '')}。`
    changes.push({ shot: i + 1, field: what.join('与'), before: s.text, after: text })
    return { ...s, text }
  })
  const focus = [wantLine && '口播', wantShort && '精简', wantCam && '镜头节奏', wantDesc && '画面描述'].filter(Boolean).join('、') || '整体表现'
  const steps = [`读取 ${shots.length} 幕脚本`, `理解需求：优化${focus}`, ...changes.map((c) => `改写第${cnNum(c.shot)}幕的${c.field}`), '检查前后幕衔接']
  return { steps, changes, shots: next }
}

/* ---------------- 分镜清单（演示：按幕拆解为约 5 秒一个的分镜） ---------------- */
/** 一句台词：说话人（@数字人 / 旁白）+ 语气 + 内容 */
export type Line = { who: string; tone: string; text: string }
/** 一个分镜：act 为所在幕序号（0 起），start / end 为在成片中的起止秒数 */
export type Frame = { id: string; act: number; start: number; end: number; plot: string; lines: Line[]; lens: string; photo: string; lock: string; negative: string; sfx: string }
export const AVATAR = '数字人小王'
const NARRATION = ['用过太多同类产品，总有些小烦恼说不出口。', '每一处细节，都是为了更安心的陪伴。', '看得见的品质，用得出的放心。', '一次体验，就能感受到不一样。']
const LENS = ['中近景，平视机位，轻微手持晃动增强真实感', '特写，缓慢推近，聚焦材质细节', '近景环绕，焦点跟随产品移动', '全景缓慢拉远，交代使用环境']
const PHOTO = ['柔光箱主光 + 环境补光，色温 5000K，浅景深虚化背景', '侧逆光勾勒轮廓，微距镜头，f/2.8 浅景深', '自然窗光为主，反光板补暗部，色温 5600K', '暖色顶光营造氛围，背景轻微虚化']
const SFX = ['轻柔钢琴 BGM 渐入', '布料摩擦细声 + 轻柔 BGM', '环境底噪 + 婴儿轻笑声', '转场“嗖”声 + BGM 节拍点']
const NEGATIVE = '画面无文字水印；人物五官与手部无畸形；产品 logo 不变形、不遮挡'
export const fmtSec = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`
export const frameNo = (i: number) => `第 ${String(i + 1).padStart(2, '0')} 镜`
/** 由脚本生成分镜：每幕按约 5 秒拆分；每幕第一镜由数字人说出本幕口播，其余镜为产品特写 + 旁白 */
/** 每个片段（幕）在基础分镜外追加的分镜数 */
const EXTRA_FRAMES = 6
/** 追加分镜的画面剧情（依次取用）：围绕商品展示、细节、使用场景与收尾展开 */
const DETAIL_PLOTS: ((p: string) => string)[] = [
  (p) => `特写聚焦${p}实物，旁白以温柔客观的语气讲述台词1，画面缓慢推近，突出材质细节。`,
  (p) => `${AVATAR}手持${p}向镜头展示，旁白讲述台词1，镜头跟随产品轻微移动。`,
  (p) => `微距镜头扫过${p}表面纹理与做工细节，旁白讲述台词1，光影随镜头缓慢流动。`,
  (p) => `真实使用场景中，${AVATAR}自然地使用${p}，旁白讲述台词1，画面温暖明亮。`,
  (p) => `${p}多角度旋转展示，核心卖点字幕依次弹出，旁白讲述台词1。`,
  (p) => `${p}与包装、配件整齐摆放的俯拍画面，旁白讲述台词1，镜头缓慢下移。`,
  (p) => `${AVATAR}面向镜头点头微笑，手指向画面中的${p}，旁白讲述台词1，节奏轻快收尾。`,
]
/**
 * 按脚本拆解分镜（演示）：每幕基础分镜数约每 5 秒 1 个，再追加 EXTRA_FRAMES 个；
 * 分镜时间以整秒计、每个分镜至少 1 秒，因此单幕分镜数不超过该幕秒数。
 */
export function draftFrames(shots: Shot[], product = '产品'): Frame[] {
  const out: Frame[] = []
  let t = 0
  shots.forEach((s, a) => {
    // 上限取整秒：保证分镜数为整数，时长若含小数，余量并入最后一镜
    const n = Math.max(1, Math.min(Math.round(s.sec / 5) + EXTRA_FRAMES, Math.floor(s.sec)))
    const base = Math.floor(s.sec / n)
    for (let k = 0; k < n; k++) {
      const sec = k < n - 1 ? base : s.sec - base * (n - 1)
      const i = out.length
      const line = lineOf(s) || sceneOf(s)
      const narrate: Line = { who: '旁白', tone: '温柔客观', text: NARRATION[i % NARRATION.length] }
      const lines: Line[] = k === 0 ? [{ who: AVATAR, tone: '温柔共情，气声耳语', text: line }, ...(a % 2 === 0 ? [narrate] : [])] : [narrate]
      const plot =
        k === 0
          ? `${sceneOf(s)}，${AVATAR}正对镜头站立，神情关切地看向观众，说出台词1的内容。`
          : DETAIL_PLOTS[(k - 1) % DETAIL_PLOTS.length](product)
      out.push({ id: `${s.id}-f${k}`, act: a, start: t, end: t + sec, plot, lines, lens: LENS[(a + k) % LENS.length], photo: PHOTO[(a + k) % PHOTO.length], lock: `[${AVATAR}]形象一致性锁定；[${product}]产品外观锁定`, negative: NEGATIVE, sfx: SFX[i % SFX.length] })
      t += sec
    }
  })
  return out
}
const lineText = (f: Frame) => f.lines.map((l, i) => `台词${String(i + 1).padStart(2, '0')} @${l.who} ${l.tone}：「${l.text}」`).join('\n')
/** AI 分镜助手（演示）：按需求关键词改写各分镜的对应字段；changes.shot 为分镜序号（1 起） */
export function reviseFrames(prompt: string, frames: Frame[]) {
  const wantLine = /台词|口播|文案|话术|口语|语气/.test(prompt)
  const wantShort = /短|精简|简洁|压缩/.test(prompt)
  const wantLens = /镜头|运镜|景别|机位|节奏|紧凑/.test(prompt)
  const wantPhoto = /光|摄影|色温|景深|质感/.test(prompt)
  const wantPlot = /画面|剧情|场景|氛围|开场|吸引|钩子/.test(prompt)
  const wantSfx = /音效|音乐|BGM|声音/i.test(prompt)
  const wantNeg = /负面|避免|禁止|不要/.test(prompt)
  const none = ![wantLine, wantShort, wantLens, wantPhoto, wantPlot, wantSfx, wantNeg].some(Boolean)
  const changes: Change[] = []
  const next = frames.map((f, i) => {
    let g = f
    const set = <K extends keyof Frame>(field: string, k: K, v: Frame[K], show: (x: Frame) => string) => {
      if (v === g[k]) return
      const before = show(g)
      g = { ...g, [k]: v }
      changes.push({ shot: i + 1, field, before, after: show(g) })
    }
    if (wantLine || wantShort || (none && i === 0))
      set(
        '台词',
        'lines',
        g.lines.map((l) => ({ ...l, text: wantShort ? `${strip(l.text).split(/[，,]/)[0].replace(/[。！？!?]+$/, '')}！` : l.who === AVATAR ? HOOKS[i % HOOKS.length] + strip(l.text) : l.text })),
        lineText,
      )
    const hook = '开场 1 秒内给出强视觉钩子，'
    if ((wantPlot || none) && i === 0 && !g.plot.startsWith(hook)) set('画面剧情', 'plot', hook + g.plot, (x) => x.plot)
    if (wantLens && !g.lens.includes('节奏更紧凑')) set('镜头语言', 'lens', `${g.lens}，切换节奏更紧凑`, (x) => x.lens)
    if (wantPhoto && !g.photo.includes('轮廓光')) set('摄影技术', 'photo', `${g.photo}，加强轮廓光提升质感`, (x) => x.photo)
    if (wantSfx && !g.sfx.includes('鼓点')) set('音效', 'sfx', `${g.sfx}，叠加轻快鼓点`, (x) => x.sfx)
    if (wantNeg && !g.negative.includes('闪烁')) set('负面约束', 'negative', `${g.negative}；避免画面闪烁与跳帧`, (x) => x.negative)
    return g
  })
  const focus = [wantLine && '台词', wantShort && '精简', wantLens && '镜头语言', wantPhoto && '摄影技术', wantPlot && '画面剧情', wantSfx && '音效', wantNeg && '负面约束'].filter(Boolean).join('、') || '整体表现'
  const steps = [`读取 ${frames.length} 个分镜`, `理解需求：优化${focus}`, ...changes.slice(0, 6).map((c) => `改写${frameNo(c.shot - 1)}的${c.field}`), ...(changes.length > 6 ? [`改写其余 ${changes.length - 6} 处`] : []), '检查前后镜头衔接']
  return { steps, changes, frames: next }
}
