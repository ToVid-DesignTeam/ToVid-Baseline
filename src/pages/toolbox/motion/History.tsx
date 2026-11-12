import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { ArrowUp, CheckIcon, ChevronUp, Monitor, Clapperboard, WxBean, Download, FolderOpen, Loader2, Plus, RotateCcw, Tag, UploadIcon, WxDelete, WxDigitalHuman, WxMotionRef, WxSave, X, toast, type LucideIcon } from '@/aurora-kit'
import { ClipCard, SectionTitle, type ClipOps } from '@/pages/smart-create/element/ActEditor'
import { CostRow, ModelCard, type ModelOpt } from '@/pages/smart-create/element/Picker'
import { type Sources } from '@/pages/smart-create/element/ElementPanel'
import { fmtStamp, oid } from '@/pages/smart-create/element/workshopData'
import { HistoryPanel, Op, td, type Col } from '../hd/History'
import { Thumb } from '../hd/parts'
import { dur, sizeText, timeText, type Clip } from '../hd/store'
import { REP_MODELS, applyReplicateClip, patchReplicate, removeReplicateClip, removeTask, retry, runReplicate, type RefItem, type ReplicateClip, type Task } from './store'

const COLS: Col[] = [
  ['任务时间', 136],
  ['原片', undefined],
  ['深度视频', undefined],
  ['状态', 136],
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
          <div className="flex items-center justify-end gap-1">
            {done ? (
              <>
                <Op
                  icon={expanded ? <ChevronUp size={14} /> : <Clapperboard size={14} />}
                  label={expanded ? '收起' : '视频重绘'}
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
      <ChildCollapse open={expanded}>
        <ReplicateChildRow t={t} sources={sources} onPreviewClip={onPreviewClip} onSaveRepClip={onSaveRepClip} />
      </ChildCollapse>
    </Fragment>
  )
}

/** 子级内容区高度动画：展开 300ms、收起 250ms，均为线性；收起动画结束后再卸载 */
const OPEN_MS = 300
const CLOSE_MS = 250
function ChildCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(open)
  const [settled, setSettled] = useState(open) // 展开动画结束后取消裁切，弹出菜单可超出子级区
  useEffect(() => {
    setSettled(false)
    if (open) {
      const t = window.setTimeout(() => setSettled(true), OPEN_MS)
      return () => clearTimeout(t)
    }
  }, [open])
  useEffect(() => {
    if (open) {
      setMounted(true)
      // 先以 0 高度挂载，下一帧再展开，保证展开过程有动画
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const id = window.setTimeout(() => setMounted(false), CLOSE_MS)
    return () => clearTimeout(id)
  }, [open])
  if (!mounted) return null
  return (
    <tr>
      <td colSpan={5} className="bg-surface-2/65 p-0">
        <div className="grid ease-linear" style={{ gridTemplateRows: shown ? '1fr' : '0fr', transition: `grid-template-rows ${shown ? OPEN_MS : CLOSE_MS}ms linear` }}>
          <div className={`min-h-0 ${settled && shown ? 'overflow-visible' : 'overflow-hidden'}`}>{children}</div>
        </div>
      </td>
    </tr>
  )
}

/**
 * 展开的子级内容区（动作复刻）：
 * - 左侧操作区：同万象画布 AI 对话框（顶部添加参考 + 参考缩略图，下方支持 @ 引用参考的提示词输入）+ 下方与对话框等宽的动作复刻按钮；
 * - 右侧结果区：固定为一行四列（4 × 148 + 3 × 12 = 628px），点击卡片「选择」将参考与提示词填充到左侧后卡片立即恢复默认状态。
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
  const [model, setModel] = useState(REP_MODELS[0])
  const [res, setRes] = useState(REP_RES[1])
  const findClip = (id: string) => rep.clips.find((c) => c.id === id)
  const clipOps: ClipOps = {
    select: (id) => {
      const c = findClip(id)
      if (!c) return
      applyReplicateClip(t.id, id)
      toast.info(`已将「${c.label}」的参考与提示词填充至左侧`)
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
      void saveVideo(c.src, `${t.src.name.replace(/\.[^.]+$/, '')}_${c.label}.mp4`)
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
      {/* 左侧操作区：万象画布同款 AI 对话框（顶部参考 · 中间提示词 · 底栏模型 / 分辨率 / 生成） */}
      <div className="flex min-w-[320px] flex-1 flex-col gap-3">
        <CanvasPromptBox
          refs={rep.refs}
          prompt={rep.prompt}
          sources={sources}
          running={rep.generating}
          onChangeRefs={(refs) => patchReplicate(t.id, { refs })}
          onChangePrompt={(prompt) => patchReplicate(t.id, { prompt })}
          model={model}
          res={res}
          onModel={setModel}
          onRes={setRes}
          duration={t.motion.duration}
          onGenerate={() => runReplicate(t.id, model)}
        />
      </div>

      {/* 右侧结果区：固定为一行四列（4 × 148 + 3 × 12 = 628px，加内边距与滚动条预留共 672px） */}
      <div className="flex w-[672px] shrink-0 flex-col rounded-md bg-surface p-4 shadow-[var(--shadow-1)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <SectionTitle icon={Clapperboard} title="复刻结果">
            <span className="ml-1 truncate text-[12px] text-fg-3">
              {rep.generating ? '正在生成新的复刻视频...' : '点击卡片「选择」可将参考与提示词填充至左侧'}
            </span>
          </SectionTitle>
          {rep.clips.length > 0 && (
            <span className="num shrink-0 text-[12px] text-fg-3">共 {rep.clips.length} 条</span>
          )}
        </div>
        {rep.clips.length > 0 || rep.generating ? (
          <div className="scroll-hover -m-1 max-h-[440px] min-h-[240px] flex-1 overflow-x-hidden overflow-y-auto p-1">
            <div className="grid grid-cols-4 content-start items-start gap-3">
              {rep.clips.map((c) => (
                <ClipCard
                  key={c.id}
                  id={c.id}
                  title={fmtStamp(c.createdAt)}
                  sub={c.model}
                  cover={c.cover}
                  on={false}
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
            暂无复刻结果，在左侧添加参考与提示词后点击「动作复刻」生成
          </div>
        )}
      </div>
    </div>
  )
}

/* ================= 万象画布同款 AI 对话框（顶部参考 + 下方 @ 引用提示词） ================= */

const THUMB = 'size-12 shrink-0 rounded-sm'
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const reEsc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function chipHtml(r: RefItem) {
  const lead = `<img src="${esc(r.thumb)}" alt="" class="size-4 rounded-xs object-cover" />`
  return `<span contenteditable="false" data-ref="${esc(r.name)}" class="mx-0.5 inline-flex h-[22px] max-w-[220px] items-center gap-1 rounded-xs bg-accent-soft py-0 pr-1.5 pl-[3px] align-middle text-[14px] leading-none font-medium text-accent select-none -translate-y-px">${lead}<span class="truncate">${esc(r.name)}</span></span>`
}

function toHtml(text: string, refs: RefItem[]) {
  const names = [...refs].sort((a, b) => b.name.length - a.name.length)
  if (!names.length) return esc(text)
  const by = new Map(names.map((u) => [u.name, u]))
  const re = new RegExp(`@(${names.map((u) => reEsc(u.name)).join('|')})`, 'g')
  let out = ''
  let i = 0
  for (const m of text.matchAll(re)) {
    out += esc(text.slice(i, m.index)) + chipHtml(by.get(m[1])!)
    i = m.index! + m[0].length
  }
  return out + esc(text.slice(i))
}

function toText(el: Node): string {
  let t = ''
  el.childNodes.forEach((c) => {
    if (c.nodeType === 3) t += (c.textContent ?? '').replace(/\u00a0/g, ' ')
    else if (c instanceof HTMLElement) {
      if (c.dataset.ref !== undefined) t += `@${c.dataset.ref}`
      else if (c.tagName === 'BR') t += '\n'
      else t += (c.tagName === 'DIV' && t && !t.endsWith('\n') ? '\n' : '') + toText(c)
    }
  })
  return t
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close()
    window.addEventListener('mousedown', off)
    return () => window.removeEventListener('mousedown', off)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}

const Pop = ({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) => (
  <div className={`anim-fade-up absolute z-30 w-48 rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)] ${className}`} style={style}>
    {children}
  </div>
)
const PopTitle = ({ children }: { children: ReactNode }) => <div className="px-2.5 pt-1 pb-1.5 text-[11px] text-fg-3">{children}</div>

function RefThumb({ r, onInsert, onRemove }: { r: RefItem; onInsert: () => void; onRemove: () => void }) {
  return (
    <div className={`group/r relative ${THUMB}`}>
      <button type="button" onClick={onInsert} aria-label={`插入 @${r.name}`} className={`grid ${THUMB} place-items-center overflow-hidden bg-surface-2 ring-accent transition-shadow hover:ring-1`}>
        <img src={r.thumb} alt="" className="size-full object-cover" />
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 max-w-40 -translate-x-1/2 translate-y-1 truncate rounded-xs bg-surface-3 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] duration-150 group-hover/r:translate-y-0 group-hover/r:opacity-100">
        {r.name}
      </span>
      <button type="button" onClick={onRemove} aria-label={`移除参考 ${r.name}`} title="移除参考" className="absolute -top-1.5 -right-1.5 z-10 grid size-5 place-items-center rounded-full bg-surface-3 text-fg-2 opacity-0 shadow-[var(--shadow-md)] transition-[opacity,color] duration-150 group-hover/r:opacity-100 hover:text-fg focus-visible:opacity-100">
        <X size={12} />
      </button>
    </div>
  )
}

type MentionApi = { insert: (r: RefItem, dropAt: boolean) => void; focus: () => void; dropAt: () => void }

function MentionInput({
  value,
  refs,
  onChange,
  onMention,
  onKey,
  apiRef,
  placeholder,
}: {
  value: string
  refs: RefItem[]
  onChange: (v: string) => void
  onMention: (at: { x: number; y: number } | null) => void
  onKey: (e: ReactKeyboardEvent) => void
  apiRef: RefObject<MentionApi | null>
  placeholder: string
}) {
  const el = useRef<HTMLDivElement>(null)
  const last = useRef<Range | null>(null)
  const sig = refs.map((u) => `${u.id}:${u.name}:${u.thumb}`).join('|')
  useLayoutEffect(() => {
    const d = el.current!
    if (toText(d) !== value || d.dataset.sig !== sig) {
      d.innerHTML = toHtml(value, refs)
      d.dataset.sig = sig
    }
  })
  const save = () => {
    const s = getSelection()
    if (s?.rangeCount && el.current?.contains(s.anchorNode)) last.current = s.getRangeAt(0).cloneRange()
  }
  const emit = () => {
    const d = el.current!
    let t = toText(d)
    if (t.length > 500) t = t.slice(0, 500)
    d.dataset.sig = sig
    onChange(t)
    save()
  }
  const range = () => {
    const d = el.current!
    let r = last.current
    if (!r || !d.contains(r.startContainer)) {
      r = document.createRange()
      r.selectNodeContents(d)
      r.collapse(false)
    }
    return r
  }
  const place = (r: Range) => {
    const s = getSelection()!
    s.removeAllRanges()
    s.addRange(r)
    last.current = r.cloneRange()
  }
  const removeAt = (r: Range) => {
    const c = r.startContainer
    if (c.nodeType === 3 && r.startOffset > 0 && c.textContent![r.startOffset - 1] === '@') {
      ;(c as Text).deleteData(r.startOffset - 1, 1)
      r.setStart(c, r.startOffset - 1)
      r.collapse(true)
    }
  }
  const insertNodes = (nodes: Node[]) => {
    const r = range()
    r.deleteContents()
    nodes.forEach((n) => (r.insertNode(n), r.setStartAfter(n), r.collapse(true)))
    place(r)
  }
  apiRef.current = {
    focus: () => (el.current!.focus(), place(range())),
    dropAt: () => {
      const r = range()
      removeAt(r)
      place(r)
      emit()
    },
    insert: (u, drop) => {
      el.current!.focus()
      const r = range()
      if (drop) removeAt(r)
      place(r)
      const tpl = document.createElement('template')
      tpl.innerHTML = chipHtml(u)
      insertNodes([tpl.content.firstChild!, document.createTextNode(' ')])
      emit()
    },
  }
  const lh = 28
  return (
    <div className="relative flex-1">
      {!value && (
        <div className="pointer-events-none absolute inset-x-0 top-1 text-[14px] text-fg-3" style={{ lineHeight: `${lh}px` }}>
          {placeholder}
        </div>
      )}
      <div
        ref={el}
        role="textbox"
        aria-multiline="true"
        aria-label="提示词"
        contentEditable
        suppressContentEditableWarning
        onInput={() => {
          emit()
          const s = getSelection()
          const n = s?.anchorNode
          const hit = !!n && n.nodeType === 3 && (n.textContent ?? '').slice(0, s!.anchorOffset).endsWith('@')
          if (!hit) return onMention(null)
          const box = el.current!.parentElement!.getBoundingClientRect()
          const c = s!.getRangeAt(0).getClientRects()[0] ?? s!.getRangeAt(0).getBoundingClientRect()
          onMention({ x: c.left - box.left, y: c.bottom - box.top })
        }}
        onKeyUp={save}
        onMouseUp={save}
        onBlur={() => (save(), setTimeout(() => onMention(null), 150))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
            e.preventDefault()
            insertNodes([document.createTextNode('\n')])
            emit()
          }
          onKey(e)
        }}
        onPaste={(e) => {
          e.preventDefault()
          insertNodes([document.createTextNode(e.clipboardData.getData('text/plain'))])
          emit()
        }}
        className="scroll-hover block w-full overflow-y-auto py-1 text-[14px] break-words whitespace-pre-wrap text-fg outline-none"
        style={{ lineHeight: `${lh}px`, minHeight: 6 * lh + 8, maxHeight: 8 * lh + 8 }}
      />
    </div>
  )
}

function RefSourceItems({ sources, onAdd, done }: { sources: Sources; onAdd: (r: RefItem) => void; done: () => void }) {
  const pick = (m: { name: string; thumb?: string }) => {
    if (!m.thumb) return
    onAdd({ id: oid('ref'), name: m.name, thumb: m.thumb })
  }
  const items: [LucideIcon, string, () => void][] = [
    [UploadIcon, '本地上传', () => sources.uploadImage(pick)],
    [FolderOpen, '素材库选择', () => sources.pickImage(pick)],
    [WxDigitalHuman, '选择数字人', () => sources.pickHuman(pick)],
  ]
  return (
    <>
      {items.map(([I, label, f]) => (
        <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => (done(), f())} className="flex w-full items-center gap-2 rounded-xs px-2.5 py-1.5 text-left text-[12.5px] font-medium text-fg transition-colors hover:bg-surface-2">
          <I size={14} className="shrink-0 text-fg-2" />
          <span className="flex-1">{label}</span>
        </button>
      ))}
    </>
  )
}

function CanvasPromptBox({
  refs,
  prompt,
  sources,
  running,
  onChangeRefs,
  onChangePrompt,
  onGenerate,
  model,
  res,
  onModel,
  onRes,
  duration,
}: {
  /** 生成视频时长（秒，同原视频时长），本次消耗 = 时长 × 每秒消耗 */
  duration: number
  model: string
  res: string
  onModel: (v: string) => void
  onRes: (v: string) => void
  refs: RefItem[]
  prompt: string
  sources: Sources
  running: boolean
  onChangeRefs: (refs: RefItem[]) => void
  onChangePrompt: (prompt: string) => void
  onGenerate: () => void
}) {
  // 本次消耗：生成视频时长 × 所选模型与分辨率的每秒消耗（向上取整）
  const total = Math.ceil(duration * repCost(model, res))
  const api = useRef<MentionApi | null>(null)
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const mention = !!at
  const setMention = (v: boolean) => !v && setAt(null)
  const [add, setAdd] = useState(false)
  const addRef = useOutside(add, () => setAdd(false))

  const addRefItem = (item: RefItem) => {
    const exists = refs.find((x) => x.name === item.name)
    const target = exists ?? item
    if (!exists) onChangeRefs([...refs, item])
    if (mention) setTimeout(() => api.current?.insert(target, true), 0)
    setMention(false)
  }

  const insert = (r: RefItem) => {
    api.current?.insert(r, mention)
    setMention(false)
  }

  const dropAt = () => {
    api.current?.dropAt()
    setMention(false)
  }

  return (
    <div className="flex flex-1 flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-4 shadow-[var(--shadow-lg)]">
      {/* 顶部：添加参考 + 参考素材缩略图 */}
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 pt-1 pr-1.5">
          <div ref={addRef} className="relative">
            <button
              type="button"
              onClick={() => setAdd(!add)}
              aria-label="添加参考"
              aria-expanded={add}
              title="添加参考"
              className={`grid ${THUMB} place-items-center transition-colors ${add ? 'bg-accent text-white' : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'}`}
            >
              <Plus size={18} />
            </button>
            {add && (
              <Pop className="top-full left-0 mt-1">
                <PopTitle>添加参考</PopTitle>
                <RefSourceItems sources={sources} onAdd={addRefItem} done={() => setAdd(false)} />
              </Pop>
            )}
          </div>
          {refs.map((r) => (
            <RefThumb key={r.id} r={r} onInsert={() => insert(r)} onRemove={() => onChangeRefs(refs.filter((x) => x.id !== r.id))} />
          ))}
        </div>
      </div>

      {/* 下方：提示词输入区（支持 @ 引用参考） */}
      <div className="relative flex flex-1 flex-col">
        <MentionInput
          apiRef={api}
          value={prompt}
          refs={refs}
          placeholder="描述你想要生成的内容，输入 @ 引用参考内容"
          onChange={onChangePrompt}
          onMention={setAt}
          onKey={(e) => {
            if (e.key === 'Escape' && mention) (e.stopPropagation(), setMention(false))
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !running) onGenerate()
          }}
        />
        {mention && (
          <Pop className="mt-1 w-56" style={{ top: at!.y, left: Math.max(0, at!.x - 8) }}>
            {refs.length > 0 && (
              <>
                <PopTitle>引用参考</PopTitle>
                {refs.map((r) => (
                  <button key={r.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(r)} className="flex w-full items-center gap-2 rounded-xs px-2.5 py-1.5 text-left text-[12.5px] font-medium text-fg transition-colors hover:bg-surface-2">
                    <img src={r.thumb} alt="" className="size-4 shrink-0 rounded-xs object-cover" />
                    <span className="truncate">{r.name}</span>
                  </button>
                ))}
                <div className="mx-1.5 my-1 h-px bg-line-2" />
              </>
            )}
            <PopTitle>添加参考</PopTitle>
            <RefSourceItems sources={sources} onAdd={addRefItem} done={dropAt} />
          </Pop>
        )}
      </div>

      {/* 底栏：选择模型 · 视频分辨率 | 影豆消耗 · 生成（同万象画布 AI 对话框） */}
      <div className="flex items-center gap-0.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5">
          {/* 选择模型：同元素工坊选择模型下拉（含每秒影豆费用标签） */}
          <div className="shrink-0">
            <ModelCard chip flip maxRows={5.5} models={REP_MODEL_OPTS} value={modelId(model)} onChange={(m) => onModel(m.name)} footer={<CostRow price={repCost(model, res)} />} />
          </div>
          <Chip icon={<Monitor size={15} className="text-fg-3" />} label="视频分辨率" value={res} options={REP_RES} onChange={onRes} footer={<CostRow price={repCost(model, res)} />} />
        </div>
        <span className="num ml-2 flex shrink-0 items-center gap-1 text-[12px] font-medium text-fg-2" title={`本次消耗 ${total} 影豆（${duration} 秒 × ${repCost(model, res)}/秒）`}>
          <WxBean size={16} />
          {total}
        </span>
        <button type="button" onClick={onGenerate} disabled={running} aria-label={running ? '生成中' : '视频重绘'} title="视频重绘（⌘ / Ctrl + Enter）" className="ml-2 grid size-8 shrink-0 place-items-center rounded-full bg-accent text-white transition-all duration-200 ease-[var(--ease-ui8)] hover:bg-accent-hover hover:shadow-[var(--shadow-glow)] active:scale-95 disabled:bg-surface-3 disabled:text-fg-3 disabled:shadow-none">
          {running ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} />}
        </button>
      </div>
    </div>
  )
}

const REP_MODEL_OPTS: ModelOpt[] = [
  { id: REP_MODELS[0], name: REP_MODELS[0], desc: '画质与速度均衡，动作还原稳定', price: 3 },
  { id: REP_MODELS[1], name: REP_MODELS[1], desc: '运镜与动作细节还原度最高，生成耗时较长', price: 5 },
  { id: REP_MODELS[2], name: REP_MODELS[2], desc: '生成速度快，适合快速试稿', price: 2 },
]
const REP_RES = ['720p', '1080p']
/** 分辨率系数（同元素工坊预计消耗：模型基础价 × 分辨率系数） */
const RES_FACTOR: Record<string, number> = { '720p': 1, '1080p': 1.5 }
const modelId = (name: string) => (REP_MODEL_OPTS.find((m) => m.name === name) ?? REP_MODEL_OPTS[0]).id
/** 预计生成消耗（影豆 / 秒），随模型与分辨率选择实时计算 */
const repCost = (model: string, res: string) => Math.round((REP_MODEL_OPTS.find((m) => m.name === model)?.price ?? 3) * (RES_FACTOR[res] ?? 1) * 10) / 10

type SaveHandle = { createWritable: () => Promise<{ write: (b: Blob) => Promise<void>; close: () => Promise<void> }> }
type SavePicker = (o: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }) => Promise<SaveHandle>

/**
 * 下载复刻视频：优先调起操作系统「另存为」对话框选择保存路径，再取回文件写入；不跳转到视频预览页。
 * 浏览器不支持（Safari / Firefox）或在跨域 iframe 中被禁用时，取回文件后以本地 Blob 下载，同样不会跳转。
 */
async function saveVideo(url: string, name: string) {
  const picker = (window as unknown as { showSaveFilePicker?: SavePicker }).showSaveFilePicker
  let handle: SaveHandle | null = null
  if (picker) {
    try {
      handle = await picker({ suggestedName: name, types: [{ description: 'MP4 视频', accept: { 'video/mp4': ['.mp4'] } }] })
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return // 用户取消了保存
      handle = null // SecurityError 等：退回 Blob 下载
    }
  }
  const t = toast.loading(`正在下载「${name}」…`)
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(String(res.status))
    const blob = await res.blob()
    if (handle) {
      const w = await handle.createWritable()
      await w.write(blob)
      await w.close()
      t.update(`已保存「${name}」`, 'success')
    } else {
      const href = URL.createObjectURL(blob)
      Object.assign(document.createElement('a'), { href, download: name }).click()
      setTimeout(() => URL.revokeObjectURL(href), 10_000)
      t.update(`已开始下载「${name}」`, 'success')
    }
  } catch {
    t.update('下载失败，请检查网络后重试', 'error')
  }
}

/** 底栏参数选择：按钮样式同自主创作生成脚本底部设置（图标 + 值），选项菜单向上展开 */
/** 下拉选择（样式同自主创作生成脚本对话框底部「参数设置」：surface-2 浮层 + 底部固定预计消耗行）；对话框位于子级区底部，向上展开 */
function Chip({ icon, label, value, options, onChange, footer }: { icon: ReactNode; label: string; value: string; options: string[]; onChange: (v: string) => void; footer?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-label={`${label}：${value}`} aria-expanded={open} className={`flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-3 text-[13px] whitespace-nowrap transition-colors ${open ? 'bg-accent-soft text-accent' : 'bg-surface text-fg-2 shadow-[var(--shadow-card)] hover:bg-surface-2 hover:text-fg'}`}>
        {icon}
        <span className="num font-medium text-fg">{value}</span>
      </button>
      {open && (
        // 对话框底栏位于子级区底部：选项菜单向上展开，避免被下方数据行 / 折叠容器遮挡
        <div role="listbox" aria-label={label} className="anim-fade-up absolute bottom-[calc(100%+6px)] left-0 z-40 w-[220px] overflow-hidden rounded-md bg-surface-2 shadow-[var(--shadow-4)] ring-1 ring-line">
          <div className="p-1.5">
            <div className="px-2.5 pt-1 pb-1.5 text-[12px] text-fg-3">{label}</div>
            {options.map((o) => (
              <button key={o} type="button" role="option" aria-selected={o === value} onClick={() => (onChange(o), setOpen(false))} className={`num flex h-9 w-full items-center justify-between gap-3 rounded-sm px-2.5 text-left text-[13px] font-medium whitespace-nowrap transition-colors hover:bg-surface-3 ${o === value ? 'bg-accent-soft text-accent' : 'text-fg'}`}>
                {o}
                {o === value && <CheckIcon size={16} />}
              </button>
            ))}
          </div>
          {footer && <div className="border-t border-line">{footer}</div>}
        </div>
      )}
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
