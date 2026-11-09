import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, AssetCard, AssetThumb, Breadcrumb, Btn, CHART_COLORS, DateRangePicker, Eye, IconBtn, Modal, Pager, Tag, WxBean, fmtDay, todayNo, type DateRange } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { mediaOf, subOf } from '@/pages/assets/AssetItem'
import { KIND_NAME, fmtDur, resOf, useAssets, type Asset } from '@/pages/assets/store'
import { DonutRing } from './charts'
import { FUNCS, STAFF, alertsOf, dec, fmtInt, fmtWan, fnOf, staffOf, summarize, type FnId } from './data'
import { ASSET_KIND_IDS, TASK_STATUS, assetKinds, assetOwners, fnRows, taskStats, taskStream, workStream, type DrillWork, type TaskStatus } from './drillData'
import { AVATAR, DOT, FILLED, VALUE } from './parts'

/* ================= 通用：弹窗外壳 / 层级 ================= */
/** 数据下钻层级栈：第一层为弹窗本身，push 进入更深层级；打开弹窗时重置并同步驾驶舱当前时间范围 */
function useDrill<L>(open: boolean, pageRange?: DateRange) {
  const [range, setRange] = useState<DateRange>(pageRange ?? { from: 0, to: 0 })
  const [stack, setStack] = useState<{ title: string; level: L }[]>([])
  useEffect(() => {
    if (!open) return
    if (pageRange) setRange(pageRange)
    setStack([])
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return { range, setRange, stack, push: (title: string, level: L) => setStack((s) => [...s, { title, level }]), cur: stack[stack.length - 1]?.level, go: (n: number) => setStack((s) => s.slice(0, n)) }
}

/**
 * 数据下钻超大弹窗：距视口四边 24px。第一层显示弹窗标题；进入第二层及更深层级后标题变为面包屑
 * 「企业驾驶舱 / 第一层 / 第二层 …」，点击「企业驾驶舱」关闭弹窗，点击中间层级返回该层。
 */
function DrillShell({ open, onClose, title, crumbs, onGo, range, onRange, children }: { open: boolean; onClose: () => void; title: string; crumbs: string[]; onGo: (depth: number) => void; range?: DateRange; onRange?: (r: DateRange) => void; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null)
  // 切换层级时回到顶部
  // scrollTo 在新版浏览器中返回 Promise，effect 必须用块体，不能把返回值交给 React
  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [crumbs.length])
  return (
    <Modal open={open} onClose={onClose} label={title} width={100000}>
      <div className="flex h-[calc(var(--app-vh,100vh)-48px)] min-h-0 flex-col">
        <header className="flex h-[68px] shrink-0 items-center justify-between gap-4 px-6">
          {crumbs.length ? (
            <Breadcrumb path={['企业驾驶舱', title, ...crumbs]} onGo={(d) => (d === 0 ? onClose() : onGo(d - 1))} />
          ) : (
            <h2 className="truncate text-[18px] font-bold tracking-[-0.02em] text-fg">{title}</h2>
          )}
          <div className="flex shrink-0 items-center gap-3">
            {range && onRange && <DateRangePicker value={range} onChange={onRange} label="弹窗数据时间范围" />}
            <IconBtn n="x" label="关闭" onClick={onClose} />
          </div>
        </header>
        <div ref={body} className="scroll-hover min-h-0 flex-1 overflow-y-auto px-6 pb-6">
          {children}
        </div>
      </div>
    </Modal>
  )
}

/** 弹窗内分区：surface-2 底、圆角 16，无描边 */
function Section({ title, meta, tools, children, className = '' }: { title: string; meta?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-lg bg-surface-2 p-5 ${className}`}>
      <header className="mb-4 flex min-h-8 items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h3 className="shrink-0 text-[14px] font-semibold tracking-[-0.01em] text-fg">{title}</h3>
          {meta && <span className="truncate text-[12px] text-fg-3">{meta}</span>}
        </div>
        {tools}
      </header>
      {children}
    </section>
  )
}

/** 统计卡片：名称 + 大数字；可点击时进入下一层 */
function StatTile({ label, value, sub, tone, onClick }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string; onClick?: () => void }) {
  const Tag_ = onClick ? 'button' : 'div'
  return (
    <Tag_ type={onClick ? 'button' : undefined} onClick={onClick} className={`group flex min-w-0 flex-col items-start rounded-lg bg-surface-2 p-4 text-left transition-colors ${onClick ? 'cursor-pointer hover:bg-surface-3' : ''}`}>
      <span className="flex w-full items-center justify-between gap-2 text-[12px] text-fg-3">
        <span className="flex items-center gap-1.5">
          {tone && <span className={`size-2 rounded-full ${tone}`} />}
          {label}
        </span>
        {onClick && <ArrowRight size={16} className="opacity-0 transition-opacity group-hover:opacity-100" />}
      </span>
      <span className="num mt-2 text-[24px] leading-none font-bold tracking-[-0.02em] text-fg">{value}</span>
      {sub && <span className="mt-2 text-[11px] text-fg-3">{sub}</span>}
    </Tag_>
  )
}

/** 图表色：前 6 项取 CHART_COLORS，超出部分在色板基础上提亮（员工等多于 6 项的分布） */
const colorAt = (i: number) => {
  const hex = CHART_COLORS[i % CHART_COLORS.length]
  if (i < CHART_COLORS.length) return hex
  const n = parseInt(hex.slice(1), 16)
  const mix = (c: number) => Math.round(c + (255 - c) * 0.45)
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, '0')).join('')
}

/** 读取设计令牌的实际色值：SVG fill 属性无法解析 CSS 变量，需在运行时取值 */
const tokenColor = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
/** 任务状态色（顺序同 TASK_STATUS）：未开始 灰 · 进行中 绿 · 已完成 主色 · 失败 红 */
const STATUS_COLORS = ['--fg-3', '--success', '--accent', '--danger']

/** 环形图 + 图例（数量与占比）；onPick 时图例可点击进入下一层 */
function DonutPanel({ title, meta, data, fmt, label, onPick, colors, className = '' }: { title: string; meta?: string; data: { k: string; v: number }[]; fmt: (v: number) => string; label: string; onPick?: (i: number) => void; /** 指定各项颜色（设计令牌变量名，如 --accent） */ colors?: string[]; className?: string }) {
  const [hi, setHi] = useState<number | null>(null)
  const slices = data.map((d, i) => ({ ...d, c: colors ? tokenColor(colors[i]) : colorAt(i) }))
  const sum = slices.reduce((a, d) => a + d.v, 0)
  return (
    <Section title={title} meta={meta} className={className}>
      {sum ? (
        <div className="flex min-h-[220px] flex-1 items-center gap-6">
          <div className="flex h-[220px] w-[220px] shrink-0">
            <DonutRing data={slices} hi={hi} onHi={setHi} label={label} fmt={fmt} />
          </div>
          <ul className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
            {slices.map((d, i) => {
              const Row = onPick ? 'button' : 'div'
              return (
                <li key={d.k}>
                  <Row type={onPick ? 'button' : undefined} onClick={onPick ? () => onPick(i) : undefined} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className={`flex w-full min-w-0 items-center gap-2 rounded-sm px-2 py-1 text-left transition-colors ${hi === i ? 'bg-surface-3' : ''} ${onPick ? 'cursor-pointer' : 'cursor-default'}`}>
                    <span className="size-2 shrink-0 rounded-full" style={{ background: d.c }} />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-fg-2">{d.k}</span>
                    <span className="num text-[12px] text-fg">{fmt(d.v)}</span>
                    <span className="num w-12 shrink-0 text-right text-[11px] text-fg-3">{((d.v / sum) * 100).toFixed(1)}%</span>
                  </Row>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        <Empty text="暂无数据" />
      )}
    </Section>
  )
}

const Empty = ({ text }: { text: string }) => <div className="grid min-h-40 flex-1 place-items-center text-[13px] text-fg-3">{text}</div>

/* 表格范式：表头与行之间细分割线，数字右对齐 */
const TH = 'px-3 py-2.5 text-left text-[12px] font-medium whitespace-nowrap text-fg-3'
const TD = 'px-3 py-3 align-middle text-[13px]'
const NUM = `${TD} num text-right whitespace-nowrap text-fg`
const TR = 'border-b border-line last:border-b-0'

function Avatar({ id, size = 'size-8' }: { id: string; size?: string }) {
  const i = STAFF.findIndex((s) => s.id === id)
  return <span className={`grid ${size} shrink-0 place-items-center rounded-full text-[13px] font-semibold ${AVATAR[i % AVATAR.length]}`}>{STAFF[i].name[0]}</span>
}

/* ================= 作品卡片（与「我的作品」一致）/ 懒加载列表 ================= */
function WorkCard({ w }: { w: DrillWork }) {
  const fn = fnOf(w.fn)
  const open = () => navigate('works')
  return (
    <AssetCard
      media={<AssetThumb src={w.thumb} alt={w.title} ratio={9 / 16} video />}
      title={w.title}
      badge={<Tag tone={fn.tone}>{fn.name}</Tag>}
      moreTitle={w.title}
      sub={`${resOf(1080, 1920)} | ${fmtDur(w.dur)} · ${staffOf(w.staff).name}`}
      actions={[{ label: '在我的作品中查看', icon: <Eye size={16} className="text-fg-3" />, group: 'view', onSelect: open }]}
      onOpen={open}
    />
  )
}

const BATCH = 24
/** 近期作品：卡片列表与「我的作品」一致；滚动到底部时自动加载下一批（懒加载） */
function WorksFeed({ stream }: { stream: { count: number; at: (i: number) => DrillWork } }) {
  const [n, setN] = useState(BATCH)
  const [loading, setLoading] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => setN(BATCH), [stream])
  const shown = Math.min(n, stream.count)
  useEffect(() => {
    const el = end.current
    if (!el || shown >= stream.count) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || loading) return
      setLoading(true)
      window.setTimeout(() => (setN((x) => x + BATCH), setLoading(false)), 450)
    }, { rootMargin: '0px 0px 240px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [shown, stream, loading])
  const items = useMemo(() => Array.from({ length: shown }, (_, i) => stream.at(i)), [shown, stream])
  if (!stream.count) return <Empty text="所选时间范围内暂无作品" />
  return (
    <>
      <div className="-mx-2">
        <AutoGridLite>
          {items.map((w) => (
            <WorkCard key={w.id} w={w} />
          ))}
          {loading && Array.from({ length: 8 }, (_, i) => <CardSkeleton key={`s${i}`} />)}
        </AutoGridLite>
      </div>
      <div ref={end} className="py-4 text-center text-[12px] text-fg-3">
        {shown >= stream.count ? `已加载全部 ${fmtInt(stream.count)} 个作品` : loading ? '加载中…' : `已加载 ${fmtInt(shown)} / ${fmtInt(stream.count)}`}
      </div>
    </>
  )
}

/** 与「我的作品」相同的自适应网格：每列 ≥ 248、最多 8 列、间距 8（卡片自带 8px 内边距） */
function AutoGridLite({ children }: { children: ReactNode }) {
  return <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(248px, 100%), 1fr))' }}>{children}</div>
}

function CardSkeleton() {
  return (
    <div aria-hidden className="p-2">
      <div className="skeleton aspect-[4/3] w-full rounded-md" />
      <div className="skeleton mx-auto mt-3 h-3 w-2/3 rounded-full" />
      <div className="skeleton mx-auto mt-2 h-2.5 w-1/3 rounded-full opacity-60" />
    </div>
  )
}

/* ================= 实时大盘 / 作品投入产出 ================= */
type LiveLevel = { fn: FnId } | { staff: string }

/** 实时大盘数据下钻（作品投入产出共用）：上部为各类型投入产出明细表 + 作品归属人分布，下部为近期作品；点击表格行 / 图例进入第二层 */
export function LiveDrill({ open, onClose, range: pageRange }: { open: boolean; onClose: () => void; range: DateRange }) {
  const d = useDrill<LiveLevel>(open, pageRange)
  const today = todayNo()
  const sum = useMemo(() => summarize(d.range, today), [d.range, today])
  const rows = useMemo(() => fnRows(sum), [sum])
  const owners = sum.all.filter((r) => r.works > 0).sort((a, b) => b.works - a.works)
  const stream = useMemo(() => workStream(sum, d.range.to, today, d.cur), [sum, d.range.to, today, d.cur])
  const cur = d.cur
  return (
    <DrillShell open={open} onClose={onClose} title="作品实时大盘" crumbs={d.stack.map((s) => s.title)} onGo={d.go} range={d.range} onRange={d.setRange}>
      {!cur ? (
        <div className="flex flex-col gap-4">
          <div className="flex min-w-0 gap-4">
            <Section title="各类型投入产出明细" meta="点击类型查看该类型作品" className="min-w-0 flex-[3]">
              <div className="scroll-hover -mx-3 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse">
                  <thead>
                    <tr className="border-b border-line">
                      {['作品类型', '作品数', '影豆消耗', '单件均耗', '投放消耗', '成交', '支付ROI'].map((h, i) => (
                        <th key={h} className={`${TH} ${i ? 'text-right' : ''}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const fn = r.id === 'all' ? null : fnOf(r.id)
                      return (
                        <tr key={r.id} onClick={fn ? () => d.push(fn.name, { fn: fn.id }) : undefined} className={`${TR} ${fn ? 'cursor-pointer transition-colors hover:bg-surface-3' : 'font-semibold'}`}>
                          <td className={TD}>{fn ? <Tag tone={fn.tone}>{fn.name}</Tag> : <span className="text-fg">合计</span>}</td>
                          <td className={NUM}>{fmtInt(r.works)}</td>
                          <td className={NUM}>
                            <span className="inline-flex items-center gap-1">{fmtInt(r.beans)}<WxBean size={16} /></span>
                          </td>
                          <td className={NUM}>{r.works ? dec(r.avg) : '—'}</td>
                          <td className={NUM}>{r.works ? `¥${fmtInt(r.spend)}` : '—'}</td>
                          <td className={NUM}>{r.works ? `¥${fmtInt(r.revenue)}` : '—'}</td>
                          <td className={NUM}>{r.roi ? r.roi.toFixed(2) : '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Section>
            <DonutPanel title="作品归属人分布" meta="点击员工查看其作品" className="min-w-0 flex-[2]" data={owners.map((r) => ({ k: r.s.name, v: r.works }))} fmt={fmtInt} label="作品总数" onPick={(i) => d.push(owners[i].s.name, { staff: owners[i].s.id })} />
          </div>
          <Section title="近期作品" meta={`共 ${fmtInt(sum.works)} 个`}>
            <WorksFeed stream={stream} />
          </Section>
        </div>
      ) : (
        <LiveLevel2 level={cur} sum={sum} rows={rows} stream={stream} />
      )}
    </DrillShell>
  )
}

/** 第二层：某类型 / 某员工的作品 */
function LiveLevel2({ level, sum, rows, stream }: { level: LiveLevel; sum: ReturnType<typeof summarize>; rows: ReturnType<typeof fnRows>; stream: ReturnType<typeof workStream> }) {
  const tiles = 'fn' in level
    ? (() => {
        const r = rows.find((x) => x.id === level.fn)!
        return [['作品数', fmtInt(r.works)], ['影豆消耗', fmtInt(r.beans)], ['单件均耗', dec(r.avg)], ['投放消耗', `¥${fmtWan(r.spend)}`], ['成交', `¥${fmtWan(r.revenue)}`], ['支付ROI', r.roi ? r.roi.toFixed(2) : '—']]
      })()
    : (() => {
        const r = sum.all.find((x) => x.s.id === level.staff)!
        return [['作品数', fmtInt(r.works)], ['影豆消耗', fmtInt(r.beans)], ['单件均耗', r.works ? dec(r.beans / r.works) : '—'], ['带来收益', `¥${fmtWan(r.revenue)}`], ['任务数', fmtInt(r.tasks)], ['失败率', r.tasks ? `${dec((r.fails / r.tasks) * 100)}%` : '—']]
      })()
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-6 gap-4">
        {tiles.map(([k, v]) => (
          <StatTile key={k} label={k} value={v} />
        ))}
      </div>
      <Section title={'fn' in level ? `${fnOf(level.fn).name}作品` : `${staffOf(level.staff).name}的作品`} meta={`共 ${fmtInt(stream.count)} 个`}>
        <WorksFeed stream={stream} />
      </Section>
    </div>
  )
}

/* ================= 资产管理 ================= */
const TONE_DOT = ['bg-accent', 'bg-blue', 'bg-success', 'bg-warning', 'bg-pink', 'bg-violet']
type AssetLevel = { kind: (typeof ASSET_KIND_IDS)[number]; name: string }

/** 资产卡片（与资产库一致）：点击跳转资产库 */
function AssetTile({ a, items }: { a: Asset; items: Asset[] }) {
  const open = () => navigate('assets')
  return <AssetCard media={mediaOf(a)} title={a.name} moreTitle={a.name} sub={subOf(a, items)} actions={[{ label: '在资产库查看', icon: <Eye size={16} className="text-fg-3" />, group: 'view', onSelect: open }]} onOpen={open} />
}

/** 资产管理数据下钻：上部素材统计卡片，中部类别构成 + 归属人分布，下部近期素材（两行，与万象画布「最近项目」交互一致） */
export function AssetDrill({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useDrill<AssetLevel>(open)
  const today = todayNo()
  const kinds = assetKinds(today, today)
  const owners = assetOwners(kinds).sort((a, b) => b.v - a.v)
  const { items } = useAssets()
  const files = useMemo(() => items.filter((a) => !a.deletedAt && a.kind !== 'folder' && !a.gen).sort((a, b) => b.createdAt - a.createdAt), [items])
  const cur = d.cur
  return (
    <DrillShell open={open} onClose={onClose} title="资产管理" crumbs={d.stack.map((s) => s.title)} onGo={d.go}>
      {!cur ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-6 gap-4">
            {kinds.map((k, i) => (
              <StatTile key={k.k} label={k.k} tone={TONE_DOT[i]} value={fmtInt(k.v)} sub="点击查看" onClick={() => d.push(k.k, { kind: k.kind, name: k.k })} />
            ))}
          </div>
          <div className="flex min-w-0 gap-4">
            <DonutPanel title="素材类别构成" className="min-w-0 flex-1" data={kinds} fmt={fmtInt} label="素材总数" onPick={(i) => d.push(kinds[i].k, { kind: kinds[i].kind, name: kinds[i].k })} />
            <DonutPanel title="素材归属人分布" className="min-w-0 flex-1" data={owners.map((o) => ({ k: o.s.name, v: o.v }))} fmt={fmtInt} label="素材总数" />
          </div>
          <RecentAssets files={files} items={items} />
        </div>
      ) : (
        <Section title={`近期${cur.name}`} meta={`资产库中共 ${fmtInt(kinds.find((k) => k.kind === cur.kind)!.v)} 个`} tools={<GoAssets />}>
          {(() => {
            const list = files.filter((a) => a.kind === cur.kind)
            return list.length ? (
              <div className="-mx-2">
                <AutoGridAssets>
                  {list.map((a) => (
                    <AssetTile key={a.id} a={a} items={items} />
                  ))}
                </AutoGridAssets>
              </div>
            ) : (
              <Empty text={`暂无${KIND_NAME[cur.kind]}`} />
            )
          })()}
        </Section>
      )}
    </DrillShell>
  )
}

const GoAssets = ({ outline }: { outline?: boolean }) => (
  <Btn v={outline ? 'outline' : 'ghost'} s={outline ? 'md' : 'sm'} className={outline ? 'bg-surface shadow-[var(--shadow-4)]' : ''} onClick={() => navigate('assets')}>
    资产库查看
    {!outline && <ArrowRight size={16} />}
  </Btn>
)

/** 与资产库相同的自适应网格：每列 ≥ 196、间距 8 */
function AutoGridAssets({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(196px, 100%), 1fr))' }}>
      {children}
    </div>
  )
}

/**
 * 近期素材：只显示两行，超出部分底部渐隐；标题行右侧「资产库查看」。
 * 与万象画布「最近项目」相同：有被隐藏的卡片时，指针进入列表底部 120px 或滚轮持续向下滚动，「资产库查看」自列表底部向上淡入；向上滚动收回。
 */
function RecentAssets({ files, items }: { files: Asset[]; items: Asset[] }) {
  const grid = useRef<HTMLDivElement>(null)
  const [clipped, setClipped] = useState(false)
  const [near, setNear] = useState(false)
  const [wheel, setWheel] = useState(false)
  useEffect(() => {
    const el = grid.current
    if (!el) return
    const measure = () => setClipped(el.scrollHeight > el.clientHeight + 4)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    measure()
    return () => ro.disconnect()
  }, [files])
  const reveal = clipped && (near || wheel)
  const fade = clipped ? 'linear-gradient(to bottom, black calc(100% - 96px), transparent)' : undefined
  return (
    <div
      onWheel={(e) => e.deltaY && setWheel(e.deltaY > 0)}
      onPointerMove={(e) => setNear(e.currentTarget.getBoundingClientRect().bottom - e.clientY <= 120)}
      onPointerLeave={() => setNear(false)}
    >
      <Section title="近期素材" meta={`最近上传的 ${files.length} 个`} tools={<GoAssets />}>
        {files.length ? (
          <div className="relative">
            <div ref={grid} className="-mx-2" style={{ maxHeight: 'var(--rows2, 560px)', overflow: 'hidden', WebkitMaskImage: fade, maskImage: fade }}>
              <TwoRows>
                {files.map((a) => (
                  <AssetTile key={a.id} a={a} items={items} />
                ))}
              </TwoRows>
            </div>
            <div className={`absolute inset-x-0 bottom-0 z-[2] flex justify-center transition-[opacity,translate] duration-300 ease-[var(--ease-ui8)] ${reveal ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
              <GoAssets outline />
            </div>
          </div>
        ) : (
          <Empty text="资产库暂无素材" />
        )}
      </Section>
    </div>
  )
}

/** 两行网格：按首张卡片实测行高，把容器高度限制为两行（列数随宽度自适应） */
function TwoRows({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const set = () => {
      const first = el.firstElementChild as HTMLElement | null
      if (first) el.parentElement!.style.setProperty('--rows2', `${first.offsetHeight * 2 + 8}px`)
    }
    const ro = new ResizeObserver(set)
    ro.observe(el)
    set()
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(196px, 100%), 1fr))' }}>
      {children}
    </div>
  )
}

/* ================= 告警信息 ================= */
const LEVEL_NAME = { danger: '严重', warning: '警告', idle: '提示' }
const PAGE = 10
type AlertLevel = { fn: FnId }

/** 告警信息数据下钻：上部各模块任务总数，中部模块任务量 + 任务状态分布，下部告警信息表格（每页 10 条） */
export function AlertDrill({ open, onClose, range: pageRange }: { open: boolean; onClose: () => void; range: DateRange }) {
  const d = useDrill<AlertLevel>(open, pageRange)
  const today = todayNo()
  const live = d.range.to >= today
  const sum = useMemo(() => summarize(d.range, today), [d.range, today])
  const stats = useMemo(() => taskStats(sum, live), [sum, live])
  const alerts = useMemo(() => alertsOf(sum, d.range, today, Infinity), [sum, d.range, today])
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [alerts])
  const status = TASK_STATUS.map((s) => ({ k: s.name, v: stats.reduce((a, x) => a + x[s.k], 0) }))
  const pages = Math.max(1, Math.ceil(alerts.length / PAGE))
  const cur = d.cur
  return (
    <DrillShell open={open} onClose={onClose} title="告警信息" crumbs={d.stack.map((s) => s.title)} onGo={d.go} range={d.range} onRange={d.setRange}>
      {!cur ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-6 gap-4">
            {stats.map((s) => (
              <StatTile key={s.fn.id} label={s.fn.name} value={fmtInt(s.total)} sub={`失败 ${fmtInt(s.failed)} · 进行中 ${fmtInt(s.running)}`} onClick={() => d.push(`${s.fn.name}任务`, { fn: s.fn.id })} />
            ))}
          </div>
          <div className="flex min-w-0 gap-4">
            <DonutPanel title="模块任务量" meta="点击模块查看任务" className="min-w-0 flex-1" data={stats.map((s) => ({ k: s.fn.name, v: s.total }))} fmt={fmtInt} label="任务总数" onPick={(i) => d.push(`${stats[i].fn.name}任务`, { fn: stats[i].fn.id })} />
            <DonutPanel title="任务状态分布" className="min-w-0 flex-1" data={status} fmt={fmtInt} label="任务总数" colors={STATUS_COLORS} />
          </div>
          <Section title="告警信息" meta={`共 ${alerts.length} 条`}>
            {alerts.length ? (
              <>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-line">
                      <th className={`${TH} w-24`}>级别</th>
                      <th className={TH}>告警对象</th>
                      <th className={TH}>告警内容</th>
                      <th className={`${TH} text-right`}>数值</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.slice((page - 1) * PAGE, page * PAGE).map((a) => (
                      <tr key={a.id} className={TR}>
                        <td className={TD}>
                          <span className="flex items-center gap-2 text-fg-2">
                            <span className={`size-1.5 rounded-full ${DOT[a.level]}`} />
                            {LEVEL_NAME[a.level]}
                          </span>
                        </td>
                        <td className={`${TD} font-medium text-fg`}>{a.who}</td>
                        <td className={`${TD} text-fg-2`}>{a.text}</td>
                        <td className={`${NUM} ${VALUE[a.level]}`}>{a.value || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {alerts.length > PAGE && (
                  <footer className="mt-2 flex h-12 items-center border-t border-line pt-2">
                    <Pager className="flex-1" total={alerts.length} cur={page} pages={pages} onGo={setPage} />
                  </footer>
                )}
              </>
            ) : (
              <Empty text="一切正常，暂无告警" />
            )}
          </Section>
        </div>
      ) : (
        <ModuleTasks st={stats.find((s) => s.fn.id === cur.fn)!} sum={sum} rangeTo={d.range.to} today={today} />
      )}
    </DrillShell>
  )
}

const STATUS_TONE: Record<TaskStatus, 'neutral' | 'accent' | 'success' | 'danger'> = Object.fromEntries(TASK_STATUS.map((s) => [s.k, s.tone])) as never
const STATUS_NAME: Record<TaskStatus, string> = Object.fromEntries(TASK_STATUS.map((s) => [s.k, s.name])) as never

/** 第二层：某模块的任务列表（每页 10 条） */
function ModuleTasks({ st, sum, rangeTo, today }: { st: ReturnType<typeof taskStats>[number]; sum: ReturnType<typeof summarize>; rangeTo: number; today: number }) {
  const stream = useMemo(() => taskStream(st, sum, rangeTo, today), [st, sum, rangeTo, today])
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(stream.count / PAGE))
  const rows = Array.from({ length: Math.min(PAGE, stream.count - (page - 1) * PAGE) }, (_, i) => stream.at((page - 1) * PAGE + i))
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-4">
        {TASK_STATUS.map((s) => (
          <StatTile key={s.k} label={s.name} value={fmtInt(st[s.k])} />
        ))}
      </div>
      <Section title={`${st.fn.name}任务`} meta={`共 ${fmtInt(stream.count)} 个`}>
        {stream.count ? (
          <>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className={TH}>任务</th>
                  <th className={TH}>负责人</th>
                  <th className={TH}>状态</th>
                  <th className={`${TH} text-right`}>创建时间</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className={TR}>
                    <td className={`${TD} text-fg`}>{t.title}</td>
                    <td className={TD}>
                      <span className="flex items-center gap-2 text-fg-2">
                        <Avatar id={t.staff} size="size-6" />
                        {staffOf(t.staff).name}
                      </span>
                    </td>
                    <td className={TD}>
                      <Tag tone={STATUS_TONE[t.status]}>{STATUS_NAME[t.status]}</Tag>
                    </td>
                    <td className={`${NUM} text-fg-2`}>{stamp(t.created)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <footer className="mt-2 flex h-12 items-center border-t border-line pt-2">
              <Pager className="flex-1" total={stream.count} cur={page} pages={pages} onGo={setPage} />
            </footer>
          </>
        ) : (
          <Empty text="所选时间范围内暂无任务" />
        )}
      </Section>
    </div>
  )
}

const pad2 = (n: number) => String(n).padStart(2, '0')
const stamp = (t: number) => {
  const x = new Date(t)
  return `${fmtDay(Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5))} ${pad2(x.getHours())}:${pad2(x.getMinutes())}`
}

/* ================= 员工列表 ================= */
type StaffLevel = { staff: string }

/** 员工数据下钻：上部影豆消耗 + 产出收益分布，下部员工表格；点击员工进入第二层（该员工的作品） */
export function StaffDrill({ open, onClose, range: pageRange }: { open: boolean; onClose: () => void; range: DateRange }) {
  const d = useDrill<StaffLevel>(open, pageRange)
  const today = todayNo()
  const sum = useMemo(() => summarize(d.range, today), [d.range, today])
  // 与驾驶舱首页员工效能榜一致：取有产出的员工按收益排序后的前 6 位
  const rows = sum.staff.slice(0, FILLED)
  const byBeans = rows.filter((r) => r.beans).sort((a, b) => b.beans - a.beans)
  const byRev = rows.filter((r) => r.revenue).sort((a, b) => b.revenue - a.revenue)
  const stream = useMemo(() => workStream(sum, d.range.to, today, d.cur), [sum, d.range.to, today, d.cur])
  const cur = d.cur
  const go = (id: string) => d.push(staffOf(id).name, { staff: id })
  return (
    <DrillShell open={open} onClose={onClose} title="员工效能" crumbs={d.stack.map((s) => s.title)} onGo={d.go} range={d.range} onRange={d.setRange}>
      {!cur ? (
        <div className="flex flex-col gap-4">
          <div className="flex min-w-0 gap-4">
            <DonutPanel title="影豆消耗统计" className="min-w-0 flex-1" data={byBeans.map((r) => ({ k: r.s.name, v: r.beans }))} fmt={fmtWan} label="影豆消耗" onPick={(i) => go(byBeans[i].s.id)} />
            <DonutPanel title="产出收益统计" className="min-w-0 flex-1" data={byRev.map((r) => ({ k: r.s.name, v: r.revenue }))} fmt={(v) => `¥${fmtWan(v)}`} label="产出收益" onPick={(i) => go(byRev[i].s.id)} />
          </div>
          <Section title="员工列表" meta={`${rows.length} 人 · 点击员工查看其作品`}>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className={TH}>员工信息</th>
                  <th className={`${TH} text-right`}>累计消耗影豆</th>
                  <th className={`${TH} text-right`}>产出作品</th>
                  {FUNCS.map((f) => (
                    <th key={f.id} className={`${TH} text-right`}>{f.name}</th>
                  ))}
                  <th className={`${TH} text-right`}>累计产出收益</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.s.id} onClick={() => go(r.s.id)} className={`${TR} cursor-pointer transition-colors hover:bg-surface-3`}>
                    <td className={TD}>
                      <span className="flex items-center gap-3">
                        <Avatar id={r.s.id} />
                        <span className="min-w-0">
                          <span className="block font-medium text-fg">{r.s.name}</span>
                          <span className="block text-[11px] text-fg-3">{r.s.dept}</span>
                        </span>
                      </span>
                    </td>
                    <td className={NUM}>
                      <span className="inline-flex items-center gap-1">{fmtInt(r.beans)}<WxBean size={16} /></span>
                    </td>
                    <td className={NUM}>{fmtInt(r.works)}</td>
                    {/* 各功能模式产出的作品数，合计等于「产出作品」 */}
                    {FUNCS.map((f, i) => (
                      <td key={f.id} className={`${NUM} ${r.fn[i] ? '' : 'text-fg-3'}`}>{fmtInt(r.fn[i])}</td>
                    ))}
                    <td className={NUM}>¥{fmtInt(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        </div>
      ) : (
        <LiveLevel2 level={cur} sum={sum} rows={fnRows(sum)} stream={stream} />
      )}
    </DrillShell>
  )
}

