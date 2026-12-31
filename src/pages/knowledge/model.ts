export const types = ['商品事实', '品牌规范', '营销方法', '价格优惠', '合规规则', '业务资料'] as const
type Kind = typeof types[number]
export type KnowledgeImage = { id: 'sleeve' | 'storyboard'; alt: string }
export type Source = {
  title: string
  content: string
  image?: KnowledgeImage
  location: string
  kind: Kind
  product?: string
}
export type KnowledgeCreator = { id: string; name: string }
export type Point = Source & { id: string; updated: number; edited?: boolean; manual?: boolean; creator?: KnowledgeCreator }
export type Doc = {
  id: string
  name: string
  uploaded: number
  creator?: KnowledgeCreator
  sizeBytes?: number
  state: '待解析' | '解析中' | '已完成' | '解析失败'
  source: Source[]
  points: Point[]
  deletedPointLocations?: string[]
  error?: string
  simulated?: boolean
}
export type Base = {
  id: string
  name: string
  englishName?: string
  description: string
  scope: string
  updated: number
  docs: Doc[]
}
export type Entry = { base: Base; doc: Doc }
export const GENERAL_BASE_IDS: readonly string[] = ['creative', 'examples-live']
export const isGeneralBase = (id: string) => GENERAL_BASE_IDS.includes(id)
export const uid = () => crypto.randomUUID()
export const formatTime = (time: number) => new Date(time).toLocaleString('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
}).replace(/\//g, '-')
export const pointCount = (base: Base) => base.docs.reduce((n, d) => n + d.points.length, 0)
export const fileType = (name: string) => /\.faq\.xlsx$/i.test(name) ? 'FAQ.XLSX' : name.split('.').pop()!.toUpperCase()
export const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s/g, '')

export function extract(source: Source[], updated: number): Point[] {
  return source.map(item => ({ ...item, id: uid(), updated }))
}

const sun = '山岚轻羽防晒衣'
const exampleCreators: KnowledgeCreator[] = [
  { id: 'm2', name: '周晓雯' },
  { id: 'm3', name: '陈一帆' },
  { id: 'm4', name: '许诺' },
]

function exampleCreator(name: string) {
  const index = Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return exampleCreators[index % exampleCreators.length]
}

type Row = [Kind, string, string, string?]
function paragraphs(rows: Row[]) {
  return rows.map(([kind, title, content, product], i): Source => ({
    title, kind, content, product, location: `第 ${i + 1} 段`,
  }))
}

function seedBuilder() {
  const now = Date.now()
  let n = 0
  const doc = (name: string, rows: Row[], error?: string): Doc => {
    const uploaded = now - (++n * 4 + 1) * 3600000
    const source = paragraphs(rows)
    return {
      id: uid(), name, uploaded, source, error, creator: exampleCreator(name),
      state: error ? '解析失败' : '已完成', points: error ? [] : extract(source, uploaded),
    }
  }
  const base = (id: string, name: string, scope: string, description: string, docs: Doc[]): Base =>
    ({ id, name, scope, description, updated: docs[0].uploaded, docs })
  return { base, doc }
}

export function seedBases(): Base[] {
  const { base, doc } = seedBuilder()
  return withFormatExamples([
    base('brand', '山岚电商运营知识库', '户外服饰', '统一品牌表达、商品卖点和活动口径，用于短视频脚本与直播带货。', [
      doc('商品事实表（SKU 卖点表）.xlsx', [
        ['商品事实', '轻羽防晒衣 · 面料成分', '轻羽防晒衣采用 88% 锦纶和 12% 氨纶，袖口设有拇指孔。', sun],
        ['商品事实', '防晒性能与检测依据', '轻羽防晒衣的面料实测 UPF 50+，依据送检报告 SL-UV01，仅限此款面料。', sun],
        ['商品事实', '远山冲锋衣 · 结构', '远山冲锋衣使用三层复合面料，腋下带双向通风拉链。', '山岚远山冲锋衣'],
      ]),
      doc('品牌语气与称呼规范.pdf', [
        ['品牌规范', '用户称呼与语气', '称呼用户为「山友」，像一位熟悉路线的朋友，语气真诚、克制，不用「家人们」。'],
        ['品牌规范', '品牌口号', '片尾使用「山岚，陪你走到风里」，不增加夸张修饰。'],
      ]),
      doc('品牌手册与人群画像.docx', [
        ['品牌规范', '城市轻户外人群', '核心用户是 25–35 岁的城市通勤者，偏爱周末短途徒步和轻量装备。'],
        ['品牌规范', '使用场景', '用同一件衣服串联工作日骑行通勤和周末徒步，强调场景切换。'],
      ]),
      doc('视觉规范.pdf', [
        ['品牌规范', '户外取景规范', '使用自然光和低饱和山林背景，优先实拍衣料纹理。'],
        ['品牌规范', '标志留白', '品牌标志四周留出一个字标高度，不拉伸或遮挡。'],
      ]),
      doc('机制卡（价格与优惠）.xlsx', [
        ['价格优惠', '轻羽防晒衣 · 春日活动', '到手价 169 元，不叠加店铺券。有效期 2024-03-01 至 2024-03-15。', sun],
        ['合规规则', '日常价格口径', '非活动期不承诺到手价，提示用户以商品详情页实时价格为准。'],
      ]),
      doc('用户原话与差评库.csv', [
        ['业务资料', '骑行通勤的顾虑', '「骑车上班最怕袖子往上跑，手背又晒到了。」', sun],
        ['业务资料', '尺码咨询', '建议先看平铺胸围和袖长，再根据内搭厚度选择尺码。', sun],
      ]),
      doc('禁用词与功效边界.docx', [
        ['合规规则', '防晒宣传边界', '不使用「完全阻隔紫外线」「绝对防晒」等表达，仅引用有检测依据的指标。', sun],
        ['合规规则', '禁用极限词', '不得使用「全网第一」「史上最低」等无依据的排他性表述。'],
      ]),
    ]),
    base('creative', '短视频创作方法库', '内容创作', '沉淀高转化的开场钩子、口播结构和分镜脚本，指导商品拍摄。', [
      doc('爆款公式与标杆脚本.docx', [
        ['营销方法', '商品演示脚本结构', '前 3 秒提出使用困扰，中段用特写演示细节，结尾引导查看规格。'],
        ['营销方法', '短视频结尾引导', '留出两秒展示完整商品，口播邀请观众在评论区说出使用场景。'],
      ]),
      doc('爆款拆解与钩子库.md', [
        ['营销方法', '对比式开场', '用同一机位呈现两种使用方式，避免将不同环境下的效果直接对比。'],
        ['营销方法', '通勤场景钩子', '从出门收拾背包的动作切入，快速交代一天要经历的场景。'],
      ]),
      doc('达人拍摄分镜清单.pdf', [
        ['营销方法', '口播镜头节奏', '每句只讲一个信息点，手部动作和口播对应，细节特写停留两秒。'],
      ]),
    ]),
    base('rules', '渠道投放与合规库', '平台运营', '管理达人素材授权、平台发布规范和投放规则，降低内容违规风险。', [
      doc('平台规则与达人素材规范.pdf', [
        ['合规规则', '抖音带货字幕', '推广视频字幕不得遮挡商品关键信息，口播与商品详情页保持一致。'],
        ['合规规则', '小红书合作标注', '商业合作笔记须按平台要求进行合作报备，并保留品牌授权凭证。'],
      ]),
      doc('授权与版权台账.xlsx', [
        ['合规规则', '背景音乐授权', '付费投放只使用明确涵盖商业推广用途的授权曲目。'],
      ]),
      doc('预算与审批规则.docx', [
        ['业务资料', '投放预算上限', '单条素材首次投放预算不超过 500 元，追加预算前需由运营负责人审核。'],
      ], '解析服务超时，请重新解析。'),
    ]),
    ...seedExtraBases({ base, doc }),
  ])
}

const formatExamples = [
  ['商品培训简报.ppt', '给新人讲解时，先介绍适用场景，再说明资料的查询路径。'],
  ['户外出行手册.epub', '按行前准备、途中检查和收纳整理三个小节组织手册。'],
  ['商品信息核对表.pdf', '发布前核对资料标题、更新时间和适用范围。'],
  ['售后交接说明.doc', '交接时记录已处理事项和下一步负责人员。'],
  ['品牌物料交付说明.docx', '交付前确认封面、正文和附录都对应同一版本。'],
  ['拍摄当天记录.txt', '按拍摄顺序记录取景、补拍和待确认事项。'],
  ['常见问题示例.faq.xlsx', '一行记录一个常见问题及其对应答复，方便后续查阅。'],
  ['开场话术笔记.markdown', '分别整理场景引入、用户疑问和演示过渡。'],
  ['内容发布清单.md', '提交前依次检查封面、字幕和来源说明。'],
  ['季度内容复盘.pptx', '按目标、执行结果和下一轮计划展示季度复盘。'],
  ['帮助中心页面.html', '页面按使用说明、常见问题和联系方式划分。'],
  ['拍摄物料台账.xlsx', '每条物料记录包含名称、负责人和使用场次。'],
  ['素材使用记录.csv', '按日期记录已使用的素材及对应的发布渠道。'],
  ['客服问答记录.jsonl', '每条记录包含一个客户问题和一条答复。'],
  ['品牌标志留白.png', '标志与相邻文字之间应保留足够留白，避免互相遮挡。'],
  ['户外取景参考.jpeg', '取景时注意主体清晰，避免背景遮挡关键信息。'],
  ['商品封面版式.webp', '封面标题和商品主体之间保留清晰的视觉间距。'],
] as const

export function withFormatExamples(bases: Base[]): Base[] {
  if (!bases.some(base => base.id === 'brand')) return bases
  const existing = new Set(bases.flatMap(base => base.docs.map(doc => fileType(doc.name))))
  const { doc } = seedBuilder()
  const missing = formatExamples.flatMap(([name, content]) => {
    if (existing.has(fileType(name))) return []
    const title = name.slice(0, -fileType(name).length - 1)
    return [{ ...doc(`示例 · ${name}`, [['业务资料', title, content]]), simulated: true }]
  })
  return missing.length ? bases.map(base => base.id === 'brand'
    ? { ...base, docs: [...base.docs, ...missing] } : base) : bases
}

export function seedExtraBases({ base, doc } = seedBuilder()): Base[] {
  return [
    base('examples-product', '云栖商品资料库', '家居用品', '归纳随行杯的商品规格、使用方法和短视频展示要点。', [
      doc('随行杯商品规格.txt', [
        ['商品事实', '随行杯 · 内胆与容量', '云栖随行杯采用 316 不锈钢内胆，容量 420 毫升。', '云栖随行杯'],
        ['商品事实', '随行杯 · 杯盖设计', '杯盖配有安全锁，解锁后可单手按压开盖。', '云栖随行杯'],
      ]),
      doc('随行杯拍摄提示.md', [
        ['营销方法', '单手开盖特写', '先拍拇指拨开安全锁，再切到按压开盖的特写，保留清晰的开盖声。', '云栖随行杯'],
      ]),
    ]),
    base('examples-live', '直播运营话术库', '直播带货', '整理开场、商品演示和常见问题的直播话术。', [
      doc('直播开场与商品演示.md', [
        ['营销方法', '直播开场结构', '先交代今天要解决的选购问题，再介绍本场演示顺序。'],
        ['营销方法', '讲解与演示同步', '每讲一个卖点就演示一个动作，避免镜头扫过商品时口播无关信息。'],
        ['业务资料', '评论区答疑', '把反复出现的问题集中说明，不清楚的参数以商品详情页为准。'],
      ]),
    ]),
    base('examples-support', '客服与售后知识库', '售后服务', '汇总物流、换货和商品使用咨询的客服回复口径。', [
      doc('物流与换货答疑.txt', [
        ['业务资料', '物流进度查询', '请用户在订单详情中查看配送进度；物流停滞时协助核实包裹状态。'],
        ['业务资料', '换货处理提示', '先核对商品型号和换货原因，再说明订单页面提供的申请步骤。'],
      ]),
      doc('售后回复原则.md', [
        ['品牌规范', '售后沟通语气', '先复述用户遇到的问题，再给出明确的下一步，避免做无法兑现的承诺。'],
      ]),
    ]),
    base('examples-campaign', '活动策划与复盘库', '营销活动', '沉淀活动预热、素材分工和投放复盘的方法。', [
      doc('活动预热方案.md', [
        ['营销方法', '活动预热节奏', '首条视频引出使用场景，第二条集中演示卖点，活动当天发布简明购买指引。'],
        ['营销方法', '素材分工建议', '将商品特写、场景演示和用户答疑拆成三类素材，按阶段发布。'],
      ]),
      doc('活动复盘清单.txt', [
        ['业务资料', '创意复盘维度', '按开头镜头、商品露出时机和评论问题对比表现，记录下一轮可验证的改动。'],
      ]),
    ]),
  ]
}

/** 为旧示例补上创建人，不给历史用户上传的文件猜测归属。 */
export function withExampleCreators(bases: Base[]): Base[] {
  if (!bases.some(base => base.docs.some(doc => !doc.creator && doc.sizeBytes === undefined))) return bases
  const examples = new Map(seedBases().map(base => [base.id, base.docs]))
  const formatSources = new Map<string, string>(formatExamples.map(([name, content]) => [`示例 · ${name}`, content]))
  let changed = false
  const next = bases.map(base => {
    const updated = base.docs.map(doc => {
      if (doc.creator || doc.sizeBytes !== undefined) return doc
      const content = formatSources.get(doc.name)
      const matchesFormat = base.id === 'brand' && doc.simulated && content !== undefined
        && doc.source.length === 1 && doc.source[0].content === content
      const matchesSeed = examples.get(base.id)?.some(example => example.name === doc.name
        && example.source.length === doc.source.length
        && example.source.every((row, i) => row.title === doc.source[i].title && row.content === doc.source[i].content))
      if (!matchesSeed && !matchesFormat) return doc
      changed = true
      return { ...doc, creator: exampleCreator(doc.name) }
    })
    return updated.some((doc, i) => doc !== base.docs[i]) ? { ...base, docs: updated } : base
  })
  return changed ? next : bases
}

export const sampleName = '云栖随行杯商品手册.txt'
export const sampleText = `商品名称：云栖随行杯
材质与容量：云栖随行杯采用 316 不锈钢内胆，容量 420 毫升。
产品卖点：杯盖配有一键开合的安全锁，单手即可操作。
品牌称呼：称呼用户为「旅伴」，用轻松、自然的语气。
画面规范：在通勤地铁口实拍单手开盖动作，接杯盖安全锁特写。
禁用词：避免使用「永不漏水」「永久保温」等绝对化承诺。`

export function classify(text: string): Kind {
  if (/禁用|禁止|不得|不能|避免|合规|规范要求/.test(text)) return '合规规则'
  if (/到手价|原价|现价|售价|价格|优惠|折扣|满减|活动价|赠品|买一送一|[¥￥]|\d+\s*(?:元|折)/.test(text)) return '价格优惠'
  if (/品牌|称呼|人群|语气|视觉|口号|画面规范/.test(text)) return '品牌规范'
  if (/脚本|镜头|钩子|口播/.test(text)) return '营销方法'
  if (/材质|成分|产品|商品|容量|规格|卖点|SKU|面料|型号/i.test(text)) return '商品事实'
  return '业务资料'
}

export const formats = ['TXT', 'MD', 'CSV', 'PDF', 'DOCX', 'XLSX', 'FAQ.XLSX']
export const maxDocumentSize = 10 * 1024 * 1024
export const isText = (name: string) => ['TXT', 'MD', 'MARKDOWN', 'CSV', 'JSONL'].includes(fileType(name))

export async function readDocument(file: File): Promise<Source[]> {
  if (!file.size) return []
  if (!isText(file.name)) {
    // 二进制文档只演示解析流程，不把示例参数冒充用户文件中的事实。
    const title = file.name.slice(0, -fileType(file.name).length - 1)
    return paragraphs([
      [classify(title), `${title} · 应用范围`, `围绕「${title}」展示真实使用场景，强调可验证的商品细节。`],
      ['营销方法', '卖点展示方式', '先展示用户痛点，再用实拍细节回应问题，最后引导查看商品详情。'],
      ['合规规则', '发布前核对', '口播仅引用已核实的规格和功能，不承诺未验证的效果。'],
    ])
  }
  const text = await file.text()
  if (text.includes('\0')) return []
  const productLabel = /^(?:商品名称|产品名称|品名|产品名|商品名)[：:]\s*(.{1,40})$/
  let product: string | undefined
  const source: Source[] = []
  let i = 0
  for (const line of text.split(/\r?\n/)) {
    i++
    const raw = line.replace(/^#+\s*/, '').trim()
    if (!raw) continue
    const header = raw.match(productLabel)
    if (header) {
      product = header[1].trim()
      continue
    }
    if (source.length >= 2000 || raw.length > 5000) throw new RangeError('文档过长')
    const pair = raw.match(/^([^：:]{1,32})[：:]\s*(.+)$/)
    const title = pair?.[1] ?? raw.split(/[，。；,]/)[0].slice(0, 24)
    source.push({ title: title || file.name, content: pair?.[2] ?? raw, location: `第 ${i} 行`, product, kind: classify(raw) })
  }
  return source
}

// 价格需有明确有效期；无法判断时宁可不引用。
export function canReference(point: Point, now = Date.now()) {
  const text = `${point.title} ${point.content}`
  if (/过期|已失效|废止|不适用|停用|下架|作废|活动已结束|淘汰/.test(text)) return false
  const promo = point.kind === '价格优惠' || (point.kind !== '合规规则' && classify(text) === '价格优惠')
  if (promo || /有效期|截止|截至|失效日|生效日/.test(text)) {
    const dates = [...text.matchAll(/(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})/g)]
    if (!dates.length) return false
    const times = dates.map(([, y, m, d]) => new Date(+y, +m - 1, +d))
    if (times.some((date, i) => date.getMonth() + 1 !== +dates[i][2] || date.getDate() !== +dates[i][3])) return false
    if (times.length === 1 && !/截至|截止|有效期至|到期|失效日/.test(text)) return false
    if (times.length > 1 && now < +times[0]) return false
    const end = times[times.length - 1]
    if (now >= end.setDate(end.getDate() + 1)) return false
  }
  return true
}

export type Reference = Pick<Point, 'title' | 'kind' | 'content' | 'location' | 'product'> & {
  baseId: string; baseName: string; docId: string; docName: string; pointId: string; simulated?: boolean
}
export type Scope = string[] | undefined

export function marketingBrief(bases: Base[], id?: string) {
  const base = id ? bases.find(b => b.id === id) : bases.find(b => b.docs.some(d => d.points.some(p => p.product)))
  const doc = base?.docs.find(d => d.state === '已完成')
  const product = base?.docs.flatMap(d => d.points).find(p => p.product && canReference(p))?.product
  return {
    productName: product || doc?.name.replace(/\.[^.]+$/, '').replace(/(?:商品手册|产品资料|产品手册|商品事实表)$/, '').slice(0, 40) || '',
    prompt: '创作一条商品营销短视频脚本，从日常使用的困扰切入，特写展示有依据的卖点，最后引导查看商品详情。',
  }
}

function mentions(text: string, phrase: string) {
  const value = normalize(phrase)
  return !!value && text.includes(value)
}

export function retrieve(bases: Base[], product: string, prompt: string, scope: Scope): Reference[] {
  const subject = normalize(product)
  const text = normalize(`${product} ${prompt}`)
  if (!text || scope?.length === 0) return []
  const terms = new Set(text.match(/[\p{L}\d]+/gu)?.flatMap(word =>
    Array.from({ length: word.length - 1 }, (_, i) => word.slice(i, i + 2))))
  const score = (value: string) => {
    const s = normalize(value)
    return [...terms].reduce((n, t) => n + Number(s.includes(t)), 0)
  }
  const candidates: { rank: number; ref: Reference }[] = []
  for (const base of bases) {
    if (scope && !scope.includes(base.id)) continue
    const products = [...new Set(base.docs.flatMap(d => d.points.flatMap(p => p.product ? [p.product] : [])))]
    const fits = (p: string) => mentions(subject || text, p) ||
      (subject.length >= 3 && normalize(p).endsWith(subject)) ||
      (!subject && p.length >= 6 && mentions(text, p.slice(2)))
    const brandFit = products.some(fits)
    const baseScore = score(base.name + base.scope + base.description)
    const named = !!scope || mentions(text, base.name)
    for (const doc of base.docs) {
      for (const point of doc.points) {
        if (!point.manual && doc.state !== '已完成') continue
        if (!canReference(point)) continue
        if (point.product && !fits(point.product)) continue
        if (products.length && !brandFit && !named) continue
        const specific = normalize(`${point.title} ${point.content} ${doc.name}`)
        const productHit = subject.length >= 2 && specific.includes(subject)
        if (point.kind === '价格优惠' && !point.product && !(subject && normalize(point.title + point.content).includes(subject))) continue
        if (point.kind === '商品事实' && !point.product && !productHit && !(named && !products.length)) continue
        const related = score(point.title + point.content + doc.name)
        if (!named && !brandFit && !productHit && !related) continue
        if (base.id === 'rules' && !/平台|抖音|小红书|达人|授权|投放|版权/.test(text)) continue
        if (base.id === 'creative' && !/脚本|拍摄|短视频|口播|开场|分镜|带货|营销|种草/.test(text) && !named) continue
        const rank = related + Math.min(baseScore, 3) + (brandFit ? 4 : 0) + (productHit ? 6 : 0)
        candidates.push({
          rank: rank + (point.edited ? 12 : 0) + (point.product ? 2 : 0),
          ref: { baseId: base.id, baseName: base.name, docId: doc.id, docName: doc.name, pointId: point.id,
            title: point.title, content: point.content, kind: point.kind, location: point.location, product: point.product, simulated: !point.manual && doc.simulated },
        })
      }
    }
  }
  const ranked = candidates.sort((a, b) => b.rank - a.rank).map(c => c.ref)
  const chosen: Reference[] = []
  for (const kind of ['商品事实', '品牌规范', '合规规则', '营销方法', '价格优惠', '业务资料']) {
    const top = ranked.find(p => p.kind === kind)
    if (top) chosen.push(top)
  }
  return chosen
}

export function scriptLines(refs: Reference[], product: string) {
  const fact = refs.find(p => p.kind === '商品事实')
  const tone = refs.find(p => p.kind === '品牌规范')
  const address = tone?.content.match(/称呼.*?[「“"]([^」”"]+)/)?.[1]
  const slogan = tone?.content.match(/片尾使用[「“"]([^」”"]+)/)?.[1]
  const price = refs.find(p => p.kind === '价格优惠')
  const notes = (kind: Kind) => refs.find(p => p.kind === kind)?.content || ''
  const use = notes('业务资料')
  const question = product === '云栖随行杯' ? '一手拎包，一手拿杯，怎么腾出手拧盖子？' :
    use.includes('骑车上班') ? '骑车通勤，袖子总往上跑，手背也晒到了？' : `选${product}时，你会先看哪个细节？`
  return {
    opening: `${address ? `${address}，` : ''}${question}`,
    body: fact?.content || `把${product}放进日常场景，一起看看它的细节。`,
    scene: [use, notes('营销方法')].filter(Boolean).join(' '),
    direction: tone?.content || '',
    review: notes('合规规则'),
    closing: `${price?.content ?? ''}${slogan ? `${slogan}。` : ''}想了解具体规格，点开商品详情看看吧。`,
  }
}
