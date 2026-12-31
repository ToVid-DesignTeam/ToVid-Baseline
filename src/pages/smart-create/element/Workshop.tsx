import { useEffect, useMemo, useRef, useState } from 'react'
import { Clapperboard, Field, Mic, toast } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { videoModelLabel } from '@/app/videoModels'
import CreateHumanModal from '@/pages/assets/CreateHumanModal'
import { download } from '@/pages/assets/Modals'
import type { Segment, VideoSource } from './analyze'
import { ActTabs, ClipList, OpsEditor, SectionTitle, ShotCard, type ClipOps } from './ActEditor'
import { FLOAT_SPACE, FloatBar, STEP } from './Chrome'
import { ModelTip, useModelTip } from '../reverse/ModelTip'
import { OutputSettings, modelOf, type Output } from './OutputSettings'
import { ElementPanel, type Sources } from './ElementPanel'
import { FineStudio, initFine, type FineState } from './FineStudio'
import type { ActSnap } from './editor/model'
import { ClipPreviewModal, ProductInfoModal, ShotTableModal, UploadImageModal, type PreviewTarget } from './WorkshopModals'
import { aiVoice, buildWorkshop, fmtRange, fmtStamp, makeClip, oid, type ActState, type Element, type ElementOp, type Material } from './workshopData'
import type { Mode } from './ModePicker'

export type Analysis = { video: VideoSource; segments: Segment[]; sel: Set<number>; res: string; /** 第一步选择的模型 id */ model: string; /** 第一步选择的复刻模式（元素工坊） */ mode?: Mode }

const RES_SIZE: Record<string, { w: number; h: number }> = { '480P': { w: 480, h: 854 }, '720P': { w: 720, h: 1280 }, '1080P': { w: 1080, h: 1920 } }
const GEN_MS = 4500

/**
 * 元素工坊步骤（.ew-workshop）：左栏批量替换元素 + 右栏片段视频生成（幕标签栏 → 当前幕编辑区 → 片段视频列表），两栏各自滚动。
 * 每幕状态独立：生成中可切换到其他幕继续编辑或发起生成。
 */
export default function Workshop({ data, step, onGo, onSnapshot, output, onOutput, mode = 'classic' }: { data: Analysis; step: number; onGo: (i: number) => void; onSnapshot?: (s: ActSnap[]) => void; /** 输出设置（默认带出第一步的选择，可在底部操作栏修改；之后生成的片段按此设置） */ output: Output; onOutput: (v: Output) => void; /** 第一步选择的复刻模式：专业模式下当前片段编辑区替换为专业模式工作台（画面 → 口播 → 口型对齐） */ mode?: Mode }) {
  const built = useMemo(() => buildWorkshop(data.video, data.segments, data.sel), [data])
  const acts = built.acts
  const [elements, setElements] = useState<Element[]>(built.elements)
  /** AI 批量生成后的口播（各幕默认口播） */
  const [aiVoices, setAiVoices] = useState<Record<string, string> | null>(null)
  const [states, setStates] = useState<Record<string, ActState>>(() => Object.fromEntries(acts.map((a) => [a.id, { voice: a.voice, ops: [], clips: [], selected: 'orig', generating: false }])))
  const [active, setActive] = useState(acts[0]?.id ?? '')
  const [collapsed, setCollapsed] = useState(false)
  const [table, setTable] = useState(false)
  const [voiceCfg, setVoiceCfg] = useState(false)
  const [voiceDone, setVoiceDone] = useState(false)
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const defer = (fn: () => void, ms: number) => void timers.current.push(window.setTimeout(fn, ms))
  /** 专业模式：各片段的子步骤与中间产物（与快速模式状态并存，切换模式不丢失） */
  const fine = mode === 'fine'
  const replaceableElements = fine ? elements.filter((e) => e.type !== 'voice') : elements
  const [fineStates, setFineStates] = useState<Record<string, FineState>>(() => Object.fromEntries(acts.map((a) => [a.id, initFine(output.model)])))
  const setFine = (id: string, f: (s: FineState) => FineState) => setFineStates((all) => ({ ...all, [id]: f(all[id]) }))
  // 同步各片段的生成记录与选用版本（爱心）给剪辑合成步骤
  useEffect(() => onSnapshot?.(acts.map((a) => ({ id: a.id, no: a.no, name: a.name, voice: states[a.id].voice, cover: a.cover, clips: states[a.id].clips, selected: states[a.id].selected }))), [acts, states, onSnapshot])

  const act = acts.find((a) => a.id === active) ?? acts[0]
  const st = act && states[act.id]
  const patchAct = (id: string, f: (s: ActState) => Partial<ActState>) => setStates((all) => ({ ...all, [id]: { ...all[id], ...f(all[id]) } }))
  const baseVoice = (id: string) => aiVoices?.[id] ?? acts.find((a) => a.id === id)!.voice
  const elementOp = (el: Element, m: Material): ElementOp => ({ id: oid(), type: 'replace', target: el.original, material: m, materialDesc: m.name, source: el.id })

  /* ---------- 批量替换 ---------- */
  const apply = (el: Element, m: Material) => {
    setElements((list) => list.map((e) => (e.id === el.id ? { ...e, result: m } : e)))
    setStates((all) => {
      const next = { ...all }
      el.acts.forEach((id) => (next[id] = { ...next[id], ops: [...next[id].ops.filter((o) => o.source !== el.id), elementOp(el, m)] }))
      return next
    })
    toast.success(`已将「${el.original}」替换为「${m.name}」，应用到 ${el.acts.length} 个片段`)
  }
  const revoke = (el: Element) => {
    setElements((list) => list.map((e) => (e.id === el.id ? { ...e, result: undefined } : e)))
    setStates((all) => {
      const next = { ...all }
      el.acts.forEach((id) => (next[id] = { ...next[id], ops: next[id].ops.filter((o) => o.source !== el.id) }))
      return next
    })
    toast.info(`已撤销「${el.original}」的替换`)
  }
  const batchVoice = (name: string, desc: string) => {
    const map = Object.fromEntries(acts.map((a) => [a.id, aiVoice(a, acts.length, name, desc)]))
    setAiVoices(map)
    setStates((all) => Object.fromEntries(Object.entries(all).map(([id, s]) => [id, { ...s, voice: map[id] ?? s.voice }])))
    setElements((list) => list.map((e) => (e.type === 'voice' ? { ...e, result: { name: name.trim() } } : e)))
    setVoiceCfg(false)
    setVoiceDone(true)
    timers.current.push(window.setTimeout(() => setVoiceDone(false), 2000))
  }

  /* ---------- 切换模型提示（同逆向工坊） ---------- */
  const tip = useModelTip('element', step === STEP.workshop, output.model)

  /* ---------- 生成 / 选择 ---------- */
  /** model：模型名称（专业模式口型对齐可单独选择模型，默认取输出设置） */
  const generate = (model: string = modelOf(output.model).name) => {
    if (!act || st.generating) return
    const id = act.id
    tip.count(id)
    const snap = { voice: st.voice, ops: st.ops.map((o) => ({ ...o })) }
    patchAct(id, () => ({ generating: true }))
    timers.current.push(
      window.setTimeout(() => {
        setStates((all) => {
          const s = all[id]
          const clip = makeClip(act, s.clips.length + 1, output.res, snap.voice, snap.ops, model)
          return { ...all, [id]: { ...s, generating: false, clips: [...s.clips, clip], selected: clip.id, voice: clip.voiceSnap, ops: clip.opsSnap.map((o) => ({ ...o })) } }
        })
        toast.success(`片段 ${act.no} 已生成新的片段视频`)
      }, GEN_MS),
    )
  }
  const select = (clipId: string) => {
    if (!act) return
    patchAct(act.id, (s) => {
      const clip = s.clips.find((c) => c.id === clipId)
      if (clip) return { selected: clip.id, voice: clip.voiceSnap, ops: clip.opsSnap.map((o) => ({ ...o })) }
      // 原视频：恢复原画面，清空口播修改与手动元素操作；保留左栏批量替换产生的操作（与左栏替换状态保持一致）
      const kept = elements.filter((e) => e.result && e.type !== 'voice' && e.acts.includes(act.id)).map((e) => elementOp(e, e.result!))
      return { selected: 'orig', voice: baseVoice(act.id), ops: kept }
    })
  }
  const clipOf = (id: string) => st?.clips.find((c) => c.id === id)
  const targetOf = (id: string): PreviewTarget => {
    const c = clipOf(id)
    return c
      ? { title: `片段 ${act.no} · ${c.label}`, src: c.src, cover: c.cover, clip: c, meta: [['生成时间', fmtStamp(c.createdAt)], ['模型', videoModelLabel(c.model)], ['分辨率', c.res], ['时长', `${c.duration}s`]] }
      : { title: `片段 ${act.no} · 原视频`, src: act.clip, cover: act.cover, meta: [['时间轴', fmtRange(act)], ['时长', `${act.end - act.start}s`], ['来源', data.video.name]] }
  }
  const saveItem = (id: string): SaveItem => {
    const c = clipOf(id)
    const size = RES_SIZE[c?.res ?? output.res] ?? RES_SIZE['720P']
    return c
      ? { kind: 'video', file: c.src, src: c.cover, ...size, duration: c.duration, format: 'MP4', name: `${data.video.name} · 片段 ${act.no} ${c.label}`, desc: c.voiceSnap, meta: [['分辨率', c.res], ['时长', `${c.duration}s`], ['模型', videoModelLabel(c.model)]] }
      : { kind: 'video', file: act.clip, src: act.cover, ...size, duration: act.end - act.start, format: 'MP4', name: `${data.video.name} · 片段 ${act.no} 原视频`, desc: act.voice, meta: [['时长', `${act.end - act.start}s`]] }
  }
  const clipOps: ClipOps = {
    select,
    preview: (id) => setPreview(targetOf(id)),
    download: (id) => {
      const src = clipOf(id)?.src ?? act.clip
      if (!src) return toast.warning('该片段暂无可下载的文件')
      download(src, targetOf(id).title)
    },
    save: (id) => setSaving(saveItem(id)),
    // 删除生成结果；删除的是当前使用版本时回退到原视频
    remove: (id) => {
      patchAct(act.id, (s) => ({ clips: s.clips.filter((c) => c.id !== id), selected: s.selected === id ? 'orig' : s.selected }))
      toast.success('已删除该视频')
    },
  }

  /* ---------- 素材来源弹窗 ---------- */
  const [src, setSrc] = useState<{ kind: 'pickImage' | 'uploadImage' | 'pickHuman' | 'createHuman'; cb: (m: Material) => void } | null>(null)
  const sources: Sources = {
    pickImage: (cb) => setSrc({ kind: 'pickImage', cb }),
    uploadImage: (cb) => setSrc({ kind: 'uploadImage', cb }),
    pickHuman: (cb) => setSrc({ kind: 'pickHuman', cb }),
    createHuman: (cb) => setSrc({ kind: 'createHuman', cb }),
  }
  const done = (m: Material) => (src?.cb(m), setSrc(null))

  const generated = acts.filter((a) => states[a.id].clips.length > 0).length
  if (!act) return null

  return (
    <div hidden={step !== STEP.workshop} className="ew-workshop relative flex flex-col" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="flex min-h-0 flex-1 gap-4">
        <ElementPanel elements={replaceableElements} acts={acts} collapsed={collapsed} onCollapse={setCollapsed} onTable={() => setTable(true)} sources={sources} onApply={apply} onRevoke={revoke} onAiVoice={() => setVoiceCfg(true)} voiceDone={voiceDone} />

        {/* 右栏：片段视频生成——幕标签栏固定在顶部，下方内容区独立滚动至页面底部 */}
        <main aria-label="片段视频生成" className="relative flex min-w-0 flex-1 flex-col">
          <div className="shrink-0 pb-3">
            <ActTabs acts={acts} states={states} active={act.id} onPick={setActive} />
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE }}>
          {fine ? (
            <>
              {/* 专业模式：原视频信息卡片 + 专业模式工作台（子步骤导航与操作均在工作台卡片内） */}
              <section key={act.id} className="anim-fade-up rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
                <ShotCard act={act} clip={clipOf(st.selected)} />
              </section>
              <FineStudio
                key={`fine:${act.id}`}
                act={act}
                st={st}
                fs={fineStates[act.id]}
                setFine={setFine}
                patchAct={(p) => patchAct(act.id, () => p)}
                defer={defer}
                sources={sources}
                humans={elements.filter((e) => e.type === 'character' && e.result && e.acts.includes(act.id)).map((e) => e.result!)}
                output={output}
                clipOps={clipOps}
                onPreview={(c, label) => setPreview({ title: `片段 ${act.no} · ${label}`, src: c.src, cover: c.cover, clip: c, meta: [['生成时间', fmtStamp(c.createdAt)], ['模型', videoModelLabel(c.model)], ['分辨率', c.res], ['时长', `${c.duration}s`]] })}
                onFinal={(model) => generate(model)}
              />
            </>
          ) : (
          <>
          <section key={act.id} className="anim-fade-up space-y-5 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
            <ShotCard act={act} clip={clipOf(st.selected)} />
            <div>
              <div className="mb-3">
                <SectionTitle icon={Mic} title="修改口播文案" />
              </div>
              {/* 标题已由区块标题承担，隐藏 Field 自带的顶部标签 */}
              <Field kind="textarea" rows={3} className="[&>label]:hidden" value={st.voice} onChange={(v) => patchAct(act.id, () => ({ voice: v }))} placeholder="请输入修改后的口播文案..." max={300} />
            </div>
            <OpsEditor ops={st.ops} onChange={(ops) => patchAct(act.id, () => ({ ops }))} sources={sources} />
          </section>

          <section className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
            <header className="mb-3">
              <SectionTitle icon={Clapperboard} title="片段视频">
              <span className="ml-1 truncate text-[12px] text-fg-3">{st.generating ? '生成中，可切换到其他片段继续编辑' : '以当前选中片段、口播文案与元素操作生成；悬浮卡片可选择使用'}</span>
              </SectionTitle>
            </header>
            <ClipList act={act} state={st} onGenerate={() => generate()} ops={clipOps} />
          </section>
          </>
          )}
          </div>
        </main>
      </div>
      {/* 悬浮操作栏：叠在内容上层，相对整个内容区（左栏 + 右栏）居中 */}
      <FloatBar overlay step={STEP.workshop} hint={`已生成 ${generated} / ${acts.length} 个片段，确认效果后进入剪辑合成`} onPrev={() => onGo(STEP.select)} onNext={() => (tip.next(), onGo(STEP.editor))} extra={<ModelTip open={tip.open} onClose={tip.close}><OutputSettings value={output} onChange={onOutput} /></ModelTip>} />

      <ShotTableModal open={table} onClose={() => setTable(false)} acts={acts} elements={elements} />
      <ProductInfoModal open={!fine && voiceCfg} onClose={() => setVoiceCfg(false)} onConfirm={batchVoice} />
      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
      <MaterialPickerModal open={src?.kind === 'pickImage'} onClose={() => setSrc(null)} kind="image" title="从素材库选择图片" onPick={([a]) => a && done({ name: a.name, thumb: a.src })} />
      <MaterialPickerModal open={src?.kind === 'pickHuman'} onClose={() => setSrc(null)} kind="human" root="human" title="选择数字人" onPick={([a]) => a && done({ name: a.name, thumb: a.src })} />
      <UploadImageModal open={src?.kind === 'uploadImage'} onClose={() => setSrc(null)} onConfirm={done} />
      <CreateHumanModal open={src?.kind === 'createHuman'} onClose={() => setSrc(null)} context="保存后将直接用于当前任务，任务进度不受影响" onCreated={(a) => done({ name: a.name, thumb: a.src })} />
    </div>
  )
}
