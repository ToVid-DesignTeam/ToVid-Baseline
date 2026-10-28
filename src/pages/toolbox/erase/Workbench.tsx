import { useId, useState, type KeyboardEvent } from 'react'
import { BoxSelect, Btn, CreditBtn, Tag, WxBean, X, toast } from '@/aurora-kit'
import { ClipBench, MAX_SEC } from '../hd/Workbench'
import { dur, sizeText, type Clip } from '../hd/store'
import { costOf, newItem, type Item, type Method, type Mode } from './store'

const MANUAL_TIP = '普通去除仅支持智能识别，请切换至深度去除以使用手动框选'

type Props = {
  items: Item[]
  setItems: (f: (xs: Item[]) => Item[]) => void
  /** 当前影豆余额 */
  balance: number
  onPlay: (c: Clip) => void
  /** 唤起手动框选弹窗 */
  onFrame: (it: Item) => void
  onSubmit: () => void
}

/**
 * 消除字幕工作台：批量添加视频，每个视频独立设置去除模式与选择方式。
 * 联动：默认「普通去除 + 智能选择」；普通去除下「手动框选」置灰；深度去除下选择手动框选即唤起框选弹窗，确认后卡片内出现「重新框选」。
 */
export function Workbench({ items, setItems, balance, onPlay, onFrame, onSubmit }: Props) {
  const total = items.reduce((s, it) => s + costOf(it.clip.duration, it.mode), 0)
  const seconds = items.reduce((s, it) => s + it.clip.duration, 0)
  const short = total > balance

  const add = (list: Clip[]) => {
    const long = list.filter((c) => c.duration > MAX_SEC).length
    const ok = list.filter((c) => c.duration <= MAX_SEC)
    if (long) toast.warning(`${long} 个视频超过 10 分钟，已跳过`)
    if (ok.length) setItems((xs) => [...xs, ...ok.map(newItem)])
  }
  const patch = (id: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)))

  return (
    <ClipBench
      label="消除字幕工作台"
      count={items.length}
      onAdd={add}
      onClear={() => setItems(() => [])}
      dashed
      emptyTitle="批量添加视频"
      emptyHint="拖拽视频到这里，或选择视频来源；支持 MP4 / MOV / WebM，单个时长不超过 10 分钟"
      summary={
        <>
          共选 <span className="num text-fg-2">{items.length}</span> 个视频，总时长 <span className="num text-fg-2">{dur(seconds)}</span>
          {items.length > 0 && short && (
            <span className="ml-3 text-warning">
              影豆不足，当前余额 <span className="num">{balance.toLocaleString()}</span>
            </span>
          )}
        </>
      }
      action={<CreditBtn label="开始清除" cost={total} disabled={!items.length || short} onClick={onSubmit} />}
    >
      <ul className="flex flex-col gap-2 py-3">
        {items.map((it) => (
          <ItemCard
            key={it.id}
            it={it}
            onPlay={() => onPlay(it.clip)}
            onMode={(mode) => patch(it.id, mode === 'standard' ? { mode, method: 'auto' } : { mode })}
            onMethod={(m) => (m === 'manual' ? it.method !== 'manual' && onFrame(it) : patch(it.id, { method: 'auto' }))}
            onFrame={() => onFrame(it)}
            onRemove={() => setItems((xs) => xs.filter((x) => x.id !== it.id))}
          />
        ))}
      </ul>
    </ClipBench>
  )
}

type CardProps = { it: Item; onPlay: () => void; onMode: (m: Mode) => void; onMethod: (m: Method) => void; onFrame: () => void; onRemove: () => void }

/** 视频处理卡片：左侧预览 / 中间基础信息 / 右侧设置与操作 */
function ItemCard({ it, onPlay, onMode, onMethod, onFrame, onRemove }: CardProps) {
  const c = it.clip
  const manual = it.method === 'manual'
  return (
    <li className="group/r flex items-center gap-5 rounded-md border border-line p-3 transition-colors duration-150 hover:border-line-2">
      <HoverThumb clip={c} onPlay={onPlay} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-fg" title={c.name}>
          {c.name}
        </div>
        <div className="num mt-1 truncate text-[12px] text-fg-3">
          {c.w}×{c.h} · {sizeText(c.sizeMB)}
        </div>
        {manual && it.box && (
          <div className="mt-2 flex">
            <Tag tone="accent">已框选字幕区域</Tag>
          </div>
        )}
      </div>

      <div className="grid shrink-0 grid-cols-[auto_auto_auto] items-center gap-x-3 gap-y-2">
        <span className="text-[12px] text-fg-3">去除模式</span>
        <Seg
          label="去除模式"
          value={it.mode}
          onChange={onMode}
          options={[
            { k: 'standard', name: '普通去除' },
            { k: 'deep', name: '深度去除' },
          ]}
        />
        <span aria-hidden />
        <span className="text-[12px] text-fg-3">选择方式</span>
        <Seg
          label="选择方式"
          value={it.method}
          onChange={onMethod}
          options={[
            { k: 'auto', name: '智能选择' },
            { k: 'manual', name: '手动框选', disabled: it.mode === 'standard', tip: MANUAL_TIP },
          ]}
        />
        {/* 始终占位，保证各卡片设置区对齐；仅深度 + 手动框选时显示 */}
        <Btn v="ghost" s="sm" onClick={onFrame} aria-hidden={!manual} tabIndex={manual ? undefined : -1} className={`!px-2 ${manual ? '' : 'invisible'}`}>
          <BoxSelect size={14} />
          重新框选
        </Btn>
      </div>

      <div className="flex w-14 shrink-0 items-center justify-end gap-1" title={`消耗 ${costOf(c.duration, it.mode)} 影豆`}>
        <WxBean size={14} />
        <span className="num text-[13px] font-semibold text-fg">{costOf(c.duration, it.mode)}</span>
      </div>
      <Btn v="ghost" s="sm" aria-label="删除" title="删除" onClick={onRemove} className="!px-2 opacity-60 group-hover/r:opacity-100">
        <X size={14} />
      </Btn>
    </li>
  )
}

type Opt<T> = { k: T; name: string; disabled?: boolean; tip?: string }

/** 单选按钮组（Btn 组合，当前项 secondary）：置灰项悬浮时显示原因提示 */
function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Opt<T>[]; onChange: (v: T) => void }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-0.5 rounded-sm bg-surface-2 p-0.5">
      {options.map((o) => {
        const on = o.k === value
        const tip = o.disabled && o.tip
        return (
          <span key={o.k} className={`group/tip relative flex ${o.disabled ? 'cursor-not-allowed' : ''}`}>
            <Btn
              role="radio"
              aria-checked={on}
              aria-describedby={tip ? `${id}-${o.k}` : undefined}
              disabled={o.disabled}
              v={on ? 'secondary' : 'ghost'}
              s="sm"
              onClick={() => onChange(o.k)}
              className={`${on ? 'shadow-[var(--shadow-1)]' : ''} ${o.disabled ? 'pointer-events-none opacity-40' : ''}`}
            >
              {o.name}
            </Btn>
            {tip && (
              <span
                id={`${id}-${o.k}`}
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-60 -translate-x-1/2 translate-y-1 rounded-xs bg-surface-3 px-2.5 py-1.5 text-[12px] leading-relaxed text-fg opacity-0 shadow-[var(--shadow-3)] transition-[opacity,translate] duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100"
              >
                {tip}
              </span>
            )}
          </span>
        )
      })}
    </div>
  )
}

/** 缩略图：悬浮时静音播放，点击打开大图预览；右下角为视频总时长 */
function HoverThumb({ clip: c, onPlay }: { clip: Clip; onPlay: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`预览「${c.name}」`}
      onClick={onPlay}
      onKeyDown={(e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPlay())}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="relative aspect-video w-36 shrink-0 cursor-pointer overflow-hidden rounded-xs bg-surface-3 outline-none focus-visible:shadow-[var(--shadow-focus)]"
    >
      {c.poster ? (
        <img src={c.poster} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <video src={`${c.file}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />
      )}
      {hover && <video src={c.file} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover" />}
      <span className="num absolute right-1.5 bottom-1.5 rounded-xs bg-black/60 px-1.5 py-0.5 text-[11px] leading-none text-white backdrop-blur-sm">{dur(c.duration)}</span>
    </div>
  )
}
