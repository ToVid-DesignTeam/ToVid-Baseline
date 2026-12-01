import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Box, Btn, Clock, Download, Eye, Field, FileText, ImageIcon, Lock, MediaDetail, Pencil, RefreshCw, Ring, Sparkles, TREE_INDENT, Tag, TreeRow, WxBean, WxHistory, toast } from '@/aurora-kit'
import { download } from '@/pages/assets/Modals'
import { FLOAT_SPACE, FloatBar } from '../element/Chrome'
import { modelOf } from '../element/OutputSettings'
import { GenConfirmModal, etaOf } from '../batch/GenConfirm'
import { SSTEP, type SliceBind, type SliceConfig, type SliceResult } from './data'
import { BLOCK, boardImg, buildScenes, exportText, ratioCss, scriptCost, scriptLabel, type Scene, type Script as ScriptT, type Shot } from './script'
import { DEFAULT_VIDEO_MODEL } from '@/app/videoModels'

/** 切片裂变默认模型（参数配置未选择时使用） */
export const SLICE_MODEL = DEFAULT_VIDEO_MODEL.id
const LOADING_MS = 1800

/**
 * 脚本树引导线（几何同 kit TreeRow / TreeGroup：首级左内边距 6、每级缩进 TREE_INDENT、展开箭头 16、行高 36）：
 * 竖线对齐场景行展开箭头中心，只延伸到最后一个脚本行的中线；每个脚本行再接一条横线到其（隐藏的）箭头位末端，形成 ├ / └ 分支。
 */
const TREE_PAD = 6
const ROW_H = 36
const GUIDE_X = TREE_PAD + 7.5
const GUIDE_END = TREE_PAD + TREE_INDENT + 16
function BranchGroup({ children }: { children: ReactNode }) {
  return (
    <div role="group" className="relative">
      {children}
      <span aria-hidden className="pointer-events-none absolute top-0 w-px bg-line-2" style={{ left: GUIDE_X, bottom: ROW_H / 2 }} />
    </div>
  )
}
const Branch = () => <span aria-hidden className="pointer-events-none absolute top-1/2 h-px bg-line-2" style={{ left: GUIDE_X, width: GUIDE_END - GUIDE_X }} />

/**
 * 切片裂变 · 脚本预览：左栏脚本树（场景 → 脚本，搜索 / 勾选 / 批量导出）、中栏当前脚本的分段分镜文案
 * （核心镜头固定植入不可编辑，其余段落点击文案直接修改）、右栏分镜画板（逐个或全部生成，可预览 / 重新生成）。
 * 配置变化时由外层按签名重新挂载：左栏立即渲染，中右栏先显示约 1.8 秒的生成骨架。
 */
export default function Script({ step, onGo, result, bind, config, tasks, onSubmit }: { step: number; onGo: (i: number) => void; result: SliceResult; bind: SliceBind; config: SliceConfig; /** 已提交的生成任务数（显示历史入口） */ tasks: number; onSubmit: (scripts: ScriptT[], posterOf: (s: ScriptT) => string) => void }) {
  const [scenes, setScenes] = useState<Scene[]>(() => buildScenes(result, bind, config))
  const all = useMemo(() => scenes.flatMap((s) => s.scripts), [scenes])
  const [active, setActive] = useState(all[0]?.id ?? '')
  const [checked, setChecked] = useState(() => new Set(all.map((s) => s.id)))
  const [open, setOpen] = useState(() => new Set([0]))
  const [q, setQ] = useState('')
  const [ready, setReady] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [preview, setPreview] = useState<{ sid: string; shot: string } | null>(null)
  const timers = useRef<number[]>([])
  const seed = useRef(0)

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), LOADING_MS)
    const list = timers.current
    return () => {
      clearTimeout(t)
      list.forEach(clearTimeout)
    }
  }, [])

  const cur = all.find((s) => s.id === active) ?? all[0]
  const dur = cur?.dur ?? 0
  const unit = scriptCost(dur)
  const total = unit * checked.size

  const patchShots = (sid: string, fn: (sh: Shot) => Shot) => setScenes((list) => list.map((sc) => ({ ...sc, scripts: sc.scripts.map((s) => (s.id !== sid ? s : { ...s, blocks: s.blocks.map((b) => ({ ...b, shots: b.shots.map(fn) })) })) })))
  const edit = (sid: string, id: string, text: string) => patchShots(sid, (sh) => (sh.id === id ? { ...sh, text } : sh))
  const genBoards = (sid: string, ids: string[]) => {
    if (!ids.length) return
    patchShots(sid, (sh) => (ids.includes(sh.id) ? { ...sh, board: 'loading' } : sh))
    ids.forEach((id, i) => {
      const img = boardImg(config.ratio, ++seed.current * 7 + i)
      timers.current.push(window.setTimeout(() => patchShots(sid, (sh) => (sh.id === id ? { ...sh, board: 'done', img } : sh)), 1200 + i * 400 + Math.random() * 600))
    })
  }

  // 搜索：匹配场景名 / 脚本名 / 风格 / 分镜文案；有关键词时自动展开命中场景
  const kw = q.trim().toLowerCase()
  const view = scenes
    .map((sc) => ({ sc, list: sc.scripts.filter((s) => !kw || `${sc.name} 脚本${s.idx} ${s.style}`.toLowerCase().includes(kw) || s.blocks.some((b) => b.shots.some((x) => x.text.toLowerCase().includes(kw)))) }))
    .filter((v) => v.list.length)
  const toggle = (ids: string[], on: boolean) =>
    setChecked((o) => {
      const n = new Set(o)
      ids.forEach((id) => (on ? n.add(id) : n.delete(id)))
      return n
    })
  const exportAll = () => {
    const url = URL.createObjectURL(new Blob([exportText(scenes, checked)], { type: 'text/plain;charset=utf-8' }))
    download(url, '切片裂变脚本.txt')
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success(`已导出 ${checked.size} 条脚本`)
  }

  const picked = all.filter((s) => checked.has(s.id))
  const posterOf = (s: ScriptT) => s.blocks.flatMap((b) => b.shots).find((x) => x.img)?.img ?? boardImg(config.ratio, s.no)
  const shots = cur ? cur.blocks.flatMap((b) => b.shots) : []
  const doneN = shots.filter((x) => x.board === 'done').length
  const previewShot = preview && all.find((s) => s.id === preview.sid)?.blocks.flatMap((b) => b.shots.map((sh) => ({ sh, kind: b.kind }))).find((x) => x.sh.id === preview.shot)
  const noOf = (id: string) => shots.findIndex((x) => x.id === id) + 1

  return (
    <div hidden={step !== SSTEP.script} className="sf-script relative flex flex-col" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      {/* 三栏撑满高度，底部操作栏悬浮其上不占位；仅中栏滚动区域底部预留 FLOAT_SPACE，滚到底时内容不被操作栏遮挡 */}
      <div className="anim-fade-up flex min-h-0 flex-1 gap-4">
        {/* 左栏：脚本树 */}
        <aside aria-label="脚本列表" className="mb-6 flex w-[280px] shrink-0 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)]">
          <div className="space-y-3 px-4 pt-4 pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-fg">脚本列表</h2>
              <span className="text-[12px] text-fg-3">
                已选 <span className="num font-semibold text-fg">{checked.size}</span>/<span className="num">{all.length}</span>
              </span>
            </div>
            <Field layout="icon" placeholder="搜索脚本名称或文案" value={q} onChange={setQ} />
          </div>
          <div role="tree" aria-label="脚本" className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            {view.map(({ sc, list }) => {
              const ids = list.map((s) => s.id)
              const n = ids.filter((id) => checked.has(id)).length
              const isOpen = !!kw || open.has(sc.no - 1)
              const flip = () =>
                setOpen((o) => {
                  const x = new Set(o)
                  if (x.has(sc.no - 1)) x.delete(sc.no - 1)
                  else x.add(sc.no - 1)
                  return x
                })
              return (
                <div key={sc.no}>
                  <TreeRow
                    depth={0}
                    expandable
                    open={isOpen}
                    onClick={flip}
                    onToggle={flip}
                    lead={
                      <span className="flex" onClick={(e) => e.stopPropagation()}>
                        <Box on={n === ids.length} half={n > 0 && n < ids.length} onClick={() => toggle(ids, n < ids.length)} />
                      </span>
                    }
                    tail={<span className="num text-[12px] text-fg-3">{list.length}</span>}
                  >
                    <span className="font-medium">
                      场景{sc.no}：{sc.name}
                    </span>
                  </TreeRow>
                  {isOpen && (
                    <BranchGroup>
                      {list.map((s) => {
                        const on = s.id === cur?.id
                        return (
                          <div key={s.id} className={`relative rounded-sm ${on ? 'ring-1 ring-accent ring-inset' : ''}`}>
                            <TreeRow
                              depth={1}
                              selected={on}
                              onClick={() => setActive(s.id)}
                              lead={
                                <span className="flex" onClick={(e) => e.stopPropagation()}>
                                  <Box on={checked.has(s.id)} onClick={() => toggle([s.id], !checked.has(s.id))} />
                                </span>
                              }
                              icon={<FileText size={15} className={on ? 'text-accent' : 'text-fg-3'} />}
                            >
                              <span className={on ? 'font-medium text-accent' : ''}>
                                脚本{s.idx} · {s.style}
                              </span>
                            </TreeRow>
                            <Branch />
                          </div>
                        )
                      })}
                    </BranchGroup>
                  )}
                </div>
              )
            })}
            {!view.length && <p className="px-2 py-10 text-center text-[13px] text-fg-3">未找到匹配的脚本</p>}
          </div>
          <div className="border-t border-line p-3">
            <Btn v="secondary" className="w-full" disabled={!checked.size} onClick={exportAll}>
              <Download size={16} />
              批量导出脚本
            </Btn>
          </div>
        </aside>

        {/* 中栏：当前脚本的分段分镜文案 */}
        <main aria-label="脚本内容" className="flex min-w-0 flex-1 flex-col rounded-t-lg bg-surface shadow-[var(--shadow-card)]">
          {!ready || !cur ? (
            <ScriptSkeleton count={all.length} />
          ) : (
            <>
              <header className="border-b border-line px-6 py-4">
                <h2 className="text-[16px] font-semibold text-fg">
                  {scriptLabel(cur)}：{scenes[cur.scene].name}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-fg-3">
                  <Tag tone="blue">{cur.style}</Tag>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} />
                    <span className="num">{cur.dur}</span>s
                  </span>
                  <span>
                    <span className="num">{shots.length}</span> 个分镜
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Pencil size={13} />
                    点击文案即可编辑
                  </span>
                </div>
              </header>
              <div key={cur.id} className="anim-fade-up min-h-0 flex-1 space-y-3 overflow-y-auto px-6 pt-5" style={{ paddingBottom: FLOAT_SPACE }}>
                {cur.blocks.map((b) => {
                  const meta = BLOCK[b.kind]
                  return (
                    <section key={b.kind} aria-label={meta.name} className={`rounded-md p-4 ${meta.editable ? 'border border-line' : 'bg-accent-soft ring-1 ring-accent/20 ring-inset'}`}>
                      <div className="mb-2 flex items-center gap-2">
                        <Tag tone={meta.tone}>{meta.name}</Tag>
                        <span className="text-[12px] text-fg-3">
                          <span className="num">{b.shots.length}</span> 个分镜
                        </span>
                        {!meta.editable && (
                          <span className="ml-auto inline-flex items-center gap-1 text-[12px] text-accent">
                            <Lock size={13} />
                            固定植入 · 不可编辑
                          </span>
                        )}
                      </div>
                      <ol className="space-y-1">
                        {b.shots.map((sh) => (
                          <li key={sh.id} className="flex items-start gap-3">
                            <span className={`num mt-1.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${meta.editable ? 'bg-surface-2 text-fg-2' : 'bg-accent text-white'}`}>{noOf(sh.id)}</span>
                            {meta.editable ? <EditableText key={sh.text} value={sh.text} onCommit={(t) => edit(cur.id, sh.id, t)} /> : <p className="min-w-0 flex-1 px-2 py-1 text-[14px] leading-relaxed text-fg">{sh.text}</p>}
                          </li>
                        ))}
                      </ol>
                    </section>
                  )
                })}
              </div>
            </>
          )}
        </main>

        {/* 右栏：分镜画板 */}
        <aside aria-label="分镜画板" className="mb-6 flex w-[320px] shrink-0 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between px-4 pt-4 pb-3">
            <h2 className="text-[15px] font-semibold text-fg">分镜画板</h2>
            {ready && (
              <span className="text-[12px] text-fg-3">
                已生成 <span className="num font-semibold text-fg">{doneN}</span>/<span className="num">{shots.length}</span>
              </span>
            )}
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4">
            {!ready || !cur ? (
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="skeleton rounded-md" style={{ aspectRatio: ratioCss(config.ratio) }} />
                ))}
              </div>
            ) : (
              cur.blocks.map((b) => (
                <div key={b.kind}>
                  <div className="mb-2 flex items-center gap-2">
                    <Tag tone={BLOCK[b.kind].tone}>{BLOCK[b.kind].name}</Tag>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {b.shots.map((sh) => (
                      <Board key={sh.id} shot={sh} no={noOf(sh.id)} ratio={ratioCss(config.ratio)} onGen={() => genBoards(cur.id, [sh.id])} onPreview={() => setPreview({ sid: cur.id, shot: sh.id })} />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-line p-3">
            <Btn v="secondary" className="w-full" disabled={!ready || !shots.some((x) => x.board === 'idle')} onClick={() => cur && genBoards(cur.id, shots.filter((x) => x.board === 'idle').map((x) => x.id))}>
              <Sparkles size={16} />
              {ready && shots.length && doneN === shots.length ? '画板已全部生成' : '生成全部画板'}
            </Btn>
          </div>
        </aside>
      </div>

      <FloatBar
        overlay
        step={SSTEP.script}
        hint={
          <>
            已选 <span className="num font-semibold text-fg">{checked.size}</span> 条脚本，预计消耗{' '}
            <span className="inline-flex items-center gap-0.5 align-[-3px]">
              <WxBean size={16} />
              <span className="num font-semibold text-fg">{total}</span>
            </span>{' '}
            影豆
          </>
        }
        nextDisabled={!ready || !checked.size}
        onPrev={() => onGo(SSTEP.config)}
        onNext={() => setConfirm(true)}
        next="批量生成"
        extra={
          tasks > 0 && (
            <Btn v="outline" onClick={() => onGo(SSTEP.generate)} aria-label={`生成结果（${tasks} 条）`} title={`生成结果（${tasks} 条）`} className="w-10 px-0">
              <WxHistory size={16} />
            </Btn>
          )
        }
      />

      <GenConfirmModal
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`确认生成 ${checked.size} 条裂变视频？`}
        model={modelOf(config.model ?? SLICE_MODEL)}
        res={config.res}
        stats={[
          { label: '生成数量', parts: [[checked.size, '条']] },
          { label: '涉及场景', parts: [[new Set(picked.map((s) => s.scene)).size, '个']] },
          { label: '单条消耗', parts: [[unit, '影豆']] },
          { label: '预计耗时', prefix: '约', parts: etaOf(checked.size, dur, { model: config.model ?? SLICE_MODEL, res: config.res }) },
        ]}
        cost={total}
        onConfirm={() => {
          onSubmit(picked, posterOf)
          onGo(SSTEP.generate)
          toast.success(`已提交 ${picked.length} 条裂变视频生成任务`)
        }}
      />

      {previewShot && (
        <MediaDetail
          open
          onClose={() => setPreview(null)}
          label="分镜画板预览"
          media={previewShot.sh.img ? <img src={previewShot.sh.img} alt={previewShot.sh.text} className="max-h-full max-w-full object-contain" /> : <Ring />}
          title={`分镜 ${noOf(previewShot.sh.id)} · ${BLOCK[previewShot.kind].name}`}
          meta={[cur ? scriptLabel(cur) : '', config.ratio]}
          tags={[{ label: BLOCK[previewShot.kind].name, tone: BLOCK[previewShot.kind].tone }, cur?.style ?? '']}
          descLabel="分镜文案"
          desc={previewShot.sh.text}
          actions={[{ icon: <RefreshCw size={16} />, label: '重新生成', disabled: previewShot.sh.board === 'loading', onClick: () => genBoards(preview.sid, [previewShot.sh.id]) }]}
        />
      )}
    </div>
  )
}

/** 可编辑文案：点击直接修改，Enter / 失焦保存，Esc 撤销；清空时恢复原文 */
function EditableText({ value, onCommit }: { value: string; onCommit: (t: string) => void }) {
  const restore = (el: HTMLElement) => (el.innerText = value)
  const onKey = (e: KeyboardEvent<HTMLParagraphElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      e.currentTarget.blur()
    } else if (e.key === 'Escape') {
      restore(e.currentTarget)
      e.currentTarget.blur()
    }
  }
  const onPaste = (e: ClipboardEvent<HTMLParagraphElement>) => {
    e.preventDefault()
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' '))
  }
  return (
    <p
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label="分镜文案"
      tabIndex={0}
      onKeyDown={onKey}
      onPaste={onPaste}
      onBlur={(e) => {
        const t = e.currentTarget.innerText.trim()
        if (!t) {
          restore(e.currentTarget)
          return toast.warning('分镜文案不能为空')
        }
        if (t !== value) onCommit(t)
      }}
      className="min-w-0 flex-1 cursor-text rounded-sm px-2 py-1 text-[14px] leading-relaxed text-fg transition-colors outline-none hover:bg-surface-2 focus:bg-surface-2 focus:ring-1 focus:ring-accent/40"
    >
      {value}
    </p>
  )
}

/** 分镜画板：未生成（虚线框，点击生成）/ 生成中（骨架 + 加载环）/ 已生成（悬浮遮罩：预览、重新生成） */
function Board({ shot, no, ratio, onGen, onPreview }: { shot: Shot; no: number; ratio: string; onGen: () => void; onPreview: () => void }) {
  const badge = <span className="num absolute top-1.5 left-1.5 z-10 rounded-xs bg-[var(--glass)] px-1.5 text-[11px] leading-[18px] text-fg backdrop-blur-sm">分镜 {no}</span>
  if (shot.board === 'idle')
    return (
      <button type="button" onClick={onGen} title={shot.text} className="relative grid place-items-center rounded-md border border-dashed border-line-2 text-fg-3 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent" style={{ aspectRatio: ratio }}>
        {badge}
        <span className="flex flex-col items-center gap-1.5">
          <ImageIcon size={20} />
          <span className="text-[12px]">点击生成画板</span>
        </span>
      </button>
    )
  if (shot.board === 'loading')
    return (
      <div className="skeleton relative grid place-items-center rounded-md" style={{ aspectRatio: ratio }}>
        {badge}
        <span className="flex flex-col items-center gap-1.5 text-[12px] text-fg-3">
          <Ring size={22} />
          生成中
        </span>
      </div>
    )
  return (
    <div className="group relative overflow-hidden rounded-md" style={{ aspectRatio: ratio }}>
      {badge}
      <img src={shot.img} alt={shot.text} className="size-full object-cover" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--glass)] opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
        <Btn v="secondary" s="sm" onClick={onPreview}>
          <Eye size={14} />
          预览
        </Btn>
        <Btn v="secondary" s="sm" onClick={onGen}>
          <RefreshCw size={14} />
          重新生成
        </Btn>
      </div>
    </div>
  )
}

/** 脚本生成中的骨架：标题 + 四个段落 */
function ScriptSkeleton({ count }: { count: number }) {
  return (
    <div aria-busy className="flex min-h-0 flex-1 flex-col">
      <header className="border-b border-line px-6 py-4">
        <div className="flex items-center gap-2 text-[13px] text-fg-2">
          <Ring size={16} stroke={2} />
          AI 正在生成 <span className="num font-semibold text-fg">{count}</span> 条差异化脚本…
        </div>
        <div className="skeleton mt-3 h-3 w-48 rounded-xs" />
      </header>
      <div className="space-y-3 px-6 py-5">
        {[3, 1, 2, 1].map((n, i) => (
          <div key={i} className="space-y-2.5 rounded-md border border-line p-4">
            <div className="skeleton h-5 w-20 rounded-xs" />
            {Array.from({ length: n }, (_, j) => (
              <div key={j} className="skeleton h-4 rounded-xs" style={{ width: `${88 - j * 14}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
