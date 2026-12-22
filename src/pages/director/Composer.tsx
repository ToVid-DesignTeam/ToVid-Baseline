import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp, AtSign, Btn, ChevronDown, Database, Field, FileText, Menu, MenuItem, Modal, ModalBody,
  Plus, Scissors, TitleHead, Upload, UploadIcon, WxHitBreakdown, WxMaterialLibrary, WxProductLibrary, X, toast,
} from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { SKILLS } from '../community/SkillStore'
import { ScopeDrawer } from '../knowledge/References'
import { CloseBtn } from '../knowledge/Panels'
import { isText, type Base, type Scope } from '../knowledge/model'
import { useTasks } from '../toolbox/breakdown/store'
import { report } from '../toolbox/breakdown/Report'
import type { Sources } from './script'

export type Tool = 'add' | 'mention' | 'skills' | 'knowledge' | 'report' | 'product' | 'material' | null

function ReportPicker({ close, pick }: { close: () => void; pick: (r: Sources['report']) => void }) {
  const [q, setQ] = useState('')
  const tasks = useTasks().filter(t => t.status === 'done' && t.video.name.includes(q.trim()))
  return (
    <Modal open label="选择爆款拆解报告" width={600} onClose={close}>
      <TitleHead title="选择爆款拆解报告" right={<CloseBtn close={close} />} />
      <ModalBody>
        <Field layout="icon" icon="search" value={q} onChange={setQ} placeholder="搜索已完成的拆解报告" />
        <div className="mt-3 space-y-1">
          {tasks.map(({ id, video }) => {
            const { tags, flow } = report(video)
            return (
              <Btn v="ghost" key={id} className="h-auto! w-full justify-start! gap-3! py-3 text-left" onClick={() => pick({ name: video.name, opening: flow[0].desc })}>
                <Scissors size={20} className="text-accent" />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-fg">{video.name}</span>
                  <span className="mt-1 block text-xs font-normal text-fg-2">{tags.join(' · ')} · {flow[0].desc}</span>
                </span>
              </Btn>
            )
          })}
          {!tasks.length && <p className="py-10 text-center text-sm text-fg-3">没有匹配的拆解报告</p>}
        </div>
      </ModalBody>
    </Modal>
  )
}

type Props = {
  bases: Base[]
  scope: Scope
  initialKnowledgeScope?: Scope
  onScope: (scope: Scope) => void
  sources: Sources
  onSources: (sources: Sources) => void
  tool: Tool
  select: (tool: Tool) => void
  text: string
  onText: (value: string) => void
  pending: boolean
  started: boolean
  send: (request: string, sources: Sources, fileText: string) => void
}

export default function Composer({ bases, scope, initialKnowledgeScope, onScope, sources, onSources, tool, select, text, onText, pending, started, send }: Props) {
  const [query, setQuery] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [reading, setReading] = useState(false)
  const upload = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const popup = tool === 'skills' || tool === 'mention' || tool === 'add'
  const skills = SKILLS.filter(s => s.name.includes(query.trim()) || s.tags.some(t => t.includes(query.trim())))
  const names = bases.filter(b => scope?.includes(b.id)).map(b => b.name)
  const hasSelectedKnowledge = (scope ? names.length : bases.length) > 0
  const scopeLabel = !scope ? '万象智库' : !scope.length ? '未使用知识库' :
    !names.length ? '知识库已删除' : names.length === 1 ? names[0] : `已加载 ${names.length} 个知识库`
  const close = () => select(null)
  const update = (patch: Partial<Sources>) => {
    onSources({ ...sources, ...patch })
    close()
    box.current?.querySelector('textarea')?.focus()
  }
  useEffect(() => {
    if (!popup) return
    if (tool === 'skills') { setQuery(''); search.current?.focus() }
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) select(null)
    }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') select(null) }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', escape)
    }
  }, [tool, popup, select])

  const addFiles = (list: File[]) => {
    const next = [...files]
    for (const f of list) {
      if (next.some(item => item.name === f.name)) continue
      if (!f.size || f.size > 100 * 1024 * 1024) toast.warning('请添加非空且不超过 100 MB 的文件')
      else if (next.length >= 5) { toast.warning('每次最多添加 5 个文件'); break }
      else next.push(f)
    }
    setFiles(next)
    close()
  }
  const hasSource = !!(files.length || sources.product || sources.materials.length || sources.report)
  const canSend = !pending && !reading && (!!text.trim() || hasSource)
  const submit = async () => {
    if (!canSend) return
    close()
    setReading(true)
    try {
      const snippets = await Promise.all(files.filter(f => isText(f.name)).map(f => f.slice(0, 4096).text()))
      send(text.trim() || '请结合这些资料写一条短视频脚本。', {
        ...sources, materials: [...new Set([...sources.materials, ...files.map(f => f.name)])],
      }, snippets.join('\n'))
      setFiles([])
      onText('')
    } catch {
      toast.error('文件读取失败，请移除后重新添加')
    } finally {
      setReading(false)
    }
  }
  const chip = (name: string, remove: () => void) => (
    <Btn key={name} v="ghost" s="sm" className="max-w-full bg-accent-soft px-2! text-accent! @min-lg:max-w-64" title={`移除${name}`} onClick={remove}>
      <span className="truncate">{name}</span><X size={16} />
    </Btn>
  )

  return (
    <div ref={box} className={`relative shrink-0 rounded-md bg-surface ring-1 transition-shadow ${popup ? 'ring-4 ring-accent/20' : 'ring-line-2 focus-within:ring-4 focus-within:ring-accent/20'}`}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addFiles(Array.from(e.dataTransfer.files)) }}>
      {popup && (
        <Menu className="top-auto! right-0 bottom-full left-0 max-h-[min(16rem,32dvh)] min-w-0! overflow-y-auto rounded-t-md! rounded-b-none! border-b border-line bg-surface! p-2! shadow-[var(--shadow-2)] @min-lg:p-3!">
          <p className="mb-1 px-2 text-xs font-medium text-fg-3">{tool === 'add' ? '添加' : tool === 'mention' ? '引用' : '选择技能'}</p>
          {tool === 'add' ? (
            <MenuItem onClick={() => upload.current?.querySelector('input')?.click()}><UploadIcon size={16} />上传文件或视频</MenuItem>
          ) : tool === 'mention' ? (
            <>
              <MenuItem onClick={() => select('report')}><Scissors size={16} />选择爆款拆解报告</MenuItem>
              <MenuItem onClick={() => select('product')}><WxProductLibrary size={16} />选择商品</MenuItem>
              <MenuItem onClick={() => select('material')}><WxMaterialLibrary size={16} />选择素材</MenuItem>
              <MenuItem onClick={() => select('knowledge')}><Database size={16} />选择知识库</MenuItem>
            </>
          ) : (
            <>
              <Field layout="icon" inputRef={search} placeholder="搜索技能" value={query} onChange={setQuery} className="my-2" />
              {skills.map(s => <MenuItem key={s.id} on={s.name === sources.skill} onClick={() => update({ skill: s.name })}>
                <WxHitBreakdown size={16} />{s.name}<span className="truncate text-xs text-fg-3">{s.desc}</span>
              </MenuItem>)}
              {!skills.length && <p className="p-3 text-sm text-fg-3">没有找到相关技能</p>}
            </>
          )}
        </Menu>
      )}
      <div ref={upload} hidden onChangeCapture={e => {
        if (e.target instanceof HTMLInputElement) {
          e.stopPropagation()
          addFiles(Array.from(e.target.files ?? []))
          e.target.value = ''
        }
      }}><Upload /></div>
      {(hasSource || sources.skill) && (
        <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto px-3 pt-3">
          {sources.skill && chip(`技能 · ${sources.skill}`, () => update({ skill: undefined }))}
          {sources.product && chip(`商品 · ${sources.product.name}`, () => update({ product: undefined }))}
          {sources.report && chip(`报告 · ${sources.report.name}`, () => update({ report: undefined }))}
          {sources.materials.map(name => chip(`素材 · ${name}`, () => update({ materials: sources.materials.filter(n => n !== name) })))}
          {files.map(f => chip(`附件 · ${f.name}`, () => setFiles(files.filter(x => x !== f))))}
          {!!files.length && <span className="flex items-center gap-1 text-xs text-fg-3"><FileText size={16} />本地演示：文本用于匹配，其他文件仅引用名称</span>}
        </div>
      )}
      <div className="px-1 pt-1 [&>div>div]:border-transparent! [&>div>div]:bg-transparent! [&>div>div]:ring-0!"
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit() }
          if ((e.key === '@' || e.key === '/') && (!text || /\s$/.test(text))) {
            e.preventDefault()
            select(e.key === '@' ? 'mention' : 'skills')
          }
        }}>
        <Field layout="none" kind="textarea" rows={Math.min(5, Math.max(1, text.split('\n').length, Math.ceil(text.length / 60)))}
          placeholder={started ? '继续描述修改要求，例如：改成 15 秒，开场更有反差' : '今天我能帮你做什么？'}
          value={text} onChange={s => { if (popup) close(); onText(s.slice(0, 2000)) }} />
      </div>
      <div className="flex items-center gap-1 px-2 pt-1 pb-3 @min-lg:px-3">
        {([
          ['add', '添加文件', <Plus size={20} />],
          ['mention', '引用商品、素材或知识库', <AtSign size={20} />],
          ['skills', '选择技能', <span className="text-lg font-normal">/</span>],
        ] as const).map(([id, label, icon]) => (
          <Btn key={id} v="ghost" s="sm" className={`w-8 rounded-full! px-0! text-fg! ${tool === id ? 'bg-surface-3' : ''}`}
            aria-label={label} title={label} aria-expanded={tool === id} onClick={() => select(tool === id ? null : id)}>{icon}</Btn>
        ))}
        <span className="mx-2 hidden h-4 w-px bg-line-2 @min-lg:block" />
        <Btn s="sm" v="ghost" className={`min-w-8 max-w-72 shrink! gap-1! rounded-full! px-2! ${hasSelectedKnowledge ? 'bg-accent-soft text-accent!' : 'bg-surface-2'}`}
          onClick={() => select('knowledge')} aria-label={`选择知识库：${!scope && hasSelectedKnowledge ? '已选全部知识库' : scopeLabel}`} title={names.join('、') || scopeLabel}>
          <Database size={16} /><span className="min-w-0 truncate">{scopeLabel}</span><ChevronDown size={16} className="hidden @min-lg:block" />
        </Btn>
        <Btn s="sm" className="ml-auto w-8 rounded-full! px-0!" aria-label="发送" title="发送（Enter），换行（Shift + Enter）" onClick={submit} disabled={!canSend}>
          <ArrowUp size={20} />
        </Btn>
      </div>
      {tool === 'knowledge' && <ScopeDrawer bases={bases} product={sources.product?.name ?? ''} prompt={text} scope={initialKnowledgeScope ?? scope} onChange={onScope} close={close} selectAllMode />}
      {tool === 'report' && <ReportPicker close={close} pick={report => update({ report })} />}
      {tool === 'product' && <MaterialPickerModal open title="选择商品" root="product" kind="product" onClose={close}
        onPick={([p]) => update({ product: { id: p.id, name: p.name } })} />}
      {tool === 'material' && <MaterialPickerModal open title="选择素材" kind={['image', 'video', 'audio']} multi max={6} onClose={close}
        onPick={items => update({ materials: [...new Set([...sources.materials, ...items.map(a => a.name)])] })} />}
    </div>
  )
}
