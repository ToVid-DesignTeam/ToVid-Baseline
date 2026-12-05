import { useEffect, useState, type CSSProperties } from 'react'
import { AssetCard, AssetFolder, Box, Btn, CalendarDays, Clock, ConfirmModal, Download, History, Maximize, Monitor, RectangleHorizontal, Drawer, Eye, MediaCard, MediaDetail, ModalBody, MoreMenu, RotateCcw, Tag, TitleHead, Trash2, WxAnalyze, WxDelete, WxExport, WxOpen, WxRename, toast, type CardAction } from '@/aurora-kit'
import { InlineName } from '@/pages/canvas/Cards'
import qianchuanLogo from './qianchuan.svg'
import { AssetTagDrawer, AssetTagSection, CardTagBar, DataTagBadges, PendingAiTagBadge } from '@/pages/assets/AssetTagDrawer'
import { download, fmtTime, ratioText } from '@/pages/assets/Modals'
import { fmtDur, resOf } from '@/pages/assets/store'
import { useTagState } from '@/pages/profile/tagStore'
import { GlassFolderArt } from '@/pages/assets/GlassFolder'
import { fullTime, relTime } from '@/pages/assets/creator'
import { childrenOf, countVideos, patchWork, purge, restore, sourceOf, trashOf, useWorks, type Work } from './store'

export const SourceTag = ({ w }: { w: Work }) => {
  const s = sourceOf(w.source)
  return <Tag tone={s.tone}>{s.name}</Tag>
}

export const subOf = (w: Work, list: Work[]) => (w.kind === 'folder' ? `${countVideos(list, w.id)} 个视频` : `${resOf(w.w, w.h)} | ${fmtDur(w.duration)}`)

const ico = (I: typeof WxOpen) => <I size={16} className="text-fg-3" />
export type WorkOps = { open: () => void; rename: () => void; download: () => void; remove: () => void; /** 素材分析（仅已关联千川数据的视频）：打开投放罗盘的素材分析抽屉 */ analyze?: () => void }

/** 千川角标：已在投放罗盘中关联千川投放数据的素材；千川品牌标识为多色，置于浅色底上保证辨识度 */
function QianchuanMark() {
  return (
    <span title="已在投放罗盘关联千川数据" className="grid size-6 place-items-center rounded-full bg-white/90 backdrop-blur-sm">
      <img src={qianchuanLogo} alt="已关联千川数据" draggable={false} className="size-3.5" />
    </span>
  )
}

/**
 * 作品卡片缩略图比例（瀑布流，宽 / 高）：按视频原始宽高比，限制在 1:2 – 2:1；缺省为 9:16。与资产卡片规则一致。
 */
export const workRatio = (w: Work) => (w.w && w.h ? Math.min(2, Math.max(0.5, w.w / w.h)) : 9 / 16)
/** 作品卡片非缩略图部分的高度估算（标题行 + 时间规格行；标签另计），供 MasonryGrid extra 使用 */
export const WORK_CARD_EXTRA = 56

/**
 * 作品卡片：与资产库卡片保持一致。
 * - 视频：任务卡片结构（MediaCard bare，缩略图按原始比例），标题前为数据标签 + 来源标签；标题下方左侧为创建时间（悬浮显示完整时间）、右侧为规格；
 *   已打标签最多两行（超出 +N）；悬浮时左上角复选、右上角更多操作；已关联千川数据时缩略图右下角显示千川角标。
 * - 任务文件夹（批量复刻 / 切片裂变 / 批量克隆）：毛玻璃文件夹（主题色取作品来源色，叠放前 3 个视频封面），名称前为来源标签，下方为视频数量。
 */
export function WorkCard({ w, list, selected, selecting, renaming, onSelect, onRenamed, ops }: { w: Work; list: Work[]; selected: boolean; selecting: boolean; renaming: boolean; onSelect: (on: boolean) => void; onRenamed: (v: string | null) => void; ops: WorkOps }) {
  const { spaces } = useTagState()
  const folder = w.kind === 'folder'
  const validTagNames = new Set([...spaces.public.tags.map((t) => t.name), ...spaces.personal.tags.map((t) => t.name)])
  const cardTags = folder ? [] : (w.tags ?? []).filter((t) => validTagNames.has(t))
  const sub = subOf(w, list)
  const actions: CardAction[] = [
    folder ? { label: '打开', icon: ico(WxOpen), group: 'view', onSelect: ops.open } : { label: '预览', icon: ico(Eye), group: 'view', onSelect: ops.open },
    ...(!folder && w.qianchuan && ops.analyze ? [{ label: '素材分析', icon: ico(WxAnalyze), group: 'view', onSelect: ops.analyze }] : []),
    { label: '重命名', icon: ico(WxRename), group: 'edit', onSelect: ops.rename },
    { label: '下载', icon: ico(WxExport), group: 'edit', onSelect: ops.download },
    { label: '删除', icon: <WxDelete size={16} />, danger: true, group: 'danger', onSelect: ops.remove },
  ]

  if (folder) {
    const pics = childrenOf(list, w.id)
      .filter((c) => c.src)
      .slice(0, 3)
    return (
      <AssetCard
        media={<GlassFolderArt color={`var(--${sourceOf(w.source).tone})`} pics={pics} />}
        title={
          renaming ? (
            <InlineName value={w.name} onDone={onRenamed} className="text-center text-[14px] font-semibold" />
          ) : (
            <>
              <h4 className="flex min-w-0 items-center justify-center gap-1.5 text-[14px] leading-5 font-semibold tracking-[-0.01em]">
                <span className="flex shrink-0">
                  <SourceTag w={w} />
                </span>
                <span className="truncate">{w.name}</span>
              </h4>
              <p className="num mt-0.5 truncate text-[12px] text-fg-3">{sub}</p>
            </>
          )
        }
        moreTitle={w.name}
        actions={actions}
        selected={selected}
        selecting={selecting}
        onSelect={onSelect}
        onOpen={renaming ? undefined : ops.open}
        // 与资产库文件夹一致：缩略区 5:4，毛玻璃文件夹不显得扁
        ratio="5 / 4"
      />
    )
  }

  return (
    // 缩略区比例按视频原始尺寸覆盖任务卡片默认的 16:9（宽度不变，高度自适应）
    <div className={`group/c relative min-w-0 rounded-xl transition-colors [&>article>div:first-child]:aspect-[var(--ar)] ${selected ? 'bg-accent-soft' : ''}`} style={{ '--ar': workRatio(w) } as CSSProperties}>
      <MediaCard
        bare
        media={
          <>
            {w.src && <img src={w.src} alt={w.name} loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]" />}
            {w.qianchuan && (
              <span className="absolute right-2 bottom-2">
                <QianchuanMark />
              </span>
            )}
            <PendingAiTagBadge taskKey={`work:${w.id}`} shifted={selected || selecting} />
          </>
        }
        title={
          <>
            {renaming ? (
              <InlineName value={w.name} onDone={onRenamed} className="text-[14px] font-semibold" />
            ) : (
              <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold">
                <DataTagBadges name={w.name} />
                <span className="flex shrink-0">
                  <SourceTag w={w} />
                </span>
                <span className="truncate">{w.name}</span>
              </span>
            )}
            {/* 标题下方一行：左侧创建时间（悬浮显示完整时间），右侧规格 */}
            <p className="mt-0.5 truncate text-[12px] text-fg-3">
              <span className="flex min-w-0 items-center justify-between gap-3">
                <span title={`创建于 ${fullTime(w.createdAt)}`} className="num shrink-0">
                  {relTime(w.createdAt)}
                </span>
                <span className="num min-w-0 truncate">{sub}</span>
              </span>
            </p>
            {/* 已打标签：最多两行，超出时末尾显示 +N，悬停查看全部 */}
            {cardTags.length > 0 && <CardTagBar tags={cardTags} rows={2} align="start" />}
          </>
        }
        moreTitle={w.name}
        onOpen={renaming ? undefined : selecting ? () => onSelect(!selected) : ops.open}
      />
      {/* 悬浮控件与资产卡片一致：复选自左滑入、更多操作自右滑入 */}
      <span
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-1 left-1 z-[1] grid size-7 place-items-center rounded-xs bg-surface-2 [transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${selected || selecting ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100'}`}
      >
        <Box on={selected} onClick={() => onSelect(!selected)} />
      </span>
      <div className="absolute top-1 right-1 z-[1]">
        <MoreMenu place="left" title={w.name} actions={actions} width={168} />
      </div>
    </div>
  )
}

/** 作品来源主题色 → 图标文字色 */
const TONE_TEXT = { accent: 'text-accent', pink: 'text-pink', warning: 'text-warning', violet: 'text-violet', blue: 'text-blue' } as const

/** 视频详情：规范组件多媒体详情弹窗 MediaDetail —— 来源卡片（创作模块）+ 分辨率 / 时长指标；主操作为下载 */
export function WorkDetail({ w, onClose }: { w: Work | null; onClose: () => void }) {
  const list = useWorks()
  const [last, setLast] = useState(w)
  const [tagging, setTagging] = useState(false)
  useEffect(() => void (w && setLast(w)), [w])
  useEffect(() => {
    if (!w) setTagging(false)
  }, [w])
  const raw = w ?? last
  const it = raw ? (list.find((x) => x.id === raw.id) ?? raw) : null
  if (!it) return null
  const folder = it.parent ? list.find((x) => x.id === it.parent) : undefined
  const src = sourceOf(it.source)
  const big = it.src?.replace('w=360&h=640', 'w=900&h=1600').replace('w=640&h=360', 'w=1600&h=900')
  const edited = it.updatedAt && it.updatedAt !== it.createdAt
  return (
    <>
    <MediaDetail
      open={!!w}
      onClose={onClose}
      label={it.name}
      media={<img key={it.id} src={big} alt={it.name} className="anim-fade-up size-full object-contain" />}
      title={it.name}
      meta={[{ icon: CalendarDays, text: `创建于 ${fmtTime(it.createdAt)}` }, edited && { icon: History, text: `更新于 ${fmtTime(it.updatedAt!)}` }]}
      source={{ icon: <src.icon size={20} className={TONE_TEXT[src.tone]} />, name: src.name, sub: folder ? `任务 · ${folder.name}` : '创作来源' }}
      stats={[
        { icon: Monitor, label: '清晰度', value: resOf(it.w, it.h) },
        { icon: Maximize, label: '分辨率', value: `${it.w}×${it.h}` },
        { icon: Clock, label: '时长', value: fmtDur(it.duration) },
        { icon: RectangleHorizontal, label: '宽高比例', value: ratioText(it.w, it.h) },
      ]}
      tags={['视频', src.name]}
      descLabel="标签"
      desc={
        <AssetTagSection
          taskKey={`work:${it.id}`}
          value={it.tags}
          onChange={(tags) => patchWork(it.id, { tags })}
          onOpenDrawer={() => setTagging(true)}
          bare
        />
      }
      primary={
        <Btn disabled={!it.src} onClick={() => it.src && download(it.src, it.name)}>
          <Download size={16} />
          下载
        </Btn>
      }
    />
    <AssetTagDrawer
      open={tagging}
      value={it.tags ?? []}
      onChange={(tags) => patchWork(it.id, { tags })}
      title={it.name}
      enableAi
      subject={{
        kind: 'work',
        id: it.id,
        name: it.name,
        mediaKind: 'video',
        src: it.src,
        w: it.w,
        h: it.h,
        duration: it.duration,
        format: 'MP4',
        sourceName: `我的作品 · ${src.name}`,
        sourceSub: folder ? `任务文件夹 · ${folder.name}` : '一级作品列表',
        createdAt: it.createdAt,
        updatedAt: it.updatedAt,
        badges: ['视频', src.name, ...(it.qianchuan ? ['已关联千川数据'] : [])],
        existingTags: it.tags ?? [],
      }}
      onClose={() => setTagging(false)}
      onCloseParent={onClose}
    />
    </>
  )
}

/** 回收站 */
export function WorksTrash({ open, onClose }: { open: boolean; onClose: () => void }) {
  const list = useWorks()
  const trash = trashOf(list)
  const [purging, setPurging] = useState<Work[] | null>(null)
  return (
    <>
      <Drawer open={open} onClose={onClose} side="right" label="回收站">
        <TitleHead
          title="回收站 · 我的作品"
          right={
            trash.length > 0 && (
              <Btn v="ghost" s="sm" className="text-danger" onClick={() => setPurging(trash)}>
                清空
              </Btn>
            )
          }
        />
        <ModalBody>
          {trash.length ? (
            <ul className="space-y-1.5">
              {trash.map((w) => (
                <li key={w.id} className="flex items-center gap-3 rounded-md bg-surface-2 p-2 pr-2.5">
                  <span className="grid size-10 shrink-0 place-items-center">{w.kind === 'folder' ? <AssetFolder kind="material" className="h-7" /> : <img src={w.src} alt="" draggable={false} className="size-10 rounded-sm object-cover" />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] text-fg">{w.name}</div>
                    <div className="num mt-0.5 truncate text-[12px] text-fg-3">
                      {sourceOf(w.source).name} · 删除于 {fmtTime(w.deletedAt!)}
                    </div>
                  </div>
                  <Btn v="ghost" s="sm" onClick={() => (restore(w.id), toast.success(`已恢复「${w.name}」`))}>
                    <RotateCcw size={16} />
                    恢复
                  </Btn>
                  <button onClick={() => setPurging([w])} aria-label="彻底删除" title="彻底删除" className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-danger/10 hover:text-danger">
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid h-48 place-items-center text-[13px] text-fg-3">回收站是空的</div>
          )}
        </ModalBody>
      </Drawer>
      <ConfirmModal
        open={!!purging}
        onClose={() => setPurging(null)}
        title={purging && purging.length > 1 ? '清空回收站？' : '彻底删除？'}
        desc={purging && purging.length > 1 ? `回收站中的 ${purging.length} 项将被彻底删除，此操作无法撤销。` : `「${purging?.[0]?.name ?? ''}」将被彻底删除，此操作无法撤销。`}
        confirm="彻底删除"
        onConfirm={() => {
          purge(purging!.map((w) => w.id))
          toast.success(purging!.length > 1 ? '已清空回收站' : '已彻底删除')
        }}
      />
    </>
  )
}
