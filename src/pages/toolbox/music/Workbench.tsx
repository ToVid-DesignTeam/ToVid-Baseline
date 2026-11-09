import { useState, type KeyboardEvent } from 'react'
import { ArrowRight, Btn, CreditBtn, Field, Tag, WxBean, X, toast } from '@/aurora-kit'
import { ClipBench, MAX_SEC } from '../hd/Workbench'
import { dur, sizeText, type Clip, type ClipSource } from '../hd/store'
import { FIXED_COST, MAX_LONG, MIN_SHORT, MODEL, PROMPT_MAX, newItem, sizeOk, type Item } from './store'

/** 视频来源标签色：素材库 accent · 本地上传 warning · 我的作品 neutral */
export const SOURCE_TONE: Record<ClipSource, 'accent' | 'warning' | 'neutral'> = { 素材库: 'accent', 本地上传: 'warning', 我的作品: 'neutral' }

/** 处理详情：原片 → 匹配 BGM（工作台与处理记录共用） */
export function BgmFlow() {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <span className="rounded-xs bg-surface-3 px-1.5 py-0.5 font-semibold text-fg-2">原片</span>
      <ArrowRight size={14} className="text-fg-3" />
      <span className="rounded-xs bg-info/15 px-1.5 py-0.5 font-semibold whitespace-nowrap text-info">匹配 BGM</span>
    </div>
  )
}

type Props = {
  items: Item[]
  setItems: (f: (xs: Item[]) => Item[]) => void
  /** 当前影豆余额 */
  balance: number
  onPlay: (c: Clip) => void
  onSubmit: () => void
}

/**
 * 智能配乐工作台（外壳同一键高清 ClipBench）：批量添加视频，每个视频单独填写配乐提示词（可选，最多 1024 字）。
 * 选片规则同一键高清：短边 ≥ 360、长边 ≤ 2160，单个时长不超过 10 分钟；每个视频固定消耗影豆，与时长无关。
 */
export function Workbench({ items, setItems, balance, onPlay, onSubmit }: Props) {
  const total = items.length * FIXED_COST
  const seconds = items.reduce((s, it) => s + it.clip.duration, 0)
  const short = total > balance

  const add = (list: Clip[]) => {
    const long = list.filter((c) => c.duration > MAX_SEC).length
    const bad = list.filter((c) => c.duration <= MAX_SEC && !sizeOk(c)).length
    const ok = list.filter((c) => c.duration <= MAX_SEC && sizeOk(c))
    if (long) toast.warning(`${long} 个视频超过 10 分钟，已跳过`)
    if (bad) toast.warning(`${bad} 个视频分辨率不符合要求（短边 ≥ ${MIN_SHORT}、长边 ≤ ${MAX_LONG}），已跳过`)
    if (ok.length) setItems((xs) => [...xs, ...ok.map(newItem)])
  }
  const patch = (id: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)))

  return (
    <ClipBench
      label="智能配乐工作台"
      count={items.length}
      hint="每个视频单独填写配乐提示词，互不影响"
      onAdd={add}
      onClear={() => setItems(() => [])}
      emptyTitle="拖拽视频到这里，或选择视频来源"
      emptyHint={`支持 MP4 / MOV / WebM，短边 ≥ ${MIN_SHORT} 且长边 ≤ ${MAX_LONG}，单个时长不超过 10 分钟；每个视频可单独填写配乐提示词，固定 ${FIXED_COST} 影豆 / 个，与时长无关`}
      summary={
        <>
          已选 <span className="num text-fg-2">{items.length}</span> 个 · 总时长 <span className="num text-fg-2">{dur(seconds)}</span> · {MODEL} · 固定 {FIXED_COST} 影豆 / 个
          {items.length > 0 && short && (
            <span className="ml-3 text-warning">
              影豆不足，当前余额 <span className="num">{balance.toLocaleString()}</span>
            </span>
          )}
        </>
      }
      action={<CreditBtn label="开始配乐" cost={total} disabled={!items.length || short} onClick={onSubmit} />}
    >
      <ul className="flex flex-col gap-2 py-3">
        {items.map((it) => (
          <ItemCard key={it.id} it={it} onPlay={() => onPlay(it.clip)} onPrompt={(prompt) => patch(it.id, { prompt })} onRemove={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} />
        ))}
      </ul>
    </ClipBench>
  )
}

/** 待配乐视频卡片：上方基础信息与费用，下方本视频的配乐提示词 */
function ItemCard({ it, onPlay, onPrompt, onRemove }: { it: Item; onPlay: () => void; onPrompt: (v: string) => void; onRemove: () => void }) {
  const c = it.clip
  return (
    <li className="group/r rounded-md border border-line p-3 transition-colors duration-150 hover:border-line-2">
      <div className="flex items-center gap-5">
        <HoverThumb clip={c} onPlay={onPlay} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[13px] font-semibold text-fg" title={c.name}>
              {c.name}
            </span>
            {c.source && <Tag tone={SOURCE_TONE[c.source]}>{c.source}</Tag>}
          </div>
          <div className="num mt-1 truncate text-[12px] text-fg-3">
            {c.w}×{c.h} · {dur(c.duration)} · {sizeText(c.sizeMB)}
          </div>
        </div>
        <div className="w-44 shrink-0">
          <BgmFlow />
        </div>
        <div className="flex w-14 shrink-0 items-center justify-end gap-1" title="固定费用，与视频时长无关">
          <WxBean size={14} />
          <span className="num text-[13px] font-semibold text-fg">{FIXED_COST}</span>
        </div>
        <Btn v="ghost" s="sm" aria-label="移除" title="移除" onClick={onRemove} className="!px-2 opacity-60 group-hover/r:opacity-100">
          <X size={14} />
        </Btn>
      </div>
      {/* 配乐提示词：与缩略图右侧信息左对齐（缩略图 144 + 间距 20） */}
      <div className="mt-3 pl-[164px]">
        <div className="mb-1.5 flex items-center gap-2 text-[12px]">
          <span className="text-fg-2">配乐提示词</span>
          <span className="text-fg-3">可选 · 仅作用于本视频，不填写时按画面自动匹配</span>
        </div>
        <Field layout="none" kind="textarea" rows={2} max={PROMPT_MAX} value={it.prompt} onChange={onPrompt} placeholder="描述这条视频想要的配乐风格、情绪、乐器或节奏，例如：轻快都市感、吉他为主、适合口播带货，避免鼓点过重……" />
      </div>
    </li>
  )
}

/** 缩略图：悬浮时静音播放，点击打开大图预览；右下角为视频总时长（同消除字幕） */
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
      {c.poster ? <img src={c.poster} alt="" loading="lazy" className="size-full object-cover" /> : <video src={`${c.file}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover" />}
      {hover && <video src={c.file} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover" />}
      <span className="num absolute right-1.5 bottom-1.5 rounded-xs bg-black/60 px-1.5 py-0.5 text-[11px] leading-none text-white backdrop-blur-sm">{dur(c.duration)}</span>
    </div>
  )
}
