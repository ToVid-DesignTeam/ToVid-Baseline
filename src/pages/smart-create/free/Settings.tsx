import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { Btn, Dropdown, Eye, Field, ImageIcon, Info, WxBean, Modal, Ring, Sparkles, UploadIcon, Wand2, WxMaterialLibrary, WxParams, WxStyle, WxTarget, X, toast } from '@/aurora-kit'
import { spendBeans } from '@/app/beans'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { MODELS, ModelCard, type ModelOpt } from '../element/Picker'
import { DURATION_RANGE, GOALS, RATIOS, RESOLUTIONS, STYLES, ratioOf, styleCover, type Params, type StyleRef } from './data'

/** AI 生成一张风格参考图消耗的影豆（演示值） */
export const STYLE_IMAGE_COST = 50

/**
 * 分段选择（同规范「选项卡 · 分段」样式：滑动的 surface-3 滑块）；compact 用于浮层内。
 * nav：完全按规范导航组件「分段」尺寸（圆角 sm / 滑块 xs / 12px）；位于 surface-2 浮层内时轨道取 surface，保持与规范一致的层次对比。
 */
export function Segmented({ options, value, onChange, label, compact, nav }: { options: { label: string; icon?: ReactNode }[]; value: number; onChange: (i: number) => void; label: string; compact?: boolean; nav?: boolean }) {
  const btn = nav ? 'rounded-xs px-5 py-1.5 text-[12px]' : compact ? 'rounded-sm px-3 py-1.5 text-[13px]' : 'rounded-sm px-7 py-2 text-[14px]'
  return (
    <div role="radiogroup" aria-label={label} className={`relative grid p-1 ${nav ? 'rounded-sm bg-surface' : 'rounded-md bg-surface-2'}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span aria-hidden className={`absolute top-1 bottom-1 left-1 bg-surface-3 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)] ${nav ? 'rounded-xs' : 'rounded-sm'}`} style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${value * 100}%)` }} />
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
function Pop({ icon, label, summary, width = 360, bare, footer, children }: { icon: ReactNode; label: string; summary: ReactNode; width?: number; bare?: boolean; /** 浮层底部固定一行（如预计生成消耗） */ footer?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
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
        <div role="dialog" aria-label={label} className="anim-fade-up absolute top-[calc(100%+6px)] left-0 z-40 overflow-hidden rounded-md bg-surface-2 shadow-[var(--shadow-4)] ring-1 ring-line" style={{ width }}>
          <div className={bare ? '' : 'p-4'}>{children}</div>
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

/** 生成脚本可选模型：共用视频模型 + 4 个扩展模型（扩展模型在后续步骤的输出设置中按默认模型 V2.1 处理） */
export const SCRIPT_MODELS: ModelOpt[] = [
  ...MODELS.map((m) => ({ id: m.id, name: m.name, desc: m.desc, price: m.price })),
  { id: 'kling21', name: 'Kling 2.1', desc: '运镜与人物动作还原度高，适合剧情类短片', price: 4 },
  { id: 'vidu-q1', name: 'Vidu Q1', desc: '生成速度快，适合批量试稿', price: 2 },
  { id: 'hailuo02', name: '海螺视频 02', desc: '光影质感细腻，适合产品展示', price: 3 },
  { id: 'seedance', name: 'Seedance 1.0 Pro', desc: '画面稳定、细节丰富，适合高质量成片', price: 6 },
]
const modelOf = (name: string) => SCRIPT_MODELS.find((m) => m.name === name) ?? SCRIPT_MODELS[0]
/** 分辨率价格系数：分辨率越高越贵 */
const RES_RATE: Record<string, number> = { '480P': 1, '720P': 1.5, '1080P': 2 }
/** 预计生成消耗（影豆 / 秒）= 模型基础价 × 分辨率系数，随模型与分辨率选择实时计算 */
export const costOf = (p: Params) => Math.round(modelOf(p.model).price * (RES_RATE[p.resolution] ?? 1) * 10) / 10

/** 下拉浮层底部固定提示：左「预计生成消耗：」右「影豆图标 + 数量 + /秒」 */
export function CostRow({ price }: { price: number }) {
  return (
    <div className="flex items-center justify-between px-3 py-2.5 text-[12px] text-fg-3">
      <span>预计生成消耗：</span>
      <span className="num inline-flex items-center gap-1 font-medium text-fg-2">
        <WxBean size={14} />
        {price}/秒
      </span>
    </div>
  )
}

/** 对话框底部设置：选择模型 / 参数设置 / 视频风格 / 视频目标（goal 为 false 时不显示视频目标，用于已有脚本模式） */
export function Settings({ value, onChange, goal }: { value: Params; onChange: Dispatch<SetStateAction<Params>>; goal: boolean }) {
  // 函数式更新：异步回调（如 AI 生图完成）不会覆盖期间修改的其他参数
  const set = (p: Partial<Params>) => onChange((v) => ({ ...v, ...p }))
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {/* 选择模型：同元素工坊选择模型下拉（含每秒影豆费用标签），7 个模型、一次最多显示 5.5 个 */}
      <div className="shrink-0">
        <ModelCard chip maxRows={5.5} models={SCRIPT_MODELS} value={modelOf(value.model).id} onChange={(m) => set({ model: m.name })} footer={<CostRow price={costOf(value)} />} />
      </div>
      <Pop footer={<CostRow price={costOf(value)} />} label="参数设置" icon={<WxParams size={15} className="text-fg-3" />} summary={<span className="num">{`${value.ratio} · ${value.duration}秒 · ${value.resolution}`}</span>}>
        <ParamsPanel value={value} onChange={set} />
      </Pop>
      <StyleControl look={value.look} onLook={(look) => set({ look })} />
      {goal && <Dropdown icon={<WxTarget size={15} className="text-fg-3" />} label="视频目标" options={GOALS} value={value.goal} onChange={(g) => set({ goal: g })} />}
    </div>
  )
}
