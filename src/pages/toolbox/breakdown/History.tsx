import { type KeyboardEvent, type RefObject } from 'react'
import { FileText, Repeat, RotateCcw, Tag, WxDelete, X, toast } from '@/aurora-kit'
import { HistoryPanel, Op, td, type Col } from '../hd/History'
import { timeText } from '../hd/store'
import { ORIGIN, removeTask, retry, type Task } from './store'
import { Poster, sourceText } from './Workbench'

const COLS: Col[] = [
  ['任务时间', 144],
  ['视频信息', undefined],
  ['视频来源', 144],
  ['状态', 168],
  ['操作', 264],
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
  onReport: (t: Task) => void
  onReplicate: (t: Task) => void
  onDelete: (t: Task) => void
}

/** 爆款拆解记录：折叠 / 展开交互同一键高清（HistoryPanel） */
export function History({ onReport, onReplicate, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      label="拆解记录"
      cols={COLS}
      empty="暂无拆解记录，粘贴链接或上传视频开始第一次拆解"
      row={(t, flash) => <Row key={t.id} t={t} flash={flash} onReport={() => onReport(t)} onReplicate={() => onReplicate(t)} onDelete={() => onDelete(t)} />}
    />
  )
}

function Row({ t, flash, onReport, onReplicate, onDelete }: { t: Task; flash: boolean; onReport: () => void; onReplicate: () => void; onDelete: () => void }) {
  const at = timeText(t.at)
  const done = t.status === 'done'
  const v = t.video
  const cancel = () => (removeTask(t.id), toast.info(`已取消「${v.name}」的拆解任务`))
  // 已完成的记录：点击视频信息即可查看报告
  const open = done
    ? { role: 'button', tabIndex: 0, 'aria-label': `查看「${v.name}」的拆解报告`, onClick: onReport, onKeyDown: (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onReport()) }
    : {}
  return (
    <tr className={`group/r ${flash ? 'hd-flash' : ''}`}>
      <td className={td}>
        <div className="num text-fg">{at.date}</div>
        <div className="num mt-1 text-[12px] text-fg-3">{at.time}</div>
      </td>
      <td className={td}>
        <div {...open} className={`flex min-w-0 items-center gap-3 rounded-xs outline-none focus-visible:shadow-[var(--shadow-focus)] ${done ? 'cursor-pointer' : ''}`}>
          <Poster video={v} className="w-24 rounded-xs" />
          <div className="min-w-0">
            <div className={`truncate font-semibold text-fg transition-colors duration-150 ${done ? 'group-hover/r:text-accent' : ''}`} title={v.name}>
              {v.name}
            </div>
            <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3" title={sourceText(v)}>
              {sourceText(v)}
            </div>
          </div>
        </div>
      </td>
      <td className={td}>
        <Tag tone={ORIGIN[v.origin].tone}>{ORIGIN[v.origin].name}</Tag>
      </td>
      <td className={td}>
        <StatusCell t={t} />
      </td>
      <td className={td}>
        <div className="flex items-center justify-end gap-1">
          {done ? (
            <>
              <Op icon={<FileText size={14} />} label="查看报告" disabled={false} onClick={onReport} />
              <Op icon={<Repeat size={14} />} label="去复刻" disabled={false} onClick={onReplicate} />
              <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
            </>
          ) : t.status === 'failed' ? (
            <>
              <Op icon={<RotateCcw size={14} />} label="重试" disabled={false} onClick={() => (retry(t.id), toast.success(`「${v.name}」已重新加入拆解队列`))} />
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

/** 状态：拆解中（含排队与进度）/ 已完成 / 失败（悬浮显示原因） */
function StatusCell({ t }: { t: Task }) {
  const [tone, label] = {
    queued: ['accent', '拆解中 · 排队'] as const,
    running: ['accent', `拆解中 ${Math.floor(t.progress)}%`] as const,
    done: ['success', '已完成'] as const,
    failed: ['danger', '失败'] as const,
  }[t.status]
  return (
    <span title={t.status === 'failed' ? t.error : undefined}>
      <Tag tone={tone}>{label}</Tag>
    </span>
  )
}
