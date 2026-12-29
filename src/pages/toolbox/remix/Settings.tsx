import { useState } from 'react'
import {
  AlertTriangle, Btn, Field, HelpCircle, Loader2, Modal, ModalBody, ModalFoot, Panel, Pencil,
  Play, RotateCcw, SlidersHorizontal, Sparkles, TitleHead,
} from '@/aurora-kit'
import { decimal } from './Duration'
import { formatCount, ms, rangeText, seconds, type Plan } from './plan'
import { segmentColor } from './SegmentRow'

function Limit({ limit, onApply, close }: { limit: number; onApply: (value: number) => void; close: () => void }) {
  const [text, setText] = useState(seconds(limit))
  const value = ms(Number(text))
  return (
    <Modal open onClose={close} size="sm" label="设置成片时长上限">
      <TitleHead title="设置成片时长上限" />
      <ModalBody>
        <Field label="时长上限" value={text} onChange={setText} format={decimal} suffix="秒" />
        <p className="mt-3 text-[13px] text-fg-2">所有片段的最长时长之和不能超过此值。</p>
      </ModalBody>
      <ModalFoot><Btn v="ghost" onClick={close}>取消</Btn><Btn disabled={!(value > 0)} onClick={() => { onApply(value); close() }}>确定</Btn></ModalFoot>
    </Modal>
  )
}

type Props = {
  plan: Plan
  limit: number
  setLimit: (limit: number) => void
  onPreview: () => void
  onStart: () => void
  submitting: boolean
  onReuse?: () => void
}

export default function Settings({ plan, limit, setLimit, onPreview, onStart, submitting, onReuse }: Props) {
  const [custom, setCustom] = useState(false)
  const { segments, total, min, max, counts } = plan
  const overflow = max > limit
  const issue = segments.find((_, i) => !counts[i])
  const presets = [15, 30, 60, 120]
  const go = (id: string) => document.getElementById(`remix-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  return (
    <Panel pad={false} className="@container/settings [&>div]:p-6 @max-sm/settings:[&>div]:p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight"><SlidersHorizontal size={20} />混剪配置</h2>
      <div className="mt-5 flex items-center gap-1.5">
        <h3 className="text-sm font-medium">成片时长上限</h3>
        <span title="各片段的最长时长之和不能超过此值" className="text-fg-3"><HelpCircle size={16} /></span>
        <button onClick={() => setCustom(true)} className="ml-auto flex items-center gap-1 text-xs text-fg-2 hover:text-accent">
          <Pencil size={16} />{presets.includes(limit / 1000) ? '自定义' : `${seconds(limit)} 秒`}
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        {presets.map((s) => (
          <Btn s="sm" key={s} v={limit === ms(s) ? 'primary' : 'secondary'} aria-pressed={limit === ms(s)} onClick={() => setLimit(ms(s))}
            className={`num h-9! flex-1 rounded-sm! px-1! text-sm! ${limit === ms(s) ? 'bg-accent-soft! text-accent! ring-1 ring-accent ring-inset hover:shadow-none!' : 'text-fg-2!'}`}>{s}s</Btn>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-1">
        <h3 className="text-sm font-medium">时长分配</h3>
        <span className={`text-xs ${overflow ? 'text-warning' : 'text-fg-2'}`}>已分配 <strong className={`num text-sm ${overflow ? '' : 'text-fg'}`}>{seconds(max)}s</strong> / <span className="num">{seconds(limit)}s</span></span>
      </div>
      <div className="mt-3 flex h-3 overflow-hidden rounded-xs bg-surface-3">
        {segments.map((item, i) => (
          <button key={item.id} title={`${item.name} · ${rangeText(item)}`} aria-label={`定位${item.name}`} onClick={() => go(item.id)}
            className="h-full border-r-2 border-surface transition-[width] duration-200 hover:brightness-125"
            style={{ width: `${item.max / Math.max(max, limit) * 100}%`, backgroundColor: segmentColor(i) }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-fg-2">
        <span>配置时长范围</span><span className="num text-[13px]">{seconds(min)}s – {seconds(max)}s</span>
      </div>
      <div className="mt-5 mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium">片段组合</h3>
        <span className="text-xs text-fg-3">按顺序合成</span>
      </div>
      <div className="scroll-hover max-h-52 overflow-y-auto">
        {segments.map((s, i) => (
          <button key={s.id} onClick={() => go(s.id)} title={`定位${s.name}`} className="flex min-h-9 w-full items-center gap-2 rounded-sm text-[13px] hover:bg-surface-2">
            <span className="size-2.5 shrink-0 rounded-xs" style={{ backgroundColor: segmentColor(i) }} />
            <span className="max-w-[40%] truncate">{s.name}</span>
            <span className="num truncate text-fg-2">{rangeText(s)}</span>
            <span className={`ml-auto truncate ${counts[i] === 0n ? 'text-warning' : 'text-fg'}`}><b className="num text-sm">{formatCount(counts[i])}</b> 种</span>
          </button>
        ))}
        {!segments.length && <p className="py-4 text-sm text-fg-2">添加片段后查看可用组合</p>}
      </div>
      <div className="mt-4 rounded-md bg-linear-to-r from-accent/15 to-blue/5 p-4" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3">
          <span className="shrink-0 text-sm font-semibold">预计生成</span>
          <div className="min-w-0 text-right text-sm text-accent-hover"><b className="num text-[32px] leading-none wrap-anywhere">{formatCount(total)}</b> 条视频</div>
        </div>
        <p className="mt-2 text-xs leading-5 wrap-anywhere text-fg-2">{overflow ? '请先调整时长分配' : counts.length ? `组合计算：${counts.map(formatCount).join(' × ')} = ${formatCount(total)}` : '每个片段至少需要一种可用排法'}</p>
      </div>
      {overflow ? (
        <button className="mt-3 flex w-full items-center gap-1 text-xs text-warning" onClick={() => setCustom(true)}><AlertTriangle size={16} />已超出 {seconds(max - limit)} 秒，调整上限或缩短片段</button>
      ) : issue && (
        <button className="mt-3 flex items-center gap-1 text-xs text-warning" onClick={() => go(issue.id)}><AlertTriangle size={16} />{issue.name} {issue.clips.length ? '没有可用排法，请调整时长或补充素材' : '还没有素材，点击前往添加'}</button>
      )}
      <div className="mt-5 flex gap-3">
        <Btn v="secondary" s="lg" className="px-4!" disabled={!total || submitting} onClick={onPreview}><Play size={16} />预览</Btn>
        <Btn s="lg" className="flex-1 px-3!" disabled={!total || submitting} aria-busy={submitting} onClick={onReuse ?? onStart}>
          {submitting ? <><Loader2 size={20} className="motion-safe:animate-spin" />正在提交任务…</>
            : onReuse ? <><RotateCcw size={20} />沿用配置</> : <><Sparkles size={20} />开始混剪</>}
        </Btn>
      </div>
      {custom && <Limit limit={limit} onApply={setLimit} close={() => setCustom(false)} />}
    </Panel>
  )
}
