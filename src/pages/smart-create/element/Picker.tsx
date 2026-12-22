import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AssetCard, AssetFolder, AssetThumb, AutoGrid, Breadcrumb, Btn, Clock, FilterAction, Icons, MediaBlank, MediaDetail, Modal, Play, SearchAction, SortAction, Tag, UploadIcon, WxBean, WxMaterialLibrary, WxMyWorks, X, toast, type LucideIcon } from '@/aurora-kit'
import { MaterialPickerModal, PickerEmpty, PickerFrame, type PickerFilter } from '@/components/MaterialPicker'
import { VIDEO_MODELS, type VideoModel } from '@/app/videoModels'
import { DEFAULT_SORT, sorter } from '@/components/sort'
import { type Asset } from '@/pages/assets/store'
import { SourceTag, subOf as workSub } from '@/pages/works/Parts'
import { SOURCES, childrenOf as worksIn, useWorks, type Work } from '@/pages/works/store'
import { workVideoOf } from '@/pages/works/watermark'
import { fmtSec, readLocalVideo, type VideoSource } from './analyze'

const ACCEPT = 'video/mp4,video/quicktime,video/webm'

/**
 * 状态 1 / 2 · 选择区（.ew-picker）：上传图标 + 拖拽提示 + 格式限制；三个来源按钮（本地上传 / 素材库选择 / 我的作品选择）。
 * 已选择视频时（状态 2）上方替换为所选视频信息，来源按钮保留用于更换。
 */
export function PickerZone({ video, onPick, onClear }: { video: VideoSource | null; onPick: (v: VideoSource) => void; onClear: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const pickerTrigger = useRef<HTMLButtonElement>(null)
  const [over, setOver] = useState(false)
  const [from, setFrom] = useState<'asset' | 'work' | null>(null)
  const closePicker = useCallback(() => {
    setFrom(null)
    pickerTrigger.current?.focus()
    pickerTrigger.current = null
  }, [])
  const local = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    const v = await readLocalVideo(f)
    if (!v) return toast.error('仅支持 MP4、MOV、WebM 格式的视频')
    onPick(v)
  }
  return (
    <div
      className={`ew-picker flex flex-col items-center rounded-lg px-6 py-8 text-center transition-colors duration-200 ${over ? 'bg-accent-soft' : ''}`}
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => (e.preventDefault(), setOver(false), local(e.dataTransfer.files))}
    >
      {video ? (
        <SelectedVideo key={video.id} v={video} onClear={onClear} />
      ) : (
        <div className="anim-fade-up flex flex-col items-center">
          <span className={`grid size-14 place-items-center rounded-full transition-colors duration-200 ${over ? 'bg-accent text-white' : 'bg-surface-2 text-fg-2'}`}>
            <UploadIcon size={24} />
          </span>
          <p className="mt-4 text-[16px] font-semibold text-fg">拖拽爆款视频到这里，或从下方选择</p>
          <p className="mt-1.5 text-[12px] text-fg-3">支持 MP4 / MOV / WebM，时长不超过 10 分钟，大小不超过 500MB</p>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Btn v="secondary" onClick={() => input.current?.click()}>
          <UploadIcon size={16} />
          本地上传
        </Btn>
        <Btn v="secondary" aria-haspopup="dialog" onClick={(e) => {
          pickerTrigger.current = e.currentTarget
          setFrom('asset')
        }}>
          <WxMaterialLibrary size={16} />
          素材库选择
        </Btn>
        <Btn v="secondary" aria-haspopup="dialog" onClick={(e) => {
          pickerTrigger.current = e.currentTarget
          setFrom('work')
        }}>
          <WxMyWorks size={16} />
          我的作品选择
        </Btn>
      </div>
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => (local(e.target.files), (e.target.value = ''))} />
      <VideoPickerModal from={from} onClose={closePicker} onPick={(v) => {
        closePicker()
        onPick(v)
      }} />
    </div>
  )
}

const FROM: Record<VideoSource['from'], { name: string; icon: LucideIcon }> = {
  local: { name: '本地上传', icon: UploadIcon },
  asset: { name: '素材库', icon: WxMaterialLibrary },
  work: { name: '我的作品', icon: WxMyWorks },
}

/** 状态 2 · 已选视频信息：悬浮缩略图显示播放按钮，点击打开视频详情弹窗（元素工坊 / 逆向工坊 / 批量复刻 / 切片裂变共用） */
export function SelectedVideo({ v, onClear }: { v: VideoSource; onClear: () => void }) {
  const [view, setView] = useState(false)
  return (
    <div className="anim-fade-up flex w-full max-w-[440px] items-center gap-4 rounded-md bg-surface-2 p-3 text-left">
      <button
        type="button"
        onClick={() => setView(true)}
        aria-label={`播放「${v.name}」`}
        title="播放预览"
        className="group relative aspect-video w-36 shrink-0 overflow-hidden rounded-sm bg-surface-3 outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        {v.thumb ? <img src={v.thumb} alt="" className="size-full object-cover" /> : v.file ? <video src={`${v.file}#t=0.1`} muted preload="metadata" className="size-full object-cover" /> : <MediaBlank size={32} />}
        <span className="num absolute right-1.5 bottom-1.5 rounded-xs bg-black/55 px-1 text-[11px] text-white">{fmtSec(v.duration)}</span>
        <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition-opacity duration-200 ease-[var(--ease-ui8)] group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="grid size-9 place-items-center rounded-full bg-[var(--glass)] text-fg backdrop-blur-md">
            <Play size={16} variant="solid" />
          </span>
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-semibold text-fg">{v.name}</div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <Tag>{FROM[v.from].name}</Tag>
          {v.analyzed && <Tag tone="accent">已拆解</Tag>}
        </div>
      </div>
      <button onClick={onClear} aria-label="移除所选视频" title="移除" className="grid size-8 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
        <X size={16} />
      </button>
      <VideoDetail v={v} open={view} onClose={() => setView(false)} />
    </div>
  )
}

/** 已选视频详情：作品复用「我的作品」的演示片源，无法播放时显示封面 */
function VideoDetail({ v, open, onClose }: { v: VideoSource; open: boolean; onClose: () => void }) {
  const player = useRef<HTMLVideoElement>(null)
  const [videoFailed, setVideoFailed] = useState(false)
  const [coverFailed, setCoverFailed] = useState(false)
  const playback = v.file ?? (v.from === 'work' ? workVideoOf({ id: v.id.slice('work-'.length) }) : undefined)
  // 关闭弹窗（含关闭动画期间）即暂停，避免后台继续出声
  useEffect(() => {
    const el = player.current
    if (!el) return
    if (open) void el.play().catch(() => {})
    else el.pause()
  }, [open])
  const src = FROM[v.from]
  const I = src.icon
  return (
    <MediaDetail
      open={open}
      onClose={onClose}
      label={`${v.name} 视频详情`}
      media={
        playback && !videoFailed ? (
          <video ref={player} key={v.id} src={playback} poster={v.thumb} controls playsInline onError={() => setVideoFailed(true)} className="size-full object-contain" />
        ) : v.thumb && !coverFailed ? (
          <img key={v.id} src={v.thumb} alt={v.name} onError={() => setCoverFailed(true)} className="size-full object-contain" />
        ) : (
          <MediaBlank size={64} />
        )
      }
      title={v.name}
      source={{ icon: <I size={20} className="text-accent" />, name: src.name, sub: '视频来源' }}
      stats={[{ icon: Clock, label: '时长', value: fmtSec(v.duration) }]}
      tags={['视频', src.name, v.analyzed ? { label: '已拆解', tone: 'accent' } : '未拆解']}
    />
  )
}

const toSource = {
  asset: (a: Asset): VideoSource => ({ id: `asset-${a.id}`, name: a.name, from: 'asset', thumb: a.src, file: a.file, duration: a.duration ?? 0, analyzed: !!a.analyzed }),
  work: (w: Work): VideoSource => ({ id: `work-${w.id}`, name: w.name, from: 'work', thumb: w.src, duration: w.duration ?? 0, analyzed: false }),
}

/** 视频「拆解状态」筛选 */
const ANALYZED: PickerFilter = { groups: { 拆解状态: ['已拆解', '未拆解'] }, test: (a, v) => v.includes(a.analyzed ? '已拆解' : '未拆解') }

/** 从素材库 / 我的作品选择一个视频（单选）：素材库为全站共用的素材库选择弹窗；我的作品同我的作品页 */
function VideoPickerModal({ from, onClose, onPick }: { from: 'asset' | 'work' | null; onClose: () => void; onPick: (v: VideoSource) => void }) {
  // 关闭动画期间保留内容
  const [last, setLast] = useState(from)
  if (from && from !== last) setLast(from)
  return (
    <>
      <MaterialPickerModal open={from === 'asset'} onClose={onClose} kind="video" filter={ANALYZED} onPick={(list) => list[0] && onPick(toSource.asset(list[0]))} />
      <Modal open={from === 'work'} onClose={onClose} variant="media" label="从我的作品选择">
        {(from ?? last) === 'work' && <WorkPicker onClose={onClose} onPick={onPick} />}
      </Modal>
    </>
  )
}

type WorkPickProps = { multi?: false; onPick: (v: VideoSource) => void } | { multi: true; onPick: (v: VideoSource[]) => void }

/** 我的作品选择：同我的作品页（任务文件夹 + 视频卡片、来源标签、搜索 / 排序 / 来源筛选），文件夹可进入；multi 时可多选、不限数量 */
export function WorkPicker({ onClose, title = '从我的作品选择', ...p }: { onClose: () => void; title?: string } & WorkPickProps) {
  const list = useWorks()
  const [folder, setFolder] = useState<Work | null>(null)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(DEFAULT_SORT.key)
  const [dir, setDir] = useState(DEFAULT_SORT.dir)
  const [srcs, setSrcs] = useState<string[]>([])
  const [sel, setSel] = useState<string[]>([])
  const kw = q.trim().toLowerCase()
  const shown = useMemo(() => {
    const ids = SOURCES.filter((s) => srcs.includes(s.name)).map((s) => s.id)
    return worksIn(list, folder?.id ?? null)
      .filter((w) => (!kw || w.name.toLowerCase().includes(kw)) && (folder || !ids.length || ids.includes(w.source)))
      .sort(sorter<Work>(sort, dir, (w) => (w.kind === 'folder' ? 0 : 10) + SOURCES.findIndex((s) => s.id === w.source)))
  }, [list, folder, kw, srcs, sort, dir])
  const picked = sel.map((id) => list.find((w) => w.id === id)).filter((w): w is Work => !!w)
  const toggle = (id: string, on: boolean) => setSel((s) => (!p.multi ? (on ? [id] : []) : on ? [...s, id] : s.filter((x) => x !== id)))
  const enter = (w: Work | null) => (setFolder(w), setQ(''))
  return (
    <PickerFrame
      title={title}
      note={
        p.multi ? (
          <>
            已选择 <span className="num font-medium text-fg">{picked.length}</span> 个
          </>
        ) : picked[0] ? (
          <>
            已选择：<span className="font-medium text-fg">{picked[0].name}</span>
          </>
        ) : (
          '请选择一个视频'
        )
      }
      ok={picked.length > 0}
      onClose={onClose}
      onOk={() => (p.multi ? p.onPick(picked.map(toSource.work)) : picked[0] && p.onPick(toSource.work(picked[0])))}
      tools={
        <>
          <SearchAction value={q} onChange={setQ} placeholder={folder ? `搜索${folder.name}` : '搜索作品'} />
          <SortAction value={sort} dir={dir} onChange={setSort} onDir={setDir} />
          {!folder && <FilterAction groups={{ 来源: SOURCES.map((s) => s.name) }} value={srcs} onChange={setSrcs} />}
        </>
      }
    >
      <main className="scroll-hover flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-4">
        <Breadcrumb path={folder ? ['我的作品', folder.name] : ['我的作品']} onGo={() => enter(null)} />
        {shown.length ? (
          <AutoGrid min={220} max={8} gap={8} className="-mx-2">
            {shown.map((w) =>
              w.kind === 'folder' ? (
                <AssetCard key={w.id} media={<AssetFolder kind="material" />} title={w.name} badge={<SourceTag w={w} />} sub={workSub(w, list)} onOpen={() => enter(w)} />
              ) : (
                <AssetCard key={w.id} media={<AssetThumb src={w.src} alt={w.name} ratio={w.w && w.h ? w.w / w.h : 9 / 16} video />} title={w.name} badge={<SourceTag w={w} />} sub={workSub(w, list)} selecting selected={sel.includes(w.id)} onSelect={(on) => toggle(w.id, on)} />
              ),
            )}
          </AutoGrid>
        ) : (
          <PickerEmpty>{kw || srcs.length ? '没有找到符合条件的作品' : folder ? '文件夹内还没有视频' : '还没有作品视频'}</PickerEmpty>
        )}
      </main>
    </PickerFrame>
  )
}

export const RESOLUTIONS = ['480P', '720P', '1080P'] as const
export type Resolution = (typeof RESOLUTIONS)[number]

/**
 * 视频生成模型：与万象画布视频节点同一来源（VIDEO_MODELS），名称 / 介绍 / 影豆费用 / 底层模型一致；
 * 均支持全部输出分辨率（def 为切换模型时当前分辨率不受支持的回退值）。
 */
export const MODELS: readonly (VideoModel & { res: readonly Resolution[]; def: Resolution })[] = VIDEO_MODELS.map((m) => ({ ...m, res: RESOLUTIONS, def: '720P' }))
export type Model = (typeof MODELS)[number]

/* ---------- 预计生成消耗：模型基础价 × 分辨率系数（分辨率越高越贵），随选择实时计算 ---------- */
export const RES_RATE: Record<string, number> = { '480P': 1, '720P': 1.5, '768P': 1.5, '1080P': 2, '2K': 2.5 }
export const costPerSec = (modelId: string, res: string) => Math.round((MODELS.find((m) => m.id === modelId) ?? MODELS[0]).price * (RES_RATE[res] ?? 1) * 10) / 10
/** 下拉浮层底部固定提示：左「预计生成消耗：」右「影豆图标 + 数量 + /秒」 */
export function CostRow({ price }: { price: number }) {
  return (
    <div className="flex items-center justify-between px-3 py-2.5 text-[12px] text-fg-3">
      <span>预计生成消耗：</span>
      <span className="num inline-flex items-center gap-1 font-medium text-fg-2">
        <WxBean size={14} />
        {price}/秒
      </span>
    </div>
  )
}

/**
 * 模型选择（右侧配置面板「输出设置」卡片内，位于输出分辨率上方，标题由外层提供）：仅显示当前模型（图标 + 名称 + 介绍），点击以下拉浮层展开模型列表。
 * compact：居中布局参数行内的紧凑下拉（同逆向工坊；无卡片外框与标题，高度与分辨率选项卡一致，只显示模型名称；浮层至少 300px 宽以完整显示介绍）。
 */
/** 下拉选项：默认取视频生成模型 MODELS；其他场景（如画布文本 / 图片模型）可传入自定义列表 */
export type ModelOpt = { id: string; name: string; desc: string; /** 每秒消耗影豆 */ price: number; /** 每次生成固定附加影豆（可选） */ extra?: number; /** 底层模型（可选）：设置后悬停该选项时在浮层旁以气泡显示 */ base?: string }
export function ModelCard<T extends ModelOpt = Model>({ value, onChange, disabled, compact, chip, price: priceProp, flip, maxRows, footer, models: modelsProp }: { value: string; /** 浮层一次最多显示的选项数（可为小数，如 5.5 露出半个提示可滚动） */ maxRows?: number; /** 浮层底部固定内容（不随选项滚动） */ footer?: ReactNode; onChange: (m: T) => void; disabled?: boolean; compact?: boolean; /** 下方空间不足以完整显示浮层且上方更宽裕时，向上展开 */ flip?: boolean; /** 设置栏按钮样式（无底色外框，仅图标 + 模型名称）；下拉内容不变。true：同自主创作底部设置；'sm'：同万象画布 AI 对话框底栏 */ chip?: boolean | 'sm'; /** 下拉选项中模型名称后显示费用标签「N 影豆/秒」（有固定附加时追加「+ M 影豆」） */ price?: boolean; models?: readonly T[] }) {
  // 未传 models 时使用视频生成模型 MODELS，并与万象画布一致默认显示费用标签
  const models = modelsProp ?? (MODELS as unknown as readonly T[])
  const price = priceProp ?? !modelsProp
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; width: number; maxHeight: number } | null>(null)
  const cur = models.find((m) => m.id === value) ?? models[0]
  // 底层模型气泡：悬停 / 聚焦带 base 的选项时，贴在浮层外侧（右侧空间不足时放左侧），与该选项垂直居中
  const [hint, setHint] = useState<{ text: string; y: number; x: number; side: 'right' | 'left' } | null>(null)
  const showHint = (m: T, el: HTMLElement) => {
    if (!m.base || !menu.current) return setHint(null)
    const box = menu.current.getBoundingClientRect()
    const row = el.getBoundingClientRect()
    const right = box.right + 8 + 200 <= window.innerWidth
    setHint({ text: m.base, y: row.top + row.height / 2, x: right ? box.right + 8 : box.left - 8, side: right ? 'right' : 'left' })
  }
  useEffect(() => void (open || setHint(null)), [open])
  // 浮层（portal 渲染，不受面板滚动裁切）：宽度对齐触发卡片，始终位于卡片下方 4px；下方空间不足时限制高度并在浮层内滚动（距视口底部 8px）
  useLayoutEffect(() => {
    if (!open) return setPos(null)
    const r = trigger.current!.getBoundingClientRect()
    const top = r.bottom + 4
    setPos({ left: r.left, top, width: compact || chip ? Math.max(r.width, 300) : r.width, maxHeight: Math.max(120, window.innerHeight - top - 8) })
  }, [open, compact, chip])
  // 实测单个选项高度（含间距），用于 maxRows
  const list = useRef<HTMLDivElement>(null)
  const [rowH, setRowH] = useState(0)
  useLayoutEffect(() => {
    if (!open || !maxRows || rowH) return
    const first = list.current?.firstElementChild as HTMLElement | null
    if (first) setRowH(first.offsetHeight + 2)
  })
  // 向上展开：浮层渲染后测量实际高度（maxRows 生效后再测，保证与向下展开时一次显示的数量一致），下方放不下且上方更宽裕时改为贴在触发按钮上方；
  // 以底边锚定触发按钮（bottom），浮层高度随内容自适应，不会因测量时机出现空白或错位
  const flipped = useRef(false)
  useLayoutEffect(() => {
    if (!open) return void (flipped.current = false)
    if (!flip || !pos || flipped.current || !menu.current || (maxRows && !rowH)) return
    const r = trigger.current!.getBoundingClientRect()
    const h = menu.current.scrollHeight
    const below = window.innerHeight - r.bottom - 12,
      above = r.top - 12
    if (h <= below || above <= below) return
    flipped.current = true
    setPos({ left: pos.left, width: pos.width, bottom: window.innerHeight - r.top + 4, maxHeight: above })
  }, [open, flip, pos, rowH, maxRows])
  // 展开时点击外部、按 Esc、滚动或缩放窗口收起；禁用时强制收起
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const down = (e: PointerEvent) => trigger.current?.contains(e.target as Node) || menu.current?.contains(e.target as Node) || close()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const scroll = (e: Event) => menu.current?.contains(e.target as Node) || close()
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', scroll, true)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', scroll, true)
    }
  }, [open])
  useEffect(() => void (disabled && setOpen(false)), [disabled])
  return (
    <div>
      {chip ? (
        <button
          ref={trigger}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-label={`选择模型：${cur.name}`}
          className={
            chip === 'sm'
              ? `flex h-7 shrink-0 items-center gap-1.5 rounded-xs px-2 text-[12px] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${open ? 'bg-surface-3 text-fg' : 'text-fg enabled:hover:bg-surface-2'}`
              : `flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-3 text-[13px] whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${open ? 'bg-accent-soft text-accent' : 'bg-surface text-fg-2 shadow-[var(--shadow-card)] enabled:hover:bg-surface-2 enabled:hover:text-fg'}`
          }
        >
          <Icons.WxModel size={chip === 'sm' ? 14 : 15} className={chip === 'sm' ? 'shrink-0 text-fg-2' : 'text-fg-3'} />
          <span className={chip === 'sm' ? 'max-w-[140px] truncate' : 'font-medium text-fg'}>{cur.name}</span>
        </button>
      ) : (
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-label={compact ? `选择模型：${cur.name}` : undefined}
        className={`flex w-full items-center text-left ${compact ? 'h-[38px] gap-2 rounded-sm px-2.5' : 'gap-3 rounded-md px-3 py-2.5'} bg-surface-2 outline-none ring-1 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 ${open ? 'ring-accent' : 'ring-line enabled:hover:bg-surface-3 enabled:hover:ring-line-2'}`}
      >
        <span aria-hidden className={`grid shrink-0 place-items-center bg-accent-soft text-accent ${compact ? 'size-6 rounded-xs' : 'size-9 rounded-md'}`}>
          <Icons.WxModel size={compact ? 15 : 20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-fg">{cur.name}</span>
          {!compact && <span className="mt-0.5 block truncate text-[12px] text-fg-3">{cur.desc}</span>}
        </span>
        <Icons.ChevronDown size={16} className={`shrink-0 text-fg-3 transition-transform duration-300 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`} />
      </button>
      )}
      {open &&
        createPortal(
          // 定位用 left / top（不用 transform，避免与入场动画冲突）；测量完成前不可见；层级高于抽屉（z-1000），以便在输出设置抽屉内使用
          <div ref={menu} className={`fixed z-[1010] flex flex-col overflow-hidden rounded-md bg-surface-3 shadow-[var(--shadow-4)] ${pos ? 'anim-fade-up' : 'invisible'}`} style={pos ?? { left: 0, top: 0, width: 0 }}>
          {/* 选项列表单独滚动；maxRows 按实测选项高度（含 2px 间距）限制一次显示的数量 */}
          <div ref={list} role="listbox" aria-label="选择模型" onScroll={() => setHint(null)} className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1" style={maxRows && rowH ? { maxHeight: maxRows * rowH + 4 } : undefined}>
            {models.map((m) => {
              const on = m.id === cur.id
              return (
                <button
                  key={m.id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  aria-description={m.base ? `底层模型：${m.base}` : undefined}
                  onClick={() => (onChange(m), setOpen(false))}
                  onPointerEnter={m.base ? (e) => showHint(m, e.currentTarget) : undefined}
                  onPointerLeave={m.base ? () => setHint(null) : undefined}
                  onFocus={m.base ? (e) => showHint(m, e.currentTarget) : undefined}
                  onBlur={m.base ? () => setHint(null) : undefined}
                  className={`flex w-full min-w-0 items-center gap-3 rounded-sm px-2.5 py-2 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}
                >
                  <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-sm ${on ? 'bg-accent text-white' : 'bg-surface-2 text-fg-2'}`}>
                    <Icons.WxModel size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className={`truncate text-[13px] font-semibold ${on ? 'text-accent' : 'text-fg'}`}>{m.name}</span>
                      {price && (
                        <span className="num inline-flex h-5 shrink-0 items-center gap-0.5 rounded-xs bg-surface-2 px-1.5 text-[11px] font-medium text-fg-2">
                          <WxBean size={12} />
                          {m.price} 影豆/秒{m.extra ? ` + ${m.extra} 影豆` : ''}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] leading-relaxed text-fg-3" title={m.base ? undefined : m.desc}>
                      {m.desc}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          {footer && <div className="shrink-0 border-t border-line">{footer}</div>}
          </div>,
          document.body,
        )}
      {open &&
        hint &&
        createPortal(
          <div
            role="tooltip"
            className={`anim-fade-up pointer-events-none fixed z-[1011] -translate-y-1/2 rounded-sm bg-surface-3 px-3 py-2 whitespace-nowrap shadow-[var(--shadow-4)] ${hint.side === 'left' ? '-translate-x-full' : ''}`}
            style={{ left: hint.x, top: hint.y }}
          >
            {/* 指向选项的小三角 */}
            <span aria-hidden className={`absolute top-1/2 size-2 -translate-y-1/2 rotate-45 bg-surface-3 ${hint.side === 'right' ? '-left-1' : '-right-1'}`} />
            <span className="relative block text-[11px] text-fg-3">底层模型</span>
            <span className="relative mt-0.5 block text-[13px] font-semibold text-fg">{hint.text}</span>
          </div>,
          document.body,
        )}
    </div>
  )
}

/**
 * 参数区（.ew-params，状态 1 位于大框下部，状态 3 起移动到右侧配置面板）：输出分辨率分段选项卡（同规范「分段」样式）。
 * 固定宽度，两种布局中尺寸一致，位移动画只做平移，不产生形变。
 */
/**
 * 分辨率下拉选择（样式同 ModelCard：带背景的下拉表单）：浮层内容同自主创作「参数设置」——小标题「视频分辨率」+ 分段选项卡（当前模型不支持的分辨率置灰），底部可固定内容。
 * compact：居中布局参数行内的紧凑样式（与 ModelCard compact 等高）。
 */
export function ResolutionSelect({ value, onChange, allowed = RESOLUTIONS, disabled, compact, footer }: { value: Resolution; onChange: (v: Resolution) => void; allowed?: readonly Resolution[]; disabled?: boolean; compact?: boolean; footer?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  useLayoutEffect(() => {
    if (!open) return setPos(null)
    const r = trigger.current!.getBoundingClientRect()
    setPos({ left: r.left, top: r.bottom + 4, width: Math.max(r.width, 300) })
  }, [open])
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const down = (e: PointerEvent) => trigger.current?.contains(e.target as Node) || menu.current?.contains(e.target as Node) || close()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const scroll = (e: Event) => menu.current?.contains(e.target as Node) || close()
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', scroll, true)
    return () => (document.removeEventListener('pointerdown', down), document.removeEventListener('keydown', key), window.removeEventListener('resize', close), window.removeEventListener('scroll', scroll, true))
  }, [open])
  useEffect(() => void (disabled && setOpen(false)), [disabled])
  return (
    <div>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-label={`视频分辨率：${value}`}
        className={`flex w-full items-center text-left ${compact ? 'h-[38px] gap-2 rounded-sm px-2.5' : 'gap-3 rounded-md px-3 py-2.5'} bg-surface-2 outline-none ring-1 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 ${open ? 'ring-accent' : 'ring-line enabled:hover:bg-surface-3 enabled:hover:ring-line-2'}`}
      >
        <span aria-hidden className={`grid shrink-0 place-items-center bg-accent-soft text-accent ${compact ? 'size-6 rounded-xs' : 'size-9 rounded-md'}`}>
          <Icons.WxParams size={compact ? 15 : 20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="num block truncate text-[13px] font-semibold text-fg">{value}</span>
          {!compact && <span className="mt-0.5 block truncate text-[12px] text-fg-3">视频分辨率</span>}
        </span>
        <Icons.ChevronDown size={16} className={`shrink-0 text-fg-3 transition-transform duration-300 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`} />
      </button>
      {open &&
        createPortal(
          <div ref={menu} role="dialog" aria-label="视频分辨率" className={`fixed z-[1010] overflow-hidden rounded-md bg-surface-2 shadow-[var(--shadow-4)] ring-1 ring-line ${pos ? 'anim-fade-up' : 'invisible'}`} style={pos ?? { left: 0, top: 0, width: 0 }}>
            <div className="p-4">
              <div className="mb-2 text-[13px] text-fg-2">视频分辨率</div>
              <div className="[&>div]:bg-surface">
                <ResolutionTabs value={value} onChange={onChange} allowed={allowed} />
              </div>
            </div>
            {footer && <div className="border-t border-line">{footer}</div>}
          </div>,
          document.body,
        )}
    </div>
  )
}

export function ResolutionTabs({ value, onChange, disabled, allowed = RESOLUTIONS }: { value: Resolution; onChange: (v: Resolution) => void; disabled?: boolean; allowed?: readonly Resolution[] }) {
  const i = RESOLUTIONS.indexOf(value)
  return (
    <div role="radiogroup" aria-label="输出分辨率" className="relative grid grid-cols-3 rounded-sm bg-surface-2 p-1">
      <span aria-hidden className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-xs bg-surface-3 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)]" style={{ transform: `translateX(${i * 100}%)` }} />
      {RESOLUTIONS.map((r) => (
        <button key={r} role="radio" aria-checked={r === value} disabled={disabled || !allowed.includes(r)} title={allowed.includes(r) ? undefined : '当前模型不支持该分辨率'} onClick={() => onChange(r)} className={`num relative z-10 py-1.5 text-[13px] font-semibold transition-colors ${r === value ? 'text-fg' : allowed.includes(r) ? 'text-fg-3 hover:text-fg-2' : 'text-fg-3/40 line-through'} disabled:cursor-not-allowed`}>
          {r}
        </button>
      ))}
    </div>
  )
}
