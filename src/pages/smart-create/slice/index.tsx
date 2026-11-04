import { useEffect, useRef, useState } from 'react'
import { Breadcrumb, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { StepsBar, StepsProvider } from '../element/Chrome'
import { modelOf } from '../element/OutputSettings'
import { makeTask, retryTask, tick, type Task } from '../batch/data'
import Results from '../batch/Results'
import Bind from './Bind'
import Config from './Config'
import { SSTEP, STEPS, type SliceBind, type SliceConfig, type SliceResult } from './data'
import Script, { SLICE_MODEL } from './ScriptStep'
import { scriptCost, scriptLabel, type Script as ScriptT } from './script'
import Upload from './Upload'

const TICK_MS = 300

/**
 * 万象智作 · 切片裂变（新创作）：素材上传 → 信息绑定 → 参数配置 → 脚本预览 → 生成视频。
 * 各步骤保持挂载（切换步骤保留状态）；脚本预览按「解析结果 + 绑定信息 + 参数配置」签名重新挂载（配置变化即重新生成脚本），
 * 生成任务保存在本层，重新生成脚本不影响已提交的任务；生成视频步骤复用批量复刻的生成结果页。
 */
export default function SliceFission() {
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<SliceResult | null>(null)
  const [bind, setBind] = useState<SliceBind | null>(null)
  const [config, setConfig] = useState<SliceConfig | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const batch = useRef(0)
  const sig = JSON.stringify([result?.parse, result?.excluded, result?.video.duration, bind, config])

  // 任务调度：有排队或生成中的任务时按固定间隔推进
  const active = tasks.some((t) => t.status === 'queued' || t.status === 'running')
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setTasks(tick), TICK_MS)
    return () => clearInterval(id)
  }, [active])
  // 一轮任务全部结束时提示结果
  const was = useRef(false)
  useEffect(() => {
    if (was.current && !active && tasks.length) {
      const failed = tasks.filter((t) => t.status === 'failed').length
      const done = tasks.filter((t) => t.status === 'done').length
      if (failed) toast.warning(`切片裂变已结束：成功 ${done} 条，失败 ${failed} 条，可在生成视频中重试`)
      else toast.success(`切片裂变已完成，共 ${done} 条视频`)
    }
    was.current = active
  }, [active, tasks])

  const submit = (scripts: ScriptT[], posterOf: (s: ScriptT) => string) => {
    const b = ++batch.current
    const model = modelOf(config?.model ?? SLICE_MODEL).name
    const res = config?.res ?? '2K'
    setTasks((list) => tick([...list, ...scripts.map((s, i) => ({ ...makeTask(list.length + i + 1, b, { id: s.id, picks: [] }, model, res, s.dur, scriptCost(s.dur)), label: `${scriptLabel(s)} · ${s.style}`, poster: posterOf(s) }))]))
  }
  const retry = (ids: string[]) => setTasks((list) => tick(list.map((t) => (ids.includes(t.id) ? retryTask(t) : t))))

  return (
    <StepsProvider value={STEPS}>
      <div className="g-sec content-start">
        <TopBar left={<Breadcrumb path={['万象智作', '切片裂变']} onGo={(d) => d === 0 && navigate('smart-create')} />} right={<StepsBar step={step} onJump={setStep} />} />
        <Upload step={step} onGo={setStep} onResult={setResult} />
        {result && (
          <>
            <Bind step={step} onGo={setStep} onResult={setBind} />
            <Config step={step} onGo={setStep} onResult={setConfig} source={result.video.duration} />
            {bind && config && <Script key={sig} step={step} onGo={setStep} result={result} bind={bind} config={config} tasks={tasks.length} onSubmit={submit} />}
            <Results tasks={tasks} step={step} onGo={setStep} onRetry={retry} onCancel={(ids) => setTasks((list) => tick(list.filter((t) => !(ids.includes(t.id) && t.status === 'queued'))))} steps={{ config: SSTEP.script, result: SSTEP.generate }} prefix="裂变" configName="脚本预览" />
          </>
        )}
      </div>
    </StepsProvider>
  )
}
