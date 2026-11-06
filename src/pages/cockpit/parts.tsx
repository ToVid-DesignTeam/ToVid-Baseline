import { useEffect, useState, type ReactNode } from 'react'
import { CHART_COLORS, CheckCircle2, TrendingDown, TrendingUp, WxBean } from '@/aurora-kit'
import { AreaTrend, DonutRing, DualBars, type BarSeries } from './charts'
import { FUNCS, STAFF, dec, fmtHours, fmtInt, fmtWan, type Alert, type StaffRow, type Summary } from './data'

/* ================= 面板外壳 ================= */
/**
 * 驾驶舱面板：surface 底 + 卡片阴影（无描边），顶部一道主题色受光边；内边距随视口高度在 12–20 之间缩放。
 * 内容区为纵向 flex，子项用 flex-1 / min-h-0 分配剩余高度。
 */
export function Card({ title, meta, tools, children, className = '', clip }: { title?: ReactNode; meta?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string; clip?: boolean }) {
  return (
    <section className={`relative flex min-h-0 min-w-0 flex-col rounded-lg bg-surface/90 p-[clamp(12px,1.8vh,20px)] shadow-[var(--shadow-card)] ${clip ? 'overflow-hidden' : ''} ${className}`}>
      <span aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
      {title && (
      <header className="mb-[clamp(8px,1.3vh,12px)] flex min-h-5 shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="shrink-0 text-[14px] font-semibold tracking-[-0.01em] text-fg">{title}</h2>
          {meta && <span className="truncate text-[12px] text-fg-3">{meta}</span>}
        </div>
        {tools && <div className="flex shrink-0 items-center gap-2">{tools}</div>}
      </header>
      )}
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

/** 大字旁的副指标：标签 + 数值 + 单位，单行紧凑 */
function Aside({ k, v, unit }: { k: string; v: string; unit: string }) {
  return (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <dt className="text-[11px] text-fg-3">{k}</dt>
      <dd className="num text-[13px] font-semibold text-fg-2">
        {v}
        <span className="ml-0.5 text-[11px] font-normal text-fg-3">{unit}</span>
      </dd>
    </div>
  )
}

/**
 * 作品实时大盘：总作品数大字 + 旁侧副指标（总时长、日均产出、环比）；底部细分割线下为影豆消耗。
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
  // 上期样本过少（如凌晨的「今天」）时不显示环比
  const delta = sum.prevWorks >= 5 ? (works - sum.prevWorks) / sum.prevWorks : null
  return (
    <Card title="作品实时大盘" tools={<LiveBadge live={live} />} className={className} clip>
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
        <div className="flex min-w-0 items-end gap-4">
          <div className="shrink-0">
            <div className="text-[12px] text-fg-3">总作品数</div>
            <span key={works} className="ck-tick num mt-1 block text-[clamp(28px,5.2vh,48px)] leading-none font-bold tracking-[-0.02em] text-fg">
              {fmtInt(works)}
            </span>
          </div>
          <dl className="flex min-w-0 flex-col gap-1 pb-0.5">
            <Aside k="总时长" v={hours} unit={unit} />
            <Aside k="日均产出" v={sum.days ? dec(works / sum.days) : '0'} unit="个" />
            {delta !== null && (
              <span className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${delta >= 0 ? 'text-success' : 'text-danger'}`}>
                {delta >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                <span className="num">
                  {delta >= 0 ? '+' : ''}
                  {dec(delta * 100)}%
                </span>
                <span className="font-normal text-fg-3">较上期</span>
              </span>
            )}
          </dl>
        </div>
        <dl className="grid shrink-0 grid-cols-2 gap-3 border-t border-line pt-[clamp(8px,1.2vh,12px)]">
          {[
            ['总消耗影豆', fmtWan(beans)],
            ['单片均消耗', works ? dec(beans / works) : '0'],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11px] text-fg-3">{k}</dt>
              <dd className="mt-0.5 flex items-center gap-1">
                <span className="num text-[16px] font-semibold text-fg">{v}</span>
                <WxBean size={16} className="shrink-0" />
              </dd>
            </div>
          ))}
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

/** 告警区：无标题行，最多 3 行带色点的极简告警（红 失败率 · 黄 消耗 · 灰 无产出） */
export function AlertsCard({ alerts, className }: { alerts: Alert[]; className?: string }) {
  const rows = alerts.slice(0, 3)
  return (
    <Card className={className} clip>
      {rows.length ? (
        <ul aria-label={`需要关注 ${alerts.length} 项`} className="flex min-h-0 flex-1 flex-col justify-center gap-[clamp(4px,0.8vh,8px)]">
          {rows.map((a) => (
            <li key={a.id} className="flex min-w-0 items-center gap-2.5 text-[13px]">
              <span className={`size-2 shrink-0 rounded-full ${DOT[a.level]}`} />
              <span className="min-w-0 flex-1 truncate text-fg-2">
                <span className="font-semibold text-fg">{a.who}</span> {a.text}
              </span>
              {a.value && <span className={`num shrink-0 text-[12px] ${VALUE[a.level]}`}>{a.value}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 items-center gap-2.5 text-[13px] text-fg-2">
          <CheckCircle2 size={16} className="text-success" />
          一切正常，暂无需要关注的账号
        </div>
      )}
    </Card>
  )
}

/* ================= 右下：员工效能榜（电子工牌） ================= */
const SLOTS = 6
const AVATAR = ['bg-accent-soft text-accent', 'bg-blue/15 text-blue', 'bg-pink/15 text-pink', 'bg-success/15 text-success', 'bg-warning/15 text-warning', 'bg-violet/15 text-violet']
type Status = 'busy' | 'queue' | 'idle'
const STATUS: Record<Status, { name: string; dot: string }> = {
  busy: { name: '工作中', dot: 'bg-success ring-2 ring-success/20' },
  queue: { name: '排队中', dot: 'bg-warning ring-2 ring-warning/20' },
  idle: { name: '空闲', dot: 'bg-fg-3' },
}
/** 活跃状态（示例）：长期无产出为空闲，其余按员工固定分配；接入后替换为实时任务状态 */
const statusOf = (r: StaffRow): Status => (r.s.idle ? 'idle' : (['busy', 'busy', 'queue', 'busy', 'idle', 'queue'] as const)[STAFF.indexOf(r.s) % 6])

function Badge({ r, rank, ratio }: { r: StaffRow; rank: number; ratio: number }) {
  const st = STATUS[statusOf(r)]
  return (
    <li className="relative flex min-h-0 flex-1 basis-0 items-center gap-3 overflow-hidden rounded-md bg-surface-2/80 px-3">
      {/* 工牌左侧挂绳孔式色条 */}
      <span aria-hidden className={`absolute inset-y-2 left-0 w-0.5 rounded-full ${rank <= 3 ? 'bg-accent' : 'bg-line-2'}`} />
      <span className={`relative grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${AVATAR[STAFF.indexOf(r.s) % AVATAR.length]}`}>
        {r.s.name[0]}
        <span className="absolute -top-1 -left-1">
          <span className={`num grid size-4 place-items-center rounded-full text-[10px] font-bold ${rank <= 3 ? 'rank-hot text-white' : 'bg-surface-3 text-fg-2'}`}>{rank}</span>
        </span>
      </span>
      <span className="w-16 min-w-0 shrink-0">
        <span className="block truncate text-[13px] font-medium text-fg">{r.s.name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg-3">
          <span className={`size-1.5 shrink-0 rounded-full ${st.dot}`} />
          {st.name}
        </span>
      </span>
      <span className="min-w-6 flex-1" title={`产能 ${fmtInt(r.works)} 个`}>
        <span className="block h-1 overflow-hidden rounded-full bg-surface-3">
          <span className="block h-full rounded-full bg-gradient-to-r from-accent/50 to-accent transition-[width] duration-500" style={{ width: `${Math.max(4, ratio * 100)}%` }} />
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="num block text-[16px] leading-tight font-bold text-fg">¥{fmtWan(r.revenue)}</span>
        <span className="num block text-[11px] whitespace-nowrap text-fg-3">
          投入 {fmtWan(r.beans)} · 产出 {fmtInt(r.works)}
        </span>
      </span>
    </li>
  )
}

/** 空位工牌：灰暗占位，进度条为空，数据为 0 */
function BadgeVacant() {
  return (
    <li aria-hidden className="relative flex min-h-0 flex-1 basis-0 items-center gap-3 overflow-hidden rounded-md bg-surface-2/40 px-3 opacity-60">
      <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-line" />
      <span className="size-8 shrink-0 rounded-full bg-surface-3" />
      <span className="w-16 shrink-0">
        <span className="block text-[13px] text-fg-3">虚位以待</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg-3">
          <span className="size-1.5 rounded-full bg-surface-3" />
          空闲
        </span>
      </span>
      <span className="min-w-6 flex-1">
        <span className="block h-1 rounded-full bg-surface-3" />
      </span>
      <span className="shrink-0 text-right">
        <span className="num block text-[16px] leading-tight font-bold text-fg-3">¥0</span>
        <span className="num block text-[11px] text-fg-3">投入 0 · 产出 0</span>
      </span>
    </li>
  )
}

/** 员工效能榜：固定 6 个等高工牌槽位，按带来收益排序；进度条为产能（产出数量相对榜内最高值）；不足 6 人以空位工牌补齐 */
export function StaffBoard({ rows, className }: { rows: StaffRow[]; className?: string }) {
  const top = rows.slice(0, SLOTS)
  const max = Math.max(1, ...top.map((r) => r.works))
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
      <ol className="flex min-h-0 flex-1 flex-col gap-[clamp(6px,0.9vh,8px)]">
        {Array.from({ length: SLOTS }, (_, i) => (top[i] ? <Badge key={top[i].s.id} r={top[i]} rank={i + 1} ratio={top[i].works / max} /> : <BadgeVacant key={`vacant-${i}`} />))}
      </ol>
    </Card>
  )
}
