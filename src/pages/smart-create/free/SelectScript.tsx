import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, AutoGrid, Btn, CreditBtn, Field, FileText, MediaDetail, Package, Sparkles, UnderlineTabs, UploadIcon, Users, WxPlay, WxScript, X, toast, type LucideIcon } from '@/aurora-kit'
import { useGrid } from '@/aurora-kit/grid-kit'
import { spendBeans } from '@/app/beans'
import type { Asset } from '@/pages/assets/store'
import { ProductCard } from '../reverse/Product'
import { ProductPickerModal } from './ProductPickerModal'
import { Segmented, Settings } from './Settings'
import { DEFAULT_PARAMS, STYLES, STYLE_TABS, draftShots, parseShots, styleCover, type Params, type Shot, type Style } from './data'

/** 第一步产出：进入脚本编辑时带入 */
export type Brief = { product: Asset | null; /** 产品名称（生成模式填写；选择商品时自动带入） */ productName?: string; /** 目标人群（生成模式填写） */ audience?: string; style: Style | null; params: Params; source: 'generate' | 'script'; shots: Shot[] }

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
function Composer({ head, fields, chips, inline, field, fieldKey, tools, action, drop }: { head?: ReactNode; /** 输入区顶部的单行输入（占用输入区高度，两种模式总高度一致） */ fields?: ReactNode; chips: ReactNode; inline?: boolean; field: ReactNode; fieldKey?: string; tools?: ReactNode; action: ReactNode; drop?: Drop }) {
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
        {head && <div className="space-y-3 px-4 pt-4">{head}</div>}
        {fields && <div className="ew-fade-in grid h-11 grid-cols-2 items-end gap-6 px-4">{fields}</div>}
        {chips && !inline && <div className="flex flex-wrap gap-1.5 px-4 pt-3.5">{chips}</div>}
        {/* 输入区固定高度：两种模式（含上传文档卡片）高度一致，切换时不跳动；输入框拉伸填满 */}
        <div
          key={fieldKey}
          // 输入框滚动时行内标签随首行一起移动
          onScrollCapture={(e) => lead && e.target instanceof HTMLTextAreaElement && (lead.style.transform = `translateY(${-e.target.scrollTop}px)`)}
          style={{ '--lead': `${inlineChips ? indent : 0}px` } as CSSProperties}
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

/** 视频类型卡片：突出名称与类型介绍；点击内容查看详情，「使用」直接插入编辑器。 */
function StyleCard({ s, onUse, onPreview }: { s: Style; onUse: () => void; onPreview: () => void }) {
  const desc = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState<DOMRect | null>(null)
  const showTip = () => {
    const el = desc.current
    if (el && el.scrollHeight > el.clientHeight) setTip(el.getBoundingClientRect())
  }
  return (
    <article className="group relative flex min-h-40 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)] transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-[var(--shadow-2)]">
      <button type="button" onClick={onPreview} aria-label={`查看「${s.name}」详情`} className="flex min-h-0 flex-1 flex-col p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-inset">
        <span className="flex items-center gap-3">
          <span className="relative aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-md bg-surface-3">
            <img src={styleCover(s)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover:scale-105" />
            <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
              <span className="grid size-7 scale-90 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
                <WxPlay size={16} variant="solid" />
              </span>
            </span>
          </span>
          <span className="min-w-0">
            <span className="block text-[16px] font-semibold text-fg">{s.name}</span>
            <span className="mt-1 block text-[12px] font-medium text-accent">{s.cat}</span>
          </span>
        </span>
        <span ref={desc} onPointerEnter={showTip} onPointerLeave={() => setTip(null)} className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-fg-2">
          {s.intro}
        </span>
      </button>
      <div className="flex items-center justify-between px-3 pb-3">
        <span className="text-[12px] text-fg-3">点击查看详情</span>
        <Btn v="secondary" s="sm" onClick={onUse} aria-label={`使用「${s.name}」类型`} className="shrink-0">
          使用
        </Btn>
      </div>
      {tip &&
        createPortal(
          <div
            role="tooltip"
            className="pointer-events-none fixed z-[80] w-72 -translate-y-full rounded-md bg-surface-3 p-3 text-[13px] leading-relaxed text-fg-2 shadow-[var(--shadow-4)]"
            style={{ left: Math.max(16, Math.min(window.innerWidth - 304, tip.left)), top: tip.top - 8 }}
          >
            {s.intro}
          </div>,
          document.body,
        )}
    </article>
  )
}

/** 输入框下方的视频类型快捷入口：缓慢循环滚动，交互时暂停；完整类型由右侧按钮跳转查看。 */
function StyleQuickStrip({ selected, onUse, onMore }: { selected: Style | null; onUse: (s: Style) => void; onMore: () => void }) {
  const viewport = useRef<HTMLDivElement>(null)
  const paused = useRef(false)
  const [hovered, setHovered] = useState<{ style: Style; rect: DOMRect } | null>(null)
  const quick = STYLES.slice(0, 8)
  const tones = [
    '!bg-accent-soft ring-accent/45 hover:!bg-accent-soft',
    '!bg-warning/10 ring-warning/40 hover:!bg-warning/15',
    '!bg-blue/10 ring-blue/40 hover:!bg-blue/15',
    '!bg-success/10 ring-success/40 hover:!bg-success/15',
    '!bg-violet/10 ring-violet/40 hover:!bg-violet/15',
    '!bg-pink/10 ring-pink/40 hover:!bg-pink/15',
    '!bg-blue/10 ring-blue/40 hover:!bg-blue/15',
    '!bg-warning/10 ring-warning/40 hover:!bg-warning/15',
  ]
  useEffect(() => {
    const el = viewport.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let last = performance.now()
    const move = (now: number) => {
      if (!paused.current) {
        el.scrollLeft += (now - last) * 0.025
        if (el.scrollLeft >= el.scrollWidth / 2) el.scrollLeft -= el.scrollWidth / 2
      }
      last = now
      frame = requestAnimationFrame(move)
    }
    frame = requestAnimationFrame(move)
    return () => cancelAnimationFrame(frame)
  }, [])
  const group = (copy: number) => (
    <div key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 gap-2 pr-2">
      {quick.map((s, index) => (
        <Btn
          key={`${copy}:${s.id}`}
          v="ghost"
          tabIndex={copy === 1 ? -1 : undefined}
          aria-pressed={copy === 0 ? selected?.id === s.id : undefined}
          onClick={() => onUse(s)}
          onPointerEnter={(event) => setHovered({ style: s, rect: event.currentTarget.getBoundingClientRect() })}
          onPointerLeave={() => setHovered(null)}
          onFocus={(event) => setHovered({ style: s, rect: event.currentTarget.getBoundingClientRect() })}
          onBlur={() => setHovered(null)}
          className={`!h-11 w-44 shrink-0 cursor-pointer !justify-start !rounded-md !p-1.5 ring-1 ring-inset ${selected?.id === s.id ? '!bg-accent-soft text-accent ring-2 ring-accent' : tones[index]}`}
        >
          <img src={styleCover(s, 1, 64)} alt="" className="size-8 shrink-0 rounded-sm object-cover" />
          <span className="min-w-0 truncate text-[13px]">{s.name}</span>
        </Btn>
      ))}
    </div>
  )
  const below = !!hovered && hovered.rect.top < 180
  const popupLeft = hovered ? Math.max(16, Math.min(window.innerWidth - 400, hovered.rect.left + hovered.rect.width / 2 - 192)) : 0
  return (
    <>
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <div
          ref={viewport}
          onPointerEnter={() => (paused.current = true)}
          onPointerLeave={() => (paused.current = false)}
          onFocus={() => (paused.current = true)}
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && (paused.current = false)}
          className="min-w-0 flex-1 overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, transparent, var(--fg) 7%, var(--fg) 93%, transparent)',
            maskImage: 'linear-gradient(to right, transparent, var(--fg) 7%, var(--fg) 93%, transparent)',
          }}
        >
          <div className="flex w-max">{[0, 1].map(group)}</div>
        </div>
        <Btn v="secondary" onClick={onMore} className="!h-11 shrink-0 !rounded-md border border-line !bg-surface-2 text-fg-2 hover:!bg-surface-3 hover:text-fg">
          更多类型
          <ArrowRight size={16} className="rotate-90" />
        </Btn>
      </div>
    </div>
    {hovered &&
      createPortal(
        <div
          role="tooltip"
          className={`pointer-events-none fixed z-[80] w-96 rounded-lg bg-surface p-3 shadow-[var(--shadow-4)] ${below ? '' : '-translate-y-full'}`}
          style={{ left: popupLeft, top: below ? hovered.rect.bottom + 12 : hovered.rect.top - 12 }}
        >
          <div className="flex items-start gap-3">
            <video
              key={hovered.style.id}
              src={hovered.style.video}
              poster={styleCover(hovered.style, 4 / 3, 480)}
              autoPlay
              muted
              loop
              playsInline
              className="aspect-[4/3] w-28 shrink-0 rounded-md bg-surface-2 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold text-fg">{hovered.style.name}</p>
              <p className="mt-1 text-[12px] font-medium text-accent">{hovered.style.cat}</p>
              <p className="mt-2 line-clamp-6 text-[13px] leading-relaxed text-fg-2">{hovered.style.intro}</p>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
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
 * 第一步 · 生成脚本（居中 880 宽）：生成脚本 / 已有脚本 → 选择商品 → 编辑器（Prompt，或粘贴脚本 / 上传文档）→ 视频风格。
 * 风格卡片「使用」后在编辑器顶部生成风格胶囊；「智能生成」扣除影豆、「开始解析」后立即进入脚本编辑（脚本编辑页展示生成中骨架屏）。
 */
export default function SelectScript({ hidden, onDone }: { hidden: boolean; onDone: (b: Brief) => void }) {
  const grid = useGrid()
  const [mode, setMode] = useState(0)
  const [product, setProduct] = useState<Asset | null>(null)
  const [prompt, setPrompt] = useState('')
  const [productName, setProductName] = useState('')
  const [audience, setAudience] = useState('')
  const [script, setScript] = useState('')
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS)
  const [tab, setTab] = useState(0)
  const [style, setStyle] = useState<Style | null>(null)
  const [preview, setPreview] = useState<Style | null>(null)
  const editor = useRef<HTMLDivElement>(null)
  const stylesSection = useRef<HTMLElement>(null)
  const up = useScriptFile()
  const gen = mode === 0
  const list = tab === 0 ? STYLES : STYLES.filter((s) => s.cat === STYLE_TABS[tab])
  const ready = gen ? !!product || !!prompt.trim() || !!productName.trim() : up.file ? true : !!script.trim()

  const run = () => {
    if (gen && !spendBeans(SCRIPT_COST)) return void toast.warning('影豆余额不足')
    const parsed = gen ? [] : parseShots(up.file ? up.text : script)
    const name = (gen && productName.trim()) || product?.name
    const shots = parsed.length ? parsed : draftShots({ product: name, style, params })
    if (gen) toast.info(`已扣除 ${SCRIPT_COST} 影豆，正在生成脚本`)
    onDone({ product, productName: name, audience: gen ? audience.trim() || undefined : undefined, style, params, source: gen ? 'generate' : 'script', shots })
  }
  const use = (s: Style) => {
    setStyle(s)
    editor.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  // 对话框顶部内置区：模式切换 + 选择商品（两种模式共用，切换模式时保持挂载）
  const head = (
    <>
      <div className="flex justify-center">
        <Segmented label="脚本来源" options={MODES} value={mode} onChange={setMode} />
      </div>
      {/* 选择商品时自动带入产品名称（已填写则不覆盖） */}
      <ProductCard
        value={product}
        onChange={(p) => (setProduct(p), p && !productName.trim() && setProductName(p.name))}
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
      <Settings value={params} onChange={setParams} goal={gen} />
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
    <div hidden={hidden} className="fc-script mx-auto w-full max-w-[880px] pb-16">
      {/* relative z-10：编辑器底部参数下拉层级高于下方风格区（选项卡、卡片） */}
      <div ref={editor} className="relative z-10 scroll-mt-24">
        {gen ? (
          <Composer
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
            field={<Field kind="textarea" layout="none" rows={3} max={2000} value={prompt} onChange={setPrompt} placeholder="描述你想创作的视频，例如：为夏季防晒霜做一支 30 秒种草视频，突出清爽不油腻、适合通勤党" />}
            tools={tools}
            action={action}
          />
        ) : (
          <Composer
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
      </div>

      {gen && <StyleQuickStrip selected={style} onUse={use} onMore={() => stylesSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />}

      {gen && (
        <section ref={stylesSection} aria-label="创作灵感" className="relative left-1/2 mt-10 scroll-mt-24 -translate-x-1/2" style={{ width: grid.USABLE }}>
          <div className="flex items-end justify-between gap-4 border-b border-line">
            <span className="pb-2 text-[16px] font-semibold text-fg">视频类型</span>
            <UnderlineTabs tabs={STYLE_TABS} value={tab} onChange={setTab} />
          </div>
          <AutoGrid key={tab} min={196} max={5} gap={12} className="ew-fade-in mt-4">
            {list.map((s) => (
              <StyleCard key={s.id} s={s} onUse={() => use(s)} onPreview={() => setPreview(s)} />
            ))}
          </AutoGrid>
        </section>
      )}

      <StyleDetailModal style={preview} onClose={() => setPreview(null)} onUse={(s) => (setPreview(null), use(s))} />
    </div>
  )
}

/** 视频类型详情弹窗：复用规范组件 MediaDetail，左侧自动播放示例视频，右侧展示类型名称与类型介绍（长文本），右下角主操作「使用Skill」 */
function StyleDetailModal({ style, onClose, onUse }: { style: Style | null; onClose: () => void; onUse: (s: Style) => void }) {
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
      desc={s.intro}
      primary={
        <Btn onClick={() => onUse(s)}>
          <Sparkles size={16} />
          使用Skill
        </Btn>
      }
    />
  )
}
