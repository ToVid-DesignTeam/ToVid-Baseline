import type { Ratio, SliceBind, SliceConfig, SliceResult } from './data'

/**
 * 切片裂变 · 脚本预览的数据模型：根据参数配置同步生成「场景数 × 单场景条数」条差异化脚本。
 * 每条脚本由四个叙事段落组成：前置铺垫（可编辑）/ 核心镜头（固定植入，不可编辑）/ 卖点种草（可编辑）/ 带货转化（可编辑）；
 * 核心镜头按解析结果 insertAt 插入第 2 或第 3 段。生成过程为确定性伪随机，同一配置得到同一批脚本。
 */
export type BlockKind = 'setup' | 'core' | 'points' | 'convert'
export const BLOCK: Record<BlockKind, { name: string; tone: 'violet' | 'accent' | 'pink' | 'warning'; editable: boolean }> = {
  setup: { name: '前置铺垫', tone: 'violet', editable: true },
  core: { name: '核心镜头', tone: 'accent', editable: false },
  points: { name: '卖点种草', tone: 'pink', editable: true },
  convert: { name: '带货转化', tone: 'warning', editable: true },
}

export type BoardState = 'idle' | 'loading' | 'done'
export type Shot = { id: string; text: string; board: BoardState; img?: string }
export type Block = { kind: BlockKind; shots: Shot[] }
export type Script = { id: string; no: number; scene: number; idx: number; style: string; dur: number; blocks: Block[] }
export type Scene = { no: number; name: string; scripts: Script[] }

/** 场景池：场景数超过池容量时循环取用并追加序号 */
const SCENES = [
  { name: '高山采摘场景', env: '清晨的高山果园里薄雾未散', verb: '摘' },
  { name: '厨房备餐场景', env: '午后阳光洒在厨房台面上', verb: '切' },
  { name: '客厅分享场景', env: '温馨的客厅里，一家人围坐在茶几旁', verb: '分' },
  { name: '户外露营场景', env: '露营地的帐篷外，野餐垫刚刚铺好', verb: '拿' },
  { name: '办公下午茶场景', env: '工位旁的下午茶时间，同事们凑了过来', verb: '尝' },
  { name: '直播间开箱场景', env: '直播间灯光亮起，桌上摆着刚到的快递箱', verb: '拆' },
  { name: '清晨早餐场景', env: '清晨的餐桌上，早餐刚刚摆好', verb: '尝' },
  { name: '街头探店场景', env: '热闹的街头，镜头跟随脚步走进小店', verb: '挑' },
]

/** 风格 → 开场钩子 */
const HOOK: Record<string, (p: string) => string> = {
  痛点暴击型: (p) => `还在为买不到好${p}发愁？`,
  福利钩子型: () => '今天这波福利，错过真的要再等一年',
  对比反差型: () => '同样的价格，差别居然这么大',
  沉浸式种草型: () => '跟我一起感受一下这份新鲜',
  剧情故事型: () => '那天我差点就错过了它……',
  测评开箱型: () => '花了一周时间，帮你们测出了答案',
  清单合集型: () => '这 3 个理由，让我回购了 5 次',
  教程教学型: (p) => `教你一招，一眼挑出好${p}`,
  快切爆点型: () => '3 秒告诉你它为什么卖爆了',
  慢镜头氛围感型: () => '慢下来，看看它最美的样子',
  递进加速型: () => '一开始我也不信，直到亲口尝了……',
  循环钩子型: () => '看到最后，你一定会回来再看一遍',
}

type Ctx = { env: string; verb: string; persona: string; product: string; hook: string; audience: string; price: string; guide: string }

const SETUP: ((c: Ctx) => string)[] = [
  (c) => `${c.env}，${c.persona}对着镜头开场：“${c.hook}”`,
  (c) => `近景特写${c.persona}的表情，字幕弹出「${c.hook}」，3 秒内抓住注意力`,
  (c) => `${c.env}，镜头缓缓推近，交代${c.audience}日常遇到的小烦恼`,
  (c) => `快切两组画面：普通货与${c.product}并排出现，制造对比悬念`,
  (c) => `${c.persona}拿起${c.product}，压低声音说：“今天带大家看看我的私藏好物”`,
]
const POINTS: ((c: Ctx, k: string[]) => string)[] = [
  (c, k) => `特写展示${c.product}，字幕依次弹出「${k.join('」「')}」`,
  (c, k) => `${c.persona}边${c.verb}边介绍：“${k[0]}${k[1] ? `，而且${k[1]}` : ''}，真的超出预期”`,
  (c, k) => `微距镜头扫过细节，突出${k.join('、')}，配合轻快的音效卡点`,
  (c, k) => `分屏对比：左边普通款，右边${c.product}，${k[0]}一目了然`,
]
const CONVERT: ((c: Ctx) => string)[] = [
  (c) => `${c.persona}举起${c.product}看向镜头：“${c.price}${c.guide}”`,
  (c) => `${c.product}全家福摆拍，价格字幕放大弹出，口播：“${c.price}${c.guide}”`,
  (c) => `镜头拉远收尾，${c.persona}挥手：“${c.price}${c.guide}，我们下期见”`,
]

/** 确定性伪随机 [0, 1) */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}
const pick = <T>(arr: T[], seed: number) => arr[Math.floor(rnd(seed) * arr.length)]

/** 分镜画板演示图（Unsplash） */
const BOARD_IMGS = ['photo-1533330265487-9d2bd48b57e4', 'photo-1518567283970-1be575199348', 'photo-1791821797540-094b263616a8', 'photo-1786106985949-ca715e5c7d1b', 'photo-1786061770150-d4d9760c8667', 'photo-1762474453560-5cf30f20bc8e', 'photo-1652800592472-9b5598b3d3c3', 'photo-1464257000276-bf158cf6c2e9']
const BOARD_SIZE: Record<Ratio, [number, number]> = { '21:9': [640, 274], '16:9': [640, 360], '4:3': [480, 360], '1:1': [480, 480], '3:4': [360, 480], '9:16': [360, 640] }
export const ratioCss = (r: Ratio) => r.replace(':', ' / ')
/** 画板图：每次（重新）生成换一张 */
export const boardImg = (ratio: Ratio, seed: number) => {
  const [w, h] = BOARD_SIZE[ratio]
  return `https://images.unsplash.com/${BOARD_IMGS[Math.floor(rnd(seed) * BOARD_IMGS.length)]}?auto=format&fit=crop&w=${w}&h=${h}&q=70`
}

const first = (s: string, fb: string) => s.split(/[，,。.;；\n]/)[0].trim().slice(0, 16) || fb
const n = (s: string) => (s === '' ? 0 : Number(s))

/** 脚本时长 = 生成视频时长 + 原视频时长 */
export const scriptDur = (config: SliceConfig, source: number) => n(config.gen) + Math.max(1, Math.round(source))
/** 单条消耗：与元素工坊一致，按最终视频时长计 */
export const scriptCost = (dur: number) => Math.max(10, Math.ceil(dur) * 6)

export const sceneName = (i: number) => {
  const s = SCENES[i % SCENES.length]
  const round = Math.floor(i / SCENES.length)
  return round ? `${s.name} ${round + 1}` : s.name
}
export const scriptLabel = (s: Script) => `场景${s.scene + 1} · 脚本${s.idx}`

export function buildScenes(result: SliceResult, bind: SliceBind, config: SliceConfig): Scene[] {
  const { parse, excluded } = result
  const product = first(bind.name, '') || first(parse.product, '这款好物')
  const persona = first(bind.persona, '主播')
  const keys = parse.keywords.filter((k) => !excluded.includes(k))
  const kw = keys.length ? keys : [`${product}品质好`]
  const price = bind.price.replace(/[元¥￥\s]/g, '')
  const guide = bind.guide.trim().replace(/[。.!！]+$/, '') || '点击左下角小黄车'
  const dur = scriptDur(config, result.video.duration)
  const styles = config.styles.length ? config.styles : ['痛点暴击型']
  const per = n(config.perScene)
  let no = 0

  return Array.from({ length: n(config.scenes) }, (_, si) => {
    const env = SCENES[si % SCENES.length]
    const scripts = Array.from({ length: per }, (_, ii): Script => {
      no++
      const seed = no * 131 + si * 17
      const style = styles[(si * per + ii) % styles.length]
      const ctx: Ctx = { env: env.env, verb: env.verb, persona, product, hook: (HOOK[style] ?? HOOK['痛点暴击型'])(product), audience: bind.audience.trim() || '大家', price: price ? `到手价只要 ${price} 元，` : '', guide }
      const id = `sc${no}`
      const shot = (kind: BlockKind, i: number, text: string): Shot => ({ id: `${id}-${kind}${i}`, text, board: 'idle' })
      // 前置铺垫 1–3 个分镜、卖点种草 1–2 个分镜，模板不重复
      const setupN = 1 + Math.floor(rnd(seed + 1) * 3)
      const setupStart = Math.floor(rnd(seed + 2) * SETUP.length)
      const setup = Array.from({ length: setupN }, (_, i) => shot('setup', i, SETUP[(setupStart + i) % SETUP.length](ctx)))
      const pointN = kw.length > 1 ? 1 + Math.floor(rnd(seed + 3) * 2) : 1
      const pointStart = Math.floor(rnd(seed + 4) * POINTS.length)
      const points = Array.from({ length: pointN }, (_, i) => {
        const at = (no + i * 2) % kw.length
        const k = [kw[at], kw[(at + 1) % kw.length]].filter((x, j, a) => a.indexOf(x) === j)
        return shot('points', i, POINTS[(pointStart + i) % POINTS.length](ctx, k))
      })
      const core = [shot('core', 0, parse.action || `${persona}${env.verb}${product}的核心动作`)]
      const convert = [shot('convert', 0, pick(CONVERT, seed + 5)(ctx))]
      const blocks: Block[] =
        parse.insertAt >= 3
          ? [
              { kind: 'setup', shots: setup },
              { kind: 'points', shots: points },
              { kind: 'core', shots: core },
              { kind: 'convert', shots: convert },
            ]
          : [
              { kind: 'setup', shots: setup },
              { kind: 'core', shots: core },
              { kind: 'points', shots: points },
              { kind: 'convert', shots: convert },
            ]
      return { id, no, scene: si, idx: ii + 1, style, dur, blocks }
    })
    return { no: si + 1, name: sceneName(si), scripts }
  })
}

/** 导出纯文本：每条脚本按段落列出分镜文案 */
export function exportText(scenes: Scene[], ids: Set<string>) {
  const out: string[] = []
  for (const sc of scenes)
    for (const s of sc.scripts) {
      if (!ids.has(s.id)) continue
      let i = 0
      out.push(`【场景${sc.no}：${sc.name} · 脚本${s.idx}】${s.style} · ${s.dur}s`)
      for (const b of s.blocks) {
        out.push(`  ${BLOCK[b.kind].name}${b.kind === 'core' ? '（固定植入）' : ''}`)
        for (const sh of b.shots) out.push(`    ${++i}. ${sh.text}`)
      }
      out.push('')
    }
  return out.join('\n')
}
