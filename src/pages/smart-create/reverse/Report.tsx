import { useMemo } from 'react'
import { ChevronRight, FileText } from '@/aurora-kit'
import { ReportModal as BreakdownReport } from '@/pages/toolbox/breakdown/Report'
import type { Task } from '@/pages/toolbox/breakdown/store'
import type { VideoSource } from '../element/analyze'

/** 报告缩略骨架：静态示意块（非加载态），暗示报告结构——指标卡 + 段落 + 节奏条 */
const LINES = ['w-full', 'w-11/12', 'w-4/5', 'w-2/3']
const BARS = ['h-2/5', 'h-3/4', 'h-1/2', 'h-5/6', 'h-3/5', 'h-full', 'h-2/5', 'h-4/5', 'h-3/5', 'h-1/3']

/** 拆解报告入口卡片（.ew-report，业务本地可点击卡片）：位于输出设置下方，仅保留报告骨架示意，中央为半透明底的入口文案；点击打开完整报告弹窗，拆解完成前置灰不可点 */
export function ReportCard({ ready, onOpen }: { ready: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      disabled={!ready}
      onClick={onOpen}
      aria-label="查看完整拆解报告"
      className="ew-report group relative block w-full rounded-lg border border-line bg-surface p-3 text-left outline-none transition-[background-color,box-shadow,opacity] duration-200 ease-[var(--ease-ui8)] hover:shadow-[var(--shadow-2)] focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-default disabled:opacity-50 disabled:hover:shadow-none"
    >
      {/* 报告骨架示意 */}
      <div aria-hidden className="rounded-md bg-surface-2 p-3 transition-colors duration-200 group-hover:bg-surface-3 group-disabled:bg-surface-2">
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xs bg-surface p-2">
              <div className="h-1.5 w-2/3 rounded-full bg-line-2" />
              <div className={`mt-1.5 h-2.5 w-1/2 rounded-full ${i === 0 ? 'bg-accent/50' : 'bg-fg-3/40'}`} />
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-1.5">
          {LINES.map((w) => (
            <div key={w} className={`h-1.5 rounded-full bg-line-2 ${w}`} />
          ))}
        </div>
        <div className="mt-3 flex h-8 items-end gap-1">
          {BARS.map((h, i) => (
            <span key={i} className={`flex-1 rounded-t-xs transition-colors duration-200 ${h} ${i === 5 ? 'bg-accent/60 group-hover:bg-accent group-disabled:bg-accent/60' : 'bg-fg-3/25'}`} />
          ))}
        </div>
      </div>

      {/* 入口文案：半透明底条叠在骨架中央 */}
      <span className="pointer-events-none absolute inset-0 grid place-items-center">
        <span className="flex h-8 items-center gap-1 rounded-full bg-black/55 px-3.5 text-[12px] font-medium text-white backdrop-blur-sm transition-colors duration-200 group-hover:bg-black/70 group-disabled:bg-black/55">
          <FileText size={14} className="shrink-0" />
          {ready ? '点击查看完整报告' : '拆解完成后可查看完整报告'}
          {ready && <ChevronRight size={14} className="-mr-1 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />}
        </span>
      </span>
    </button>
  )
}

/** 完整拆解报告弹窗：复用百宝箱 · 爆款拆解的报告弹窗；不传 onReplicate，底部不显示「逆向工坊 / 元素工坊」跳转复刻按钮 */
export function ReportModal({ open, onClose, video }: { open: boolean; onClose: () => void; video: VideoSource | null }) {
  // 拆解时间取首次打开该视频报告的时刻
  const task = useMemo<Task | null>(
    () =>
      video && {
        id: `ew-${video.id}`,
        at: Date.now(),
        status: 'done',
        progress: 100,
        video: { id: video.id, origin: video.from, name: video.name, file: video.file, poster: video.thumb, duration: video.duration },
      },
    [video],
  )
  return <BreakdownReport task={open ? task : null} onClose={onClose} />
}
