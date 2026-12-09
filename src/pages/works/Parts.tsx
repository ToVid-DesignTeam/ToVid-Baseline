import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import BrandLogo from '@/components/BrandLogo'
import { AssetCard, AssetFolder, Box, Btn, CalendarDays, Clock, ConfirmModal, Download, History, Maximize, Monitor, RectangleHorizontal, Drawer, Eye, Film, MediaBlank, MediaCard, MediaDetail, ModalBody, MoreMenu, RotateCcw, Tag, TitleHead, Trash2, WxAnalyze, WxDelete, WxExport, WxOpen, WxRename, toast, type CardAction } from '@/aurora-kit'
import { useCurrentSpace, useSpace, useUser } from '@/app/user'
import { InlineName } from '@/pages/canvas/Cards'
import qianchuanLogo from './qianchuan.svg'
import { AssetTagDrawer, AssetTagSection, CardTagBar, DataTagBadges, PendingAiTagBadge } from '@/pages/assets/AssetTagDrawer'
import { download, fmtTime, ratioText } from '@/pages/assets/Modals'
import { ME, MEMBERS, fmtDur, resOf } from '@/pages/assets/store'
import { useValidTagNames } from '@/pages/profile/tagStore'
import { fullTime, relTime } from '@/pages/assets/creator'
import { childrenOf, countVideos, patchWork, purge, restore, sourceOf, trashOf, useWorks, type Work } from './store'

/** 作品卡片底部创建者与时间：企业空间显示「头像 名称 · 相对时间」，个人空间仅显示相对时间 */
function WorkCreatorTime({ w }: { w: Work }) {
  const team = useSpace() === 'enterprise'
  const user = useUser()
  const by = w.by ?? ME
  const name = by === ME ? user.name : (MEMBERS[by] ?? '企业成员')
  const avatar = by === ME ? user.avatar : undefined
  return (
    <span title={`${team ? `${name}创建于 ` : '创建于 '}${fullTime(w.createdAt)}`} className="flex min-w-0 items-center gap-x-1">
      {team && (
        <>
          {avatar ? (
            <img src={avatar} alt="" draggable={false} className="size-4 shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-accent-soft text-[10px] leading-none font-semibold text-accent">
              {name.slice(0, 1)}
            </span>
          )}
          <span className="min-w-0 truncate">{name}</span>
          <span aria-hidden className="-mx-0.5">·</span>
        </>
      )}
      <span className="num shrink-0">{relTime(w.createdAt)}</span>
    </span>
  )
}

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

type CardProps = { w: Work; list: Work[]; selected: boolean; selecting: boolean; renaming: boolean; onSelect: (on: boolean) => void; onRenamed: (v: string | null) => void; ops: WorkOps }

/** 卡片悬浮控件（与资产卡片一致）：左上角复选自左滑入、右上角更多操作自右滑入；多选中常显复选 */
function CardControls({ name, selected, selecting, onSelect, actions }: { name: string; selected: boolean; selecting: boolean; onSelect: (on: boolean) => void; actions: CardAction[] }) {
  return (
    <>
      <span
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-1 left-1 z-[1] grid size-7 place-items-center rounded-xs bg-surface-2 [transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${selected || selecting ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100'}`}
      >
        <Box on={selected} onClick={() => onSelect(!selected)} />
      </span>
      <div className="absolute top-1 right-1 z-[1]">
        <MoreMenu place="left" title={name} actions={actions} width={168} />
      </div>
    </>
  )
}

/** 卡片标题：行内重命名或「标签 + 名称」 */
function CardTitle({ w, renaming, onRenamed, data }: { w: Work; renaming: boolean; onRenamed: (v: string | null) => void; data?: boolean }) {
  if (renaming) return <InlineName value={w.name} onDone={onRenamed} className="text-[14px] font-semibold" />
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold">
      {data && <DataTagBadges name={w.name} />}
      <span className="flex shrink-0">
        <SourceTag w={w} />
      </span>
      <span className="truncate">{w.name}</span>
    </span>
  )
}

/**
 * 独立作品卡片（与资产库卡片一致）：任务卡片结构（MediaCard bare，缩略图按原始比例），标题前为数据标签 + 来源标签；
 * 标题下方左侧为创建时间（悬浮显示完整时间）、右侧为规格；已打标签最多两行（超出 +N）；
 * 悬浮时左上角复选、右上角更多操作；已关联千川数据时缩略图右下角显示千川角标。
 */
export function WorkCard({ w, list, selected, selecting, renaming, onSelect, onRenamed, ops }: CardProps) {
  // 当前空间可用的标签（个人空间只有个人标签）
  const validTagNames = useValidTagNames()
  const cardTags = (w.tags ?? []).filter((t) => validTagNames.has(t))
  const actions: CardAction[] = [
    { label: '预览', icon: ico(Eye), group: 'view', onSelect: ops.open },
    ...(w.qianchuan && ops.analyze ? [{ label: '素材分析', icon: ico(WxAnalyze), group: 'view', onSelect: ops.analyze }] : []),
    { label: '重命名', icon: ico(WxRename), group: 'edit', onSelect: ops.rename },
    { label: '下载', icon: ico(WxExport), group: 'edit', onSelect: ops.download },
    { label: '删除', icon: <WxDelete size={16} />, danger: true, group: 'danger', onSelect: ops.remove },
  ]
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
            <CardTitle w={w} renaming={renaming} onRenamed={onRenamed} data />
            {/* 标题下方一行：左侧创建时间（悬浮显示完整时间），右侧规格 */}
            <p className="mt-0.5 truncate text-[12px] text-fg-3">
              <span className="flex min-w-0 items-center justify-between gap-3">
                <WorkCreatorTime w={w} />
                <span className="num min-w-0 truncate">{subOf(w, list)}</span>
              </span>
            </p>
            {/* 已打标签：最多两行，超出时末尾显示 +N，悬停查看全部 */}
            {cardTags.length > 0 && <CardTagBar tags={cardTags} rows={2} align="start" />}
          </>
        }
        moreTitle={w.name}
        onOpen={renaming ? undefined : selecting ? () => onSelect(!selected) : ops.open}
      />
      <CardControls name={w.name} selected={selected} selecting={selecting} onSelect={onSelect} actions={actions} />
    </div>
  )
}

/** 项目内视频的汇总：视频列表、总时长、规格（取第一个视频的比例 · 清晰度） */
function projectStats(w: Work, list: Work[]) {
  const kids = childrenOf(list, w.id)
  const total = kids.reduce((n, k) => n + (k.duration ?? 0), 0)
  const first = kids[0]
  const spec = first?.w && first.h ? `${ratioText(first.w, first.h)} · ${resOf(first.w, first.h)}` : ''
  return { kids, total, spec }
}

/**
 * 项目作品卡片（批量复刻 / 切片裂变 / 批量克隆一次产出的一组视频）——封面拼图卡，与资产库文件夹区分：
 * 缩略区 4:3，左侧大图为第 1 个视频封面，右侧上下两格为第 2、3 个视频封面（视频更多时第 3 格叠加「+剩余数量」），
 * 左下角为「视频数 · 总时长」；下方为来源标签 + 项目名，及创建时间 / 规格（标签筛选时显示命中视频数）。悬浮控件与其他卡片一致。
 */
export function ProjectCard({ w, list, selected, selecting, renaming, onSelect, onRenamed, ops, matched }: CardProps & { /** 标签筛选时项目内命中的视频数 */ matched?: number }) {
  const { kids, total, spec } = projectStats(w, list)
  const covers = kids.filter((k) => k.src)
  const rest = kids.length - 3
  const actions: CardAction[] = [
    { label: '打开', icon: ico(WxOpen), group: 'view', onSelect: ops.open },
    { label: '重命名', icon: ico(WxRename), group: 'edit', onSelect: ops.rename },
    { label: '下载全部视频', icon: ico(WxExport), group: 'edit', onSelect: ops.download },
    { label: '删除', icon: <WxDelete size={16} />, danger: true, group: 'danger', onSelect: ops.remove },
  ]
  const tile = (k: Work, cls = '') => (
    <div key={k.id} className={`relative min-h-0 overflow-hidden ${cls}`}>
      <img src={k.src} alt="" loading="lazy" draggable={false} className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/c:scale-[1.04]" />
    </div>
  )
  return (
    // 缩略区固定 4:3（覆盖任务卡片默认的 16:9），项目列表等高排列
    <div className={`group/c relative min-w-0 rounded-xl transition-colors [&>article>div:first-child]:aspect-[4/3] ${selected ? 'bg-accent-soft' : ''}`}>
      <MediaCard
        bare
        media={
          covers.length ? (
            <>
              <div className="grid size-full gap-0.5 bg-surface" style={{ gridTemplateColumns: covers.length > 1 ? '2fr 1fr' : '1fr', gridTemplateRows: '1fr 1fr' }}>
                {tile(covers[0], 'row-span-2')}
                {covers[1] && tile(covers[1], covers.length === 2 ? 'row-span-2' : '')}
                {covers[2] && (
                  <div className="relative min-h-0 overflow-hidden">
                    {tile(covers[2], 'size-full')}
                    {rest > 0 && <span className="num absolute inset-0 grid place-items-center bg-black/45 text-[16px] font-semibold text-white">+{rest}</span>}
                  </div>
                )}
              </div>
              <span className="num absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-xs bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
                <Film size={16} />
                {kids.length} 个视频 · {fmtDur(total)}
              </span>
            </>
          ) : (
            <MediaBlank />
          )
        }
        title={
          <>
            <CardTitle w={w} renaming={renaming} onRenamed={onRenamed} />
            <p className="mt-0.5 truncate text-[12px] text-fg-3">
              <span className="flex min-w-0 items-center justify-between gap-3">
                {matched !== undefined ? (
                  <span className="num shrink-0 font-medium text-accent">{matched} 个视频匹配</span>
                ) : (
                  <WorkCreatorTime w={w} />
                )}
                <span className="num min-w-0 truncate">{spec}</span>
              </span>
            </p>
          </>
        }
        moreTitle={w.name}
        onOpen={renaming ? undefined : selecting ? () => onSelect(!selected) : ops.open}
      />
      <CardControls name={w.name} selected={selected} selecting={selecting} onSelect={onSelect} actions={actions} />
    </div>
  )
}

/** 项目详情顶部信息区：来源图标 + 来源标签 + 项目名，视频数 / 总时长 / 创建时间；右侧下载全部 */
export function ProjectHeader({ w, list, onDownload }: { w: Work; list: Work[]; onDownload: () => void }) {
  const { kids, total, spec } = projectStats(w, list)
  const s = sourceOf(w.source)
  return (
    <section aria-label="项目信息" className="flex min-w-0 items-center gap-4 rounded-lg bg-surface p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-md bg-surface-2">
        <s.icon size={24} className={TONE_TEXT[s.tone]} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0">
            <SourceTag w={w} />
          </span>
          <h2 className="truncate text-[16px] font-semibold tracking-[-0.01em]">{w.name}</h2>
        </div>
        <p className="num mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] text-fg-3">
          <span>{kids.length} 个视频</span>
          <span aria-hidden>·</span>
          <span>总时长 {fmtDur(total)}</span>
          {spec && (
            <>
              <span aria-hidden>·</span>
              <span>{spec}</span>
            </>
          )}
          <span aria-hidden>·</span>
          <span>创建于 {fullTime(w.createdAt)}</span>
        </p>
      </div>
      <Btn v="secondary" s="sm" disabled={!kids.length} onClick={onDownload}>
        <Download size={16} />
        下载全部
      </Btn>
    </section>
  )
}

/** 作品来源主题色 → 图标文字色 */
const TONE_TEXT = { accent: 'text-accent', pink: 'text-pink', warning: 'text-warning', violet: 'text-violet', blue: 'text-blue', success: 'text-success' } as const

const WORK_PREVIEW_VIDEOS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
const previewVideoOf = (w: Work) => WORK_PREVIEW_VIDEOS[[...w.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % WORK_PREVIEW_VIDEOS.length]

/**
 * 万象拓影水印：深色毛玻璃胶囊 + 白色单色 Logo + 细白描边。
 * 胶囊底在浅色画面上提供暗衬，描边与白色 Logo 在深色画面上保持轮廓，背景模糊可压低彩色画面的干扰。
 */
function BrandWatermark({ compact }: { compact: boolean }) {
  return (
    <span className="inline-flex items-center rounded-full bg-black/45 px-2.5 py-1.5 shadow-[var(--shadow-2)] ring-1 ring-white/25 backdrop-blur-md">
      <BrandLogo height={compact ? 14 : 18} className="opacity-95 brightness-0 invert" />
    </span>
  )
}

/** 带水印的视频预览：按视频实际画面（object-contain 后的区域）定位水印，始终贴在画面右下角而非黑边上 */
function WatermarkedVideo({ src, poster, ratio }: { src: string; poster?: string; ratio: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [natural, setNatural] = useState(ratio)
  const [frame, setFrame] = useState<{ left: number; top: number; width: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      const W = el.clientWidth
      const H = el.clientHeight
      const width = Math.min(W, H * natural)
      const height = width / natural
      setFrame({ left: (W - width) / 2, top: (H - height) / 2, width, height })
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [natural])

  return (
    <div ref={box} className="relative size-full">
      <video
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        controls
        preload="auto"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget
          if (v.videoWidth && v.videoHeight) setNatural(v.videoWidth / v.videoHeight)
        }}
        className="anim-fade-up size-full object-contain"
      />
      {frame && (
        // 不拦截点击；底部留出原生播放控件的高度，避免遮挡全屏 / 更多按钮
        <div aria-hidden className="pointer-events-none absolute" style={frame}>
          <span className="absolute right-3 bottom-14">
            <BrandWatermark compact={frame.width < 480} />
          </span>
        </div>
      )}
    </div>
  )
}

/** 视频详情：规范组件多媒体详情弹窗 MediaDetail —— 来源卡片（创作模块）+ 分辨率 / 时长指标；主操作为下载 */
export function WorkDetail({ w, onClose }: { w: Work | null; onClose: () => void }) {
  const list = useWorks()
  const currentSpace = useCurrentSpace()
  const worksTitle = currentSpace.kind === 'enterprise' && currentSpace.role === '管理员' ? '所有作品' : '我的作品'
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
      media={<WatermarkedVideo key={it.id} src={previewVideoOf(it)} poster={big} ratio={it.w && it.h ? it.w / it.h : 9 / 16} />}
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
        sourceName: `${worksTitle} · ${src.name}`,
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
  const currentSpace = useCurrentSpace()
  const worksTitle = currentSpace.kind === 'enterprise' && currentSpace.role === '管理员' ? '所有作品' : '我的作品'
  const trash = trashOf(list)
  const [purging, setPurging] = useState<Work[] | null>(null)
  return (
    <>
      <Drawer open={open} onClose={onClose} side="right" label="回收站">
        <TitleHead
          title={`回收站 · ${worksTitle}`}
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
