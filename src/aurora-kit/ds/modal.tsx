import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Panel, Tag } from './ui'
import { nn, spanPx, useCompact, useGrid } from './layout'
import { Btn, CreditBtn } from './components'
import { FIELD_GAP, Field, FieldLayout } from './forms'
import { G } from './glyphs'
import { CalendarDays, Clock, Download, ExternalLink, HardDrive, Heart, History, Monitor, Play, RectangleHorizontal, Star, WxHitReplicate, type LucideIcon } from './icons'

import { toast } from './feedback'

const css = `
@keyframes m-fade { from { opacity: 0 } }
@keyframes m-pop { from { opacity: 0; transform: translateY(8px) scale(.96) } }
@keyframes m-out { to { opacity: 0; transform: translateY(4px) scale(.98) } }
@keyframes m-fade-out { to { opacity: 0 } }
.m-backdrop { animation: m-fade .2s ease-out both }
.m-panel { animation: m-pop .28s cubic-bezier(.34,1.36,.64,1) both }
.m-closing .m-backdrop { animation: m-fade-out .16s ease-in both }
.m-closing .m-panel { animation: m-out .16s ease-in both }
`

/* ================= Size ================= */
type Size = 'sm' | 'md' | 'lg' | 'xl'
/** 宽度 = 栅格跨列（按内容密度）并夹在最小 / 最大值之间 */
export const sizeSpec: Record<Size, { span: number; min: number; max: number; use: string }> = {
  sm: { span: 6, min: 360, max: 420, use: '提示、确认、删除等单一决策' },
  md: { span: 9, min: 480, max: 600, use: '单列表单、分步表单、设置项' },
  lg: { span: 14, min: 720, max: 920, use: '多模块详情、双栏信息展示' },
  xl: { span: 18, min: 960, max: 1120, use: '批量列表编辑，如批量上传素材' },
}
/** 宽度按栅格列宽换算，再限制在 min–max 之间，且不超过视口宽度 − 48 */
export function modalWidth(size: Size, g: { C: number; W: number }) {
  const { span, min, max } = sizeSpec[size]
  return Math.round(Math.min(Math.max(spanPx(span, g.C), min), max, g.W - 48))
}
/** 带信息的媒体预览：固定尺寸，不随媒体比例变化 */
export const MEDIA = { w: 1120, h: 720, side: 320, gap: 48 }

const useViewport = () => {
  const [v, set] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => set({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return v
}

/* ================= Primitive ================= */
type Variant = 'panel' | 'media' | 'bare'
const InDrawer = createContext(false)

/**
 * 弹窗容器（最高层级，覆盖导航栏）。
 * - panel：三段式面板，宽度由栅格计算，居中于内容区
 * - media：带信息的媒体预览，固定尺寸，居中于视口
 * - bare：纯媒体预览，无面板背景，媒体直接落在遮罩上
 */
export function Modal({ open, onClose, size = 'md', variant = 'panel', dismissible = true, width, children, label }: { open: boolean; onClose: () => void; size?: Size; variant?: Variant; dismissible?: boolean; /** panel 固定宽度（覆盖 size 栅格计算，仍不超过视口宽度 − 48） */ width?: number; children: ReactNode; label: string }) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const g = useGrid()
  const vp = useViewport()

  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
    } else if (mounted) {
      setClosing(true)
      const t = setTimeout(() => setMounted(false), 160)
      return () => clearTimeout(t)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismissible && onClose()
    window.addEventListener('keydown', onKey)
    panel.current?.focus()
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [mounted, dismissible, onClose])

  if (!mounted) return null

  const style =
    variant === 'panel'
      ? { width: width ? Math.min(width, g.W - 48) : modalWidth(size, g) }
      : variant === 'media'
        ? { width: Math.min(MEDIA.w, vp.w - MEDIA.gap * 2), height: Math.min(MEDIA.h, vp.h - MEDIA.gap * 2) }
        : undefined

  return createPortal(
    <div className={`fixed inset-0 z-[1000] ${closing ? 'm-closing' : ''}`} role="dialog" aria-modal="true" aria-label={label}>
      <style>{css}</style>
      <div className={`m-backdrop absolute inset-0 backdrop-blur-sm bg-black/60`} onClick={() => dismissible && onClose()} />
      {variant === 'bare' && (
        <button onClick={onClose} aria-label="关闭" className="m-backdrop absolute top-5 right-5 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20">
          <G n="x" size={18} />
        </button>
      )}
      {/* 所有弹窗都按整个视口居中（不按右侧内容区 / 栅格偏移）；宽度仍按栅格列宽规范计算 */}
      <div className="pointer-events-none relative flex h-full items-center justify-center px-6 py-6">
        <div
          ref={panel}
          tabIndex={-1}
          style={style}
          className={`m-panel flex max-h-full flex-col outline-none ${variant === 'bare' ? '' : 'pointer-events-auto overflow-hidden rounded-lg bg-surface shadow-[0_24px_80px_-12px_rgba(0,0,0,.7)]'}`}
        >
          {/* 弹窗内表单默认内嵌标签 */}
          <InDrawer.Provider value={false}>
            <FieldLayout value="inline">{children}</FieldLayout>
          </InDrawer.Provider>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/* ================= 三段式 ================= */
type Tone = 'info' | 'success' | 'warning' | 'danger'
const toneCls: Record<Tone, string> = { info: 'bg-blue/15 text-blue', success: 'bg-success/15 text-success', warning: 'bg-warning/15 text-warning', danger: 'bg-danger/15 text-danger' }
const toneGlyph: Record<Tone, string> = { info: 'i', success: '✓', warning: '!', danger: '!' }

/** 标题区 · 信息提示：类型图标 + 标题，居左横排 */
export function TipHead({ tone, title }: { tone: Tone; title: string }) {
  return (
    <header className="flex shrink-0 items-center gap-3 px-6 pt-6">
      <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${toneCls[tone]}`}>{toneGlyph[tone]}</span>
      <h3 className="text-[16px] font-bold tracking-[-0.015em]">{title}</h3>
    </header>
  )
}

/** 标题区 · 默认：标题居左，无关闭按钮；右侧可放步骤条 */
export function TitleHead({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="flex shrink-0 items-center gap-6 px-6 pt-6">
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[16px] font-bold tracking-[-0.015em]">{title}</h3>
      </div>
      {right}
    </header>
  )
}

/** 标题区 · 多模块：下划线选项切换代替标题 */
export function TabHead({ tabs, value, onChange }: { tabs: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <header role="tablist" className="flex shrink-0 gap-6 px-6 pt-6">
      {tabs.map((t, i) => (
        <button key={t} role="tab" aria-selected={value === i} onClick={() => onChange(i)} className={`relative pb-3 text-[15px] font-bold tracking-[-0.01em] transition-colors ${value === i ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
          {t}
          <span className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-accent transition-transform duration-200 ${value === i ? 'scale-x-100' : 'scale-x-0'}`} />
        </button>
      ))}
    </header>
  )
}

/** 步骤条：放在标题区右侧 */
function Steps({ steps, cur }: { steps: string[]; cur: number }) {
  return (
    <ol className="flex shrink-0 items-center gap-2">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          {i > 0 && <span className={`h-px w-5 ${i <= cur ? 'bg-accent' : 'bg-line-2'}`} />}
          <span className={`grid size-5 place-items-center rounded-full text-[10.5px] font-bold transition-colors ${i < cur ? 'bg-accent text-white' : i === cur ? 'bg-accent-soft text-accent ring-1 ring-accent' : 'bg-surface-3 text-fg-3'}`}>
            {i < cur ? <G n="check" size={11} /> : i + 1}
          </span>
          <span className={`text-[12px] font-semibold whitespace-nowrap ${i === cur ? 'text-fg' : 'text-fg-3'}`}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

/** 内容区：按需滚动，滚动条悬停显示；下方紧跟按钮区（footer）时将 24px 间距置于滚动视口外侧（mb-6），保证内容过长滚动时与底部按钮区始终保持 24px 间距 */
export function Body({ children, className = '', style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return <div className={`scroll-hover min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6 [&:has(+footer)]:mb-6 [&:has(+footer)]:pb-0 ${className}`} style={style}>{children}</div>
}

/** 按钮区：普通弹窗居右；抽屉居左，子项按主操作在先的顺序传入。 */
export function Foot({ children, note }: { children: ReactNode; note?: ReactNode }) {
  const inDrawer = useContext(InDrawer)
  if (inDrawer) {
    return (
      <footer className="flex shrink-0 flex-wrap items-center justify-start gap-2 px-6 pb-6">
        {children}
        {note && <div className="ml-auto min-w-0 text-sm text-fg-2">{note}</div>}
      </footer>
    )
  }
  return (
    <footer className="flex shrink-0 items-center justify-end gap-2 px-6 pb-6">
      {note && <div className="mr-auto text-[12px] text-fg-3">{note}</div>}
      {children}
    </footer>
  )
}

const Spinner = () => <span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />

const useToggle = () => {
  const [open, set] = useState(false)
  return { open, show: useCallback(() => set(true), []), hide: useCallback(() => set(false), []) }
}

/* ================= 1. 信息提示 / 确认 ================= */
const tips: Record<Tone, { title: string; text: string; ok: string; cancel?: boolean }> = {
  info: { title: '新版本已发布', text: '星云数据看板 v2.4.0 已上线，新增 32 个图表组件。已购买用户可免费更新。', ok: '知道了' },
  success: { title: '提交成功', text: '资源已进入审核队列，预计 1–2 个工作日内完成，结果将通过邮件通知你。', ok: '完成' },
  warning: { title: '有未保存的修改', text: '离开后，当前页面的修改将不会被保存。确定要离开吗？', ok: '仍然离开', cancel: true },
  danger: { title: '删除该资源？', text: '删除后，资源将从商店下架，已购买用户仍可下载。此操作无法撤销。', ok: '删除', cancel: true },
}

function ConfirmDemo({ tone }: { tone: Tone }) {
  const m = useToggle()
  const t = tips[tone]
  const [loading, setLoading] = useState(false)
  const ok = () => {
    if (!t.cancel) return m.hide()
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      m.hide()
      toast(tone === 'danger' ? '已删除 · 星云数据看板' : '已离开当前页面')
    }, 900)
  }
  return (
    <>
      <TriggerRow tone={toneCls[tone]} glyph={toneGlyph[tone]} title={t.title} sub={t.cancel ? '确认 · 双按钮' : '提示 · 单按钮'} onClick={m.show} />
      <Modal open={m.open} onClose={m.hide} size="sm" label={t.title} dismissible={!loading}>
        <TipHead tone={tone} title={t.title} />
        <Body>
          <p className="text-[13px] leading-relaxed text-fg-2">{t.text}</p>
        </Body>
        <Foot>
          {t.cancel && (
            <Btn v="ghost" onClick={m.hide} disabled={loading}>
              取消
            </Btn>
          )}
          <Btn v={tone === 'danger' ? 'danger' : 'primary'} onClick={ok} disabled={loading}>
            {loading && <Spinner />}
            {loading ? '处理中' : t.ok}
          </Btn>
        </Foot>
      </Modal>
    </>
  )
}

/**
 * 信息确认弹窗（可复用）：TipHead + 说明文字 + 取消 / 确认双按钮。
 * 仅作信息提示，点击确认即执行（删除类不再要求输入 DELETE 二次确认）；onConfirm 返回 Promise 时按钮显示处理中。
 * 传入 cost 时确认按钮改为影豆扣除按钮 CreditBtn（名称 + 右侧消耗标签），用于需扣除积分的操作。
 */
export function ConfirmModal({ open, onClose, onConfirm, tone = 'danger', title, desc, confirm = tone === 'danger' ? '删除' : '确定', cancel = '取消', cost }: { open: boolean; onClose: () => void; onConfirm: () => void | Promise<unknown>; tone?: Tone; title: string; desc?: ReactNode; confirm?: string; cancel?: string; /** 影豆消耗：设置后确认按钮为 CreditBtn */ cost?: number }) {
  const [loading, setLoading] = useState(false)
  const ok = async () => {
    setLoading(true)
    try {
      await onConfirm()
      onClose()
    } finally {
      setLoading(false)
    }
  }
  return (
    <Modal open={open} onClose={onClose} size="sm" label={title} dismissible={!loading}>
      <TipHead tone={tone} title={title} />
      <Body>{desc && <p className="text-[13px] leading-relaxed text-fg-2">{desc}</p>}</Body>
      <Foot>
        <Btn v="ghost" onClick={onClose} disabled={loading}>
          {cancel}
        </Btn>
        {cost != null && !loading ? (
          <CreditBtn label={confirm} cost={cost} onClick={ok} />
        ) : (
          <Btn v={tone === 'danger' ? 'danger' : 'primary'} onClick={ok} disabled={loading}>
            {loading && <Spinner />}
            {loading ? '处理中' : confirm}
          </Btn>
        )}
      </Foot>
    </Modal>
  )
}

/* ================= 2. 表单弹窗 ================= */
function FormDemo() {
  const m = useToggle()
  const [name, setName] = useState('')
  const [err, setErr] = useState(false)
  const [loading, setLoading] = useState(false)
  const submit = () => {
    if (!name.trim()) return setErr(true)
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      m.hide()
      toast(`已创建合集 · ${name}`)
      setName('')
    }, 900)
  }
  return (
    <>
      <TriggerRow tone="bg-accent-soft text-accent" glyph="+" title="新建合集" sub="默认标题区 · 单页表单" onClick={m.show} />
      <Modal open={m.open} onClose={m.hide} label="新建合集" dismissible={!loading}>
        <TitleHead title="新建合集" />
        <Body className="flex flex-col" style={{ gap: FIELD_GAP }}>
          <Field layout="inline" label="合集名称" required max={30} placeholder="例如：2025 深色看板灵感" state={err ? 'error' : 'default'} error="请填写合集名称" onChange={(v) => { setName(v); setErr(false) }} />
          <Field layout="inline" kind="select" label="可见范围" value="仅自己可见" options={['仅自己可见', '团队可见', '公开']} />
          <Field layout="inline" kind="textarea" label="描述" max={200} placeholder="简单介绍这个合集…" />
        </Body>
        <Foot>
          <Btn v="ghost" onClick={m.hide} disabled={loading}>
            取消
          </Btn>
          <Btn onClick={submit} disabled={loading}>
            {loading && <Spinner />}
            {loading ? '创建中' : '创建'}
          </Btn>
        </Foot>
      </Modal>
    </>
  )
}

function StepDemo() {
  const m = useToggle()
  const steps = ['基本信息', '上传文件', '定价发布']
  const [cur, setCur] = useState(0)
  const [loading, setLoading] = useState(false)
  const close = () => {
    m.hide()
    setTimeout(() => setCur(0), 200)
  }
  const done = () => {
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      close()
      toast('已提交审核 · 星云数据看板')
    }, 900)
  }
  return (
    <>
      <TriggerRow tone="bg-accent-soft text-accent" glyph="→" title="发布资源" sub="标题 + 步骤条 · 分步表单" onClick={m.show} />
      <Modal open={m.open} onClose={close} label="发布资源" dismissible={!loading}>
        <TitleHead title="发布资源" right={<Steps steps={steps} cur={cur} />} />
        <Body>
          <div key={cur} className="anim-fade-up flex flex-col" style={{ gap: FIELD_GAP }}>
            {cur === 0 && (
              <>
                <Field layout="inline" label="资源名称" required max={24} placeholder="例如：星云数据看板 UI 套件" />
                <Field layout="inline" kind="select" label="资源分类" placeholder="请选择" options={['UI 套件', '插画', '图标', '3D 素材', '字体']} />
                <Field layout="inline" kind="textarea" label="简介" placeholder="介绍资源的内容与亮点…" />
              </>
            )}
            {cur === 1 && (
              <button onClick={() => toast('选择文件')} className="flex w-full flex-col items-center justify-center gap-2 rounded-md bg-surface-2 px-6 py-10 text-center transition-colors hover:bg-surface-3">
                <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-[18px] font-bold text-accent">↑</span>
                <span className="text-[13px] font-semibold">点击或拖拽上传源文件</span>
                <span className="text-[11.5px] text-fg-3">支持 .fig / .sketch / .zip，单个文件不超过 2 GB</span>
              </button>
            )}
            {cur === 2 && (
              <>
                <Field layout="inline" label="售价（美元）" required placeholder="48，填 0 为免费" />
                <Field layout="inline" kind="select" label="授权类型" value="商业授权" options={['个人授权', '商业授权', '扩展授权']} />
              </>
            )}
          </div>
        </Body>
        <Foot note={`第 ${cur + 1} / ${steps.length} 步`}>
          {cur === 0 ? (
            <Btn v="ghost" onClick={close}>
              取消
            </Btn>
          ) : (
            <Btn v="ghost" onClick={() => setCur((c) => c - 1)} disabled={loading}>
              上一步
            </Btn>
          )}
          {cur < steps.length - 1 ? (
            <Btn onClick={() => setCur((c) => c + 1)}>下一步</Btn>
          ) : (
            <Btn onClick={done} disabled={loading}>
              {loading && <Spinner />}
              {loading ? '提交中' : '提交审核'}
            </Btn>
          )}
        </Foot>
      </Modal>
    </>
  )
}

/* ================= 3. 信息展示弹窗 ================= */
const specs = [
  ['资源编号', 'AUR-2025-0612'],
  ['作者', 'Pixsellz'],
  ['分类', 'UI 套件 · Dashboard'],
  ['文件格式', 'Figma · Auto Layout 5'],
  ['页面 / 组件', '120 页 · 300+ 组件'],
  ['文件大小', '86 MB'],
  ['授权', '商业授权'],
  ['最近更新', '2025-06-12'],
]
const logs = [
  ['v2.4.0', '2025-06-12', '新增 32 个图表组件，支持变量驱动的深浅主题。'],
  ['v2.3.1', '2025-04-28', '修复表格组件在 Auto Layout 下的溢出问题。'],
  ['v2.3.0', '2025-03-15', '新增移动端看板 24 屏，优化图标对齐。'],
  ['v2.2.0', '2025-01-20', '重构颜色样式，统一为 Aurora 色板。'],
  ['v2.1.0', '2024-11-02', '新增日历、甘特图模块。'],
  ['v2.0.0', '2024-08-18', '全面升级为组件属性与变体结构。'],
]

function SpecList() {
  return (
    <dl className="divide-y divide-line">
      {specs.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 py-2.5 text-[12.5px]">
          <dt className="text-fg-3">{k}</dt>
          <dd className="truncate text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function InfoDemo() {
  const m = useToggle()
  return (
    <>
      <TriggerRow tone="bg-blue/15 text-blue" glyph="i" title="授权说明" sub="默认标题区 · 单模块展示" onClick={m.show} />
      <Modal open={m.open} onClose={m.hide} label="授权说明">
        <TitleHead title="商业授权说明" />
        <Body className="space-y-3 text-[13px] leading-relaxed text-fg-2">
          <p>购买商业授权后，你可以将本资源用于个人或客户的商业项目，包括网站、应用、营销物料等，项目数量不限。</p>
          <ul className="space-y-1.5">
            {['可修改、组合后用于最终产品', '可用于付费客户项目', '不可二次售卖或作为模板再分发', '不可用于商标或 Logo 注册'].map((t, i) => (
              <li key={t} className="flex gap-2">
                <span className={i < 2 ? 'text-success' : 'text-danger'}>{i < 2 ? '✓' : '×'}</span>
                {t}
              </li>
            ))}
          </ul>
        </Body>
        <Foot>
          <Btn onClick={m.hide}>我知道了</Btn>
        </Foot>
      </Modal>
    </>
  )
}

function TabInfoDemo() {
  const m = useToggle()
  const [tab, setTab] = useState(0)
  return (
    <>
      <TriggerRow tone="bg-blue/15 text-blue" glyph="≡" title="资源详情" sub="选项切换标题区 · 多模块分页" onClick={m.show} />
      <Modal open={m.open} onClose={m.hide} size="lg" label="资源详情">
        <TabHead tabs={['概览', '参数', '更新日志']} value={tab} onChange={setTab} />
        <Body>
          <div key={tab} className="anim-fade-up">
            {tab === 0 && (
              <div className="flex gap-5">
                <span className="size-24 shrink-0 rounded-md" style={{ background: 'linear-gradient(135deg,#8261FF,#3D7BFF)' }} />
                <div className="min-w-0 space-y-2.5 text-[13px] leading-relaxed text-fg-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-[16px] font-bold tracking-[-0.015em] text-fg">星云数据看板 UI 套件</h4>
                    <Tag tone="success">已上架</Tag>
                  </div>
                  <p>面向 SaaS 后台与数据分析产品的深色优先看板套件，包含 120+ 页面与 300+ 组件，所有组件均基于 Auto Layout 5 与变量构建，可一键切换深浅主题。</p>
                  <p>覆盖总览、用户分析、营收、订单、设置等常见模块，提供 40+ 种图表样式。每个组件都提供完整的状态变体与使用说明页。</p>
                </div>
              </div>
            )}
            {tab === 1 && <SpecList />}
            {tab === 2 && (
              <ol>
                {logs.map(([v, d, t], i) => (
                  <li key={v} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < logs.length - 1 && <span className="absolute top-3 bottom-0 left-[5px] w-px bg-line-2" />}
                    <span className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ${i === 0 ? 'bg-accent shadow-[0_0_0_4px_rgba(130,97,255,.2)]' : 'bg-surface-3'}`} />
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="mono text-[13px] font-semibold">{v}</span>
                        <span className="mono text-[11px] text-fg-3">{d}</span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-fg-2">{t}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Body>
        <Foot note="$48 · 一次购买，终身更新">
          <Btn v="ghost" onClick={m.hide}>关闭</Btn>
          <Btn v="secondary" onClick={() => toast('已加入收藏')}>收藏</Btn>
          <Btn onClick={() => toast('已加入购物车')}>加入购物车</Btn>
        </Foot>
      </Modal>
    </>
  )
}

/* ================= 4. 媒体预览 ================= */
const u = (id: string, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`
type Media = { id: string; title: string; author: string; w: number; h: number; fmt: string; size: string; date: string; tags: string[] }
const gallery: Media[] = [
  { id: 'photo-1601042879364-f3947d3f9c16', title: '雨夜东京 · 赛博街景', author: 'Valentin Beauvais', w: 5304, h: 7952, fmt: 'JPG', size: '12.4 MB', date: '2025-06-10', tags: ['城市', '夜景', '霓虹'] },
  { id: 'photo-1620641788421-7a1c342ea42e', title: '流体渐变 · Purple Wave', author: 'Milad Fakurian', w: 8000, h: 6000, fmt: 'JPG', size: '9.8 MB', date: '2025-05-22', tags: ['抽象', '渐变'] },
  { id: 'photo-1635776063328-153b13e3c245', title: '柔雾 · 薰衣草渐变', author: 'MagicPattern', w: 5120, h: 2880, fmt: 'PNG', size: '6.1 MB', date: '2025-04-18', tags: ['壁纸', '渐变', '颗粒'] },
  { id: 'photo-1542902093-d55926049754', title: '霓虹招牌', author: 'lf.Franciz', w: 3538, h: 5304, fmt: 'JPG', size: '7.2 MB', date: '2025-03-30', tags: ['商业', '霓虹'] },
]
const ratio = (m: Media) => {
  const r = m.w / m.h
  return r > 1.6 ? '16:9' : r > 1.2 ? '4:3' : r > 0.9 ? '1:1' : r > 0.7 ? '3:4' : '2:3'
}

/** 第一种：纯媒体预览 —— 无标题区 / 按钮区 / 面板背景 */
function PureDemo() {
  const m = useToggle()
  const [i, setI] = useState(0)
  const cur = gallery[i]
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {gallery.slice(0, 4).map((g, k) => (
          <button key={g.id} onClick={() => { setI(k); m.show() }} className="group/t relative aspect-[4/3] overflow-hidden rounded-sm">
            <img src={u(g.id, 400)} alt={g.title} className="size-full object-cover transition-transform duration-500 group-hover/t:scale-105" />
            <span className="mono absolute right-1.5 bottom-1.5 rounded-xs bg-black/55 px-1 text-[10px] text-white">{ratio(g)}</span>
          </button>
        ))}
      </div>
      <Modal open={m.open} onClose={m.hide} variant="bare" label={cur.title}>
        <img
          key={cur.id}
          src={u(cur.id, 2000)}
          alt={cur.title}
          className="pointer-events-auto block rounded-md object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]"
          style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)' }}
        />
      </Modal>
    </>
  )
}

/**
 * 多媒体详情弹窗 · 右侧详情面板模块（均为选填，按媒体实际数据渲染）：
 * - MediaSource：创作者 / 来源微卡片（圆形头像或特色图标 + 名称 + 附属信息，可带右侧徽标）
 * - MediaStat：核心数据格（带微弱底色的图标 + 指标名称 + 数值）
 * - MediaAction：底部次级操作（图标 + 名称；与主操作同排且数量 ≥ 2 时收为方形图标按钮，悬浮显示名称）
 */
export type MediaSource = { name: ReactNode; sub?: ReactNode; avatar?: string; icon?: ReactNode; badge?: ReactNode }
export type MediaStat = { icon: LucideIcon; label: string; value: ReactNode }
export type MediaAction = { icon: ReactNode; label: string; onClick?: () => void; disabled?: boolean }
export type MediaGallery = { title: string; items: { src?: string; name: string }[] }
/** 头部元信息：普通节点同行以 · 分隔；{ icon, text } 为带线性图标的独立行（如创建时间 / 更新时间各占一行） */
export type MediaMeta = ReactNode | { icon: LucideIcon; text: ReactNode }
const isIconMeta = (m: MediaMeta): m is { icon: LucideIcon; text: ReactNode } => typeof m === 'object' && m !== null && 'icon' in m && 'text' in m
/** 标签：字符串为中性胶囊；带 tone 时为对应语义色的极淡底色胶囊（状态类，如「已拆解」） */
export type MediaTag = string | { label: string; tone?: 'accent' | 'success' | 'warning' | 'danger' | 'pink' | 'blue' | 'violet' }
const TAG_TONE = {
  neutral: 'bg-surface-2 text-fg-2',
  accent: 'bg-accent-soft text-accent',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  pink: 'bg-pink/10 text-pink',
  blue: 'bg-blue/10 text-blue',
  violet: 'bg-violet/10 text-violet',
}

/** 模块间距（20）与模块内小标题 */
const MOD = 'mt-5 first:mt-0'
const ModTitle = ({ children }: { children: ReactNode }) => <h5 className="mb-2.5 text-[12px] font-semibold text-fg-3">{children}</h5>

/** 模块 2：创作者 / 来源微卡片 */
function SourceCard({ s }: { s: MediaSource }) {
  return (
    <div className={`${MOD} flex items-center gap-3 rounded-md bg-surface-2 p-3`}>
      {s.avatar ? (
        <img src={s.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-fg-2">{s.icon}</span>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] leading-snug font-semibold text-fg">{s.name}</div>
        {s.sub && <div className="mt-0.5 truncate text-[12px] text-fg-3">{s.sub}</div>}
      </div>
      {s.badge && <span className="shrink-0">{s.badge}</span>}
    </div>
  )
}

/** 模块 3：核心数据矩阵 —— 数量不限，2 列等宽平铺、自动换行；奇数项时最后一格占满整行。格内：图标 + 指标名同行，下方大字数值 */
function StatGrid({ stats }: { stats: MediaStat[] }) {
  const odd = stats.length % 2 === 1
  return (
    <div className={`${MOD} grid grid-cols-2 gap-2`}>
      {stats.map(({ icon: I, label, value }, i) => (
        <div key={label} className={`min-w-0 rounded-md bg-surface-2 p-3 ${odd && i === stats.length - 1 ? 'col-span-2' : ''}`}>
          <div className="flex items-center gap-1.5 text-fg-3">
            <I size={16} />
            <span className="truncate text-[12px]">{label}</span>
          </div>
          <div className="num mt-1.5 truncate text-[18px] leading-tight font-bold text-fg">{value}</div>
        </div>
      ))}
    </div>
  )
}

/**
 * 多媒体详情弹窗（规范组件）：固定 MEDIA.w × MEDIA.h。
 * 左侧媒体区深色留黑、内容 contain 适配任意比例，下方可放缩略图条。
 * 右侧 320 详情面板：顶部「标题 + 关闭」行 → 可滚动的模块区 → 固定底部操作栏。模块自上而下：
 *   1 头部基础信息（标题最多两行 + 淡色时间 / 状态）· 2 创作者 / 来源卡片 · 3 核心数据矩阵 · 4 标签流（短标识 / 状态 / 平台）
 *   · 描述段落（长文本，左对齐）· 形象缩略图 · 5 辅助明细列表（剩余短信息；无内容时隐藏）
 * 视频、图片、音频、音色、数字人等所有素材详情统一使用。
 */
export function MediaDetail({ open, onClose, label, media, strip, heading = '详细信息', title, meta, source, stats, tags, desc, descLabel = '描述', gallery, details, fields, actions, primary }: { open: boolean; onClose: () => void; label: string; media: ReactNode; strip?: ReactNode; heading?: string; title: ReactNode; meta?: MediaMeta[]; source?: MediaSource; stats?: MediaStat[]; tags?: MediaTag[]; desc?: ReactNode; descLabel?: string; gallery?: MediaGallery; details?: [string, ReactNode][]; /** 已废弃：同 details */ fields?: [string, ReactNode][]; actions?: MediaAction[]; primary?: ReactNode }) {
  const kv = details ?? fields ?? []
  const metaAll = meta?.filter(Boolean) ?? []
  const meta_ = metaAll.filter((m) => !isIconMeta(m)) as ReactNode[]
  const metaRows = metaAll.filter(isIconMeta)
  const compact = !!primary && (actions?.length ?? 0) >= 2
  const foot = !!primary || !!actions?.length
  return (
    <Modal open={open} onClose={onClose} variant="media" label={label}>
      <div className="flex size-full min-h-0">
        {/* 媒体区：任意比例均在固定区域内完整显示（contain） */}
        <div className="relative flex min-w-0 flex-1 flex-col bg-[#050508]">
          <div className="relative flex min-h-0 flex-1 items-center justify-center p-6">{media}</div>
          {strip && <div className="flex shrink-0 justify-center gap-2 pb-4">{strip}</div>}
        </div>
        {/* 详情面板：上 标题 + 关闭 / 中 模块（可滚动）/ 下 固定操作栏 */}
        <aside className="flex min-h-0 shrink-0 flex-col bg-surface" style={{ width: MEDIA.side }}>
          <div className="flex shrink-0 items-center justify-between px-6 pt-6 pb-2">
            <h3 className="text-[15px] font-bold tracking-[-0.01em]">{heading}</h3>
            <button onClick={onClose} aria-label="关闭" className="-mr-1.5 grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
              <G n="x" size={15} />
            </button>
          </div>
          <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-6 pt-3 pb-6">
            {/* 1 头部基础信息 */}
            <header className={MOD}>
              <h4 className="line-clamp-2 text-[18px] leading-snug font-bold tracking-[-0.015em] break-all text-fg">{title}</h4>
              {meta_.length > 0 && (
                <p className="num mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-fg-3">
                  {meta_.map((m, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      {i > 0 && <span aria-hidden>·</span>}
                      {m}
                    </span>
                  ))}
                </p>
              )}
              {metaRows.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {metaRows.map(({ icon: I, text }, i) => (
                    <li key={i} className="num flex items-center gap-1.5 text-[12px] text-fg-3">
                      <I size={14} className="shrink-0" />
                      <span className="min-w-0 truncate">{text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </header>
            {/* 2 创作者 / 来源 */}
            {source && <SourceCard s={source} />}
            {/* 3 核心数据矩阵 */}
            {stats && stats.length > 0 && <StatGrid stats={stats} />}
            {/* 4 标签与业务属性：类型、状态、平台等短标识统一为极淡底色胶囊 */}
            {tags && tags.length > 0 && (
              <div className={`${MOD} flex flex-wrap gap-1.5`}>
                {tags.map((t) => {
                  const { label: l, tone = 'neutral' } = typeof t === 'string' ? { label: t } : t
                  return (
                    <span key={l} className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] ${TAG_TONE[tone]}`}>
                      {l}
                    </span>
                  )
                })}
              </div>
            )}
            {/* 描述：长文本独立成段，左对齐、宽松行高 */}
            {desc && (
              <section className={MOD}>
                <ModTitle>{descLabel}</ModTitle>
                <p className="text-left text-[13px] leading-relaxed break-words whitespace-pre-wrap text-fg-2">{desc}</p>
              </section>
            )}
            {/* 形象缩略图（如数字人衍生形象） */}
            {gallery && gallery.items.length > 0 && (
              <section className={MOD}>
                <ModTitle>
                  {gallery.title}
                  <span className="num ml-1.5 font-normal">{gallery.items.length}</span>
                </ModTitle>
                <div className="grid grid-cols-4 gap-2">
                  {gallery.items.map((g, i) => (
                    <div key={i} title={g.name} className="aspect-[3/4] overflow-hidden rounded-sm bg-surface-2">
                      {g.src && <img src={g.src} alt={g.name} className="size-full object-cover" />}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {/* 5 辅助明细列表：长尾信息 */}
            {kv.length > 0 && (
              <dl className={`${MOD} border-t border-line pt-3`}>
                {kv.map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-4 py-1.5 text-[12px] leading-relaxed">
                    <dt className="shrink-0 text-fg-3">{k}</dt>
                    <dd className="min-w-0 text-right break-all text-fg">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {/* 固定底部操作栏：次级操作在左，主操作占满剩余宽度 */}
          {foot && (
            <div className={`flex shrink-0 items-center gap-2 border-t border-line px-6 py-4 ${primary ? '' : 'justify-end'}`}>
              {actions?.map((a) => (
                <Btn key={a.label} v="secondary" disabled={a.disabled} onClick={a.onClick} aria-label={a.label} title={compact ? a.label : undefined} className={compact ? 'w-10 px-0' : ''}>
                  {a.icon}
                  {!compact && a.label}
                </Btn>
              ))}
              {primary && <div className="flex min-w-0 flex-1 [&>*]:w-full">{primary}</div>}
            </div>
          )}
        </aside>
      </div>
    </Modal>
  )
}

/** 分镜详情信息分区：text 段落 / quote 引用（口播、台词）/ stats 等分指标格（骨架：运镜、动作、节奏）/ slots 可替换元素清单（创作空间） */
export type ShotSection =
  | { title: string; text: ReactNode }
  | { title: string; quote: ReactNode }
  | { title: string; stats: [string, ReactNode][] }
  | { title: string; slots: [string, ReactNode][] }

function ShotSectionBody({ s }: { s: ShotSection }) {
  if ('text' in s) return <p className="text-[13px] leading-relaxed text-fg">{s.text}</p>
  if ('quote' in s) return <blockquote className="rounded-r-sm border-l-2 border-accent bg-surface-2 px-3 py-2.5 text-[13px] leading-relaxed text-fg">{s.quote}</blockquote>
  if ('stats' in s)
    return (
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(s.stats.length, 3)}, minmax(0, 1fr))` }}>
        {s.stats.map(([k, v]) => (
          <div key={k} className="min-w-0 rounded-sm bg-surface-2 px-3 py-2.5">
            <div className="text-[11px] text-fg-3">{k}</div>
            <div className="mt-1 text-[13px] leading-snug font-semibold text-fg">{v}</div>
          </div>
        ))}
      </div>
    )
  return (
    <ul className="space-y-2">
      {s.slots.map(([k, v]) => (
        <li key={k} className="flex items-start gap-3 rounded-sm px-3 py-2.5 ring-1 ring-line">
          <span className="shrink-0">
            <Tag tone="accent">{k}</Tag>
          </span>
          <span className="min-w-0 pt-px text-[13px] leading-relaxed text-fg">{v}</span>
        </li>
      ))}
    </ul>
  )
}

/** 带分镜信息的详情栏更宽，容纳段落与分区 */
export const SHOT_SIDE = 380

/**
 * 带分镜信息的视频详情预览（规范组件）：外框同 MediaDetail（固定 MEDIA.w × MEDIA.h、左侧深色媒体区）；
 * 右侧 380 信息栏为纵向分区阅读流：标题 + 元信息胶囊（镜号、时间等）/ 分区（标题在上、内容左对齐全宽）/ 底部按钮。
 * 适用于内容较多、含长文本的分镜、片段、脚本详情；普通素材详情仍用 MediaDetail。
 */
export function ShotDetail({ open, onClose, label, media, heading = '分镜详情', title, meta, sections, actions }: { open: boolean; onClose: () => void; label: string; media: ReactNode; heading?: string; title: ReactNode; meta?: ReactNode[]; sections: ShotSection[]; actions?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} variant="media" label={label}>
      <div className="flex size-full min-h-0">
        <div className="relative flex min-w-0 flex-1 items-center justify-center bg-[#050508] p-6">{media}</div>
        <aside className="flex min-h-0 shrink-0 flex-col bg-surface" style={{ width: SHOT_SIDE }}>
          <div className="flex shrink-0 items-center justify-between px-6 pt-6 pb-2">
            <h3 className="text-[15px] font-bold tracking-[-0.01em]">{heading}</h3>
            <button onClick={onClose} aria-label="关闭" className="-mr-1.5 grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg">
              <G n="x" size={15} />
            </button>
          </div>
          <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6">
            <h4 className="text-[16px] leading-snug font-semibold tracking-[-0.01em] break-all">{title}</h4>
            {meta && meta.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {meta.map((m, i) => (
                  <span key={i} className="num inline-flex h-6 items-center rounded-xs bg-surface-2 px-2 text-[12px] text-fg-2">
                    {m}
                  </span>
                ))}
              </div>
            )}
            {sections.map((s) => (
              <section key={s.title} className="mt-5 border-t border-line pt-4">
                <h5 className="mb-2.5 text-[12px] font-semibold text-fg-3">{s.title}</h5>
                <ShotSectionBody s={s} />
              </section>
            ))}
          </div>
          {actions && <div className="flex shrink-0 justify-end gap-2 border-t border-line px-6 py-4">{actions}</div>}
        </aside>
      </div>
    </Modal>
  )
}

function ShotDetailDemo() {
  const m = useToggle()
  return (
    <>
      <TriggerRow tone="bg-accent/15 text-accent" glyph="▶" title="分镜详情预览" sub={`固定 ${MEDIA.w} × ${MEDIA.h} · 左媒体右分区信息`} onClick={m.show} />
      <ShotDetail
        open={m.open}
        onClose={m.hide}
        label="分镜详情"
        media={<img src={u(gallery[0].id, 1600)} alt="" className="size-full object-contain" />}
        title="痛点引入 · 镜头 02"
        meta={['#02', '00:03 - 00:05', '2s']}
        sections={[
          { title: '画面描述', text: '产品置于桌面中央，柔光侧逆光勾勒轮廓，背景虚化。' },
          { title: '口播', quote: '我试了不下十款，直到遇见它。' },
          { title: '骨架', stats: [['运镜', '缓推'], ['动作', '静置展示'], ['节奏', '慢 · 铺垫']] },
          { title: '创作空间', slots: [['产品', '主推商品'], ['背景', '纯色桌面']] },
        ]}
      />
    </>
  )
}

function InfoMediaDemo() {
  const m = useToggle()
  const [i, setI] = useState(0)
  const [fav, setFav] = useState(false)
  const cur = gallery[i]
  return (
    <>
      <TriggerRow tone="bg-success/15 text-success" glyph="▣" title="多媒体详情 · 图片" sub={`固定 ${MEDIA.w} × ${MEDIA.h} · 无作者卡片 · 分辨率 / 大小`} onClick={m.show} />
      <MediaDetail
        open={m.open}
        onClose={m.hide}
        label={cur.title}
        media={<img key={cur.id} src={u(cur.id, 1600)} alt={cur.title} className="anim-fade-up size-full object-contain" />}
        strip={gallery.map((g, k) => (
          <button key={g.id} onClick={() => setI(k)} aria-label={g.title} className={`h-10 w-14 overflow-hidden rounded-xs transition-all ${k === i ? 'opacity-100 ring-2 ring-accent ring-offset-2 ring-offset-[#050508]' : 'opacity-40 hover:opacity-75'}`}>
            <img src={u(g.id, 160)} alt="" className="size-full object-cover" />
          </button>
        ))}
        title={cur.title}
        meta={[{ icon: CalendarDays, text: `上传于 ${cur.date}` }]}
        stats={[
          { icon: Monitor, label: '分辨率', value: `${cur.w}×${cur.h}` },
          { icon: HardDrive, label: '文件大小', value: cur.size },
          { icon: RectangleHorizontal, label: '宽高比例', value: ratio(cur) },
        ]}
        tags={['图片', ...cur.tags, '免费商用']}
        details={[
          ['作者', cur.author],
          ['格式', cur.fmt],
        ]}
        actions={[{ icon: <Star size={16} variant={fav ? 'solid' : 'line'} className={fav ? 'text-warning' : ''} />, label: fav ? '已收藏' : '收藏', onClick: () => setFav(!fav) }]}
        primary={
          <Btn onClick={() => toast(`下载 · ${cur.title}`)}>
            <Download size={16} />
            下载原图
          </Btn>
        }
      />
    </>
  )
}

function VideoMediaDemo() {
  const m = useToggle()
  const cur = gallery[3]
  return (
    <>
      <TriggerRow tone="bg-accent/15 text-accent" glyph="▶" title="多媒体详情 · 视频" sub="作者卡片 · 播放 / 点赞指标 · 带货标签 · 复刻" onClick={m.show} />
      <MediaDetail
        open={m.open}
        onClose={m.hide}
        label={cur.title}
        media={<img src={u(cur.id, 1600)} alt={cur.title} className="anim-fade-up size-full object-contain" />}
        title="夏日霓虹招牌 · 夜市探店爆款开箱，三秒抓住眼球的镜头节奏"
        meta={[
          { icon: CalendarDays, text: '发布于 2025-06-12' },
          { icon: History, text: '更新于 2025-06-14' },
        ]}
        source={{ avatar: u('photo-1494790108377-be9c29b29330', 96), name: '霓虹日记 Neon Diary', sub: '128.6w 粉丝', badge: <Tag tone="accent">Lv.5</Tag> }}
        stats={[
          { icon: Play, label: '播放量', value: '326.8w' },
          { icon: Heart, label: '点赞量', value: '18.4w' },
          { icon: Clock, label: '时长', value: '00:32' },
          { icon: RectangleHorizontal, label: '宽高比例', value: '9:16' },
          { icon: Monitor, label: '清晰度', value: '1080P' },
        ]}
        tags={['带货视频', '千川专属', '抖音', '夜景', '探店']}
        desc={'夜市霓虹招牌下的探店开箱，前三秒用招牌特写 + 快速推镜抓住注意力，中段穿插试吃反应与价格字幕，结尾引导点击购物车。\n适合餐饮、夜经济类商品复刻。'}
        descLabel="视频描述"
        details={[['视频 ID', <span className="mono">7381 0244 9921</span>]]}
        actions={[
          { icon: <Star size={16} />, label: '收藏', onClick: () => toast('已收藏') },
          { icon: <ExternalLink size={16} />, label: '在抖音打开', onClick: () => toast('在抖音打开') },
        ]}
        primary={
          <Btn onClick={() => toast('已发起复刻')}>
            <WxHitReplicate size={16} variant="solid" />
            复刻
          </Btn>
        }
      />
    </>
  )
}

/* ================= 抽屉 ================= */
/**
 * 抽屉：底部向上 / 右侧向左推出。
 * - 推出：460ms cubic-bezier(.32,.72,0,1)，先快后缓，像被轻轻甩出后自然停稳
 * - 收起：300ms cubic-bezier(.4,0,.8,.2)，加速离场，不拖泥带水
 * - 底部抽屉支持拖拽把手下滑关闭：跟手位移 + 遮罩透明度联动，松手按距离 / 速度判定
 */
const D_IN = 'cubic-bezier(.32,.72,0,1)'
const D_OUT = 'cubic-bezier(.4,0,.8,.2)'
const drawerCss = `
@keyframes d-in-r { from { transform: translateX(100%) } }
@keyframes d-out-r { to { transform: translateX(100%) } }
@keyframes d-in-b { from { transform: translateY(100%) } }
@keyframes d-out-b { to { transform: translateY(100%) } }
@keyframes d-fade { from { opacity: 0 } }
@keyframes d-fade-out { to { opacity: 0 } }
`

export function Drawer({ open, onClose, side, width: widthProp, label, children }: { open: boolean; onClose: () => void; side: 'right' | 'bottom'; /** 右侧抽屉固定宽度（覆盖默认栅格计算，仍不超过视口宽度 − 48） */ width?: number; label: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const [entered, setEntered] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  const g = useGrid()

  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
    } else if (mounted) {
      setClosing(true)
      const t = setTimeout(() => {
        setMounted(false)
        setDrag(null)
        setEntered(false)
      }, 300)
      return () => clearTimeout(t)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [mounted, onClose])

  const onHandleDown = (e: React.PointerEvent) => {
    const y0 = e.clientY
    const t0 = performance.now()
    const h = sheet.current?.offsetHeight ?? 400
    let dy = 0
    const move = (ev: PointerEvent) => {
      dy = Math.max(0, ev.clientY - y0)
      setDrag(dy)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      const v = dy / Math.max(1, performance.now() - t0)
      if (dy > h * 0.3 || v > 0.6) onClose()
      else setDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  if (!mounted) return null
  const right = side === 'right'
  const width = widthProp ? Math.min(widthProp, window.innerWidth - 48) : Math.round(Math.min(Math.max(spanPx(7, g.C), 400), 520))
  // 入场动画结束后改由 transition 驱动，拖拽回弹不会重播入场；收起时从松手位置继续离场
  const sheetAnim = closing ? `${right ? 'd-out-r' : 'd-out-b'} .3s ${D_OUT} both` : !entered ? `${right ? 'd-in-r' : 'd-in-b'} .46s ${D_IN} both` : 'none'
  const dragging = drag !== null && !closing
  const h = sheet.current?.offsetHeight ?? 400
  const dimmed = drag !== null ? 1 - Math.min(drag / h, 1) * 0.9 : undefined

  return createPortal(
    <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true" aria-label={label}>
      <style>{drawerCss}</style>
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        style={{ animation: closing ? `d-fade-out .3s ${D_OUT} both` : `d-fade .36s ease-out both`, opacity: dimmed, transition: dragging ? 'none' : `opacity .36s ${D_IN}` }}
      />
      <div
        ref={sheet}
        onAnimationEnd={() => !closing && setEntered(true)}
        className={`absolute flex flex-col bg-surface shadow-[0_0_80px_-12px_rgba(0,0,0,.7)] ${right ? 'top-0 right-0 bottom-0' : 'right-0 bottom-0 max-h-[78vh] rounded-t-xl'}`}
        style={{
          width: right ? width : undefined,
          left: right ? undefined : 0,
          animation: sheetAnim,
          transform: drag !== null ? `translateY(${drag}px)` : 'translateY(0)',
          transition: dragging ? 'none' : `transform .36s ${D_IN}`,
        }}
      >
        {!right && (
          <div onPointerDown={onHandleDown} className="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-1 active:cursor-grabbing" aria-label="拖拽关闭">
            <span className="h-1 w-10 rounded-full bg-fg-3/40" />
          </div>
        )}
        <InDrawer.Provider value>
          <FieldLayout value="inline">{children}</FieldLayout>
        </InDrawer.Provider>
      </div>
    </div>,
    document.body,
  )
}

function RightDrawerDemo() {
  const m = useToggle()
  const cats = ['UI 套件', '插画', '图标', '3D 素材', '字体', '样机']
  const [on, setOn] = useState<string[]>(['UI 套件', '插画'])
  return (
    <>
      <TriggerRow tone="bg-accent-soft text-accent" glyph="⇤" title="筛选资源" sub="右侧推出 · 表单 / 设置类" onClick={m.show} />
      <Drawer open={m.open} onClose={m.hide} side="right" label="筛选资源">
        <TitleHead title="筛选资源" />
        <Body className="flex flex-col" style={{ gap: FIELD_GAP }}>
          <Field layout="icon" icon="search" placeholder="搜索关键词" />
          <div>
            <div className="mb-2 text-[12px] font-normal text-fg-2">分类</div>
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => {
                const a = on.includes(c)
                return (
                  <button key={c} onClick={() => setOn((x) => (a ? x.filter((y) => y !== c) : [...x, c]))} className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-all duration-200 ${a ? 'bg-accent text-white' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`}>
                    {c}
                  </button>
                )
              })}
            </div>
          </div>
          <Field layout="inline" kind="select" label="排序" value="最新上架" options={['最新上架', '销量最高', '评分最高', '价格从低到高']} />
          <Field layout="inline" kind="select" label="价格" value="全部" options={['全部', '免费', '$1–$29', '$30–$59', '$60 以上']} />
          <Field layout="inline" kind="select" label="格式" value="Figma" options={['Figma', 'Sketch', 'Adobe XD', 'Blender']} />
        </Body>
        <Foot note={`已选 ${on.length} 个分类`}>
          <Btn onClick={() => { m.hide(); toast('已应用筛选') }}>应用</Btn>
          <Btn v="ghost" onClick={() => setOn([])}>重置</Btn>
        </Foot>
      </Drawer>
    </>
  )
}

function BottomDrawerDemo() {
  const m = useToggle()
  const fmts = [
    ['Figma 源文件', '.fig · 86 MB', '推荐'],
    ['Sketch 源文件', '.sketch · 92 MB', ''],
    ['预览图合集', '.zip · 24 MB', ''],
    ['授权证书', '.pdf · 120 KB', ''],
  ]
  const [sel, setSel] = useState(0)
  return (
    <>
      <TriggerRow tone="bg-blue/15 text-blue" glyph="⇡" title="下载资源" sub="底部推出 · 可拖拽把手下滑关闭" onClick={m.show} />
      <Drawer open={m.open} onClose={m.hide} side="bottom" label="下载资源">
        <TitleHead title="选择下载内容" />
        <Body>
          <div className="mx-auto grid max-w-3xl gap-2" style={{ gridTemplateColumns: 'repeat(2, minmax(0,1fr))' }}>
            {fmts.map(([t, d, tag], i) => (
              <button key={t} onClick={() => setSel(i)} className={`flex items-center gap-3 rounded-md p-3.5 text-left transition-all duration-200 ${sel === i ? 'bg-accent-soft ring-1 ring-accent' : 'bg-surface-2 hover:bg-surface-3'}`}>
                <span className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${sel === i ? 'border-accent' : 'border-fg-3/50'}`}>{sel === i && <span className="size-1.5 rounded-full bg-accent" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[13px] font-semibold">
                    {t}
                    {tag && <Tag tone="accent">{tag}</Tag>}
                  </span>
                  <span className="mono mt-0.5 block text-[11.5px] text-fg-3">{d}</span>
                </span>
              </button>
            ))}
          </div>
        </Body>
        <Foot>
          <Btn onClick={() => { m.hide(); toast(`开始下载 · ${fmts[sel][0]}`) }}>下载</Btn>
          <Btn v="ghost" onClick={m.hide}>取消</Btn>
        </Foot>
      </Drawer>
    </>
  )
}

/* ================= Showcase ================= */
function TriggerRow({ tone, glyph, title, sub, onClick }: { tone: string; glyph: string; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group/t flex w-full items-center gap-3 rounded-md bg-surface-2/60 p-3 text-left transition-all duration-200 hover:bg-surface-2 active:scale-[.99]">
      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-bold ${tone}`}>{glyph}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold">{title}</span>
        <span className="block truncate text-[11.5px] text-fg-3">{sub}</span>
      </span>
      <span className="text-fg-3 transition-all duration-200 group-hover/t:translate-x-0.5 group-hover/t:text-accent">
        <G n="chevR" size={14} />
      </span>
    </button>
  )
}

function Anatomy() {
  const parts = [
    ['标题区', '信息提示：图标 + 标题；表单 / 展示：标题居左，无关闭按钮；多模块：下划线选项切换；分步：标题 + 右侧步骤条'],
    ['内容区', '按需展示，超出时仅在内容区内滚动，滚动条悬停显示'],
    ['按钮区', '按钮居右、按内容宽度排列，不撑满整行；数量按需，主按钮在最右'],
  ]
  return (
    <div className="flex gap-5">
      <div className="w-40 shrink-0 overflow-hidden rounded-md bg-surface-2 text-[10px] font-semibold text-fg-3">
        <div className="bg-accent-soft px-3 py-2 text-accent">标题区</div>
        <div className="space-y-1.5 px-3 py-3">
          <div className="h-1.5 w-full rounded-full bg-surface-3" />
          <div className="h-1.5 w-4/5 rounded-full bg-surface-3" />
          <div className="h-1.5 w-3/5 rounded-full bg-surface-3" />
        </div>
        <div className="flex justify-end gap-1 px-3 pb-2.5">
          <span className="h-3 w-7 rounded-xs bg-surface-3" />
          <span className="h-3 w-7 rounded-xs bg-accent" />
        </div>
      </div>
      <dl className="min-w-0 flex-1 divide-y divide-line">
        {parts.map(([k, v]) => (
          <div key={k} className="flex gap-4 py-2 text-[12.5px]">
            <dt className="w-12 shrink-0 font-semibold">{k}</dt>
            <dd className="text-fg-2">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function Modals() {
  const compact = useCompact()
  const g = useGrid()
  return (
    <div className="g-sec">
      <Panel title="弹窗结构 · 三段式" meta="标题区 / 内容区 / 按钮区">
        <Anatomy />
      </Panel>

      <div className="g-row" style={nn(6, 12, compact)}>
        <Panel title="信息提示 · 确认" meta="sm · 6 列">
          <div className="space-y-2">
            <ConfirmDemo tone="info" />
            <ConfirmDemo tone="success" />
            <ConfirmDemo tone="warning" />
            <ConfirmDemo tone="danger" />
          </div>
        </Panel>
        <Panel title="表单弹窗" meta="md · 9 列">
          <div className="space-y-2">
            <FormDemo />
            <StepDemo />
          </div>
        </Panel>
        <Panel title="信息展示弹窗" meta="md / lg">
          <div className="space-y-2">
            <InfoDemo />
            <TabInfoDemo />
          </div>
        </Panel>
        <Panel title="媒体预览弹窗" meta="无标题区 · 无按钮区">
          <div className="space-y-3">
            <div className="text-[11.5px] text-fg-3">纯预览 · 媒体直接落在遮罩上，点击遮罩或右上角关闭</div>
            <PureDemo />
            <div className="pt-1 text-[11.5px] text-fg-3">带信息 · 固定尺寸，切换不同比例尺寸不变</div>
            <InfoMediaDemo />
            <VideoMediaDemo />
            <ShotDetailDemo />
          </div>
        </Panel>
      </div>

      <div className="g-row" style={nn(12, 24, compact)}>
        <Panel title="抽屉 · 右侧" meta="宽 7 列 · 400–520">
          <RightDrawerDemo />
          <p className="px-1 pt-3 text-[12px] leading-relaxed text-fg-3">从右侧滑入，占满视口高度，适合筛选、设置、详情编辑等需要保留页面上下文的操作。</p>
        </Panel>
        <Panel title="抽屉 · 底部" meta="页面全宽 · 最高 78vh">
          <BottomDrawerDemo />
          <p className="px-1 pt-3 text-[12px] leading-relaxed text-fg-3">从底部升起，与页面同宽，适合选择、分享、快捷操作；拖动顶部把手下滑可关闭。</p>
        </Panel>
      </div>

      <Panel title="弹窗规范" meta={`列宽 ${g.C.toFixed(1)}px · 实时计算`} pad={false}>
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="bg-surface-2 text-left text-[11px] font-semibold tracking-[0.04em] text-fg-3">
              {['尺寸', '栅格跨列', '宽度区间', '当前宽度', '适用'].map((h) => (
                <th key={h} className="px-4 py-2.5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[
              ...(['sm', 'md', 'lg', 'xl'] as const).map((k) => [k, `${sizeSpec[k].span} / 24 列`, `${sizeSpec[k].min}–${sizeSpec[k].max}`, `${modalWidth(k, g)}px`, sizeSpec[k].use]),
              ['媒体 + 信息', '固定尺寸', `${MEDIA.w} × ${MEDIA.h}`, '视口不足时四周留 48', `右侧信息栏 ${MEDIA.side}px，媒体区 contain 适配任意比例`],
              ['纯媒体', '按媒体', '—', '四周至少留 64–96', '无面板背景，媒体直接落在遮罩上'],
              ['抽屉 · 右', '7 / 24 列', '400–520', `${Math.round(Math.min(Math.max(spanPx(7, g.C), 400), 520))}px`, '推出 460ms (.32,.72,0,1) · 收起 300ms (.4,0,.8,.2)'],
              ['抽屉 · 底', '页面全宽', '≤ 78vh', `${g.W}px`, '同上缓动；拖拽把手下滑 30% 或快速下甩关闭'],
            ].map((r) => (
              <tr key={r[0]}>
                {r.map((c, i) => (
                  <td key={i} className={`px-4 py-2.5 ${i < 4 ? 'mono whitespace-nowrap' : 'text-fg-2'} ${i === 3 ? 'text-accent' : ''}`}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid gap-x-6 gap-y-1.5 px-4 py-3.5 text-[12px] text-fg-3" style={{ gridTemplateColumns: compact ? '1fr' : 'repeat(3, minmax(0,1fr))' }}>
          <div><b className="text-fg-2">层级</b> · 弹窗位于最高层级，遮罩覆盖导航栏</div>
          <div><b className="text-fg-2">关闭</b> · Esc / 点击遮罩 / 按钮区取消；加载中禁止关闭</div>
          <div><b className="text-fg-2">动效</b> · 遮罩淡入 200ms，面板缩放回弹 280ms，退出 160ms</div>
        </div>
      </Panel>
    </div>
  )
}
