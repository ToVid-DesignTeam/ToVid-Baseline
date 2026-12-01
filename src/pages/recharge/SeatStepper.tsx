import { Btn, Minus, Plus } from '@/aurora-kit'

/** 席位步进器：min 至 max 自助选择，再点「+」一档进入超出状态（显示 max+，引导联系销售） */
/** numClassName：数字样式，默认 16px 加粗；传空字符串则与「席位」文字同样式 */
export default function SeatStepper({ value, min, max, onChange, label, className = '', numClassName = 'text-[16px] font-bold' }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string; className?: string; numClassName?: string }) {
  const over = value > max
  return (
    <div role="group" aria-label={`${label}席位数`} className={`flex h-9 items-center justify-between rounded-sm bg-surface-3 p-0.5 ${className}`}>
      <Btn v="ghost" s="sm" aria-label="减少席位" disabled={value <= min} onClick={() => onChange(value - 1)} className="!size-8 !px-0">
        <Minus size={16} />
      </Btn>
      <output aria-live="polite" className={`text-[13px] ${over ? 'text-warning' : 'text-fg'}`}>
        <span className={`num ${numClassName}`}>{over ? `${max}+` : value}</span> 席位
      </output>
      <Btn v="ghost" s="sm" aria-label="增加席位" disabled={over} onClick={() => onChange(value + 1)} className="!size-8 !px-0">
        <Plus size={16} />
      </Btn>
    </div>
  )
}
