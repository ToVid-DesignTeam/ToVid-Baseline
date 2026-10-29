import { useState } from 'react'
import { ActionBtn, Breadcrumb, ConfirmModal, Eye, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { ExampleModal } from './Example'
import { History } from './History'
import { useFoldHistory } from './fold'
import { VideoPreview } from './parts'
import { Workbench } from './Workbench'
import { costOf, outSize, removeTask, submit, useTasks, type Clip, type Task } from './store'

const hdName = (t: Task) => `${t.clip.name.replace(/\.[^.]+$/, '')}_${t.res}.mp4`

/** 百宝箱 · 一键高清（#/toolbox/hd）：页面布局与历史区折叠逻辑见 useFoldHistory */
export default function HdPage() {
  const tasks = useTasks()
  const fold = useFoldHistory()
  const [clips, setClips] = useState<Clip[]>([])
  const [example, setExample] = useState(false)
  const [playing, setPlaying] = useState<Clip | null>(null)
  const [preview, setPreview] = useState<Task | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const [del, setDel] = useState<Task | null>(null)

  const run = () => {
    const cost = clips.reduce((s, c) => s + costOf(c), 0)
    const ids = submit(clips)
    fold.flash(ids)
    toast.success(`已提交 ${ids.length} 个高清任务，消耗 ${cost} 影豆`)
    setClips([])
  }

  const save = (t: Task) => {
    const o = outSize(t.clip.w, t.clip.h, t.res)
    setSaving({
      kind: 'video',
      name: hdName(t),
      desc: `一键高清：${t.clip.name}`,
      src: t.clip.poster,
      file: t.clip.file,
      w: o.w,
      h: o.h,
      duration: t.clip.duration,
      format: 'MP4',
      meta: [
        ['清晰度', `${t.res} · ${o.w}×${o.h}`],
        ['帧率', `${t.clip.fps}fps`],
        ['来源', '百宝箱 · 一键高清'],
      ],
    })
  }

  return (
    <div ref={fold.root} className="hd-page flex min-h-screen flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar
        left={<Breadcrumb path={['百宝箱', '一键高清']} onGo={() => navigate('toolbox')} />}
        right={
          <ActionBtn icon={<Eye size={16} />} onClick={() => setExample(true)}>
            查看示例
          </ActionBtn>
        }
      />
      <div className="flex flex-1 flex-col gap-4">
        <Workbench clips={clips} setClips={setClips} onPlay={setPlaying} onSubmit={run} />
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
          onDownload={(t) => (download(t.clip.file, hdName(t)), toast.success(`开始下载「${hdName(t)}」`))}
          onSave={save}
          onDelete={setDel}
        />
      </div>

      <ExampleModal open={example} onClose={() => setExample(false)} />
      <VideoPreview clip={playing} onClose={() => setPlaying(null)} />
      <VideoPreview clip={preview?.clip ?? null} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title={`删除高清记录「${del?.clip.name ?? ''}」？`}
        desc="删除后该条高清处理记录与视频将无法恢复，已保存至素材库的内容不受影响。"
        confirm="删除"
        onConfirm={() => {
          if (!del) return
          removeTask(del.id)
          toast.success('已删除处理记录')
        }}
      />
    </div>
  )
}
