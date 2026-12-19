import { availability, normalize, retrieve, scriptLines, uid, type Base, type Reference, type Scope } from '../knowledge/model'

export type Sources = {
  product?: { id: string; name: string }
  report?: { name: string; opening: string }
  materials: string[]
  skill?: string
}
export type Scene = { name: string; start: number; end: number; visual: string; voice: string }
export type Script = {
  product: string
  duration: number
  scenes: Scene[]
  references: Reference[]
  scope: Scope
  projectId?: string
}
export type Turn = {
  id: string
  request: string
  sources: Sources
  response: string
  script?: Script
  readyAt: number
}
export type Task = { id: string; title: string; updated: number; scope: Scope; turns: Turn[] }

export function productsOf(bases: Base[], scope: Scope) {
  const names = new Set<string>()
  for (const base of bases) {
    if (scope && !scope.includes(base.id)) continue
    for (const doc of base.docs) {
      for (const point of doc.points) {
        if (point.product && availability(point) === '已启用') names.add(point.product)
      }
    }
  }
  return [...names]
}

function subjectOf(request: string, products: string[]) {
  const text = normalize(request)
  const known = products.find(p => text.includes(normalize(p))) ||
    products.find(p => p.length >= 5 && text.includes(normalize(p.slice(2)))) ||
    products.find(p => p.length >= 6 && text.includes(normalize(p.slice(0, 2) + p.slice(-3))))
  if (known) return known
  const quoted = request.match(/[《「“](.{1,32}?)[》」”]/)?.[1]
  if (quoted) return quoted
  const line = request.replace(/^(?:请|帮我|给我|麻烦你|我想要?|我要|我想)+/, '').trim()
  const explicit = line.match(/(?:商品(?:名|名称)?[是：:]|产品(?:名|名称)?[是：:]|改成介绍|换成|关于|为|给|围绕|推广)\s*([^，。！、\s]{2,24}?)(?:写|拍|创作|做|生成|设计|的|，|。|$)/)?.[1]
  const simple = (explicit || line).replace(/^(?:来|写|做|拍|一[条个部支]|关于|介绍|制作|生成|\d+\s*秒|的|\s)+/, '')
    .replace(/(?:的|种草|营销|带货|口播|短视频|视频|广告|脚本|文案|[。！\s])+$/, '')
  if (/^(你好.*|您好.*|嗨|在吗|开始|谢谢.*|商品|产品|新品|爆款|抖音|小红书|快手|hi|hello)$/i.test(simple)) return ''
  return simple.length >= 2 && simple.length <= 20 && !/帮我|脚本|视频|带货|种草|短剧|故事|口播|风格|开场|钩子|剪|分镜|版本|节奏|改|一点|更|时长|压缩|重写|通用|继续|秒|知识库|[，。？?]/.test(simple) ? simple : ''
}

export function suggest(bases: Base[], scope: Scope) {
  const product = scope?.length ? productsOf(bases, scope)[0] : undefined
  return [
    product ? `为「${product}」写一条 30 秒带货短视频脚本。` : '帮我写一条爆款短剧带货视频脚本。',
    '写一条适合口播、节奏快的带货短视频脚本。',
    '打造一条高级氛围感种草脚本，适配美妆、精致好物。',
    '来个轻松小故事带货脚本，不硬推，观众愿意看完。',
  ]
}

export function scriptText(script: Script) {
  return [`${script.product} · ${script.duration} 秒视频脚本`, ...script.scenes.map(s =>
    `${s.start}–${s.end}s  ${s.name}\n画面：${s.visual}\n口播：${s.voice}`)].join('\n\n')
}

// 本地演示：沿用当前任务的主题与创作要求，每一版独立检索，旧版本保留当时的引用。
export function reply(task: Task, request: string, sources: Sources, bases: Base[], fileText = ''): Turn {
  const turn = { id: uid(), request, sources, readyAt: Date.now() + 900 }
  const previous = task.turns[task.turns.length - 1]
  const last = previous?.script
  const names = productsOf(bases, task.scope)
  const typed = subjectOf(request, names)
  const changing = /换成|换个商品|产品名|商品名|为.+写|关于|推广/.test(request)
  const product = sources.product?.name || (changing || !last || names.includes(typed) ? typed : '') || last?.product ||
    subjectOf(fileText.slice(0, 80), names) || (task.scope?.length && names.length === 1 ? names[0] : '')
  if (!product && !/通用|直接生成|先写|不用商品/.test(request) && !last && !sources.materials.length && !sources.report) {
    return { ...turn, response: '这条视频想拍什么商品或主题？可以直接告诉我名称，或用 @ 从商品库选择。如果有目标人群、平台和时长要求，也可以一起告诉我。' }
  }
  const subject = product || '这款商品'
  const context = [...task.turns.map(t => t.request), request].join('\n').slice(-1800)
  const seconds = [...(last ? request : context).matchAll(/(\d+)\s*(秒|s|分钟)/gi)].pop()
  const duration = seconds ? Math.min(180, Math.max(6, Number(seconds[1]) * (seconds[2] === '分钟' ? 60 : 1))) :
    /精简|短一点|缩短/.test(request) ? Math.max(6, Math.round((last?.duration ?? 30) / 2)) : last?.duration ?? 30
  const prompt = `${context} ${sources.skill ?? ''} ${fileText.slice(0, 300)}`
  const references = retrieve(bases, subject, prompt, task.scope)
  const lines = scriptLines(references, subject)
  const style = `${sources.skill ?? ''} ${context}`
  const format = [...style.matchAll(/故事|短剧|对谈|问答|对话|快节奏|节奏快|快切|口播|氛围感/g)].pop()?.[0] ?? ''
  const story = /故事|短剧|对谈|问答|对话/.test(format)
  const fast = /快节奏|节奏快|快切|口播/.test(format)
  const soft = /不硬推|不要促销|自然一点|别硬推|不要硬广|氛围感|种草/.test(style)
  const alternate = /换.*开[头场]|钩子|反差|再来|重写/.test(request) || (!last && /反差/.test(style))
  const keepOpening = last && product === last.product && !alternate && !/口播|故事|短剧|开场|开头|语气|口语|风格/.test(request)
  const intro = story ? '两位朋友准备出门，其中一人叫住对方，镜头跟随视线切到商品' :
    fast ? '正面半身口播，前三秒快切商品全貌和手部动作' : '窗边自然光，镜头从日常场景缓缓推进到主体'
  const opener = keepOpening ? last.scenes[0].voice : alternate ? `看${subject}，先别急着看外观。试试这个动作。` :
    story ? `等一下，你今天怎么又带了${subject}？` : fast || /口语/.test(style) ? `聊聊${subject}，先看这处细节。` : lines.opening
  const short = duration <= 15
  const closing = soft ? (short ? '你会怎么用它？' : '如果是你，会在哪个场景用到它？评论区聊聊吧。') :
    short ? lines.closing.replace('想了解具体规格，点开商品详情看看吧。', '规格看详情页。') : lines.closing
  const material = sources.materials.length ? `穿插素材「${sources.materials.join('、')}」。` : ''
  const first = Math.max(2, Math.round(duration * 0.2))
  const end = duration - Math.max(2, Math.round(duration * 0.22))
  const scenes: Scene[] = [
    { name: story ? '剧情开场' : '开场钩子', start: 0, end: first, voice: opener,
      visual: [sources.report?.opening, sources.skill, intro, lines.scene].filter(Boolean).join('。') },
    { name: '细节展示', start: first, end, voice: story ? `你看，${lines.body}` : lines.body,
      visual: `${material}近景实拍${subject}，跟拍实际使用过程，定格关键细节。${lines.direction}` },
    { name: soft ? '互动收尾' : '行动引导', start: end, end: duration, voice: closing,
      visual: `镜头拉远，回到开场场景，定格${subject}全貌。${lines.review ? `发布前核对：${lines.review}` : ''}` },
  ]
  const response = last ? `保留${product === last.product ? '原来的主题' : '之前的创作要求'}，${alternate ? '换了一个开场，' : ''}这版按 ${duration} 秒重新安排了镜头。` :
    `我把「${subject}」的脚本拆成了三个拍摄段落，${story ? '用人物对话把商品带进故事。' : '先吸引注意，再展示细节，最后给观众一个行动提示。'}`
  return { ...turn, response, script: { product: subject, scenes, duration, scope: task.scope,
    references: soft ? references.filter(p => p.kind !== '价格优惠') : references } }
}
