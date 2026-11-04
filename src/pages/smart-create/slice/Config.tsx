import type { KeyboardEvent, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Clock, Field, Info, LayoutGrid, Palette, Play, Plus, SlidersHorizontal, Sparkles, X, toast, type LucideIcon } from '@/aurora-kit'
import { FloatBar } from '../element/Chrome'
import { CostRow, MODELS, ModelCard, costPerSec, type Model } from '../element/Picker'
import { Segmented } from '../free/Settings'
import { DEFAULT_CONFIG, RANGE, RATIOS, RESOLUTIONS, SCRIPT_STYLES, SSTEP, type Ratio, type Resolution, type SliceConfig } from './data'
import { SectionCard } from './SectionCard'

/**
 * 切片裂变 · 参数配置：三张卡片（生成规模 / 视频参数 / 脚本风格）。
 * 生成规模：场景数 × 单场景条数 = 脚本总数；视频参数：两行两列——左侧选择模型（含介绍）占两行，右侧视频比例 / 视频分辨率上下排列（无表单标签），下方为时长公式栏
 * （生成视频时长 + 原视频时长 = 最终视频时长）；脚本风格：可多选胶囊标签（至少保留 1 个）。
 */
type Range = readonly [number, number]
const RATIO_SUB: Record<Ratio, string> = { '21:9': '宽银幕', '16:9': '横屏', '4:3': '横版', '1:1': '方形', '3:4': '竖版', '9:16': '竖屏' }
const num = (s: string) => (s === '' ? 0 : Number(s))

export default function Config({ step, onGo, onResult, source }: { step: number; onGo: (i: number) => void; onResult: (c: SliceConfig) => void; /** 原视频时长（秒） */ source: number }) {
  const [v, setV] = useState<SliceConfig>(DEFAULT_CONFIG)
  const set = <K extends keyof SliceConfig>(k: K, x: SliceConfig[K]) => setV((o) => ({ ...o, [k]: x }))
  const orig = Math.max(1, Math.round(source))
  const total = num(v.scenes) * num(v.perScene)
  const final = num(v.gen) + orig
  const missing = [!num(v.scenes) && '场景数量', !num(v.perScene) && '单场景条数', !v.gen && '生成视频时长'].filter(Boolean)

  const model = MODELS.find((m) => m.id === v.model) ?? MODELS[0]
  // 切片裂变清晰度（768P / 2K）各模型均支持，切换模型不影响清晰度
  const pickModel = (m: Model) => set('model', m.id)
  /** 预计生成消耗：模型基础价 × 分辨率系数，随选择实时计算 */
  const cost = <CostRow price={costPerSec(model.id, v.res)} />

  const toggle = (s: string) => {
    const on = v.styles.includes(s)
    if (on && v.styles.length <= 1) return toast.warning('至少选择 1 种脚本风格')
    set('styles', on ? v.styles.filter((x) => x !== s) : [...v.styles, s])
  }
  const next = () => {
    if (missing.length) return toast.warning(`请填写${missing.join('、')}`)
    onResult(v)
    onGo(SSTEP.script)
  }

  return (
    <div hidden={step !== SSTEP.config} className="sf-config flex flex-col" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      <div className="anim-fade-up flex w-full flex-1 flex-col gap-6 pt-2">
        {/* 生成规模 */}
        <SectionCard icon={LayoutGrid} title="生成规模" desc="总生成脚本数 = 场景数 × 单场景条数，每个场景对应一套独立的前置创意剧情">
          <div className="flex items-center gap-3 rounded-md bg-surface-2 p-4">
            <Cell>
              <Stepper label="场景数量" value={v.scenes} onChange={(x) => set('scenes', x)} />
              <Unit>个</Unit>
            </Cell>
            <Op>
              <X size={20} className="text-fg-3" aria-label="乘以" />
            </Op>
            <Cell>
              <Stepper label="单场景条数" value={v.perScene} onChange={(x) => set('perScene', x)} />
              <Unit>条</Unit>
            </Cell>
            <Op>
              <Eq />
            </Op>
            <div className="min-w-0 flex-1">
              <Result icon={Sparkles}>
                将生成 <span className="num text-[18px] font-bold">{total}</span> 条脚本
              </Result>
            </div>
          </div>
        </SectionCard>

        {/* 视频参数 */}
        <SectionCard icon={SlidersHorizontal} title="视频参数">
          {/* 一行两列：选择模型 | 参数设置（视频比例 + 视频分辨率）；两个下拉的浮层样式与底部预计消耗同自主创作第一步 */}
          <div className="grid grid-cols-2 gap-6">
            <ModelCard maxRows={5.5} footer={cost} value={model.id} onChange={pickModel} />
            <ParamsSelect ratio={v.ratio} res={v.res} onRatio={(r) => set('ratio', r)} onRes={(r) => set('res', r)} footer={cost} />
          </div>

          {/* 时长公式栏 */}
          <div className="mt-5 flex items-center gap-3 rounded-md bg-surface-2 p-4">
            <Stepper
              label="生成视频时长"
              lead={
                <span className="inline-flex items-center gap-1">
                  生成视频时长
                  <Tip label="生成视频时长说明">AI 新生成的前置创意剧情时长（{RANGE.gen[0]}-{RANGE.gen[1]} 秒），将与原视频切片拼接为最终视频。</Tip>
                </span>
              }
              value={v.gen}
              range={RANGE.gen}
              onChange={(x) => set('gen', x)}
            />
            <Unit>秒</Unit>
            <Plus size={20} className="shrink-0 text-fg-3" aria-label="加上" />
            <span className="flex h-10 shrink-0 items-center gap-2 rounded-sm bg-surface-3 px-3 text-[14px] text-fg-2">
              <Clock size={16} className="text-fg-3" />
              原视频时长约 <span className="num font-semibold text-fg">{orig}</span> 秒
            </span>
            <Eq />
            <div className="min-w-0 flex-1">
              <Result icon={Play}>
                最终视频时长 <span className="num text-[18px] font-bold">{final}</span> 秒
              </Result>
            </div>
          </div>
        </SectionCard>

        {/* 脚本风格 */}
        <SectionCard
          icon={Palette}
          title="脚本风格"
          desc="可多选，系统将混合运用所选风格生成差异化脚本"
          extra={
            <span className="text-[12px] text-fg-3">
              已选 <span className="num text-fg-2">{v.styles.length}</span> / <span className="num">{SCRIPT_STYLES.length}</span>
            </span>
          }
        >
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="脚本风格">
            {SCRIPT_STYLES.map((s) => {
              const on = v.styles.includes(s)
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(s)}
                  className={`h-8 rounded-full border px-4 text-[13px] transition-colors duration-200 ease-[var(--ease-ui8)] outline-none focus-visible:ring-2 focus-visible:ring-accent/40 active:scale-[.97] ${on ? 'border-accent text-accent' : 'border-line-2 text-fg-2 hover:border-fg-3/50 hover:text-fg'}`}
                >
                  {s}
                </button>
              )
            })}
          </div>
        </SectionCard>
      </div>

      <FloatBar
        className="mt-6"
        step={SSTEP.config}
        nextDisabled={!!missing.length}
        hint={
          missing.length ? (
            `请填写${missing.join('、')}`
          ) : (
            <>
              将生成 <span className="num font-semibold text-fg">{total}</span> 条脚本 · 每条约 <span className="num font-semibold text-fg">{final}</span> 秒，确认后进入脚本预览
            </>
          )
        }
        onPrev={() => onGo(SSTEP.bind)}
        onNext={next}
      />
    </div>
  )
}

/** 公式列：输入框（拉伸占满）+ 单位 */
const Cell = ({ children }: { children: ReactNode }) => <div className="flex h-10 min-w-0 flex-1 items-center gap-2">{children}</div>

/** 运算符：与输入框同高居中 */
const Op = ({ children }: { children: ReactNode }) => <span className="flex h-10 shrink-0 items-center">{children}</span>

/** 内嵌标签数字输入框 + 上下微调箭头（拉伸占满所在行）；仅允许输入数字，方向键 ↑ / ↓ 微调。
 * 传 range 时限制在范围内；不传时不限制（仅不小于 0）。lead 为带提示图标等的自定义标签内容 */
function Stepper({ label, lead, value, range, onChange }: { label: string; lead?: ReactNode; value: string; range?: Range; onChange: (v: string) => void }) {
  const [min, max] = range ?? [0, Infinity]
  const clamp = (n: number) => String(Math.min(max, Math.max(min, n)))
  const step = (d: number) => onChange(clamp((value === '' ? min - d : Number(value)) + d))
  const format = (s: string) => {
    const d = s.replace(/\D/g, '')
    return d === '' ? '' : clamp(Number(d))
  }
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      step(e.key === 'ArrowUp' ? 1 : -1)
    }
  }
  const n = num(value)
  const arrow = 'grid h-4 w-6 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg disabled:pointer-events-none disabled:opacity-40'
  return (
    <div onKeyDown={key} className="min-w-0 flex-1">
      <Field
        layout="inline"
        // Field 的内嵌标签直接渲染 label，可传入带「i」提示的节点
        label={(lead ?? label) as string}
        inputMode="numeric"
        value={value}
        format={format}
        onChange={onChange}
        suffix={
          <span className="mr-1 flex shrink-0 flex-col">
            <button type="button" tabIndex={-1} aria-label={`${label}加 1`} disabled={value !== '' && n >= max} onClick={() => step(1)} className={arrow}>
              <ChevronUp size={16} />
            </button>
            <button type="button" tabIndex={-1} aria-label={`${label}减 1`} disabled={value !== '' && n <= min} onClick={() => step(-1)} className={arrow}>
              <ChevronDown size={16} />
            </button>
          </span>
        }
      />
    </div>
  )
}

const Unit = ({ children }: { children: ReactNode }) => <span className="shrink-0 text-[14px] text-fg-2">{children}</span>
const Eq = () => (
  <span aria-label="等于" className="num w-5 shrink-0 text-center text-[20px] leading-none text-fg-3">
    =
  </span>
)

/** 比例卡片中的示意框（最长边 24） */
const ratioFrame = (r: string, m = 24) => {
  const [w, h] = r.split(':').map(Number)
  const k = w / h
  return k >= 1 ? { width: m, height: m / k } : { width: m * k, height: m }
}

/**
 * 参数设置下拉（触发器同 ModelCard 带背景卡片）：浮层同自主创作第一步「参数设置」——
 * 视频比例卡片 + 视频分辨率分段选项卡，底部固定预计生成消耗；点击外部 / Esc 收起。
 */
function ParamsSelect({ ratio, res, onRatio, onRes, footer }: { ratio: Ratio; res: Resolution; onRatio: (r: Ratio) => void; onRes: (r: Resolution) => void; footer: ReactNode }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => (document.removeEventListener('pointerdown', down), document.removeEventListener('keydown', key))
  }, [open])
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center gap-3 rounded-md bg-surface-2 px-3 py-2.5 text-left outline-none ring-1 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 ${open ? 'ring-accent' : 'ring-line hover:bg-surface-3 hover:ring-line-2'}`}
      >
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
          <SlidersHorizontal size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="num block truncate text-[13px] font-semibold text-fg">{`${ratio} · ${res}`}</span>
          <span className="mt-0.5 block truncate text-[12px] text-fg-3">视频比例 · 视频分辨率</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-fg-3 transition-transform duration-300 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="dialog" aria-label="参数设置" className="anim-fade-up absolute top-[calc(100%+4px)] left-0 z-40 w-full min-w-[360px] overflow-hidden rounded-md bg-surface-2 shadow-[var(--shadow-4)] ring-1 ring-line">
          <div className="space-y-4 p-4">
            <div>
              <div className="mb-2 text-[13px] text-fg-2">视频比例</div>
              <div role="radiogroup" aria-label="视频比例" className="grid grid-cols-6 gap-2">
                {RATIOS.map((r) => {
                  const on = r === ratio
                  return (
                    <button
                      key={r}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      title={`${r} ${RATIO_SUB[r]}`}
                      onClick={() => onRatio(r)}
                      className={`flex h-[76px] flex-col items-center justify-center gap-2 rounded-md border text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'border-accent bg-accent-soft text-accent' : 'border-line text-fg-2 hover:border-line-2 hover:text-fg'}`}
                    >
                      <span aria-hidden className="rounded-xs border-[1.5px] border-dashed border-current" style={ratioFrame(r)} />
                      <span className="num">{r}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <div className="mb-2 text-[13px] text-fg-2">视频分辨率</div>
              <Segmented nav label="视频分辨率" options={RESOLUTIONS.map((r) => ({ label: r.id }))} value={Math.max(0, RESOLUTIONS.findIndex((r) => r.id === res))} onChange={(i) => onRes(RESOLUTIONS[i].id)} />
            </div>
          </div>
          <div className="border-t border-line">{footer}</div>
        </div>
      )}
    </div>
  )
}

/** 高亮结果块：主题色文字 */
function Result({ icon: I, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="flex h-10 w-full min-w-0 items-center gap-2 rounded-sm bg-accent-soft px-4 text-[14px] whitespace-nowrap text-accent">
      <I size={16} className="shrink-0" />
      <span className="truncate">{children}</span>
    </div>
  )
}


/** 「i」提示：悬浮 / 聚焦时展开说明 */
function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group/h relative inline-flex">
      <button type="button" aria-label={label} className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:text-fg focus-visible:text-fg">
        <Info size={16} className="size-3.5" />
      </button>
      <span role="tooltip" className="pointer-events-none invisible absolute top-full left-0 z-20 mt-1.5 w-[260px] rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-hover/h:visible group-hover/h:opacity-100 group-focus-within/h:visible group-focus-within/h:opacity-100">
        {children}
      </span>
    </span>
  )
}
