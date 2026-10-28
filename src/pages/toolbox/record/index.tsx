import { useState } from 'react'
import { Breadcrumb, ConfirmModal, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { useFoldHistory } from '../hd/fold'
import { dur } from '../hd/store'
import { usePlayer } from './audio'
import { History } from './History'
import { Studio } from './Studio'
import { addRec, removeRec, useRecs, type Rec, type Take } from './store'

const fileName = (r: Rec) => `${r.name}.${r.ext}`

/**
 * 百宝箱 · 在线录音（#/toolbox/record）
 * 布局与历史区展开交互同一键高清 / 消除字幕（useFoldHistory / HistoryPanel）；主工作台高度固定，状态切换不跳动。
 */
export default function RecordPage() {
  const recs = useRecs()
  const fold = useFoldHistory()
  const player = usePlayer()
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const [del, setDel] = useState<Rec | null>(null)

  /** 确认保存：即时插入记录第一行（闪烁提示），工作台回到初始状态 */
  const save = (t: Take) => {
    const r = addRec(t)
    fold.flash([r.id])
    toast.success(`「${r.name}」已保存至录音记录`)
  }

  const toLibrary = (r: Rec) =>
    setSaving({
      kind: 'voice',
      name: r.name,
      desc: r.text,
      file: r.file,
      duration: r.duration,
      format: r.ext.toUpperCase(),
      lang: '中文',
      meta: [
        ['时长', dur(r.duration)],
        ['来源', '百宝箱 · 在线录音'],
      ],
    })

  const down = (r: Rec) => {
    if (!r.file) return toast.warning(`「${r.name}」为演示数据，暂无可下载的录音文件`)
    download(r.file, fileName(r))
    toast.success(`开始下载「${fileName(r)}」`)
  }

  return (
    <div ref={fold.root} className="hd-page flex min-h-screen flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar left={<Breadcrumb path={['百宝箱', '在线录音']} onGo={() => navigate('toolbox')} />} />
      <div className="flex flex-1 flex-col gap-4">
        <Studio player={player} onSave={save} />
        <History
          ref={fold.hist}
          recs={recs}
          player={player}
          height={fold.height}
          fresh={fold.fresh}
          open={fold.open}
          closing={fold.closing}
          onSettled={fold.settle}
          onExpand={fold.expand}
          onCollapse={fold.collapse}
          onDownload={down}
          onSave={toLibrary}
          onDelete={setDel}
        />
      </div>

      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title={`删除录音「${del?.name ?? ''}」？`}
        desc="删除后录音文件将无法恢复，已保存至素材库的内容不受影响。"
        onConfirm={() => {
          if (!del) return
          if (player.id === del.id) player.stop()
          removeRec(del.id)
          toast.success('已删除录音')
        }}
      />
    </div>
  )
}
