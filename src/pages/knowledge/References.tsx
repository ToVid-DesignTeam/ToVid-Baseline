import { useMemo, useState } from 'react'
import { ArrowRight, Btn, Check, Database, Drawer, G, ModalBody, ModalFoot, TitleHead } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { canReference, retrieve, type Base, type Reference, type Scope } from './model'
import { CloseBtn } from './Panels'
import KnowledgeBadge, { KnowledgeCategoryBadge } from './KnowledgeBadge'
import { useKnowledge } from './store'

type MatchProps = {
  product: string
  prompt: string
  scope: Scope
  onChange: (scope: Scope) => void
}

const empty = '未匹配到相关知识，可继续生成通用脚本。'
const usage = { 商品事实: '卖点口播', 品牌规范: '品牌表达', 营销方法: '镜头设计', 价格优惠: '结尾口播', 合规规则: '发布约束', 业务资料: '场景参考' }

export function KnowledgeScope(props: MatchProps) {
  const { product, prompt, scope } = props
  const { bases } = useKnowledge()
  const [open, setOpen] = useState(false)
  const matches = useMemo(() => retrieve(bases, product, prompt, scope), [bases, product, prompt, scope])
  const names = [...new Set(matches.map(m => m.baseName))].join('、')
  const mode = !scope ? '自动匹配' : scope.length ? `指定 ${scope.length} 个库` : '本次不使用'
  const summary = !scope?.length && scope ? '仅根据创作需求生成' :
    !product.trim() && !prompt.trim() ? '填写产品或创作需求后匹配相关知识' :
    names ? `${names} · ${matches.length} 个知识点` : empty
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-sm bg-surface-2 px-3 py-1.5 text-xs">
      <span className="inline-flex items-center gap-2 font-medium"><Database size={16} className="text-accent" />创作智库</span>
      <KnowledgeBadge tone={scope?.length === 0 ? 'neutral' : 'accent'}>{mode}</KnowledgeBadge>
      <span className="min-w-0 flex-1 basis-44 truncate text-fg-2" title={summary}>{summary}</span>
      <Btn s="sm" v="ghost" className="px-1! text-accent!" onClick={() => setOpen(true)}>调整范围<ArrowRight size={16} /></Btn>
      {open && <ScopeDrawer {...props} bases={bases} close={() => setOpen(false)} />}
    </div>
  )
}

export function ScopeDrawer({ product, prompt, scope, onChange, bases, close, selectAllMode = false }: MatchProps & { bases: Base[]; close: () => void; selectAllMode?: boolean }) {
  const [draft, setDraft] = useState<Scope>(scope?.filter(id => bases.some(b => b.id === id)))
  const preview = retrieve(bases, product, prompt, draft)
  const checked = draft ?? bases.map(b => b.id)
  const allChecked = bases.length > 0 && bases.every(b => checked.includes(b.id))
  const partiallyChecked = !allChecked && bases.some(b => checked.includes(b.id))
  return (
    <Drawer open side="right" width={480} label="知识库使用范围" onClose={close}>
      <TitleHead title="知识库使用范围" right={<CloseBtn close={close} />} />
      <ModalBody>
        <p className="mb-4 text-sm leading-6 text-fg-2">{selectAllMode ? '智能体会参考您选的知识库进行创作。' : '根据商品与创作需求自动匹配，无需逐条选择。过期或价格有效期不明的内容不会参与本次生成。'}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {selectAllMode ? (
            <Btn type="button" v="ghost" role="checkbox" aria-checked={partiallyChecked ? 'mixed' : allChecked}
              disabled={!bases.length} onClick={() => setDraft(allChecked ? [] : undefined)}
              className="relative h-6! rounded-xs! px-0! text-sm! font-normal! text-fg! hover:bg-transparent! after:absolute after:inset-x-0 after:-inset-y-2.5 focus-visible:outline-2 focus-visible:outline-accent">
              <span aria-hidden className={`grid size-[18px] place-items-center rounded-xs border-2 ${allChecked || partiallyChecked ? 'border-accent bg-accent' : 'border-fg-3/50'}`}>
                {allChecked ? <G n="check" size={12} className="text-white" /> : partiallyChecked ? <span className="h-0.5 w-2 rounded-full bg-white" /> : null}
              </span>
              全部知识库
            </Btn>
          ) : (
            <>
              <Check radio label="全部知识库 · 自动匹配" on={!draft} onChange={() => setDraft(undefined)} />
              <Check radio label="本次不使用" on={draft?.length === 0} onChange={() => setDraft([])} />
            </>
          )}
        </div>
        <div className="my-4 space-y-2">
          {bases.map(b => {
            const active = checked.includes(b.id)
            const count = b.docs.reduce((n, d) => n + d.points.filter(p => canReference(p)).length, 0)
            const toggle = () => setDraft(active ? checked.filter(id => id !== b.id) : [...checked, b.id])
            const adjustedPadding = ['brand', 'creative', 'rules', 'examples-product', 'examples-live', 'examples-support', 'examples-campaign'].includes(b.id)
            if (selectAllMode) return (
              <Btn key={b.id} type="button" v="ghost" role="checkbox" aria-checked={active} onClick={toggle}
                className={`h-auto! min-h-11 w-full justify-start! gap-2 rounded-md! bg-surface-2 px-3! text-left text-sm! font-normal! text-fg! hover:bg-surface-3! focus-visible:outline-2 focus-visible:outline-accent ${adjustedPadding ? 'flex! pt-3 pb-3' : 'py-2'}`}>
                <span aria-hidden className={`grid size-[18px] shrink-0 place-items-center rounded-xs border-2 ${active ? 'border-accent bg-accent' : 'border-fg-3/50'}`}>
                  {active && <G n="check" size={12} className="text-white" />}
                </span>
                <KnowledgeCategoryBadge id={b.id} />
                <span className={`min-w-0 flex-1 whitespace-normal [overflow-wrap:anywhere] ${adjustedPadding ? 'font-medium' : ''}`}>{b.name}</span>
                <span className="max-w-[38%] shrink-0 text-right whitespace-normal text-fg-2"><span className="num">{count}</span> 个可用知识点</span>
              </Btn>
            )
            return (
              <div key={b.id} className="rounded-md bg-surface-2 p-3 break-all">
                <Check label={b.name} on={active} onChange={toggle} />
                <div className="mt-1 flex flex-wrap items-center gap-2 pl-7 text-sm text-fg-2">
                  <KnowledgeCategoryBadge id={b.id} />
                  <span>{count} 个可用知识点</span>
                </div>
              </div>
            )
          })}
          {!bases.length && <p className="text-sm text-fg-2">当前空间还没有知识库。</p>}
        </div>
        {(!selectAllMode || preview.length > 0) && <p className="mt-6 mb-3 text-sm font-semibold">预计使用的知识点 · {preview.length}</p>}
        {preview.length ? preview.map(p => (
          <div key={p.pointId} className="mb-4 space-y-1 break-all">
            {p.title && <p className="text-sm font-medium">{p.title}</p>}
            <p className="text-sm leading-6 text-fg-2">{p.content}</p>
            <p className="text-xs text-fg-3">{p.docName} · {p.location}{p.simulated && ' · 模拟解析'}</p>
          </div>
        )) : !selectAllMode && <p className="text-sm text-fg-2">{draft?.length === 0 ? '本次生成不使用知识库。' : empty}</p>}
      </ModalBody>
      <ModalFoot>
        <Btn onClick={() => { onChange(draft); close() }}>应用范围</Btn>
        <Btn v="secondary" onClick={close}>取消</Btn>
      </ModalFoot>
    </Drawer>
  )
}

/** 只展示生成时的引用快照；当前数据仅用于校验来源是否仍然存在。 */
export default function References({ refs, disabled }: { refs: Reference[]; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const { bases } = useKnowledge()
  const close = () => setOpen(false)
  return (
    <>
      <Btn s="sm" v="secondary" onClick={() => setOpen(true)}>
        <Database size={16} className="text-accent" />参考知识<span className="num text-accent">{refs.length}</span>
      </Btn>
      {open && (
        <Drawer open side="right" width={520} label="参考知识" onClose={close}>
          <TitleHead title={`参考知识 · ${refs.length}`} right={<CloseBtn close={close} />} />
          <ModalBody>
            <p className="mb-4 text-sm leading-6 text-fg-2">{!refs.length
              ? disabled ? '本次生成未使用知识库。' : '未匹配到相关知识，本次使用通用脚本。'
              : '以下是生成脚本时采用的内容。知识库后续的修改不会改变这份记录。'}</p>
            <div className="space-y-3">
              {refs.map(ref => {
                const base = bases.find(b => b.id === ref.baseId)
                const doc = base?.docs.find(d => d.id === ref.docId)
                const current = doc?.points.find(p => p.id === ref.pointId)
                const status = !doc ? '来源已删除' : !current ? '文档已重新解析' :
                  current.title !== ref.title || current.content !== ref.content ? '知识点已更新' : ''
                return (
                  <div key={ref.pointId} className="rounded-md bg-surface-2 p-4 break-all">
                    <div className="flex flex-wrap items-center gap-2">
                      <KnowledgeBadge tone="accent">{usage[ref.kind]}</KnowledgeBadge>
                      {ref.simulated && <KnowledgeBadge>模拟解析</KnowledgeBadge>}
                      {status && <KnowledgeBadge tone="warning">{status}</KnowledgeBadge>}
                    </div>
                    {ref.title && <p className="mt-3 text-base font-semibold">{ref.title}</p>}
                    <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">{ref.content}</p>
                    <p className="mt-3 text-xs leading-5 text-fg-2">{ref.baseName} / {ref.docName} · {ref.location}</p>
                    {doc && <Btn s="sm" v="ghost" className="mt-1 px-0! text-accent!" onClick={() => navigate(`knowledge-base/${ref.baseId}/source/${ref.docId}/${ref.pointId}`)}>
                      {current ? '定位来源原文' : '查看当前文档'}<ArrowRight size={16} />
                    </Btn>}
                  </div>
                )
              })}
            </div>
          </ModalBody>
          <ModalFoot>
            <Btn onClick={close}>完成</Btn>
            <Btn v="secondary" onClick={() => navigate('knowledge-base')}>进入创作智库</Btn>
          </ModalFoot>
        </Drawer>
      )}
    </>
  )
}
