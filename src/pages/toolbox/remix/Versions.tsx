import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Btn, Check, ChevronLeft, ChevronRight, Download, Loader2, Modal, ModalBody, ModalFoot, Shuffle,
  Sparkles, TitleHead, X, toast,
} from '@/aurora-kit'
import { clipMs, formatCount, seconds, version, type Plan } from './plan'
import { download } from './export'

const pageSize = 5n

export default function Versions({ plan, onClose, onStart, submitting, submitted, batchTitle }: {
  plan: Plan; onClose: () => void; onStart?: () => void; submitting?: boolean; submitted?: boolean; batchTitle?: string
}) {
  const [n, setN] = useState(0n)
  const [shot, setShot] = useState(0)
  const [exporting, setExporting] = useState<bigint | null>(null)
  const [exportCount, setExportCount] = useState(0n)
  const [selected, setSelected] = useState(new Set<bigint>())
  const page = n / pageSize
  const pages = (plan.total + pageSize - 1n) / pageSize
  const rows = useMemo(() => {
    if (onStart || plan.total === 1n) return []
    const list = []
    for (let i = page * pageSize; i < plan.total && i < (page + 1n) * pageSize; i++) {
      const clips = version(plan, i).flat()
      list.push({ index: i, poster: clips[0].poster, duration: seconds(clips.reduce((sum, c) => sum + clipMs(c), 0)) })
    }
    return list
  }, [page, plan, onStart])
  const job = useRef<AbortController | null>(null)
  const player = useRef<HTMLVideoElement>(null)
  const clips = useMemo(() => version(plan, n).flat(), [plan, n])
  const busy = exporting !== null || !!submitting
  const clip = clips[shot]
  const length = clips.reduce((sum, c) => sum + clipMs(c), 0)
  const go = (index: bigint) => {
    setN((index + plan.total) % plan.total)
    setShot(0)
  }
  useEffect(() => () => job.current?.abort(), [])
  const save = async (indexes: bigint[] | 'all') => {
    if (job.current) return
    player.current?.pause()
    setExportCount(indexes === 'all' ? plan.total : BigInt(indexes.length))
    setExporting(0n)
    const { signal } = (job.current = new AbortController())
    try {
      await download(plan, indexes, signal, setExporting)
      toast.success('视频已导出，请查看浏览器下载记录')
    } catch {
      if (!signal.aborted) toast.error('导出失败，请确认浏览器支持视频录制，并保持页面在前台')
    } finally {
      job.current = null
      setExporting(null)
    }
  }
  const title = onStart ? '混剪预览' : `${batchTitle} · ${formatCount(plan.total)} 条视频`
  return (
    <Modal open size={rows.length ? 'xl' : 'lg'} label={title} onClose={onClose} dismissible={!busy}>
      <TitleHead title={title} right={<Btn v="ghost" s="sm" disabled={busy} className="w-8" aria-label="关闭" onClick={onClose}><X size={20} /></Btn>} />
      <ModalBody className="@container/versions">
        <div className="flex gap-4 @max-2xl/versions:flex-col">
        <div className="min-w-0 flex-1">
        <video ref={player} key={`${n}-${shot}`} src={clip.file} controls playsInline autoPlay
          className="h-[min(42vh,420px)] w-full rounded-md bg-bg object-contain"
          onError={() => toast.error('无法播放该素材，请检查视频格式')}
          onEnded={() => { if (shot < clips.length - 1) setShot(shot + 1) }} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex min-w-0 items-center gap-1">
            <Btn s="sm" v="ghost" disabled={busy || plan.total === 1n} aria-label="上一版" className="w-8" onClick={() => go(n - 1n)}><ChevronLeft size={20} /></Btn>
            <span className="truncate">版本 {formatCount(n + 1n)} / {formatCount(plan.total)}</span>
            <Btn s="sm" v="ghost" disabled={busy || plan.total === 1n} aria-label="下一版" className="w-8" onClick={() => go(n + 1n)}><ChevronRight size={20} /></Btn>
            {plan.total > 2n && <Btn s="sm" v="ghost" disabled={busy} onClick={() => go(n + 1n + BigInt(Math.floor(Math.random() * 1e9)) * (plan.total - 1n) / 1000000000n)}><Shuffle size={16} />换一版</Btn>}
          </div>
          <span className="text-fg-2">{clips.length} 个镜头 · {seconds(length)} 秒</span>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {clips.map((item, i) => (
            <button key={i} onClick={() => {
              if (shot === i && player.current) { player.current.currentTime = 0; void player.current.play() }
              else setShot(i)
            }} title={item.name} className={`relative min-w-24 flex-1 overflow-hidden rounded-sm border-2 ${shot === i ? 'border-accent' : 'border-transparent opacity-65 hover:opacity-100'}`}>
              <img className="h-16 w-full object-cover" alt={item.name} src={item.poster} />
              <span data-theme="dark" className="num absolute right-1 bottom-1 rounded-xs bg-bg/75 px-1 text-xs text-fg">{seconds(clipMs(item))}s</span>
            </button>
          ))}
        </div>
        </div>
        {!!rows.length && (
          <aside className="w-64 shrink-0 rounded-md bg-surface-2 p-3 @max-2xl/versions:w-full">
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold">成片列表</h3>
              {selected.size > 0 && <button disabled={busy} className="text-xs text-accent" onClick={() => setSelected(new Set())}>清空已选 ({selected.size})</button>}
            </div>
            <div className="flex flex-col gap-1">
              {rows.map(({ index, poster, duration }) => (
                <div key={String(index)} className={`flex items-center gap-1 rounded-sm px-2 ${n === index ? 'bg-accent-soft' : 'hover:bg-surface-3'}`}>
                  <div className="[&_label>span:last-child]:sr-only">
                    <Check on={selected.has(index)} disabled={busy} label={`选择版本 ${index + 1n}`} onChange={() => {
                      const next = new Set(selected)
                      if (next.has(index)) next.delete(index)
                      else next.add(index)
                      setSelected(next)
                    }} />
                  </div>
                  <button disabled={busy} onClick={() => go(index)} aria-current={n === index} className="flex min-w-0 flex-1 items-center gap-2 p-2 text-left">
                    <img src={poster} alt="" className="h-10 w-16 rounded-xs object-cover" />
                    <span className="min-w-0 text-[13px]">
                      <span className={`block truncate font-medium ${n === index ? 'text-accent' : ''}`}>版本 {formatCount(index + 1n)}</span>
                      <span className="num text-xs text-fg-2">{duration}s</span>
                    </span>
                  </button>
                </div>
              ))}
            </div>
            {pages > 1n && <div className="mt-3 flex items-center justify-between gap-2">
              <Btn s="sm" v="ghost" disabled={busy || page === 0n} aria-label="上一页" onClick={() => go((page - 1n) * pageSize)}><ChevronLeft size={16} /></Btn>
              <span className="num truncate text-xs text-fg-2">{formatCount(page + 1n)} / {formatCount(pages)}</span>
              <Btn s="sm" v="ghost" disabled={busy || page + 1n === pages} aria-label="下一页" onClick={() => go((page + 1n) * pageSize)}><ChevronRight size={16} /></Btn>
            </div>}
          </aside>
        )}
        </div>
        {!onStart && <p className="mt-4 text-xs leading-5 text-fg-2">所有版本均可预览。下载时在本机按播放时长逐条合成，请保持页面在前台。批量下载需允许浏览器下载多个文件。</p>}
      </ModalBody>
      <ModalFoot>
        {exporting !== null ? (
          <>
            <span className="mr-auto flex items-center gap-2 text-sm text-accent"><Loader2 size={16} className="animate-spin" />正在导出 {formatCount(exporting + 1n)} / {formatCount(exportCount)}…</span>
            <Btn v="secondary" onClick={() => job.current?.abort()}>停止导出</Btn>
          </>
        ) : onStart ? (
          <><Btn v="secondary" disabled={busy} onClick={onClose}>继续编辑</Btn>
            <Btn disabled={busy} aria-busy={submitting} onClick={onStart}>
              {submitting ? <><Loader2 size={16} className="motion-safe:animate-spin" />正在提交任务…</> : submitted ? '查看混剪记录' : <><Sparkles size={16} />开始混剪</>}
            </Btn>
          </>
        ) : (
          <>
            <Btn v="secondary" onClick={() => save([n])}><Download size={16} />下载当前版本</Btn>
            {plan.total > 1n && (selected.size
              ? <Btn onClick={() => save([...selected])}>下载已选 ({selected.size})</Btn>
              : <Btn onClick={() => save('all')}>全部下载</Btn>)}
          </>
        )}
      </ModalFoot>
    </Modal>
  )
}
