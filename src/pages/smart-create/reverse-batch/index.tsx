import { useEffect, useState } from 'react'
import { Breadcrumb, TopBar } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { STEP, StepsBar, StepsProvider } from '../element/Chrome'
import Editor from '../element/editor/Editor'
import type { ActSnap } from '../element/editor/model'
import { modelOf, type Output } from '../element/OutputSettings'
import BatchGenStep from './BatchGenStep'
import SelectTrimStep from './SelectTrimStep'
import { RB_STEPS, type RBTrimAnalysis } from './data'

const analysisKey = (r: RBTrimAnalysis) =>
  `${r.video.id}:${r.trim[0]}-${r.trim[1]}:${[...r.sel].sort((a, b) => a - b).join(',')}`

/**
 * 万象智作 · 逆向批量生成（三步流程）：
 * 1. 选择爆款（含 >15s 范围截取提醒、原视频已拆解免扣豆、单片段多分镜拆解）
 * 2. 批量生成（全局元素多选绑定 + 组合生成抽屉式抽卡 + 单段可编辑脚本联动新生成）
 * 3. 剪辑合成（完全复用全站共用 Editor）
 */
export default function ReverseBatchCreate() {
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<RBTrimAnalysis | null>(null)
  const [output, setOutput] = useState<Output>({ model: 'v21', res: '720P' })
  const [snaps, setSnaps] = useState<ActSnap[]>([])
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (step === STEP.editor) setEditing(true)
  }, [step])

  useEffect(() => {
    setEditing(false)
  }, [result])

  const snapKey = snaps.map((s) => `${s.id}:${s.selected}`).join('|')

  return (
    <StepsProvider value={RB_STEPS}>
      <div className="g-sec content-start">
        <TopBar
          left={
            <Breadcrumb
              path={['万象智作', '逆向批量生成']}
              onGo={(d) => d === 0 && navigate('smart-create')}
            />
          }
          right={<StepsBar step={step} onJump={setStep} />}
        />

        <SelectTrimStep
          step={step}
          onGo={setStep}
          onResult={(r) => {
            setOutput({ model: modelOf(r.model).id, res: r.res })
            setResult((old) => (old && analysisKey(old) === analysisKey(r) ? old : r))
          }}
        />

        {result && (
          <BatchGenStep
            key={analysisKey(result)}
            data={result}
            step={step}
            output={output}
            onOutput={setOutput}
            onGo={setStep}
            onSnapshot={setSnaps}
          />
        )}

        {result && (editing || step === STEP.editor) && snaps.length > 0 && (
          <Editor
            key={`rb-editor:${analysisKey(result)}:${snapKey}`}
            acts={snaps}
            ratio="9:16"
            step={step}
            onGo={setStep}
            task={result.video.name}
          />
        )}
      </div>
    </StepsProvider>
  )
}
