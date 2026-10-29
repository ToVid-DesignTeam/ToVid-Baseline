import { useLayoutEffect, useState } from 'react'
import { Breadcrumb, ConfirmModal, TopBar, toast } from '@/aurora-kit'
import { spendBeans } from '@/app/beans'
import { navigate } from '@/app/router'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import CreateHumanModal from '@/pages/assets/CreateHumanModal'
import { download } from '@/pages/assets/Modals'
import { type Sources } from '@/pages/smart-create/element/ElementPanel'
import { UploadImageModal } from '@/pages/smart-create/element/WorkshopModals'
import { type Material } from '@/pages/smart-create/element/workshopData'
import { useFoldHistory } from '../hd/fold'
import { VideoPreview } from '../hd/parts'
import { type Clip } from '../hd/store'
import { History } from './History'
import { Workbench } from './Workbench'
import { costOf, removeTask, submit, useTasks, type ReplicateClip, type Task } from './store'

const motionFileName = (t: Task) => (t.motion.name.endsWith('.mp4') ? t.motion.name : `${t.motion.name}.mp4`)

/**
 * 百宝箱 · 提取动作（#/toolbox/motion）
 * 页面整体布局与「百宝箱 - 一键高清」一致：上方工作区 + 下方历史任务列表（支持展开动作复刻子级工作区）。
 */
export default function MotionPage() {
  const tasks = useTasks()
  const fold = useFoldHistory()
  const [preview, setPreview] = useState<Clip | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const [del, setDel] = useState<Task | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [srcModal, setSrcModal] = useState<{ kind: 'pickImage' | 'uploadImage' | 'pickHuman' | 'createHuman'; cb: (m: Material) => void } | null>(null)

  // 在折叠态点击「动作复刻」展开子级行时，自动展开历史区以避免子级内容被折叠遮罩裁切
  useLayoutEffect(() => {
    if (expandedId && !fold.open) fold.expand()
  }, [expandedId, fold])

  const sources: Sources = {
    pickImage: (cb) => setSrcModal({ kind: 'pickImage', cb }),
    uploadImage: (cb) => setSrcModal({ kind: 'uploadImage', cb }),
    pickHuman: (cb) => setSrcModal({ kind: 'pickHuman', cb }),
    createHuman: (cb) => setSrcModal({ kind: 'createHuman', cb }),
  }
  const doneSource = (m: Material) => (srcModal?.cb(m), setSrcModal(null))

  const handleSubmit = (clip: Clip, range?: [number, number]) => {
    const sec = range ? Math.max(2, Math.min(30, Math.round(range[1] - range[0]))) : clip.duration
    const cost = costOf(sec)
    if (!spendBeans(cost)) return void toast.warning('影豆余额不足')
    const id = submit(clip, range)
    fold.flash([id])
    toast.success(`已创建动作提取任务，消耗 ${cost} 影豆`)
  }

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

  const saveRepClip = (t: Task, c: ReplicateClip) =>
    setSaving({
      kind: 'video',
      name: `${t.src.name.replace(/\.[^.]+$/, '')}_${c.label}`,
      desc: c.promptSnap || `动作复刻自「${t.motion.name}」`,
      src: c.cover,
      file: c.src,
      w: 720,
      h: 1280,
      duration: c.duration,
      format: 'MP4',
      meta: [
        ['动作参考', t.motion.name],
        ['时长', `${c.duration}s`],
        ['来源', '百宝箱 · 动作复刻'],
      ],
    })

  return (
    <div ref={fold.root} className="hd-page flex min-h-screen flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar left={<Breadcrumb path={['百宝箱', '提取动作']} onGo={() => navigate('toolbox')} />} />
      <div className="flex flex-1 flex-col gap-4">
        <Workbench onPlay={setPreview} onSubmit={handleSubmit} />
        <History
          ref={fold.hist}
          tasks={tasks}
          height={fold.height}
          fresh={fold.fresh}
          open={fold.open}
          closing={fold.closing}
          onSettled={fold.settle}
          onExpand={fold.expand}
          onCollapse={() => {
            setExpandedId(null)
            fold.collapse()
          }}
          expandedId={expandedId}
          onToggleReplicate={(id) => setExpandedId((cur) => (cur === id ? null : id))}
          sources={sources}
          onPreview={setPreview}
          onDownload={(t) => (download(t.motion.file, motionFileName(t)), toast.success(`开始下载「${motionFileName(t)}」`))}
          onSave={save}
          onSaveRepClip={saveRepClip}
          onDelete={setDel}
        />
      </div>

      <VideoPreview clip={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <MaterialPickerModal open={srcModal?.kind === 'pickImage'} onClose={() => setSrcModal(null)} kind="image" title="从素材库选择图片" onPick={([a]) => a && doneSource({ name: a.name, thumb: a.src })} />
      <MaterialPickerModal open={srcModal?.kind === 'pickHuman'} onClose={() => setSrcModal(null)} kind="human" root="human" title="选择数字人" onPick={([a]) => a && doneSource({ name: a.name, thumb: a.src })} />
      <UploadImageModal open={srcModal?.kind === 'uploadImage'} onClose={() => setSrcModal(null)} onConfirm={doneSource} />
      <CreateHumanModal open={srcModal?.kind === 'createHuman'} onClose={() => setSrcModal(null)} context="保存后将直接用于当前任务，任务进度不受影响" onCreated={(a) => doneSource({ name: a.name, thumb: a.src })} />
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title="删除动作提取记录"
        desc="删除后该条提取记录与动作参考视频将无法恢复，已保存至素材库的内容不受影响。"
        confirm="删除"
        onConfirm={() => {
          if (!del) return
          if (expandedId === del.id) setExpandedId(null)
          removeTask(del.id)
          toast.success('已删除任务记录')
        }}
      />
    </div>
  )
}
