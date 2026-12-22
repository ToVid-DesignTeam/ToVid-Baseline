import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, Btn, Clapperboard, Copy, MessageSquare, Ring, Sparkles, Tag, copyText,
} from '@/aurora-kit'
import { navigate } from '@/app/router'
import { useAssets } from '../assets/store'
import { SKILLS } from '../community/SkillStore'
import References from '../knowledge/References'
import { uid, type Base, type Scope } from '../knowledge/model'
import { useKnowledgeKey } from '../knowledge/store'
import { DEFAULT_PARAMS, newShot } from '../smart-create/free/data'
import { saveScriptProject, useSmartStore } from '../smart-create/store'
import Composer, { type Tool } from './Composer'
import { productsOf, reply, scriptText, suggest, type Script, type Sources, type Task, type Turn } from './script'

function Output({ script, version, created, open }: { script: Script; version: number; created: boolean; open: () => void }) {
  return (
    <div className="mt-4 rounded-md bg-surface-2 p-3 @min-lg:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Clapperboard size={20} className="text-accent" />
        <span className="min-w-0 truncate text-base font-semibold">{script.product} · 短视频脚本</span>
        <Tag>{script.duration} 秒</Tag><Tag>第 {version} 版</Tag>
      </div>
      <div className="my-2 divide-y divide-line">
        {script.scenes.map(scene => (
          <div key={scene.name} className="flex flex-col gap-2 py-4 text-sm leading-6 @min-lg:flex-row @min-lg:gap-5">
            <div className="flex shrink-0 items-baseline gap-2 @min-lg:w-20 @min-lg:flex-col @min-lg:gap-0">
              <p className="font-semibold">{scene.name}</p>
              <span className="num text-xs text-fg-3">{scene.start}–{scene.end}s</span>
            </div>
            <div className="min-w-0 flex-1 break-words">
              <p className="text-fg-2">{scene.visual}</p>
              <p className="mt-1 font-medium">“{scene.voice}”</p>
            </div>
          </div>
        ))}
      </div>
      {!script.references.length && <p className="mb-3 text-xs text-fg-3">{script.scope?.length === 0 ? '本版未使用知识库。' : '没有匹配到可用知识，已按创作需求生成。'}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <References refs={script.references} disabled={script.scope?.length === 0} />
        <Btn v="ghost" s="sm" onClick={() => copyText(scriptText(script), '脚本已复制')}><Copy size={16} />复制脚本</Btn>
        <Btn s="sm" className="ml-auto" onClick={open}>{created ? '打开项目' : '创建项目并编辑'}<ArrowRight size={16} /></Btn>
      </div>
    </div>
  )
}

function SourceTags({ sources }: { sources: Sources }) {
  const tags = [sources.skill, sources.product?.name, sources.report?.name, ...sources.materials].filter(Boolean)
  if (!tags.length) return null
  return (
    <div className="mt-2 flex flex-wrap justify-end gap-1.5">
      {tags.map((name, i) => <Tag key={i} tone="accent"><span className="max-w-56 truncate">{name}</span></Tag>)}
    </div>
  )
}

type Props = {
  task?: Task
  bases: Base[]
  skill?: string
  initialKnowledgeScope?: Scope
  fromKnowledgeEntry?: boolean
  save: (task: Task) => void
  tool: Tool
  select: (tool: Tool) => void
}

export default function Conversation({ task, bases, skill, initialKnowledgeScope, fromKnowledgeEntry, save, tool, select }: Props) {
  const space = useKnowledgeKey()
  const { items } = useAssets()
  const { projects } = useSmartStore()
  const [text, setText] = useState('')
  const [scope, setScope] = useState<Scope>(task?.scope)
  const turns = task?.turns ?? []
  const last = turns[turns.length - 1]
  const [sources, setSources] = useState<Sources>(() => last?.sources ?? { materials: [], skill: SKILLS.find(s => s.id === skill)?.name })
  const [now, tick] = useState(Date.now)
  const pending = !!last && last.readyAt > now
  const scroll = useRef<HTMLDivElement>(null)
  const composer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!pending) return
    const timer = window.setTimeout(() => tick(last.readyAt), Math.max(0, last.readyAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [last, pending])
  useEffect(() => {
    const el = scroll.current
    if (el) el.scrollTop = el.scrollHeight
  }, [last, pending])

  function send(request: string, selected: Sources, fileText = '') {
    if (pending) return
    const current = task ?? { id: uid(), title: '', updated: Date.now(), scope, turns: [] }
    const turn = reply(current, request, selected, bases, fileText)
    setSources(selected)
    save({ ...current, title: current.title || request.slice(0, 32), turns: [...turns, turn], updated: Date.now() })
  }

  function openProject(turn: Turn, existing: boolean) {
    const script = turn.script
    if (!script || !task) return
    if (existing) return navigate(`smart-create/free/project/${script.projectId}`)
    const clean = (s: string) => s.replace(/[“"]([^”"]+)[”"]/g, '「$1」').replace(/[“”"]/g, '')
    const projectId = saveScriptProject(space, {
      product: items.find(a => a.id === turn.sources.product?.id && !a.deletedAt) ?? null,
      productName: script.product, source: 'generate', style: null,
      prompt: turns.slice(0, turns.indexOf(turn) + 1).map(t => t.request).join('\n').slice(-2000),
      params: { ...DEFAULT_PARAMS, duration: script.duration },
      scope: script.scope, references: script.references,
      shots: script.scenes.map(s => newShot(`${clean(s.visual)}，配合口播“${clean(s.voice)}”`, s.end - s.start)),
    })
    save({ ...task, turns: turns.map(t => t.id === turn.id ? { ...turn, script: { ...script, projectId } } : t) })
    navigate(`smart-create/free/project/${projectId}`)
  }
  const quick = last?.script ? ['换个开场，更有反差', '精简到 15 秒', '改成轻松的小故事，不硬推'] :
    [...productsOf(bases, scope).slice(0, 3), '先写通用脚本']
  let version = 0
  return (
    <div className="@container flex h-full min-h-0 flex-col">
    <div className="flex min-h-0 flex-1 flex-col p-3 @min-lg:p-4">
      {task && (
        <div className="flex shrink-0 items-center gap-2 px-1 pt-1 pb-3">
          <MessageSquare size={16} className="text-fg-3" />
          <span className="truncate text-sm font-semibold">{task.title || '新建任务'}</span>
          <span className="ml-auto shrink-0 text-xs text-fg-3">本地演示</span>
        </div>
      )}
      {!last ? (
        <div className="scroll-hover flex min-h-0 flex-1 flex-col overflow-y-auto pb-4">
          <div className="flex min-h-24 flex-1 items-center justify-center">
            <p role="heading" aria-level={1} className="text-center text-xl font-bold tracking-tight @min-lg:text-2xl">今天有什么视频脚本要生成？</p>
          </div>
          <div className="flex flex-col items-start gap-2 px-1">
            <p className="mb-0.5 text-sm font-medium text-fg-3">猜你喜欢</p>
            {suggest(bases, scope).map(s => (
              <Btn key={s} v="ghost" className="h-auto! min-h-10 max-w-full rounded-md! px-3! py-2 text-left text-sm! font-medium! text-fg! ring-1 ring-line hover:text-accent! hover:ring-accent/30"
                onClick={() => { select(null); setText(s); composer.current?.querySelector('textarea')?.focus() }}>
                <span className="min-w-0 whitespace-normal">{s}</span>
              </Btn>
            ))}
          </div>
        </div>
      ) : (
        <div ref={scroll} className="scroll-hover min-h-0 flex-1 overflow-y-auto" role="log" aria-label="编导对话">
          <div className="mx-auto max-w-4xl space-y-8 px-2 pt-4 pb-6">
            {turns.map(turn => {
              const waiting = turn === last && pending
              const created = projects.some(p => p.id === turn.script?.projectId)
              return (
                <div key={turn.id} className="space-y-6">
                  <div className="ml-auto w-fit max-w-4/5 rounded-lg rounded-tr-xs bg-accent-soft px-4 py-3">
                    <p className="text-sm leading-6 break-words whitespace-pre-wrap">{turn.request}</p>
                    <SourceTags sources={turn.sources} />
                  </div>
                  <div className="flex flex-col items-start gap-2 @min-lg:flex-row @min-lg:gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent text-white"><Sparkles size={20} /></span>
                    <div className="w-full min-w-0 flex-1">
                      <p className="pt-1.5 text-sm font-semibold">编导智能体</p>
                      {waiting ? (
                        <div role="status" className="mt-3 flex items-center gap-2 text-sm text-fg-2">
                          <Ring size={16} />{scope?.length === 0 ? '正在构思脚本…' : '正在整理需求，匹配相关知识…'}
                        </div>
                      ) : (
                        <>
                          <p className="mt-2 text-sm leading-6 break-words">{turn.response}</p>
                          {turn.script && <Output script={turn.script} version={++version} created={created} open={() => openProject(turn, created)} />}
                          {turn === last && <div className="mt-3 flex flex-wrap gap-2">
                            {quick.map(item => <Btn key={item} v="ghost" s="sm" className="max-w-full bg-surface-2" onClick={() => send(item, sources)}><span className="truncate">{item}</span></Btn>)}
                          </div>}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
      <div ref={composer} className="shrink-0">
        <Composer bases={bases} scope={scope} initialKnowledgeScope={initialKnowledgeScope} fromKnowledgeEntry={fromKnowledgeEntry} sources={sources} onSources={setSources} tool={tool} select={select}
          text={text} onText={setText} pending={pending} started={!!last} send={send}
          onScope={scope => { setScope(scope); if (task) save({ ...task, scope }) }} />
      </div>
    </div>
    </div>
  )
}
