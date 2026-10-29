import { useState, type ReactNode } from 'react'
import { AudioWaveform, Btn, Check, CreditBtn, Modal, ModalBody, ModalFoot, Repeat, TitleHead, CheckCircle2, ChevronLeft, ChevronRight, Clapperboard, ConfirmModal, Field, Film, Loader2, MediaBlank, Mic, Music, Pause, Play, ScrollArea, SlidersHorizontal, Sparkles, Trash2, Wand2, WxBean, WxMaterialLibrary, toast } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { usePlayer, type Player } from '@/pages/toolbox/record/audio'
import { waveOf } from '@/pages/toolbox/record/store'
import { ClipList, OpsEditor, SectionTitle, type ClipOps } from './ActEditor'
import { fmtSec } from './analyze'
import type { Sources } from './ElementPanel'
import { MODELS, ModelCard } from './Picker'
import { modelOf, type Output } from './OutputSettings'
import { fmtStamp, makeClip, oid, type Act, type ActState, type GenClip, type Material } from './workshopData'

/* ================= 数据 ================= */

/** 口播音频（音色克隆抽卡结果） */
export type Audio = { id: string; label: string; voice: string; duration: number; wave: number[]; createdAt: number; /** 由哪条音频更换音色得到（内容不变） */ from?: string }
/** 克隆音色来源：画面中替换的数字人 / 素材库音色 */
export type VoiceSrc = { kind: 'human' | 'asset'; name: string; thumb?: string }
/** 精细模式单个片段的本地状态：子步骤 0 画面 · 1 口播 · 2 口型对齐；最终合成的片段视频仍存于 ActState.clips（供剪辑合成使用） */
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
}
export const initFine = (model: string): FineState => ({ sub: 0, prompt: '', visuals: [], visualGen: false, audios: [], audioGen: false, voice: null, assets: [], video: null, audio: null, bgm: false, model })

const SUBS = ['画面', '口播', '口型对齐']
const GEN_MS = 4500
const CLONE_MS = 3000
const CLONE_COST = 10
const BGM = { name: '轻快律动', sub: '默认配乐 · 自动匹配片段节奏', duration: 30 }

/* ================= 工作台 ================= */

/**
 * 元素工坊 · 精细模式工作台（.ew-fine）：将「一键生成」拆为 画面 → 口播 → 口型对齐 三个片段内子步骤。
 * 子步骤条与前进 / 后退按钮都在本卡片内部，与页面底部全局悬浮操作栏（大步骤上一步 / 下一步）相互独立。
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
  /** 按片段 id 更新精细模式状态（生成完成时片段可能已切换） */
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
  const [cancel, setCancel] = useState(false)
  const set = (f: (s: FineState) => FineState) => setFine(act.id, f)
  const go = (sub: number) => (player.stop(), set((s) => ({ ...s, sub })))
  const pristine = fs.sub === 0 && !fs.prompt && !fs.visuals.length && !fs.visualGen && !fs.audios.length

  // 子步骤内容
  let body: ReactNode
  let hint: ReactNode
  let nav: ReactNode
  if (fs.sub === 0) {
    body = <Visual act={act} st={st} fs={fs} set={set} patchAct={patchAct} defer={defer} sources={sources} output={output} onPreview={onPreview} />
    hint = fs.visuals.length ? `已生成 ${fs.visuals.length} 条画面视频，可进入口播配置` : '生成至少 1 条画面视频后，可进入下一步'
    nav = (
      <Btn disabled={!fs.visuals.length} onClick={() => go(1)}>
        下一步：配置口播
        <ChevronRight size={16} />
      </Btn>
    )
  } else if (fs.sub === 1) {
    body = <Voice act={act} st={st} fs={fs} set={set} patchAct={patchAct} defer={defer} humans={humans} player={player} />
    hint = fs.audios.length ? `已生成 ${fs.audios.length} 条口播音频，可进入口型对齐` : '克隆生成至少 1 条口播音频后，可进入下一步'
    nav = (
      <>
        <Btn v="secondary" onClick={() => go(0)}>
          <ChevronLeft size={16} />
          上一步
        </Btn>
        <Btn disabled={!fs.audios.length} onClick={() => go(2)}>
          下一步：口型对齐
          <ChevronRight size={16} />
        </Btn>
      </>
    )
  } else {
    body = <LipSync act={act} st={st} fs={fs} set={set} player={player} clipOps={clipOps} onFinal={onFinal} onPreview={onPreview} />
    hint = '选择画面视频与口播音频后，点击「生成片段视频」完成口型对齐'
    nav = (
      <Btn v="secondary" onClick={() => go(1)}>
        <ChevronLeft size={16} />
        上一步：配置口播
      </Btn>
    )
  }

  return (
    <section aria-label="精细模式工作台" className="ew-fine rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      <SubSteps cur={fs.sub} />
      <div key={fs.sub} className="anim-fade-up mt-6 space-y-6">
        {body}
      </div>
      {/* 卡片内操作区：仅取消 + 子步骤前进 / 后退（与底部全局悬浮栏的大步骤操作隔离） */}
      <footer className="mt-6 flex items-center gap-2">
        <span className="mr-auto min-w-0 truncate text-[12px] text-fg-3">{hint}</span>
        <Btn v="ghost" disabled={pristine} onClick={() => setCancel(true)}>
          取消
        </Btn>
        {nav}
      </footer>
      <ConfirmModal
        open={cancel}
        onClose={() => setCancel(false)}
        tone="warning"
        title="放弃当前片段的精细模式进度？"
        desc="已生成的画面视频、口播音频与合成配置将被清空，并回到「画面」步骤；已生成的片段视频会保留。"
        confirm="放弃进度"
        onConfirm={() => {
          player.stop()
          setFine(act.id, () => initFine(fs.model))
          toast.info(`片段 ${act.no} 已回到「画面」步骤`)
        }}
      />
    </section>
  )
}

/** 子步骤条（规范 L1 · 仅步骤数 · 分段条）：左右拉通与卡片内容区同宽；左侧当前步骤名称，右侧步骤数 */
function SubSteps({ cur }: { cur: number }) {
  const n = SUBS.length
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[14px] font-semibold text-fg">{SUBS[cur]}</span>
        <span className="text-[13px] font-semibold text-fg">
          <span className="num text-[15px]">{cur + 1}</span>
          <span className="text-fg-3"> / {n}</span>
        </span>
      </div>
      <div className="flex gap-1.5" role="progressbar" aria-label="精细模式步骤" aria-valuemin={1} aria-valuemax={n} aria-valuenow={cur + 1} aria-valuetext={`第 ${cur + 1} 步，共 ${n} 步：${SUBS[cur]}`}>
        {SUBS.map((s, i) => (
          <span key={s} className={`h-1 flex-1 rounded-full transition-colors duration-300 ease-[var(--ease-ui8)] ${i < cur ? 'bg-accent' : i === cur ? 'bg-accent/45' : 'bg-surface-3'}`} />
        ))}
      </div>
    </div>
  )
}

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
  const noop = () => {}
  const ops: ClipOps = {
    select: noop,
    download: noop,
    save: noop,
    preview: (id) => {
      const c = fs.visuals.find((x) => x.id === id)
      if (c) onPreview(c, `画面 ${c.label}`)
    },
    remove: (id) => (set((s) => ({ ...s, visuals: s.visuals.filter((c) => c.id !== id), video: s.video === id ? null : s.video })), toast.success('已删除该画面视频')),
  }
  return (
    <>
      <OpsEditor ops={st.ops} onChange={(o) => patchAct({ ops: o })} sources={sources} />
      <div>
        <div className="mb-3">
          <SectionTitle icon={Wand2} title="整体提示词" />
        </div>
        <Field kind="textarea" rows={3} className="[&>label]:hidden" value={fs.prompt} onChange={(v) => set((s) => ({ ...s, prompt: v }))} placeholder="作为生成视频时的整体提示，如保持构图，替换背景" max={300} />
      </div>
      <div>
        <div className="mb-3">
          <SectionTitle icon={Clapperboard} title="生成视频">
            <span className="ml-1 truncate text-[12px] text-fg-3">{fs.visualGen ? '生成中，可切换到其他片段继续编辑' : '按元素操作与整体提示词生成画面，可多次生成后择优'}</span>
          </SectionTitle>
        </div>
        <ClipList act={act} state={{ clips: fs.visuals, selected: '', generating: fs.visualGen }} onGenerate={generate} ops={ops} orig={false} actions={['preview']} genLabel="生成视频" />
      </div>
    </>
  )
}

/* ================= 步骤 2 · 口播 ================= */

function Voice({ act, st, fs, set, patchAct, defer, humans, player }: StepProps & { patchAct: (p: Partial<ActState>) => void; defer: (fn: () => void, ms: number) => void; humans: Material[]; player: Player }) {
  const [picking, setPicking] = useState(false)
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
          <SectionTitle icon={Mic} title="口播文案">
            <span className="ml-1 truncate text-[12px] text-fg-3">已带入原口播，可修改后用于音色克隆</span>
          </SectionTitle>
        </div>
        <Field kind="textarea" rows={3} className="[&>label]:hidden" value={st.voice} onChange={(v) => patchAct({ voice: v })} placeholder="请输入口播文案..." max={300} />
      </div>
      <div>
        <div className="mb-3">
          <SectionTitle icon={AudioWaveform} title="音色克隆">
            <span className="ml-1 truncate text-[12px] text-fg-3">选择数字人或素材库音色，克隆后按口播文案生成音频</span>
          </SectionTitle>
        </div>
        {/* 待选音色：「从素材库选择」固定在最左侧，音色选项超出后横向滚动 */}
        <div className="flex items-stretch gap-2.5">
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex h-14 shrink-0 items-center gap-2 rounded-md border border-dashed border-line-2 px-4 text-[13px] font-medium text-fg-2 outline-none transition-colors duration-200 hover:border-accent/70 hover:text-accent focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20"
          >
            <WxMaterialLibrary size={16} />
            从素材库选择音色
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
        {!humans.length && <p className="mt-2 text-[12px] text-fg-3">本片段在左侧「全局元素替换」中未替换数字人，可从素材库选择音色</p>}
        <div className="mt-4">
          <AudioList
            lead={
              <button type="button" onClick={clone} disabled={fs.audioGen} className="flex h-32 w-[148px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-accent/50 bg-accent-soft text-accent transition-colors hover:border-accent hover:bg-accent/20 disabled:cursor-not-allowed disabled:border-line-2 disabled:bg-surface-2 disabled:text-fg-3">
                {fs.audioGen ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
                <span className="text-[13px] font-semibold">{fs.audioGen ? '克隆中...' : '音色克隆'}</span>
                <span className="num inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[12px] font-bold text-fg-2">
                  <WxBean size={16} />
                  {CLONE_COST}
                </span>
              </button>
            }
            audios={fs.audios}
            generating={fs.audioGen}
            player={player}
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
            <p className="rounded-md bg-surface-2 px-4 py-6 text-center text-[13px] text-fg-3">暂无可选音色，请先在「音色克隆」中从素材库选择音色</p>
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
      <div className="grid h-32 min-w-0 flex-1 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">暂无口播音频，选择音色后点击左侧「音色克隆」生成</div>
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
        {onRevoice && (
          <button type="button" onClick={(e) => (e.stopPropagation(), onRevoice())} className="-mt-1 -mr-1 flex h-6 shrink-0 items-center gap-1 self-start rounded-xs px-1.5 text-[11px] font-medium text-accent outline-none transition-colors hover:bg-accent/10 focus-visible:ring-2 focus-visible:ring-accent/40">
            <Repeat size={12} />
            更换音色
          </button>
        )}
      </div>
      <div aria-hidden className="mt-2.5 flex h-7 items-center gap-[2px]">
        {a.wave.map((v, i) => (
          <span key={i} className={`flex-1 rounded-full transition-colors duration-150 ${(i + 0.5) / a.wave.length <= pct ? 'bg-accent' : 'bg-fg-3/30'}`} style={{ height: `${v * 100}%` }} />
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-fg-3">
        <span>{fmtStamp(a.createdAt)}</span>
        {onRemove && (
          <button type="button" onClick={(e) => (e.stopPropagation(), onRemove())} aria-label={`删除${a.label}`} title="删除" className="grid size-6 place-items-center rounded-xs opacity-0 transition-[opacity,color,background-color] duration-200 group-hover/a:opacity-100 hover:bg-danger/15 hover:text-danger focus-visible:opacity-100">
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  )
}

/* ================= 步骤 3 · 口型对齐 ================= */

function LipSync({ act, st, fs, set, player, clipOps, onFinal, onPreview }: StepProps & { player: Player; clipOps: ClipOps; onFinal: (model: string) => void; onPreview: (c: GenClip, label: string) => void }) {
  const video = fs.visuals.find((v) => v.id === fs.video) ?? fs.visuals[fs.visuals.length - 1]
  const audio = fs.audios.find((a) => a.id === fs.audio) ?? fs.audios[fs.audios.length - 1]
  const bgm = { id: `bgm-${act.id}`, duration: BGM.duration }
  const bgmOn = player.isOn(bgm.id)
  const model = MODELS.find((m) => m.id === fs.model) ?? MODELS[0]
  const generate = () => {
    if (!video || !audio) return toast.warning('请先选择画面视频与口播音频')
    onFinal(model.name)
  }
  return (
    <>
      <div>
        <div className="mb-3">
          <SectionTitle icon={Film} title="选择视频音频">
            <span className="ml-1 truncate text-[12px] text-fg-3">从「画面」与「口播」生成的结果中各选一条用于合成</span>
          </SectionTitle>
        </div>
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-[12px] text-fg-3">画面视频</div>
            <ScrollArea axis="x" className="-m-1">
              <div role="radiogroup" aria-label="选择画面视频" className="flex w-max gap-3 p-1">
                {fs.visuals.map((v) => (
                  <VideoOption key={v.id} c={v} on={v.id === video?.id} onPick={() => set((s) => ({ ...s, video: v.id }))} onPlay={() => onPreview(v, `画面 ${v.label}`)} />
                ))}
              </div>
            </ScrollArea>
          </div>
          <div>
            <div className="mb-2 text-[12px] text-fg-3">口播音频</div>
            <AudioList audios={fs.audios} generating={false} player={player} pick={{ value: audio?.id, onChange: (id) => set((s) => ({ ...s, audio: id })) }} />
          </div>
        </div>
      </div>
      <div>
        <div className="mb-3">
          <SectionTitle icon={SlidersHorizontal} title="合成配置" />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md bg-surface-2 px-4 py-3">
          <Check on={fs.bgm} onChange={() => (fs.bgm && bgmOn && player.stop(), set((s) => ({ ...s, bgm: !s.bgm })))} label="添加 BGM" />
          {fs.bgm && (
            <div className="anim-fade-up flex min-w-0 items-center gap-2.5">
              <button type="button" aria-label={bgmOn ? '暂停试听 BGM' : '试听 BGM'} onClick={() => player.toggle(bgm)} className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 text-fg outline-none transition-colors hover:bg-accent hover:text-white focus-visible:ring-4 focus-visible:ring-accent/25">
                {bgmOn ? <Pause size={14} /> : <Play size={14} className="translate-x-px" />}
              </button>
              <Music size={16} className="shrink-0 text-accent" />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-fg">{BGM.name}</span>
                <span className="block truncate text-[11px] text-fg-3">
                  {BGM.sub} · <span className="num">{bgmOn ? fmtSec(player.timeOf(bgm.id)) : fmtSec(BGM.duration)}</span>
                </span>
              </span>
            </div>
          )}
          <div className="ml-auto w-[240px] shrink-0">
            <ModelCard compact value={model.id} onChange={(m) => set((s) => ({ ...s, model: m.id }))} />
          </div>
        </div>
      </div>
      <div>
        <div className="mb-3">
          <SectionTitle icon={Clapperboard} title="片段视频">
            <span className="ml-1 truncate text-[12px] text-fg-3">{st.generating ? '生成中，可切换到其他片段继续编辑' : '按所选视频、音频、BGM 与模型完成口型对齐；悬浮卡片可选择使用'}</span>
          </SectionTitle>
        </div>
        <ClipList act={act} state={st} onGenerate={generate} ops={clipOps} orig={false} />
      </div>
    </>
  )
}

/** 画面视频选项（3:4 缩略图），选中时主题色描边 + 对勾；悬浮缩略图出现播放按钮，点击打开纯媒体预览 */
function VideoOption({ c, on, onPick, onPlay }: { c: GenClip; on: boolean; onPick: () => void; onPlay: () => void }) {
  return (
    <div className="group/v relative w-[96px] shrink-0">
    <button type="button" role="radio" aria-checked={on} aria-label={`选择画面 ${c.label}`} onClick={onPick} className="group w-[96px] shrink-0 text-left outline-none">
      <span className={`relative block aspect-[3/4] overflow-hidden rounded-md bg-surface-2 transition-shadow duration-200 group-focus-visible:ring-2 group-focus-visible:ring-accent/40 ${on ? 'ring-2 ring-accent' : 'opacity-80 group-hover:opacity-100'}`}>
        {c.cover ? <img src={c.cover} alt="" className="size-full object-cover" /> : <MediaBlank size={24} />}
        <span aria-hidden className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-surface">
          {on ? <CheckCircle2 size={16} variant="solid" className="text-accent" /> : <span className="size-3.5 rounded-full ring-1 ring-line-2" />}
        </span>
      </span>
      <span className={`mt-1.5 block truncate text-[12px] ${on ? 'font-semibold text-fg' : 'text-fg-2'}`}>画面 {c.label.replace('生成 ', '')}</span>
      <span className="block truncate text-[11px] text-fg-3">{fmtStamp(c.createdAt)}</span>
    </button>
      <button type="button" onClick={onPlay} aria-label={`播放画面 ${c.label}`} title="播放预览" className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-[calc(50%+20px)] place-items-center rounded-full bg-[var(--glass)] text-fg opacity-0 backdrop-blur-md outline-none transition-opacity duration-200 group-hover/v:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/40">
        <Play size={16} variant="solid" />
      </button>
    </div>
  )
}

