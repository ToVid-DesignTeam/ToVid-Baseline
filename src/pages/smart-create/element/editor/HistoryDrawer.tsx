import { useState } from 'react'
import { AssetCard, AssetThumb, Download, Drawer, Loader2, MediaBlank, ModalBody, Save, Tag, TitleHead, WxHistory, toast, type CardAction } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { fmtDur, resOf } from '@/pages/assets/store'
import { ClipPreviewModal, type PreviewTarget } from '../WorkshopModals'
import { fmtClock } from './model'

/** 一次合成的成片记录：src 为成片播放地址，cover 为首帧封面 */
export type Render = { id: string; no: number; createdAt: number; duration: number; w: number; h: number; cover?: string; src?: string; clips: number }

const pad = (n: number) => String(n).padStart(2, '0')
export const renderName = (r: Render) => `成片 #${pad(r.no)}`
const fmtTime = (ts: number) => {
  const d = new Date(ts)
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  return d.toDateString() === new Date().toDateString() ? `今天 ${hm}` : `${d.getMonth() + 1}-${d.getDate()} ${hm}`
}

/**
 * 历史成片（右侧抽屉）：本任务每次「合成成片」的结果，新的在前；合成中显示占位卡片。
 * 卡片与素材库视频卡片一致（AssetCard：4:3 缩略区内原比例缩略图 + 播放标记，名称 / 「分辨率 | 时长」两行居中），一行两列；
 * 点击卡片预览，悬浮时右上角出现更多操作（下载 / 保存），右键同样可打开。
 */
export function HistoryDrawer({ open, onClose, list, composing, task }: { open: boolean; onClose: () => void; list: Render[]; composing: boolean; task: string }) {
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const meta = (r: Render): [string, string][] => [
    ['分辨率', `${r.w} × ${r.h}`],
    ['时长', fmtClock(r.duration)],
    ['合成时间', fmtTime(r.createdAt)],
  ]
  const ops = {
    preview: (r: Render) => setPreview({ title: `${task} · ${renderName(r)}`, src: r.src, cover: r.cover, meta: meta(r) }),
    download: (r: Render) => (r.src ? download(r.src, `${task} · ${renderName(r)}`) : toast.warning('该成片暂无可下载的文件')),
    save: (r: Render) => setSaving({ kind: 'video', file: r.src, src: r.cover, w: r.w, h: r.h, duration: r.duration, format: 'MP4', name: `${task} · ${renderName(r)}`, meta: meta(r) }),
  }
  return (
    <>
      <Drawer open={open} onClose={onClose} side="right" label="历史成片">
        <TitleHead title="历史成片" right={list.length > 0 && <span className="num text-[12px] text-fg-3">共 {list.length} 个</span>} />
        <ModalBody>
          {list.length || composing ? (
            <ul className="grid grid-cols-2 gap-2">
              {composing && (
                // 合成中占位：与 AssetCard 同结构（8px 内边距 + 4:3 缩略区 + 两行居中文字）
                <li role="status" aria-label="成片合成中" className="min-w-0 p-2">
                  <div className="skeleton flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-md text-[12px] text-fg-3">
                    <Loader2 size={16} className="animate-spin" />
                    合成中…
                  </div>
                  <div className="mt-2.5 flex flex-col items-center px-1">
                    <div className="skeleton h-4 w-20 rounded-xs" />
                    <div className="skeleton mt-1 h-3.5 w-24 rounded-xs" />
                  </div>
                </li>
              )}
              {list.map((r, i) => (
                <li key={r.id} className="min-w-0">
                  <RenderCard r={r} latest={i === 0} onPreview={() => ops.preview(r)} onDownload={() => ops.download(r)} onSave={() => ops.save(r)} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid h-64 place-items-center text-center">
              <div>
                <WxHistory size={32} className="mx-auto text-fg-3" />
                <p className="mt-3 text-[13px] text-fg-2">还没有合成过成片</p>
                <p className="mt-1 text-[12px] text-fg-3">确认剪辑效果后点击「合成成片」，结果会保存在这里</p>
              </div>
            </div>
          )}
        </ModalBody>
      </Drawer>
      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
    </>
  )
}

function RenderCard({ r, latest, onPreview, onDownload, onSave }: { r: Render; latest: boolean; onPreview: () => void; onDownload: () => void; onSave: () => void }) {
  // 预览由点击卡片承担，更多菜单仅保留下载 / 保存
  const actions: CardAction[] = [
    { label: '下载', icon: <Download size={16} className="text-fg-3" />, onSelect: onDownload },
    { label: '保存', icon: <Save size={16} className="text-fg-3" />, onSelect: onSave },
  ]
  const media = r.cover || r.src ? <AssetThumb src={r.cover} videoSrc={r.cover ? undefined : r.src} alt={renderName(r)} ratio={r.w / r.h} video /> : <MediaBlank size={32} />
  return (
    <AssetCard
      media={media}
      title={renderName(r)}
      badge={latest ? <Tag tone="accent">最新</Tag> : undefined}
      sub={`${resOf(r.w, r.h)} | ${fmtDur(r.duration)}`}
      moreTitle={renderName(r)}
      actions={actions}
      onOpen={onPreview}
    />
  )
}
