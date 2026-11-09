import { useState } from 'react'
import { ActionBtn, Breadcrumb, ConfirmModal, Eye, TopBar, toast } from '@/aurora-kit'
import { beansLeft, spendBeans, useBeans } from '@/app/beans'
import { navigate } from '@/app/router'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { useFoldHistory } from '../hd/fold'
import { VideoPreview } from '../hd/parts'
import { type Clip } from '../hd/store'
import { ExampleModal } from './Example'
import { History } from './History'
import { Workbench } from './Workbench'
import { FIXED_COST, MODEL, removeTask, submit, useTasks, type Item, type Task } from './store'

const outName = (t: Task) => `${t.clip.name.replace(/\.[^.]+$/, '')}_配乐.mp4`

/**
 * 百宝箱 · 智能配乐（#/toolbox/music）：为视频匹配并合成 BGM（昆仑天工 Mureka），每个视频可单独填写配乐提示词。
 * 布局、动态高度与历史区展开交互同一键高清（useFoldHistory / ClipBench / HistoryPanel）；每个视频固定消耗影豆，与时长无关。
 */
export default function MusicPage() {
  const tasks = useTasks()
  const fold = useFoldHistory()
  const balance = beansLeft(useBeans())
  const [items, setItems] = useState<Item[]>([])
  const [example, setExample] = useState(false)
  const [playing, setPlaying] = useState<Clip | null>(null)
  const [preview, setPreview] = useState<Task | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const [del, setDel] = useState<Task | null>(null)

  const run = () => {
    const cost = items.length * FIXED_COST
    if (!spendBeans(cost)) return void toast.warning('影豆余额不足')
    const ids = submit(items)
    fold.flash(ids)
    toast.success(`已提交 ${ids.length} 个配乐任务，消耗 ${cost} 影豆`)
    setItems([])
  }

  const save = (t: Task) =>
    setSaving({
      kind: 'video',
      name: outName(t),
      desc: t.prompt ? `智能配乐：${t.prompt}` : `智能配乐：${t.clip.name}`,
      src: t.clip.poster,
      file: t.clip.file,
      w: t.clip.w,
      h: t.clip.h,
      duration: t.clip.duration,
      format: 'MP4',
      meta: [
        ['配乐模型', MODEL],
        ['配乐提示词', t.prompt || '未填写（模型自动匹配）'],
        ['来源', '百宝箱 · 智能配乐'],
      ],
    })

  return (
    <div ref={fold.root} className="hd-page flex min-h-[var(--app-vh)] flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar
        left={<Breadcrumb path={['百宝箱', '智能配乐']} onGo={() => navigate('toolbox')} />}
        right={
          <ActionBtn icon={<Eye size={16} />} onClick={() => setExample(true)}>
            查看示例
          </ActionBtn>
        }
      />
      <div className="flex flex-1 flex-col gap-4">
        <Workbench items={items} setItems={setItems} balance={balance} onPlay={setPlaying} onSubmit={run} />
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
          onDownload={(t) => (download(t.clip.file, outName(t)), toast.success(`开始下载「${outName(t)}」`))}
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
        title="删除配乐记录"
        desc="删除后该条配乐记录与视频将无法恢复，已保存至素材库的内容不受影响。"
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
