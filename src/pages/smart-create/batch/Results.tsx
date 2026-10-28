import { useState, type MouseEvent } from 'react'
import { AutoGrid, Btn, CircleAlert, Download, Eye, Hourglass, MediaBlank, MediaCard, Play, Plus, ProgressRing, RefreshCw, Save, Tag, toast, type CardAction } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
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

/**
 * 生成结果步骤（.br-result）：任务概况（总进度 + 状态筛选 + 批量重试）+ 任务卡片列表（最新批次在前）。
 * 任务状态：排队中（显示排队位次）→ 生成中（进度环）→ 已完成（封面，可预览 / 下载 / 保存）/ 生成失败（原因 + 重试）。
 */
export default function Results({ tasks, step, onGo, onRetry, steps = { config: BSTEP.config, result: BSTEP.result }, prefix = '复刻', configName = '生成配置' }: { tasks: Task[]; step: number; onGo: (i: number) => void; onRetry: (ids: string[]) => void; /** 生成配置 / 生成结果所在步骤（切片裂变复用时传入） */ steps?: { config: number; result: number }; /** 任务名前缀：「复刻 #01」 */ prefix?: string; /** 上一步名称（空状态提示用） */ configName?: string }) {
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

  const open = (t: Task) => t.src && setPreview({ title: nameOf(t), src: t.src, cover: t.cover, meta: [['完成时间', t.finishedAt ? fmtStamp(t.finishedAt) : '-'], ['模型', t.model], ['分辨率', t.res], ['时长', fmtSec(t.duration)]] })
  const save = (t: Task) => t.src && setSaving({ kind: 'video', file: t.src, src: t.cover, ...(RES_SIZE[t.res] ?? RES_SIZE['720P']), duration: t.duration, format: 'MP4', name: `${nameOf(t)} · ${subOf(t)}`, meta: [['分辨率', t.res], ['时长', `${t.duration}s`], ['模型', t.model]] })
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

  return (
    <div hidden={step !== steps.result} className="br-result flex flex-col" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      <div className="flex-1 space-y-6">
        <section aria-label="生成概况" className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <h2 className="shrink-0 text-[14px] font-semibold text-fg">生成进度</h2>
                <span className="num shrink-0 text-[13px] text-fg-2">
                  {settled} / {tasks.length}
                </span>
                <span className="truncate text-[12px] text-fg-3">{!tasks.length ? '' : settled < tasks.length ? '任务按顺序排队生成，切换步骤不影响进度' : '全部任务已结束'}</span>
              </div>
              {/* 总进度：已完成（success）+ 失败（danger）分段 */}
              <div role="progressbar" aria-label="总进度" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={settled} className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-surface-3">
                <span className="h-full bg-success transition-[width] duration-300" style={{ width: pct(done) }} />
                <span className="h-full bg-danger transition-[width] duration-300" style={{ width: pct(failed.length) }} />
              </div>
            </div>
            {failed.length > 0 && (
              <Btn v="secondary" s="sm" onClick={() => retry(failed.map((t) => t.id))}>
                <RefreshCw size={16} />
                重试全部失败 <span className="num">{failed.length}</span>
              </Btn>
            )}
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
          <AutoGrid>
            {list.map((t) => (
              <MediaCard
                key={t.id}
                bare
                badge={<Tag tone={STATUS_TONE[t.status]}>{STATUS_NAME[t.status]}</Tag>}
                title={nameOf(t)}
                sub={subOf(t)}
                media={<TaskMedia t={t} name={nameOf(t)} busy={prefix === '复刻' ? 'AI 正在合成复刻视频' : `AI 正在合成${prefix}视频`} queue={queue.findIndex((q) => q.id === t.id)} onRetry={() => retry([t.id])} />}
                moreTitle={nameOf(t)}
                actions={actions(t).length ? actions(t) : undefined}
                onOpen={t.status === 'done' ? () => open(t) : undefined}
              />
            ))}
          </AutoGrid>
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

function TaskMedia({ t, name, busy, queue, onRetry }: { t: Task; name: string; busy: string; queue: number; onRetry: () => void }) {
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
    </div>
  )
}
