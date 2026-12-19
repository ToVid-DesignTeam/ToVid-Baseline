import { useEffect, useRef, useState } from 'react'
import { AutoGrid, BrainCircuit, Btn, Check, Clapperboard, Database, Field, Info, MessageCircle, ShieldCheck, Sparkles, X } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { availability, pointCount, type Base } from '../knowledge/model'

const icons = {
  brand: [BrainCircuit, 'text-accent bg-accent/10'],
  creative: [Clapperboard, 'text-blue bg-blue/10'],
  rules: [ShieldCheck, 'text-success bg-success/10'],
  custom: [Database, 'text-accent bg-accent/10'],
} as const

export default function KnowledgeSetup({ bases, initial, onStart, close }: {
  bases: Base[]; initial?: string; onStart: (name: string, scope: string[]) => void; close: () => void
}) {
  const [name, setName] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus() }, [])
  const [ids, setIds] = useState(() => initial ? [initial] : bases.slice(0, 1).map(b => b.id))
  const selected = bases.filter(b => ids.includes(b.id))
  const usable = selected.some(b => b.docs.some(d => d.points.some(p => availability(p) === '已启用')))
  return (
    <div className="scroll-hover @container relative h-full overflow-y-auto">
      <Btn v="ghost" s="sm" className="absolute top-4 right-4 w-8 px-0!" onClick={close} aria-label="返回编导对话"><X size={20} /></Btn>
      <div className="mx-auto grid h-full w-full max-w-4xl grid-rows-[auto_auto_auto_auto_minmax(0,1fr)_auto] px-4 pt-12 pb-4 @min-lg:px-8 @min-lg:pt-8">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-white shadow-[var(--shadow-glow)]"><MessageCircle size={24} /></span>
          <div>
            <p role="heading" aria-level={1} className="text-xl font-bold tracking-tight">用知识库创作</p>
            <p className="mt-1.5 text-sm leading-6 text-fg-2">选择本次任务要用的知识库，和编导智能体对话生成脚本。每次改稿都会参考最新资料，并标注引用来源。</p>
          </div>
        </div>
        <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-1">
          <span className="text-sm font-semibold">任务名称</span>
          <span className="text-xs text-fg-3">选填，留空则按首条消息命名</span>
        </div>
        <Field layout="none" inputRef={input} placeholder="例如：春夏新品短视频策划" value={name} onChange={setName} max={40} />
        <div className="mt-4 mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold">加载知识库</span>
          <span className="text-xs text-fg-3">{selected.length ? `已选 ${selected.length} 个` : '可多选，至少选择 1 个'}</span>
        </div>
        <div role="region" aria-label="知识库卡片" tabIndex={bases.length ? 0 : undefined}
          className="scroll-hover min-h-0 min-w-0 overflow-x-hidden overflow-y-auto overscroll-y-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
          {bases.length ? (
            <AutoGrid min={300} max={2} gap={12} className="p-1">
            {bases.map(b => {
              const checked = ids.includes(b.id)
              const [Icon, color] = icons[b.id === 'brand' || b.id === 'creative' || b.id === 'rules' ? b.id : 'custom']
              const toggle = () => setIds(checked ? ids.filter(id => id !== b.id) : [...ids, b.id])
              return (
                <div key={b.id} className={`relative flex gap-3 rounded-md p-4 transition-colors ${checked ? 'bg-accent-soft' : 'bg-surface-2 hover:bg-surface-3'}`}>
                  <div className="mt-0.5 shrink-0 [&_label]:gap-0 [&_label]:after:absolute [&_label]:after:inset-0 [&_label>span:last-child]:sr-only">
                    <Check label={b.name} on={checked} onChange={toggle} />
                  </div>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-md ${color}`}><Icon size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold" title={b.name}>{b.name}</p>
                    <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 break-all text-fg-2">{b.description || b.scope || '通用业务'}</p>
                    <p className="mt-2 text-xs text-fg-3">{b.docs.length} 份文档 · {pointCount(b)} 个知识点</p>
                  </div>
                </div>
              )
            })}
            </AutoGrid>
          ) : (
            <div className="rounded-md bg-surface-2 p-3 text-center">
              <p className="mb-3 text-sm text-fg-2">当前空间还没有知识库</p>
              <Btn v="secondary" onClick={() => navigate('knowledge-base')}>前往万象智库</Btn>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 @min-lg:gap-4">
          <p className="mr-auto flex basis-full items-start gap-2 text-xs leading-5 text-fg-2 @min-lg:flex-1">
            <Info size={16} className="mt-0.5 shrink-0" />
            {selected.length && !usable ? '所选知识库暂无可用知识点，可以先对话，资料解析完成后再引用。' : '后续上传并解析的文档也会参与匹配，停用和已过期的内容除外。'}
          </p>
          <Btn v="ghost" onClick={close}>直接对话</Btn>
          <Btn disabled={!selected.length} onClick={() => onStart(name.trim(), selected.map(b => b.id))}><Sparkles size={16} />创建任务并开始对话</Btn>
        </div>
      </div>
    </div>
  )
}
