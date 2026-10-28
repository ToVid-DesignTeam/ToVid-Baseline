import { useMemo, useState } from 'react'
import { Breadcrumb, TopBar } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { StepsBar, StepsProvider } from '../element/Chrome'
import Editor from '../element/editor/Editor'
import type { ActSnap } from '../element/editor/model'
import { AssetBinding } from './AssetBinding'
import { ClipGen } from './ClipGen'
import { STEP, STEPS, type Frame, type Params, type Shot } from './data'
import { OutputSettings } from './OutputSettings'
import SelectScript, { type Brief } from './SelectScript'
import { ScriptEdit, Storyboard } from './Steps'

const sigOf = (list: Shot[]) => JSON.stringify(list.map((s) => [s.id, s.text, s.sec]))


/**
 * 万象智作 · 自主创作（#/smart-create/free）：生成脚本 → 脚本编辑 → 分镜清单 → 资产绑定 → 画板与视频 → 剪辑合成。
 * 剪辑合成直接复用各业务共用的 Editor（步骤名通过 StepsProvider 替换，at / prev 传入本流程的步骤序号）。
 * 各步骤到达后保持挂载（隐藏切换），返回上一步不丢失状态；
 * 确认生成分镜后脚本锁定为只读；回到第一步重新生成脚本后解锁，后续步骤按新脚本重建。
 */
export default function FreeCreate() {
  const [step, setStep] = useState<number>(STEP.script)
  const [brief, setBrief] = useState<Brief | null>(null)
  const [shots, setShots] = useState<Shot[]>([])
  // 离开脚本编辑时的脚本快照：rev 变化时重建后续步骤
  const [gen, setGen] = useState<{ rev: number; sig: string; shots: Shot[] }>({ rev: 0, sig: '', shots: [] })
  const [reached, setReached] = useState<number>(STEP.script)
  // 每次生成 / 解析脚本递增：脚本编辑重新挂载并展示骨架屏
  const [briefRev, setBriefRev] = useState(0)
  // 输出设置：生成脚本时带出第一步的参数，后续步骤可在底部操作栏「输出设置」中修改（视频时长除外）
  const [params, setParams] = useState<Params | null>(null)
  // 脚本编辑仍使用原始 brief（其生成动效依赖 brief 引用）；其余步骤使用合并了最新输出设置的 brief
  const live = useMemo(() => brief && params && { ...brief, params }, [brief, params])
  const go = (i: number) => (setStep(i), setReached((r) => Math.max(r, i)))

  const start = (b: Brief) => {
    setBrief(b)
    setParams(b.params)
    setShots(b.shots)
    setGen((g) => ({ rev: g.rev + 1, sig: '', shots: [] }))
    setBriefRev((r) => r + 1)
    setReached(STEP.edit)
    setStep(STEP.edit)
  }
  const toBoard = () => {
    const sig = sigOf(shots)
    if (sig !== gen.sig) {
      setGen((g) => ({ rev: g.rev + 1, sig, shots }))
      setReached(STEP.board)
    }
    go(STEP.board)
  }
  const later = reached >= STEP.board && gen.shots.length > 0
  // 分镜清单同步的分镜（画板与视频按分镜生成画板）；画板与视频同步的片段视频（剪辑合成的视频素材）
  const [frames, setFrames] = useState<Frame[]>([])
  const [snap, setSnap] = useState<ActSnap[]>([])
  // 资产绑定同步的各幕已占用图片数（画板与视频的参考图名额）
  const [usage, setUsage] = useState<number[]>([])

  const output = params && <OutputSettings value={params} onChange={setParams} />

  return (
    <StepsProvider value={STEPS}>
      <div className="g-sec content-start">
        <TopBar left={<Breadcrumb path={['万象智作', '自主创作']} onGo={(d) => d === 0 && navigate('smart-create')} />} right={<StepsBar step={step} onJump={setStep} />} />
        <SelectScript hidden={step !== STEP.script} onDone={start} />
        {brief && live && (
          <>
            <ScriptEdit key={`edit:${briefRev}`} hidden={step !== STEP.edit} brief={brief} shots={shots} onShots={setShots} locked={reached >= STEP.board} onPrev={() => setStep(STEP.script)} onNext={toBoard} extra={output} />
            {later && <Storyboard key={`board:${gen.rev}`} hidden={step !== STEP.board} brief={live} shots={gen.shots} onFrames={setFrames} onPrev={() => setStep(STEP.edit)} onNext={() => go(STEP.assets)} extra={output} />}
            {later && reached >= STEP.assets && <AssetBinding key={`assets:${gen.rev}`} hidden={step !== STEP.assets} brief={live} frames={frames} onUsage={setUsage} onPrev={() => setStep(STEP.board)} onNext={() => go(STEP.clips)} extra={output} />}
            {later && reached >= STEP.clips && <ClipGen key={`clips:${gen.rev}`} hidden={step !== STEP.clips} brief={live} shots={gen.shots} frames={frames} usage={usage} onSnapshot={setSnap} onPrev={() => setStep(STEP.assets)} onNext={() => go(STEP.compose)} extra={output} />}
            {/* 剪辑合成：画布比例跟随本次创作参数（含输出设置中的修改） */}
            {later && reached >= STEP.compose && snap.length > 0 && <Editor key={`compose:${gen.rev}`} acts={snap} ratio={live.params.ratio} step={step} onGo={setStep} at={STEP.compose} prev={STEP.clips} task={brief.product?.name ?? '自主创作'} />}
          </>
        )}
      </div>
    </StepsProvider>
  )
}
