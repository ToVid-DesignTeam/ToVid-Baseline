import { useState } from 'react'
import { Btn, ConfirmModal, Field, Info, Layers, Modal, ModalBody, ModalFoot, Plus, TitleHead, Trash2, X, toast } from '@/aurora-kit'
import { SectionTitle } from '../element/ActEditor'
import { FloatBar } from '../element/Chrome'
import { OutputSettings, type Output } from '../element/OutputSettings'
import { Frame, IconBtn } from '../element/ElementPanel'
import type { Act } from '../element/workshopData'
import { newElement, type BatchEl } from './data'
import { BSTEP } from './steps'
import { VideoInfo } from './VideoInfo'

/**
 * 批量复刻步骤（.br-replicate）：提示卡片 → 视频信息卡片（同元素工坊分镜卡片 + 修改口播文案）→ 复刻元素卡片
 * （一行三列，每个元素仅缩略图、可编辑的元素名称与删除按钮；可新增元素）。
 */
export default function Replicate({ whole, acts, voice, onVoice, els, onEls, step, onGo, output, onOutput }: { whole: Act; acts: Act[]; voice: string; onVoice: (v: string) => void; els: BatchEl[]; onEls: (f: (list: BatchEl[]) => BatchEl[]) => void; step: number; onGo: (i: number) => void; /** 输出设置：与生成配置步骤共用 */ output: Output; onOutput: (v: Output) => void }) {
  const [removing, setRemoving] = useState<BatchEl | null>(null)
  const [adding, setAdding] = useState(false)
  const [tip, setTip] = useState(true)
  /** 尝试进入下一步后才标出空名称，避免初次进入就报错 */
  const [tried, setTried] = useState(false)

  const rename = (id: string, name: string) => onEls((list) => list.map((e) => (e.id === id ? { ...e, name } : e)))
  const empty = els.filter((e) => !e.name.trim())
  const next = () => {
    setTried(true)
    if (empty.length) {
      toast.warning(`有 ${empty.length} 个元素名称为空，请补充后再继续`)
      document.querySelector<HTMLInputElement>(`[data-el="${empty[0].id}"] input`)?.focus()
      return
    }
    if (!voice.trim()) return toast.warning('口播文案不能为空')
    onGo(BSTEP.config)
  }

  return (
    <div hidden={step !== BSTEP.replicate} className="br-replicate flex flex-col" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      <div className="flex-1 space-y-4">
        {tip && (
          <div role="note" className="anim-fade-up flex items-start gap-3 rounded-lg bg-accent-soft py-3 pr-2 pl-4">
            <Info size={16} className="mt-0.5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[14px] font-semibold text-fg">原视频可替换元素提取结果确认</h2>
              <p className="mt-1 text-[13px] text-fg-2">请结合整段参考视频的画面描述与脚本摘要，确认并细化可替换元素。</p>
            </div>
            <button type="button" onClick={() => setTip(false)} aria-label="关闭提示" title="关闭" className="grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
              <X size={14} />
            </button>
          </div>
        )}

        <VideoInfo act={whole} voice={voice} onVoice={onVoice} />

        <section aria-label="复刻元素" className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <SectionTitle icon={Layers} title="复刻元素">
              <span className="num text-[12px] text-fg-3">{els.length}</span>
            </SectionTitle>
            <Btn v="secondary" s="sm" onClick={() => setAdding(true)}>
              <Plus size={16} />
              新增元素
            </Btn>
          </div>
          {els.length ? (
            <ul className="grid grid-cols-3 gap-3">
              {els.map((el) => {
                const invalid = tried && !el.name.trim()
                return (
                  <li key={el.id} data-el={el.id} className="anim-fade-up flex min-w-0 items-center gap-3 rounded-md bg-surface-2 py-2.5 pr-2 pl-3">
                    <Frame el={{ type: el.type, original: el.name }} act={acts.find((a) => el.acts.includes(a.id) && (a.cover || a.clip))} />
                    <input
                      value={el.name}
                      onChange={(e) => rename(el.id, e.target.value)}
                      maxLength={20}
                      placeholder="请输入元素名称"
                      aria-label="元素名称"
                      aria-invalid={invalid}
                      className={`h-8 min-w-0 flex-1 rounded-xs bg-surface px-2.5 text-[13px] text-fg outline-none transition-shadow placeholder:text-fg-3 ${invalid ? 'ring-2 ring-danger/60' : 'focus:ring-2 focus:ring-accent/40'}`}
                    />
                    <IconBtn icon={Trash2} label="删除元素" tone="danger" onClick={() => setRemoving(el)} />
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="grid h-16 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">暂无复刻元素，可通过右上角按钮新增</div>
          )}
        </section>
      </div>

      <FloatBar className="mt-6" step={BSTEP.replicate} hint="确认口播文案与复刻元素后进入生成配置" onPrev={() => onGo(BSTEP.select)} onNext={next} extra={<OutputSettings value={output} onChange={onOutput} />} />

      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`删除元素「${removing?.name || '未命名'}」？`}
        desc="删除后该元素将保留原视频内容，不参与批量替换。"
        onConfirm={() => {
          if (removing) (onEls((list) => list.filter((e) => e.id !== removing.id)), toast.success(`已删除元素「${removing.name || '未命名'}」`))
        }}
      />
      <AddElementModal open={adding} onClose={() => setAdding(false)} taken={(n) => els.some((e) => e.name === n)} onAdd={(el) => (onEls((list) => [...list, el]), setAdding(false), toast.success(`已新增元素「${el.name}」`))} />
    </div>
  )
}

/** 新增元素：仅填写元素名称（手动新增的元素可选择全部素材来源） */
function AddElementModal({ open, onClose, onAdd, taken }: { open: boolean; onClose: () => void; onAdd: (el: BatchEl) => void; taken: (name: string) => boolean }) {
  const [name, setName] = useState('')
  const [last, setLast] = useState(open)
  // 每次打开时重置表单
  if (open !== last) {
    setLast(open)
    if (open) setName('')
  }
  const n = name.trim()
  const dup = !!n && taken(n)
  return (
    <Modal open={open} onClose={onClose} size="md" label="新增元素">
      <TitleHead title="新增元素" />
      <ModalBody>
        <Field label="元素名称" required value={name} onChange={setName} max={20} state={dup ? 'error' : 'default'} error="已有同名元素" placeholder="如：手持的饮料瓶" />
      </ModalBody>
      <ModalFoot note="新增元素作用于全部复刻片段">
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!n || dup} onClick={() => onAdd(newElement('product', n, `画面中的${n}`))}>
          添加
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
