import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { Icon, Panel, Tag } from './ui'
import { cols, nn, useCompact } from './layout'
import { Btn } from './components'

/* ---------------- Tokens ---------------- */
/** 表单组合间距：多个表单项上下排列时，项与项之间固定 12px */
export const FIELD_GAP = 12

type FState = 'default' | 'focus' | 'error' | 'disabled'
export type FieldLayoutKind = 'none' | 'top' | 'inline' | 'float' | 'icon'
type Layout = FieldLayoutKind

/**
 * 表单布局上下文：容器内未显式传 layout 的 Field 采用该布局。
 * Modal / Drawer 内默认 inline（内嵌标签）；自建的弹窗容器（如全屏弹窗）用 <FieldLayout value="inline"> 包裹。
 */
const FieldLayoutCtx = createContext<Layout | null>(null)
export function FieldLayout({ value, children }: { value: Layout; children: ReactNode }) {
  return <FieldLayoutCtx.Provider value={value}>{children}</FieldLayoutCtx.Provider>
}

const states: FState[] = ['default', 'focus', 'error', 'disabled']
const stateLabel: Record<FState, string> = { default: '默认 Default', focus: '聚焦 Focus', error: '错误 Error', disabled: '禁用 Disabled' }

const layouts: { id: Layout; name: string; en: string; use: string }[] = [
  { id: 'none', name: '无标签', en: 'No label', use: '只有框体。常用作搜索框，或页面中只有一个表单项时。' },
  { id: 'top', name: '标签在上', en: 'Top label', use: '标签位于框体左上方。适合字段多、标签长短不一、横向空间较窄的场景。' },
  { id: 'inline', name: '内嵌标签', en: 'Inline label', use: '标签在框体内居左，以半高分割线与值分开。弹窗 / 抽屉内的表单默认使用；也适合工具栏筛选等紧凑布局。' },
  { id: 'float', name: '浮动标签', en: 'Floating label', use: '标签压在描边左上角并剪切描边。适合字段较少、需要仪式感的场景。' },
  { id: 'icon', name: '图标前缀', en: 'Leading icon', use: '无标签，框体内居左放置语义图标。适合搜索、日期、时间选择。' },
]

// 框体描边是表单的必要边界：默认极淡，聚焦 / 错误时用语义色描边 + 外发光
const frameState: Record<FState, string> = {
  default: 'border-line-2 hover:border-fg-3/50 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20',
  focus: 'border-accent ring-4 ring-accent/20',
  error: 'border-danger ring-4 ring-danger/15',
  disabled: 'border-line opacity-50 cursor-not-allowed',
}

/* ---------------- Icons ---------------- */
const extra: Record<string, ReactNode> = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z" />
      <circle cx="8" cy="8" r="1.4" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
}
function Ico({ name, size = 15, className = '' }: { name: string; size?: number; className?: string }) {
  if (!extra[name]) return <Icon name={name} size={size} className={className} />
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {extra[name]}
    </svg>
  )
}

/* ---------------- Field ---------------- */
type FieldProps = {
  /** 未传时取 FieldLayout 上下文（Modal / Drawer 内为 inline），否则为 top */
  layout?: Layout
  label?: string
  icon?: string
  state?: FState
  kind?: 'text' | 'select' | 'textarea'
  type?: string
  placeholder?: string
  value?: string
  options?: string[]
  /** 必填：标签旁显示红色 * */
  required?: boolean
  /** 最大字数：计数显示在框体内右下角 */
  max?: number
  error?: string
  className?: string
  onChange?: (v: string) => void
  /** 框体右侧附加内容（如获取验证码按钮、显示密码图标） */
  suffix?: ReactNode
  inputRef?: Ref<HTMLInputElement>
  /** 输入时格式化（如仅保留数字） */
  format?: (v: string) => string
  inputMode?: 'text' | 'numeric' | 'tel' | 'email'
  autoComplete?: string
  /** 多行文本行数（kind=textarea） */
  rows?: number
}

export function Field({ layout: layoutProp, label = '', icon = 'search', state = 'default', kind = 'text', type = 'text', placeholder, value = '', options = [], required, max, error = '请输入有效内容', className = '', onChange, suffix, inputRef, format, inputMode, autoComplete, rows = 3 }: FieldProps) {
  const ctxLayout = useContext(FieldLayoutCtx)
  const layout: Layout = layoutProp ?? ctxLayout ?? 'top'
  const [v, set] = useState(value)
  // 受控用法：外部 value 变化时同步（如插入引用文本）
  useEffect(() => set(value), [value])
  const setV = (raw: string) => {
    const x = format ? format(raw) : raw
    set(x)
    onChange?.(x)
  }
  const [open, setOpen] = useState(false)
  const dis = state === 'disabled'
  const isOpen = open && !dis
  const area = kind === 'textarea'
  const lab = (
    <>
      {label}
      {required && <span className="ml-0.5 text-danger">*</span>}
    </>
  )
  const count = max ? <span className={`mono pointer-events-none text-[11px] ${v.length >= max ? 'text-danger' : 'text-fg-3'}`}>{v.length}/{max}</span> : null
  const tall = layout === 'float'
  const fs = isOpen ? frameState.focus : frameState[state]
  const labelTone = state === 'error' ? 'text-danger' : isOpen || state === 'focus' ? 'text-accent' : 'text-fg-2 group-focus-within/f:text-accent'
  const pad = layout === 'inline' || layout === 'icon' ? 'pr-3 pl-2.5' : 'px-3'

  const lead =
    layout === 'inline' ? (
      <>
        <span className={`shrink-0 pl-3 whitespace-nowrap text-fg-3 ${area ? 'pt-2.5 leading-relaxed' : ''}`}>{lab}</span>
        {/* 半高分割线：框体 40px → 20px */}
        <span className={`ml-3 h-5 w-px shrink-0 bg-fg-3/30 ${area ? 'mt-3' : ''}`} />
      </>
    ) : layout === 'icon' ? (
      <span className={`grid shrink-0 place-items-center pl-3 transition-colors ${state === 'error' ? 'text-danger' : isOpen || state === 'focus' ? 'text-accent' : 'text-fg-3 group-focus-within/f:text-accent'}`}>
        <Ico name={icon} />
      </span>
    ) : null

  const control =
    kind === 'select' ? (
      <button
        type="button"
        disabled={dis}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        className={`flex h-full min-w-0 flex-1 items-center justify-between gap-2 text-left outline-none disabled:cursor-not-allowed ${pad}`}
      >
        <span className={`truncate ${v ? '' : 'text-fg-3'}`}>{v || placeholder || '请选择'}</span>
        <Icon name="chevD" size={14} className={`shrink-0 text-fg-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
    ) : area ? (
      <textarea maxLength={max} disabled={dis} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} rows={rows} className={`min-w-0 flex-1 resize-none bg-transparent py-2.5 ${max ? 'pb-7' : ''} leading-relaxed outline-none placeholder:text-fg-3 disabled:cursor-not-allowed ${tall ? 'pt-3.5' : ''} ${pad}`} />
    ) : (
      <input ref={inputRef} inputMode={inputMode} autoComplete={autoComplete} type={type} maxLength={max} disabled={dis} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} className={`h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-fg-3 disabled:cursor-not-allowed ${pad}`} />
    )

  return (
    <div className={`min-w-0 ${className}`}>
      {layout === 'top' && <label className={`mb-1.5 block text-[12px] font-normal transition-colors ${labelTone}`}>{lab}</label>}
      <div className={`group/f relative flex w-full rounded-sm border bg-surface-2 text-[14px] font-normal text-fg transition-all duration-200 ease-[var(--ease-ui8)] ${area ? 'items-start' : tall ? 'h-11 items-center' : 'h-10 items-center'} ${fs}`}>
        {layout === 'float' && (
          // 剪切效果：标签背景上半为外部表面色、下半为框体色，压住描边
          <span className={`pointer-events-none absolute -top-2 left-2 px-1 text-[12px] leading-4 font-normal transition-colors ${labelTone}`} style={{ background: 'linear-gradient(to bottom, var(--cut, var(--surface)) 50%, var(--surface-2) 50%)' }}>
            {lab}
          </span>
        )}
        {lead}
        {control}
        {count && (area ? <span className="absolute right-3 bottom-2">{count}</span> : <span className="mr-3 shrink-0">{count}</span>)}
        {state === 'error' && !area && kind !== 'select' && <Icon name="alert" size={15} className="mr-3 shrink-0 text-danger" />}
        {suffix}
        {isOpen && (
          <div className="anim-fade-up absolute top-full right-0 left-0 z-20 mt-1.5 rounded-md border border-line bg-surface-3 p-1 shadow-[var(--shadow-4)]">
            {options.map((o) => (
              <button key={o} onMouseDown={() => setV(o)} className={`flex w-full items-center justify-between rounded-xs px-2.5 py-1.5 text-left text-[14px] font-normal transition-colors hover:bg-white/5 ${v === o ? 'text-accent' : ''}`}>
                {o}
                {v === o && <Icon name="check" size={13} />}
              </button>
            ))}
          </div>
        )}
      </div>
      {state === 'error' && (
        <div role="alert" className="field-err mt-1 flex items-center gap-1 text-[11px] text-danger">{error}</div>
      )}
    </div>
  )
}

/* ---------------- Choice controls ---------------- */
export function Switch({ on, onChange, disabled, focus, error }: { on: boolean; onChange?: (v: boolean) => void; disabled?: boolean; focus?: boolean; error?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange?.(!on)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300 outline-none focus-visible:ring-4 focus-visible:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-40 ${focus ? 'ring-4 ring-accent/25' : ''} ${error ? 'ring-2 ring-danger/70' : ''} ${on ? 'bg-accent' : 'bg-surface-3'}`}
    >
      <span className="absolute top-1 left-1 size-4 rounded-full bg-white shadow transition-transform duration-400 ease-[var(--ease-spring)]" style={{ transform: on ? 'translateX(16px)' : 'none' }} />
    </button>
  )
}

export function Check({ on, onChange, disabled, error, focus, radio, label }: { on: boolean; onChange?: () => void; disabled?: boolean; error?: boolean; focus?: boolean; radio?: boolean; label: string }) {
  return (
    <label className={`flex items-center gap-2 text-[14px] font-normal ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'}`}>
      <input type={radio ? 'radio' : 'checkbox'} checked={on} onChange={() => onChange?.()} disabled={disabled} className="peer sr-only" />
      <span
        className={`grid size-[18px] shrink-0 place-items-center border-2 transition-all duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-accent/25 ${focus ? 'ring-4 ring-accent/25' : ''} ${radio ? 'rounded-full' : 'rounded-xs'} ${on ? 'border-accent bg-accent' : error ? 'border-danger' : 'border-fg-3/50 hover:border-fg-3'}`}
      >
        {on && (radio ? <span className="size-1.5 rounded-full bg-white" /> : <Icon name="check" size={12} stroke={3} className="text-white" />)}
      </span>
      <span style={{ fontSize: "14px" }} className={error ? 'text-danger' : ''}>{label}</span>
    </label>
  )
}

export function Slider({ value, onChange, disabled, error, focus }: { value: number; onChange: (v: number) => void; disabled?: boolean; error?: boolean; focus?: boolean }) {
  return (
    <input
      type="range"
      min={0}
      max={100}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(+e.target.value)}
      className={`ui8-range w-full rounded-full ${focus ? 'ring-4 ring-accent/20' : ''} ${disabled ? 'cursor-not-allowed opacity-45' : ''}`}
      style={{ ['--p' as string]: `${value}%`, ...(error ? { ['--accent' as string]: 'var(--danger)' } : {}) } as CSSProperties}
    />
  )
}

/* ---------------- Showcase blocks ---------------- */
function StateHead({ st }: { st: FState }) {
  const dot = { default: 'bg-fg-3', focus: 'bg-accent', error: 'bg-danger', disabled: 'bg-surface-3' }[st]
  return (
    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.04em] text-fg-3">
      <span className={`size-1.5 rounded-full ${dot}`} />
      {stateLabel[st]}
    </div>
  )
}

/** 同一组件：行 = 标签样式，列 = 状态 */
function FieldMatrix({ kind }: { kind: 'text' | 'select' }) {
  const compact = useCompact()
  const isSel = kind === 'select'
  const opts = ['UI 套件', '插画', '图标', '3D 素材', '字体']
  const sample = (l: Layout, st: FState): FieldProps => {
    if (isSel) {
      const value = st === 'focus' || st === 'disabled' ? 'UI 套件' : ''
      return { kind, layout: l, state: st, options: opts, value, label: l === 'inline' ? '分类' : '资源分类', icon: 'tag', placeholder: l === 'none' || l === 'icon' ? '选择资源分类' : '请选择', error: '请选择一个分类' }
    }
    const value = st === 'focus' ? 'aurora' : st === 'error' ? 'hello@aurora' : st === 'disabled' ? 'locked@aurora.design' : ''
    if (l === 'none') return { layout: l, state: st, placeholder: '搜索 12,000+ 款资源', value: st === 'error' ? '#@!' : value, error: '包含不支持的字符' }
    if (l === 'icon') return { layout: l, state: st, icon: 'search', placeholder: '搜索资源、作者', value: st === 'error' ? '#@!' : value, error: '包含不支持的字符' }
    return { layout: l, state: st, label: '邮箱', placeholder: 'you@studio.com', value, error: '邮箱格式不正确' }
  }

  return (
    <div className="divide-y divide-line">
      {layouts.map((l) => (
        <div key={l.id} className="py-5 first:pt-1 last:pb-1" style={{ display: 'grid', gap: 16, gridTemplateColumns: compact ? '1fr' : '200px 1fr', alignItems: 'start' }}>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-[14px] font-semibold">{l.name}</span>
              <span className="text-[11px] font-semibold tracking-[0.04em] text-fg-3 uppercase">{l.en}</span>
            </div>
            <p className="mt-1 text-[12px] leading-[1.55] text-fg-3">{l.use}</p>
          </div>
          <div style={{ ...cols(4, 2, compact), columnGap: 16, rowGap: 16 }}>
            {states.map((st) => (
              <div key={st}>
                <StateHead st={st} />
                <Field {...sample(l.id, st)} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function ChoicePanel({ title, meta, render }: { title: string; meta: string; render: (st: FState) => ReactNode }) {
  const compact = useCompact()
  return (
    <Panel title={title} meta={meta}>
      <div style={{ ...cols(compact ? 4 : 2, 2, compact), columnGap: 16, rowGap: 20 }}>
        {states.map((st) => (
          <div key={st}>
            <StateHead st={st} />
            {render(st)}
          </div>
        ))}
      </div>
    </Panel>
  )
}

/* ---------------- Composite form ---------------- */
function Section({ title, tag, use, children }: { title: string; tag: string; use: string; children: ReactNode }) {
  const compact = useCompact()
  return (
    <div className="py-6 first:pt-2 last:pb-2" style={{ display: 'grid', gap: compact ? 16 : 32, gridTemplateColumns: compact ? '1fr' : '220px 1fr' }}>
      <div>
        <div className="text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
        <div className="mt-1.5">
          <Tag tone="accent">{tag}</Tag>
        </div>
        <p className="mt-2 text-[12px] leading-[1.55] text-fg-3">{use}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function CompositeForm() {
  const compact = useCompact()
  const [lic, setLic] = useState({ personal: true, commercial: true, extended: false })
  const [fmt, setFmt] = useState('figma')
  const [notify, setNotify] = useState(true)
  const [featured, setFeatured] = useState(false)
  const [price, setPrice] = useState(48)
  const g2 = { ...cols(2, 1, compact), columnGap: 16, rowGap: FIELD_GAP }

  return (
    <Panel title="综合示例 · 发布新资源" meta="5 种标签样式 · 按场景组合">
      {/* 工具栏：内嵌标签 + 图标前缀，紧凑高效 */}
      <div className="mb-2 rounded-md bg-surface-2/60 p-3" style={{ ['--cut' as string]: 'var(--surface)' }}>
        <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold tracking-[0.04em] text-fg-3">
          我的资源 · 筛选工具栏
          <Tag>内嵌标签 + 图标前缀</Tag>
        </div>
        <div style={{ display: 'grid', gap: 8, gridTemplateColumns: compact ? '1fr 1fr' : '1.4fr 1fr 1fr 1fr' }}>
          <Field layout="icon" icon="search" placeholder="搜索我的资源" className={compact ? 'col-span-2' : ''} />
          <Field layout="inline" kind="select" label="状态" value="全部" options={['全部', '已发布', '审核中', '草稿']} />
          <Field layout="inline" kind="select" label="排序" value="最新" options={['最新', '销量', '评分', '价格']} />
          <Field layout="icon" icon="calendar" placeholder="2025-06-01 ~ 06-30" className={compact ? 'col-span-2' : ''} />
        </div>
      </div>

      <div className="divide-y divide-line">
        <Section title="基本信息" tag="标签在上" use="字段多、标签长短不一，标签置于上方让输入宽度最大化，窄屏下也易于扫读。">
          <div style={g2}>
            <Field label="资源名称" required max={24} placeholder="例如：星云数据看板 UI 套件" />
            <Field label="作者 / 工作室" placeholder="Aurora Studio" />
            <Field kind="select" label="资源分类" required placeholder="请选择" options={['UI 套件', '插画', '图标', '3D 素材', '字体']} />
            <Field label="版本号（语义化版本）" placeholder="1.0.0" />
            <Field kind="textarea" label="资源简介" placeholder="简要介绍资源包含的内容、适用场景与亮点…" max={500} className={compact ? '' : 'col-span-2'} />
            <div className={compact ? '' : 'col-span-2'}>
              <div className="mb-1.5 text-[12px] font-normal text-fg-2">
                源文件<span className="ml-0.5 text-danger">*</span>
              </div>
              <Upload compactDrop />
            </div>
          </div>
        </Section>

        <Section title="创作者账号" tag="浮动标签" use="字段少但重要，浮动标签压住描边，带来更正式的仪式感，同时保持标签始终可见。">
          <div className="pt-2" style={g2}>
            <Field layout="float" label="收款邮箱" required type="email" placeholder="you@studio.com" value="hello@aurora.design" />
            <Field layout="float" label="确认密码" type="password" placeholder="至少 8 位" />
          </div>
        </Section>

        <Section title="发布设置" tag="图标前缀 + 选择控件" use="日期、时间用图标代替标签，语义一目了然；授权、格式与开关以选择控件呈现。">
          <div className="space-y-3">
            <div style={g2}>
              <Field layout="icon" icon="calendar" placeholder="发布日期 · 2025-06-18" />
              <Field layout="icon" icon="clock" placeholder="发布时间 · 10:00" />
            </div>
            <div style={{ ...cols(2, 1, compact), columnGap: 16, rowGap: FIELD_GAP }}>
              <div>
                <div className="mb-2 text-[12px] font-normal text-fg-2">授权类型</div>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  <Check label="个人" on={lic.personal} onChange={() => setLic((l) => ({ ...l, personal: !l.personal }))} />
                  <Check label="商业" on={lic.commercial} onChange={() => setLic((l) => ({ ...l, commercial: !l.commercial }))} />
                  <Check label="扩展授权" on={lic.extended} onChange={() => setLic((l) => ({ ...l, extended: !l.extended }))} />
                </div>
              </div>
              <div>
                <div className="mb-2 text-[12px] font-normal text-fg-2">源文件格式</div>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {[
                    ['figma', 'Figma'],
                    ['sketch', 'Sketch'],
                    ['xd', 'Adobe XD'],
                  ].map(([k, t]) => (
                    <Check key={k} radio label={t} on={fmt === k} onChange={() => setFmt(k)} />
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-2 flex justify-between text-[12px] font-normal text-fg-2">
                  <span>售价</span>
                  <span className="num text-[14px] font-semibold text-fg">{price === 0 ? '免费' : `$${price}`}</span>
                </div>
                <Slider value={price} onChange={setPrice} />
              </div>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium">有新订单时邮件通知</span>
                  <Switch on={notify} onChange={setNotify} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium">申请首页精选</span>
                  <Switch on={featured} onChange={setFeatured} />
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="推广" tag="无标签" use="区块内只有一个表单项时，标题已说明用途，框体无需再加标签。">
          <div className="flex max-w-md gap-2">
            <Field layout="none" placeholder="输入合作推广码（选填）" className="flex-1" />
            <Btn v="secondary">验证</Btn>
          </div>
        </Section>
      </div>

      <div className="-mx-4 -mb-4 mt-2 flex items-center justify-end gap-2 rounded-b-lg px-4 py-3" style={{ background: 'linear-gradient(90deg, transparent, rgba(130,97,255,.08))' }}>
        <span className="mr-auto text-[12px] text-fg-3">草稿已自动保存 · 刚刚</span>
        <Btn v="ghost">取消</Btn>
        <Btn>提交审核</Btn>
      </div>
    </Panel>
  )
}

/* ---------------- Upload ---------------- */
type UpFile = { id: number; name: string; size: number; progress: number; error?: string }
const fmtSize = (b: number) => (b > 1 << 20 ? `${(b / (1 << 20)).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const LIMIT = 50 << 20
let upSeq = 1

/** 上传框：点击或拖拽上传，文件列表逐个显示进度；超出大小限制标红可重试 / 移除 */
export function Upload({ disabled, compactDrop, initial = [] }: { disabled?: boolean; compactDrop?: boolean; initial?: UpFile[] }) {
  const [files, setFiles] = useState<UpFile[]>(initial)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const run = (id: number) => {
    const t = setInterval(() => {
      setFiles((fs) => {
        const f = fs.find((x) => x.id === id)
        if (!f || f.progress >= 100) {
          clearInterval(t)
          return fs
        }
        return fs.map((x) => (x.id === id ? { ...x, progress: Math.min(100, x.progress + 8 + Math.random() * 18) } : x))
      })
    }, 180)
  }
  const add = (list: { name: string; size: number }[]) => {
    const next = list.map((f) => ({ id: upSeq++, name: f.name, size: f.size, progress: 0, error: f.size > LIMIT ? '超过 50 MB 限制' : undefined }))
    setFiles((fs) => [...fs, ...next])
    next.filter((f) => !f.error).forEach((f) => run(f.id))
  }
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setOver(false)
    if (disabled) return
    add([...e.dataTransfer.files].map((f) => ({ name: f.name, size: f.size })))
  }

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && input.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          !disabled && setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex items-center justify-center gap-3 rounded-sm border border-dashed text-center transition-all duration-200 outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20 ${compactDrop ? 'flex-row px-4 py-4' : 'flex-col px-6 py-7'} ${
          disabled ? 'cursor-not-allowed border-line-2 opacity-50' : over ? 'scale-[1.01] border-accent bg-accent-soft' : 'cursor-pointer border-fg-3/40 bg-surface-2 hover:border-accent/70 hover:bg-surface-3/60'
        }`}
      >
        <span className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 16V4M7 9l5-5 5 5M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />
          </svg>
        </span>
        <span className={compactDrop ? 'text-left' : ''}>
          <span className="block text-[13px] font-semibold">{over ? '松开即可上传' : <>拖拽文件到此处，或 <span className="text-accent">点击选择</span></>}</span>
          <span className="mt-0.5 block text-[11.5px] text-fg-3">支持 .fig / .sketch / .zip，单个文件不超过 50 MB</span>
        </span>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            add([...(e.target.files ?? [])].map((f) => ({ name: f.name, size: f.size })))
            e.target.value = ''
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f) => {
            const done = f.progress >= 100
            return (
              <li key={f.id} className="anim-fade-up flex items-center gap-3 rounded-sm bg-surface-2 px-3 py-2">
                <span className={`grid size-8 shrink-0 place-items-center rounded-xs ${f.error ? 'bg-danger/15 text-danger' : 'bg-surface-3 text-fg-2'}`}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z" />
                    <path d="M14 3.5V8h4" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[12.5px] font-medium">{f.name}</span>
                    <span className={`num shrink-0 text-[12px] ${f.error ? 'text-danger' : done ? 'text-success' : 'text-fg-3'}`}>{f.error ?? (done ? '已完成' : `${Math.floor(f.progress)}%`)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
                      <div className={`h-full rounded-full transition-[width] duration-200 ${f.error ? 'w-full bg-danger' : done ? 'bg-success' : 'bg-accent'}`} style={f.error ? undefined : { width: `${f.progress}%` }} />
                    </div>
                    <span className="mono shrink-0 text-[10.5px] text-fg-3">{fmtSize(f.size)}</span>
                  </div>
                </div>
                <button onClick={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))} aria-label="移除" className="grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-danger/15 hover:text-danger">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** 图片上传：方形缩略格，末尾为添加格 */
function ImageUpload() {
  const palette = ['linear-gradient(135deg,#8261FF,#3D7BFF)', 'linear-gradient(120deg,#FFB547,#FF5FA2)', 'linear-gradient(135deg,#2FC77E,#3D7BFF)']
  const [imgs, setImgs] = useState([0, 1])
  return (
    <div className="flex flex-wrap gap-2">
      {imgs.map((c, i) => (
        <div key={i} className="group/i relative size-20 overflow-hidden rounded-sm" style={{ background: palette[c % 3] }}>
          {i === 0 && <span className="absolute bottom-1 left-1 rounded-xs bg-black/50 px-1 text-[10px] font-semibold text-white">封面</span>}
          <button onClick={() => setImgs((x) => x.filter((_, k) => k !== i))} aria-label="删除" className="absolute inset-0 grid place-items-center bg-black/50 text-[11.5px] font-semibold text-white opacity-0 transition-opacity group-hover/i:opacity-100">
            删除
          </button>
        </div>
      ))}
      {imgs.length < 5 && (
        <button onClick={() => setImgs((x) => [...x, x.length])} className="grid size-20 place-items-center rounded-sm border border-dashed border-fg-3/40 bg-surface-2 text-fg-3 transition-all hover:border-accent/70 hover:text-accent">
          <span className="text-center">
            <span className="block text-[20px] leading-none">+</span>
            <span className="mt-1 block text-[10.5px]">{imgs.length}/5</span>
          </span>
        </button>
      )}
    </div>
  )
}

/* ---------------- Transfer ---------------- */
type TItem = { key: string; label: string; sub: string; disabled?: boolean }
const tSource: TItem[] = [
  { key: 'dash', label: '星云数据看板', sub: 'UI 套件' },
  { key: 'mobile', label: '记账移动应用', sub: '移动端' },
  { key: '3d', label: '暖阳 3D 插画', sub: '3D 素材' },
  { key: 'wire', label: '黑曜石线框图', sub: '线框图' },
  { key: 'icon', label: 'Lumen 图标库', sub: '图标' },
  { key: 'font', label: 'Nova 品牌字体', sub: '字体', disabled: true },
  { key: 'mock', label: 'Studio 样机合集', sub: '样机' },
  { key: 'deck', label: 'Pitch 演示模板', sub: '演示' },
]

function TransferList({ title, items, checked, onToggle, onAll }: { title: string; items: TItem[]; checked: string[]; onToggle: (k: string) => void; onAll: (all: boolean) => void }) {
  const [q, setQ] = useState('')
  const shown = items.filter((i) => (i.label + i.sub).toLowerCase().includes(q.trim().toLowerCase()))
  const avail = shown.filter((i) => !i.disabled)
  const c = avail.filter((i) => checked.includes(i.key)).length
  const all = avail.length > 0 && c === avail.length
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-sm border border-line-2 bg-surface-2">
      <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2.5">
        <Box on={all} half={c > 0 && !all} onClick={() => onAll(!all)} />
        <span className="flex-1 text-[12.5px] font-semibold">{title}</span>
        <span className="mono text-[11px] text-fg-3">
          {checked.length}/{items.length}
        </span>
      </div>
      <div className="shrink-0 px-2 pt-2">
        <label className="flex h-8 items-center gap-2 rounded-xs bg-surface px-2.5 text-fg-3 transition-all focus-within:text-accent focus-within:ring-2 focus-within:ring-accent/30">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索" className="min-w-0 flex-1 bg-transparent text-[12.5px] text-fg outline-none placeholder:text-fg-3" />
        </label>
      </div>
      <ul className="scroll-hover h-52 overflow-y-auto p-1.5">
        {shown.length === 0 && <li className="py-10 text-center text-[12px] text-fg-3">暂无数据</li>}
        {shown.map((i) => (
          <li key={i.key}>
            <button
              disabled={i.disabled}
              onClick={() => onToggle(i.key)}
              className={`flex w-full items-center gap-2.5 rounded-xs px-2 py-1.5 text-left transition-colors ${i.disabled ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface-3'} ${checked.includes(i.key) ? 'bg-accent-soft' : ''}`}
            >
              <Box on={checked.includes(i.key)} onClick={() => !i.disabled && onToggle(i.key)} />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{i.label}</span>
              <span className="shrink-0 text-[11px] text-fg-3">{i.sub}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 穿梭框：左右两列表，勾选后通过中间按钮移动；支持搜索、全选、禁用项 */
export function Transfer({ disabled }: { disabled?: boolean }) {
  const [right, setRight] = useState<string[]>(['dash', 'font'])
  const [lc, setLc] = useState<string[]>([])
  const [rc, setRc] = useState<string[]>([])
  const left = tSource.filter((i) => !right.includes(i.key))
  const rightItems = tSource.filter((i) => right.includes(i.key))
  const tog = (set: typeof setLc) => (k: string) => set((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))
  const allOf = (items: TItem[], set: typeof setLc) => (all: boolean) => set(all ? items.filter((i) => !i.disabled).map((i) => i.key) : [])
  const arrow = (dir: 1 | -1, n: number, onClick: () => void) => (
    <button
      disabled={!n}
      onClick={onClick}
      aria-label={dir > 0 ? '移到右侧' : '移到左侧'}
      className={`grid size-8 place-items-center rounded-sm transition-all duration-200 active:scale-95 ${n ? 'bg-accent text-white hover:bg-accent-hover' : 'bg-surface-3 text-fg-3'}`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: dir < 0 ? 'rotate(180deg)' : undefined }} aria-hidden>
        <path d="m9.5 6 6 6-6 6" />
      </svg>
    </button>
  )
  return (
    <div className={`flex items-center gap-3 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
      <TransferList title="可选资源" items={left} checked={lc} onToggle={tog(setLc)} onAll={allOf(left, setLc)} />
      <div className="flex shrink-0 flex-col gap-2">
        {arrow(1, lc.length, () => {
          setRight((r) => [...r, ...lc])
          setLc([])
        })}
        {arrow(-1, rc.length, () => {
          setRight((r) => r.filter((k) => !rc.includes(k)))
          setRc([])
        })}
      </div>
      <TransferList title="已加入合集" items={rightItems} checked={rc} onToggle={tog(setRc)} onAll={allOf(rightItems, setRc)} />
    </div>
  )
}

function Box({ on, half, onClick }: { on: boolean; half?: boolean; onClick: () => void }) {
  return (
    <span
      role="checkbox"
      aria-checked={half ? 'mixed' : on}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`grid size-4 shrink-0 cursor-pointer place-items-center rounded-[4px] border-2 transition-all duration-150 ${on || half ? 'border-accent bg-accent' : 'border-fg-3/50 hover:border-fg-3'}`}
    >
      {on ? (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      ) : half ? (
        <span className="h-0.5 w-2 rounded-full bg-white" />
      ) : null}
    </span>
  )
}

/** 间距规则示意 */
function SpacingRule() {
  const compact = useCompact()
  return (
    <div style={{ display: 'grid', gap: 24, gridTemplateColumns: compact ? '1fr' : 'minmax(0,1fr) minmax(0,1.2fr)', alignItems: 'center' }}>
      <div className="relative">
        <div className="flex flex-col" style={{ gap: FIELD_GAP }}>
          <Field layout="inline" label="名称" required placeholder="合集名称" />
          <Field layout="inline" kind="select" label="可见范围" value="仅自己可见" options={['仅自己可见', '团队可见', '公开']} />
          <Field layout="inline" label="标签" placeholder="用逗号分隔" />
        </div>
        {[0, 1].map((i) => (
          <span key={i} className="pointer-events-none absolute -right-2 flex h-3 items-center gap-1 text-[10px] text-accent" style={{ top: 40 + i * (40 + FIELD_GAP) }}>
            <span className="h-full w-px bg-accent" />
            <span className="mono">12</span>
          </span>
        ))}
      </div>
      <ul className="space-y-2 text-[12.5px] text-fg-2">
        <li><b className="text-fg">表单项间距 12px</b> · 多个表单项上下排列时，框体与框体之间固定 12px（含错误提示时由提示文字占用）。</li>
        <li><b className="text-fg">分组间距 24px</b> · 不同字段分组之间留 24px，或用分割线 + 区块标题隔开。</li>
        <li><b className="text-fg">横向间距 16px</b> · 双列排布时，左右列间距 16px。</li>
        <li><b className="text-fg">标签在上</b> · 标签与框体间距 6px，计入表单项内部，不影响 12px 项间距。</li>
      </ul>
    </div>
  )
}

/* ---------------- Page ---------------- */
export function Forms() {
  const compact = useCompact()
  const [cb, setCb] = useState<Record<string, boolean>>({ default: false, focus: true, error: false, disabled: true })
  const [rd, setRd] = useState<Record<string, string>>({ default: 'a', focus: 'b', error: '', disabled: 'a' })
  const [sw, setSw] = useState<Record<string, boolean>>({ default: false, focus: true, error: false, disabled: true })
  const [rg, setRg] = useState<Record<string, number>>({ default: 40, focus: 65, error: 90, disabled: 30 })

  return (
    <div className="g-sec">
      <Panel title="输入框 · Input" meta="5 种标签样式 × 4 种状态">
        <FieldMatrix kind="text" />
      </Panel>

      <Panel title="选择框 · Select" meta="点击展开选项">
        <FieldMatrix kind="select" />
      </Panel>

      <Panel title="多行文本 · Textarea" meta="标签在上 / 浮动标签">
        <div style={{ ...cols(4, 2, compact), columnGap: 16, rowGap: 20 }}>
          {states.map((st) => (
            <div key={st}>
              <StateHead st={st} />
              <Field kind="textarea" layout={st === 'focus' || st === 'disabled' ? 'float' : 'top'} state={st} label="资源简介" placeholder="介绍资源的内容与亮点…" value={st === 'disabled' ? '已锁定，审核中不可编辑' : st === 'error' ? '太短' : ''} error="至少 20 个字" />
            </div>
          ))}
        </div>
      </Panel>

      <div className="g-row" style={{ ['--n' as string]: compact ? 24 : 12 }}>
        <ChoicePanel
          title="复选框 · Checkbox"
          meta="多选"
          render={(st) => (
            <div className="space-y-2">
              <Check label="商业授权" on={cb[st]} focus={st === 'focus'} error={st === 'error'} disabled={st === 'disabled'} onChange={() => setCb((c) => ({ ...c, [st]: !c[st] }))} />
              <Check label="扩展授权" on={false} error={st === 'error'} disabled={st === 'disabled'} />
            </div>
          )}
        />
        <ChoicePanel
          title="单选框 · Radio"
          meta="互斥"
          render={(st) => (
            <div className="space-y-2">
              {['a', 'b'].map((r) => (
                <Check key={r} radio label={r === 'a' ? 'Figma' : 'Sketch'} on={rd[st] === r} focus={st === 'focus' && rd[st] === r} error={st === 'error'} disabled={st === 'disabled'} onChange={() => setRd((x) => ({ ...x, [st]: r }))} />
              ))}
            </div>
          )}
        />
        <ChoicePanel
          title="开关 · Switch"
          meta="即时生效"
          render={(st) => (
            <div className="flex items-center gap-2.5">
              <Switch on={sw[st]} focus={st === 'focus'} error={st === 'error'} disabled={st === 'disabled'} onChange={(v) => setSw((s) => ({ ...s, [st]: v }))} />
              <span className={`text-[12.5px] ${st === 'error' ? 'text-danger' : st === 'disabled' ? 'text-fg-3' : 'text-fg-2'}`}>{st === 'error' ? '需先绑定邮箱' : sw[st] ? '已开启' : '已关闭'}</span>
            </div>
          )}
        />
        <ChoicePanel
          title="滑块 · Slider"
          meta="范围取值"
          render={(st) => (
            <div>
              <div className={`mb-1.5 text-right text-[12px] mono ${st === 'error' ? 'text-danger' : 'text-fg'}`}>${rg[st]}</div>
              <Slider value={rg[st]} focus={st === 'focus'} error={st === 'error'} disabled={st === 'disabled'} onChange={(v) => setRg((r) => ({ ...r, [st]: v }))} />
              {st === 'error' && <div className="mt-1 text-[11px] text-danger">超出上限 $80</div>}
            </div>
          )}
        />
      </div>

      <div className="g-row" style={nn(12, 24, compact)}>
        <Panel title="上传框 · Upload" meta="点击 / 拖拽 · 进度 · 大小校验">
          <div className="space-y-5">
            <Upload initial={[{ id: -1, name: '星云看板-v2.4.fig', size: 86 << 20, progress: 100, error: '超过 50 MB 限制' }, { id: -2, name: '预览图合集.zip', size: 24 << 20, progress: 100 }]} />
            <div>
              <div className="mb-2 text-[12px] font-normal text-fg-2">图片上传 · 最多 5 张</div>
              <ImageUpload />
            </div>
            <div>
              <StateHead st="disabled" />
              <Upload disabled compactDrop />
            </div>
          </div>
        </Panel>
        <Panel title="穿梭框 · Transfer" meta="搜索 · 全选 · 禁用项">
          <Transfer />
          <p className="pt-3 text-[12px] leading-relaxed text-fg-3">勾选左侧条目后点击 → 移入右侧，反之亦然；禁用项（如 Nova 品牌字体）不可勾选与移动。按钮仅在有勾选项时可用。</p>
        </Panel>
      </div>

      <Panel title="表单组合间距 · Spacing" meta={`项间距 ${FIELD_GAP}px`}>
        <SpacingRule />
      </Panel>

      <CompositeForm />
    </div>
  )
}
