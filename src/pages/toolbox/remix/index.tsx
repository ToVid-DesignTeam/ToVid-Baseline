import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActionBtn, Breadcrumb, Btn, ConfirmModal, Film, GraduationCap, History as HistoryIcon, Layers,
  Loader2, Panel, Plus, RotateCcw, Tag, TopBar, Trash2, nn, toast, useCompact,
} from '@/aurora-kit'
import { navigate } from '@/app/router'
import { VideoPreview } from '../hd/parts'
import type { Clip } from '../hd/store'
import { example } from './example'
import { makePlan, segment, type Segment } from './plan'
import { pending, type Batch } from './tasks'
import useBatches from './useBatches'
import BatchStatus from './BatchStatus'
import History from './History'
import Guide from './Guide'
import Reference from './Reference'
import SegmentRow from './SegmentRow'
import Settings from './Settings'
import Versions from './Versions'

let guideHidden = false
const isDemo = (clip: Clip) => clip.id.startsWith('sample-')

export default function RemixPage() {
  const compact = useCompact()
  const [showGuide, setShowGuide] = useState(!guideHidden)
  const [items, setItems] = useState(example)
  const [limit, setLimit] = useState(30000)
  const [playing, setPlaying] = useState<Clip | null>(null)
  const [dialog, setDialog] = useState<'reference' | 'reset' | 'history' | 'preview' | null>(null)
  const [view, setView] = useState<Batch | null>(null)
  const banner = useRef<HTMLDivElement>(null)
  const edit = useRef<HTMLDivElement>(null)
  const openNotification = useCallback((batch: Batch) => {
    if (batch.result) setView(batch)
    else setDialog('history')
  }, [])
  const { batches, submitting, submit, manage, markRead } = useBatches(openNotification, !dialog && !playing && !view)
  const processing = batches.filter(pending).length
  const unread = batches.some((batch) => batch.unread)
  const plan = useMemo(() => makePlan(items.map((s, i) => s.name ? s : { ...s, name: `片段 ${i + 1}` }), limit), [items, limit])
  const current = batches.find((b) => b.plan === plan && b.status !== 'cancelled')
  const clips = items.flatMap((s) => s.clips)
  const hasDemo = clips.some(isDemo)
  const onlyDemo = hasDemo && clips.every(isDemo)
  const canLoadDemo = !items.length || (items.length === 1 && !clips.length && !items[0].min)
  const close = useCallback(() => { setDialog(null); setView(null) }, [])
  const closeView = useCallback(() => setView(null), [])
  const urls = useRef(new Set<string>())
  useEffect(() => {
    const current = urls.current
    return () => current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const update = (id: string, patch: Partial<Segment>) => {
    setItems((current) => current.map((s) => s.id === id ? { ...s, ...patch } : s))
  }
  const add = () => {
    const max = Math.min(10000, limit - plan.max)
    const next = segment(0, max > 0 ? max : 5000)
    setItems([...items, next])
    requestAnimationFrame(() => document.getElementById(`remix-${next.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }
  const move = (i: number, delta: number) => {
    const list = items.slice()
    list.splice(i + delta, 0, list.splice(i, 1)[0])
    setItems(list)
  }
  const reset = () => {
    if (canLoadDemo) {
      setLimit(30000)
      setItems(example())
    } else if (hasDemo && !onlyDemo) {
      setItems(items.filter((item) => !item.clips.length || !item.clips.every(isDemo))
        .map((item) => ({ ...item, clips: item.clips.filter((clip) => !isDemo(clip)) })))
    } else {
      setItems([segment(0, Math.min(limit, 10000))])
    }
  }
  const showHistory = () => {
    markRead()
    setDialog('history')
  }
  const showResult = (batch: Batch) => {
    markRead(batch.id)
    setView(batch)
  }
  const nextDraft = (batch?: Batch) => {
    if (batch) {
      setLimit(batch.limit)
      setItems(batch.plan.segments.map((s) => ({ ...s, id: crypto.randomUUID() })))
    } else setItems([segment(0, Math.min(limit, 10000))])
    setDialog(null)
    requestAnimationFrame(() => edit.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const start = () => {
    if (current) return
    submit(plan, limit, () => {
      setDialog((open) => open === 'preview' ? null : open)
      requestAnimationFrame(() => {
        if (banner.current) banner.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        else toast.success('任务已提交，完成后会通知你。可在「混剪记录」中查看进度。')
      })
    })
  }
  const resetLabel = canLoadDemo ? '载入示例' : hasDemo ? '清空示例' : '清空编排'
  return (
    <div className="g-sec content-start pb-8">
      <TopBar left={<Breadcrumb path={['百宝箱', '智能混剪']} onGo={() => navigate('toolbox')} />}
        right={<div className="flex items-center gap-2 @max-xl/workspace:[&>button]:px-2">
          {!showGuide && <ActionBtn icon={<GraduationCap size={16} />} onClick={() => {
            guideHidden = false
            setShowGuide(true)
            requestAnimationFrame(() => document.querySelector('.remix-guide')?.scrollIntoView({ block: 'start' }))
          }}><span className="@max-xl/workspace:sr-only">使用指引</span></ActionBtn>}
          <ActionBtn active={processing > 0} icon={
            <span className="relative">
              {processing ? <Loader2 size={16} className="motion-safe:animate-spin" /> : <HistoryIcon size={16} />}
              {unread && <span className="absolute -top-1 -right-1 size-2 rounded-full bg-danger" aria-label="有未读混剪结果" />}
            </span>
          } onClick={showHistory}>
            <span className="@max-xl/workspace:sr-only">混剪记录</span>
            {processing > 0 && <span className="num min-w-5 rounded-full bg-accent px-1.5 text-center text-xs leading-5 font-semibold text-white" aria-label={`${processing} 个任务进行中`}>{processing}</span>}
          </ActionBtn>
        </div>} />
      {showGuide && <Guide hide={() => { guideHidden = true; setShowGuide(false) }} />}
      {current && (
        <div ref={banner} className="scroll-mt-16">
          <BatchStatus batch={current} onOpen={() => current.status === 'done' ? showResult(current) : showHistory()} onNew={() => nextDraft()} />
        </div>
      )}
      <div ref={edit} className="g-row scroll-mt-16 items-start">
        <div style={nn(17, 16, compact)} className="@max-[1100px]/workspace:col-span-full!">
          <Panel pad={false} className="@container/editor [&>div]:p-5 @max-xl/workspace:[&>div]:p-3">
            <header className="mb-4 flex flex-wrap items-center gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight"><Layers size={20} />片段编排</h2>
              {hasDemo && <Tag tone="accent">{onlyDemo ? '示例' : '含示例素材'}</Tag>}
              <Btn s="sm" v="ghost" className="gap-1! px-1!" onClick={() => setDialog('reset')}>
                {canLoadDemo ? <RotateCcw size={16} /> : <Trash2 size={16} />}{resetLabel}
              </Btn>
              <div className="ml-auto flex gap-2 @max-xl/editor:ml-0 @max-xl/editor:w-full">
                <Btn v="secondary" className="h-9! px-3!" onClick={() => setDialog('reference')}><Film size={16} />参考视频分段</Btn>
                <Btn v="secondary" className="h-9! bg-accent-soft! px-3! text-accent! hover:bg-accent/20!" onClick={add}><Plus size={16} />添加片段</Btn>
              </div>
            </header>
            <div className="flex flex-col gap-3">
              {plan.segments.map((item, i) => (
                <SegmentRow key={item.id} item={item} index={i} last={i === items.length - 1} available={limit - plan.max + item.max}
                  unmatched={!plan.counts[i]} change={(patch) => update(item.id, patch)} move={(delta) => move(i, delta)}
                  remove={() => setItems(items.filter((s) => s.id !== item.id))}
                  preview={setPlaying} keepUrl={(url) => urls.current.add(url)} />
              ))}
              {!items.length && <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-md bg-surface-2 text-sm text-fg-2">
                <Film size={40} />
                先添加片段，或导入参考视频自动分段
                <Btn onClick={add}><Plus size={16} />添加第一个片段</Btn>
              </div>}
            </div>
          </Panel>
        </div>
        <aside style={nn(7, 8, compact)} className="sticky top-[72px] @max-[1100px]/workspace:static @max-[1100px]/workspace:col-span-full!">
          <Settings plan={plan} limit={limit} setLimit={setLimit} onPreview={() => setDialog('preview')}
            submitting={submitting} onStart={start} onReuse={current ? () => nextDraft(current) : undefined} />
        </aside>
      </div>
      <VideoPreview clip={playing} onClose={() => setPlaying(null)} />
      {dialog === 'reference' && <Reference limit={limit} onClose={close} onApply={(times) => {
        setItems(times.map((t) => segment(t, t)))
        close()
        toast.success(`已按参考视频创建 ${times.length} 个片段，请分别添加素材`)
      }} />}
      <ConfirmModal open={dialog === 'reset'} onClose={close} tone={canLoadDemo ? 'info' : 'danger'} title={`${resetLabel}？`}
        desc={canLoadDemo ? '将载入 3 个片段和 9 条旅行示例素材，成片上限设为 30 秒。'
          : hasDemo && !onlyDemo ? '仅移除示例素材和只包含示例的片段，你添加的视频会保留。'
          : '将移除当前编排中的所有片段和素材，已生成的版本不受影响。'}
        confirm={resetLabel} onConfirm={reset} />
      <History open={dialog === 'history'} batches={batches} onClose={close} onView={showResult} onReuse={nextDraft}
        draft={!current && !canLoadDemo} viewing={!!view} onManage={manage} />
      {dialog === 'preview' && <Versions plan={plan} onClose={close} onStart={current ? showHistory : start} submitted={!!current} submitting={submitting} />}
      {view?.result && <Versions plan={view.result} batchTitle={view.title} onClose={closeView} />}
    </div>
  )
}
