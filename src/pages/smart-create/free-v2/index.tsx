import { useState } from 'react'
import { Breadcrumb, TopBar } from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import References from '@/pages/knowledge/References'
import { useKnowledgeKey } from '@/pages/knowledge/store'
import { saveScriptProject, useSmartStore } from '../store'
import { StepsBar, StepsProvider } from '../element/Chrome'
import Editor from '../element/editor/Editor'
import type { ActSnap } from '../element/editor/model'
import { modelOf } from '../element/OutputSettings'
import type { Analysis } from '../element/Workshop'
import type { Params } from '../free/data'
import { OutputSettings } from '../free/OutputSettings'
import SelectScript, { type Brief } from '../free/SelectScript'
import ReverseStep, { type ScriptSnap } from '../reverse/Workshop'
import { ClipGen } from './ClipGen'
import { STEP, STEPS, outputOf, toAnalysis } from './data'

/**
 * 万象智作 · 自主创作 v2（#/smart-create/free）：生成脚本 → 脚本编辑 → 片段生成 → 剪辑合成。
 * - 生成脚本：沿用 v1 第一步（free/SelectScript）；
 * - 脚本编辑：直接复用逆向工坊步骤（reverse/Workshop，不做修改），生成的脚本按幕转换为其拆解结果；
 * - 片段生成：本目录 ClipGen；
 * - 剪辑合成：沿用各业务共用的 Editor（同 v1 第六步）。
 * 旧版六步流程保留在 free/，地址 #/smart-create/free-v1。
 * 每次生成 / 解析脚本后重建后续步骤；各步骤到达后保持挂载（隐藏切换），返回上一步不丢失状态。
 */
export default function FreeCreateV2() {
  const [, from, id] = useSubPath()
  const space = useKnowledgeKey()
  const { projects } = useSmartStore()
  const initial = from === 'project' ? projects.find(p => p.id === id)?.script?.brief : undefined
  const [step, setStep] = useState<number>(initial ? STEP.edit : STEP.script)
  const [reached, setReached] = useState<number>(step)
  const [brief, setBrief] = useState<Brief | null>(initial ?? null)
  const [data, setData] = useState<Analysis | null>(() => initial ? toAnalysis(initial, 0) : null)
  const [rev, setRev] = useState(0)
  // 输出设置：选择模型 / 视频时长（只读）/ 视频比例 / 清晰度，默认带出第一步的创作参数，可在后续步骤的输出设置抽屉中修改
  const [params, setParams] = useState<Params | null>(initial?.params ?? null)
  const output = params && outputOf(params)
  // 脚本编辑同步的片段（片段生成的输入）；片段生成同步的片段（剪辑合成的视频素材）
  const [edited, setEdited] = useState<ActSnap[]>([])
  const [snap, setSnap] = useState<ActSnap[]>([])
  // 脚本编辑同步的分镜脚本、绑定元素与素材（片段生成的故事画板）
  const [script, setScript] = useState<ScriptSnap | null>(null)
  const go = (i: number) => (setStep(i), setReached((r) => Math.max(r, i)))

  const start = (b: Brief) => {
    if (b.references) {
      const projectId = saveScriptProject(space, b, initial ? id : undefined)
      navigate(`smart-create/free/project/${projectId}`)
    }
    const r = rev + 1
    setRev(r)
    setBrief(b)
    setData(toAnalysis(b, r))
    setParams(b.params)
    setEdited([])
    setSnap([])
    setScript(null)
    setReached(STEP.edit)
    setStep(STEP.edit)
  }
  const name = brief?.productName || brief?.product?.name || '自主创作'
  const extra = params && <OutputSettings value={params} onChange={setParams} withStyle={false} />

  return (
    <StepsProvider value={STEPS}>
      <div className="g-sec content-start">
        <TopBar left={
          <div className="flex min-w-0 items-center gap-3">
            <Breadcrumb path={['万象智作', from === 'knowledge-base' ? '商品营销脚本' : '自主创作']} onGo={(d) => d === 0 && navigate('smart-create')} />
            {step !== STEP.script && brief?.references && <References refs={brief.references} disabled={brief.scope?.length === 0} />}
          </div>
        } right={<StepsBar step={step} onJump={setStep} />} />
        <SelectScript hidden={step !== STEP.script} onDone={start} flushSegmented initial={initial}
          marketing={from === 'knowledge-base' ? { baseId: id } : undefined} />
        {brief && data && params && output && (
          <>
            {/* 逆向工坊步骤内部按 0 / 2 跳转上一步 / 下一步，对应本流程的生成脚本 / 片段生成 */}
            <ReverseStep key={`edit:${rev}`} data={data} step={step} onGo={go} onSnapshot={setEdited} onScripts={setScript} output={output} onOutput={(o) => setParams((p) => p && { ...p, model: modelOf(o.model).name, resolution: o.res })} settings={extra} renamable={false} allActs tip={false} />
            {reached >= STEP.clips && edited.length > 0 && <ClipGen key={`clips:${rev}`} hidden={step !== STEP.clips} snap={edited} script={script} name={name} output={output} onSnapshot={setSnap} onPrev={() => setStep(STEP.edit)} onNext={() => go(STEP.compose)} extra={extra} />}
            {/* 剪辑合成：画布比例跟随输出设置中的视频比例（默认为第一步的创作参数） */}
            {reached >= STEP.compose && snap.length > 0 && <Editor key={`compose:${rev}`} acts={snap} ratio={params.ratio} step={step} onGo={setStep} at={STEP.compose} prev={STEP.clips} task={name} />}
          </>
        )}
      </div>
    </StepsProvider>
  )
}
