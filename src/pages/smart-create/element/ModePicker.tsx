import { AudioWaveform, CheckCircle2, Zap, toast, type LucideIcon } from '@/aurora-kit'

/** 复刻模式：快速（整体生成片段视频）/ 专业（画面、音色、口型分步调整） */
export type Mode = 'classic' | 'fine'
export const MODES: { id: Mode; name: string; tag: string; desc: string; icon: LucideIcon }[] = [
  { id: 'classic', name: '快速模式', tag: '快速抽卡', desc: '整体生成片段视频，适合常规需求。', icon: Zap },
  { id: 'fine', name: '专业模式', tag: '音画分离', desc: '画面、音色、口型分步调整，确保高质量同步。', icon: AudioWaveform },
]
export const modeOf = (id: Mode) => MODES.find((m) => m.id === id) ?? MODES[0]

/** 模式图标块 */
function ModeIcon({ m, on }: { m: (typeof MODES)[number]; on: boolean }) {
  const I = m.icon
  return (
    <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-md transition-colors duration-200 ${on ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>
      <I size={20} />
    </span>
  )
}

/** 单个模式选项卡：选中时主题色发光边框 + 微弱底色，右上角选中标记 */
function ModeOption({ m, on, disabled, onPick }: { m: (typeof MODES)[number]; on: boolean; disabled?: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      disabled={disabled}
      onClick={onPick}
      className={`relative flex w-full items-start gap-3 rounded-md p-3 pr-9 text-left outline-none transition-[background-color,box-shadow] duration-200 ease-[var(--ease-ui8)] focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'bg-accent-soft ring-1 ring-accent shadow-[var(--shadow-glow)]' : 'bg-surface-2 ring-1 ring-line enabled:hover:bg-surface-3 enabled:hover:ring-line-2'}`}
    >
      <ModeIcon m={m} on={on} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-fg">
          {m.name}
          <span className="font-normal text-fg-3">（{m.tag}）</span>
        </span>
        <span className="mt-0.5 block truncate text-[12px] leading-5 text-fg-3" title={m.desc}>
          {m.desc}
        </span>
      </span>
      <span aria-hidden className="absolute top-3 right-3 grid size-4 place-items-center">
        {on ? <CheckCircle2 size={16} variant="solid" className="text-accent" /> : <span className="size-3.5 rounded-full ring-1 ring-line-2" />}
      </span>
    </button>
  )
}

/** 选择爆款（居中大框）：两张横向并排的模式卡片；宽于下方模型 / 分辨率行，并相对其居中，保证说明单行完整显示 */
export function ModeCards({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  return (
    <div className="relative left-1/2 w-[720px] -translate-x-1/2">
      <div role="radiogroup" aria-label="选择复刻模式" className="grid grid-cols-2 gap-3">
        {MODES.map((m) => (
          <ModeOption key={m.id} m={m} on={m.id === value} onPick={() => onChange(m.id)} />
        ))}
      </div>
    </div>
  )
}

/** 拆解后右侧栏顶部「当前模式」卡片：两种模式卡片纵向排列，点击即切换 */
export function CurrentModeCard({ value, onChange, disabled }: { value: Mode; onChange: (m: Mode) => void; disabled?: boolean }) {
  const pick = (id: Mode) => {
    if (id === value) return
    onChange(id)
    toast.success(`已切换为${modeOf(id).name}`)
  }
  return (
    <section aria-label="当前复刻模式" className="rounded-lg border border-line bg-surface p-5">
      <h3 className="mb-3 text-[14px] font-semibold text-fg">当前模式</h3>
      <div role="radiogroup" aria-label="切换复刻模式" className="space-y-2">
        {MODES.map((m) => (
          <ModeOption key={m.id} m={m} on={m.id === value} disabled={disabled} onPick={() => pick(m.id)} />
        ))}
      </div>
    </section>
  )
}
