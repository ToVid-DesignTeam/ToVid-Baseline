import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Btn, CheckIcon, Clapperboard, Eye, ImageIcon, Info, Loader2, Modal, Plus, RefreshCw, toast } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { videoModelLabel } from '@/app/videoModels'
import { download } from '@/pages/assets/Modals'
import { ActTabs, ClipList, SectionTitle, type ClipOps } from '../element/ActEditor'
import { FLOAT_SPACE, FloatBar } from '../element/Chrome'
import type { ActSnap } from '../element/editor/model'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'
import { fmtStamp, makeClip, type Act, type ActState } from '../element/workshopData'
import { STEP, STYLES, cnNum, lineOf, ratioOf, sceneOf, styleCover, type Frame, type Shot } from './data'
import type { Brief } from './SelectScript'

const pad = (n: number) => String(n).padStart(2, '0')
const BOARD_MS = 1600
const CLIP_MS = 4500
/** 画板：vers 为历史生成图（按时间顺序），cur 为当前使用的版本，on 为是否用于视频生成 */
type Board = { vers: string[]; cur: number; busy: boolean; on: boolean }
const EMPTY: Board = { vers: [], cur: 0, busy: false, on: false }
/** 画板图（演示）：从所选风格开始按分镜序号依次取风格示例图，每次重新生成换一张 */
const boardImg = (b: Brief, k: number, v: number, w = 640) => {
  const start = Math.max(0, STYLES.findIndex((s) => s.id === b.style?.id))
  return styleCover(STYLES[(start + k + v * 5) % STYLES.length], ratioOf(b.params.ratio), w)
}
/** 资产绑定中该片段占用的参考图（演示：数字人形象 + 商品图） */
const boundOf = (b: Brief) => (b.product ? 2 : 1)

/**
 * 第五步 · 画板与视频：顶部片段标签栏（复用元素工坊 ActTabs）→ 左栏画板生成（约 65%）+ 右栏视频预览与片段视频（约 35%，复用元素工坊 ClipList，卡片换行纵向滚动）。
 * 每个片段（幕）下按分镜生成画板，勾选的画板作为参考图优先用于该片段的视频生成；各片段状态独立，生成中可切换片段。
 */
export function ClipGen({ hidden, brief, shots, frames, usage, onSnapshot, onPrev, onNext, extra }: { hidden: boolean; brief: Brief; shots: Shot[]; frames: Frame[]; /** 资产绑定步骤中各片段（幕）已占用的图片数；未传时按商品估算 */ usage?: number[]; onSnapshot: (s: ActSnap[]) => void; onPrev: () => void; onNext: () => void; /** 底部操作栏附加按钮（输出设置） */ extra?: ReactNode }) {
  const [boards, setBoards] = useState<Record<string, Board>>({})
  const [states, setStates] = useState<Record<string, ActState>>(() => Object.fromEntries(shots.map((s) => [s.id, { voice: lineOf(s), ops: [], clips: [], selected: '', generating: false }])))
  const [active, setActive] = useState(shots[0]?.id ?? '')
  const [look, setLook] = useState<{ src: string; title: string } | null>(null)
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))
  /** 分镜画板默认 16:9 */
  const ratio = 16 / 9
  const boardOf = (f: Frame) => boards[f.id] ?? EMPTY

  // 片段（幕）：起止时间按各幕时长累加；标签封面取该片段第一张已生成画板
  const acts = useMemo<Act[]>(() => {
    let t = 0
    return shots.map((s, i) => {
      const first = frames.find((f) => f.act === i)
      const b = first && boards[first.id]
      const a: Act = { id: s.id, no: i + 1, name: `第${cnNum(i + 1)}幕`, start: t, end: t + s.sec, cover: b?.vers.length ? b.vers[b.cur] : undefined, desc: sceneOf(s), scene: '', voice: lineOf(s), shots: [] }
      t += s.sec
      return a
    })
  }, [shots, frames, boards])
  // 同步各片段的生成记录与选用版本给剪辑合成步骤
  useEffect(() => onSnapshot(acts.map((a) => ({ id: a.id, no: a.no, name: a.name, voice: states[a.id].voice, cover: a.cover, clips: states[a.id].clips, selected: states[a.id].selected }))), [acts, states, onSnapshot])

  const ai = Math.max(0, acts.findIndex((a) => a.id === active))
  const act = acts[ai]
  const st = act && states[act.id]
  const list = frames.filter((f) => f.act === ai)
  const bound = usage?.[ai] ?? boundOf(brief)
  const picked = list.filter((f) => boardOf(f).on && boardOf(f).vers.length).length
  const clip = st?.clips.find((c) => c.id === st.selected)

  /* ---------- 画板 ---------- */
  const patch = (id: string, f: (b: Board) => Partial<Board>) => setBoards((all) => ({ ...all, [id]: { ...(all[id] ?? EMPTY), ...f(all[id] ?? EMPTY) } }))
  const genBoard = (f: Frame) => {
    if (boardOf(f).busy) return
    const k = frames.indexOf(f)
    patch(f.id, () => ({ busy: true }))
    later(BOARD_MS, () => patch(f.id, (b) => ({ busy: false, vers: [...b.vers, boardImg(brief, k, b.vers.length)], cur: b.vers.length, on: b.vers.length ? b.on : true })))
  }

  /* ---------- 片段视频 ---------- */
  const generate = () => {
    if (!act || st.generating) return
    const id = act.id
    const refs = list.filter((f) => boardOf(f).on && boardOf(f).vers.length).map((f) => boardOf(f).vers[boardOf(f).cur])
    setStates((all) => ({ ...all, [id]: { ...all[id], generating: true } }))
    later(CLIP_MS, () => {
      setStates((all) => {
        const s = all[id]
        const c = makeClip(act, s.clips.length + 1, brief.params.resolution, s.voice, [], brief.params.model)
        return { ...all, [id]: { ...s, generating: false, clips: [...s.clips, { ...c, cover: refs[0] ?? c.cover }], selected: c.id } }
      })
      toast.success(`片段 ${act.no} 已生成新的片段视频${refs.length ? `，参考了 ${refs.length} 张画板` : ''}`)
    })
  }
  const clipOf = (id: string) => st?.clips.find((c) => c.id === id)
  const ops: ClipOps = {
    select: (id) => act && setStates((all) => ({ ...all, [act.id]: { ...all[act.id], selected: id } })),
    preview: (id) => {
      const c = clipOf(id)
      if (c) setPreview({ title: `片段 ${act.no} · ${c.label}`, src: c.src, cover: c.cover, clip: c, meta: [['生成时间', fmtStamp(c.createdAt)], ['模型', videoModelLabel(c.model)], ['分辨率', c.res], ['时长', `${c.duration}s`]] })
    },
    download: (id) => {
      const c = clipOf(id)
      if (c) download(c.src, `片段 ${act.no} · ${c.label}`)
    },
    save: (id) => {
      const c = clipOf(id)
      if (c) setSaving({ kind: 'video', file: c.src, src: c.cover, w: 720, h: 1280, duration: c.duration, format: 'MP4', name: `${brief.product?.name ?? '自主创作'} · 片段 ${act.no} ${c.label}`, desc: c.voiceSnap, meta: [['分辨率', c.res], ['时长', `${c.duration}s`], ['模型', videoModelLabel(c.model)]] })
    },
    // 删除生成结果；删除的是当前使用版本时改选剩余最新的一条（无原视频）
    remove: (id) => {
      if (!act) return
      setStates((all) => {
        const s = all[act.id]
        const clips = s.clips.filter((c) => c.id !== id)
        return { ...all, [act.id]: { ...s, clips, selected: s.selected === id ? (clips.at(-1)?.id ?? '') : s.selected } }
      })
      toast.success('已删除该视频')
    },
  }

  const generated = acts.filter((a) => states[a.id].clips.length > 0).length
  if (!act) return null

  return (
    <div hidden={hidden} className="ew-fade-in relative flex-col [&:not([hidden])]:flex" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="shrink-0 pb-3">
        <ActTabs acts={acts} states={states} active={act.id} onPick={setActive} />
      </div>
      {/* 两栏卡片铺满至页面底部（留 24px）；悬浮操作栏覆盖其上，仅在各自滚动内容末尾追加留白，滚到底时内容不被遮挡 */}
      <div className="flex min-h-0 flex-1 gap-4 pb-6">
        {/* 左栏：画板生成（卡片即滚动容器） */}
        <main aria-label="画板生成" className="flex min-w-0 flex-[13] flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
          <section key={act.id} className="anim-fade-up flex min-h-0 flex-1 flex-col px-5 pt-5">
            <p className="flex shrink-0 items-start gap-2 rounded-md bg-surface-2 px-3 py-2.5 text-[12px] leading-relaxed text-fg-3">
              <Info size={14} className="mt-0.5 shrink-0" />
              画板用于提前确认画面构图、人物站位与产品呈现；勾选的画板会作为参考图，生成片段视频时优先参考。
            </p>
            <header className="mt-5 mb-4 flex shrink-0 items-center justify-between gap-4">
              <SectionTitle icon={ImageIcon} title="画板生成">
                <span className="ml-1 truncate text-[12px] text-fg-3">
                  片段 {act.no} · {list.length} 个分镜
                </span>
              </SectionTitle>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-[12px] text-fg-3" title={`含资产绑定中该片段占用的 ${bound} 张图片`}>
                  已选画板{' '}
                  <span className="num font-semibold text-fg">
                    {picked + bound}/{list.length + bound}
                  </span>
                </span>
              </div>
            </header>
            {/* 画板列表：16:9 一行三列，列宽随卡片宽度伸缩、高度自适应；超出后仅列表纵向滚动（滚动条全局隐藏），末尾留白避开悬浮操作栏 */}
            <div className="min-h-0 flex-1 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE - 24 }}>
              <div className="grid grid-cols-3 gap-4">
              {list.map((f) => (
                <BoardCard key={f.id} no={frames.indexOf(f) + 1} frame={f} board={boardOf(f)} ratio={ratio} onGenerate={() => genBoard(f)} onToggle={() => patch(f.id, (b) => ({ on: !b.on }))} onPick={(v) => patch(f.id, () => ({ cur: v }))} onPreview={(src) => setLook({ src, title: `分镜 ${pad(frames.indexOf(f) + 1)} 画板` })} />
              ))}
              </div>
            </div>
          </section>
        </main>

        {/* 右栏（固定 500px = 片段视频卡片一行三列 3 × 148 + 2 × 12 + 内边距 32）：视频预览（16:9 按宽度自适应高度）+ 片段视频（占剩余高度，卡片换行纵向滚动） */}
        <aside aria-label="视频生成与预览" className="flex w-125 shrink-0 flex-col gap-4">
          {/* 视频预览：无卡片底与标题，预览框直接落在页面背景上 */}
          <section aria-label="视频预览" className="shrink-0">
            <div>
              <div className="grid aspect-video w-full place-items-center overflow-hidden rounded-md bg-surface-2">
                {clip ? (
                  /* 按视频原比例展示：宽高自适应，最大不超过 16:9 预览框（右栏宽 500px → 高 281.25px），横竖屏均完整可见 */
                  <video key={clip.id} src={clip.src} poster={clip.cover} controls playsInline aria-label={`片段 ${act.no} · ${clip.label}`} className="ew-fade-in block h-auto max-h-[calc(var(--spacing)*125*9/16)] w-auto max-w-full rounded-md bg-black object-contain" />
                ) : (
                  <span className="flex flex-col items-center gap-2.5 text-fg-3">
                    {st.generating ? <Loader2 size={28} className="animate-spin text-accent" /> : <Clapperboard size={28} />}
                    <span className="text-[13px]">{st.generating ? '片段视频生成中…' : '生成视频后在此预览'}</span>
                  </span>
                )}
              </div>
            </div>
          </section>
          <section className="flex min-h-0 flex-1 flex-col rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
            <header className="mb-3 shrink-0">
              <SectionTitle icon={Clapperboard} title="片段视频">
                <span className="ml-1 truncate text-[12px] text-fg-3">{st.generating ? '生成中，可切换到其他片段继续编辑' : '优先参考已勾选的画板生成；悬浮卡片可选择使用'}</span>
              </SectionTitle>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE - 24 - 16 }}>
              <ClipList act={act} state={st} onGenerate={generate} ops={ops} wrap orig={false} />
            </div>
          </section>
        </aside>
      </div>
      <FloatBar overlay step={STEP.clips} hint={`已生成 ${generated} / ${acts.length} 个片段，确认效果后进入剪辑合成`} onPrev={onPrev} onNext={onNext} extra={extra} />

      {/* 画板预览：纯媒体预览（图片直接落在遮罩上） */}
      <Modal open={!!look} onClose={() => setLook(null)} variant="bare" label={look?.title ?? '画板预览'}>
        {look && <img src={look.src} alt={look.title} className="pointer-events-auto block rounded-md object-contain shadow-[var(--shadow-4)]" style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)' }} />}
      </Modal>
      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
    </div>
  )
}

/**
 * 分镜画板卡片：未生成为深色空槽位（点击生成）→ 生成中加载 → 已生成大图；
 * 右上角圆形复选框（默认勾选，用于视频生成），悬浮出现「预览 / 重新生成」，底部为历史生成缩略图（当前版本主色描边）。
 */
function BoardCard({ no, frame, board, ratio, onGenerate, onToggle, onPick, onPreview }: { no: number; frame: Frame; board: Board; ratio: number; onGenerate: () => void; onToggle: () => void; onPick: (v: number) => void; onPreview: (src: string) => void }) {
  const label = `分镜 ${pad(no)}`
  const has = board.vers.length > 0
  const src = board.vers[board.cur]
  const tag = <span className="pointer-events-none absolute top-2 left-2 z-10 rounded-xs bg-black/55 px-1.5 text-[11px] leading-[18px] font-medium text-white">{label}</span>
  return (
    <article className="anim-fade-up min-w-0">
      {!has ? (
        <button
          type="button"
          onClick={onGenerate}
          disabled={board.busy}
          aria-label={`${label}：${board.busy ? '画板生成中' : '点击生成画板'}`}
          title={frame.plot}
          className="group relative grid w-full place-items-center overflow-hidden rounded-md border border-dashed border-line-2 bg-surface-2 text-fg-3 transition-colors outline-none hover:border-accent/60 hover:text-accent focus-visible:border-accent disabled:cursor-default disabled:border-transparent disabled:hover:text-fg-3"
          style={{ aspectRatio: ratio }}
        >
          {tag}
          {board.busy ? (
            <span role="status" className="skeleton absolute inset-0 flex flex-col items-center justify-center gap-2 text-[12px]">
              <Loader2 size={20} className="animate-spin text-accent" />
              画板生成中
            </span>
          ) : (
            <span className="flex flex-col items-center gap-2">
              <span className="grid size-9 place-items-center rounded-sm bg-surface-3 transition-colors group-hover:bg-accent-soft">
                <Plus size={18} />
              </span>
              <span className="text-[12px] font-medium">点击生成画板</span>
            </span>
          )}
        </button>
      ) : (
        <div className="group/b relative overflow-hidden rounded-md bg-surface-2" style={{ aspectRatio: ratio }}>
          <img key={src} src={src} alt={`${label}画板`} className="ew-fade-in size-full object-cover" />
          {tag}
          <button
            type="button"
            role="checkbox"
            aria-checked={board.on}
            aria-label={`${label}用于视频生成`}
            title={board.on ? '取消使用该画板' : '使用该画板生成视频'}
            onClick={onToggle}
            className={`absolute top-2 right-2 z-10 grid size-6 place-items-center rounded-full transition-colors outline-none focus-visible:ring-4 focus-visible:ring-accent/35 ${board.on ? 'bg-accent text-white' : 'bg-black/40 text-transparent ring-1 ring-white/70 hover:bg-black/60'}`}
          >
            <CheckIcon size={14} strokeWidth={3} />
          </button>
          {/* 悬浮遮罩：预览 / 重新生成 */}
          <div className={`absolute inset-0 flex items-center justify-center gap-2 bg-black/45 transition-opacity duration-200 ${board.busy ? 'opacity-100' : 'opacity-0 group-hover/b:opacity-100 group-focus-within/b:opacity-100'}`}>
            {board.busy ? (
              <span role="status" className="flex flex-col items-center gap-2 text-[12px] text-white">
                <Loader2 size={20} className="animate-spin" />
                重新生成中
              </span>
            ) : (
              <>
                <Btn v="secondary" s="sm" onClick={() => onPreview(src)}>
                  <Eye size={14} />
                  预览
                </Btn>
                <Btn v="secondary" s="sm" onClick={onGenerate}>
                  <RefreshCw size={14} />
                  重新生成
                </Btn>
              </>
            )}
          </div>
        </div>
      )}
      {/* 底部：已生成为历史缩略图，未生成为分镜画面剧情（两种状态高度一致） */}
      <div className="mt-2 h-11">
        {has ? (
          <div role="radiogroup" aria-label={`${label}历史画板`} className="flex h-full items-center gap-1.5 overflow-x-auto px-0.5">
            {board.vers.map((v, i) => (
              <button key={v + i} type="button" role="radio" aria-checked={i === board.cur} aria-label={`第 ${i + 1} 版`} onClick={() => onPick(i)} className={`h-9 shrink-0 overflow-hidden rounded-xs ring-2 transition-all outline-none focus-visible:ring-accent/60 ${i === board.cur ? 'ring-accent' : 'opacity-60 ring-transparent hover:opacity-100'}`} style={{ aspectRatio: ratio }}>
                <img src={v} alt="" className="size-full object-cover" />
              </button>
            ))}
            {board.busy && <span aria-hidden className="skeleton h-9 shrink-0 rounded-xs" style={{ aspectRatio: ratio }} />}
          </div>
        ) : (
          <p className="line-clamp-2 text-[12px] leading-relaxed text-fg-3" title={frame.plot}>
            {frame.plot}
          </p>
        )}
      </div>
    </article>
  )
}
