import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { AssetCard, AssetFolder, Box, Btn, Building2, CircleAlert, MediaCard, MoreMenu, Move, Tag, AssetGlyph, AssetThumb, AssetWave, AudioWaveform, Download, Eye, ProgressRing, RefreshCw, RotateCcw, Sparkles, WxAiImage, WxCancel, WxCopy, WxCut, WxDelete, WxEdit, WxMove, WxOpen, WxPaste, WxRename, toast, type CardAction } from '@/aurora-kit'
import { InlineName } from '@/pages/canvas/Cards'
import { useValidTagNames } from '@/pages/profile/tagStore'
import { CardTagBar, PendingAiTagBadge } from './AssetTagDrawer'
import { CreatorLine } from './creator'
import { startAssetDrag, useAssetDragState } from './drag'
import GlassFolder from './GlassFolder'
import { KIND_NAME, cancelAiImage, countFiles, derivedOf, fmtDur, resOf, retryAiImage, rootOf, type Asset } from './store'

/** 副标题：按类型展示对应参数 */
export function subOf(a: Asset, items: Asset[]): string {
  switch (a.kind) {
    case 'folder':
      return `${countFiles(items, a)} ${rootOf(a.root).unit}`
    case 'video':
      return `${resOf(a.w, a.h)} | ${fmtDur(a.duration)}`
    case 'image':
      return a.gen ? `${a.w}×${a.h} | ${a.gen.failed ? '生成失败' : '生成中'}` : `${a.w}×${a.h} | ${a.format}`
    case 'audio':
      return `${a.format} | ${fmtDur(a.duration)}`
    case 'voice':
      return [a.style, a.lang].filter(Boolean).join(' | ')
    case 'human':
      return `${a.lang} | ${a.style}`
    case 'product':
      return `${a.category?.[1] ?? '未分类'} | ${a.photos?.length ?? a.pics ?? 1} 张图`
  }
}

/**
 * 资产卡片缩略图比例（瀑布流，宽 / 高）：按资产原始宽高比，限制在 1:2 – 2:1，避免极端长图 / 宽图；
 * 无宽高信息的素材（音频、音色等）为 4:3。
 */
export const cardRatio = (a: Asset) => (a.w && a.h ? Math.min(2, Math.max(0.5, a.w / a.h)) : 4 / 3)
/** 资产卡片非缩略图部分的高度估算（标题行 + 创建信息行；素材标签另计），供 MasonryGrid extra 使用 */
export const ASSET_CARD_EXTRA = 56

/** 缩略区内容：文件夹图标 / 原比例缩略图 / 音频音色图形 */
export function mediaOf(a: Asset): ReactNode {
  const ratio = a.w && a.h ? a.w / a.h : 1
  switch (a.kind) {
    case 'folder':
      return <AssetFolder kind={a.root} />
    case 'video':
      return <AssetThumb src={a.src} videoSrc={a.src ? undefined : a.file} alt={a.name} ratio={ratio} video />
    case 'image':
      if (a.gen) return <GenThumb a={a} ratio={ratio} />
      return <AssetThumb src={a.src} alt={a.name} ratio={ratio} />
    case 'human':
    case 'product':
      return <AssetThumb src={a.src} alt={a.name} ratio={ratio} />
    case 'audio':
      return (
        <AssetGlyph tone="accent">
          <AssetWave values={a.wave ?? []} />
        </AssetGlyph>
      )
    case 'voice':
      return (
        <AssetGlyph tone="violet" shape="circle">
          <AudioWaveform size={40} />
        </AssetGlyph>
      )
  }
}

const ico = (I: typeof WxOpen) => <I size={16} className="text-fg-3" />

/** 卡片操作：paste 仅在剪贴板可粘贴时传入；download 仅素材库文件；derive 仅数字人；regen 数字人 / 素材库图片 */
export type ItemOps = { open: () => void; edit: () => void; move: () => void; /** 迁移到企业空间（个人空间且已加入企业时提供） */ migrate?: () => void; copy: () => void; cut: () => void; paste?: () => void; download?: () => void; derive?: () => void; regen?: () => void; /** 无删除权限时不传（企业创作者不能删除他人内容） */ remove?: () => void }
export type ItemDrag = { count: number; dimmed: boolean; canDrop: (dragId: string) => boolean; onDropIn: (dragId: string) => void }

/** 标题前状态标签：系统文件夹「置顶」· 视频「已拆解」（accent）· 数字人「N衍生」（数字人主题色 blue） */
function badgeOf(a: Asset, items: Asset[]) {
  if (a.locked) return <Tag>置顶</Tag>
  if (a.kind === 'video' && a.analyzed) return <Tag tone="accent">已拆解</Tag>
  const n = a.kind === 'human' ? derivedOf(items, a.id).length : 0
  if (n) return <Tag tone="blue">{n}衍生</Tag>
  return undefined
}

export default function AssetItem({ a, items, selected, selecting, renaming, onSelect, onRenamed, ops, drag, view = 'asset' }: { a: Asset; items: Asset[]; selected: boolean; selecting: boolean; renaming: boolean; onSelect: (on: boolean) => void; onRenamed: (name: string | null) => void; ops: ItemOps; drag?: ItemDrag; view?: 'asset' | 'task' }) {
  const dragState = useAssetDragState()
  // 当前空间可用的标签（个人空间只有个人标签）
  const validTagNames = useValidTagNames()
  if (a.gen) return <GenCard a={a} items={items} />
  const folder = a.kind === 'folder'
  // 用户已打的标签（商品库 / 数字人 / 素材库通用；资产库不展示数据标签，数据标签仅用于作品库）
  const cardTags = folder ? [] : (a.tags ?? []).filter((t) => validTagNames.has(t))
  const badge = badgeOf(a, items)
  const sub = subOf(a, items)
  // 菜单分四组，组间以横向分割线分隔：查看 / 剪贴与移动 / 编辑（数字人：形象衍生、重新生成）与下载 / 删除
  // 系统文件夹（爆点切片）：只保留打开 / 复制 / 粘贴到此文件夹，不可剪切、移动、重命名、删除
  const lock = !!a.locked
  const regen: CardAction[] = ops.regen ? [{ label: '重新生成', icon: ico(RefreshCw), group: 'edit', onSelect: ops.regen }] : []
  // 素材库图片：「重新生成」位于「编辑」上方；数字人保持在「形象衍生」之后
  const image = a.kind === 'image'
  const all: CardAction[] = [
    folder ? { label: '打开', icon: ico(WxOpen), group: 'view', onSelect: ops.open } : { label: `查看${KIND_NAME[a.kind]}`, icon: ico(Eye), group: 'view', onSelect: ops.open },
    { label: '复制', icon: ico(WxCopy), group: 'clip', onSelect: ops.copy },
    { label: '剪切', icon: ico(WxCut), group: 'clip', onSelect: ops.cut },
    ...(ops.paste ? [{ label: folder ? '粘贴到此文件夹' : '粘贴', icon: ico(WxPaste), group: 'clip', onSelect: ops.paste }] : []),
    { label: '移动', icon: ico(WxMove), group: 'clip', onSelect: ops.move },
    ...(ops.migrate ? [{ label: '迁移到企业空间', icon: ico(Building2), group: 'clip', onSelect: ops.migrate }] : []),
    ...(image ? regen : []),
    // 文件夹保留「重命名」（行内）；文件为「编辑」
    folder ? { label: '重命名', icon: ico(WxRename), group: 'edit', onSelect: ops.edit } : { label: '编辑', icon: ico(WxEdit), group: 'edit', onSelect: ops.edit },
    ...(ops.derive ? [{ label: '形象衍生', icon: ico(Sparkles), group: 'edit', onSelect: ops.derive }] : []),
    ...(image ? [] : regen),
    ...(ops.download ? [{ label: `下载${KIND_NAME[a.kind]}`, icon: ico(Download), group: 'edit', onSelect: ops.download }] : []),
    ...(ops.remove ? [{ label: '删除', icon: <WxDelete size={16} />, danger: true, group: 'danger', onSelect: ops.remove }] : []),
  ]
  const actions = lock ? all.filter((x) => x.group === 'view' || x.label === '复制' || x.label === '粘贴到此文件夹') : all
  const pendingTagBadge = !folder && <PendingAiTagBadge taskKey={`asset:${a.id}`} shifted={selected || selecting} />
  if (view === 'task' && !folder) {
    const draggable = !!drag && !renaming && !lock
    const dragging = dragState.id === a.id
    const thumb = a.kind === 'video' ? (
      <div className="grid size-full place-items-center">
        <AssetThumb src={a.src} videoSrc={a.src ? undefined : a.file} alt={a.name} ratio={cardRatio(a)} area={cardRatio(a)} video />
      </div>
    ) : a.src ? (
      <img src={a.src} alt={a.name} loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]" />
    ) : (
      <div className="grid size-full place-items-center">{mediaOf(a)}</div>
    )
    const media = (
      <div className={`relative size-full ${draggable ? 'cursor-grab' : ''}`}>
        {thumb}
        {pendingTagBadge}
        {/* 可拖拽提示：悬浮卡片时出现在缩略图左下角；拖拽进行中隐藏 */}
        {draggable && (
          <span className={`pointer-events-none absolute bottom-2 left-2 flex h-6 items-center gap-1 rounded-full bg-[var(--glass)] px-2 text-[11px] font-medium text-fg shadow-[var(--shadow-1)] backdrop-blur-md transition-[opacity,translate] duration-300 ease-[var(--ease-ui8)] ${dragState.id ? 'opacity-0' : 'translate-y-1 opacity-0 group-hover/c:translate-y-0 group-hover/c:opacity-100'}`}>
            <Move size={16} />
            拖动到文件夹
          </span>
        )}
      </div>
    )
    return (
      // 将 bare 卡片的外扩与内边距移到本实例外壳，避免选中背景和实际卡片边界错位。
      <div
        onPointerDown={draggable ? (e) => startAssetDrag(e, a, drag?.count ?? 1) : undefined}
        onDragStart={(e) => e.preventDefault()}
        className={`group/c relative -m-2 min-w-0 p-2 transition-[background-color,box-shadow,opacity,scale] duration-300 ease-[var(--ease-ui8)] [&>article]:!m-0 [&>article]:!p-0 [&>article]:hover:!bg-transparent [&>article>div:first-child]:aspect-[var(--ar)] ${
          selected
            ? 'rounded-lg bg-surface shadow-[var(--shadow-card)]'
            : 'rounded-xl hover:bg-surface/80'
        } ${dragging ? 'scale-[0.97] opacity-40' : drag?.dimmed ? 'opacity-40' : ''}`}
        style={{ '--ar': cardRatio(a) } as CSSProperties}
      >
        <MediaCard
          bare
          media={media}
          title={
            <>
              {renaming ? (
                <InlineName value={a.name} onDone={onRenamed} className="text-[14px] font-semibold" />
              ) : (
                <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold">
                  {badge && <span className="flex shrink-0">{badge}</span>}
                  <span className="truncate">{a.name}</span>
                </span>
              )}
              {/* 标题下方一行：左侧创建信息（企业空间：创建者 + 时间；个人空间：仅时间），右侧规格 */}
              <p className="mt-0.5 truncate text-[12px] text-fg-3">
                <span className="flex min-w-0 items-center justify-between gap-3">
                  <CreatorLine a={a} />
                  <span className="min-w-0 truncate">{sub}</span>
                </span>
              </p>
              {/* 用户已打的标签：最多两行，超出时末尾显示 +N，悬停查看全部 */}
              {cardTags.length > 0 && <CardTagBar tags={cardTags} rows={2} align="start" />}
            </>
          }
          moreTitle={a.name}
          onOpen={renaming ? undefined : selecting ? () => onSelect(!selected) : ops.open}
        />
        {/* 悬浮控件距卡片外缘 12px；复选自左滑入、更多操作自右滑入 */}
        <span
          data-no-drag
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-3 left-3 z-[1] grid size-7 place-items-center rounded-xs bg-surface-2 [transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${selected || selecting ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100'}`}
        >
          <Box on={selected} onClick={() => onSelect(!selected)} />
        </span>
        <div data-no-drag className="absolute top-3 right-3 z-[1]">
          <MoreMenu place="left" title={a.name} actions={actions} width={168} />
        </div>
      </div>
    )
  }
  return (
    <AssetCard
      media={
        <>
          {folder ? <GlassFolder a={a} items={items} /> : mediaOf(a)}
          {pendingTagBadge}
        </>
      }
      title={
        renaming ? (
          <InlineName value={a.name} onDone={onRenamed} className="text-center text-[14px] font-semibold" />
        ) : (
          <>
            <h4 className="flex min-w-0 items-center justify-center gap-1.5 text-[14px] leading-5 font-semibold tracking-[-0.01em]">
              {badge && <span className="flex shrink-0">{badge}</span>}
              <span className="truncate">{a.name}</span>
            </h4>
            {sub && <p className="num mt-0.5 truncate text-[12px] text-fg-3">{sub}</p>}
            {cardTags.length > 0 && <CardTagBar tags={cardTags} />}
          </>
        )
      }
      moreTitle={a.name}
      actions={actions}
      selected={selected}
      selecting={selecting}
      onSelect={onSelect}
      onOpen={renaming ? undefined : ops.open}
      // 文件夹缩略区更高（5:4），毛玻璃文件夹不显得扁
      ratio={folder ? '5 / 4' : undefined}
      // 未传 drag 时卡片不可拖拽 / 不作为放置目标
      dragId={drag && !renaming && !lock ? a.id : undefined}
      dragCount={drag?.count}
      dimmed={drag?.dimmed}
      dropId={drag && folder ? a.id : undefined}
      canDrop={folder ? drag?.canDrop : undefined}
      onDropIn={folder ? drag?.onDropIn : undefined}
    />
  )
}

/** 小号缩略（列表行 / 弹窗内使用） */
export function MiniThumb({ a }: { a: Asset }) {
  if (a.kind === 'folder') return <AssetFolder kind={a.root} className="h-7" />
  if (a.src) return <img src={a.src} alt="" draggable={false} className="size-10 rounded-sm object-cover" />
  return (
    <span className="grid size-10 place-items-center rounded-sm bg-accent-soft text-accent">
      <AudioWaveform size={20} />
    </span>
  )
}

/* ================= AI 生图中 ================= */
/** 按开始 / 预计完成时间推算进度（完成前停在 99%） */
function useGenProgress({ start, end }: { start: number; end: number }) {
  const calc = () => Math.min(99, Math.max(0, ((Date.now() - start) / Math.max(1, end - start)) * 100))
  const [p, setP] = useState(calc)
  useEffect(() => {
    const t = setInterval(() => setP(calc()), 200)
    return () => clearInterval(t)
  }, [start, end]) // eslint-disable-line react-hooks/exhaustive-deps
  return p
}

/**
 * 生成任务缩略：按输出比例的占位块（图生图时参考图模糊垫底）+ 遮罩。
 * 生成中：骨架流光 + 进度环；失败：错误提示，悬浮卡片时切换为「重试」。
 * 遮罩画在缩略区内，卡片右上角的更多操作（层级更高）不受影响。
 */
function GenThumb({ a, ratio }: { a: Asset; ratio: number }) {
  const g = a.gen!
  return (
    <div className={`relative max-h-full max-w-full overflow-hidden rounded-md ${g.failed ? 'bg-surface-2' : 'skeleton'} ${ratio >= 4 / 3 ? 'w-full' : 'h-full'}`} style={{ aspectRatio: ratio }}>
      {g.ref && <img src={g.ref} alt="" draggable={false} className={`size-full scale-110 object-cover blur-md ${g.failed ? 'opacity-20 grayscale' : 'opacity-40'}`} />}
      {g.failed ? <GenFailed a={a} /> : <GenLoading gen={g} />}
    </div>
  )
}

function GenLoading({ gen }: { gen: { start: number; end: number } }) {
  const p = useGenProgress(gen)
  return (
    <div className="absolute inset-0 flex cursor-progress flex-col items-center justify-center gap-2 bg-[var(--glass)] backdrop-blur-[2px]" role="status" aria-label="AI生图中">
      <ProgressRing value={p} size={48} />
      <span className="flex items-center gap-1 text-[12px] font-semibold text-fg">
        <WxAiImage size={16} className="text-accent" />
        AI生图中
      </span>
    </div>
  )
}

function GenFailed({ a }: { a: Asset }) {
  return (
    <div className="absolute inset-0 bg-[var(--glass)]">
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-danger transition-opacity duration-200 group-hover/c:opacity-0">
        <CircleAlert size={24} />
        <span className="text-[12px] font-semibold">生成失败</span>
      </div>
      <div className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover/c:opacity-100 focus-within:opacity-100">
        <Btn
          v="secondary"
          s="sm"
          onClick={(e) => {
            e.stopPropagation()
            retryAiImage(a.id)
            toast.info(`正在重新生成「${a.name}」`)
          }}
        >
          <RotateCcw size={16} />
          重试
        </Btn>
      </div>
    </div>
  )
}

/** 生成中 / 失败的图片卡片：不可选中 / 打开 / 拖拽；更多操作与右键菜单仅保留「取消任务」。生成成功后由 store 移除 gen 变为正常卡片 */
function GenCard({ a, items }: { a: Asset; items: Asset[] }) {
  const failed = !!a.gen?.failed
  const actions: CardAction[] = [
    {
      label: '取消任务',
      icon: <WxCancel size={16} />,
      danger: true,
      group: 'danger',
      onSelect: () => {
        cancelAiImage(a.id)
        toast.info(`已取消「${a.name}」生成任务`)
      },
    },
  ]
  return (
    <div className="min-w-0" aria-busy={!failed} aria-label={`${a.name}，${failed ? 'AI生图失败' : 'AI生图中'}`}>
      <AssetCard media={mediaOf(a)} title={a.name} badge={failed ? <Tag tone="danger">失败</Tag> : undefined} sub={subOf(a, items)} moreTitle={a.name} actions={actions} />
    </div>
  )
}
