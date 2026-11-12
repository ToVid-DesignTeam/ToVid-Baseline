import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Box, Btn, CheckCircle2, Grid3x3, Info, Pager, Shuffle, Tag, WxBean, WxHistory, WxMaterialLibrary, toast, type LucideIcon } from '@/aurora-kit'
import { SectionTitle } from '../element/ActEditor'
import { FLOAT_SPACE, FloatBar } from '../element/Chrome'
import { ModelTip, useModelTip } from '../reverse/ModelTip'
import { OutputSettings, modelOf, type Output } from '../element/OutputSettings'
import { TONE } from '../element/WorkshopModals'
import type { Act } from '../element/workshopData'
import { EL_NAME, MAX_BATCH, combosOf, costOf, durationOf, pad2, type BatchEl, type Combo, type Task } from './data'
import { ComboDrawer } from './ComboDrawer'
import { GenConfirmModal, etaOf } from './GenConfirm'
import Materials from './Materials'
import { BSTEP } from './steps'
import { VideoInfo } from './VideoInfo'

const PER = 10
const th = 'h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const td = 'border-b border-line px-4 py-2.5 text-[13px] transition-colors duration-150'

/**
 * 生成配置步骤（.br-config）：概况（组合数 / 已选 / 单条时长 / 预计消耗 + 输出设置）+ 组合表格（勾选要生成的组合，单次最多 MAX_BATCH 条）；
 * 点击「批量生成」弹出确认弹窗，确认后提交生成任务并进入生成结果。
 */
export default function Config({ whole, voice, onVoice, acts, els, onEls, tasks, step, onGo, output, onOutput, onSubmit }: { whole: Act; voice: string; onVoice: (v: string) => void; acts: Act[]; els: BatchEl[]; onEls: (f: (list: BatchEl[]) => BatchEl[]) => void; tasks: Task[]; step: number; onGo: (i: number) => void; output: Output; onOutput: (v: Output) => void; onSubmit: (combos: Combo[]) => void }) {
  const combos = useMemo(() => combosOf(els), [els])
  const cols = els.filter((e) => e.mats.length > 0)
  const kept = els.filter((e) => !e.mats.length)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState(false)
  /** 查看详情：抽屉收起动画期间保留内容 */
  const [detail, setDetail] = useState<{ combo: Combo; no: number } | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  // 组合变化（增删素材）：保留仍有效的勾选；全部失效时默认勾选前 MAX_BATCH 条
  const sig = combos.map((c) => c.id).join(',')
  useEffect(() => {
    setSel((old) => {
      const ids = new Set(combos.map((c) => c.id))
      const keep = [...old].filter((id) => ids.has(id))
      return new Set(keep.length ? keep : combos.slice(0, MAX_BATCH).map((c) => c.id))
    })
    setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])

  const unit = costOf(acts)
  const total = unit * sel.size
  const dur = durationOf(acts)
  const pages = Math.max(1, Math.ceil(combos.length / PER))
  const rows = combos.slice((page - 1) * PER, page * PER)
  const all = sel.size > 0 && sel.size === Math.min(combos.length, MAX_BATCH)

  const toggle = (id: string) => {
    if (!sel.has(id) && sel.size >= MAX_BATCH) return toast.warning(`单次最多生成 ${MAX_BATCH} 条视频`)
    setSel((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }
  const toggleAll = () => {
    if (sel.size) return setSel(new Set())
    if (combos.length > MAX_BATCH) toast.info(`已勾选前 ${MAX_BATCH} 条组合（单次上限）`)
    setSel(new Set(combos.slice(0, MAX_BATCH).map((c) => c.id)))
  }
  // 切换模型提示（同逆向工坊）：批量生成即一次抽卡，按整个生成配置计数
  const tip = useModelTip('batch', step === BSTEP.config, output.model)
  const submit = () => {
    tip.count('batch')
    onSubmit(combos.filter((c) => sel.has(c.id)))
    toast.success(`已提交 ${sel.size} 条复刻视频生成任务`)
    onGo(BSTEP.result)
  }

  return (
    <div hidden={step !== BSTEP.config} className="br-config relative flex flex-col" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="flex min-h-0 flex-1 gap-4">
        <Materials acts={acts} els={els} onEls={onEls} />

        {/* 右栏：视频信息 + 配置组合，独立滚动至页面底部 */}
        <main aria-label="生成配置" className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE }}>
        <VideoInfo act={whole} voice={voice} onVoice={onVoice} />

        <section aria-label="配置组合" className="overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
          <header className="px-5 py-4">
            <SectionTitle icon={Shuffle} title="配置组合">
              {/* 说明收起为提示按钮：悬浮 / 聚焦时展开 */}
              <span className="group/h relative inline-flex">
                <button type="button" aria-label="配置组合说明" className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:text-fg focus-visible:text-fg">
                  <Info size={14} />
                </button>
                <span role="tooltip" className="pointer-events-none invisible absolute top-full left-0 z-20 mt-1.5 w-[320px] rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-hover/h:visible group-hover/h:opacity-100 group-focus-within/h:visible group-focus-within/h:opacity-100">
                  每个组合生成一条复刻视频，单次最多 {MAX_BATCH} 条{kept.length > 0 && `；${kept.map((e) => `「${e.name}」`).join('')}未选素材，保留原视频内容`}
                </span>
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-2">
                <StatTag icon={Grid3x3} title={`已配置 ${combos.length} 个组合`}>
                  已配置 {combos.length} 组合
                </StatTag>
                <StatTag icon={CheckCircle2} title={`已选 ${sel.size} 个组合，单次最多 ${MAX_BATCH} 个`}>
                  已选 {sel.size}/{combos.length}
                </StatTag>
              </span>
            </SectionTitle>
          </header>
          {combos.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className={`${th} w-12`}>
                        <Box on={all} half={sel.size > 0 && !all} onClick={toggleAll} />
                      </th>
                      <th className={`${th} w-20`}>序号</th>
                      {cols.map((e) => (
                        <th key={e.id} className={th}>
                          <span className="inline-flex items-center gap-1.5">
                            {e.name}
                            <Tag tone={TONE[e.type]}>{EL_NAME[e.type]}</Tag>
                          </span>
                        </th>
                      ))}
                      <th className={`${th} w-24`}>消耗</th>
                      <th className={`${th} w-28`}>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c, i) => {
                      const on = sel.has(c.id)
                      const no = (page - 1) * PER + i + 1
                      return (
                        <tr key={c.id} onClick={() => toggle(c.id)} aria-selected={on} className={`cursor-pointer ${on ? 'bg-accent-soft/40' : 'hover:bg-surface-2'}`}>
                          <td className={td} onClick={(e) => e.stopPropagation()}>
                            <Box on={on} onClick={() => toggle(c.id)} />
                          </td>
                          <td className={`${td} num text-fg-2`}>{pad2(no)}</td>
                          {cols.map((e) => {
                            const m = c.picks.find((p) => p.el === e.id)?.mat
                            return (
                              <td key={e.id} className={td}>
                                {m && (
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-3 text-fg-3">{m.asset.src ? <img src={m.asset.src} alt="" className="size-full object-cover" /> : <WxMaterialLibrary size={16} />}</span>
                                    <span className="max-w-[180px] truncate text-fg" title={m.asset.name}>
                                      {m.asset.name}
                                    </span>
                                  </span>
                                )}
                              </td>
                            )
                          })}
                          <td className={`${td} num text-fg-2`}>
                            <span className="inline-flex items-center gap-1">
                              <WxBean size={16} />
                              {unit}
                            </span>
                          </td>
                          <td className={td} onClick={(e) => e.stopPropagation()}>
                            <Btn
                              v="ghost"
                              s="sm"
                              onClick={() => {
                                setDetail({ combo: c, no })
                                setDetailOpen(true)
                              }}
                            >
                              查看详情
                            </Btn>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {pages > 1 && (
                <footer className="flex h-14 items-center gap-4 px-4">
                  <Pager className="flex-1" total={combos.length} cur={page} pages={pages} onGo={setPage} />
                </footer>
              )}
            </>
          ) : (
            <div className="grid place-items-center px-6 pt-6 pb-12 text-center">
              <p className="text-[13px] text-fg-3">暂无可生成的组合，请先在上方「替换素材」中为元素选择素材</p>
            </div>
          )}
        </section>
        </main>
      </div>

      {/* 悬浮操作栏：叠在内容上层，相对整个内容区（左栏 + 右栏）居中 */}
      <FloatBar
        overlay
        step={BSTEP.config}
        hint={
          <>
            已选 <span className="num font-semibold text-fg">{sel.size}</span> 条组合，预计消耗{' '}
            <span className="inline-flex items-center gap-0.5 align-[-3px]">
              <WxBean size={16} />
              <span className="num font-semibold text-fg">{total}</span>
            </span>{' '}
            影豆
          </>
        }
        nextDisabled={!sel.size}
        onPrev={() => onGo(BSTEP.replicate)}
        onNext={() => setConfirm(true)}
        next="批量生成"
        extra={
          <>
            {tasks.length > 0 && (
              <Btn v="outline" onClick={() => onGo(BSTEP.result)} aria-label={`生成结果（${tasks.length} 条）`} title={`生成结果（${tasks.length} 条）`} className="w-10 px-0">
                <WxHistory size={16} />
              </Btn>
            )}
            <ModelTip open={tip.open} onClose={tip.close}>
              <OutputSettings value={output} onChange={onOutput} />
            </ModelTip>
          </>
        }
      />

      <ComboDrawer open={detailOpen} onClose={() => setDetailOpen(false)} combo={detail?.combo ?? null} no={detail?.no ?? 0} voice={voice} els={els} />

      <GenConfirmModal
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`确认生成 ${sel.size} 条复刻视频？`}
        model={modelOf(output.model)}
        res={output.res}
        stats={[
          { label: '生成数量', parts: [[sel.size, '条']] },
          { label: '参与元素', parts: [[cols.length, '个']] },
          { label: '单条消耗', parts: [[unit, '影豆']] },
          { label: '预计耗时', prefix: '约', parts: etaOf(sel.size, dur, output) },
        ]}
        cost={total}
        onConfirm={submit}
      />
    </div>
  )
}

/** 统计标签（样式同逆向工坊脚本编辑区右上角的引用统计标签） */
function StatTag({ icon: I, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <span title={title} className="num inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-surface-2 px-2.5 text-[12px] text-fg-3">
      <I size={14} className="shrink-0" />
      {children}
    </span>
  )
}
