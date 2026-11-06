import { useEffect, useState, type ReactNode } from 'react'
import { CHART_COLORS, CheckCircle2, TrendingDown, TrendingUp, WxBean } from '@/aurora-kit'
import { AreaTrend, DonutRing, DualBars, type BarSeries } from './charts'
import { FUNCS, STAFF, dec, fmtHours, fmtInt, fmtWan, type Alert, type StaffRow, type Summary } from './data'

/* ================= 面板外壳 ================= */
/**
 * 驾驶舱面板：surface 底 + 卡片阴影（无描边），顶部一道主题色受光边；内边距随视口高度在 12–20 之间缩放。
 * 内容区为纵向 flex，子项用 flex-1 / min-h-0 分配剩余高度。
 */
export function Card({ title, meta, tools, children, className = '', clip }: { title: ReactNode; meta?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string; clip?: boolean }) {
  return (
    <section className={`relative flex min-h-0 min-w-0 flex-col rounded-lg bg-surface/90 p-[clamp(12px,1.8vh,20px)] shadow-[var(--shadow-card)] ${clip ? 'overflow-hidden' : ''} ${className}`}>
      <span aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
      <header className="mb-[clamp(8px,1.3vh,12px)] flex min-h-5 shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="shrink-0 text-[14px] font-semibold tracking-[-0.01em] text-fg">{title}</h2>
          {meta && <span className="truncate text-[12px] text-fg-3">{meta}</span>}
        </div>
        {tools && <div className="flex shrink-0 items-center gap-2">{tools}</div>}
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  )
}

/** 面板内空态 */
export function Blank({ icon, text, sub }: { icon?: ReactNode; text: string; sub?: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center">
      {icon && <span className="mb-1 grid size-10 place-items-center rounded-full bg-surface-2 text-fg-3">{icon}</span>}
      <div className="text-[13px] font-medium text-fg-2">{text}</div>
      {sub && <div className="text-[12px] text-fg-3">{sub}</div>}
    </div>
  )
}

/* ================= 左上：作品实时大盘 ================= */
function LiveBadge({ live }: { live: boolean }) {
  if (!live)
    return (
      <span title="所选范围不含今天，数据已归档" className="inline-flex h-5 items-center gap-1.5 rounded-full bg-surface-3 px-2 text-[11px] font-semibold text-fg-3">
        <span className="size-1.5 rounded-full bg-fg-3" />
        已归档
      </span>
    )
  return (
    <span className="inline-flex h-5 items-center gap-1.5 rounded-full bg-success/15 px-2 text-[11px] font-semibold text-success">
      <span className="relative flex size-1.5">
        <span className="absolute inset-0 rounded-full bg-success opacity-75 motion-safe:animate-ping" />
        <span className="relative size-1.5 rounded-full bg-success" />
      </span>
      实时
    </span>
  )
}

function Stat({ k, v, unit, bean }: { k: string; v: string; unit?: string; bean?: boolean }) {
  return (
    <div className="min-w-0 rounded-md bg-surface-2/80 px-2.5 py-1">
      <dt className="truncate text-[11px] leading-4 text-fg-3">{k}</dt>
      <dd className="mt-0.5 flex min-w-0 items-center gap-1 leading-5">
        <span className="num truncate text-[15px] font-semibold text-fg">{v}</span>
        {unit && <span className="shrink-0 text-[11px] text-fg-3">{unit}</span>}
        {bean && <WxBean size={16} className="shrink-0" />}
      </dd>
    </div>
  )
}

/**
 * 作品实时大盘：超大字号总作品数 + 紧凑网格（总时长、单片均长、日均产出 / 总消耗、单片均消耗）。
 * 区间包含今天时为实时模式：新作品陆续入库，总数与派生指标同步增长（父级按区间重置）。
 */
export function LiveBoard({ sum, live, className }: { sum: Summary; live: boolean; className?: string }) {
  const [extra, setExtra] = useState(0)
  useEffect(() => {
    if (!live) return
    const t = window.setInterval(() => Math.random() < 0.5 && setExtra((x) => x + 1), 6000)
    return () => clearInterval(t)
  }, [live])
  const avgDur = sum.works ? sum.dur / sum.works : 24
  const avgBeans = sum.works ? sum.beans / sum.works : 48
  const works = sum.works + extra
  const dur = sum.dur + extra * avgDur
  const beans = sum.beans + extra * avgBeans
  const [hours, unit] = fmtHours(dur)
  // 上期样本过少（如凌晨的「今天」）时不显示环比，避免 -100% 之类的噪声
  const delta = sum.prevWorks >= 5 ? (works - sum.prevWorks) / sum.prevWorks : null
  return (
    <Card title="作品实时大盘" tools={<LiveBadge live={live} />} className={className} clip>
      {/* 尺寸容器：总数字号按剩余高度伸缩；高度不足时次要数据切换为两列单行（.ck-live / .ck-stats，见页面 CSS） */}
      <div className="ck-live flex min-h-0 flex-1 flex-col justify-between gap-3">
        <div className="flex min-w-0 items-end gap-3">
          <span key={works} className="ck-big ck-tick num shrink-0 leading-none font-bold tracking-[-0.02em] text-fg">
            {fmtInt(works)}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 pb-0.5">
            <span className="text-[12px] text-fg-3">总作品数</span>
            {delta !== null && (
              <span className={`inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap ${delta >= 0 ? 'text-success' : 'text-danger'}`}>
                {delta >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                <span className="num">
                  {delta >= 0 ? '+' : ''}
                  {dec(delta * 100)}%
                </span>
                <span className="font-normal text-fg-3">较上期</span>
              </span>
            )}
          </span>
        </div>
        <dl className="ck-stats shrink-0">
          <Stat k="总时长" v={hours} unit={unit} />
          <Stat k="单片均长" v={works ? dec(dur / works) : '0'} unit="秒" />
          <Stat k="日均产出" v={sum.days ? dec(works / sum.days) : '0'} unit="个" />
          <Stat k="总消耗" v={fmtWan(beans)} bean />
          <Stat k="单片均消耗" v={works ? dec(beans / works) : '0'} bean />
        </dl>
      </div>
    </Card>
  )
}

/* ================= 左中：产出趋势 ================= */
function LineLegend({ items }: { items: { k: string; c: string }[] }) {
  return (
    <div className="flex items-center gap-3 text-[11px] text-fg-2">
      {items.map((i) => (
        <span key={i.k} className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full" style={{ background: i.c }} />
          {i.k}
        </span>
      ))}
    </div>
  )
}

export function TrendCard({ sum, className }: { sum: Summary; className?: string }) {
  const t = sum.trend
  const series = [
    { k: '素材数量', d: t.materials, c: CHART_COLORS[1] },
    { k: '作品数量', d: t.works, c: CHART_COLORS[0] },
  ]
  return (
    <Card title="产出趋势" meta={t.hourly ? '按小时' : '按日'} tools={<LineLegend items={series} />} className={className}>
      {sum.works || sum.materials ? <AreaTrend labels={t.labels} series={series} fmt={fmtInt} /> : <Blank text="暂无产出" sub="所选时间范围内没有素材与作品记录" />}
    </Card>
  )
}

/* ================= 左下：资产管理 ================= */
/** 资产类型配色：商品 / 数字人与元素分类色（pink / blue）一致，其余按图表色板 */
const ASSET_COLORS = [0, 2, 4, 1, 3, 5].map((i) => CHART_COLORS[i])

export function AssetPanel({ assets, className }: { assets: { k: string; v: number }[]; className?: string }) {
  const [hi, setHi] = useState<number | null>(null)
  const data = assets.map((a, i) => ({ ...a, c: ASSET_COLORS[i] }))
  const sum = data.reduce((x, d) => x + d.v, 0)
  return (
    <Card title="资产管理" meta={sum ? `${data.length} 类资产` : undefined} className={className}>
      {sum ? (
        <>
          <DonutRing data={data} hi={hi} onHi={setHi} label="总资产数" fmt={fmtInt} />
          <ul className="mt-3 grid shrink-0 grid-cols-2 gap-x-2 gap-y-0.5">
            {data.map((d, i) => (
              <li key={d.k} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className={`flex min-w-0 cursor-default items-center gap-1.5 rounded-sm px-2 py-1 transition-colors ${hi === i ? 'bg-surface-2' : ''}`}>
                <span className="size-2 shrink-0 rounded-full" style={{ background: d.c }} />
                <span className="min-w-0 flex-1 truncate text-[12px] text-fg-2">{d.k}</span>
                <span className="num text-[12px] text-fg">{fmtInt(d.v)}</span>
                <span className="num w-9 shrink-0 text-right text-[11px] text-fg-3">{((d.v / sum) * 100).toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Blank text="暂无资产" sub="企业开通后上传的素材将在这里统计" />
      )}
    </Card>
  )
}

/* ================= 中下：作品投入产出 ================= */
function BarLegend({ items }: { items: { k: string; c: string }[] }) {
  return (
    <div className="flex items-center gap-4 text-[11px] text-fg-2">
      {items.map((i, n) => (
        <span key={i.k} className="flex items-center gap-1.5">
          <span className="size-2 rounded-xs" style={{ background: i.c }} />
          {i.k}
          <span className="text-fg-3">{n ? '右轴' : '左轴'}</span>
        </span>
      ))}
    </div>
  )
}

export function FnBars({ sum, className }: { sum: Summary; className?: string }) {
  const a: BarSeries = { k: '产出数量', d: sum.fnWorks, c: CHART_COLORS[0], fmt: (v) => `${fmtInt(v)} 个` }
  const b: BarSeries = { k: '消耗影豆', d: sum.fnBeans, c: CHART_COLORS[5], fmt: (v) => `${fmtInt(v)} 影豆` }
  return (
    <Card title="作品投入产出" meta="各功能产出数量 vs 影豆消耗" tools={<BarLegend items={[a, b]} />} className={className}>
      {sum.works ? (
        <DualBars labels={FUNCS.map((f) => f.name)} a={a} b={b} ratio={(x, y) => ({ k: '单片消耗', v: x ? `${dec(y / x)} 影豆` : '—' })} />
      ) : (
        <Blank text="暂无投入产出数据" sub="所选时间范围内各功能均无产出" />
      )}
    </Card>
  )
}

/* ================= 右上：需要关注 ================= */
const DOT = { danger: 'bg-danger ring-4 ring-danger/15', warning: 'bg-warning ring-4 ring-warning/15', idle: 'bg-fg-3 ring-4 ring-fg-3/10' }
const VALUE = { danger: 'text-danger', warning: 'text-warning', idle: 'text-fg-3' }

export function AlertsCard({ alerts, className }: { alerts: Alert[]; className?: string }) {
  return (
    <Card
      title="需要关注"
      meta={
        alerts.length ? (
          <>
            <span className="num text-fg-2">{alerts.length}</span> 项
          </>
        ) : undefined
      }
      className={className}
      clip
    >
      {alerts.length ? (
        <ul className="scroll-hover -mr-1 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
          {alerts.map((a) => (
            <li key={a.id} className="flex shrink-0 items-center gap-3 rounded-md bg-surface-2/80 px-3 py-2">
              <span className={`size-2 shrink-0 rounded-full ${DOT[a.level]}`} />
              <span className="min-w-0 flex-1 truncate text-[13px] text-fg-2">
                <span className="font-semibold text-fg">{a.who}</span> {a.text}
              </span>
              {a.value && <span className={`num shrink-0 text-[12px] ${VALUE[a.level]}`}>{a.value}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <Blank icon={<CheckCircle2 size={20} />} text="一切正常" sub="暂无需要关注的账号" />
      )}
    </Card>
  )
}

/* ================= 右下：员工效能榜 ================= */
const SLOTS = 8
const AVATAR = ['bg-accent-soft text-accent', 'bg-blue/15 text-blue', 'bg-pink/15 text-pink', 'bg-success/15 text-success', 'bg-warning/15 text-warning', 'bg-violet/15 text-violet']
/** 头像 · 姓名 / 部门 · 投入影豆 · 产出数量 · 带来收益 */
const COLS = 'grid grid-cols-[28px_minmax(0,1fr)_44px_32px_52px] items-center gap-x-2'

function StaffItem({ r, rank, ratio }: { r: StaffRow; rank: number; ratio: number }) {
  return (
    <li className={`${COLS} relative min-h-0 flex-1 basis-0 overflow-hidden rounded-md bg-surface-2/80 px-3`}>
      <span className={`relative grid size-7 place-items-center rounded-full text-[12px] font-semibold ${AVATAR[STAFF.indexOf(r.s) % AVATAR.length]}`}>
        {r.s.name[0]}
        <span className="absolute -top-1 -left-1">
          <span className={`num grid size-4 place-items-center rounded-full text-[10px] font-bold ${rank <= 3 ? 'rank-hot text-white' : 'bg-surface-3 text-fg-2'}`}>{rank}</span>
        </span>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium text-fg">{r.s.name}</span>
        <span className="block truncate text-[11px] text-fg-3">{r.s.dept}</span>
      </span>
      <span className="num text-right text-[12px] text-fg-2">{fmtWan(r.beans)}</span>
      <span className="num text-right text-[12px] text-fg-2">{fmtInt(r.works)}</span>
      <span className="num truncate text-right text-[13px] font-semibold text-fg">¥{fmtWan(r.revenue)}</span>
      {/* 收益占榜首的比例 */}
      <span aria-hidden className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-accent/70 to-accent/10" style={{ width: `${Math.max(4, ratio * 100)}%` }} />
    </li>
  )
}

/** 员工骨架占位卡：与数据卡同尺寸同结构，员工不满 8 人时补满剩余槽位 */
function StaffGhost() {
  return (
    <li aria-hidden className={`${COLS} min-h-0 flex-1 basis-0 rounded-md bg-surface-2/40 px-3`}>
      <span className="skeleton size-7 rounded-full opacity-50" />
      <span className="flex flex-col gap-1.5">
        <span className="skeleton h-2.5 w-14 rounded-full opacity-50" />
        <span className="skeleton h-2 w-9 rounded-full opacity-30" />
      </span>
      <span className="skeleton ml-auto h-2.5 w-8 rounded-full opacity-40" />
      <span className="skeleton ml-auto h-2.5 w-5 rounded-full opacity-40" />
      <span className="skeleton ml-auto h-2.5 w-10 rounded-full opacity-40" />
    </li>
  )
}

/** 员工效能榜：固定 8 个等高槽位，按带来收益排序；不足 8 人时用骨架占位卡补齐，已有数据卡不拉伸 */
export function StaffBoard({ rows, className }: { rows: StaffRow[]; className?: string }) {
  const top = rows.slice(0, SLOTS)
  const max = Math.max(1, ...top.map((r) => r.revenue))
  return (
    <Card
      title="员工效能榜"
      meta="按带来收益排序"
      tools={
        <span className="text-[12px] text-fg-3">
          <span className="num text-fg-2">{rows.length}</span> / {STAFF.length} 人有产出
        </span>
      }
      className={className}
      clip
    >
      <div className={`${COLS} mb-1.5 shrink-0 px-3 text-[11px] text-fg-3`}>
        <span className="col-span-2">员工</span>
        <span className="text-right">投入影豆</span>
        <span className="text-right">产出</span>
        <span className="text-right">带来收益</span>
      </div>
      <ol className="relative flex min-h-0 flex-1 flex-col gap-1.5">
        {Array.from({ length: SLOTS }, (_, i) => (top[i] ? <StaffItem key={top[i].s.id} r={top[i]} rank={i + 1} ratio={top[i].revenue / max} /> : <StaffGhost key={`ghost-${i}`} />))}
        {!top.length && <li className="absolute inset-0 grid place-items-center text-[13px] text-fg-3">所选时间范围内暂无员工产出</li>}
      </ol>
    </Card>
  )
}
