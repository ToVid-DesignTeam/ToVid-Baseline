import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Clapperboard, ScrollText, toast } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { download } from '@/pages/assets/Modals'
import { fmtSec } from '../element/analyze'
import { ActTabs, ClipList, SectionTitle, type ClipOps } from '../element/ActEditor'
import { FLOAT_SPACE, FloatBar, STEP } from '../element/Chrome'
import type { ActSnap } from '../element/editor/model'
import { OutputSettings, modelOf, type Output } from '../element/OutputSettings'
import type { Analysis } from '../element/Workshop'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'
import { buildWorkshop, fmtRange, fmtStamp, makeClip, type ActState } from '../element/workshopData'
import { AiAssistant } from './AiAssistant'
import { MaterialPanel } from './MaterialPanel'
import { ModelTip } from './ModelTip'
import { ActProse, ActScript, ElementBar, type ShotPatch } from './ScriptEditor'
import { aiRevise, buildScripts, opsOf, replaceText, voiceOf, type BindEl, type Mat, type Scripts } from './script'

/** 脚本编辑结果快照：各片段分镜脚本 + 全局绑定元素 + 素材 */
export type ScriptSnap = { scripts: Scripts; els: BindEl[]; mats: Mat[] }

const RES_SIZE: Record<string, { w: number; h: number }> = { '480P': { w: 480, h: 854 }, '720P': { w: 720, h: 1280 }, '1080P': { w: 1080, h: 1920 } }
const GEN_MS = 4500
/** 切换模型提示（页面会话级）：首次进入引导、连续抽卡防挫败各最多一次 */
const tipSeen = { intro: false, retry: false }
/** 同一片段未切换模型连续生成达到该次数时提示 */
const RETRY_TIP = 3

/**
 * 逆向工坊步骤（.rw-workshop）：左栏素材选择 · 中栏脚本编辑（全局绑定元素 → 幕标签栏 → 当前幕脚本 → 片段视频列表）· 右栏 AI 助手，三栏各自滚动。
 */
export default function ReverseStep({ data, step, onGo, onSnapshot, onScripts, output, onOutput, renamable = true, allActs = false, settings }: { data: Analysis; step: number; onGo: (i: number) => void; onSnapshot?: (s: ActSnap[]) => void; /** 同步各片段脚本、绑定元素与素材（自主创作 v2 片段生成使用） */ onScripts?: (s: ScriptSnap) => void; output: Output; onOutput: (v: Output) => void; /** 元素卡片是否显示「重命名」（自主创作 v2 关闭） */ renamable?: boolean; /** 中栏不分幕：依次展示全部片段的小说式脚本，且不含片段视频（自主创作 v2 开启） */ allActs?: boolean; /** 自定义输出设置按钮（自主创作 v2 传入含时长 / 比例的完整输出设置）；不传时为模型 + 分辨率 */ settings?: ReactNode }) {
  const { acts, elements } = useMemo(() => buildWorkshop(data.video, data.segments, data.sel), [data])
  const [init] = useState(() => buildScripts(acts, elements))
  const [els, setEls] = useState<BindEl[]>(init.els)
  const [scripts, setScripts] = useState<Scripts>(init.scripts)
  const [mats, setMats] = useState<Mat[]>([])
  const [states, setStates] = useState<Record<string, ActState>>(() => Object.fromEntries(acts.map((a) => [a.id, { voice: a.voice, ops: [], clips: [], selected: 'orig', generating: false }])))
  const [active, setActive] = useState(acts[0]?.id ?? '')
  const [collapsed, setCollapsed] = useState(false)
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const timers = useRef<number[]>([])
  const main = useRef<HTMLElement>(null)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  // 同步各片段的生成记录、选用版本与脚本台词给剪辑合成步骤
  useEffect(() => {
    onSnapshot?.(acts.map((a) => ({ id: a.id, no: a.no, name: a.name, voice: voiceOf(scripts[a.id]) || a.voice, cover: a.cover, clips: states[a.id].clips, selected: states[a.id].selected })))
  }, [acts, states, scripts, onSnapshot])

  useEffect(() => onScripts?.({ scripts, els, mats }), [scripts, els, mats, onScripts])

  const act = acts.find((a) => a.id === active) ?? acts[0]
  const st = act && states[act.id]
  const shots = act ? scripts[act.id] : []

  /* ---------- 脚本编辑 ---------- */
  const setShots = (id: string, f: (s: Scripts[string]) => Scripts[string]) => setScripts((all) => ({ ...all, [id]: f(all[id]) }))
  const patchShot = (id: string) => (i: number, p: ShotPatch) =>
    setShots(id, (list) => list.map((s, k) => (k !== i ? s : { ...s, ...(p.camera !== undefined && { camera: p.camera }), ...(p.desc !== undefined && { desc: p.desc }), lines: p.line ? s.lines.map((l) => (l.id === p.line!.id ? { ...l, text: p.line!.text } : l)) : s.lines, ...(p.hide && { hidden: [...(s.hidden ?? []), p.hide] }) })))
  /** 修改相邻分镜的分界时间：前一镜结束 = 后一镜开始，保证时间连续且每镜至少 1 秒 */
  const boundary = (id: string) => (i: number, t: number) => {
    const shots = scripts[id]
    if (i < 0 || i >= shots.length - 1) return
    const lo = shots[i].start + 1
    const hi = shots[i + 1].end - 1
    const c = Math.min(hi, Math.max(lo, t))
    if (c !== t) toast.info(`已调整为 ${fmtSec(c)}，需保证每个分镜至少 1 秒且时间连续`)
    setShots(id, (list) => list.map((s, k) => (k === i ? { ...s, end: c } : k === i + 1 ? { ...s, start: c } : s)))
  }

  /**
   * 修改片段总时长（小说式脚本）：按原比例重新分配各分镜时长（取整，每镜至少 1 秒），
   * 本片段起止时间随之变化，后续片段整体顺延 / 提前，保证时间轴连续。
   */
  const resize = (id: string, d: number) =>
    setScripts((all) => {
      const list = all[id]
      if (!list?.length) return all
      const old = list[list.length - 1].end - list[0].start
      if (d === old) return all
      const lens = list.map((s) => Math.max(1, Math.round(((s.end - s.start) * d) / old)))
      // 修正取整误差：多了从最长的分镜扣，少了补给最后一个分镜
      for (let diff = d - lens.reduce((a, b) => a + b, 0); diff !== 0; diff += diff > 0 ? -1 : 1) {
        const k = diff > 0 ? lens.length - 1 : lens.indexOf(Math.max(...lens))
        lens[k] += diff > 0 ? 1 : -1
      }
      let t = list[0].start
      const next: Scripts = { ...all, [id]: list.map((s, i) => ({ ...s, start: t, end: (t += lens[i]) })) }
      const delta = d - old
      acts.slice(acts.findIndex((a) => a.id === id) + 1).forEach((a) => (next[a.id] = next[a.id].map((s) => ({ ...s, start: s.start + delta, end: s.end + delta }))))
      return next
    })

  /* ---------- 全局绑定元素 ---------- */
  const renameEl = (el: BindEl, name: string) => {
    setEls((list) => list.map((e) => (e.id === el.id ? { ...e, name } : e)))
    setScripts((s) => replaceText(s, el.name, name))
    toast.success(`已将「${el.name}」重命名为「${name}」，脚本已同步修改`)
  }
  const bind = (el: BindEl, ids: string[]) => {
    if (!ids.length) return unbind(el.id)
    setEls((list) => list.map((e) => (e.id === el.id ? { ...e, bound: ids } : e)))
    toast.success(`已为「${el.name}」绑定 ${ids.length} 个素材，应用到 ${el.acts.length} 个片段`)
  }
  /** 不传 matId 时解除该元素的全部素材绑定 */
  const unbind = (id: string, matId?: string) => {
    const el = els.find((e) => e.id === id)
    setEls((list) => list.map((e) => (e.id !== id ? e : matId ? { ...e, bound: e.bound?.filter((x) => x !== matId) } : { ...e, bound: undefined })))
    if (el) toast.info(matId ? `已移除「${el.name}」绑定的「${mats.find((m) => m.id === matId)?.name}」` : `已解除「${el.name}」的素材绑定`)
  }

  /* ---------- 切换模型提示 ---------- */
  const [tip, setTip] = useState(false)
  const closeTip = useCallback(() => setTip(false), [])
  // 首次进入本步骤：延迟 500ms 弹出
  useEffect(() => {
    if (step !== STEP.workshop || tipSeen.intro) return
    const t = window.setTimeout(() => ((tipSeen.intro = true), setTip(true)), 500)
    return () => clearTimeout(t)
  }, [step])
  // 连续抽卡计数（按片段）：切换模型或点击下一步时清零
  const gens = useRef<Record<string, number>>({})
  const countGen = (id: string) => {
    const n = (gens.current[id] ?? 0) + 1
    gens.current[id] = n
    if (n >= RETRY_TIP && !tipSeen.retry) ((tipSeen.retry = true), setTip(true))
  }
  const changeOutput = (v: Output) => {
    if (v.model !== output.model) gens.current = {}
    onOutput(v)
  }
  const next = () => ((gens.current = {}), onGo(STEP.editor))

  /* ---------- 片段视频 ---------- */
  const patchAct = (id: string, f: (s: ActState) => Partial<ActState>) => setStates((all) => ({ ...all, [id]: { ...all[id], ...f(all[id]) } }))
  const generate = () => {
    if (!act || st.generating) return
    const id = act.id
    countGen(id)
    const voice = voiceOf(shots) || act.voice
    const ops = opsOf(id, els, mats)
    patchAct(id, () => ({ generating: true }))
    timers.current.push(
      window.setTimeout(() => {
        setStates((all) => {
          const s = all[id]
          const clip = makeClip(act, s.clips.length + 1, output.res, voice, ops, modelOf(output.model).name)
          return { ...all, [id]: { ...s, generating: false, clips: [...s.clips, clip], selected: clip.id } }
        })
        toast.success(`片段 ${act.no} 已生成新的片段视频`)
      }, GEN_MS),
    )
  }
  const clipOf = (id: string) => st?.clips.find((c) => c.id === id)
  const targetOf = (id: string): PreviewTarget => {
    const c = clipOf(id)
    return c
      ? { title: `片段 ${act.no} · ${c.label}`, src: c.src, cover: c.cover, clip: c, meta: [['生成时间', fmtStamp(c.createdAt)], ['模型', c.model], ['分辨率', c.res], ['时长', `${c.duration}s`]] }
      : { title: `片段 ${act.no} · 原视频`, src: act.clip, cover: act.cover, meta: [['时间轴', fmtRange(act)], ['时长', `${act.end - act.start}s`], ['来源', data.video.name]] }
  }
  const saveItem = (id: string): SaveItem => {
    const c = clipOf(id)
    const size = RES_SIZE[c?.res ?? output.res] ?? RES_SIZE['720P']
    return c
      ? { kind: 'video', file: c.src, src: c.cover, ...size, duration: c.duration, format: 'MP4', name: `${data.video.name} · 片段 ${act.no} ${c.label}`, desc: c.voiceSnap, meta: [['分辨率', c.res], ['时长', `${c.duration}s`], ['模型', c.model]] }
      : { kind: 'video', file: act.clip, src: act.cover, ...size, duration: act.end - act.start, format: 'MP4', name: `${data.video.name} · 片段 ${act.no} 原视频`, desc: act.voice, meta: [['时长', `${act.end - act.start}s`]] }
  }
  const clipOps: ClipOps = {
    select: (id) => patchAct(act.id, () => ({ selected: id })),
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

  /* ---------- AI 助手：修改当前幕脚本 ---------- */
  const revise = (prompt: string) => {
    const a = act
    const r = aiRevise(prompt, a, scripts[a.id])
    return { ...r, apply: () => setShots(a.id, (list) => aiRevise(prompt, a, list).shots) }
  }
  const jump = (id: string) => {
    setActive(id)
    main.current?.querySelector(allActs ? `[data-act-script="${id}"]` : '[data-act-script]')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const generated = acts.filter((a) => states[a.id].clips.length > 0).length
  if (!act) return null

  return (
    <div hidden={step !== STEP.workshop} className="rw-workshop relative flex flex-col" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="flex min-h-0 flex-1 gap-4">
        <MaterialPanel
          mats={mats}
          onChange={setMats}
          collapsed={collapsed}
          onCollapse={setCollapsed}
          onRename={(m, name) => setScripts((s) => replaceText(s, `@${m.name}`, `@${name}`))}
          onRemove={(m) => (setMats((l) => l.filter((x) => x.id !== m.id)), setEls((l) => l.map((e) => (e.bound?.includes(m.id) ? { ...e, bound: e.bound.filter((x) => x !== m.id) } : e))))}
        />

        {/* 中栏：脚本编辑，独立滚动；幕标签栏滚动时吸顶 */}
        <main ref={main} aria-label="脚本编辑" className="min-w-0 flex-1 space-y-4 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE }}>
          <ElementBar els={els} acts={acts} mats={mats} scripts={scripts} onRename={renamable ? renameEl : undefined} onBind={bind} onUnbind={(el, matId) => unbind(el.id, matId)} />
          {allActs ? (
            // 「编辑脚本」总卡片：全部片段依次展示（整段连续文案），片段间横线分隔；编辑某片段时 AI 助手作用范围随之切换
            <section aria-label="编辑脚本" className="anim-fade-up rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
              <header className="mb-1">
                <SectionTitle icon={ScrollText} title="编辑脚本">
                  <span className="ml-auto min-w-0 truncate text-[12px] text-fg-3">点击文字直接修改，输入 @ 引用左侧素材</span>
                </SectionTitle>
              </header>
              <div className="divide-y divide-line">
                {acts.map((a) => (
                  <div key={a.id} data-act-script={a.id} className="scroll-mt-4 py-5 last:pb-0" onFocusCapture={() => setActive(a.id)}>
                    <ActProse act={a} shots={scripts[a.id]} els={els} mats={mats} onPatch={patchShot(a.id)} onDuration={(d) => resize(a.id, d)} />
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <>
              <div className="sticky top-0 z-10 bg-bg pb-1">
                <ActTabs acts={acts} states={states} active={act.id} onPick={setActive} />
              </div>
              <div data-act-script className="scroll-mt-28">
                <ActScript key={act.id} act={act} shots={shots} els={els} mats={mats} onPatch={patchShot(act.id)} onBoundary={boundary(act.id)} />
              </div>
              <section className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
                <header className="mb-3">
                  <SectionTitle icon={Clapperboard} title="片段视频">
                    <span className="ml-1 truncate text-[12px] text-fg-3">{st.generating ? '生成中，可切换到其他片段继续编辑' : '以当前脚本台词与绑定素材生成；悬浮卡片可选择使用'}</span>
                  </SectionTitle>
                </header>
                <ClipList act={act} state={st} onGenerate={generate} ops={clipOps} />
              </section>
            </>
          )}
        </main>

        <AiAssistant scope={{ id: act.id, label: `片段 ${act.no}` }} onRevise={revise} onJump={jump} />
      </div>
      <FloatBar overlay step={STEP.workshop} hint={`已生成 ${generated} / ${acts.length} 个片段，确认脚本与效果后进入剪辑合成`} onPrev={() => onGo(STEP.select)} onNext={next} extra={<ModelTip open={tip} onClose={closeTip}>{settings ?? <OutputSettings value={output} onChange={changeOutput} />}</ModelTip>} />

      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
    </div>
  )
}
