import { type RefObject } from 'react'
import { AudioWaveform, Download, Pause, Play, WxDelete, WxSave, toast } from '@/aurora-kit'
import { HistoryPanel, Op, td, type Col } from '../hd/History'
import { dur, timeText } from '../hd/store'
import { type Player } from './audio'
import { EditableName } from './Name'
import { renameRec, type Rec } from './store'

const COLS: Col[] = [
  ['任务时间', 144],
  ['录音名称', undefined],
  ['时长', 160],
  ['操作', 400],
]

type Props = {
  ref: RefObject<HTMLElement | null>
  recs: Rec[]
  player: Player
  height?: number | 'auto'
  fresh?: Set<string>
  open: boolean
  closing?: boolean
  onSettled?: () => void
  onExpand: () => void
  onCollapse: () => void
  onDownload: (r: Rec) => void
  onSave: (r: Rec) => void
  onDelete: (r: Rec) => void
}

/** 录音记录：折叠 / 展开交互同一键高清（HistoryPanel） */
export function History({ recs, player, onDownload, onSave, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      tasks={recs}
      label="录音记录"
      cols={COLS}
      empty="暂无录音记录，完成第一次录音后将显示在这里"
      emptyIcon={<AudioWaveform size={32} />}
      row={(r, flash) => (
        <Row
          key={r.id}
          r={r}
          flash={flash}
          on={player.isOn(r.id)}
          t={player.timeOf(r.id)}
          active={player.id === r.id}
          onListen={() => player.toggle({ id: r.id, file: r.file, duration: r.duration })}
          onDownload={() => onDownload(r)}
          onSave={() => onSave(r)}
          onDelete={() => onDelete(r)}
        />
      )}
    />
  )
}

type RowProps = { r: Rec; flash: boolean; on: boolean; t: number; active: boolean; onListen: () => void; onDownload: () => void; onSave: () => void; onDelete: () => void }

function Row({ r, flash, on, t, active, onListen, onDownload, onSave, onDelete }: RowProps) {
  const at = timeText(r.at)
  return (
    <tr className={`group/r ${flash ? 'hd-flash' : ''}`}>
      <td className={td}>
        <div className="num text-fg">{at.date}</div>
        <div className="num mt-1 text-[12px] text-fg-3">{at.time}</div>
      </td>
      <td className={td}>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-violet/15 text-violet">{on ? <Eq /> : <AudioWaveform size={20} />}</span>
          <div className="min-w-0 flex-1">
            <EditableName value={r.name} className="text-[13px] font-semibold" onRename={(v) => (renameRec(r.id, v), toast.success('已重命名'))} />
            <div className="mt-1 truncate text-[12px] text-fg-3" title={r.text}>
              {r.text}
            </div>
          </div>
        </div>
      </td>
      <td className={td}>
        {/* 试听中显示播放进度 */}
        <span className="num whitespace-nowrap text-fg-2">
          {active && <span className="text-accent">{dur(t)} / </span>}
          {dur(r.duration)}
        </span>
      </td>
      <td className={td}>
        <div className="flex items-center justify-end gap-1">
          <Op icon={on ? <Pause size={14} /> : <Play size={14} />} label={on ? '暂停' : '试听'} disabled={false} onClick={onListen} />
          <Op icon={<Download size={14} />} label="下载" disabled={false} onClick={onDownload} />
          <Op icon={<WxSave size={14} />} label="保存" disabled={false} onClick={onSave} />
          <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
        </div>
      </td>
    </tr>
  )
}

/** 试听中：音量柱跳动 */
function Eq() {
  return (
    <span aria-hidden className="rec-eq flex h-4 items-center gap-0.5">
      <span className="h-full w-0.5 rounded-full bg-current" />
      <span className="h-full w-0.5 rounded-full bg-current" />
      <span className="h-full w-0.5 rounded-full bg-current" />
      <span className="h-full w-0.5 rounded-full bg-current" />
    </span>
  )
}
