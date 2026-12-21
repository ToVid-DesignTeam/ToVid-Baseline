import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { AutoGrid, Btn, CreditBtn, Field, FileText, MediaDetail, Package, Sparkles, UnderlineTabs, UploadIcon, Users, WxPlay, WxScript, X, toast, type LucideIcon } from '@/aurora-kit'
import { useGrid } from '@/aurora-kit/grid-kit'
import { spendBeans } from '@/app/beans'
import type { Asset } from '@/pages/assets/store'
import { KnowledgeScope } from '@/pages/knowledge/References'
import { marketingBrief, retrieve, scriptLines, type Reference, type Scope } from '@/pages/knowledge/model'
import { useKnowledge } from '@/pages/knowledge/store'
import { ProductCard } from '../reverse/Product'
import { ProductPickerModal } from './ProductPickerModal'
import { Segmented, Settings } from './Settings'
import { DEFAULT_PARAMS, STYLES, STYLE_TABS, draftShots, newShot, parseShots, styleCover, type Params, type Shot, type Style } from './data'

/** 第一步产出：进入脚本编辑时带入 */
export type Brief = { product: Asset | null; /** 产品名称（生成模式填写；选择商品时自动带入） */ productName?: string; /** 目标人群（生成模式填写） */ audience?: string; style: Style | null; params: Params; source: 'generate' | 'script'; shots: Shot[]; prompt?: string; scope?: Scope; references?: Reference[] }

/** 智能生成脚本消耗的影豆（演示） */
export const SCRIPT_COST = 20
/** 系统开启“减少动态效果”时，描边流光停在静态位置 */
const REDUCED_MOTION = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SCRIPT_ACCEPT = '.txt,.md,.docx,.pdf'
const MODES = [
  { label: '生成脚本', icon: <Sparkles size={15} /> },
  { label: '已有脚本', icon: <WxScript size={15} /> },
]

/**
 * 描边流光外框（动效库 .spin-border）：默认为流光默认态（4s / 圈），focus（聚焦 / 拖入文件）时为聚焦态 .is-focus（1.6s / 圈 + 柔光环）。
 * 内层需自带实底背景，避免渐变透入。
 */
function FlowBorder({ focus, children }: { focus: boolean; children: ReactNode }) {
  // .spin-border 为非 layer 样式，自带 8px 圆角会压过 rounded-*，需强制
  return <div className={`spin-border rounded-lg! ${focus ? 'is-focus' : ''} ${REDUCED_MOTION ? 'is-paused' : ''}`}>{children}</div>
}

/** 胶囊标签（编辑器顶部）：点击风格卡片「使用」后自动生成，右侧 × 移除 */
function Chip({ lead, label, onRemove }: { lead: ReactNode; label: string; onRemove: () => void }) {
  return (
    <span className="anim-fade-up inline-flex h-7 max-w-[280px] items-center gap-1.5 rounded-full bg-accent-soft px-1 text-[12px] font-medium text-accent">
      {lead}
      <span className="truncate">{label}</span>
      <button type="button" onClick={onRemove} aria-label={`移除${label}`} title="移除" className="grid size-5 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-3 hover:text-fg">
        <X size={12} strokeWidth={2.5} />
      </button>
    </span>
  )
}

/** 无底框单行输入（生成模式输入区顶部）：左侧图标 + 标签，右侧透明输入框 */
function BareInput({ icon: I, label, value, onChange, placeholder, max }: { icon: LucideIcon; label: string; value: string; onChange: (v: string) => void; placeholder: string; max: number }) {
  const id = useId()
  return (
    <div className="flex h-9 min-w-0 items-center gap-2">
      <label htmlFor={id} className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-fg-2">
        <I size={16} className="shrink-0 text-fg-3" />
        {label}
      </label>
      <input id={id} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-fg-3" />
    </div>
  )
}

type Drop = { over: boolean; handlers: { onDragOver: (e: DragEvent) => void; onDragLeave: (e: DragEvent) => void; onDrop: (e: DragEvent) => void } }

/**
 * 编辑器框体（生成模式 Prompt / 已有脚本共用）：顶部内置区（模式切换 + 选择商品）→ fields（生成模式：产品名称 / 目标人群）→ 多行输入（Field，去掉自带描边）或上传文档卡片 → 底部工具（参数浮层）+ 主操作。
 * inline：胶囊标签放在输入框首行最前端（绝对定位 + 首行缩进，后续行在标签下方换行，不影响输入）；否则（上传文档卡片）标签在输入区上方。
 * fieldKey 变化时输入区淡入切换，顶部内置区保持挂载（分段滑块动画不中断）。
 * 外框默认为描边流光默认态，聚焦（或拖入文件）时切换为聚焦态。
 */
function Composer({ head, fields, chips, inline, field, fieldKey, tools, action, drop, compact }: { head?: ReactNode; /** 输入区顶部的单行输入（占用输入区高度，两种模式总高度一致） */ fields?: ReactNode; chips: ReactNode; inline?: boolean; field: ReactNode; fieldKey?: string; tools?: ReactNode; action: ReactNode; drop?: Drop; compact?: boolean }) {
  const [focus, setFocus] = useState(false)
  // 行内标签宽度 → 输入框首行缩进
  const [lead, setLead] = useState<HTMLDivElement | null>(null)
  const [indent, setIndent] = useState(0)
  useLayoutEffect(() => {
    if (!lead) return void setIndent(0)
    const fit = () => setIndent(lead.offsetWidth + 6)
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(lead)
    return () => ro.disconnect()
  }, [lead])
  const inlineChips = inline && !!chips
  return (
    <FlowBorder focus={focus || !!drop?.over}>
      <div
        onFocus={() => setFocus(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocus(false)}
        {...drop?.handlers}
        className={`rounded-lg transition-colors duration-200 ${drop?.over ? 'bg-accent-soft' : 'bg-surface'}`}
      >
        {head && <div className={`space-y-3 px-4 ${compact ? 'pt-3' : 'pt-4'}`}>{head}</div>}
        {fields && <div className="ew-fade-in grid h-11 grid-cols-2 items-end gap-6 px-4">{fields}</div>}
        {chips && !inline && <div className="flex flex-wrap gap-1.5 px-4 pt-3.5">{chips}</div>}
        {/* 新版按视口高度调整输入区，已有脚本复用产品名称行的空间。 */}
        <div
          key={fieldKey}
          // 输入框滚动时行内标签随首行一起移动
          onScrollCapture={(e) => lead && e.target instanceof HTMLTextAreaElement && (lead.style.transform = `translateY(${-e.target.scrollTop}px)`)}
          style={{
            '--lead': `${inlineChips ? indent : 0}px`,
            height: compact ? (fields ? 'clamp(6rem, 13dvh, 7.5rem)' : 'calc(clamp(6rem, 13dvh, 7.5rem) + 2.75rem)') : undefined,
          } as CSSProperties}
          className={`ew-fade-in relative flex ${fields ? 'h-[140px]' : 'h-[184px]'} flex-col overflow-hidden px-1 [&_textarea]:indent-(--lead) [&>div:has(textarea)]:flex [&>div:has(textarea)]:flex-1 [&>div:has(textarea)]:flex-col [&>div:has(textarea)>div]:flex-1 [&_textarea]:self-stretch [&_textarea]:text-[15px] [&>div>div]:border-transparent! [&>div>div]:bg-transparent! [&>div>div]:ring-0!`}
        >
          {inlineChips && (
            <div ref={setLead} className="absolute top-2 left-4 z-10 flex max-w-[60%] gap-1.5">
              {chips}
            </div>
          )}
          {field}
        </div>
        <div className="flex items-center gap-2 border-t border-line px-3 py-2.5">
          {tools}
          <span className="ml-auto flex items-center gap-2">{action}</span>
        </div>
      </div>
    </FlowBorder>
  )
}

const fmtSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/** 上传文档卡片：上传后替代输入框回显（不能再手动输入），× 移除后恢复输入 */
function DocCard({ file, onRemove }: { file: File; onRemove: () => void }) {
  const ext = file.name.split('.').pop()?.toUpperCase() ?? ''
  return (
    <div className="px-3 pt-3 pb-3">
      <div className="anim-fade-up flex items-center gap-3 rounded-md bg-surface-2 p-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
          <FileText size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold text-fg" title={file.name}>
            {file.name}
          </div>
          <div className="num mt-0.5 text-[12px] text-fg-3">
            {ext} · {fmtSize(file.size)} · 已上传，将按文档内容解析分幕
          </div>
        </div>
        <Btn v="ghost" s="sm" className="w-8 shrink-0 px-0" onClick={onRemove} aria-label={`移除${file.name}`} title="移除文档">
          <X size={15} />
        </Btn>
      </div>
    </div>
  )
}

/** 风格卡片：标题栏右侧常驻「使用」（将风格插入编辑器）；点击封面预览示例视频。卡片本身没有选中态 */
function StyleCard({ s, onUse, onPreview }: { s: Style; onUse: () => void; onPreview: () => void }) {
  return (
    <article className="group overflow-hidden rounded-lg border border-line bg-surface transition-colors duration-200 hover:border-line-2">
      <button type="button" onClick={onPreview} aria-label={`预览「${s.name}」示例视频`} className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-inset">
        <img src={styleCover(s)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover:scale-105" />
        <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
          <span className="grid size-10 scale-90 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
            <WxPlay size={18} variant="solid" />
          </span>
        </span>
      </button>
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold text-fg">{s.name}</div>
          <div className="mt-0.5 truncate text-[12px] text-fg-3">{s.desc}</div>
        </div>
        <Btn v="secondary" s="sm" onClick={onUse} aria-label={`使用「${s.name}」风格`} className="shrink-0">
          使用
        </Btn>
      </div>
    </article>
  )
}

/** 上传 / 拖入脚本文档：TXT、MD 读取内容用于解析；DOCX、PDF 仅记录文件（演示中按商品与参数生成分幕） */
function useScriptFile() {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [over, setOver] = useState(false)
  const take = async (f?: File | null) => {
    if (!f) return
    if (!/\.(txt|md|docx|pdf)$/i.test(f.name)) return toast.error('仅支持 TXT、MD、DOCX、PDF 格式的脚本文档')
    setFile(f)
    setText(/\.(txt|md)$/i.test(f.name) ? await f.text() : '')
    toast.success(`已上传「${f.name}」`)
  }
  const drop: Drop = {
    over,
    handlers: {
      onDragOver: (e) => (e.preventDefault(), setOver(true)),
      onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false),
      onDrop: (e) => (e.preventDefault(), setOver(false), take(e.dataTransfer.files[0])),
    },
  }
  const picker = <input ref={input} type="file" accept={SCRIPT_ACCEPT} hidden onChange={(e) => (take(e.target.files?.[0]), (e.target.value = ''))} />
  return { file, text, clear: () => (setFile(null), setText('')), open: () => input.current?.click(), picker, drop }
}

/**
 * 第一步 · 生成脚本：生成脚本 / 已有脚本 → 选择商品 → 编辑器（Prompt，或粘贴脚本 / 上传文档）→ 视频风格。
 * 风格卡片「使用」后在编辑器顶部生成风格胶囊；「智能生成」扣除影豆、「开始解析」后立即进入脚本编辑（脚本编辑页展示生成中骨架屏）。
 */
export default function SelectScript({ hidden, onDone, flushSegmented, marketing, initial }: {
  hidden: boolean; onDone: (b: Brief) => void; flushSegmented?: boolean; marketing?: { baseId?: string }; initial?: Brief
}) {
  const grid = useGrid()
  const { bases } = useKnowledge()
  const [preset] = useState(() => marketing ? marketingBrief(bases, marketing.baseId) : undefined)
  const [scope, setScope] = useState<Scope>(initial ? initial.scope : marketing?.baseId ? [marketing.baseId] : undefined)
  const [mode, setMode] = useState(0)
  const [product, setProduct] = useState<Asset | null>(initial?.product ?? null)
  const [prompt, setPrompt] = useState(initial?.prompt ?? preset?.prompt ?? '')
  const [productName, setProductName] = useState(initial?.productName ?? preset?.productName ?? '')
  const [audience, setAudience] = useState(initial?.audience ?? '')
  const [script, setScript] = useState('')
  const [params, setParams] = useState<Params>(initial?.params ?? DEFAULT_PARAMS)
  const [tab, setTab] = useState(0)
  const [style, setStyle] = useState<Style | null>(initial?.style ?? null)
  const [preview, setPreview] = useState<Style | null>(null)
  const detailTrigger = useRef<HTMLElement | null>(null)
  const editor = useRef<HTMLDivElement>(null)
  const creativeTypes = useRef<HTMLElement>(null)
  const up = useScriptFile()
  const gen = mode === 0
  const list = tab === 0 ? STYLES : STYLES.filter((s) => s.cat === STYLE_TABS[tab])
  const ready = gen ? !!product || !!prompt.trim() || !!productName.trim() : up.file ? true : !!script.trim()
  const subject = productName.trim() || product?.name || ''
  const request = `${prompt} ${audience}`

  const run = () => {
    if (gen && !spendBeans(SCRIPT_COST)) return void toast.warning('影豆余额不足')
    const parsed = gen ? [] : parseShots(up.file ? up.text : script)
    const references = gen && flushSegmented ? retrieve(bases, subject, request, scope) : undefined
    const name = (gen && subject) || product?.name || references?.find(ref => ref.product)?.product
    const shots = references ? marketingShots(references, name || '这款商品', params.duration, style, audience) :
      parsed.length ? parsed : draftShots({ product: name, style, params })
    if (gen) toast.info(`已扣除 ${SCRIPT_COST} 影豆，正在生成脚本`)
    onDone({ product, productName: name, audience: gen ? audience.trim() || undefined : undefined, style, params, source: gen ? 'generate' : 'script', shots, prompt, scope, references })
  }
  const use = (s: Style) => {
    setStyle(s)
    editor.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
  const showDetails = (s: Style) => {
    detailTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setPreview(s)
  }
  const closeDetails = useCallback(() => {
    setPreview(null)
    detailTrigger.current?.focus({ preventScroll: true })
    detailTrigger.current = null
  }, [])
  const showCreativeTypes = () => {
    const section = creativeTypes.current
    section?.focus({ preventScroll: true })
    section?.scrollIntoView({ behavior: REDUCED_MOTION ? 'instant' : 'smooth', block: 'start', inline: 'nearest' })
  }

  // 对话框顶部内置区：模式切换 + 选择商品（两种模式共用，切换模式时保持挂载）
  const head = (
    <>
      {flushSegmented ? (
        <div
          className="flex h-8 justify-center
            [&>[role=radiogroup]]:rounded-sm [&>[role=radiogroup]]:py-0
            [&_[role=radiogroup]>span]:inset-y-0 [&_[role=radiogroup]>span]:bg-accent/20
            [&_[role=radio]]:px-5 [&_[role=radio]]:py-0 [&_[role=radio]]:text-sm
            [&_svg]:size-4 [&_[aria-checked=true]_svg]:text-accent
            [&_[aria-checked=false]]:text-fg-2 [&_[aria-checked=false]:hover]:text-fg"
        >
          <Segmented compact flushSides label="脚本来源" options={MODES} value={mode} onChange={setMode} />
        </div>
      ) : (
        <div className="flex justify-center">
          <Segmented label="脚本来源" options={MODES} value={mode} onChange={setMode} />
        </div>
      )}
      {/* 选择商品时自动带入产品名称（已填写则不覆盖） */}
      <ProductCard
        compact={flushSegmented}
        value={product}
        onChange={(p) => (setProduct(p), p && (!productName.trim() || productName === product?.name || productName === preset?.productName) && setProductName(p.name))}
        picker={(opts) => <ProductPickerModal {...opts} />}
      />
    </>
  )
  // 底部设置：两种模式结构一致（Settings 位置不变，切换模式时保持挂载，进行中的生图 / 已选风格图不丢失）
  const tools = (
    <>
      {!gen && (
        <Btn v="secondary" s="sm" onClick={up.open}>
          <UploadIcon size={14} />
          {up.file ? '重新上传' : '上传文档'}
        </Btn>
      )}
      {!gen && <span aria-hidden className="mx-1 h-4 w-px bg-line-2" />}
      <Settings value={params} onChange={setParams} style={style} onStyle={use} onMoreStyles={gen ? showCreativeTypes : undefined} onStyleDetails={showDetails} flushSegmented={flushSegmented} />
    </>
  )
  const chips = style && <Chip lead={<img src={styleCover(style, 1, 64)} alt="" className="size-5 rounded-full object-cover" />} label={`风格 · ${style.name}`} onRemove={() => setStyle(null)} />
  const tip = ready ? undefined : gen ? '请先选择商品、填写产品名称或描述创作需求' : '请粘贴脚本内容或上传脚本文档'
  const action = gen ? (
    <CreditBtn label="智能生成" cost={SCRIPT_COST} onClick={run} disabled={!ready} title={tip} />
  ) : (
    <Btn onClick={run} disabled={!ready} title={tip}>
      开始解析
    </Btn>
  )

  return (
    <div hidden={hidden} className={`fc-script mx-auto w-full pb-16 ${flushSegmented ? 'max-w-6xl' : 'max-w-[880px]'}`}>
      {/* relative z-10：编辑器底部参数下拉层级高于下方风格区（选项卡、卡片） */}
      <div ref={editor} className="relative z-10 scroll-mt-24">
        {gen ? (
          <Composer
            compact={flushSegmented}
            head={head}
            fields={
              <>
                <BareInput icon={Package} label="产品名称" value={productName} onChange={setProductName} placeholder="输入产品名称" max={40} />
                <BareInput icon={Users} label="目标人群" value={audience} onChange={setAudience} placeholder="例如：通勤白领、学生党" max={40} />
              </>
            }
            fieldKey="gen"
            chips={chips}
            inline
            field={<Field kind="textarea" layout="none" rows={flushSegmented ? 2 : 3} max={2000} value={prompt} onChange={setPrompt} placeholder="描述你想创作的视频，例如：为夏季防晒霜做一支 30 秒种草视频，突出清爽不油腻、适合通勤党" />}
            tools={tools}
            action={action}
          />
        ) : (
          <Composer
            compact={flushSegmented}
            head={head}
            fieldKey={up.file ? 'doc' : 'script'}
            drop={up.drop}
            chips={chips}
            inline={!up.file}
            field={
              up.file ? (
                <DocCard file={up.file} onRemove={up.clear} />
              ) : (
                <Field kind="textarea" layout="none" rows={3} max={5000} value={script} onChange={setScript} placeholder={'粘贴已有脚本，每段（或每行）为一幕，可用「｜」分隔画面与台词，例如：\n第一幕：产品特写，镜头推近｜别划走！这款防晒真的绝\n也可以把 TXT / MD / DOCX / PDF 脚本文档拖到这里'} />
              )
            }
            tools={tools}
            action={action}
          />
        )}
        {up.picker}
        {gen && flushSegmented && (
          <div className="mt-3">
            <KnowledgeScope product={subject} prompt={request} scope={scope} onChange={setScope} />
          </div>
        )}
      </div>

      {gen && (
        <section ref={creativeTypes} tabIndex={-1} aria-label="创意类型" className="relative left-1/2 mt-10 scroll-mt-24 -translate-x-1/2" style={{ width: grid.USABLE }}>
          <div className="flex items-end justify-between gap-4 border-b border-line">
            <span className="pb-2 text-[16px] font-semibold text-fg">{flushSegmented ? '创意广场' : '创意类型'}</span>
            <UnderlineTabs tabs={STYLE_TABS} value={tab} onChange={setTab} />
          </div>
          <AutoGrid key={tab} min={196} max={5} gap={12} className="ew-fade-in mt-4">
            {list.map((s) => (
              <StyleCard key={s.id} s={s} onUse={() => use(s)} onPreview={() => showDetails(s)} />
            ))}
          </AutoGrid>
        </section>
      )}

      <StyleDetailModal style={preview} showExample={flushSegmented} onClose={closeDetails} onUse={(s) => (closeDetails(), use(s))} />
    </div>
  )
}

function marketingShots(refs: Reference[], product: string, duration: number, style: Style | null, audience: string) {
  const { opening, body, scene, direction, review, closing } = scriptLines(refs, product)
  const intro = `${style ? `【${style.name}】` : ''}${audience ? `面向${audience}，` : ''}镜头从日常使用场景推近到${product}`
  const shots = [
    [scene ? `${intro}。场景参考：${scene}` : intro, opening],
    [`特写演示${product}的使用细节${direction ? `。品牌提示：${direction}` : ''}`, body],
    [`拉远镜头，展示商品全貌，定格在商品详情入口${review ? `。发布前核对：${review}` : ''}`, closing],
  ]
  const cut = Math.max(1, Math.round(duration / 4))
  const quote = (text: string) => text.replace(/[“"]([^”"]+)[”"]/g, '「$1」').replace(/[“”"]/g, '')
  return shots.map(([scene, line], i) => newShot(`${quote(scene)}，配合口播“${quote(line)}”`, i === 1 ? duration - 2 * cut : cut))
}

/** 创意广场与工具栏共用的详情弹窗：展示示例视频和类型介绍，可直接应用当前类型。 */
function StyleDetailModal({ style, showExample, onClose, onUse }: { style: Style | null; showExample?: boolean; onClose: () => void; onUse: (s: Style) => void }) {
  const [last, setLast] = useState(style)
  useEffect(() => void (style && setLast(style)), [style])
  const s = style ?? last
  if (!s) return null
  return (
    <MediaDetail
      open={!!style}
      onClose={onClose}
      label={s.name}
      media={<video key={s.id} src={s.video} poster={styleCover(s, 16 / 9, 960)} autoPlay muted loop playsInline controls className="anim-fade-up size-full object-contain" />}
      title={s.name}
      descLabel="类型介绍"
      desc={showExample ? (
        <>
          {s.intro}
          <span role="heading" aria-level={5} className="mt-5 mb-2.5 block text-xs font-semibold text-fg-3">示例描述</span>
          <span className="block">{s.example}</span>
        </>
      ) : s.intro}
      primary={
        <Btn className="min-h-11 focus-visible:ring-2 focus-visible:ring-accent" onClick={() => onUse(s)}>
          <Sparkles size={16} />
          {showExample ? '立即使用' : '使用Skill'}
        </Btn>
      }
    />
  )
}
