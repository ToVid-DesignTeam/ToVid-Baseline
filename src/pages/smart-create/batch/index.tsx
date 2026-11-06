import { useEffect, useMemo, useRef, useState } from 'react'
import { Breadcrumb, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { StepsBar, StepsProvider } from '../element/Chrome'
import { modelOf, type Output } from '../element/OutputSettings'
import type { Resolution } from '../element/Picker'
import type { Analysis } from '../element/Workshop'
import SelectHit from '../reverse/SelectHit'
import Config from './Config'
import Replicate from './Replicate'
import Results from './Results'
import { buildElements, costOf, durationOf, makeTask, retryTask, tick, type BatchEl, type Combo, type Task } from './data'
import { STEPS } from './steps'
import { wholeAct } from './VideoInfo'

/** 拆解结果标识：视频或分镜变化时重建后续步骤 */
const keyOf = (r: Analysis) => `${r.video.id}:${[...r.sel].sort((a, b) => a - b).join(',')}`
const TICK_MS = 300

/**
 * 万象智作 · 批量复刻（新创作）：选择爆款 → 批量复刻 → 生成配置 → 生成结果。
 * 选择爆款复用逆向工坊的步骤（不选择商品；拆解完成后选择分镜，同元素工坊）；后续三步保持挂载，切换步骤保留编辑、勾选与生成进度。
 */
export default function BatchReplicate() {
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<Analysis | null>(null)
  return (
    <StepsProvider value={STEPS}>
      <div className="g-sec content-start">
        <TopBar left={<Breadcrumb path={['万象智作', '批量复刻']} onGo={(d) => d === 0 && navigate('smart-create')} />} right={<StepsBar step={step} onJump={setStep} />} />
        <SelectHit step={step} onGo={setStep} product={false} shots next="批量复刻" onResult={(r) => setResult((old) => (old && keyOf(old) === keyOf(r) ? old : r))} />
        {result && <Flow key={keyOf(result)} data={result} step={step} onGo={setStep} />}
      </div>
    </StepsProvider>
  )
}

function Flow({ data, step, onGo }: { data: Analysis; step: number; onGo: (i: number) => void }) {
  const built = useMemo(() => buildElements(data), [data])
  const [els, setEls] = useState<BatchEl[]>(built.els)
  const whole = useMemo(() => wholeAct(data, built.acts), [data, built])
  /** 口播文案：回显原视频口播，批量复刻 / 生成配置共用 */
  const [voice, setVoice] = useState(whole.voice)
  // 输出设置：带出第一步的选择，可在生成配置中修改
  const [output, setOutput] = useState<Output>({ model: modelOf(data.model).id, res: data.res as Resolution })
  const [tasks, setTasks] = useState<Task[]>([])
  const batch = useRef(0)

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
      if (failed) toast.warning(`批量复刻已结束：成功 ${done} 条，失败 ${failed} 条，可在生成结果中重试`)
      else toast.success(`批量复刻已完成，共 ${done} 条视频`)
    }
    was.current = active
  }, [active, tasks])

  const submit = (combos: Combo[]) => {
    const b = ++batch.current
    const model = modelOf(output.model).name
    const dur = durationOf(built.acts)
    const cost = costOf(built.acts)
    setTasks((list) => tick([...list, ...combos.map((c, i) => makeTask(list.length + i + 1, b, c, model, output.res, dur, cost))]))
  }
  const retry = (ids: string[]) => setTasks((list) => tick(list.map((t) => (ids.includes(t.id) ? retryTask(t) : t))))

  return (
    <>
      <Replicate whole={whole} voice={voice} onVoice={setVoice} acts={built.acts} els={els} onEls={setEls} step={step} onGo={onGo} output={output} onOutput={setOutput} />
      <Config whole={whole} voice={voice} onVoice={setVoice} acts={built.acts} els={els} onEls={setEls} tasks={tasks} step={step} onGo={onGo} output={output} onOutput={setOutput} onSubmit={submit} />
      <Results tasks={tasks} step={step} onGo={onGo} onRetry={retry} onCancel={(ids) => setTasks((list) => tick(list.filter((t) => !(ids.includes(t.id) && t.status === 'queued'))))} />
    </>
  )
}
