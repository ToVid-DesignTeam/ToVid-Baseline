import { useState } from 'react'
import { Breadcrumb, ConfirmModal, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useFoldHistory } from '../hd/fold'
import { History } from './History'
import { ReportModal } from './Report'
import { Workbench } from './Workbench'
import { removeTask, submit, useTasks, type Task, type Video } from './store'

/**
 * 百宝箱 · 爆款拆解（#/toolbox/breakdown）
 * 布局、历史区自适应高度 / 渐隐 / 滚轮展开 / 分页同一键高清、消除字幕（useFoldHistory / HistoryPanel）。
 */
export default function BreakdownPage() {
  const tasks = useTasks()
  const fold = useFoldHistory()
  const [report, setReport] = useState<Task | null>(null)
  const [del, setDel] = useState<Task | null>(null)

  const create = (v: Video) => {
    const id = submit(v)
    fold.flash([id])
    toast.success(`「${v.name}」已创建拆解任务`)
    return id
  }
  // 复刻流程位于万象智作 · 元素工坊
  const replicate = (t: Task) => (setReport(null), navigate('smart-create/element'), toast.info(`已为「${t.video.name}」打开元素工坊复刻`))

  return (
    <div ref={fold.root} className="hd-page flex min-h-screen flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar left={<Breadcrumb path={['百宝箱', '爆款拆解']} onGo={() => navigate('toolbox')} />} />
      <div className="flex flex-1 flex-col gap-4">
        <Workbench tasks={tasks} onSubmit={create} onReport={setReport} />
        <History
          ref={fold.hist}
          tasks={tasks}
          height={fold.height}
          fresh={fold.fresh}
          open={fold.open}
          closing={fold.closing}
          onSettled={fold.settle}
          onExpand={fold.expand}
          onCollapse={fold.collapse}
          onReport={setReport}
          onReplicate={replicate}
          onDelete={setDel}
        />
      </div>
      <ReportModal task={report} onClose={() => setReport(null)} onReplicate={replicate} />
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title={`删除拆解记录「${del?.video.name ?? ''}」？`}
        desc="删除后该条爆款拆解记录与拆解报告将无法恢复。"
        confirm="删除"
        onConfirm={() => {
          if (!del) return
          if (report?.id === del.id) setReport(null)
          removeTask(del.id)
          toast.success('已删除拆解记录')
        }}
      />
    </div>
  )
}
