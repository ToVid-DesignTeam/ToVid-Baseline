import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, MenuItem } from '@/aurora-kit'
import type { Asset } from './store'

/** 音色筛选维度：性别 / 语种单选，年龄段多选；未选任何项即「不限」 */
export type VoiceDim = { key: string; label: string; options: string[]; multi?: boolean }
export type VoiceFilter = Record<string, string[]>

export const VOICE_DIMS: VoiceDim[] = [
  { key: 'gender', label: '性别', options: ['男声', '女声'] },
  { key: 'lang', label: '语种', options: ['中文', '英文', '其他'] },
  { key: 'age', label: '年龄段', options: ['儿童', '少年', '成年', '老年'], multi: true },
]

export const voiceFiltering = (v: VoiceFilter) => Object.values(v).some((xs) => xs.length > 0)

/** 音色是否满足已选条件（维度间为「且」，维度内为「或」）；多语种音色（如「中文 / 英文」）命中任一语种即可，非中文 / 英文的归为「其他」 */
export const matchVoice = (v: VoiceFilter, a: Asset) => {
  const ok = (key: string, val: string | undefined) => !v[key]?.length || (val !== undefined && v[key].includes(val))
  const langs = (a.lang ?? '').split('/').map((x) => x.trim()).filter(Boolean).map((x) => (x === '中文' || x === '英文' ? x : '其他'))
  const langOk = !v.lang?.length || langs.some((x) => v.lang.includes(x))
  return a.kind === 'voice' && ok('gender', a.gender ?? a.style?.split(' · ')[0]) && langOk && ok('age', a.ageGroup)
}

/**
 * 系统预设 / 音色文件的单行筛选栏：左侧「筛选：」+ 三个下拉筛选器，右侧音色总数与清除筛选。
 * 筛选器按钮内显示已选条件；有条件时为主题色描边 + 浅主题色底。点击外部或 Esc 收起面板。
 * raised：放在 surface 底色容器内（如选择音色抽屉）时，栏与按钮底色各上调一级。
 */
export default function VoiceFilterBar({ value, onChange, total, raised }: { value: VoiceFilter; onChange: (v: VoiceFilter) => void; total: number; raised?: boolean }) {
  const active = voiceFiltering(value)
  return (
    <section aria-label="音色筛选" className={`flex h-12 min-w-0 shrink-0 items-center gap-2 rounded-lg px-4 ${raised ? 'bg-surface-2' : 'bg-surface'}`}>
      <span className="mr-1 shrink-0 text-[13px] text-fg-3">筛选：</span>
      {VOICE_DIMS.map((d) => (
        <Picker key={d.key} d={d} sel={value[d.key] ?? []} raised={raised} onChange={(xs) => onChange({ ...value, [d.key]: xs })} />
      ))}
      <span className="ml-auto shrink-0 text-[13px] text-fg-3">
        共 <span className="num text-fg">{total}</span> 个音色
      </span>
      <span className="mx-2 h-3 w-px shrink-0 bg-line-2" />
      <button onClick={() => onChange({})} disabled={!active} className="shrink-0 text-[13px] text-fg-2 transition-colors hover:text-accent disabled:cursor-not-allowed disabled:text-fg-3 disabled:hover:text-fg-3">
        清除筛选
      </button>
    </section>
  )
}

function Picker({ d, sel, raised, onChange }: { d: VoiceDim; sel: string[]; raised?: boolean; onChange: (xs: string[]) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const on = sel.length > 0
  const idle = raised ? (open ? 'bg-surface text-fg' : 'bg-surface-3 hover:bg-surface') : open ? 'bg-surface-3 text-fg' : 'bg-surface-2 hover:bg-surface-3'

  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', down)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  // 单选：选中即收起；多选：切换选项，面板保持打开
  const pick = (o: string) => {
    if (!d.multi) {
      onChange(sel.includes(o) ? [] : [o])
      setOpen(false)
      return
    }
    // 按选项顺序保存，按钮内显示顺序稳定
    onChange(d.options.filter((x) => (x === o ? !sel.includes(o) : sel.includes(x))))
  }
  const clear = () => {
    onChange([])
    if (!d.multi) setOpen(false)
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`flex h-8 max-w-60 items-center gap-1 rounded-sm border px-3 text-[13px] transition-colors ${on ? 'border-accent bg-accent-soft text-accent' : `border-transparent text-fg-2 hover:text-fg ${idle}`}`}
      >
        <span className={on ? '' : 'text-fg-3'}>{d.label}：</span>
        <span className="min-w-0 truncate">{on ? sel.join('、') : '全部'}</span>
        <ChevronDown size={16} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <Menu className="left-0 min-w-36">
          <div role="listbox" aria-label={d.label} aria-multiselectable={d.multi || undefined}>
            <MenuItem on={!on} onClick={clear}>
              不限
            </MenuItem>
            {d.options.map((o) => (
              <MenuItem key={o} on={sel.includes(o)} onClick={() => pick(o)}>
                {o}
              </MenuItem>
            ))}
          </div>
        </Menu>
      )}
    </div>
  )
}
