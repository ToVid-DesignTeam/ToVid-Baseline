import { useState } from 'react'
import { ActionBtn, Breadcrumb, ConfirmModal, Eye, TopBar, toast } from '@/aurora-kit'
import { beansLeft, spendBeans, useBeans } from '@/app/beans'
import { navigate } from '@/app/router'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { useFoldHistory } from '../hd/fold'
import { VideoPreview } from '../hd/parts'
import { type Clip } from '../hd/store'
import { BoxModal } from './BoxModal'
import { ExampleModal } from './Example'
import { History } from './History'
import { Workbench } from './Workbench'
import { costOf, modeText, removeTask, submit, useTasks, type Item, type Task } from './store'

const outName = (t: Task) => `${t.clip.name.replace(/\.[^.]+$/, '')}_无字幕.mp4`

/**
 * 百宝箱 · 消除字幕（#/toolbox/erase）
 * 布局、动态高度与历史区展开交互同一键高清（useFoldHistory / ClipBench / HistoryPanel）。
 */
export default function ErasePage() {
  const tasks = useTasks()
  const fold = useFoldHistory()
  const balance = beansLeft(useBeans())
  const [items, setItems] = useState<Item[]>([])
  const [framing, setFraming] = useState<Item | null>(null)
  const [example, setExample] = useState(false)
  const [playing, setPlaying] = useState<Clip | null>(null)
  const [preview, setPreview] = useState<Task | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const [del, setDel] = useState<Task | null>(null)

  const run = () => {
    const cost = items.reduce((s, it) => s + costOf(it.clip.duration, it.mode), 0)
    if (!spendBeans(cost)) return void toast.warning('影豆余额不足')
    const ids = submit(items)
    fold.flash(ids)
    toast.success(`已提交 ${ids.length} 个字幕清除任务，消耗 ${cost} 影豆`)
    setItems([])
  }

  const save = (t: Task) =>
    setSaving({
      kind: 'video',
      name: outName(t),
      desc: `消除字幕：${t.clip.name}`,
      src: t.clip.poster,
      file: t.clip.file,
      w: t.clip.w,
      h: t.clip.h,
      duration: t.clip.duration,
      format: 'MP4',
      meta: [
        ['处理模式', modeText(t)],
        ['分辨率', `${t.clip.w}×${t.clip.h}`],
        ['来源', '百宝箱 · 消除字幕'],
      ],
    })

  return (
    <div ref={fold.root} className="hd-page flex min-h-screen flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar
        left={<Breadcrumb path={['百宝箱', '消除字幕']} onGo={() => navigate('toolbox')} />}
        right={
          <ActionBtn icon={<Eye size={16} />} onClick={() => setExample(true)}>
            查看示例
          </ActionBtn>
        }
      />
      <div className="flex flex-1 flex-col gap-4">
        <Workbench items={items} setItems={setItems} balance={balance} onPlay={setPlaying} onFrame={setFraming} onSubmit={run} />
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

      <BoxModal
        item={framing}
        onClose={() => setFraming(null)}
        onConfirm={(id, box) => (setItems((xs) => xs.map((x) => (x.id === id ? { ...x, mode: 'deep', method: 'manual', box } : x))), setFraming(null))}
      />
      <ExampleModal open={example} onClose={() => setExample(false)} />
      <VideoPreview clip={playing} onClose={() => setPlaying(null)} />
      <VideoPreview clip={preview?.clip ?? null} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title={`删除字幕清除记录「${del?.clip.name ?? ''}」？`}
        desc="删除后该条处理记录与去字幕视频将无法恢复，已保存至素材库的内容不受影响。"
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
