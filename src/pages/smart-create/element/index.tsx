import { useEffect, useState } from 'react'
import { Breadcrumb, TopBar } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { STEP, StepsBar } from './Chrome'
import SelectHit from './SelectHit'
import Workshop, { type Analysis } from './Workshop'
import { modelOf, type Output } from './OutputSettings'
import type { Resolution } from './Picker'
import Editor from './editor/Editor'
import type { ActSnap } from './editor/model'
import type { Mode } from './ModePicker'
import { DEFAULT_VIDEO_MODEL } from '@/app/videoModels'

/** 拆解结果标识：视频或已选分镜变化时重建元素工坊 */
const keyOf = (r: Analysis) => `${r.video.id}:${[...r.sel].sort((a, b) => a - b).join(',')}`

/** 万象智作 · 元素工坊（新创作）：选择爆款 → 元素工坊 → 剪辑合成（拆解报告在选择爆款步骤中以弹窗查看） */
export default function ElementWorkshop() {
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<Analysis | null>(null)
  const [snap, setSnap] = useState<ActSnap[]>([])
  // 输出设置：每次从第一步进入下一步时带出第一步的选择，第二步可修改
  const [output, setOutput] = useState<Output>({ model: DEFAULT_VIDEO_MODEL.id, res: '720P' })
  // 复刻模式单独保存：切换模式不重建元素工坊，经典 / 精细两套编辑状态并存
  const [mode, setMode] = useState<Mode>('classic')
  // 剪辑合成：首次进入时以当前生成记录初始化时间线，之后保持挂载（切换步骤保留剪辑状态）
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (step === STEP.editor) setEditing(true)
  }, [step])
  useEffect(() => setEditing(false), [result])
  return (
    <div className="g-sec content-start">
      <TopBar left={<Breadcrumb path={['万象智作', '元素工坊']} onGo={(d) => d === 0 && navigate('smart-create')} />} right={<StepsBar step={step} onJump={setStep} />} />
      <SelectHit step={step} onGo={setStep} onResult={(r) => (setOutput({ model: modelOf(r.model).id, res: r.res as Resolution }), setMode(r.mode ?? 'classic'), setResult((old) => (old && keyOf(old) === keyOf(r) ? old : r)))} />
      {/* 元素工坊：保持挂载，切换步骤后保留编辑与生成状态 */}
      {result && <Workshop key={keyOf(result)} data={result} step={step} onGo={setStep} onSnapshot={setSnap} output={output} onOutput={setOutput} mode={mode} />}
      {/* 剪辑合成：画布比例跟随本次任务生成视频的比例（元素工坊生成 9:16 竖版） */}
      {result && (editing || step === STEP.editor) && snap.length > 0 && <Editor key={`editor:${keyOf(result)}`} acts={snap} ratio="9:16" step={step} onGo={setStep} task={result.video.name} />}
    </div>
  )
}
