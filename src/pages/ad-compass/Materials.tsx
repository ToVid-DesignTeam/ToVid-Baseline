import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Btn, Link, Modal, Pager, Play, ScrollArea, Tag, WxAnalyze, toast } from '@/aurora-kit'
import { WorkPicker } from '@/pages/smart-create/element/Picker'
import { ChartEmpty } from './charts'
import { fmtDate, fmtInt, fmtMoney, fmtSec, linkWork, useCompass, type MaterialRow } from './data'

// 水平内边距按列单独指定：冻结列与关联作品 px-4，其右侧数据列 px-6 拉开间距
const th = 'h-10 bg-surface-2 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const td = 'bg-surface text-[13px] transition-[background-color,box-shadow] duration-150 group-hover/r:bg-surface-2'
/** 表格底部到页面底边的最小距离 */
const BOTTOM_GAP = 24

const SOURCE_TONE: Record<string, 'accent' | 'blue' | 'violet' | 'neutral' | 'pink'> = { 万象智作: 'accent', 切片裂变: 'blue', 批量复刻: 'violet', 本地上传: 'neutral', 素材库: 'pink' }

/** 视频首帧缩略图（点击打开纯视频预览） */
export function VideoThumb({ src, onOpen, className = 'w-24' }: { src: string; onOpen?: () => void; className?: string }) {
  return (
    <div
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? '预览视频' : undefined}
      onClick={onOpen}
      onKeyDown={(e) => onOpen && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
      className={`group/v relative aspect-video shrink-0 overflow-hidden rounded-sm bg-surface-3 ${onOpen ? 'cursor-pointer' : ''} ${className}`}
    >
      <video src={`${src}#t=0.1`} muted preload="metadata" className="size-full object-cover transition-transform duration-300 group-hover/v:scale-105" />
      <span className="absolute inset-0 grid place-items-center bg-black/20 opacity-0 transition-opacity group-hover/v:opacity-100">
        <span className="grid size-7 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm">
          <Play size={16} className="translate-x-px" />
        </span>
      </span>
    </div>
  )
}

/** 纯视频预览弹窗 */
export function VideoPreview({ m, onClose }: { m: MaterialRow | null; onClose: () => void }) {
  const [last, setLast] = useState(m)
  if (m && m !== last) setLast(m)
  const cur = m ?? last
  return (
    <Modal open={!!m} onClose={onClose} variant="bare" label={cur?.name ?? '视频预览'}>
      {cur && <video key={cur.id} src={cur.video} controls autoPlay playsInline className="pointer-events-auto block rounded-md bg-bg shadow-[var(--shadow-4)]" style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)', width: 960 }} />}
    </Modal>
  )
}

function LinkCell({ m }: { m: MaterialRow }) {
  const { links } = useCompass()
  const [open, setOpen] = useState(false)
  const w = links[m.id]
  const pick = (v: { id: string; name: string }) => {
    linkWork(m.id, { id: v.id.replace(/^work-/, ''), name: v.name })
    setOpen(false)
    toast.success(`已关联作品「${v.name}」`)
  }
  return (
    <>
      {w ? (
        <div className="group/l relative flex h-8 w-[200px] items-center">
          <span className="flex min-w-0 items-center gap-1.5 text-fg">
            <Link size={16} className="shrink-0 text-accent" />
            <span className="truncate">{w.name}</span>
          </span>
          <div className="absolute inset-y-0 right-0 flex items-center bg-surface-2 pl-2 opacity-0 transition-opacity duration-150 group-hover/l:opacity-100 focus-within:opacity-100">
            <Btn
              v="ghost"
              s="sm"
              className="!text-danger hover:!bg-danger/10"
              onClick={() => {
                linkWork(m.id, undefined)
                toast(`已断开「${w.name}」`, 'info')
              }}
            >
              断开
            </Btn>
          </div>
        </div>
      ) : (
        <Btn v="ghost" s="sm" className="-ml-3 text-accent" onClick={() => setOpen(true)}>
          <Link size={16} />
          关联作品
        </Btn>
      )}
      <Modal open={open} onClose={() => setOpen(false)} variant="media" label="关联作品">
        {open && <WorkPicker title="关联作品 · 我的作品" onClose={() => setOpen(false)} onPick={pick} />}
      </Modal>
    </>
  )
}

const num = (v: ReactNode) => <span className="num">{v}</span>
/** [表头, 渲染, 是否金额类]：金额类表头与值右对齐，其余统一左对齐 */
const COLS: [string, (r: MaterialRow) => ReactNode, boolean?][] = [
  ['关联作品', (r) => <LinkCell m={r} />],
  ['时长', (r) => num(fmtSec(r.duration, 0))],
  ['创建时间', (r) => <span className="num text-fg-3">{fmtDate(r.createdAt)}</span>],
  ['素材来源', (r) => <Tag tone={SOURCE_TONE[r.source]}>{r.source}</Tag>],
  ['整体消耗', (r) => num(`¥${fmtMoney(r.cost)}`), true],
  ['整体支付 ROI', (r) => <span className={`num font-semibold ${r.roi >= 2.5 ? 'text-success' : r.roi < 1.8 ? 'text-warning' : 'text-fg'}`}>{r.roi.toFixed(2)}</span>],
  ['整体成交金额', (r) => num(`¥${fmtMoney(r.gmv)}`), true],
  ['用户实际支付金额', (r) => num(`¥${fmtMoney(r.paid)}`), true],
  ['整体成交订单数', (r) => num(fmtInt(r.orders))],
  ['整体成交订单成本', (r) => num(`¥${fmtMoney(r.orderCost)}`), true],
  ['展示数', (r) => num(fmtInt(r.shows))],
  ['点击数', (r) => num(fmtInt(r.clicks))],
]
/** 列水平内边距与对齐：首列（关联作品）紧贴冻结列，其右侧数据列加大间距 */
const colCls = (i: number, money?: boolean) => `${i === 0 ? 'px-4' : 'px-6'} ${money ? 'text-right' : 'text-left'}`

/** 向上查找最近的纵向滚动容器（页面内容区） */
function scroller(el: HTMLElement) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if (o === 'auto' || o === 'scroll') return p
  }
  return document.documentElement
}

/**
 * 按页面剩余高度实时计算每页行数：表格（含分页栏）底部距页面底边至少 BOTTOM_GAP，页面不出现滚动。
 * 以当前已渲染行的实际行高推算还能放下的行数；页面尺寸或表格尺寸变化时重新计算。
 */
function useFitRows(box: RefObject<HTMLElement | null>, body: RefObject<HTMLTableSectionElement | null>) {
  const [per, setPer] = useState(10)
  useLayoutEffect(() => {
    const sec = box.current
    if (!sec) return
    const sc = scroller(sec)
    const fit = () => {
      const tb = body.current
      const k = tb?.rows.length ?? 0
      if (!tb || !k) return
      const rowH = tb.getBoundingClientRect().height / k
      // 表格底部在滚动内容中的位置（不受当前滚动位置影响）
      const bottom = sec.getBoundingClientRect().bottom - sc.getBoundingClientRect().top + sc.scrollTop
      const free = sc.clientHeight - BOTTOM_GAP - bottom
      // +0.5 容忍亚像素误差，避免在临界高度来回跳动
      setPer(Math.max(1, k + Math.floor((free + 0.5) / rowH)))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(sc)
    ro.observe(sec)
    return () => ro.disconnect()
  }, [box, body])
  return per
}

export default function Materials({ rows, q, hasData, onAnalyze }: { rows: MaterialRow[]; q: string; hasData: boolean; onAnalyze: (m: MaterialRow) => void }) {
  const [preview, setPreview] = useState<MaterialRow | null>(null)
  // 冻结列动态投影：该侧有被遮挡的滚动内容时才显示
  const [edge, setEdge] = useState({ start: true, end: true })
  const box = useRef<HTMLElement>(null)
  const body = useRef<HTMLTableSectionElement>(null)
  const per = useFitRows(box, body)
  const [page, setPage] = useState(1)
  // 数据（筛选 / 搜索 / 时间范围）变化时回到第一页
  const [src, setSrc] = useState(rows)
  if (src !== rows) {
    setSrc(rows)
    setPage(1)
  }
  const pages = Math.max(1, Math.ceil(rows.length / per))
  const cur = Math.min(page, pages)
  const shown = rows.slice((cur - 1) * per, cur * per)
  const freezeL = edge.start ? '' : 'shadow-[var(--shadow-freeze-l)]'
  const freezeR = edge.end ? '' : 'shadow-[var(--shadow-freeze-r)]'
  return (
    <section ref={box} className="overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      {rows.length ? (
        <>
          <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge}>
            <table className="w-max min-w-full border-separate border-spacing-0">
              <thead>
                <tr>
                  <th data-wheel-skip className={`${th} sticky left-0 z-10 w-[300px] px-4 transition-shadow duration-150 ${freezeL}`}>
                    投放视频
                  </th>
                  {COLS.map(([h, , money], i) => (
                    <th key={h} className={`${th} ${colCls(i, money)}`}>
                      {h}
                    </th>
                  ))}
                  <th data-wheel-skip className={`${th} sticky right-0 z-10 w-[112px] px-4 text-right transition-shadow duration-150 ${freezeR}`}>
                    操作
                  </th>
                </tr>
              </thead>
              <tbody ref={body} className="[&>tr>td]:border-t [&>tr>td]:border-line">
                {shown.map((r) => (
                  <tr key={r.id} className="group/r h-[72px]">
                    <td data-wheel-skip className={`${td} sticky left-0 z-[1] w-[300px] max-w-[300px] px-4 ${freezeL}`}>
                      <div className="flex items-center gap-3">
                        <VideoThumb src={r.video} onOpen={() => setPreview(r)} />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-fg" title={r.name}>
                            {r.name}
                          </div>
                          <div className="mono mt-1 truncate text-[11px] text-fg-3">ID {r.qcId}</div>
                        </div>
                      </div>
                    </td>
                    {COLS.map(([h, f, money], i) => (
                      <td key={h} className={`${td} whitespace-nowrap text-fg-2 ${colCls(i, money)}`}>
                        {f(r)}
                      </td>
                    ))}
                    <td data-wheel-skip className={`${td} sticky right-0 z-[1] px-4 text-right ${freezeR}`}>
                      <Btn s="sm" onClick={() => onAnalyze(r)}>
                        <WxAnalyze size={16} />
                        分析
                      </Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
          <footer className="flex h-14 items-center gap-4 border-t border-line px-4">
            <Pager className="flex-1" total={rows.length} cur={cur} pages={pages} onGo={setPage} />
          </footer>
        </>
      ) : (
        <div className="p-5">
          <ChartEmpty height={320} text={hasData ? '没有找到匹配的素材' : '暂无投放素材'} sub={hasData ? `未找到名称或 ID 包含「${q}」的素材` : '当前账户在所选时间内没有投放素材数据'} />
        </div>
      )}
      <VideoPreview m={preview} onClose={() => setPreview(null)} />
    </section>
  )
}
