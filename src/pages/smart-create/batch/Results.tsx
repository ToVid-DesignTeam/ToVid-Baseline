import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { AutoGrid, Btn, CheckIcon as Check, ChevronDown, CircleAlert, Download, Eye, Hourglass, MediaBlank, MediaCard, Play, Plus, ProgressRing, RefreshCw, Save, Tag, X, toast, type CardAction } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { videoModelLabel } from '@/app/videoModels'
import { download } from '@/pages/assets/Modals'
import { fmtSec } from '../element/analyze'
import { FloatBar } from '../element/Chrome'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'
import { fmtStamp } from '../element/workshopData'
import { STATUS_NAME, STATUS_TONE, comboLabel, pad2, type Task, type TaskStatus } from './data'
import { BSTEP } from './steps'

const RES_SIZE: Record<string, { w: number; h: number }> = { '480P': { w: 480, h: 854 }, '720P': { w: 720, h: 1280 }, '1080P': { w: 1080, h: 1920 } }
type Filter = 'all' | TaskStatus
const FILTERS: Filter[] = ['all', 'running', 'queued', 'done', 'failed']
/** 单次最多导出的视频数：勾选 1–9 条已完成任务时可导出 */
const MAX_EXPORT = 9

/** 切换集合中的一项。返回新 Set：开发模式下 updater 会执行两次，原地修改会让第二次又改回去（切换无效） */
const flip = <T,>(s: Set<T>, x: T) => {
  const n = new Set(s)
  if (n.has(x)) n.delete(x)
  else n.add(x)
  return n
}

/**
 * 生成结果步骤（.br-result）：任务概况（吸顶：总进度 + 状态筛选 + 勾选后批量取消 / 导出）+ 按批次分组的任务卡片列表（最新批次在前，分割线右侧可展开 / 收起本批次）。
 * 任务状态：排队中（显示排队位次；点击卡片除「取消任务」外的任意位置切换勾选）→ 生成中（进度环）→ 已完成（封面，可预览 / 下载 / 保存）/ 生成失败（原因 + 重试）。
 * 导出视频：勾选 1–9 条已完成任务时可用，未勾选或超过 9 条时置灰。
 */
export default function Results({ tasks, step, onGo, onRetry, onCancel, steps = { config: BSTEP.config, result: BSTEP.result }, prefix = '复刻', configName = '生成配置' }: { tasks: Task[]; step: number; onGo: (i: number) => void; onRetry: (ids: string[]) => void; /** 取消排队中的任务 */ onCancel: (ids: string[]) => void; /** 生成配置 / 生成结果所在步骤（切片裂变复用时传入） */ steps?: { config: number; result: number }; /** 任务名前缀：「复刻 #01」 */ prefix?: string; /** 上一步名称（空状态提示用） */ configName?: string }) {
  const nameOf = (t: Task) => `${prefix} #${pad2(t.no)}`
  const subOf = (t: Task) => t.label ?? comboLabel(t.combo)
  const [filter, setFilter] = useState<Filter>('all')
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [saving, setSaving] = useState<SaveItem | null>(null)
  const count = (f: Filter) => (f === 'all' ? tasks.length : tasks.filter((t) => t.status === f).length)
  const done = count('done')
  const failed = tasks.filter((t) => t.status === 'failed')
  const settled = done + failed.length
  const list = tasks.filter((t) => filter === 'all' || t.status === filter).sort((a, b) => b.batch - a.batch || a.no - b.no)
  const queue = tasks.filter((t) => t.status === 'queued').sort((a, b) => a.no - b.no)

  const open = (t: Task) => t.src && setPreview({ title: nameOf(t), src: t.src, cover: t.cover, meta: [['完成时间', t.finishedAt ? fmtStamp(t.finishedAt) : '-'], ['模型', videoModelLabel(t.model)], ['分辨率', t.res], ['时长', fmtSec(t.duration)]] })
  const save = (t: Task) => t.src && setSaving({ kind: 'video', file: t.src, src: t.cover, ...(RES_SIZE[t.res] ?? RES_SIZE['720P']), duration: t.duration, format: 'MP4', name: `${nameOf(t)} · ${subOf(t)}`, meta: [['分辨率', t.res], ['时长', `${t.duration}s`], ['模型', videoModelLabel(t.model)]] })
  const retry = (ids: string[]) => (onRetry(ids), toast.info(ids.length > 1 ? `已重新提交 ${ids.length} 个失败任务` : '已重新提交，任务进入排队'))
  /** 更多操作：已完成（预览 / 下载 / 保存）、生成失败（重试）；生成中 / 排队中暂无操作 */
  const actions = (t: Task): CardAction[] =>
    t.status === 'done'
      ? [
          { label: '预览', icon: <Eye size={16} />, onSelect: () => open(t) },
          { label: '下载', icon: <Download size={16} />, onSelect: () => t.src && download(t.src, nameOf(t)) },
          { label: '保存到素材库', icon: <Save size={16} />, onSelect: () => save(t) },
        ]
      : t.status === 'failed'
        ? [{ label: '重试', icon: <RefreshCw size={16} />, onSelect: () => retry([t.id]) }]
        : []
  const pct = (n: number) => `${tasks.length ? (n / tasks.length) * 100 : 0}%`

  /* ---------- 勾选与批量操作 ---------- */
  const [sel, setSel] = useState<Set<string>>(new Set())
  const live = new Set(tasks.map((t) => t.id))
  const picked = list.filter((t) => sel.has(t.id) && live.has(t.id))
  const toggle = (id: string) => setSel((s) => flip(s, id))
  // 自动筛选：只有排队中可取消、只有已完成可导出
  const cancelable = picked.filter((t) => t.status === 'queued')
  const exportable = picked.filter((t) => t.status === 'done' && t.src)
  /** 已完成任务勾选 1–9 条时可导出；未勾选或超出上限时置灰 */
  const canExport = exportable.length > 0 && exportable.length <= MAX_EXPORT
  const exportTip = exportable.length > MAX_EXPORT ? `单次最多导出 ${MAX_EXPORT} 条视频，当前已勾选 ${exportable.length} 条已完成任务` : picked.length && !exportable.length ? '所选任务中没有已完成的任务' : undefined
  const cancel = (ids: string[]) => {
    if (!ids.length) return
    onCancel(ids)
    setSel((s) => new Set([...s].filter((x) => !ids.includes(x))))
    toast.success(ids.length > 1 ? `已取消 ${ids.length} 个排队中的任务` : '已取消该排队任务')
  }
  const exportAll = () => {
    if (!canExport) return
    exportable.forEach((t) => download(t.src!, nameOf(t)))
    const skip = picked.length - exportable.length
    toast.success(`已开始导出 ${exportable.length} 条视频${skip ? `，已自动跳过 ${skip} 个未完成任务` : ''}`)
  }
  const cancelPicked = () => {
    const skip = picked.length - cancelable.length
    cancel(cancelable.map((t) => t.id))
    if (skip) toast.info(`已自动跳过 ${skip} 个非排队中的任务`)
  }
  /** 按批次分组（最新批次在前），分割线显示该批次的生成时间 */
  const groups = [...new Set(list.map((t) => t.batch))].map((b) => {
    const items = list.filter((t) => t.batch === b)
    return { batch: b, at: Math.min(...items.map((t) => t.createdAt)), items }
  })
  /** 已收起的批次（切换状态筛选后保持）；收起只影响显示，批次内的勾选仍参与批量操作 */
  const [folded, setFolded] = useState<Set<number>>(new Set())
  const fold = (b: number) => setFolded((s) => flip(s, b))

  return (
    <div hidden={step !== steps.result} className="br-result flex flex-col" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      <div className="flex-1 space-y-6">
        <section aria-label="生成概况" className="sticky top-[72px] z-20 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
          {/* 标题行：左侧标题与进度说明，右侧已选 N 项 | 批量操作；进度条在下方独占整行 */}
          <div className="flex items-center gap-4">
            <div className="flex min-w-0 flex-1 items-baseline gap-2">
              <h2 className="shrink-0 text-[14px] font-semibold text-fg">生成进度</h2>
              <span className="num shrink-0 text-[13px] text-fg-2">
                {settled} / {tasks.length}
              </span>
              <span className="truncate text-[12px] text-fg-3">{!tasks.length ? '' : settled < tasks.length ? '任务按顺序排队生成，切换步骤不影响进度' : '全部任务已结束'}</span>
            </div>
            {/* 全局批量操作：勾选任务后激活；执行时按状态自动筛选（取消仅排队中、导出仅已完成且单次 1–9 条） */}
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-[12px] whitespace-nowrap text-fg-2">
                已选 <span className="num font-semibold text-fg">{picked.length}</span> 项
              </span>
              <span aria-hidden className="mx-1 h-4 w-px bg-line-2" />
              <Btn v="secondary" s="sm" disabled={!cancelable.length} onClick={cancelPicked} title={picked.length && !cancelable.length ? '所选任务中没有排队中的任务' : undefined}>
                <X size={16} />
                取消任务
              </Btn>
              <Btn s="sm" disabled={!canExport} onClick={exportAll} title={exportTip}>
                <Download size={16} />
                导出视频
              </Btn>
            </div>
          </div>
          {/* 总进度：已完成（success）+ 失败（danger）分段 */}
          <div role="progressbar" aria-label="总进度" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={settled} className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-surface-3">
            <span className="h-full bg-success transition-[width] duration-300" style={{ width: pct(done) }} />
            <span className="h-full bg-danger transition-[width] duration-300" style={{ width: pct(failed.length) }} />
          </div>
          <div role="tablist" aria-label="按状态筛选" className="mt-4 flex gap-1">
            {FILTERS.map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors ${filter === f ? 'bg-accent-soft font-semibold text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'}`}>
                {f === 'all' ? '全部' : STATUS_NAME[f]}
                <span className="num text-[12px] opacity-75">{count(f)}</span>
              </button>
            ))}
          </div>
        </section>

        {list.length ? (
          <div className="space-y-5">
            {groups.map((g) => (
              <BatchGroup key={g.batch} at={g.at} count={g.items.length} picked={g.items.filter((t) => sel.has(t.id)).length} open={!folded.has(g.batch)} onToggle={() => fold(g.batch)}>
                <AutoGrid>
                  {g.items.map((t) => {
                    const on = sel.has(t.id)
                    return (
                      <MediaCard
                        key={t.id}
                        bare
                        badge={
                          // 悬浮 / 已勾选 / 存在勾选时出现 Checkbox，状态标签随之右移
                          <span className="flex items-center">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              aria-label={`选择 ${nameOf(t)}`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => (e.stopPropagation(), toggle(t.id))}
                              className={`relative z-10 -my-1 grid h-6 shrink-0 cursor-pointer place-items-center overflow-hidden transition-[width,opacity,margin] duration-200 ease-[var(--ease-ui8)] focus-visible:w-6 focus-visible:opacity-100 ${on || picked.length ? 'ml-0.5 w-6 opacity-100' : 'pointer-events-none w-0 opacity-0 group-hover/c:pointer-events-auto group-hover/c:ml-0.5 group-hover/c:w-6 group-hover/c:opacity-100'}`}
                            >
                              <Box on={on} />
                            </button>
                            <Tag tone={STATUS_TONE[t.status]}>{STATUS_NAME[t.status]}</Tag>
                          </span>
                        }
                        title={nameOf(t)}
                        sub={subOf(t)}
                        media={<TaskMedia t={t} name={nameOf(t)} busy={prefix === '复刻' ? 'AI 正在合成复刻视频' : `AI 正在合成${prefix}视频`} queue={queue.findIndex((q) => q.id === t.id)} onRetry={() => retry([t.id])} onCancel={() => cancel([t.id])} />}
                        moreTitle={nameOf(t)}
                        actions={actions(t).length ? actions(t) : undefined}
                        // 已完成：点击预览；排队中：点击卡片切换勾选（「取消任务」按钮与勾选框自行阻止冒泡）
                        onOpen={t.status === 'done' ? () => open(t) : t.status === 'queued' ? () => toggle(t.id) : undefined}
                      />
                    )
                  })}
                </AutoGrid>
              </BatchGroup>
            ))}
          </div>
        ) : (
          <div className="grid place-items-center gap-3 rounded-lg bg-surface px-6 py-14 text-center shadow-[var(--shadow-card)]">
            <MediaBlank size={48} />
            <p className="text-[13px] text-fg-3">{tasks.length ? `暂无「${filter === 'all' ? '全部' : STATUS_NAME[filter]}」状态的任务` : `还没有生成任务，请在${configName}中勾选${prefix === '复刻' ? '组合' : '脚本'}后批量生成`}</p>
            {!tasks.length && (
              <Btn v="secondary" s="sm" onClick={() => onGo(steps.config)}>
                前往{configName}
              </Btn>
            )}
          </div>
        )}
      </div>

      <FloatBar
        className="mt-6"
        step={steps.result}
        hint={
          <>
            已完成 <span className="num font-semibold text-fg">{done}</span> / {tasks.length} 条{failed.length > 0 && <span className="text-danger">，失败 {failed.length} 条</span>}
          </>
        }
        onPrev={() => onGo(steps.config)}
        onNext={() => onGo(steps.config)}
        next={
          <>
            <Plus size={16} />
            继续生成
          </>
        }
      />

      <ClipPreviewModal target={preview} onClose={() => setPreview(null)} />
      <SaveToLibraryModal item={saving} onClose={() => setSaving(null)} />
    </div>
  )
}

/**
 * 批次分组：分割线（生成时间居左，右侧展开 / 收起按钮）+ 本批次任务卡片。
 * 展开 / 收起为高度平滑过渡（grid-rows 0fr ↔ 1fr + 淡入淡出，300ms），收起后内容不可交互（inert）；
 * 收起时若本批次有勾选，分割线右侧提示已选数量（这些任务仍参与批量取消 / 导出）。
 */
function BatchGroup({ at, count, picked, open, onToggle, children }: { at: number; count: number; picked: number; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId()
  // 过渡结束后才允许内容溢出（bare 卡片悬浮底色外扩 8px）；过渡期间保持裁切，避免展开中的卡片覆盖下方批次
  const [settled, setSettled] = useState(true)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const toggle = () => {
    clearTimeout(timer.current)
    setSettled(false)
    timer.current = window.setTimeout(() => setSettled(true), 300)
    onToggle()
  }
  return (
    <section aria-label={`${fmtStamp(at)} 生成的批次`}>
      <div className="flex items-center gap-3 text-[12px] text-fg-3">
        <span className="num shrink-0">{fmtStamp(at)} 生成</span>
        <span className="h-px flex-1 bg-line" />
        {!open && picked > 0 && (
          <span className="anim-fade-up shrink-0 text-accent">
            已选 <span className="num font-semibold">{picked}</span> 项
          </span>
        )}
        <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle} className="flex shrink-0 items-center gap-1 rounded-xs py-0.5 pr-1 pl-1.5 text-[12px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg">
          {open ? (
            '收起'
          ) : (
            <span>
              展开 <span className="num">{count}</span> 个任务
            </span>
          )}
          <ChevronDown size={16} className={`transition-transform duration-300 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div id={id} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-ui8)] ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div inert={!open} className={`min-h-0 ${open && settled ? 'overflow-visible' : 'overflow-hidden'}`}>
          {/* 分割线与卡片的间距放在裁切区内，收起时一并收拢 */}
          <div className="pt-4">{children}</div>
        </div>
      </div>
    </section>
  )
}

function TaskMedia({ t, name, busy, queue, onRetry, onCancel }: { t: Task; name: string; busy: string; queue: number; onRetry: () => void; onCancel: () => void }) {
  const retry = (e: MouseEvent) => (e.stopPropagation(), onRetry())
  if (t.status === 'done')
    return (
      <div className="relative size-full">
        {t.cover && <img src={t.cover} alt={name} loading="lazy" draggable={false} className="size-full object-cover" />}
        <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover/c:opacity-100">
          <span className="grid size-10 place-items-center rounded-full bg-[var(--glass)] text-fg">
            <Play size={16} variant="solid" />
          </span>
        </span>
        <span className="num absolute right-2 bottom-2 rounded-xs bg-[var(--glass)] px-1.5 text-[11px] leading-[18px] text-fg">{fmtSec(t.duration)}</span>
      </div>
    )
  if (t.status === 'running')
    return (
      <div className="grid size-full content-center justify-items-center gap-2 bg-surface-2">
        <ProgressRing value={t.progress} size={56} />
        <span className="text-[12px] text-fg-3">{busy}</span>
      </div>
    )
  if (t.status === 'failed')
    return (
      <div className="grid size-full content-center justify-items-center gap-2 bg-surface-2 px-4 text-center">
        <CircleAlert size={24} className="text-danger" />
        <span className="line-clamp-2 text-[12px] text-fg-2">{t.error}</span>
        <Btn v="secondary" s="sm" onClick={retry}>
          <RefreshCw size={16} />
          重试
        </Btn>
      </div>
    )
  return (
    <div className="grid size-full content-center justify-items-center gap-2 bg-surface-2">
      <Hourglass size={24} className="text-fg-3" />
      <span className="text-[12px] text-fg-3">{queue > 0 ? `排队中，前方 ${queue} 个任务` : '即将开始生成'}</span>
      {/* 位置与样式同失败状态的「重试」 */}
      <Btn v="secondary" s="sm" onClick={(e) => (e.stopPropagation(), onCancel())}>
        <X size={16} />
        取消任务
      </Btn>
    </div>
  )
}

/** 勾选框：on 选中（主色 + 对勾） */
function Box({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`grid size-4 shrink-0 place-items-center rounded-xs border transition-colors ${on ? 'border-accent bg-accent text-white' : 'border-line-2 bg-surface'}`}>
      {on && <Check size={12} strokeWidth={3} />}
    </span>
  )
}
