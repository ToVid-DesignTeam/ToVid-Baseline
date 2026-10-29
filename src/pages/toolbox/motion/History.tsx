import { type RefObject } from 'react'
import { Clapperboard, Download, Tag, WxDelete, WxMotionRef, WxSave } from '@/aurora-kit'
import { BeanCost, HistoryPanel, Op, td, type Col } from '../hd/History'
import { Thumb } from '../hd/parts'
import { dur, sizeText, timeText, type Clip } from '../hd/store'
import { type Task } from './store'

const COLS: Col[] = [
  ['任务时间', 136],
  ['原片', undefined],
  ['动作参考', undefined],
  ['状态', 120],
  ['消耗影豆', 100],
  ['操作', 356],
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
  onPreview: (clip: Clip) => void
  onDownload: (t: Task) => void
  onSave: (t: Task) => void
  onGenerate: (t: Task) => void
  onDelete: (t: Task) => void
}

/** 提取动作历史任务列表：折叠 / 展开 / 分页交互同一键高清（HistoryPanel） */
export function History({ onPreview, onDownload, onSave, onGenerate, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      label="历史任务列表"
      cols={COLS}
      empty="暂无动作提取记录，上传视频开始第一次提取"
      emptyIcon={<WxMotionRef size={28} />}
      row={(t, flash) => (
        <Row
          key={t.id}
          t={t}
          flash={flash}
          onPreviewSrc={() => onPreview(t.src)}
          onPreviewMotion={() => onPreview(t.motion)}
          onDownload={() => onDownload(t)}
          onSave={() => onSave(t)}
          onGenerate={() => onGenerate(t)}
          onDelete={() => onDelete(t)}
        />
      )}
    />
  )
}

function Row({
  t,
  flash,
  onPreviewSrc,
  onPreviewMotion,
  onDownload,
  onSave,
  onGenerate,
  onDelete,
}: {
  t: Task
  flash: boolean
  onPreviewSrc: () => void
  onPreviewMotion: () => void
  onDownload: () => void
  onSave: () => void
  onGenerate: () => void
  onDelete: () => void
}) {
  const at = timeText(t.at)
  const done = t.status === 'done'
  return (
    <tr className={`group/r ${flash ? 'hd-flash' : ''}`}>
      <td className={td}>
        <div className="num text-fg">{at.date}</div>
        <div className="num mt-1 text-[12px] text-fg-3">{at.time}</div>
      </td>
      <td className={td}>
        <div className="flex min-w-0 items-center gap-3">
          <Thumb clip={t.src} onPlay={onPreviewSrc} />
          <div className="min-w-0">
            <div className="truncate font-semibold text-fg" title={t.src.name}>
              {t.src.name}
            </div>
            <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
              {dur(t.src.duration)} · {sizeText(t.src.sizeMB)}
            </div>
          </div>
        </div>
      </td>
      <td className={td}>
        <div className="flex min-w-0 items-center gap-3">
          <Thumb clip={t.motion} onPlay={done ? onPreviewMotion : undefined} />
          <div className="min-w-0">
            <div className="truncate font-semibold text-fg" title={t.motion.name}>
              {t.motion.name}
            </div>
            <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
              {done ? `${dur(t.motion.duration)} · ${sizeText(t.motion.sizeMB)}` : t.status === 'failed' ? '提取未完成' : '动作提取中…'}
            </div>
          </div>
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
          <Op icon={<Download size={14} />} label="下载" disabled={!done} onClick={onDownload} />
          <Op icon={<WxSave size={14} />} label="保存至素材库" disabled={!done} onClick={onSave} />
          <Op icon={<Clapperboard size={14} />} label="生成成片" disabled={!done} onClick={onGenerate} />
          <Op icon={<WxDelete size={14} />} label="删除" disabled={false} onClick={onDelete} />
        </div>
      </td>
    </tr>
  )
}

/** 状态列：排队中 / 提取中（附进度）/ 已完成 / 提取失败（悬浮显示原因） */
function StatusCell({ t }: { t: Task }) {
  const [tone, label] = {
    queued: ['neutral', '排队中'] as const,
    running: ['accent', `提取中 ${Math.floor(t.progress)}%`] as const,
    done: ['success', '已完成'] as const,
    failed: ['danger', '提取失败'] as const,
  }[t.status]
  return (
    <span title={t.status === 'failed' ? t.error : undefined}>
      <Tag tone={tone}>{label}</Tag>
    </span>
  )
}
