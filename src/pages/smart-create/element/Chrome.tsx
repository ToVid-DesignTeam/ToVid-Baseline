import { createContext, useContext, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Btn, Icons, StepCollapse, useStepDock } from '@/aurora-kit'

export const STEPS = ['选择爆款', '元素工坊', '剪辑合成']
/** 步骤序号（拆解报告不再作为独立步骤，改为在选择爆款步骤中以弹窗查看） */
export const STEP = { select: 0, workshop: 1, editor: 2 } as const

/**
 * 当前业务的步骤名（默认元素工坊）。各业务流程均为「选择爆款 → 业务工坊 → 剪辑合成」三步，序号共用 STEP；
 * 其他业务（如逆向工坊）用 StepsProvider 包裹页面替换步骤名，顶栏步骤条、底部操作栏与共用的剪辑合成步骤随之显示。
 */
const StepsCtx = createContext<readonly string[]>(STEPS)
export const StepsProvider = StepsCtx.Provider

/** 顶栏步骤条（样式同 kit BackSteps，步骤名为本业务流程）：仅可跳回已到达的步骤 */
export function StepsBar({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  const steps = useContext(StepsCtx)
  return (
    <ol className="flex shrink-0 items-center gap-2">
      {steps.map((s, i) => {
        const done = i < step
        const cur = i === step
        return (
          <li key={s} className="flex shrink-0 items-center gap-2">
            {i > 0 && <span className={`h-px w-5 transition-colors ${done || cur ? 'bg-accent' : 'bg-line-2'}`} />}
            <button disabled={i > step} onClick={() => onJump(i)} aria-current={cur ? 'step' : undefined} className="flex items-center gap-1.5 whitespace-nowrap disabled:cursor-default">
              <span className={`num grid size-5 place-items-center rounded-full text-[11px] font-bold transition-all duration-300 ${done ? 'bg-accent text-white' : cur ? 'bg-accent text-white ring-4 ring-accent/25' : 'bg-surface-3 text-fg-3'}`}>
                {done ? <Icons.Check size={11} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`text-[13px] ${cur ? 'font-bold text-fg' : done ? 'text-fg-2' : 'text-fg-3'}`}>{s}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * 底部悬浮步骤操作栏（样式同 kit StepActions）：左侧「第 N / M 步」+ 页面提示（步骤名已在顶栏步骤条中显示，此处不重复），
 * 右侧 ← 上一步（首步不显示）+ 下一步（+ 可选副按钮 extra）。
 * disabled 时整栏置灰不可操作（如拆解中 / 失败）；nextDisabled 只禁用主按钮（如合成中，副按钮仍可用）。
 * overlay：绝对定位悬浮在父容器底部（父容器需 relative），不占据内容空间；滚动区域需预留 FLOAT_SPACE 底部留白。
 * 父容器以视口定高时须用 var(--app-vh)（已扣除顶部横幅）而非 100vh，否则横幅下推时操作栏会被挤出可视区。
 * 末尾可收起为右下角圆形按钮（StepDockFab，显示步骤进度 + 描边流光），收起状态各步骤同步（kit useStepDock）。
 */
export const FLOAT_SPACE = 96
export function FloatBar({ step, hint, disabled, nextDisabled, showPrev, prevLabel = '上一步', onPrev, onNext, next, extra, overlay, className = '' }: { step: number; hint?: ReactNode; disabled?: boolean; nextDisabled?: boolean; /** 首步内部存在子页面（如逆向批量生成拆解后返回选视频）时强制展示返回箭头 */ showPrev?: boolean; prevLabel?: string; onPrev?: () => void; onNext: () => void; /** 自定义主按钮内容（如末步「合成成片」）；不传时为「下一步 →」 */ next?: ReactNode; /** 主按钮右侧的副按钮（如「历史成片」） */ extra?: ReactNode; overlay?: boolean; className?: string }) {
  const steps = useContext(StepsCtx)
  const [collapsed, setCollapsed] = useStepDock()
  if (collapsed) return <StepDockFab step={step} total={steps.length} onClick={() => setCollapsed(false)} />
  return (
    <div className={`ew-floatbar anim-fade-up pointer-events-none z-30 flex justify-center ${overlay ? 'absolute inset-x-0 bottom-4' : 'sticky bottom-4'} ${className}`}>
      <div aria-disabled={disabled} className={`flex items-center gap-4 rounded-lg bg-surface-3 py-2 pr-2 pl-4 shadow-[var(--shadow-4)] ring-1 ring-line-2 ${disabled ? '' : 'pointer-events-auto'}`}>
        {/* 背景始终 100% 不透明，取 surface-3 与内容区卡片（surface）区分；禁用时仅内容置灰 */}
        <span className={`flex items-center gap-3 text-[13px] whitespace-nowrap text-fg-2 transition-opacity duration-300 ${disabled ? 'opacity-60' : ''}`}>
          {/* 单步骤页面（如百宝箱 · 剪辑合成）不显示步骤计数 */}
          {steps.length > 1 && (
            <span>
              第 <span className="num font-bold text-fg">{step + 1}</span> / {steps.length} 步
            </span>
          )}
          {hint && (
            <>
              {steps.length > 1 && <span aria-hidden className="h-3.5 w-px bg-line-2" />}
              <span className={disabled ? 'text-fg-3' : ''}>{hint}</span>
            </>
          )}
        </span>
        <div className="flex items-center gap-2">
          {(step > 0 || showPrev) && onPrev && (
            <button disabled={disabled} onClick={onPrev} aria-label={prevLabel} title={prevLabel} className="grid size-9 place-items-center rounded-sm bg-surface-2 text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-40 disabled:hover:bg-surface-2">
              <ArrowLeft size={16} />
            </button>
          )}
          <Btn disabled={disabled || nextDisabled || (!next && step === steps.length - 1)} onClick={onNext}>
            {next ?? (
              <>
                下一步
                <ArrowRight size={15} />
              </>
            )}
          </Btn>
          {extra}
        </div>
        {/* 收起始终可用（禁用态也可收起） */}
        <span className="pointer-events-auto flex items-center gap-2">
          <StepCollapse onClick={() => setCollapsed(true)} />
        </span>
      </div>
    </div>
  )
}

/**
 * 操作栏收起后的圆形按钮：结构与 kit StepFab 一致（N/M 步骤进度 + 进度环），
 * 外圈描边使用动效库「描边流光」（.spin-border：紫 → 蓝 → 粉锥形渐变匀速旋转，聚焦时加速并出现柔光环）。
 */
function StepDockFab({ step, total, onClick }: { step: number; total: number; onClick: () => void }) {
  const r = 25
  const c = 2 * Math.PI * r
  return (
    <div className="anim-fade-up fixed right-6 bottom-6 z-40 rounded-full shadow-[var(--shadow-4)] transition-transform duration-200 ease-[var(--ease-ui8)] hover:scale-105 active:scale-95">
      {/* .spin-border 自带 relative、8px 圆角与 1px 描边，此处强制为圆形并加粗流光描边至 2px */}
      <div className="spin-border rounded-full! p-[2px]!">
        <button onClick={onClick} aria-label={`展开操作栏（第 ${step + 1} / ${total} 步）`} title="展开操作栏" className="relative grid size-14 place-items-center rounded-full bg-surface-3 outline-none">
          <svg viewBox="0 0 56 56" className="absolute inset-0 size-full -rotate-90 opacity-40" aria-hidden>
            <circle cx={28} cy={28} r={r} fill="none" stroke="var(--line-2)" strokeWidth={3} />
            <circle cx={28} cy={28} r={r} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - (step + 1) / total)} className="transition-[stroke-dashoffset] duration-300" />
          </svg>
          <span className="num relative text-[14px] font-bold text-fg">
            {step + 1}
            <span className="text-fg-3">/{total}</span>
          </span>
        </button>
      </div>
    </div>
  )
}
