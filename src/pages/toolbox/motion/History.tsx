import { Fragment, type RefObject } from 'react'
import { ChevronUp, Clapperboard, CreditBtn, Download, Field, Loader2, RotateCcw, Tag, Wand2, WxDelete, WxMotionRef, WxSave, X, toast } from '@/aurora-kit'
import { ClipCard, OpsEditor, SectionTitle, type ClipOps } from '@/pages/smart-create/element/ActEditor'
import { type Sources } from '@/pages/smart-create/element/ElementPanel'
import { fmtStamp } from '@/pages/smart-create/element/workshopData'
import { BeanCost, HistoryPanel, Op, td, type Col } from '../hd/History'
import { Thumb } from '../hd/parts'
import { dur, sizeText, timeText, type Clip } from '../hd/store'
import { REPLICATE_COST, patchReplicate, removeReplicateClip, removeTask, retry, runReplicate, toggleReplicateSelect, type ReplicateClip, type Task } from './store'

const COLS: Col[] = [
  ['任务时间', 136],
  ['原片', undefined],
  ['动作参考', undefined],
  ['状态', 136],
  ['消耗影豆', 100],
  ['操作', 316],
]

type Props = {
  ref: RefObject<HTMLElement | null>
  tasks: Task[]
  height?: number | 'auto'
  fresh?: Set<string>
  open: boolean
  closing?: boolean
  onSettled?: () => void
  onExpand: () => void
  onCollapse: () => void
  expandedId: string | null
  onToggleReplicate: (id: string) => void
  sources: Sources
  onPreview: (clip: Clip) => void
  onDownload: (t: Task) => void
  onSave: (t: Task) => void
  onSaveRepClip: (t: Task, c: ReplicateClip) => void
  onDelete: (t: Task) => void
}

/** 提取动作历史任务列表：折叠 / 展开 / 分页交互同一键高清（HistoryPanel） */
export function History({ expandedId, onToggleReplicate, sources, onPreview, onDownload, onSave, onSaveRepClip, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      label="历史任务列表"
      cols={COLS}
      empty="暂无动作提取记录，上传视频开始第一次提取"
      emptyIcon={<WxMotionRef size={28} />}
      row={(t, flash) => (
        <Row
          key={t.id}
          t={t}
          flash={flash}
          expanded={expandedId === t.id && t.status === 'done'}
          sources={sources}
          onPreviewSrc={() => onPreview(t.src)}
          onPreviewMotion={() => onPreview(t.motion)}
          onPreviewClip={onPreview}
          onDownload={() => onDownload(t)}
          onSave={() => onSave(t)}
          onSaveRepClip={(c) => onSaveRepClip(t, c)}
          onToggleReplicate={() => onToggleReplicate(t.id)}
          onDelete={() => onDelete(t)}
        />
      )}
    />
  )
}

function Row({
  t,
  flash,
  expanded,
  sources,
  onPreviewSrc,
  onPreviewMotion,
  onPreviewClip,
  onDownload,
  onSave,
  onSaveRepClip,
  onToggleReplicate,
  onDelete,
}: {
  t: Task
  flash: boolean
  expanded: boolean
  sources: Sources
  onPreviewSrc: () => void
  onPreviewMotion: () => void
  onPreviewClip: (clip: Clip) => void
  onDownload: () => void
  onSave: () => void
  onSaveRepClip: (c: ReplicateClip) => void
  onToggleReplicate: () => void
  onDelete: () => void
}) {
  const at = timeText(t.at)
  const done = t.status === 'done'
  const cancel = () => (removeTask(t.id), toast.info(`已取消「${t.src.name}」的动作提取任务`))
  return (
    <Fragment>
      <tr className={`group/r ${flash ? 'hd-flash' : ''}`}>
        <td className={`${td} ${expanded ? '!bg-surface-2' : ''}`}>
          <div className="num text-fg">{at.date}</div>
          <div className="num mt-1 text-[12px] text-fg-3">{at.time}</div>
        </td>
        <td className={`${td} ${expanded ? '!bg-surface-2' : ''}`}>
          <div className="flex min-w-0 items-center gap-3">
            <Thumb clip={t.src} onPlay={onPreviewSrc} />
            <div className="min-w-0">
              <div className="truncate font-semibold text-fg" title={t.src.name}>
                {t.src.name}
              </div>
              <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
                {dur(t.src.duration)} · {sizeText(t.src.sizeMB)}
              </div>
            </div>
          </div>
        </td>
        <td className={`${td} ${expanded ? '!bg-surface-2' : ''}`}>
          <div className="flex min-w-0 items-center gap-3">
            <Thumb clip={t.motion} onPlay={done ? onPreviewMotion : undefined} />
            <div className="min-w-0">
              <div className="truncate font-semibold text-fg" title={t.motion.name}>
                {t.motion.name}
              </div>
              <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
                {done ? `${dur(t.motion.duration)} · ${sizeText(t.motion.sizeMB)}` : t.status === 'failed' ? '提取未完成' : '动作提取中…'}
              </div>
            </div>
          </div>
        </td>
        <td className={`${td} ${expanded ? '!bg-surface-2' : ''}`}>
          <StatusCell t={t} />
        </td>
        <td className={`${td} ${expanded ? '!bg-surface-2' : ''}`}>
          <BeanCost n={t.cost} />
        </td>
        <td className={`${td} ${expanded ? '!bg-surface-2' : ''}`}>
          <div className="flex items-center justify-end gap-1">
            {done ? (
              <>
                <Op
                  icon={expanded ? <ChevronUp size={14} /> : <Clapperboard size={14} />}
                  label={expanded ? '收起' : '动作复刻'}
                  disabled={false}
                  onClick={onToggleReplicate}
                />
                <Op icon={<Download size={14} />} label="下载" disabled={false} onClick={onDownload} />
                <Op icon={<WxSave size={14} />} label="保存" disabled={false} onClick={onSave} />
                <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
              </>
            ) : t.status === 'failed' ? (
              <>
                <Op icon={<RotateCcw size={14} />} label="重试" disabled={false} onClick={() => (retry(t.id), toast.success(`「${t.src.name}」已重新加入提取队列`))} />
                <Op icon={<X size={14} />} label="取消" disabled={false} onClick={cancel} />
              </>
            ) : (
              <Op icon={<X size={14} />} label="取消" disabled={false} onClick={cancel} />
            )}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={6} className="bg-surface-2/65 p-0">
            <ReplicateChildRow t={t} sources={sources} onPreviewClip={onPreviewClip} onSaveRepClip={onSaveRepClip} />
          </td>
        </tr>
      )}
    </Fragment>
  )
}

/**
 * 展开的子级内容区（动作复刻）：
 * - 左侧操作区：元素操作（复用元素工坊 OpsEditor）→ 提示词 → 动作复刻按钮；
 * - 右侧结果区：视频卡片列表（复用万象智作 ClipCard，支持再次点击取消选择、点击选择回填左侧设置，默认不自动选择，超出换行纵向滚动）；
 * - 宽度占比：右侧结果区 min-w-[500px] max-w-[820px]（p-4 内边距下内容区最大 788px = 5 × 148 + 4 × 12，左侧边栏收起时恰好一行 5 张，随页面变窄最少一行 3 张）。
 */
function ReplicateChildRow({
  t,
  sources,
  onPreviewClip,
  onSaveRepClip,
}: {
  t: Task
  sources: Sources
  onPreviewClip: (clip: Clip) => void
  onSaveRepClip: (c: ReplicateClip) => void
}) {
  const { rep } = t
  const findClip = (id: string) => rep.clips.find((c) => c.id === id)
  const clipOps: ClipOps = {
    select: (id) => {
      const was = rep.selected === id
      toggleReplicateSelect(t.id, id)
      if (!was) {
        const c = findClip(id)
        if (c) toast.info(`已应用「${c.label}」的元素操作与提示词设置`)
      }
    },
    preview: (id) => {
      const c = findClip(id)
      if (!c) return
      onPreviewClip({
        id: c.id,
        name: `${t.src.name.replace(/\.[^.]+$/, '')} · ${c.label}.mp4`,
        file: c.src,
        poster: c.cover,
        w: 720,
        h: 1280,
        duration: c.duration,
        fps: 30,
        sizeMB: +(c.duration * 0.45).toFixed(1),
      })
    },
    download: (id) => {
      const c = findClip(id)
      if (!c) return
      const a = Object.assign(document.createElement('a'), { href: c.src, download: `${t.src.name.replace(/\.[^.]+$/, '')}_${c.label}.mp4` })
      a.click()
      toast.success(`开始下载「${c.label}」`)
    },
    save: (id) => {
      const c = findClip(id)
      if (c) onSaveRepClip(c)
    },
    remove: (id) => {
      removeReplicateClip(t.id, id)
      toast.success('已删除该复刻视频')
    },
  }

  return (
    <div className="anim-fade-down flex items-stretch gap-4 px-6 py-5">
      {/* 左侧操作区：元素操作 → 提示词 → 动作复刻按钮 */}
      <div className="flex min-w-[360px] flex-1 flex-col gap-5 rounded-md bg-surface p-4 shadow-[var(--shadow-1)]">
        <OpsEditor ops={rep.ops} onChange={(ops) => patchReplicate(t.id, { ops })} sources={sources} />
        <div>
          <div className="mb-3">
            <SectionTitle icon={Wand2} title="提示词" />
          </div>
          <Field
            kind="textarea"
            rows={3}
            className="[&>label]:hidden"
            value={rep.prompt}
            onChange={(prompt) => patchReplicate(t.id, { prompt })}
            placeholder="作为生成视频时的整体提示，如保持构图，替换背景"
            max={300}
          />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <span className="truncate text-[12px] text-fg-3">根据当前动作参考、元素操作与提示词生成复刻视频</span>
          <CreditBtn
            label={
              rep.generating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  生成中...
                </>
              ) : (
                '动作复刻'
              )
            }
            cost={REPLICATE_COST}
            disabled={rep.generating}
            onClick={() => runReplicate(t.id)}
          />
        </div>
      </div>

      {/* 右侧结果区：左侧边栏收起时恰好一行 5 张卡片（5×148 + 4×12 = 788px，含内边距与滚动条预留共 836px），随页面变窄最少一行 3 张，超出换行纵向滚动 */}
      <div className="flex max-w-[836px] min-w-[512px] flex-[2] flex-col rounded-md bg-surface p-4 shadow-[var(--shadow-1)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <SectionTitle icon={Clapperboard} title="复刻结果">
            <span className="ml-1 truncate text-[12px] text-fg-3">
              {rep.generating ? '正在生成新的复刻视频...' : '点击卡片「选择」可回填生成时的左侧设置，再次点击取消选择'}
            </span>
          </SectionTitle>
          {rep.clips.length > 0 && (
            <span className="num shrink-0 text-[12px] text-fg-3">共 {rep.clips.length} 条</span>
          )}
        </div>
        {rep.clips.length > 0 || rep.generating ? (
          <div className="scroll-hover -m-1 max-h-[440px] min-h-[240px] flex-1 overflow-x-hidden overflow-y-auto p-1">
            <div className="flex flex-wrap content-start items-start gap-3">
              {rep.clips.map((c) => (
                <ClipCard
                  key={c.id}
                  id={c.id}
                  title={fmtStamp(c.createdAt)}
                  sub={c.label}
                  cover={c.cover}
                  on={rep.selected === c.id}
                  ops={clipOps}
                  removable
                />
              ))}
              {rep.generating && (
                <div className="w-[148px] shrink-0" role="status" aria-label="视频生成中">
                  <div className="skeleton flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md text-[12px] text-fg-3">
                    <Loader2 size={16} className="animate-spin" />
                    复刻 {rep.clips.length + 1}
                  </div>
                  <div className="skeleton mt-2 h-3.5 w-24 rounded-xs" />
                  <div className="skeleton mt-1.5 h-3 w-16 rounded-xs" />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid min-h-[240px] flex-1 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">
            暂无复刻结果，在左侧配置元素操作与提示词后点击「动作复刻」生成
          </div>
        )}
      </div>
    </div>
  )
}

/** 状态列：处理中（含排队与进度）/ 已完成 / 失败（悬浮显示原因） */
function StatusCell({ t }: { t: Task }) {
  const [tone, label] = {
    queued: ['accent', '处理中 · 排队'] as const,
    running: ['accent', `处理中 ${Math.floor(t.progress)}%`] as const,
    done: ['success', '已完成'] as const,
    failed: ['danger', '失败'] as const,
  }[t.status]
  return (
    <span title={t.status === 'failed' ? t.error : undefined}>
      <Tag tone={tone}>{label}</Tag>
    </span>
  )
}
