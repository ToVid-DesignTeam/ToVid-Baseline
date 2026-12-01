import { useEffect, useState } from 'react'
import { Breadcrumb, TopBar } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { STEP, StepsBar, StepsProvider } from '../element/Chrome'
import type { Analysis } from '../element/Workshop'
import Editor from '../element/editor/Editor'
import type { ActSnap } from '../element/editor/model'
import { modelOf, type Output } from '../element/OutputSettings'
import type { Resolution } from '../element/Picker'
import SelectHit from './SelectHit'
import ReverseStep from './Workshop'
import { DEFAULT_VIDEO_MODEL } from '@/app/videoModels'

const STEPS = ['选择爆款', '逆向工坊', '剪辑合成'] as const

/** 拆解结果标识：视频或已选分镜变化时重建后续步骤 */
const keyOf = (r: Analysis) => `${r.video.id}:${[...r.sel].sort((a, b) => a - b).join(',')}`

/**
 * 万象智作 · 逆向工坊（新创作）：选择爆款 → 逆向工坊 → 剪辑合成。
 * 选择爆款为本业务独立副本；剪辑合成直接复用各业务共用的 Editor（步骤名通过 StepsProvider 替换）。
 */
export default function ReverseWorkshop() {
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<Analysis | null>(null)
  // 输出设置：每次从第一步进入下一步时带出第一步的选择，第二步可修改
  const [output, setOutput] = useState<Output>({ model: DEFAULT_VIDEO_MODEL.id, res: '720P' })
  // 逆向工坊同步的各片段生成记录与选用版本（剪辑合成的视频素材）
  const [snap, setSnap] = useState<ActSnap[]>([])
  // 剪辑合成：首次进入时初始化时间线，之后保持挂载（切换步骤保留剪辑状态）
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (step === STEP.editor) setEditing(true)
  }, [step])
  useEffect(() => setEditing(false), [result])
  return (
    <StepsProvider value={STEPS}>
      <div className="g-sec content-start">
        <TopBar left={<Breadcrumb path={['万象智作', '逆向工坊']} onGo={(d) => d === 0 && navigate('smart-create')} />} right={<StepsBar step={step} onJump={setStep} />} />
        <SelectHit step={step} onGo={setStep} shots onResult={(r) => (setOutput({ model: modelOf(r.model).id, res: r.res as Resolution }), setResult((old) => (old && keyOf(old) === keyOf(r) ? old : r)))} />
        {result && <ReverseStep key={keyOf(result)} data={result} step={step} onGo={setStep} onSnapshot={setSnap} output={output} onOutput={setOutput} />}
        {result && (editing || step === STEP.editor) && snap.length > 0 && <Editor key={`editor:${keyOf(result)}`} acts={snap} ratio="9:16" step={step} onGo={setStep} task={result.video.name} />}
      </div>
    </StepsProvider>
  )
}
