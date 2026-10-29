import { useState } from 'react'
import { Breadcrumb, ConfirmModal, TopBar, WxMotionRef, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { useFoldHistory } from '../hd/fold'
import { VideoPreview } from '../hd/parts'
import { type Clip } from '../hd/store'
import { History } from './History'
import { removeTask, useTasks, type Task } from './store'

const motionFileName = (t: Task) => (t.motion.name.endsWith('.mp4') ? t.motion.name : `${t.motion.name}.mp4`)

/**
 * 百宝箱 · 提取动作（#/toolbox/motion）
 * 页面整体布局与「百宝箱 - 一键高清」一致：上方工作区（当前占位）+ 下方历史任务列表（配合 useFoldHistory 自适应高度与分页）。
 */
export default function MotionPage() {
  const tasks = useTasks()
  const fold = useFoldHistory()
  const [preview, setPreview] = useState<Clip | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const [del, setDel] = useState<Task | null>(null)

  const save = (t: Task) =>
    setSaving({
      kind: 'video',
      name: t.motion.name.replace(/\.[^.]+$/, ''),
      desc: `提取自原片「${t.src.name}」的动作参考`,
      src: t.motion.poster,
      file: t.motion.file,
      w: t.motion.w,
      h: t.motion.h,
      duration: t.motion.duration,
      format: 'MP4',
      meta: [
        ['原片', t.src.name],
        ['分辨率', `${t.motion.w}×${t.motion.h}`],
        ['来源', '百宝箱 · 提取动作'],
      ],
    })

  return (
    <div ref={fold.root} className="hd-page flex min-h-screen flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar left={<Breadcrumb path={['百宝箱', '提取动作']} onGo={() => navigate('toolbox')} />} />
      <div className="flex flex-1 flex-col gap-4">
        <WorkbenchPlaceholder />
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
          onPreview={setPreview}
          onDownload={(t) => (download(t.motion.file, motionFileName(t)), toast.success(`开始下载「${motionFileName(t)}」`))}
          onSave={save}
          onGenerate={(t) => toast.info(`已选择动作参考「${t.motion.name}」，生成成片功能即将上线`)}
          onDelete={setDel}
        />
      </div>

      <VideoPreview clip={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title={`删除动作提取记录「${del?.src.name ?? ''}」？`}
        desc="删除后该条提取记录与动作参考视频将无法恢复，已保存至素材库的内容不受影响。"
        confirm="删除"
        onConfirm={() => {
          if (!del) return
          removeTask(del.id)
          toast.success('已删除任务记录')
        }}
      />
    </div>
  )
}

/** 上方工作区占位（高度与一键高清工作台初始态一致，后续补充具体交互） */
function WorkbenchPlaceholder() {
  return (
    <section aria-label="提取动作工作区" className="relative flex shrink-0 flex-col rounded-lg bg-surface p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-line-2 bg-surface-2 py-12 text-center">
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-surface-3 text-success">
          <WxMotionRef size={22} />
        </span>
        <div className="text-[14px] font-semibold text-fg">提取动作工作区</div>
        <div className="text-[12px] text-fg-3">工作区功能占位，后续补充上传视频与提取动作配置</div>
      </div>
    </section>
  )
}
