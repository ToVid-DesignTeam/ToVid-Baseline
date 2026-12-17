import { useEffect, useId, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { ArrowRight, Btn, ChevronRight, Eye, Field, ImageIcon, Info, Modal, Ring, Sparkles, Tag, UploadIcon, Wand2, WxMaterialLibrary, WxParams, WxStyle, X, toast } from '@/aurora-kit'
import { spendBeans } from '@/app/beans'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { CostRow, MODELS, ModelCard, costPerSec, type ModelOpt } from '../element/Picker'
import { DURATION_RANGE, RATIOS, RESOLUTIONS, STYLES, STYLE_TABS, ratioOf, styleCover, type Params, type Style, type StyleRef } from './data'

/** AI 生成一张风格参考图消耗的影豆（演示值） */
export const STYLE_IMAGE_COST = 50

/**
 * 分段选择（同规范「选项卡 · 分段」样式：滑动的 surface-3 滑块）；compact 用于浮层内。
 * nav：完全按规范导航组件「分段」尺寸（圆角 sm / 滑块 xs / 12px）；位于 surface-2 浮层内时轨道取 surface，保持与规范一致的层次对比。
 */
export function Segmented({ options, value, onChange, label, compact, nav, flushSides }: { options: { label: string; icon?: ReactNode }[]; value: number; onChange: (i: number) => void; label: string; compact?: boolean; nav?: boolean; flushSides?: boolean }) {
  const btn = nav ? 'rounded-xs px-5 py-1.5 text-[12px]' : compact ? 'rounded-sm px-3 py-1.5 text-[13px]' : 'rounded-sm px-7 py-2 text-[14px]'
  return (
    <div role="radiogroup" aria-label={label} className={`relative grid ${flushSides ? 'py-1' : 'p-1'} ${nav ? 'rounded-sm bg-surface' : 'rounded-md bg-surface-2'}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span aria-hidden className={`absolute top-1 bottom-1 bg-surface-3 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)] ${flushSides ? 'left-0' : 'left-1'} ${nav ? 'rounded-xs' : 'rounded-sm'}`} style={{ width: flushSides ? `${100 / options.length}%` : `calc((100% - 8px) / ${options.length})`, transform: `translateX(${value * 100}%)` }} />
      {options.map((o, i) => (
        <button key={o.label} type="button" role="radio" aria-checked={value === i} onClick={() => onChange(i)} className={`relative z-10 flex items-center justify-center gap-1.5 font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40 ${btn} ${value === i ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** 浮层触发按钮（样式同顶栏 Dropdown）+ 左对齐浮层面板；点击外部 / Esc 关闭 */
/** bare：内容直接充满面板（无内边距），如已选风格图 */
function Pop({ icon, label, summary, width = 360, height = 440, align = 'left', bare, footer, fitViewport, children }: { icon: ReactNode; label: string; summary: ReactNode; width?: number; height?: number; align?: 'left' | 'center' | 'right'; bare?: boolean; /** 浮层底部固定一行（如预计生成消耗） */ footer?: ReactNode; fitViewport?: boolean; children: ReactNode | ((close: () => void) => ReactNode) }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = () => {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    const anchor = root.current
    const popup = panel.current
    if (!open || !fitViewport || !anchor || !popup) return
    const topBar = anchor.closest('.g-sec')?.querySelector(':scope > .sticky')
    const editor = anchor.closest('.spin-border')
    const gap = 6
    const inset = 12
    const place = () => {
      const rect = anchor.getBoundingClientRect()
      const bar = topBar?.getBoundingClientRect()
      const top = Math.max(0, bar?.bottom ?? 0) + inset
      const bottom = window.innerHeight - inset
      if (rect.bottom <= top - inset || rect.top >= bottom + inset) {
        setOpen(false)
        return
      }
      const above = rect.top - gap - top
      const below = bottom - rect.bottom - gap
      // 保留向下展开的习惯；下方不足以阅读预览时，优先使用较宽裕的一侧。
      const flip = below < 300 && above > below
      const available = flip ? above : below
      const h = Math.max(0, Math.min(height, available))
      const left = Math.max(inset, bar?.left ?? 0)
      const right = window.innerWidth - inset
      const w = Math.min(width, Math.max(0, right - left))
      popup.style.width = `${w}px`
      popup.style.left = `${Math.max(left, Math.min(rect.left, right - w)) - rect.left}px`
      popup.style.top = `${flip ? -gap - h : rect.height + gap}px`
      popup.style.height = `${h}px`
    }
    place()
    const observer = new ResizeObserver(place)
    if (editor) observer.observe(editor)
    if (topBar) observer.observe(topBar)
    const onScroll = (event: Event) => {
      if (!popup.contains(event.target as Node)) place()
    }
    window.addEventListener('resize', place)
    document.addEventListener('scroll', onScroll, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      document.removeEventListener('scroll', onScroll, true)
    }
  }, [open, fitViewport, height, width])
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => (document.removeEventListener('pointerdown', down), document.removeEventListener('keydown', key))
  }, [open])
  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={label}
        className={`flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-3 text-[13px] whitespace-nowrap transition-colors ${open ? 'bg-accent-soft text-accent' : 'bg-surface text-fg-2 shadow-[var(--shadow-card)] hover:bg-surface-2 hover:text-fg'}`}
      >
        {icon}
        <span className="font-medium text-fg">{summary}</span>
      </button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label={label}
          className={`anim-fade-up absolute top-[calc(100%+6px)] z-40 overflow-hidden rounded-md bg-surface-2 shadow-[var(--shadow-4)] ring-1 ring-line ${align === 'right' ? 'right-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0'}`}
          style={{ width }}
        >
          <div style={{ height: fitViewport ? '100%' : height }} className={bare ? '' : 'p-4'}>{typeof children === 'function' ? children(close) : children}</div>
          {footer && <div className="border-t border-line">{footer}</div>}
        </div>
      )}
    </div>
  )
}

const SUB = 'mb-2 text-[13px] text-fg-2'

/** 比例示意框：按比例缩放的虚线矩形 */
const frameOf = (r: string, m = 24) => {
  const k = ratioOf(r)
  return k >= 1 ? { width: m, height: m / k } : { width: m * k, height: m }
}

/**
 * 参数设置：视频时长（输入秒数）/ 视频比例 / 视频分辨率。
 * drawer：用于后续步骤的「输出设置」抽屉（surface 底）——视频时长只读不可修改，分辨率分段轨道改用 surface-2 以保持层次对比。
 */
export function ParamsPanel({ value, onChange, drawer }: { value: Params; onChange: (p: Partial<Params>) => void; drawer?: boolean }) {
  const [lo, hi] = DURATION_RANGE
  const [dur, setDur] = useState(String(value.duration))
  const n = Number(dur)
  const bad = !dur || n < lo || n > hi
  return (
    <div className="space-y-4">
      {/* 抽屉内：标签右侧预留空位放提示按钮（悬浮显示「不可修改」说明） */}
      <div className="relative">
      <Field
        layout="inline"
        label={drawer ? '视频时长\u2003' : '视频时长'}
        placeholder="如 10"
        inputMode="numeric"
        suffix="秒"
        value={drawer ? String(value.duration) : dur}
        format={(x) => x.replace(/\D/g, '').slice(0, 3)}
        state={drawer ? 'disabled' : bad ? 'error' : 'default'}
        error={`请输入 ${lo}–${hi} 之间的整数`}
        onChange={(x) => {
          if (drawer) return
          setDur(x)
          const k = Number(x)
          if (x && k >= lo && k <= hi) onChange({ duration: k })
        }}
      />
      {drawer && (
        <span className="group/tip absolute top-1/2 -translate-y-1/2 text-[14px]" style={{ left: 'calc(12px + 4em + 1px)' }}>
          <button type="button" aria-label="视频时长说明" className="grid size-4 place-items-center rounded-full text-fg-3 outline-none transition-colors hover:text-fg focus-visible:text-fg">
            <Info size={14} />
          </button>
          <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 translate-y-1 rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100">
            视频时长已在第一步确定，后续步骤不可修改
          </span>
        </span>
      )}
      </div>
      <div>
        <div className={SUB}>视频比例</div>
        <div role="radiogroup" aria-label="视频比例" className="grid grid-cols-4 gap-2">
          {RATIOS.map((r) => {
            const on = r === value.ratio
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ ratio: r })}
                className={`flex h-[76px] flex-col items-center justify-center gap-2 rounded-md border text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'border-accent bg-accent-soft text-accent' : 'border-line text-fg-2 hover:border-line-2 hover:text-fg'}`}
              >
                <span aria-hidden className="rounded-xs border-[1.5px] border-dashed border-current" style={frameOf(r)} />
                <span className="num">{r}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <div className={SUB}>视频分辨率</div>
        <Segmented nav={!drawer} compact={drawer} label="视频分辨率" options={RESOLUTIONS.map((label) => ({ label }))} value={Math.max(0, RESOLUTIONS.indexOf(value.resolution))} onChange={(i) => onChange({ resolution: RESOLUTIONS[i] })} />
      </div>
    </div>
  )
}

const FROM: Record<StyleRef['from'], string> = { library: '素材库', upload: '本地上传', ai: 'AI 生图' }

/**
 * 视频风格：参考图浮层，「选择图片」（素材库选择 / 本地上传）或「AI 生图」（扣除影豆）。
 * 选择器、文件输入与生图任务挂在浮层外，浮层关闭不影响进行中的操作。
 * inline：直接展开面板（用于「输出设置」抽屉），交互与浮层内一致；onBusy 同步生图中状态（抽屉据此暂不允许关闭）。
 */
export function StyleControl({ look, onLook, inline, onBusy }: { look: StyleRef | null; onLook: (l: StyleRef | null) => void; inline?: boolean; onBusy?: (busy: boolean) => void }) {
  const [tab, setTab] = useState(0)
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [picking, setPicking] = useState(false)
  const [view, setView] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef(0)
  const upload = useRef('')
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => onBusy?.(busy), [busy, onBusy])
  const take = (l: StyleRef | null) => {
    // 替换 / 移除本地上传图时释放旧地址
    if (upload.current && l?.src !== upload.current) (URL.revokeObjectURL(upload.current), (upload.current = ''))
    if (l?.from === 'upload') upload.current = l.src
    onLook(l)
  }
  const pickFile = (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return void toast.error('请选择图片文件')
    take({ name: f.name, src: URL.createObjectURL(f), from: 'upload' })
    toast.success(`已上传「${f.name}」`)
  }
  /** 取消：清除风格图并恢复初始状态（选择图片页、清空生图描述） */
  const reset = () => (take(null), setTab(0), setPrompt(''))
  const generate = () => {
    if (!spendBeans(STYLE_IMAGE_COST)) return void toast.warning('影豆余额不足')
    setBusy(true)
    // 演示：模拟生图耗时，结果取风格库示例图
    timer.current = window.setTimeout(() => {
      setBusy(false)
      setTab(0)
      take({ name: 'AI 生图', src: styleCover(STYLES[Math.floor(Math.random() * STYLES.length)], 1, 480), from: 'ai' })
      toast.success(`已扣除 ${STYLE_IMAGE_COST} 影豆，风格图已生成`)
    }, 1800)
  }
  const sources = (
    <div className="flex items-center justify-center gap-2">
      <Btn v="secondary" s="sm" className="bg-accent-soft! text-accent! hover:brightness-110" onClick={() => setPicking(true)}>
        <WxMaterialLibrary size={14} />
        素材库选择
      </Btn>
      <Btn v="outline" s="sm" onClick={() => input.current?.click()}>
        <UploadIcon size={14} />
        本地上传
      </Btn>
    </div>
  )
  const panel = (
    <>
        {look ? (
          // 已有风格图：图片充满面板，悬浮（或键盘聚焦）时出现「预览 / 取消」
          <div className="group/look ew-fade-in relative h-[252px]">
            <img src={look.src} alt={look.name} className="size-full object-cover" />
            <span className="absolute bottom-2 left-2 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] text-white">{FROM[look.from]}</span>
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/45 opacity-0 transition-opacity duration-200 group-hover/look:opacity-100 group-focus-within/look:opacity-100">
              <Btn v="secondary" s="sm" onClick={() => setView(true)}>
                <Eye size={14} />
                预览
              </Btn>
              <Btn v="secondary" s="sm" onClick={reset}>
                <X size={14} />
                取消
              </Btn>
            </div>
          </div>
        ) : (
          <>
            <Segmented compact label="风格图来源" options={[{ label: '选择图片' }, { label: 'AI 生图' }]} value={tab} onChange={setTab} />
            {tab === 0 ? (
              <div className="ew-fade-in mt-4 grid h-[164px] place-items-center rounded-md border border-dashed border-line-2 bg-surface">
                <div className="flex flex-col items-center gap-4">
                  <ImageIcon size={28} className="text-fg-3" />
                  {sources}
                </div>
              </div>
            ) : (
              <div className="ew-fade-in mt-4">
                <Field kind="textarea" layout="none" rows={5} max={500} value={prompt} onChange={setPrompt} state={busy ? 'disabled' : 'default'} placeholder="描述你想要生成的画面，越详细效果越好…" />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-[12px] text-fg-2">
                    <Sparkles size={14} className="text-accent" />
                    生成图片消耗
                    <span className="num rounded-xs bg-accent-soft px-1.5 py-0.5 text-accent">{STYLE_IMAGE_COST} 影豆</span>
                  </span>
                  <Btn s="sm" disabled={busy || !prompt.trim()} onClick={generate}>
                    {busy ? <Ring size={14} stroke={2} /> : <Wand2 size={14} />}
                    {busy ? '生成中…' : '生成图片'}
                  </Btn>
                </div>
              </div>
            )}
          </>
        )}
    </>
  )
  return (
    <>
      {inline ? (
        // 抽屉内：面板直接展开，外观同浮层面板（surface-2 底），已选风格图时图片充满面板
        <div className={`overflow-hidden rounded-md bg-surface-2 ring-1 ring-line ${look ? '' : 'p-4'}`}>{panel}</div>
      ) : (
        <Pop
          label="视频风格"
          icon={look ? <img src={look.src} alt="" className="size-5 rounded-xs object-cover" /> : busy ? <Ring size={15} stroke={2} /> : <WxStyle size={15} className="text-fg-3" />}
          summary={busy ? '风格图生成中' : '视频风格'}
          bare={!!look}
        >
          {panel}
        </Pop>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (pickFile(e.target.files?.[0]), (e.target.value = ''))} />
      <MaterialPickerModal
        open={picking}
        onClose={() => setPicking(false)}
        kind="image"
        root="material"
        title="选择风格图片"
        onPick={(list) => {
          setPicking(false)
          const a = list[0]
          if (a?.src) take({ name: a.name, src: a.src, from: 'library' })
        }}
      />
      {/* 纯媒体预览（Modal bare）：图片直接落在遮罩上 */}
      <Modal open={view && !!look} onClose={() => setView(false)} variant="bare" label="风格图预览">
        {look && <img src={look.src} alt={look.name} className="pointer-events-auto block rounded-md object-contain shadow-[var(--shadow-4)]" style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)' }} />}
      </Modal>
    </>
  )
}

/** 生成脚本可选模型：与万象智作共用的视频模型（7 个） */
export const SCRIPT_MODELS: ModelOpt[] = MODELS.map((m) => ({ id: m.id, name: m.name, desc: m.desc, price: m.price, extra: m.extra, base: m.base }))
const modelOf = (name: string) => SCRIPT_MODELS.find((m) => m.name === name) ?? SCRIPT_MODELS[0]
/** 预计生成消耗（影豆 / 秒）= 模型基础价 × 分辨率系数，随模型与分辨率选择实时计算 */
export const costOf = (p: Params) => costPerSec(modelOf(p.model).id, p.resolution)
export { CostRow }

/** 创意类型列表项：悬浮时显示箭头并联动右侧预览，点击立即使用。 */
function CreativeTypeCard({ style, selected, active, onPreview, onPick }: { style: Style; selected: boolean; active: boolean; onPreview: () => void; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      onPointerEnter={onPreview}
      onFocus={onPreview}
      aria-pressed={selected}
      className={`group flex w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-md px-3 py-2.5 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent/60 ${active ? 'bg-surface-3' : 'hover:bg-surface'} ${selected ? 'text-accent' : 'text-fg'}`}
    >
      <span className="block min-w-0 flex-1 overflow-hidden">
        <span className="block w-full truncate text-[14px] font-semibold">{style.name}</span>
        <span className="mt-1 block w-full truncate text-[12px] leading-relaxed text-fg-3">
          {style.intro}
        </span>
      </span>
      <ArrowRight size={16} className={`shrink-0 transition-[opacity,transform] duration-200 ${active ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100'}`} />
    </button>
  )
}

/** 工具栏创意类型：支持全部 / 带货视频 / 商业广告筛选，选择结果与页面下方类型列表同步。 */
function CreativeTypeControl({ value, onChange, onMore, onDetails, flushSegmented }: { value: Style | null; onChange: (style: Style) => void; onMore?: () => void; onDetails?: (style: Style) => void; flushSegmented?: boolean }) {
  const [tab, setTab] = useState(0)
  const [panelVersion, setPanelVersion] = useState(0)
  const [hovered, setHovered] = useState<Style | null>(null)
  const [fade, setFade] = useState({ top: false, bottom: true })
  const list = tab === 0 ? STYLES : STYLES.filter((style) => style.cat === STYLE_TABS[tab])
  const preview = hovered ?? (value && list.some((style) => style.id === value.id) ? value : list[0])
  const maskImage =
    fade.top && fade.bottom
      ? 'linear-gradient(to bottom, transparent, var(--fg) 8%, var(--fg) 92%, transparent)'
      : fade.top
        ? 'linear-gradient(to bottom, transparent, var(--fg) 8%, var(--fg))'
        : fade.bottom
          ? 'linear-gradient(to bottom, var(--fg), var(--fg) 92%, transparent)'
          : 'none'
  const pick = (style: Style) => {
    onChange(style)
    if (flushSegmented) setHovered(null)
    setPanelVersion((version) => version + 1)
  }
  return (
    <Pop
      key={panelVersion}
      width={640}
      height={flushSegmented ? 380 : 420}
      align="left"
      fitViewport={flushSegmented}
      label="创意类型"
      icon={value ? <img src={styleCover(value, 1, 64)} alt="" className="size-5 rounded-xs object-cover" /> : <Sparkles size={15} className="text-fg-3" />}
      summary={value?.name ?? '创意类型'}
    >
      {(close) => (
      <div className="flex h-full flex-col">
        <div className={`flex shrink-0 items-center justify-between gap-[8px_0px] gap-x-[0px] ${flushSegmented ? 'h-8 [&>[role=radiogroup]]:h-full [&>[role=radiogroup]]:py-0 [&>[role=radiogroup]>span]:inset-y-0' : 'min-h-11'}`}>
          <Segmented compact flushSides={flushSegmented} label="创意类型分类" options={STYLE_TABS.map((label) => ({ label }))} value={tab} onChange={(next) => (setTab(next), setHovered(null), setFade({ top: false, bottom: true }))} />
          {onMore && (
            <Btn
              type="button"
              v="ghost"
              s="sm"
              className={flushSegmented ? 'text-sm' : 'min-h-11 text-sm'}
              aria-label={flushSegmented ? '前往创意广场' : '查看更多创意类型'}
              onClick={() => {
                setHovered(null)
                setFade({ top: false, bottom: true })
                setPanelVersion((version) => version + 1)
                onMore()
              }}
            >
              {flushSegmented ? '创意广场' : '更多'}
              <ArrowRight size={16} aria-hidden />
            </Btn>
          )}
        </div>
        <div className={`flex min-h-0 flex-1 gap-x-3 ${flushSegmented ? 'mt-3' : 'mt-4'}`}>
          <div
            key={tab}
            onPointerLeave={flushSegmented ? undefined : () => setHovered(null)}
            onScroll={(event) => {
              const el = event.currentTarget
              setFade({ top: el.scrollTop > 1, bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1 })
            }}
            className={`min-h-0 shrink-0 overflow-x-hidden overflow-y-auto pr-1 ${flushSegmented ? 'w-[30%] overscroll-contain' : 'w-72'}`}
            style={{ WebkitMaskImage: maskImage, maskImage }}
          >
            <div className="grid w-full min-w-0 gap-1">
              {list.map((style) => (
                <CreativeTypeCard
                  key={style.id}
                  style={style}
                  selected={value?.id === style.id}
                  active={preview?.id === style.id}
                  onPreview={() => setHovered(style)}
                  onPick={() => pick(style)}
                />
              ))}
            </div>
          </div>
          {preview && (
            <div
              key={preview.id}
              className={`flex min-h-0 min-w-0 flex-1 flex-col rounded-lg bg-surface p-3 ${flushSegmented ? 'scroll-hover gap-3 overflow-y-auto overscroll-contain [container-type:size]' : ''} ${flushSegmented && onDetails ? 'group/creative-preview cursor-pointer' : ''}`}
              onClick={flushSegmented && onDetails ? () => {
                close()
                onDetails(preview)
              } : undefined}
            >
              <div className={`relative ${flushSegmented ? 'flex min-h-20 flex-1 items-center justify-center [container-type:size]' : 'mx-auto aspect-video w-[260px] shrink-0'}`}>
                <div className={flushSegmented ? 'relative w-fit max-w-full' : 'contents'}>
                  <video
                    src={preview.video}
                    poster={styleCover(preview, 16 / 9, 720)}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className={flushSegmented ? 'block h-auto max-h-[100cqh] w-auto max-w-full rounded-xs object-contain' : 'size-full rounded-md bg-surface-2 object-cover h-[140px]'}
                  />
                  {flushSegmented && (
                    <span className="pointer-events-none absolute top-2 left-2 flex rounded-xs bg-surface-2 shadow-[var(--shadow-1)] [&>span]:h-4! [&>span]:bg-transparent! [&>span]:px-1! [&>span]:text-xs! [&>span]:leading-none [&>span]:font-normal! [&>span]:text-fg!">
                      <Tag tone="violet">{preview.cat}</Tag>
                    </span>
                  )}
                </div>
              </div>
              {flushSegmented ? (
                <CreativePreviewIntro
                  text={preview.id === 'benefit-hook'
                    ? '开场直接亮出限时折扣或买赠福利，接着展示产品品质和规格，最后提醒优惠截止时间，引导即时下单。'
                    : preview.intro}
                />
              ) : (
                <p className="mt-4 shrink-0 text-justify text-xs leading-relaxed text-fg-2">{preview.intro}</p>
              )}
              {flushSegmented && (
                <div className="mt-auto flex h-5 shrink-0 items-center justify-end [&>button]:relative [&>button]:h-full! [&>button]:min-h-0! [&>button]:after:absolute [&>button]:after:inset-x-0 [&>button]:after:-inset-y-3">
                  {onDetails && (
                    <Btn
                      type="button"
                      v="ghost"
                      s="sm"
                      className="min-h-11 shrink-0 p-0! text-sm hover:bg-transparent! active:bg-transparent! focus-visible:ring-2 focus-visible:ring-accent group-hover/creative-preview:text-fg! focus-visible:text-fg! motion-reduce:transition-none"
                      aria-haspopup="dialog"
                      aria-label={`查看${preview.name}详情`}
                    >
                      详情
                      <ChevronRight size={16} aria-hidden />
                    </Btn>
                  )}
                </div>
              )}
              {!flushSegmented && <div className="mt-auto self-start"><Tag tone="neutral">{preview.cat}</Tag></div>}
            </div>
          )}
        </div>
      </div>
      )}
    </Pop>
  )
}

function CreativePreviewIntro({ text }: { text: string }) {
  const id = useId()
  const intro = useRef<HTMLParagraphElement>(null)
  const [truncated, setTruncated] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useLayoutEffect(() => {
    const el = intro.current
    if (!el) return
    const update = () => setTruncated(el.scrollHeight > el.clientHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    void document.fonts.ready.then(() => el.isConnected && update())
    return () => observer.disconnect()
  }, [text])

  useEffect(() => {
    if (!truncated || dismissed) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !intro.current?.parentElement?.matches(':hover, :focus-within')) return
      e.stopPropagation()
      setDismissed(true)
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [truncated, dismissed])

  return (
    <div
      className="group/intro relative shrink-0"
      onPointerEnter={() => setDismissed(false)}
      onFocus={() => setDismissed(false)}
    >
      <p
        ref={intro}
        tabIndex={truncated ? 0 : undefined}
        aria-describedby={truncated && !dismissed ? id : undefined}
        className="line-clamp-3 rounded-xs text-sm leading-5 text-fg-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {text}
      </p>
      {truncated && !dismissed && (
        <div
          id={id}
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="invisible absolute inset-x-0 bottom-full z-10 max-h-[max(3rem,calc(100cqh-6.5rem))] cursor-text overflow-y-auto overscroll-contain rounded-sm bg-surface-3 px-3 py-2 text-sm leading-5 text-fg shadow-[var(--shadow-4)] group-hover/intro:visible group-focus-within/intro:visible"
        >
          {text}
        </div>
      )}
    </div>
  )
}

/** 对话框底部设置：选择模型 / 参数设置 / 创意类型。 */
export function Settings({ value, onChange, style, onStyle, onMoreStyles, onStyleDetails, flushSegmented }: { value: Params; onChange: Dispatch<SetStateAction<Params>>; style: Style | null; onStyle: (style: Style) => void; onMoreStyles?: () => void; onStyleDetails?: (style: Style) => void; flushSegmented?: boolean }) {
  // 函数式更新：异步回调（如 AI 生图完成）不会覆盖期间修改的其他参数
  const set = (p: Partial<Params>) => onChange((v) => ({ ...v, ...p }))
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {/* 选择模型：同元素工坊选择模型下拉（含每秒影豆费用标签），7 个模型、一次最多显示 5.5 个 */}
      <div className="shrink-0">
        <ModelCard chip price maxRows={5.5} models={SCRIPT_MODELS} value={modelOf(value.model).id} onChange={(m) => set({ model: m.name })} footer={<CostRow price={costOf(value)} />} />
      </div>
      <Pop footer={<CostRow price={costOf(value)} />} label="参数设置" icon={<WxParams size={15} className="text-fg-3" />} summary={<span className="num">{`${value.ratio} · ${value.duration}秒 · ${value.resolution}`}</span>}>
        <ParamsPanel value={value} onChange={set} />
      </Pop>
      <CreativeTypeControl value={style} onChange={onStyle} onMore={onMoreStyles} onDetails={onStyleDetails} flushSegmented={flushSegmented} />
    </div>
  )
}
