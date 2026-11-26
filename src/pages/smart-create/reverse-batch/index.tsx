import { useEffect, useMemo, useRef, useState } from 'react'
import { Breadcrumb, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useAssets } from '@/pages/assets/store'
import { StepsBar, StepsProvider } from '../element/Chrome'
import { modelOf, type Output } from '../element/OutputSettings'
import BatchGenStep from './BatchGenStep'
import ResultsStep from './ResultsStep'
import SelectTrimStep from './SelectTrimStep'
import {
  RB_STEP,
  RB_STEPS,
  buildInitialBatchData,
  cloneScript,
  comboNoName,
  makeRBTask,
  retryRBTask,
  tickRBTasks,
  type RBCombo,
  type RBDepthVideo,
  type RBElement,
  type RBShotScript,
  type RBTask,
  type RBTrimAnalysis,
} from './data'

const analysisKey = (r: RBTrimAnalysis) =>
  `${r.video.id}:${r.trim[0]}-${r.trim[1]}:${[...r.sel].sort((a, b) => a - b).join(',')}`

const TICK_MS = 280

/**
 * 万象智作 · 批量克隆（三步流程）：
 * 1. 选择爆款（视频范围截取 + 单片段多分镜拆解 + 下一步左侧返回选视频按钮）
 * 2. 批量生成（左全局元素 + 右上截取视频片段 + 右下组合列表，点击「脚本详情」展开右侧抽屉编辑）
 * 3. 生成结果（支持批量下载/保存/删除；点击「编辑视频」直接跳回上一步仅选中该组合并展开其脚本详情抽屉）
 */
export default function ReverseBatchCreate() {
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<RBTrimAnalysis | null>(null)

  return (
    <StepsProvider value={RB_STEPS}>
      <div className="g-sec content-start">
        <TopBar
          left={
            <Breadcrumb
              path={['万象智作', '批量克隆']}
              onGo={(d) => d === 0 && navigate('smart-create')}
            />
          }
          right={<StepsBar step={step} onJump={setStep} />}
        />

        <SelectTrimStep
          step={step}
          onGo={setStep}
          onResult={(r) => {
            setResult((old) => (old && analysisKey(old) === analysisKey(r) ? old : r))
          }}
        />

        {result && (
          <ReverseBatchFlow
            key={analysisKey(result)}
            data={result}
            step={step}
            onGo={setStep}
          />
        )}
      </div>
    </StepsProvider>
  )
}

function ReverseBatchFlow({
  data,
  step,
  onGo,
}: {
  data: RBTrimAnalysis
  step: number
  onGo: (i: number) => void
}) {
  const { items: libraryAssets } = useAssets()
  const initBundle = useMemo(() => buildInitialBatchData(data, libraryAssets), [data]) // eslint-disable-line react-hooks/exhaustive-deps

  const [elements, setElements] = useState<RBElement[]>(initBundle.elements)
  const [depthVideos, setDepthVideos] = useState<RBDepthVideo[]>([])
  const [script, setScript] = useState<RBShotScript[]>(initBundle.script)
  const [comboScripts, setComboScripts] = useState<Record<string, RBShotScript[]>>({})
  const [output, setOutput] = useState<Output>({
    model: modelOf(data.model).id,
    res: data.res,
  })
  const [tasks, setTasks] = useState<RBTask[]>([])
  const [focusComboReq, setFocusComboReq] = useState<{
    comboId: string
    sourceTitle: string
    seq: number
  } | null>(null)
  const [editingSource, setEditingSource] = useState<{
    comboId: string
    parentTitle: string
  } | null>(null)
  const batchCounterRef = useRef(0)
  const taskNoRef = useRef(0)
  const focusSeqRef = useRef(0)
  /** 记录已生成过根组合号（如「组合 02」）及各父标题已派生的子序号计数（如「组合 02」→ 1, 2；「组合 02-1」→ 1） */
  const createdRootsRef = useRef<Set<string>>(new Set())
  const childSeqMapRef = useRef<Record<string, number>>({})

  const allocateChildTitle = (parentTitle: string): string => {
    const nextIdx = (childSeqMapRef.current[parentTitle] ?? 0) + 1
    childSeqMapRef.current[parentTitle] = nextIdx
    return `${parentTitle}-${nextIdx}`
  }

  // 任务队列推进引擎
  const hasActiveTasks = tasks.some((t) => t.status === 'queued' || t.status === 'running')
  useEffect(() => {
    if (!hasActiveTasks) return
    const timer = window.setInterval(() => setTasks(tickRBTasks), TICK_MS)
    return () => clearInterval(timer)
  }, [hasActiveTasks])

  const wasActiveRef = useRef(false)
  useEffect(() => {
    if (wasActiveRef.current && !hasActiveTasks && tasks.length > 0) {
      const failed = tasks.filter((t) => t.status === 'failed').length
      const done = tasks.filter((t) => t.status === 'done').length
      if (failed > 0) {
        toast.warning(`批量克隆结束：成功 ${done} 条，失败 ${failed} 条`)
      } else {
        toast.success(`当前生成队列已全部完成（共 ${done} 条已完成视频）`)
      }
    }
    wasActiveRef.current = hasActiveTasks
  }, [hasActiveTasks, tasks])

  const handleRenameElementInScript = (oldName: string, nextName: string) => {
    const replaceInShots = (shots: RBShotScript[]): RBShotScript[] =>
      shots.map((s) => ({
        ...s,
        camera: s.camera.split(oldName).join(nextName),
        desc: s.desc.split(oldName).join(nextName),
        line: { ...s.line, text: s.line.text.split(oldName).join(nextName) },
      }))
    setScript(replaceInShots)
    setComboScripts((prev) =>
      Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, replaceInShots(v)])),
    )
  }

  const handleSubmitCombos = (combos: RBCombo[]) => {
    const batchNo = ++batchCounterRef.current
    const modelName = modelOf(output.model).name
    const activeSource = editingSource
    const newTasks = combos.map((combo) => {
      const rootTitle = comboNoName(combo.no)
      let taskTitle: string
      if (activeSource && activeSource.comboId === combo.id) {
        taskTitle = allocateChildTitle(activeSource.parentTitle)
      } else if (!createdRootsRef.current.has(rootTitle)) {
        createdRootsRef.current.add(rootTitle)
        taskTitle = rootTitle
      } else {
        taskTitle = allocateChildTitle(rootTitle)
      }
      return makeRBTask({
        no: ++taskNoRef.current,
        title: taskTitle,
        batch: batchNo,
        combo,
        script: comboScripts[combo.id] ?? script,
        modelId: output.model,
        modelName,
        res: output.res,
        fallbackPoster: initBundle.baseAct.cover,
      })
    })
    setEditingSource(null)
    setTasks((prev) => tickRBTasks([...prev, ...newTasks]))
  }

  const handleRetryTasks = (ids: string[]) => {
    setTasks((prev) => tickRBTasks(prev.map((t) => (ids.includes(t.id) ? retryRBTask(t) : t))))
  }

  const handleDeleteTasks = (ids: string[]) => {
    const removeSet = new Set(ids)
    setTasks((prev) => tickRBTasks(prev.filter((t) => !removeSet.has(t.id))))
  }

  // 从生成结果页点击「编辑视频」：补齐该任务用到的素材确保对应组合存在，跳回上一步只选中该组合并展开其脚本详情抽屉
  const handleEditTask = (task: RBTask) => {
    if (task.picks.length > 0) {
      setElements((prev) =>
        prev.map((el) => {
          const pick = task.picks.find((p) => p.elId === el.id)
          if (!pick || el.mats.some((m) => m.id === pick.mat.id)) return el
          return { ...el, mats: [...el.mats, pick.mat] }
        }),
      )
    }
    // 加载被点击视频自身的脚本至该组合（确保从「组合 02」或「组合 02-1」点击编辑时均回显其各自脚本）
    setComboScripts((prev) => ({
      ...prev,
      [task.comboId]: cloneScript(task.script),
    }))
    setEditingSource({ comboId: task.comboId, parentTitle: task.title })
    setFocusComboReq({
      comboId: task.comboId,
      sourceTitle: task.title,
      seq: ++focusSeqRef.current,
    })
    onGo(RB_STEP.config)
  }

  return (
    <>
      <BatchGenStep
        data={data}
        baseAct={initBundle.baseAct}
        elements={elements}
        onElements={setElements}
        depthVideos={depthVideos}
        onDepthVideos={setDepthVideos}
        script={script}
        initialScript={initBundle.script}
        comboScripts={comboScripts}
        onSaveComboScript={(comboId, next) =>
          setComboScripts((prev) => ({ ...prev, [comboId]: cloneScript(next) }))
        }
        onRenameElementInScript={handleRenameElementInScript}
        tasksCount={tasks.length}
        focusComboReq={focusComboReq}
        onClearEditSource={(uncheckedId) => {
          if (!uncheckedId || editingSource?.comboId === uncheckedId) {
            setEditingSource(null)
          }
        }}
        step={step}
        output={output}
        onOutput={setOutput}
        onGo={onGo}
        onSubmit={handleSubmitCombos}
      />

      <ResultsStep
        tasks={tasks}
        step={step}
        onEditTask={handleEditTask}
        onGo={onGo}
        onRetry={handleRetryTasks}
        onDelete={handleDeleteTasks}
      />
    </>
  )
}
