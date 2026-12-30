import { useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import {
  AutoGrid,
  Box,
  Btn,
  ChevronDown,
  CircleAlert,
  ConfirmModal,
  Download,
  Eye,
  FIELD_GAP,
  Hourglass,
  MediaBlank,
  MediaCard,
  Modal,
  ModalBody,
  ModalFoot,
  Pencil,
  Play,
  Plus,
  ProgressRing,
  RefreshCw,
  Save,
  ShotDetail,
  Tag,
  TitleHead,
  Trash2,
  WxNewFolder,
  X,
  toast,
  type CardAction,
  type ShotSection,
} from '@/aurora-kit'
import { MaterialTree, useTreeOpen } from '@/components/MaterialPicker'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { videoModelLabel } from '@/app/videoModels'
import { download } from '@/pages/assets/Modals'
import { addAssets, ancestors, createFolder, rename, useAssets } from '@/pages/assets/store'
import { InlineName } from '@/pages/canvas/Cards'
import { fmtSec } from '../element/analyze'
import { FloatBar } from '../element/Chrome'
import { fmtStamp } from '../element/workshopData'
import {
  RB_STATUS_NAME,
  RB_STATUS_TONE,
  RB_STEP,
  comboTitleOf,
  type RBTask,
  type RBTaskStatus,
} from './data'

const RES_SIZE: Record<string, { w: number; h: number }> = {
  '480P': { w: 480, h: 854 },
  '720P': { w: 720, h: 1280 },
  '1080P': { w: 1080, h: 1920 },
}

type Filter = 'all' | RBTaskStatus
const FILTERS: Filter[] = ['all', 'running', 'queued', 'done', 'failed']

const flipSet = <T,>(set: Set<T>, val: T) => {
  const next = new Set(set)
  if (next.has(val)) next.delete(val)
  else next.add(val)
  return next
}

export const taskNameOf = (t: RBTask) => t.title

/** 与素材库 AssetCard 完全一致的左上角复选框悬浮滑入动效：移入 300ms 线性自左滑入 12px，移出仅淡出并在淡出后复位 */
const revealCheck = (visible: boolean) =>
  `[transition:opacity_300ms_var(--ease-ui8),translate_0s_linear_300ms] group-hover/c:[transition:opacity_300ms_linear,translate_300ms_linear] ${
    visible
      ? 'translate-x-0 opacity-100'
      : '-translate-x-3 opacity-0 group-hover/c:translate-x-0 group-hover/c:opacity-100 focus-within:translate-x-0 focus-within:opacity-100'
  }`

/**
 * Step 3：生成结果页（结构对齐批量复刻 Results，支持批量下载 / 批量保存 / 批量删除；点击「编辑视频」直接跳回上一步仅选中当前组合并打开其「脚本详情」抽屉）
 */
export default function ResultsStep({
  tasks,
  step,
  onEditTask,
  onGo,
  onRetry,
  onDelete,
}: {
  tasks: RBTask[]
  step: number
  onEditTask: (task: RBTask) => void
  onGo: (i: number) => void
  onRetry: (ids: string[]) => void
  onDelete: (ids: string[]) => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [folded, setFolded] = useState<Set<number>>(new Set())
  const [previewTask, setPreviewTask] = useState<RBTask | null>(null)
  const [savingItem, setSavingItem] = useState<SaveItem | null>(null)
  const [batchSaveTasks, setBatchSaveTasks] = useState<RBTask[] | null>(null)
  const [deletingIds, setDeletingIds] = useState<string[] | null>(null)

  const countOf = (f: Filter) => (f === 'all' ? tasks.length : tasks.filter((t) => t.status === f).length)
  const doneCount = countOf('done')
  const failedTasks = tasks.filter((t) => t.status === 'failed')
  const settledCount = doneCount + failedTasks.length

  const visibleList = useMemo(
    () =>
      tasks
        .filter((t) => filter === 'all' || t.status === filter)
        .sort((a, b) => b.batch - a.batch || a.no - b.no),
    [tasks, filter],
  )
  const queueList = useMemo(
    () => tasks.filter((t) => t.status === 'queued').sort((a, b) => a.no - b.no),
    [tasks],
  )

  const liveIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks])
  const picked = useMemo(
    () => visibleList.filter((t) => sel.has(t.id) && liveIds.has(t.id)),
    [visibleList, sel, liveIds],
  )
  const donePicked = useMemo(() => picked.filter((t) => t.status === 'done' && t.src), [picked])

  const allVisiblePicked = visibleList.length > 0 && picked.length === visibleList.length
  const someVisiblePicked = picked.length > 0

  const toggleOne = (id: string) => setSel((s) => flipSet(s, id))
  const toggleSelectAllVisible = () => {
    if (someVisiblePicked) {
      setSel((prev) => {
        const next = new Set(prev)
        visibleList.forEach((t) => next.delete(t.id))
        return next
      })
    } else {
      setSel((prev) => {
        const next = new Set(prev)
        visibleList.forEach((t) => next.add(t.id))
        return next
      })
    }
  }

  const subOf = (t: RBTask) => comboTitleOf({ picks: t.picks })
  const pct = (n: number) => `${tasks.length ? (n / tasks.length) * 100 : 0}%`

  const openSingleSave = (t: RBTask) => {
    if (!t.src) return
    setSavingItem({
      kind: 'video',
      file: t.src,
      src: t.cover,
      ...(RES_SIZE[t.res] ?? RES_SIZE['720P']),
      duration: t.duration,
      format: 'MP4',
      name: `${taskNameOf(t)} · ${subOf(t)}`,
      desc: t.voiceSnap,
      meta: [
        ['分辨率', t.res],
        ['时长', `${t.duration}s`],
        ['模型', videoModelLabel(t.model)],
      ],
    })
  }

  const handleRetry = (ids: string[]) => {
    onRetry(ids)
    toast.info(ids.length > 1 ? `已重新提交 ${ids.length} 个失败任务` : '已重新提交，任务进入排队')
  }

  const handleBatchDownload = () => {
    if (!donePicked.length) return
    donePicked.forEach((t) => {
      if (t.src) download(t.src, taskNameOf(t))
    })
    const skipped = picked.length - donePicked.length
    toast.success(
      `已开始下载 ${donePicked.length} 条视频${skipped > 0 ? `，已自动跳过 ${skipped} 个未完成任务` : ''}`,
    )
  }

  const handleBatchSaveClick = () => {
    if (!donePicked.length) return
    if (donePicked.length === 1) {
      openSingleSave(donePicked[0])
      return
    }
    setBatchSaveTasks(donePicked)
  }

  const confirmDelete = () => {
    if (!deletingIds?.length) return
    const ids = deletingIds
    onDelete(ids)
    setSel((prev) => new Set([...prev].filter((id) => !ids.includes(id))))
    setDeletingIds(null)
    toast.success(ids.length > 1 ? `已批量删除 ${ids.length} 条视频任务` : '已删除该视频任务')
  }

  const cardActions = (t: RBTask): CardAction[] => {
    if (t.status === 'done') {
      return [
        { label: '预览', icon: <Eye size={16} />, group: 'view', onSelect: () => setPreviewTask(t) },
        {
          label: '编辑视频',
          icon: <Pencil size={16} />,
          group: 'edit',
          onSelect: () => onEditTask(t),
        },
        {
          label: '下载',
          icon: <Download size={16} />,
          group: 'io',
          onSelect: () => t.src && download(t.src, taskNameOf(t)),
        },
        {
          label: '保存到素材库',
          icon: <Save size={16} />,
          group: 'io',
          onSelect: () => openSingleSave(t),
        },
        {
          label: '删除',
          icon: <Trash2 size={16} />,
          group: 'danger',
          danger: true,
          onSelect: () => setDeletingIds([t.id]),
        },
      ]
    }
    if (t.status === 'failed') {
      return [
        {
          label: '编辑视频',
          icon: <Pencil size={16} />,
          group: 'edit',
          onSelect: () => onEditTask(t),
        },
        { label: '重试', icon: <RefreshCw size={16} />, group: 'edit', onSelect: () => handleRetry([t.id]) },
        {
          label: '删除',
          icon: <Trash2 size={16} />,
          group: 'danger',
          danger: true,
          onSelect: () => setDeletingIds([t.id]),
        },
      ]
    }
    return [
      {
        label: '删除任务',
        icon: <Trash2 size={16} />,
        group: 'danger',
        danger: true,
        onSelect: () => setDeletingIds([t.id]),
      },
    ]
  }

  const batchGroups = useMemo(() => {
    const uniqueBatches = [...new Set(visibleList.map((t) => t.batch))]
    return uniqueBatches.map((b) => {
      const items = visibleList.filter((t) => t.batch === b)
      return { batch: b, at: Math.min(...items.map((t) => t.createdAt)), items }
    })
  }, [visibleList])

  const previewSections = useMemo<ShotSection[]>(() => {
    if (!previewTask) return []
    const list: ShotSection[] = []
    if (previewTask.voiceSnap) {
      list.push({ title: '口播台词', quote: previewTask.voiceSnap })
    }
    list.push({ title: '分镜画面摘要', text: previewTask.scriptSummary })
    list.push({
      title: '当前使用素材',
      slots: previewTask.picks.length
        ? previewTask.picks.map((p): [string, ReactNode] => [p.elName, p.mat.asset.name])
        : [['默认元素', '保留原视频元素']],
    })
    return list
  }, [previewTask])

  const doneDisabledTip =
    picked.length > 0 && !donePicked.length ? '所选任务中暂无已完成的视频' : undefined

  return (
    <div
      hidden={step !== RB_STEP.result}
      className="rb-result flex flex-col"
      style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}
    >
      <div className="flex-1 space-y-6">
        {/* 吸顶生成概况栏（结构与批量复刻批量结果页保持一致，右侧提供批量下载、批量保存、批量删除） */}
        <section
          aria-label="生成概况"
          className="sticky top-[72px] z-20 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]"
        >
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex min-w-0 flex-1 items-baseline gap-2">
                  <h2 className="shrink-0 text-[14px] font-semibold text-fg">生成进度</h2>
                  <span className="num shrink-0 text-[13px] text-fg-2">
                    {settledCount} / {tasks.length}
                  </span>
                  <span className="truncate text-[12px] text-fg-3">
                    {!tasks.length
                      ? ''
                      : settledCount < tasks.length
                        ? '任务按顺序排队生成，切换步骤不影响进度'
                        : '全部任务已结束，点击编辑视频可跳转至对应组合的脚本详情'}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`inline-flex h-8 items-center gap-1.5 rounded-xs px-2 text-[12px] text-fg-2 transition-colors ${
                      visibleList.length ? 'cursor-pointer hover:bg-surface-2 hover:text-fg' : 'pointer-events-none opacity-40'
                    }`}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button')) return
                      if (visibleList.length) toggleSelectAllVisible()
                    }}
                  >
                    <Box
                      on={allVisiblePicked}
                      half={someVisiblePicked && !allVisiblePicked}
                      onClick={toggleSelectAllVisible}
                    />
                    <span>全选</span>
                  </span>
                  <span className="text-[12px] whitespace-nowrap text-fg-2">
                    已选 <span className="num font-semibold text-fg">{picked.length}</span> 项
                  </span>
                  <span aria-hidden className="mx-1 h-4 w-px bg-line-2" />
                  <Btn
                    s="sm"
                    disabled={!donePicked.length}
                    onClick={handleBatchDownload}
                    title={doneDisabledTip}
                  >
                    <Download size={16} />
                    批量下载
                  </Btn>
                  <Btn
                    v="secondary"
                    s="sm"
                    disabled={!donePicked.length}
                    onClick={handleBatchSaveClick}
                    title={doneDisabledTip}
                  >
                    <Save size={16} />
                    批量保存
                  </Btn>
                  <Btn
                    v="danger"
                    s="sm"
                    disabled={!picked.length}
                    onClick={() => setDeletingIds(picked.map((t) => t.id))}
                  >
                    <Trash2 size={16} />
                    批量删除
                  </Btn>
                </div>
              </div>

              <div
                role="progressbar"
                aria-label="总进度"
                aria-valuemin={0}
                aria-valuemax={tasks.length}
                aria-valuenow={settledCount}
                className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-surface-3"
              >
                <span
                  className="h-full bg-success transition-[width] duration-300"
                  style={{ width: pct(doneCount) }}
                />
                <span
                  className="h-full bg-danger transition-[width] duration-300"
                  style={{ width: pct(failedTasks.length) }}
                />
              </div>

              <div role="tablist" aria-label="按状态筛选" className="mt-4 flex flex-wrap gap-1">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={filter === f}
                    onClick={() => setFilter(f)}
                    className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors ${
                      filter === f
                        ? 'bg-accent-soft font-semibold text-accent'
                        : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                    }`}
                  >
                    {f === 'all' ? '全部' : RB_STATUS_NAME[f]}
                    <span className="num text-[12px] opacity-75">{countOf(f)}</span>
                  </button>
                ))}
              </div>
            </section>

            {visibleList.length ? (
              <div className="space-y-5">
                {batchGroups.map((g) => (
                  <BatchGroup
                    key={g.batch}
                    at={g.at}
                    count={g.items.length}
                    picked={g.items.filter((t) => sel.has(t.id)).length}
                    open={!folded.has(g.batch)}
                    onToggle={() => setFolded((s) => flipSet(s, g.batch))}
                  >
                    <AutoGrid>
                      {g.items.map((t) => {
                        const checked = sel.has(t.id)
                        const canEdit = t.status === 'done' || t.status === 'failed'
                        return (
                          <MediaCard
                            key={t.id}
                            bare
                            title={taskNameOf(t)}
                            sub={subOf(t)}
                            foot={
                              canEdit ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onEditTask(t)
                                  }}
                                  aria-label={`编辑视频 · ${taskNameOf(t)}`}
                                  title="编辑视频"
                                  className="grid size-7 shrink-0 place-items-center rounded-xs bg-surface-2 text-fg-2 opacity-0 transition-[opacity,color,background-color] duration-300 group-hover/c:opacity-100 hover:bg-surface-3 hover:text-accent focus-visible:opacity-100"
                                >
                                  <Pencil size={16} className="scale-90" />
                                </button>
                              ) : undefined
                            }
                            media={
                              <TaskMedia
                                task={t}
                                name={taskNameOf(t)}
                                checked={checked}
                                selecting={someVisiblePicked}
                                onToggleSelect={() => toggleOne(t.id)}
                                queueIndex={queueList.findIndex((q) => q.id === t.id)}
                                onRetry={() => handleRetry([t.id])}
                                onEdit={() => onEditTask(t)}
                                onCancel={() => {
                                  onDelete([t.id])
                                  toast.success('已取消该排队任务')
                                }}
                              />
                            }
                            moreTitle={taskNameOf(t)}
                            actions={cardActions(t)}
                            onOpen={
                              someVisiblePicked
                                ? () => toggleOne(t.id)
                                : t.status === 'done'
                                  ? () => setPreviewTask(t)
                                  : t.status === 'queued'
                                    ? () => toggleOne(t.id)
                                    : undefined
                            }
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
                <p className="text-[13px] text-fg-3">
                  {tasks.length
                    ? `暂无「${filter === 'all' ? '全部' : RB_STATUS_NAME[filter]}」状态的任务`
                    : '还没有生成结果，请在批量生成步骤勾选组合后确认生成'}
                </p>
                {!tasks.length && (
                  <Btn v="secondary" s="sm" onClick={() => onGo(RB_STEP.config)}>
                    前往批量生成
                  </Btn>
                )}
              </div>
            )}
          </div>

          <FloatBar
            className="mt-6"
            step={RB_STEP.result}
            hint={
              <>
                已完成 <span className="num font-semibold text-fg">{doneCount}</span> / {tasks.length} 条
                {failedTasks.length > 0 && <span className="text-danger">，失败 {failedTasks.length} 条</span>}
              </>
            }
            onPrev={() => onGo(RB_STEP.config)}
            onNext={() => onGo(RB_STEP.config)}
            next={
              <>
                <Plus size={16} />
                继续生成
              </>
            }
          />

      {/* 视频预览详情弹窗（点击「编辑视频」直接跳回上一步该组合的脚本详情抽屉） */}
      <ShotDetail
        open={!!previewTask}
        onClose={() => setPreviewTask(null)}
        label={previewTask ? taskNameOf(previewTask) : '视频预览'}
        heading="视频详情"
        title={previewTask ? taskNameOf(previewTask) : ''}
        meta={
          previewTask
            ? [
                videoModelLabel(previewTask.model),
                previewTask.res,
                `${previewTask.duration}s`,
                ...(previewTask.regenCount > 0 ? [`已重生成 ${previewTask.regenCount} 次`] : []),
              ]
            : undefined
        }
        media={
          previewTask?.src ? (
            <video
              key={previewTask.src}
              src={previewTask.src}
              poster={previewTask.cover}
              controls
              autoPlay
              playsInline
              className="size-full object-contain"
            />
          ) : (
            <MediaBlank size={48} />
          )
        }
        sections={previewSections}
        actions={
          previewTask && (
            <>
              <Btn
                v="secondary"
                onClick={() => previewTask.src && download(previewTask.src, taskNameOf(previewTask))}
              >
                <Download size={16} />
                下载
              </Btn>
              <Btn
                v="secondary"
                onClick={() => {
                  const target = previewTask
                  setPreviewTask(null)
                  openSingleSave(target)
                }}
              >
                <Save size={16} />
                保存
              </Btn>
              <Btn
                v="primary"
                onClick={() => {
                  const target = previewTask
                  setPreviewTask(null)
                  onEditTask(target)
                }}
              >
                <Pencil size={16} />
                编辑视频
              </Btn>
            </>
          )
        }
      />

      <SaveToLibraryModal item={savingItem} onClose={() => setSavingItem(null)} />

      <BatchSaveModal
        tasks={batchSaveTasks}
        onClose={() => setBatchSaveTasks(null)}
      />

      <ConfirmModal
        open={!!deletingIds?.length}
        onClose={() => setDeletingIds(null)}
        title={
          deletingIds && deletingIds.length > 1
            ? `确认批量删除已选的 ${deletingIds.length} 条视频吗？`
            : '确认删除该条视频吗？'
        }
        desc="删除后对应生成结果将从当前列表中移除，此操作无法撤销。"
        confirm="删除"
        onConfirm={confirmDelete}
      />
    </div>
  )
}

/* ================= 批量保存至素材库弹窗 ================= */

function BatchSaveModal({
  tasks,
  onClose,
}: {
  tasks: RBTask[] | null
  onClose: () => void
}) {
  const { items } = useAssets()
  const [targetFolder, setTargetFolder] = useState<string | null>(null)
  const [namingId, setNamingId] = useState<string | null>(null)
  const tree = useTreeOpen()

  useEffect(() => {
    if (tasks) setNamingId(null)
  }, [tasks])

  const list = tasks ?? []
  const folderPath = ['素材库', ...ancestors(items, targetFolder).map((a) => a.name)].join(' / ')

  const handleNewFolder = () => {
    const id = createFolder('material', targetFolder)
    if (targetFolder) tree.toggle(targetFolder, true)
    tree.toggle('material', true)
    setTargetFolder(id)
    setNamingId(id)
  }

  const handleConfirmSave = () => {
    if (!list.length) return
    addAssets(
      list.map((t) => {
        const dim = RES_SIZE[t.res] ?? RES_SIZE['720P']
        return {
          root: 'material' as const,
          parent: targetFolder,
          kind: 'video' as const,
          name: `${taskNameOf(t)} · ${comboTitleOf({ picks: t.picks })}`,
          src: t.cover,
          file: t.src,
          ...dim,
          duration: t.duration,
          format: 'MP4',
          desc: t.voiceSnap,
        }
      }),
    )
    toast.success(`已批量保存 ${list.length} 条视频至「${folderPath}」`)
    onClose()
  }

  return (
    <Modal open={!!tasks?.length} onClose={onClose} size="lg" label="批量保存至素材库">
      <TitleHead title={`批量保存至素材库（${list.length} 条视频）`} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <div className="flex gap-2 overflow-x-auto rounded-md bg-surface-2 p-2.5">
          {list.map((t) => (
            <div key={t.id} className="w-28 shrink-0">
              <div className="relative aspect-video overflow-hidden rounded-xs bg-surface-3">
                {t.cover ? (
                  <img src={t.cover} alt={taskNameOf(t)} className="size-full object-cover" />
                ) : (
                  <MediaBlank size={20} />
                )}
              </div>
              <div className="mt-1 truncate text-[11px] text-fg-2">{taskNameOf(t)}</div>
            </div>
          ))}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] text-fg-2">
              保存位置 <span className="text-danger">*</span>
            </span>
            <Btn v="ghost" s="sm" onClick={handleNewFolder} disabled={!!namingId}>
              <WxNewFolder size={16} />
              新建文件夹
            </Btn>
          </div>
          <div className="h-[220px] overflow-y-auto rounded-md bg-surface-2 p-1.5">
            <MaterialTree
              items={items}
              folder={targetFolder}
              open={tree.open}
              q=""
              onGo={(id) => !namingId && setTargetFolder(id)}
              onToggle={tree.toggle}
              nameOf={(f) =>
                f.id === namingId ? (
                  <InlineName
                    value={f.name}
                    onDone={(v) => {
                      if (v && v !== f.name) rename(f.id, v)
                      setNamingId(null)
                    }}
                    className="w-full rounded-xs bg-surface px-1.5 py-0.5 text-[13px] outline-none ring-1 ring-accent"
                  />
                ) : undefined
              }
            />
          </div>
          <p className="mt-2 truncate text-[12px] text-fg-3">
            将保存至：<span className="text-fg-2">{folderPath}</span>
          </p>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!list.length || !!namingId} onClick={handleConfirmSave}>
          保存全部
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/* ================= 批次分组与任务缩略图（与批量复刻 Results 保持一致） ================= */

function BatchGroup({
  at,
  count,
  picked,
  open,
  onToggle,
  children,
}: {
  at: number
  count: number
  picked: number
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  const id = useId()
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
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          className="flex shrink-0 items-center gap-1 rounded-xs py-0.5 pr-1 pl-1.5 text-[12px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {open ? (
            '收起'
          ) : (
            <span>
              展开 <span className="num">{count}</span> 个任务
            </span>
          )}
          <ChevronDown
            size={16}
            className={`transition-transform duration-300 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>
      <div
        id={id}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-ui8)] ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div inert={!open} className={`min-h-0 ${open && settled ? 'overflow-visible' : 'overflow-hidden'}`}>
          <div className="pt-4">{children}</div>
        </div>
      </div>
    </section>
  )
}

function TaskMedia({
  task,
  name,
  checked,
  selecting,
  onToggleSelect,
  queueIndex,
  onRetry,
  onEdit,
  onCancel,
}: {
  task: RBTask
  name: string
  checked: boolean
  selecting: boolean
  onToggleSelect: () => void
  queueIndex: number
  onRetry: () => void
  onEdit: () => void
  onCancel: () => void
}) {
  const handleRetry = (e: MouseEvent) => {
    e.stopPropagation()
    onRetry()
  }
  const handleEdit = (e: MouseEvent) => {
    e.stopPropagation()
    onEdit()
  }

  const showCheck = checked || selecting
  const showStatusTag = task.status !== 'done'
  const showRegenTag = task.status === 'done' && task.regenCount > 0
  const topOverlay = (
    <>
      {/* 素材库同款左上角批量选择框：28×28 圆角 4 surface-2 底衬 + Box 复选框 + 300ms 线性滑入 */}
      <span
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          if (!(e.target as HTMLElement).closest('button')) onToggleSelect()
        }}
        className={`absolute top-2.5 left-2.5 z-10 grid size-7 cursor-pointer place-items-center rounded-xs bg-surface-2 shadow-[var(--shadow-1)] ${revealCheck(showCheck)}`}
      >
        <Box on={checked} onClick={onToggleSelect} />
      </span>

      {/* 未完成状态标签（生成后的已完成卡片不显示「已完成」标签）：悬浮或选中出现复选框时平滑右移避让 */}
      {(showStatusTag || showRegenTag) && (
        <span
          className={`pointer-events-none absolute top-2.5 left-2.5 z-[1] flex items-center gap-1 transition-transform duration-300 ease-[var(--ease-ui8)] ${
            showCheck ? 'translate-x-8' : 'group-hover/c:translate-x-8'
          }`}
        >
          {showStatusTag && (
            <span className="flex rounded-xs bg-surface shadow-[var(--shadow-1)]">
              <Tag tone={RB_STATUS_TONE[task.status]}>{RB_STATUS_NAME[task.status]}</Tag>
            </span>
          )}
          {showRegenTag && (
            <span className="flex rounded-xs bg-surface shadow-[var(--shadow-1)]">
              <Tag tone="accent">已重生成</Tag>
            </span>
          )}
        </span>
      )}
    </>
  )

  if (task.status === 'done') {
    return (
      <div className="relative size-full">
        {topOverlay}
        {task.cover && (
          <img src={task.cover} alt={name} loading="lazy" draggable={false} className="size-full object-cover" />
        )}
        <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover/c:opacity-100">
          <span className="grid size-10 place-items-center rounded-full bg-[var(--glass)] text-fg">
            <Play size={16} variant="solid" />
          </span>
        </span>
        <span className="num absolute right-2 bottom-2 rounded-xs bg-[var(--glass)] px-1.5 text-[11px] leading-[18px] text-fg">
          {fmtSec(task.duration)}
        </span>
      </div>
    )
  }

  if (task.status === 'running') {
    return (
      <div className="relative grid size-full content-center justify-items-center gap-2 bg-surface-2">
        {topOverlay}
        <ProgressRing value={task.progress} size={56} />
        <span className="text-[12px] text-fg-3">
          {task.regenCount > 0 ? 'AI 正在按新配置重新生成视频' : 'AI 正在合成逆向视频'}
        </span>
      </div>
    )
  }

  if (task.status === 'failed') {
    return (
      <div className="relative grid size-full content-center justify-items-center gap-2 bg-surface-2 px-4 text-center">
        {topOverlay}
        <CircleAlert size={24} className="text-danger" />
        <span className="line-clamp-2 text-[12px] text-fg-2">{task.error}</span>
        <div className="flex items-center gap-2">
          <Btn v="secondary" s="sm" onClick={handleRetry}>
            <RefreshCw size={16} />
            重试
          </Btn>
          <Btn v="secondary" s="sm" onClick={handleEdit}>
            <Pencil size={16} />
            编辑视频
          </Btn>
        </div>
      </div>
    )
  }

  return (
    <div className="relative grid size-full content-center justify-items-center gap-2 bg-surface-2">
      {topOverlay}
      <Hourglass size={24} className="text-fg-3" />
      <span className="text-[12px] text-fg-3">
        {queueIndex > 0 ? `排队中，前方 ${queueIndex} 个任务` : '即将开始生成'}
      </span>
      <Btn
        v="secondary"
        s="sm"
        onClick={(e) => {
          e.stopPropagation()
          onCancel()
        }}
      >
        <X size={16} />
        取消任务
      </Btn>
    </div>
  )
}
