/**
 * 逆向工坊步骤 · 数据模型（演示数据由「选择爆款」的拆解结果派生；接入接口后替换 buildScripts / aiRevise）。
 * - 素材（Mat）：左栏「素材选择」中添加的图片 / 数字人，供绑定元素与脚本 @ 引用；
 * - 全局绑定元素（BindEl）：拆解得到的人物 / 商品 / 场景，可重命名（同步脚本文字）与绑定素材；
 * - 分镜脚本（ShotScript）：每幕（片段）下的分镜脚本，文本中以纯文本「@名称」存储素材 / 台词引用，编辑时以标签回显。
 */
import { fmtSec } from '../element/analyze'
import { ELEMENT_TONE } from '@/aurora-kit'
import { EL_NAME, oid, type Act, type ElType, type Element, type ElementOp } from '../element/workshopData'

export type MatKind = 'image' | 'human'
export const MAT_NAME: Record<MatKind, string> = { image: '图片', human: '数字人' }
export type Mat = {
  id: string
  kind: MatKind
  name: string
  desc: string
  thumb?: string
  /** 数字人形象与音色信息（自主创作素材面板使用） */
  gender?: string
  age?: string
  look?: string
  voice?: string
  voiceId?: string
  voiceFile?: string
  /** 来源素材 id（素材库选择时去重） */
  asset?: string
  /** AI 生图中 */
  generating?: boolean
}

export type BindType = Exclude<ElType, 'voice'>
export type BindEl = { id: string; type: BindType; typeName: string; /** 当前名称（可重命名） */ name: string; /** 拆解出的原名称 */ original: string; acts: string[]; /** 绑定的素材 id（可多选，按绑定顺序） */ bound?: string[] }

/** 元素已绑定的素材（按绑定顺序，忽略已删除的素材） */
export const boundMats = (e: Pick<BindEl, 'bound'>, mats: Mat[]) => (e.bound ?? []).flatMap((id) => mats.filter((m) => m.id === id))

export type Line = { id: string; text: string }
export type ShotScript = { no: number; name: string; start: number; end: number; /** 分镜镜头 */ camera: string; /** 画面描述 */ desc: string; lines: Line[]; /** 脚本中单独移除的绑定素材标签「字段:元素id:素材id」（字段为 camera / desc / 台词 id），不影响全局绑定 */ hidden?: string[] }

/** 某字段中已移除的绑定素材标签「元素id:素材id」 */
export const hiddenIn = (s: ShotScript, field: string) => (s.hidden ?? []).flatMap((k) => (k.startsWith(`${field}:`) ? [k.slice(field.length + 1)] : []))
export type Scripts = Record<string, ShotScript[]>
export type ScriptField = 'camera' | 'desc' | 'line'

/** 元素名称高亮色 / 绑定胶囊（与元素类型标签同色，统一取 ELEMENT_TONE） */
export const EL_TEXT: Record<BindType, string> = { character: ELEMENT_TONE.character.text, product: ELEMENT_TONE.product.text, scene: ELEMENT_TONE.scene.text }
export const EL_CHIP: Record<BindType, string> = { character: ELEMENT_TONE.character.tint, product: ELEMENT_TONE.product.tint, scene: ELEMENT_TONE.scene.tint }

/** 台词按顺序命名：台词1、台词2…（每幕内连续编号） */
export const lineNames = (shots: ShotScript[]) => {
  const m = new Map<string, string>()
  shots.flatMap((s) => s.lines).forEach((l, i) => m.set(l.id, `台词${i + 1}`))
  return m
}

const SIZES = ['近景', '中景', '特写', '全景']

/** 由元素工坊的幕与元素构建全局绑定元素与分镜脚本 */
export function buildScripts(acts: Act[], elements: Element[]): { els: BindEl[]; scripts: Scripts } {
  const els: BindEl[] = elements.filter((e): e is Element & { type: BindType } => e.type !== 'voice').map((e) => ({ id: e.id, type: e.type, typeName: EL_NAME[e.type], name: e.original, original: e.original, acts: e.acts }))
  let k = 0
  const scripts: Scripts = Object.fromEntries(
    acts.map((a) => {
      const inAct = (t: BindType) => els.find((e) => e.type === t && e.acts.includes(a.id))?.name
      const ch = inAct('character')
      const pr = inAct('product')
      const sc = inAct('scene')
      let n = 0
      const shots = a.shots.map((s, i): ShotScript => {
        const focus = (i % 2 ? pr : ch) ?? ch ?? pr ?? sc ?? '主体'
        let desc = s.desc
        if (ch) desc = desc.includes('人物') ? desc.replace('人物', ch) : `${ch}出镜，${desc}`
        if (pr) desc = desc.includes('产品') ? desc.replace('产品', pr) : desc
        if (sc && i === 0) desc = `${sc}中，${desc}`
        const lines = s.voice ? [{ id: oid('ln'), text: s.voice }] : []
        if (lines.length) desc += `，口播 @台词${(n += 1)}`
        return { no: s.no, name: s.action, start: s.start, end: s.end, camera: `${SIZES[k++ % SIZES.length]} · ${s.camera}，聚焦${focus}`, desc, lines }
      })
      return [a.id, shots]
    }),
  )
  return { els, scripts }
}

/** 将脚本中所有文字字段做一次替换（重命名元素 / 素材时同步） */
export function replaceText(scripts: Scripts, from: string, to: string): Scripts {
  if (!from || from === to) return scripts
  const r = (t: string) => t.split(from).join(to)
  return Object.fromEntries(Object.entries(scripts).map(([id, shots]) => [id, shots.map((s) => ({ ...s, camera: r(s.camera), desc: r(s.desc), lines: s.lines.map((l) => ({ ...l, text: r(l.text) })) }))]))
}

/** 片段的生成参数：口播 = 全部台词；元素操作 = 已绑定素材的元素替换 */
export const voiceOf = (shots: ShotScript[]) => shots.flatMap((s) => s.lines.map((l) => l.text)).join('')
export function opsOf(actId: string, els: BindEl[], mats: Mat[]): ElementOp[] {
  return els.flatMap((e) => (e.acts.includes(actId) ? boundMats(e, mats).map((m) => ({ id: oid(), type: 'replace' as const, target: e.name, material: { name: m.name, thumb: m.thumb }, materialDesc: m.name, source: e.id })) : []))
}
export const fmtShot = (s: ShotScript) => `#${String(s.no).padStart(2, '0')}`
export const fmtShotRange = (shots: ShotScript[]) => (shots.length ? `${fmtSec(shots[0].start)} - ${fmtSec(shots[shots.length - 1].end)}` : '')

/* ================= AI 脚本助手（演示：按需求关键词改写当前幕脚本） ================= */

export type Change = { shot: number; field: string; before: string; after: string }
export type Revision = { steps: string[]; changes: Change[]; shots: ShotScript[] }

const HOOKS = ['家人们注意了，', '说真的，', '你看，', '重点来了，']
const strip = (t: string) => HOOKS.reduce((s, h) => (s.startsWith(h) ? s.slice(h.length) : s), t)
const NEXT_SIZE: Record<string, string> = { 近景: '特写', 中景: '近景', 特写: '近景', 全景: '中景' }

export function aiRevise(prompt: string, act: Act, shots: ShotScript[]): Revision {
  const p = prompt
  const wantLine = /台词|口播|文案|话术|口语|语气/.test(p)
  const wantShort = /短|精简|简洁|压缩/.test(p)
  const wantCam = /镜头|运镜|景别|节奏|紧凑/.test(p)
  const wantDesc = /画面|描述|场景|氛围|开场|吸引|钩子|质感/.test(p)
  const none = !wantLine && !wantShort && !wantCam && !wantDesc
  const names = lineNames(shots)
  const changes: Change[] = []
  const next = shots.map((s, i) => {
    let { camera, desc } = s
    const lines = s.lines.map((l) => {
      let t = l.text
      if (wantShort) t = `${strip(t).split(/[，,]/)[0].replace(/[。！？!?]+$/, '')}！`
      else if (wantLine || (none && i === 0)) t = HOOKS[i % HOOKS.length] + strip(t)
      if (t !== l.text) changes.push({ shot: s.no, field: names.get(l.id) ?? '台词', before: l.text, after: t })
      return t === l.text ? l : { ...l, text: t }
    })
    if (wantCam) {
      const [size] = camera.split(' · ')
      const to = NEXT_SIZE[size]
      const c = to ? camera.replace(size, to) : camera
      camera = c.includes('节奏更紧凑') ? c : `${c}，节奏更紧凑`
    }
    if (wantDesc || (none && i === 0)) {
      const add = i === 0 ? '开场 1 秒内给出强视觉钩子' : '光线更通透，突出质感细节'
      if (!desc.includes(add)) desc = i === 0 ? `${add}，${desc}` : `${desc}，${add}`
    }
    if (camera !== s.camera) changes.push({ shot: s.no, field: '分镜镜头', before: s.camera, after: camera })
    if (desc !== s.desc) changes.push({ shot: s.no, field: '画面描述', before: s.desc, after: desc })
    return { ...s, camera, desc, lines }
  })
  const focus = [wantLine && '台词', wantShort && '精简', wantCam && '镜头节奏', wantDesc && '画面描述'].filter(Boolean).join('、') || '整体表现'
  const steps = [`读取片段 ${act.no} 的 ${shots.length} 个分镜脚本`, `理解需求：优化${focus}`, ...changes.map((c) => `修改分镜 #${String(c.shot).padStart(2, '0')} 的${c.field}`), '检查元素名称与台词引用']
  return { steps, changes, shots: next }
}
