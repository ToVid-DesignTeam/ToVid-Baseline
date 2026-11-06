import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ArrowRight, Btn, ChevronDown, ChevronUp, Download, FileVideo, Pager, RotateCcw, Tag, WxBean, WxDelete, WxSave, X, toast } from '@/aurora-kit'
import { Thumb, scrollParent } from './parts'
import { dur, removeTask, retry, sizeText, tierOf, timeText, type Task } from './store'

/** 每页固定 10 条，展开后整页展示、列表内部不滚动 */
const PAGE = 10

export type Col = [string, number | undefined]

const th = 'h-[var(--hd-th)] bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3 first:pl-6 last:pr-6'
export const td = 'h-[var(--hd-row)] bg-surface px-4 align-middle text-[13px] transition-colors duration-150 group-hover/r:bg-surface-2 first:pl-6 last:pr-6'
const COLS: Col[] = [
  ['任务时间', 144],
  ['视频信息', undefined],
  ['处理详情', 200],
  ['状态', 168],
  ['消耗影豆', 112],
  ['操作', 256],
]

type PanelProps<T extends { id: string }> = {
  ref: RefObject<HTMLElement | null>
  /** 区域无障碍名称 */
  label: string
  cols: Col[]
  tasks: T[]
  /** 单行渲染：根节点为 tr，flash 时追加 .hd-flash */
  row: (t: T, flash: boolean) => ReactNode
  /** 无记录时的提示 / 图标（默认视频图标） */
  empty: string
  emptyIcon?: ReactNode
  /** 展开 / 收起过渡中的像素高度，展开完成后为 auto（随 10 行内容自然撑开）；折叠态不传，由 Flex 占满剩余空间并以 min-height 兜底 */
  height?: number | 'auto'
  /** 刚提交的任务：行背景闪烁提示 */
  fresh?: Set<string>
  open: boolean
  /** 收起过渡中：不显示分页与渐隐 */
  closing?: boolean
  onExpand: () => void
  onCollapse: () => void
  /** 高度过渡结束 */
  onSettled?: () => void
}

type Props = Omit<PanelProps<Task>, 'label' | 'cols' | 'row' | 'empty' | 'emptyIcon'> & {
  onPreview: (t: Task) => void
  onDownload: (t: Task) => void
  onSave: (t: Task) => void
  onDelete: (t: Task) => void
}

/** 一键高清处理记录 */
export function History({ onPreview, onDownload, onSave, onDelete, ...rest }: Props) {
  return (
    <HistoryPanel
      {...rest}
      label="处理记录"
      cols={COLS}
      empty="暂无处理记录，添加视频开始第一次高清处理"
      row={(t, flash) => <Row key={t.id} t={t} flash={flash} onPreview={() => onPreview(t)} onDownload={() => onDownload(t)} onSave={() => onSave(t)} onDelete={() => onDelete(t)} />}
    />
  )
}

/**
 * 历史任务区（百宝箱工具页共用，配合 useFoldHistory）：
 * - 折叠：Flex 占满工作台下方剩余空间，最小高度为「表头 + 3 行 + 底部安全边距」（.hd-history）；表格允许半行截断、不滚动。
 *   空间充足（渐隐起点 60% 处仍在第 3 行之后）时使用标准渐隐，渐变区居中「展开更多记录」；
 *   处于最小高度附近时只渐隐底部安全边距，保证第 3 行清晰，按钮跨在卡片底边。
 *   工作台继续增高时由页面整体滚动，历史区不会再被压缩；页面滚到底后继续向下滚轮会被拦截并自动展开。
 * - 展开：平滑增高至当前页 10 行的完整高度（页面同步滚动到历史区顶部），取消渐隐；列表内部不滚动，由页面整体滚动，底部分页与「收起」。
 */
export function HistoryPanel<T extends { id: string }>({ ref, label, cols, tasks, row, empty, emptyIcon, height, fresh, open, closing, onSettled, onExpand, onCollapse }: PanelProps<T>) {
  const [page, setPage] = useState(1)
  const [hot, setHot] = useState(false)
  const [fit, setFit] = useState({ clipped: true, rich: true })
  const body = useRef<HTMLDivElement>(null)
  const pages = Math.max(1, Math.ceil(tasks.length / PAGE))
  const cur = Math.min(page, pages)
  const rows = tasks.slice((cur - 1) * PAGE, cur * PAGE)
  // 折叠态：有内容被截断，或不止一页（需展开后翻页）时提供「展开更多记录」
  const folded = !open && !closing && (fit.clipped || pages > 1)
  const fade = folded && fit.clipped ? (fit.rich ? 'full' : 'soft') : 'none'

  // 折叠态是否真的有内容被截断（记录很少时不需要渐隐与展开按钮），以及高度是否足以使用标准渐隐
  useLayoutEffect(() => {
    const b = body.current
    const el = ref.current
    if (!b || !el) return
    const m = () => {
      const css = getComputedStyle(el)
      const keep = parseFloat(css.getPropertyValue('--hd-th')) + 3 * parseFloat(css.getPropertyValue('--hd-row'))
      const next = { clipped: b.scrollHeight > b.clientHeight + 1, rich: el.clientHeight * 0.6 >= keep }
      setFit((f) => (f.clipped === next.clipped && f.rich === next.rich ? f : next))
    }
    m()
    const ro = new ResizeObserver(m)
    ro.observe(b)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, rows.length, open])

  // 收起时回到第一页顶部
  useEffect(() => {
    if (open) return
    setPage(1)
    setHot(false)
    body.current?.scrollTo({ top: 0 })
  }, [open])

  // 滚轮拦截：折叠态且页面已滚到底时，继续向下滚动即展开（原生非被动监听才能 preventDefault）
  const expandRef = useRef(onExpand)
  expandRef.current = onExpand
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let acc = 0
    let reset: ReturnType<typeof setTimeout> | undefined
    let lock = 0
    const on = (e: WheelEvent) => {
      // 展开动画期间吞掉惯性滚动，避免表格被立刻滚走
      if (open) return void (performance.now() < lock && e.preventDefault())
      if (!folded || e.deltaY <= 0) return
      const sc = scrollParent(el)
      if (sc && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2) return
      e.preventDefault()
      acc += e.deltaY
      clearTimeout(reset)
      reset = setTimeout(() => (acc = 0), 240)
      if (acc > 36) {
        acc = 0
        lock = performance.now() + 600
        expandRef.current()
      }
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => (el.removeEventListener('wheel', on), clearTimeout(reset))
  }, [ref, open, folded])

  // 新任务插入在第一页顶部，提交后回到第一页让用户看到闪烁提示
  useEffect(() => {
    if (fresh?.size) setPage(1)
  }, [fresh])

  const go = (p: number) => {
    setPage(p)
    // 翻页后若列表顶部已滚出视口，让表头回到可见位置
    const el = ref.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  return (
    <section
      ref={ref}
      aria-label={label}
      className="hd-history relative flex flex-col transition-[height] duration-500 ease-[var(--ease-ui8)]"
      style={height === undefined ? { flex: '1 0 0' } : { flex: 'none', height }}
      onTransitionEnd={(e) => e.target === e.currentTarget && e.propertyName === 'height' && onSettled?.()}
    >
      <div className="hd-fade flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]" data-fade={fade}>
        <div ref={body} className={`min-h-0 flex-1 ${open ? 'scroll-hover overflow-x-auto overflow-y-hidden' : 'overflow-hidden'}`}>
          <table className="w-full min-w-[1040px] table-fixed border-separate border-spacing-0">
            <colgroup>
              {cols.map(([k, w]) => (
                <col key={k} style={{ width: w }} />
              ))}
            </colgroup>
            <thead className="sticky top-0 z-10">
              <tr>
                {cols.map(([k]) => (
                  <th key={k} className={`${th} ${k === '操作' ? 'text-right' : ''}`}>
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line [&>tr:first-child>td]:border-t-0">
              {rows.map((t) => row(t, !!fresh?.has(t.id)))}
            </tbody>
          </table>
          {!tasks.length && (
            <div className="flex flex-col items-center gap-2 py-16 text-fg-3">
              {emptyIcon ?? <FileVideo size={28} />}
              <div className="text-[13px]">{empty}</div>
            </div>
          )}
        </div>

        {open && (
          <footer className="flex h-[var(--hd-foot)] shrink-0 items-center gap-4 border-t border-line px-6">
            <Pager className="flex-1" total={tasks.length} cur={cur} pages={pages} onGo={go} />
            <span aria-hidden className="h-5 w-px bg-line" />
            <Btn v="secondary" s="sm" onClick={onCollapse}>
              收起
              <ChevronUp size={14} />
            </Btn>
          </footer>
        )}
      </div>

      {/* 渐变区：位于 mask 层之外，按钮不受渐隐影响；整块区域可点击展开 */}
      {folded && (
        <div
          className={`absolute inset-x-0 bottom-0 flex justify-center ${fade === 'full' ? 'h-2/5 cursor-pointer items-end pb-6' : 'pointer-events-none translate-y-1/2 [&>*]:pointer-events-auto'}`}
          onMouseEnter={() => setHot(true)}
          onMouseLeave={() => setHot(false)}
          onClick={fade === 'full' ? onExpand : undefined}
        >
          <Btn
            v={hot ? 'primary' : 'secondary'}
            s="sm"
            onClick={(e) => (e.stopPropagation(), onExpand())}
            className={`!rounded-full px-4 duration-300 ${hot ? 'scale-110 shadow-[var(--shadow-glow)]' : 'shadow-[var(--shadow-3)]'}`}
          >
            展开更多记录
            <ChevronDown size={14} className={`transition-transform duration-300 ${hot ? 'translate-y-0.5' : ''}`} />
          </Btn>
        </div>
      )}
    </section>
  )
}

function Row({ t, flash, onPreview, onDownload, onSave, onDelete }: { t: Task; flash: boolean; onPreview: () => void; onDownload: () => void; onSave: () => void; onDelete: () => void }) {
  const at = timeText(t.at)
  const done = t.status === 'done'
  const cancel = () => (removeTask(t.id), toast.info(`已取消「${t.clip.name}」的高清任务`))
  return (
    <tr className={`group/r ${flash ? 'hd-flash' : ''}`}>
      <td className={td}>
        <div className="num text-fg">{at.date}</div>
        <div className="num mt-1 text-[12px] text-fg-3">{at.time}</div>
      </td>
      <td className={td}>
        <div className="flex min-w-0 items-center gap-3">
          <Thumb clip={t.clip} onPlay={onPreview} />
          <div className="min-w-0">
            <div className="truncate font-semibold text-fg" title={t.clip.name}>
              {t.clip.name}
            </div>
            <div className="num mt-1 truncate text-[12px] whitespace-nowrap text-fg-3">
              {dur(t.clip.duration)} · {sizeText(t.clip.sizeMB)}
            </div>
          </div>
        </div>
      </td>
      <td className={td}>
        <div className="flex items-center gap-2 text-[12px]">
          <span className="rounded-xs bg-surface-3 px-1.5 py-0.5 font-semibold text-fg-2">{tierOf(t.clip.w, t.clip.h)}</span>
          <ArrowRight size={14} className="text-fg-3" />
          <span className="rounded-xs bg-info/15 px-1.5 py-0.5 font-semibold text-info">{t.res}</span>
        </div>
      </td>
      <td className={td}>
        <StatusCell t={t} />
      </td>
      <td className={td}>
        <BeanCost n={t.cost} />
      </td>
      <td className={td}>
        <div className="flex items-center justify-end gap-1">
          {done ? (
            <>
              <Op icon={<Download size={14} />} label="下载" disabled={false} onClick={onDownload} />
              <Op icon={<WxSave size={14} />} label="保存" disabled={false} onClick={onSave} />
              <Op icon={<WxDelete size={14} />} label="删除" disabled={false} danger onClick={onDelete} />
            </>
          ) : t.status === 'failed' ? (
            <>
              <Op icon={<RotateCcw size={14} />} label="重试" disabled={false} onClick={() => (retry(t.id), toast.success(`「${t.clip.name}」已重新加入处理队列`))} />
              <Op icon={<X size={14} />} label="取消" disabled={false} onClick={cancel} />
            </>
          ) : (
            <Op icon={<X size={14} />} label="取消" disabled={false} onClick={cancel} />
          )}
        </div>
      </td>
    </tr>
  )
}

/** 消耗影豆：影豆图标 + 数字（同工作台列表） */
export function BeanCost({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-1" title={`消耗 ${n} 影豆`}>
      <WxBean size={14} />
      <span className="num text-[13px] font-semibold text-fg">{n}</span>
    </span>
  )
}

export function Op({ icon, label, disabled, danger, onClick }: { icon: ReactNode; label: string; disabled: boolean; danger?: boolean; onClick: () => void }) {
  return (
    <Btn v="ghost" s="sm" disabled={disabled} onClick={onClick} className={`!px-2 disabled:opacity-40 ${danger ? '!text-danger hover:!bg-danger/10' : ''}`}>
      {icon}
      {label}
    </Btn>
  )
}

/** 状态列只放状态标签；处理中在标签内附带进度 */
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
