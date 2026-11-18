import { useState } from 'react'
import { AutoGrid, Breadcrumb, Btn, Drawer, MediaBlank, MediaCard, ModalBody, Plus, Tag, TitleHead, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { StepsProvider } from '@/pages/smart-create/element/Chrome'
import Editor from '@/pages/smart-create/element/editor/Editor'
import { contentEnd, fmtClock, type Doc } from '@/pages/smart-create/element/editor/model'

/** 单步骤：编辑器不显示步骤计数与上一步 */
const STEPS = ['剪辑合成'] as const

type Status = 'draft' | 'composing' | 'done'
/** 剪辑合成任务：每个任务保存自己的时间线；合成后记录成片名称与保存位置 */
type Job = { id: string; name: string; createdAt: number; status: Status; doc?: Doc; path?: string }
const STATUS_OF: Record<Status, { name: string; tone: 'neutral' | 'accent' | 'success' }> = { draft: { name: '草稿', tone: 'neutral' }, composing: { name: '合成中', tone: 'accent' }, done: { name: '已完成', tone: 'success' } }
let seq = 0
const newJob = (n: number): Job => ({ id: `job-${Date.now().toString(36)}-${seq++}`, name: `剪辑任务 ${n}`, createdAt: Date.now(), status: 'draft' })
const pad = (n: number) => String(n).padStart(2, '0')
const fmtTime = (t: number) => {
  const d = new Date(t)
  return `${d.getMonth() + 1}-${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const coverOf = (d?: Doc) =>
  d?.tracks
    .filter((t) => t.type === 'video')
    .flatMap((t) => t.clips)
    .sort((a, b) => a.start - b.start)[0]?.cover

/**
 * 百宝箱 · 剪辑合成（#/toolbox/compose）：编辑区与万象智作各功能的剪辑合成一致（复用同一 Editor 的独立模式），无步骤条与底部悬浮操作栏；
 * 顶栏右侧「历史 / 合成成片」：历史为剪辑合成任务列表（点击切换任务，时间线按任务保存），合成成片先命名并选择素材库保存目录。
 */
export default function ComposePage() {
  const [jobs, setJobs] = useState<Job[]>(() => [newJob(1)])
  const [cur, setCur] = useState(jobs[0].id)
  const [history, setHistory] = useState(false)
  const job = jobs.find((j) => j.id === cur) ?? jobs[0]
  const patch = (id: string, p: Partial<Job>) => setJobs((l) => l.map((j) => (j.id === id ? { ...j, ...p } : j)))
  // 合成中切换任务会中断合成：合成完成前不可切换
  const busy = () => job.status === 'composing' && (toast.info('当前任务正在合成，完成后再切换'), true)
  const create = () => {
    if (busy()) return
    const j = newJob(jobs.length + 1)
    setJobs((l) => [j, ...l])
    setCur(j.id)
    setHistory(false)
  }
  const id = job.id
  return (
    <StepsProvider value={STEPS}>
      <div className="g-sec content-start">
        <Editor
          key={id}
          acts={[]}
          ratio="9:16"
          step={0}
          at={0}
          prev={0}
          onGo={() => {}}
          task={job.name}
          standalone={{
            top: <Breadcrumb path={['百宝箱', '剪辑合成']} onGo={(d) => d === 0 && navigate('toolbox')} />,
            seed: job.doc,
            name: job.name,
            onDoc: (doc) => setJobs((l) => l.map((j) => (j.id === id && j.doc !== doc ? { ...j, doc } : j))),
            onHistory: () => setHistory(true),
            onStart: (name) => patch(id, { name, status: 'composing' }),
            onComposed: ({ path }) => patch(id, { status: 'done', path }),
          }}
        />
      </div>

      {/* 历史：剪辑合成任务卡片（新的在前），点击切换到该任务继续编辑 */}
      <Drawer open={history} onClose={() => setHistory(false)} side="right" label="剪辑合成任务">
        <TitleHead title="剪辑合成任务" />
        <ModalBody>
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[12px] text-fg-3">共 {jobs.length} 个任务，点击卡片切换</span>
            <Btn v="secondary" s="sm" onClick={create}>
              <Plus size={16} />
              新建任务
            </Btn>
          </div>
          <AutoGrid min={180} max={2}>
            {jobs.map((j) => {
              const st = STATUS_OF[j.status]
              const cover = coverOf(j.doc)
              const len = j.doc ? contentEnd(j.doc) : 0
              return (
                <div key={j.id} className={j.id === cur ? 'rounded-xl ring-2 ring-accent ring-offset-4 ring-offset-surface' : ''}>
                  <MediaCard
                    bare
                    badge={<Tag tone={st.tone}>{j.id === cur ? `当前 · ${st.name}` : st.name}</Tag>}
                    title={j.name}
                    sub={`${fmtTime(j.createdAt)} · ${len ? fmtClock(len) : '未添加内容'}`}
                    media={cover ? <img src={cover} alt="" draggable={false} className="size-full object-cover" /> : <MediaBlank size={40} />}
                    onOpen={() => (j.id === cur || !busy()) && (setCur(j.id), setHistory(false))}
                  />
                </div>
              )
            })}
          </AutoGrid>
        </ModalBody>
      </Drawer>
    </StepsProvider>
  )
}
