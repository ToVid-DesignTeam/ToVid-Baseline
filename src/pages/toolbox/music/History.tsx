import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Download, Eye, Music, RotateCcw, Tag, WxDelete, WxSave, X, toast } from '@/aurora-kit'
import { BeanCost, HistoryPanel, Op, td, type Col } from '../hd/History'
import { Thumb } from '../hd/parts'
import { dur, timeText } from '../hd/store'
import { BgmFlow, SOURCE_TONE } from './Workbench'
import { PROMPT_MAX, removeTask, retry, type Task } from './store'

const EDGE = 8
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))

const COLS: Col[] = [
  ['任务时间', 144],
  ['视频信息', undefined],
  ['处理详情', 240],
  ['状态', 136],
  ['消耗影豆', 104],
  ['操作', 300],
]

type Props = {
  ref: RefObject<HTMLElement | null>
  tasks: Task[]
  height?: number | 'auto'
  fresh?: Set<string>
  open: boolean
  closing?: boolean
  onSettled?: () => void
  onExpand: () => void
  onCollapse: () => void
  onPreview: (t: Task) => void
  onDownload: (t: Task) => void
  onSave: (t: Task) => void
  onDelete: (t: Task) => void
}

/** 智能配乐处理记录：折叠 / 展开交互同一键高清（HistoryPanel） */
export function History({ onPreview, onDownload, onSave, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      label="处理记录"
      cols={COLS}
      empty="暂无处理记录，添加视频开始第一次智能配乐"
      emptyIcon={<Music size={28} />}
      row={(t, flash) => <Row key={t.id} t={t} flash={flash} onPreview={() => onPreview(t)} onDownload={() => onDownload(t)} onSave={() => onSave(t)} onDelete={() => onDelete(t)} />}
    />
  )
}

function Row({ t, flash, onPreview, onDownload, onSave, onDelete }: { t: Task; flash: boolean; onPreview: () => void; onDownload: () => void; onSave: () => void; onDelete: () => void }) {
  const at = timeText(t.at)
  const done = t.status === 'done'
  const cancel = () => (removeTask(t.id), toast.info(`已取消「${t.clip.name}」的配乐任务`))
  return (
    <tr className={`group/r ${flash ? 'hd-flash' : ''}`}>
      <td className={td}>
        <div className="num text-fg">{at.date}</div>
        <div className="num mt-1 text-[12px] text-fg-3">{at.time}</div>
      </td>
      <td className={td}>
        <div className="flex min-w-0 items-center gap-3">
          <Thumb clip={t.clip} onPlay={onPreview} />
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-semibold text-fg" title={t.clip.name}>
                {t.clip.name}
              </span>
              {t.clip.source && <Tag tone={SOURCE_TONE[t.clip.source]}>{t.clip.source}</Tag>}
            </div>
            <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
              {dur(t.clip.duration)} · {t.clip.w}×{t.clip.h}
            </div>
          </div>
        </div>
      </td>
      <td className={td}>
        <div className="flex min-w-0 flex-col gap-1">
          <BgmFlow />
          <PromptCell prompt={t.prompt} />
        </div>
      </td>
      <td className={td}>
        <StatusCell t={t} />
      </td>
      <td className={td}>
        <BeanCost n={t.cost} />
      </td>
      <td className={td}>
        <div className="flex items-center justify-end gap-1">
          {done ? (
            <>
              <Op icon={<Eye size={14} />} label="预览" disabled={false} onClick={onPreview} />
              <Op icon={<Download size={14} />} label="下载" disabled={false} onClick={onDownload} />
              <Op icon={<WxSave size={14} />} label="保存" disabled={false} onClick={onSave} />
              <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
            </>
          ) : t.status === 'failed' ? (
            <>
              <Op icon={<RotateCcw size={14} />} label="重试" disabled={false} onClick={() => (retry(t.id), toast.success(`「${t.clip.name}」已重新加入配乐队列`))} />
              <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
            </>
          ) : (
            <Op icon={<X size={14} />} label="取消" disabled={false} onClick={cancel} />
          )}
        </div>
      </td>
    </tr>
  )
}

/** 状态：已完成 / 处理中（附进度，排队时注明）/ 失败（悬浮显示原因） */
function StatusCell({ t }: { t: Task }) {
  if (t.status === 'done') return <Tag tone="success">已完成</Tag>
  if (t.status === 'failed')
    return (
      <span title={t.error}>
        <Tag tone="danger">失败</Tag>
      </span>
    )
  return <Tag tone="accent">{t.status === 'queued' ? '处理中 · 排队' : `处理中 ${Math.floor(t.progress)}%`}</Tag>
}

/** 提示词行：未填写时显示自动匹配说明；已填写时截断展示并提供「详情」按钮，点击在鼠标旁弹出完整提示词浮层（上限 1024 字符） */
function PromptCell({ prompt }: { prompt: string }) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)
  const [xy, setXY] = useState<{ left: number; top: number } | null>(null)

  const text = prompt.slice(0, PROMPT_MAX)

  useLayoutEffect(() => {
    if (!anchor || !popRef.current) {
      setXY(null)
      return
    }
    const el = popRef.current
    const w = el.offsetWidth
    const h = el.offsetHeight
    const vw = window.innerWidth
    const vh = window.innerHeight
    // 默认出现在鼠标右下方；右侧或下方空间不足时翻到鼠标左侧或上方
    const left = anchor.x + 12 + w > vw - EDGE ? anchor.x - 12 - w : anchor.x + 12
    const top = anchor.y + 8 + h > vh - EDGE ? anchor.y - 8 - h : anchor.y + 8
    setXY({ left: clamp(left, EDGE, vw - w - EDGE), top: clamp(top, EDGE, vh - h - EDGE) })
  }, [anchor, text])

  useEffect(() => {
    if (!anchor) return
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return
      setAnchor(null)
    }
    const onScroll = (e: Event) => {
      if (e.target && popRef.current?.contains(e.target as Node)) return
      setAnchor(null)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAnchor(null)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('resize', () => setAnchor(null))
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [anchor])

  if (!text) {
    return (
      <span className="truncate text-[12px] text-fg-2">
        提示词：<span className="text-fg-3">未填写（模型自动匹配）</span>
      </span>
    )
  }

  return (
    <>
      <div className="flex min-w-0 items-center gap-1.5 text-[12px]">
        <span className="min-w-0 truncate text-fg-2">提示词：{text}</span>
        <button
          ref={btnRef}
          type="button"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            const x = e.clientX || r.right
            const y = e.clientY || r.top + r.height / 2
            setAnchor((prev) => (prev ? null : { x, y }))
          }}
          className="shrink-0 font-medium text-accent transition-colors hover:underline"
        >
          详情
        </button>
      </div>
      {anchor &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label="提示词详情"
            style={xy ?? { left: 0, top: 0 }}
            className={`fixed z-[1100] w-80 rounded-md bg-surface-3 p-3.5 shadow-[var(--shadow-4)] ${xy ? 'anim-fade-up' : 'invisible'}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-fg-2">提示词详情</span>
              <div className="flex items-center gap-2">
                <span className="num text-[11px] text-fg-3">
                  {text.length} / {PROMPT_MAX}
                </span>
                <button
                  type="button"
                  aria-label="关闭"
                  onClick={() => setAnchor(null)}
                  className="grid size-5 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="scroll-hover max-h-56 overflow-y-auto text-[13px] leading-relaxed break-words whitespace-pre-wrap text-fg">
              {text}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
