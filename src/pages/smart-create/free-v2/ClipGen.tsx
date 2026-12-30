import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Clapperboard, toast } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { videoModelLabel } from '@/app/videoModels'
import { download } from '@/pages/assets/Modals'
import { ActTabs, ClipList, SectionTitle, type ClipOps } from '../element/ActEditor'
import { FloatBar } from '../element/Chrome'
import { ModelTip, useModelTip } from '../reverse/ModelTip'
import type { ActSnap } from '../element/editor/model'
import { modelOf, type Output } from '../element/OutputSettings'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'
import { fmtStamp, makeClip, type Act, type ActState } from '../element/workshopData'
import type { ScriptSnap } from '../reverse/Workshop'
import { STEP } from './data'
import { EMPTY_BOARD, StoryBoard, boardKey, type Board } from './StoryBoard'

const CLIP_MS = 4500
const idle = (voice: string): ActState => ({ voice, ops: [], clips: [], selected: '', generating: false })

/**
 * 第三步 · 片段生成：顶部片段标签栏（同旧版画板与视频，复用元素工坊 ActTabs）→ 中间生成故事画板（StoryBoard）→ 底部片段视频（横向排列，复用 ClipList）。
 * 片段时长默认取脚本编辑中该片段的分镜总时长，可在故事画板中调整；勾选「参与生成」的画板作为片段视频参考图。
 * 片段与脚本编辑步骤一一对应；脚本编辑中已生成的片段视频会同步进来（按 id 去重），本步也可继续生成。各片段状态独立，生成中可切换片段。
 */
export function ClipGen({ hidden, snap, script, name, output, onSnapshot, onPrev, onNext, extra }: { hidden: boolean; /** 脚本编辑步骤同步的各片段（幕）台词与生成记录 */ snap: ActSnap[]; /** 脚本编辑步骤同步的分镜脚本、绑定元素与素材 */ script: ScriptSnap | null; /** 任务名称（保存命名） */ name: string; output: Output; onSnapshot: (s: ActSnap[]) => void; onPrev: () => void; onNext: () => void; /** 底部操作栏附加按钮（输出设置） */ extra?: ReactNode }) {
  const [states, setStates] = useState<Record<string, ActState>>({})
  const [boards, setBoards] = useState<Record<string, Board>>({})
  // 各片段调整后的时长（秒）；未调整时取脚本分镜总时长
  const [secs, setSecs] = useState<Record<string, number>>({})
  const secOf = (id: string) => {
    const list = script?.scripts[id]
    return secs[id] ?? (list?.length ? list[list.length - 1].end - list[0].start : 5)
  }
  const [active, setActive] = useState(snap[0]?.id ?? '')
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // 合并脚本编辑步骤的最新台词与生成记录：已有记录保留，新生成的追加；未选择时沿用脚本编辑中的选择（原视频除外）
  useEffect(
    () =>
      setStates((all) =>
        Object.fromEntries(
          snap.map((a) => {
            const s = all[a.id] ?? idle(a.voice)
            const add = a.clips.filter((c) => !s.clips.some((x) => x.id === c.id))
            const pick = s.selected || (a.clips.some((c) => c.id === a.selected) ? a.selected : (add.at(-1)?.id ?? ''))
            return [a.id, { ...s, voice: a.voice, clips: [...s.clips, ...add], selected: pick }]
          }),
        ),
      ),
    [snap],
  )

  // 片段起止时间按选用版本的时长累加；标签封面取选用版本封面
  const acts = useMemo<Act[]>(() => {
    let t = 0
    return snap.map((a) => {
      const st = states[a.id]
      const cur = st?.clips.find((c) => c.id === st.selected)
      const sec = secOf(a.id)
      const act: Act = { id: a.id, no: a.no, name: a.name, start: t, end: t + sec, cover: cur?.cover ?? a.cover, desc: '', scene: '', voice: a.voice, shots: [] }
      t += sec
      return act
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, states, secs, script])
  // 同步各片段的生成记录与选用版本给剪辑合成步骤
  useEffect(() => {
    if (acts.every((a) => states[a.id])) onSnapshot(acts.map((a) => ({ id: a.id, no: a.no, name: a.name, voice: states[a.id].voice, cover: a.cover, clips: states[a.id].clips, selected: states[a.id].selected })))
  }, [acts, states, onSnapshot])

  const act = acts.find((a) => a.id === active) ?? acts[0]
  const st = act && states[act.id]

  // 切换模型提示（同逆向工坊）
  const tip = useModelTip('free', !hidden, output.model)
  const generate = () => {
    if (!act || st.generating) return
    const id = act.id
    tip.count(id)
    // 勾选「参与生成」的画板作为参考图
    const refs = (script?.scripts[id] ?? []).map((s) => boards[boardKey(id, s.no)] ?? EMPTY_BOARD).filter((b) => b.on && b.vers.length).map((b) => b.vers[b.cur])
    setStates((all) => ({ ...all, [id]: { ...all[id], generating: true } }))
    timers.current.push(
      window.setTimeout(() => {
        setStates((all) => {
          const s = all[id]
          const c = makeClip(act, s.clips.length + 1, output.res, s.voice, [], modelOf(output.model).name)
          return { ...all, [id]: { ...s, generating: false, clips: [...s.clips, { ...c, cover: refs[0] ?? c.cover }], selected: c.id } }
        })
        toast.success(`片段 ${act.no} 已生成新的片段视频${refs.length ? `，参考了 ${refs.length} 张画板` : ''}`)
      }, CLIP_MS),
    )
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
      if (c) setSaving({ kind: 'video', file: c.src, src: c.cover, w: 720, h: 1280, duration: c.duration, format: 'MP4', name: `${name} · 片段 ${act.no} ${c.label}`, desc: c.voiceSnap, meta: [['分辨率', c.res], ['时长', `${c.duration}s`], ['模型', videoModelLabel(c.model)]] })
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

  const generated = acts.filter((a) => states[a.id]?.clips.length).length
  if (!act || !st) return null

  // 最小高度铺满视口；故事画板有最小高度，视口较矮时整页滚动
  return (
    <div hidden={hidden} className="ew-fade-in relative flex-col [&:not([hidden])]:flex" style={{ minHeight: 'calc(var(--app-vh) - 86px)' }}>
      <div className="shrink-0 pb-3">
        <ActTabs acts={acts} states={states} active={act.id} onPick={setActive} />
      </div>
      {/* 生成故事画板 + 底部片段视频 */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 pb-4">
        {/* 生成故事画板：当前片段分镜脚本 + 分镜画板 */}
        <StoryBoard act={act} shots={script?.scripts[act.id] ?? []} els={script?.els ?? []} mats={script?.mats ?? []} sec={secOf(act.id)} onSec={(v) => setSecs((m) => ({ ...m, [act.id]: v }))} boards={boards} onBoards={setBoards} />
        {/* 片段视频：横向排列，超出横向滚动 */}
        <section className="shrink-0 rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
          <header className="mb-3">
            <SectionTitle icon={Clapperboard} title="片段视频">
              <span className="ml-1 truncate text-[12px] text-fg-3">{st.generating ? '生成中，可切换到其他片段继续编辑' : '悬浮卡片可选择使用，选中的版本用于剪辑合成'}</span>
            </SectionTitle>
          </header>
          <ClipList act={act} state={st} onGenerate={generate} ops={ops} orig={false} />
        </section>
      </div>
      {/* 悬浮操作栏吸附在视口底部，不随内容高度下移 */}
      <FloatBar step={STEP.clips} hint={`已生成 ${generated} / ${acts.length} 个片段，确认效果后进入剪辑合成`} onPrev={onPrev} onNext={() => (tip.next(), onNext())} extra={extra && <ModelTip open={tip.open} onClose={tip.close}>{extra}</ModelTip>} />

      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
    </div>
  )
}
