import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AudioWaveform, Btn, GitMerge, Mic, ScanFace, type LucideIcon, CreditBtn, Modal, ModalBody, ModalFoot, Repeat, TitleHead, CheckCircle2, Clapperboard, Field, Loader2, MediaBlank, Pause, Play, ScrollArea, Sparkles, Trash2, WxBean, WxMaterialLibrary, toast } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { useVoiceBrowse } from '@/pages/assets/voiceBrowse'
import { usePlayer, type Player } from '@/pages/toolbox/record/audio'
import { waveOf } from '@/pages/toolbox/record/store'
import { ClipList, OpsEditor, SectionTitle, type ClipOps } from './ActEditor'
import { fmtSec } from './analyze'
import type { Sources } from './ElementPanel'
import { MODELS } from './Picker'
import { modelOf, type Output } from './OutputSettings'
import { fmtStamp, genCost, makeClip, oid, type Act, type ActState, type GenClip, type Material } from './workshopData'

/* ================= 数据 ================= */

/** 口播音频（音色克隆抽卡结果） */
export type Audio = { id: string; label: string; voice: string; duration: number; wave: number[]; createdAt: number; /** 由哪条音频更换音色得到（内容不变） */ from?: string }
/** 克隆音色来源：画面中替换的数字人 / 素材库音色 */
export type VoiceSrc = { kind: 'human' | 'asset'; name: string; thumb?: string }
/** 专业模式单个片段的本地状态：子步骤 0 画面 · 1 口播 · 2 口型对齐；最终合成的片段视频仍存于 ActState.clips（供剪辑合成使用） */
export type FineState = {
  sub: number
  prompt: string
  visuals: GenClip[]
  visualGen: boolean
  audios: Audio[]
  audioGen: boolean
  voice: VoiceSrc | null
  /** 从素材库选择的音色（可多选，追加到待选列表） */
  assets: VoiceSrc[]
  /** 口型对齐选用的画面视频 / 口播音频 id（未选时默认最新一条） */
  video: string | null
  audio: string | null
  bgm: boolean
  model: string
  /** 音视频合并模式：全程口播 / 混合口播 */
  merge: MergeMode
}
export const initFine = (model: string): FineState => ({ sub: 0, prompt: '', visuals: [], visualGen: false, audios: [], audioGen: false, voice: null, assets: [], video: null, audio: null, bgm: false, model, merge: 'full' })

const GEN_MS = 4500
const CLONE_MS = 3000
const CLONE_COST = 10

/* ================= 工作台 ================= */

/**
 * 元素工坊 · 专业模式工作台（.ew-fine）：画面（生成静音视频）→ 口播 → 口型对齐（片段视频）自上而下一次完成，分为三张卡片。
 * 口型对齐使用上方两部分中选中的静音视频与口播音频；与页面底部全局悬浮操作栏（大步骤上一步 / 下一步）相互独立。
 * 生成任务按片段 id 回写，生成中切换片段不影响结果。
 */
export function FineStudio({
  act,
  st,
  fs,
  setFine,
  patchAct,
  defer,
  sources,
  humans,
  output,
  clipOps,
  onPreview,
  onFinal,
}: {
  act: Act
  st: ActState
  fs: FineState
  /** 按片段 id 更新专业模式状态（生成完成时片段可能已切换） */
  setFine: (id: string, f: (s: FineState) => FineState) => void
  patchAct: (p: Partial<ActState>) => void
  /** 页面级定时器（卸载时统一清理） */
  defer: (fn: () => void, ms: number) => void
  sources: Sources
  /** 本片段左栏已替换的数字人（可作为克隆音色来源） */
  humans: Material[]
  output: Output
  /** 口型对齐结果列表的操作（同原片段视频） */
  clipOps: ClipOps
  onPreview: (c: GenClip, label: string) => void
  /** 口型对齐生成：按所选模型生成片段视频 */
  onFinal: (model: string) => void
}) {
  const player = usePlayer()
  const set = (f: (s: FineState) => FineState) => setFine(act.id, f)

  const wrap = useRef<HTMLDivElement>(null)
  return (
    // 画面 → 口播 → 音视频合并模式 → 口型对齐：自上而下一次完成，分为四张卡片
    <div ref={wrap} aria-label="专业模式工作台" className="ew-fine relative space-y-4 pr-6">
      <section aria-label="画面" className={CARD}>
        <Visual act={act} st={st} fs={fs} set={set} patchAct={patchAct} defer={defer} sources={sources} output={output} onPreview={onPreview} />
      </section>
      <section aria-label="口播" className={CARD}>
        <Voice act={act} st={st} fs={fs} set={set} patchAct={patchAct} defer={defer} humans={humans} player={player} />
      </section>
      <section aria-label="音视频合并模式" className={CARD}>
        <MergePicker value={fs.merge} onChange={(merge) => set((s) => ({ ...s, merge }))} />
      </section>
      <section aria-label="口型对齐" className={CARD}>
        <LipSync act={act} st={st} fs={fs} clipOps={clipOps} onFinal={onFinal} />
      </section>
      {/* 置于末尾：绝对定位于右侧 24px 槽位（pr-6），不影响 space-y 间距 */}
      <StepRail wrap={wrap} />
    </div>
  )
}

/* ================= 右侧极简进度指示器 ================= */

const RAIL = ['01 画面生成', '02 选择音色', '03 合并模式', '04 口型对齐']
/** 最近的纵向滚动容器（页面内容区）；找不到时以窗口为视口 */
function scrollParent(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if (o === 'auto' || o === 'scroll') return p
  }
  return null
}

/**
 * 三张卡片右侧留出 24px 槽位，指示器悬浮在页面背景上（不压在卡片上）的 3 个圆角矩形：
 * - 垂直位置始终居中于三张卡片「当前可见部分」，卡片完全滚出视口时隐藏；
 * - IntersectionObserver 监听三张卡片，可见面积最大者高亮（主色 + 拉伸 + 微弱发光）；
 * - 悬停矩形时在左侧显示步骤名称气泡。
 */
function StepRail({ wrap }: { wrap: React.RefObject<HTMLDivElement | null> }) {
  const [y, setY] = useState<number | null>(null)
  const [active, setActive] = useState(0)
  const [bottom, setBottom] = useState(false) // 三张卡片已滚动到底：高亮最后一个节点
  useEffect(() => {
    const root = wrap.current
    if (!root) return
    const sp = scrollParent(root)
    const cards = [...root.querySelectorAll<HTMLElement>(':scope > section')]
    let raf = 0
    // 可见区域中心：卡片区与视口（滚动容器）的交集
    const place = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = root.getBoundingClientRect()
        const v = sp ? sp.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }
        const top = Math.max(r.top, v.top),
          bot = Math.min(r.bottom, v.bottom)
        setY(bot - top > 0 ? (top + bot) / 2 - r.top : null)
        // 卡片底部已进入视口（且顶部已滚出）或滚动容器已到底：等同点击第三个节点
        const atEnd = sp ? sp.scrollTop + sp.clientHeight >= sp.scrollHeight - 2 : window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
        setBottom((r.bottom <= v.bottom + 1 && r.top < v.top) || (atEnd && r.top < v.top))
      })
    }
    const seen = new Map<Element, number>()
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => seen.set(e.target, e.intersectionRect.height))
        let best = 0
        cards.forEach((c, i) => (seen.get(c) ?? 0) > (seen.get(cards[best]) ?? 0) && (best = i))
        setActive(best)
      },
      { root: sp, threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    )
    cards.forEach((c) => io.observe(c))
    const ro = new ResizeObserver(place)
    ro.observe(root)
    const target: HTMLElement | Window = sp ?? window
    target.addEventListener('scroll', place, { passive: true })
    window.addEventListener('resize', place)
    place()
    return () => (cancelAnimationFrame(raf), io.disconnect(), ro.disconnect(), target.removeEventListener('scroll', place), window.removeEventListener('resize', place))
  }, [wrap])
  const go = (i: number) => wrap.current?.querySelectorAll<HTMLElement>(':scope > section')[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (y === null) return null
  return (
    <nav aria-label="专业模式步骤" className="pointer-events-none absolute right-0 z-10 flex -translate-y-1/2 flex-col items-center gap-1.5" style={{ top: y }}>
      {RAIL.map((label, i) => {
        const on = i === (bottom ? RAIL.length - 1 : active)
        return (
          <button key={label} type="button" onClick={() => go(i)} aria-label={label} aria-current={on ? 'step' : undefined} className="group/rail pointer-events-auto relative grid w-3 place-items-center py-0.5 outline-none">
            <span className={`block w-1 rounded-full transition-[height,background-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-ui8)] ${on ? 'h-6 bg-accent shadow-[var(--glow-accent)]' : 'h-2.5 bg-fg-3/25 group-hover/rail:bg-fg-3/50'}`} />
            <span role="tooltip" className="pointer-events-none absolute top-1/2 right-full mr-2 -translate-y-1/2 translate-x-1 rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] ring-1 ring-line transition-[opacity,translate] duration-[var(--dur-fast)] group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-0 group-focus-visible/rail:opacity-100">
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

/** 三张卡片的统一外观 */
const CARD = 'space-y-6 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]'

/** 原视频的静音版本：作为「生成静音视频」列表的第一项，可直接用于口型对齐 */
const origClip = (act: Act): GenClip => ({ id: 'orig', src: act.clip ?? '', cover: act.cover ?? '', duration: act.end - act.start, label: '原视频', createdAt: 0, model: '', res: '', voiceSnap: '', opsSnap: [] })
/** 口型对齐使用的画面 / 音频：已选优先，否则取最新一条（画面无生成结果时为原视频静音版） */
const pickedVideo = (act: Act, fs: FineState) => (fs.video === 'orig' ? origClip(act) : (fs.visuals.find((v) => v.id === fs.video) ?? fs.visuals[fs.visuals.length - 1] ?? origClip(act)))
const pickedAudio = (fs: FineState) => fs.audios.find((a) => a.id === fs.audio) ?? fs.audios[fs.audios.length - 1]

type StepProps = { act: Act; st: ActState; fs: FineState; set: (f: (s: FineState) => FineState) => void }

/* ================= 步骤 1 · 画面 ================= */

function Visual({ act, st, fs, set, patchAct, defer, sources, output, onPreview }: StepProps & { patchAct: (p: Partial<ActState>) => void; defer: (fn: () => void, ms: number) => void; sources: Sources; output: Output; onPreview: (c: GenClip, label: string) => void }) {
  const generate = () => {
    if (fs.visualGen) return
    // 以点击时的元素操作与口播为准
    const snap = { voice: st.voice, ops: st.ops.map((o) => ({ ...o })) }
    set((s) => ({ ...s, visualGen: true }))
    defer(() => {
      set((s) => ({ ...s, visualGen: false, visuals: [...s.visuals, makeClip(act, s.visuals.length + 1, output.res, snap.voice, snap.ops, modelOf(output.model).name)] }))
      toast.success(`片段 ${act.no} 已生成新的画面视频`)
    }, GEN_MS)
  }
  const cur = pickedVideo(act, fs)
  const noop = () => {}
  const ops: ClipOps = {
    select: noop,
    download: noop,
    save: noop,
    preview: (id) => {
      const c = fs.visuals.find((x) => x.id === id)
      if (c) onPreview(c, `画面 ${c.label}`)
    },
    remove: (id) => (set((s) => ({ ...s, visuals: s.visuals.filter((c) => c.id !== id), video: s.video === id ? null : s.video })), toast.success('已删除该静音视频')),
  }
  return (
    <>
      <OpsEditor ops={st.ops} onChange={(o) => patchAct({ ops: o })} sources={sources} />
      <div>
        <div className="mb-3">
          <SectionTitle icon={Clapperboard} title="生成视频画面">
            <span className="ml-1 truncate text-[12px] text-fg-3">此处生成的视频为静音视频，用来确认视频画面是否符合预期</span>
          </SectionTitle>
        </div>
        {/* 生成按钮固定在左侧；右侧首项为原视频静音版，卡片悬浮播放预览、点击选择（同口型对齐选择视频） */}
        <div className="-m-1 flex items-start">
          <div className="m-1 mr-2 shrink-0">
            <button onClick={generate} disabled={fs.visualGen} className="flex aspect-[3/4] w-[148px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-accent/50 bg-accent-soft text-accent transition-colors hover:border-accent hover:bg-accent/20 disabled:cursor-not-allowed disabled:border-line-2 disabled:bg-surface-2 disabled:text-fg-3">
              {fs.visualGen ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
              <span className="text-[13px] font-semibold">{fs.visualGen ? '生成中...' : '生成视频画面'}</span>
              <span className="num inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[12px] font-bold text-fg-2">
                <WxBean size={16} />
                {genCost(act)}
              </span>
            </button>
          </div>
          <ScrollArea axis="x" className="min-w-0 flex-1">
            <div role="radiogroup" aria-label="选择静音视频" className="flex w-max items-start gap-3 p-1">
              {[origClip(act), ...fs.visuals].map((v) => (
                <VideoOption key={v.id} c={v} on={v.id === cur.id} onPick={() => set((s) => ({ ...s, video: v.id }))} onPlay={() => onPreview(v, v.id === 'orig' ? '原视频（静音）' : `画面 ${v.label}`)} onRemove={v.id === 'orig' ? undefined : () => ops.remove?.(v.id)} />
              ))}
              {fs.visualGen && (
                <div className="w-[148px] shrink-0" role="status" aria-label="静音视频生成中">
                  <div className="skeleton flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md text-[12px] text-fg-3">
                    <Loader2 size={16} className="animate-spin" />
                    生成 {fs.visuals.length + 1}
                  </div>
                  <div className="skeleton mt-2 h-3.5 w-24 rounded-xs" />
                  <div className="skeleton mt-1.5 h-3 w-16 rounded-xs" />
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </>
  )
}

/* ================= 步骤 2 · 口播 ================= */

function Voice({ act, st, fs, set, patchAct, defer, humans, player }: StepProps & { patchAct: (p: Partial<ActState>) => void; defer: (fn: () => void, ms: number) => void; humans: Material[]; player: Player }) {
  const [picking, setPicking] = useState(false)
  // 选择音色弹窗内容同新建数字人 · 选择音色抽屉（系统预设 / 自定义分组 + 音色筛选 + 试听）
  const voiceBrowse = useVoiceBrowse(picking)
  /** 更换音色：所选音频与弹窗内选中的新音色 */
  const [revoice, setRevoice] = useState<Audio | null>(null)
  const [next, setNext] = useState<VoiceSrc | null>(null)
  const doRevoice = () => {
    const src = revoice
    if (!src || !next || fs.audioGen) return
    const voice = next.name
    setRevoice(null)
    set((s) => ({ ...s, audioGen: true }))
    defer(() => {
      // 只更换音色：时长与波形（音频内容）沿用原音频
      set((s) => ({ ...s, audioGen: false, audios: [...s.audios, { id: oid('aud'), label: `音频 ${s.audios.length + 1}`, voice, duration: src.duration, wave: src.wave, createdAt: Date.now(), from: src.label }] }))
      toast.success(`已将「${src.label}」更换为「${voice}」音色`)
    }, CLONE_MS)
  }
  // 选项：本片段替换的数字人 + 已从素材库选择的音色
  const options: VoiceSrc[] = [...humans.map((h) => ({ kind: 'human' as const, name: h.name, thumb: h.thumb })), ...fs.assets]
  const isOn = (v: VoiceSrc) => fs.voice?.kind === v.kind && fs.voice.name === v.name
  const clone = () => {
    if (!fs.voice) return toast.warning('请先选择克隆音色')
    if (!st.voice.trim()) return toast.warning('请先填写口播文案')
    if (fs.audioGen) return
    const voice = fs.voice.name
    // 时长按口播字数估算（约 4.5 字 / 秒），不超过片段时长的 1.5 倍
    const duration = Math.max(2, Math.min(Math.round(st.voice.length / 4.5), Math.round((act.end - act.start) * 1.5)))
    set((s) => ({ ...s, audioGen: true }))
    defer(() => {
      set((s) => {
        const n = s.audios.length + 1
        return { ...s, audioGen: false, audios: [...s.audios, { id: oid('aud'), label: `音频 ${n}`, voice, duration, wave: waveOf(n * 7 + act.no, 40), createdAt: Date.now() }] }
      })
      toast.success(`片段 ${act.no} 已生成新的口播音频`)
    }, CLONE_MS)
  }
  return (
    <>
      <div>
        <div className="mb-3">
          <SectionTitle icon={AudioWaveform} title="生成口播音频">
            <span className="ml-1 truncate text-[12px] text-fg-3">选择数字人或素材库音色，克隆后按口播文案生成音频</span>
          </SectionTitle>
        </div>
        {/* 口播文案：已带入原口播，可修改后用于音色克隆 */}
        <Field kind="textarea" rows={3} className="mb-3 [&>label]:hidden" value={st.voice} onChange={(v) => patchAct({ voice: v })} placeholder="请输入口播文案（已带入原口播，可修改后用于音色克隆）..." max={300} />
        {/* 待选音色：「从素材库选择」固定在最左侧，音色选项超出后横向滚动 */}
        <div className="flex items-stretch gap-2.5">
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex h-14 shrink-0 items-center gap-2 rounded-md border border-dashed border-line-2 px-4 text-[13px] font-medium text-fg-2 outline-none transition-colors duration-200 hover:border-accent/70 hover:text-accent focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20"
          >
            <WxMaterialLibrary size={16} />
            选择音色
          </button>
          {options.length > 0 && (
            <ScrollArea axis="x" className="-my-1 min-w-0 flex-1">
              <div role="radiogroup" aria-label="克隆音色" className="flex w-max gap-2.5 px-px py-1">
                {options.map((v) => (
                  <VoiceOption key={`${v.kind}:${v.name}`} v={v} on={isOn(v)} onPick={() => set((s) => ({ ...s, voice: v }))} />
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
        <div className="mt-4">
          <AudioList
            lead={
              <button type="button" onClick={clone} disabled={fs.audioGen} className="flex h-32 w-[148px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-accent/50 bg-accent-soft text-accent transition-colors hover:border-accent hover:bg-accent/20 disabled:cursor-not-allowed disabled:border-line-2 disabled:bg-surface-2 disabled:text-fg-3">
                {fs.audioGen ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
                <span className="text-[13px] font-semibold">{fs.audioGen ? '生成中...' : '生成口播'}</span>
                <span className="num inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[12px] font-bold text-fg-2">
                  <WxBean size={16} />
                  {CLONE_COST}
                </span>
              </button>
            }
            audios={fs.audios}
            generating={fs.audioGen}
            player={player}
            pick={{ value: pickedAudio(fs)?.id, onChange: (id) => set((s) => ({ ...s, audio: id })) }}
            onRevoice={(a) => (setNext(null), setRevoice(a))}
            onRemove={(id) => (player.stop(), set((s) => ({ ...s, audios: s.audios.filter((a) => a.id !== id), audio: s.audio === id ? null : s.audio })), toast.success('已删除该音频'))} />
        </div>
      </div>
      {/* 宽度保证一行至少三张音色卡片（3 × 240 + 间距 + 内边距） */}
      <Modal open={!!revoice} onClose={() => setRevoice(null)} width={800} label="更换音色">
        <TitleHead title={`更换音色 · ${revoice?.label ?? ''}`} />
        <ModalBody>
          <p className="mb-3 text-[12px] text-fg-3">
            保持「{revoice?.label}」的口播内容不变，仅替换为新的音色；当前音色：<span className="text-fg-2">{revoice?.voice}</span>
          </p>
          {options.length ? (
            <div role="radiogroup" aria-label="选择新音色" className="grid grid-cols-3 gap-2.5">
              {options.map((v) => (
                <VoiceOption key={`${v.kind}:${v.name}`} v={v} on={next?.kind === v.kind && next.name === v.name} onPick={() => setNext(v)} />
              ))}
            </div>
          ) : (
            <p className="rounded-md bg-surface-2 px-4 py-6 text-center text-[13px] text-fg-3">暂无可选音色，请先点击「选择音色」从素材库选择音色</p>
          )}
        </ModalBody>
        <ModalFoot>
          <Btn v="ghost" onClick={() => setRevoice(null)}>
            取消
          </Btn>
          <CreditBtn label="重新生成" cost={CLONE_COST} disabled={!next || next.name === revoice?.voice || fs.audioGen} onClick={doRevoice} />
        </ModalFoot>
      </Modal>
      <MaterialPickerModal
        open={picking}
        onClose={() => setPicking(false)}
        kind="voice"
        multi
        max={Infinity}
        title="从素材库选择音色"
        browse={voiceBrowse}
        onPick={(list) => {
          setPicking(false)
          if (!list.length) return
          const picked = list.map((a): VoiceSrc => ({ kind: 'asset', name: a.name }))
          // 追加到待选列表（同名去重），并选中最后一个
          set((s) => ({ ...s, assets: [...s.assets, ...picked.filter((p) => !s.assets.some((x) => x.name === p.name))], voice: picked[picked.length - 1] }))
        }}
      />
    </>
  )
}

/** 克隆音色选项：头像 / 音色图标 + 名称 + 来源，选中时主题色描边 */
function VoiceOption({ v, on, onPick }: { v: VoiceSrc; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`relative flex h-14 max-w-[240px] items-center gap-2.5 rounded-md pr-9 pl-2 text-left outline-none transition-[background-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'bg-accent-soft ring-1 ring-accent' : 'bg-surface-2 ring-1 ring-line hover:bg-surface-3'}`}
    >
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-3 text-accent">{v.thumb ? <img src={v.thumb} alt="" className="size-full object-cover" /> : <AudioWaveform size={20} />}</span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold text-fg">{v.name}</span>
        <span className="block truncate text-[11px] text-fg-3">{v.kind === 'human' ? '数字人音色' : '素材库音色'}</span>
      </span>
      <span aria-hidden className="absolute top-1/2 right-3 grid size-4 -translate-y-1/2 place-items-center">
        {on ? <CheckCircle2 size={16} variant="solid" className="text-accent" /> : <span className="size-3.5 rounded-full ring-1 ring-line-2" />}
      </span>
    </button>
  )
}

/** 音频抽卡列表：横向滚动；生成中在末尾显示占位 */
/** lead：固定在最左侧、不随列表滚动的内容（如「音色克隆」生成按钮，与音频卡片同高 128） */
function AudioList({ audios, generating, player, onRemove, onRevoice, pick, lead }: { audios: Audio[]; generating: boolean; player: Player; onRemove?: (id: string) => void; onRevoice?: (a: Audio) => void; pick?: { value: string | undefined; onChange: (id: string) => void }; lead?: ReactNode }) {
  const list =
    !audios.length && !generating ? (
      <div className="grid h-32 min-w-0 flex-1 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">暂无口播音频，选择音色后点击左侧「生成口播」生成</div>
    ) : (
      <AudioScroll audios={audios} generating={generating} player={player} onRemove={onRemove} onRevoice={onRevoice} pick={pick} />
    )
  if (!lead) return list
  return (
    <div className="flex items-start gap-3">
      {lead}
      {list}
    </div>
  )
}

function AudioScroll({ audios, generating, player, onRemove, onRevoice, pick }: { audios: Audio[]; generating: boolean; player: Player; onRemove?: (id: string) => void; onRevoice?: (a: Audio) => void; pick?: { value: string | undefined; onChange: (id: string) => void } }) {
  return (
    <ScrollArea axis="x" className="-m-1 min-w-0 flex-1">
      <div role={pick ? 'radiogroup' : undefined} aria-label={pick ? '选择口播音频' : undefined} className="flex w-max items-stretch gap-3 p-1">
        {audios.map((a) => (
          <AudioCard key={a.id} a={a} player={player} onRemove={onRemove && (() => onRemove(a.id))} onRevoice={onRevoice && (() => onRevoice(a))} on={pick ? pick.value === a.id : undefined} onPick={pick && (() => pick.onChange(a.id))} />
        ))}
        {generating && (
          <div role="status" aria-label="音频生成中" className="skeleton flex h-32 w-[240px] shrink-0 items-center justify-center gap-2 rounded-md text-[12px] text-fg-3">
            <Loader2 size={16} className="animate-spin" />
            音频 {audios.length + 1} 生成中
          </div>
        )}
      </div>
    </ScrollArea>
  )
}

/** 音频卡片：播放 / 暂停 + 名称 + 音色 · 时长 + 波形进度；可删除、可更换音色（右上角）；pick 时整卡可选 */
function AudioCard({ a, player, onRemove, onRevoice, on, onPick }: { a: Audio; player: Player; onRemove?: () => void; onRevoice?: () => void; on?: boolean; onPick?: () => void }) {
  const track = { id: a.id, duration: a.duration }
  const playing = player.isOn(a.id)
  const t = player.timeOf(a.id)
  const pct = a.duration ? t / a.duration : 0
  return (
    <div className={`group/a anim-fade-up relative h-32 w-[240px] shrink-0 rounded-md p-3 transition-[background-color,box-shadow] duration-200 ${on ? 'bg-accent-soft ring-1 ring-accent' : 'bg-surface-2 ring-1 ring-transparent'} ${onPick ? 'cursor-pointer hover:ring-line-2' : ''}`} onClick={onPick}>
      {onPick && (
        <button type="button" role="radio" aria-checked={!!on} aria-label={`选择${a.label}`} onClick={(e) => (e.stopPropagation(), onPick())} className="absolute top-3 right-3 grid size-4 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/40">
          {on ? <CheckCircle2 size={16} variant="solid" className="text-accent" /> : <span className="size-3.5 rounded-full ring-1 ring-line-2" />}
        </button>
      )}
      <div className={`flex items-center gap-2.5 ${onPick ? 'pr-6' : ''}`}>
        <button type="button" aria-label={playing ? `暂停${a.label}` : `试听${a.label}`} onClick={(e) => (e.stopPropagation(), player.toggle(track))} className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-white outline-none transition-transform duration-150 active:scale-95 focus-visible:ring-4 focus-visible:ring-accent/25">
          {playing ? <Pause size={16} /> : <Play size={16} className="translate-x-px" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-fg">{a.label}</div>
          <div className="truncate text-[11px] text-fg-3" title={a.from ? `由${a.from}更换音色` : undefined}>
            {a.voice} · <span className="num">{fmtSec(a.duration)}</span>
          </div>
        </div>
      </div>
      <div aria-hidden className="mt-2.5 flex h-7 items-center gap-[2px]">
        {a.wave.map((v, i) => (
          <span key={i} className={`flex-1 rounded-full transition-colors duration-150 ${(i + 0.5) / a.wave.length <= pct ? 'bg-accent' : 'bg-fg-3/30'}`} style={{ height: `${v * 100}%` }} />
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-fg-3">
        <span>{fmtStamp(a.createdAt)}</span>
        <span className="flex items-center gap-0.5">
        {onRevoice && (
          <button type="button" onClick={(e) => (e.stopPropagation(), onRevoice())} aria-label={`更换${a.label}的音色`} title="更换音色" className="grid size-6 place-items-center rounded-xs opacity-0 transition-[opacity,color,background-color] duration-200 group-hover/a:opacity-100 hover:bg-accent/10 hover:text-accent focus-visible:opacity-100">
            <Repeat size={14} />
          </button>
        )}
        {onRemove && (
          <button type="button" onClick={(e) => (e.stopPropagation(), onRemove())} aria-label={`删除${a.label}`} title="删除" className="grid size-6 place-items-center rounded-xs opacity-0 transition-[opacity,color,background-color] duration-200 group-hover/a:opacity-100 hover:bg-danger/15 hover:text-danger focus-visible:opacity-100">
            <Trash2 size={14} />
          </button>
        )}
        </span>
      </div>
    </div>
  )
}

/* ================= 步骤 3 · 音视频合并模式 ================= */

export type MergeMode = 'full' | 'mixed'
const MERGES: { id: MergeMode; name: string; desc: string; icon: LucideIcon }[] = [
  { id: 'full', name: '全程口播模式', desc: '适合开始就露出嘴说口播的视频，适合全程人物说话的视频', icon: ScanFace },
  { id: 'mixed', name: '混合口播模式', desc: '适合开头有口播但没露出嘴的视频，纯口播时精细度略低', icon: Mic },
]

/** 两张单选卡片（图标 + 标题 + 说明），外观同选择爆款的复刻模式卡片 */
function MergePicker({ value, onChange }: { value: MergeMode; onChange: (m: MergeMode) => void }) {
  return (
    <div>
      <div className="mb-3">
        <SectionTitle icon={GitMerge} title="音视频合并模式" />
      </div>
      <div role="radiogroup" aria-label="音视频合并模式" className="grid grid-cols-2 gap-3">
        {MERGES.map((m) => {
          const on = m.id === value
          const I = m.icon
          return (
            <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(m.id)} className={`relative flex w-full items-start gap-3 rounded-md p-3 pr-9 text-left outline-none transition-[background-color,box-shadow] duration-200 ease-[var(--ease-ui8)] focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? 'bg-accent-soft ring-1 ring-accent shadow-[var(--shadow-glow)]' : 'bg-surface-2 ring-1 ring-line hover:bg-surface-3 hover:ring-line-2'}`}>
              <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-md transition-colors duration-200 ${on ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>
                <I size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-fg">{m.name}</span>
                <span className="mt-0.5 block text-[12px] leading-5 text-fg-3">{m.desc}</span>
              </span>
              <span aria-hidden className="absolute top-3 right-3 grid size-4 place-items-center">
                {on ? <CheckCircle2 size={16} variant="solid" className="text-accent" /> : <span className="size-3.5 rounded-full ring-1 ring-line-2" />}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ================= 步骤 4 · 口型对齐 ================= */

function LipSync({ act, st, fs, clipOps, onFinal }: { act: Act; st: ActState; fs: FineState; clipOps: ClipOps; onFinal: (model: string) => void }) {
  const model = MODELS.find((m) => m.id === fs.model) ?? MODELS[0]
  // 使用上方「生成静音视频」与「口播」中选中的卡片
  const generate = () => {
    if (!pickedAudio(fs)) return toast.warning('请先在「口播」中克隆生成口播音频')
    onFinal(model.name)
  }
  return (
    <div>
      <div className="mb-3">
        <SectionTitle icon={Clapperboard} title="片段视频" />
      </div>
      <ClipList act={act} state={st} onGenerate={generate} ops={clipOps} />
    </div>
  )
}

/** 静音视频选项（3:4 缩略图），选中时主题色描边 + 对勾；悬浮缩略图出现播放按钮，点击打开纯媒体预览 */
function VideoOption({ c, on, onPick, onPlay, onRemove }: { c: GenClip; on: boolean; onPick: () => void; onPlay: () => void; onRemove?: () => void }) {
  const orig = c.id === 'orig'
  return (
    <div className="group/v relative w-[148px] shrink-0">
      <button type="button" role="radio" aria-checked={on} aria-label={orig ? '选择原视频（静音）' : `选择画面 ${c.label}`} onClick={onPick} className="group w-[148px] shrink-0 text-left outline-none">
        <span className={`relative block aspect-[3/4] overflow-hidden rounded-md bg-surface-2 transition-shadow duration-200 group-focus-visible:ring-2 group-focus-visible:ring-accent/40 ${on ? 'ring-2 ring-accent' : 'opacity-80 group-hover:opacity-100'}`}>
          {c.cover ? <img src={c.cover} alt="" className="size-full object-cover" /> : <MediaBlank size={24} />}
          <span aria-hidden className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-surface">
            {on ? <CheckCircle2 size={16} variant="solid" className="text-accent" /> : <span className="size-3.5 rounded-full ring-1 ring-line-2" />}
          </span>
        </span>
        <span className={`mt-1.5 block truncate text-[12px] ${on ? 'font-semibold text-fg' : 'text-fg-2'} ${onRemove ? 'pr-7' : ''}`}>{orig ? '原视频（静音）' : `画面 ${c.label.replace('生成 ', '')}`}</span>
        <span className="block truncate text-[11px] text-fg-3">{orig ? fmtRange(c.duration) : fmtStamp(c.createdAt)}</span>
      </button>
      <button type="button" onClick={onPlay} aria-label={`播放${orig ? '原视频' : `画面 ${c.label}`}`} title="播放预览" className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-[calc(50%+20px)] place-items-center rounded-full bg-[var(--glass)] text-fg opacity-0 backdrop-blur-md outline-none transition-opacity duration-200 group-hover/v:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/40">
        <Play size={16} variant="solid" />
      </button>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`删除画面 ${c.label}`} title="删除" className="absolute right-0 bottom-3 grid size-6 place-items-center rounded-xs text-fg-3 opacity-0 transition-[opacity,color,background-color] duration-200 group-hover/v:opacity-100 hover:bg-danger/15 hover:text-danger focus-visible:opacity-100">
          <Trash2 size={14} />
        </button>
      )}
    </div>
  )
}

const fmtRange = (d: number) => `静音 · ${fmtSec(d)}`
