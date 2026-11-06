import { type RefObject } from 'react'
import { Download, RotateCcw, Tag, WxDelete, WxSave, X, toast } from '@/aurora-kit'
import { BeanCost, HistoryPanel, Op, td, type Col } from '../hd/History'
import { Thumb } from '../hd/parts'
import { dur, sizeText, timeText } from '../hd/store'
import { modeText, removeTask, retry, type Task } from './store'

const COLS: Col[] = [
  ['任务时间', 144],
  ['视频信息', undefined],
  ['处理模式', 168],
  ['状态', 144],
  ['消耗影豆', 128],
  ['操作', 256],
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

/** 消除字幕处理记录：折叠 / 展开交互同一键高清（HistoryPanel） */
export function History({ onPreview, onDownload, onSave, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      label="处理记录"
      cols={COLS}
      empty="暂无处理记录，添加视频开始第一次字幕清除"
      row={(t, flash) => <Row key={t.id} t={t} flash={flash} onPreview={() => onPreview(t)} onDownload={() => onDownload(t)} onSave={() => onSave(t)} onDelete={() => onDelete(t)} />}
    />
  )
}

function Row({ t, flash, onPreview, onDownload, onSave, onDelete }: { t: Task; flash: boolean; onPreview: () => void; onDownload: () => void; onSave: () => void; onDelete: () => void }) {
  const at = timeText(t.at)
  const done = t.status === 'done'
  const cancel = () => (removeTask(t.id), toast.info(`已取消「${t.clip.name}」的字幕清除任务`))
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
            <div className="truncate font-semibold text-fg" title={t.clip.name}>
              {t.clip.name}
            </div>
            <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
              {dur(t.clip.duration)} · {sizeText(t.clip.sizeMB)}
            </div>
          </div>
        </div>
      </td>
      <td className={td}>
        <span className={`rounded-xs px-1.5 py-0.5 text-[12px] font-semibold whitespace-nowrap ${t.mode === 'deep' ? 'bg-warning/15 text-warning' : 'bg-surface-3 text-fg-2'}`}>{modeText(t)}</span>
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
              <Op icon={<Download size={14} />} label="下载" disabled={false} onClick={onDownload} />
              <Op icon={<WxSave size={14} />} label="保存" disabled={false} onClick={onSave} />
              <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
            </>
          ) : t.status === 'failed' ? (
            <>
              <Op icon={<RotateCcw size={14} />} label="重试" disabled={false} onClick={() => (retry(t.id), toast.success(`「${t.clip.name}」已重新加入处理队列`))} />
              <Op icon={<X size={14} />} label="取消" disabled={false} onClick={cancel} />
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
