import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react"
import {
  CHART_COLORS,
  Btn,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  WxBean,
} from "@/aurora-kit"
import { navigate } from "@/app/router"
import { setProfileSection } from "@/app/user"
import { Seg } from "@/pages/ad-compass/parts"
import { AreaTrend, Bars, DonutRing, type BarSeries } from "./charts"
import {
  FUNCS,
  STAFF,
  dec,
  fmtHours,
  fmtInt,
  fmtWan,
  type Alert,
  type StaffRow,
  type Summary,
} from "./data"

/* ================= 面板外壳 ================= */
/**
 * 驾驶舱面板：默认不透明 surface 底；glass 为毛玻璃（--glass 半透明底 ≈ surface 62% + 20px 背景模糊，透出底层幽灵卡片）+ 卡片阴影（无描边），顶部一道主题色受光边；内边距随视口高度在 12–20 之间缩放。
 * 内容区为纵向 flex，子项用 flex-1 / min-h-0 分配剩余高度。
 */
export function Card({
  title,
  meta,
  tools,
  children,
  className = "",
  clip,
  glass,
  onOpen,
  label,
}: {
  title?: ReactNode
  meta?: ReactNode
  tools?: ReactNode
  children: ReactNode
  className?: string
  clip?: boolean
  glass?: boolean
  onOpen?: () => void
  label?: string
}) {
  return (
    <section
      {...openProps(onOpen, label)}
      className={`relative flex min-h-0 min-w-0 flex-col rounded-lg p-[clamp(12px,1.8vh,20px)] shadow-[var(--shadow-card)] ${
        glass ? "bg-[var(--glass)] backdrop-blur-[20px]" : "bg-surface"
      } ${clip ? "overflow-hidden" : ""} ${className}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
      />
      {title && (
        <header className="mb-[clamp(8px,1.3vh,12px)] flex min-h-5 shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-2">
            <h2 className="shrink-0 text-[14px] font-semibold tracking-[-0.01em] text-fg">
              {title}
            </h2>
            {meta && (
              <span className="truncate text-[12px] text-fg-3">{meta}</span>
            )}
          </div>
          {tools && (
            <div className="flex shrink-0 items-center gap-2">{tools}</div>
          )}
        </header>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  )
}

/** 可下钻的卡片：整卡可点击 / 回车打开数据下钻弹窗；悬浮时卡片阴影加深并显示手型 */
export function openProps(onOpen?: () => void, label?: string) {
  if (!onOpen) return {}
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label ? `查看${label}明细` : undefined,
    onClick: onOpen,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) =>
      (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen()),
    "data-drill": "",
  }
}

/** 面板内空态 */
export function Blank({
  icon,
  text,
  sub,
}: {
  icon?: ReactNode
  text: string
  sub?: string
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center">
      {icon && (
        <span className="mb-1 grid size-10 place-items-center rounded-full bg-surface-2 text-fg-3">
          {icon}
        </span>
      )}
      <div className="text-[13px] font-medium text-fg-2">{text}</div>
      {sub && <div className="text-[12px] text-fg-3">{sub}</div>}
    </div>
  )
}

/* ================= 左上：作品实时大盘 ================= */
/** 次级数据列：主数据（标签 + 数值）+ 副数据小字 */
function SubStat({
  k,
  v,
  unit,
  bean,
  sub,
}: {
  k: string
  v: string
  unit?: string
  bean?: boolean
  sub: ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-fg-3">{k}</dt>
      <dd className="mt-0.5 flex items-center gap-1 whitespace-nowrap">
        <span className="num text-[16px] font-semibold text-fg">{v}</span>
        {unit && <span className="text-[11px] text-fg-3">{unit}</span>}
        {bean && <WxBean size={16} className="shrink-0" />}
      </dd>
      <dd className="mt-0.5 truncate text-[11px] text-fg-3">{sub}</dd>
    </div>
  )
}

/**
 * 作品实时大盘（无标题行，高度自适应）：「作品总数」小字 + 大数字，右侧并排涨跌标签与日均产出；细分割线下两列次级数据（时长 / 影豆）。
 * 区间包含今天时为实时模式：新作品陆续入库，总数与派生指标同步增长（父级按区间重置）。
 */
export function LiveBoard({
  sum,
  live,
  className,
  onOpen,
}: {
  sum: Summary
  live: boolean
  className?: string
  onOpen?: () => void
}) {
  const [extra, setExtra] = useState(0)
  useEffect(() => {
    if (!live) return
    const t = window.setInterval(
      () => Math.random() < 0.5 && setExtra((x) => x + 1),
      6000,
    )
    return () => clearInterval(t)
  }, [live])
  const avgDur = sum.works ? sum.dur / sum.works : 24
  const avgBeans = sum.works ? sum.beans / sum.works : 48
  const works = sum.works + extra
  const dur = sum.dur + extra * avgDur
  const beans = sum.beans + extra * avgBeans
  const [hours, unit] = fmtHours(dur)
  // 上期样本过少（如凌晨的「今天」）时不显示环比
  const delta =
    sum.prevWorks >= 5 ? (works - sum.prevWorks) / sum.prevWorks : null
  return (
    <Card className={className} clip glass onOpen={onOpen} label="作品实时大盘">
      <div className="text-[12px] text-fg-3">
        作品总数
        {live && (
          <span
            className="ml-2 inline-block size-1.5 rounded-full bg-success align-middle motion-safe:animate-pulse"
            title="实时更新中"
          />
        )}
      </div>
      {/* 大数字右侧：涨跌标签在上、日均产出在下，整体与大数字底部对齐 */}
      <div className="mt-1.5 flex min-w-0 items-end gap-3">
        <span
          key={works}
          className="ck-tick num shrink-0 text-[clamp(34px,5.6vh,48px)] leading-[0.85] font-bold tracking-[-0.02em] text-fg"
        >
          {fmtInt(works)}
        </span>
        <span className="flex min-w-0 flex-col items-start gap-1">
          {delta !== null && (
            <span
              className={`num inline-flex h-5 items-center gap-1 rounded-xs px-1.5 text-[12px] font-semibold ${
                delta >= 0
                  ? "bg-success/15 text-success"
                  : "bg-danger/15 text-danger"
              }`}
            >
              {delta >= 0 ? (
                <TrendingUp size={16} />
              ) : (
                <TrendingDown size={16} />
              )}
              {delta >= 0 ? "+" : ""}
              {dec(delta * 100)}%
            </span>
          )}
          <span className="truncate text-[12px] leading-none text-fg-3">
            日均产出{" "}
            <span className="num text-fg-2">
              {sum.days ? dec(works / sum.days) : "0"}
            </span>
            个
          </span>
        </span>
      </div>
      <dl className="mt-[clamp(10px,1.6vh,16px)] grid grid-cols-2 gap-4 border-t border-line pt-[clamp(8px,1.2vh,12px)]">
        <SubStat
          k="总时长"
          v={hours}
          unit={unit}
          sub={
            <>
              单片均时长{" "}
              <span className="num text-fg-2">
                {works ? dec(dur / works) : "0"}
              </span>{" "}
              秒
            </>
          }
        />
        <SubStat
          k="总消耗影豆"
          v={fmtWan(beans)}
          bean
          sub={
            <>
              单片均消耗{" "}
              <span className="num text-fg-2">
                {works ? dec(beans / works) : "0"}
              </span>{" "}
              影豆
            </>
          }
        />
      </dl>
    </Card>
  )
}

/* ================= 产出 / 素材趋势 ================= */

/** 作品产出趋势（左栏）：单系列面积图 */
export function WorksTrend({
  sum,
  className,
}: {
  sum: Summary
  className?: string
}) {
  const t = sum.trend
  return (
    <Card
      title="作品产出趋势"
      meta={t.hourly ? "按小时" : "按日"}
      className={className}
      glass
    >
      {sum.works ? (
        <AreaTrend
          labels={t.labels}
          series={[{ k: "作品数量", d: t.works, c: CHART_COLORS[0] }]}
          fmt={fmtInt}
        />
      ) : (
        <Blank text="暂无产出" sub="所选时间范围内没有作品记录" />
      )}
    </Card>
  )
}

/** 素材增长趋势（右栏，资产管理下方）：单系列面积图 */
export function MaterialTrend({
  sum,
  className,
}: {
  sum: Summary
  className?: string
}) {
  const t = sum.trend
  return (
    <Card
      title="资产增长趋势"
      meta={t.hourly ? "按小时" : "按日"}
      className={className}
      glass
    >
      {sum.materials ? (
        <AreaTrend
          labels={t.labels}
          series={[{ k: "新增素材", d: t.materials, c: CHART_COLORS[1] }]}
          fmt={fmtInt}
        />
      ) : (
        <Blank text="暂无新增素材" sub="所选时间范围内没有素材记录" />
      )}
    </Card>
  )
}

/* ================= 右上：资产管理 ================= */
/** 资产类型配色：商品 / 数字人与元素分类色（pink / blue）一致，其余按图表色板 */
const ASSET_COLORS = [0, 2, 4, 1, 3, 5].map((i) => CHART_COLORS[i])

export function AssetPanel({
  assets,
  className,
  onOpen,
}: {
  assets: { k: string; v: number }[]
  className?: string
  onOpen?: () => void
}) {
  const [hi, setHi] = useState<number | null>(null)
  const data = assets.map((a, i) => ({ ...a, c: ASSET_COLORS[i] }))
  const sum = data.reduce((x, d) => x + d.v, 0)
  return (
    <Card
      title="资产管理"
      meta={sum ? `${data.length} 类资产` : undefined}
      className={className}
      glass
      onOpen={onOpen}
      label="资产管理"
    >
      {sum ? (
        <>
          <DonutRing
            data={data}
            hi={hi}
            onHi={setHi}
            label="总资产数"
            fmt={fmtInt}
          />
          <ul className="mt-3 grid shrink-0 grid-cols-2 gap-x-2 gap-y-0.5">
            {data.map((d, i) => (
              <li
                key={d.k}
                onMouseEnter={() => setHi(i)}
                onMouseLeave={() => setHi(null)}
                className={`flex min-w-0 cursor-default items-center gap-1.5 rounded-sm px-2 py-1 transition-colors ${
                  hi === i ? "bg-surface-2" : ""
                }`}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: d.c }}
                />
                <span className="min-w-0 flex-1 truncate text-[12px] text-fg-2">
                  {d.k}
                </span>
                <span className="num text-[12px] text-fg">{fmtInt(d.v)}</span>
                <span className="num w-9 shrink-0 text-right text-[11px] text-fg-3">
                  {((d.v / sum) * 100).toFixed(1)}%
                </span>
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

const FN_TABS = [
  { k: "works", name: "产出数量" },
  { k: "beans", name: "消耗影豆" },
] as const

/** 作品投入产出：右上选项卡切换「产出数量 / 消耗影豆」，单柱图（每个功能一根宽柱） */
export function FnBars({
  sum,
  className,
  onOpen,
}: {
  sum: Summary
  className?: string
  onOpen?: () => void
}) {
  const [tab, setTab] = useState<typeof FN_TABS[number]["k"]>("works")
  const s: BarSeries =
    tab === "works"
      ? {
          k: "产出数量",
          d: sum.fnWorks,
          c: CHART_COLORS[0],
          fmt: (v) => `${fmtInt(v)} 个`,
        }
      : {
          k: "消耗影豆",
          d: sum.fnBeans,
          c: CHART_COLORS[5],
          fmt: (v) => `${fmtInt(v)} 影豆`,
        }
  // 选项卡点击不触发整卡的数据下钻
  const tools = (
    <span
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Seg
        options={FN_TABS}
        value={tab}
        onChange={setTab}
        label="投入产出指标"
      />
    </span>
  )
  return (
    <Card
      title="作品投入产出"
      tools={tools}
      className={className}
      onOpen={onOpen}
      label="作品投入产出"
    >
      {sum.works ? (
        <Bars
          labels={FUNCS.map((f) => f.name)}
          s={s}
          extra={(i) => ({
            k: "单片消耗",
            v: sum.fnWorks[i]
              ? `${dec(sum.fnBeans[i] / sum.fnWorks[i])} 影豆`
              : "—",
          })}
        />
      ) : (
        <Blank text="暂无投入产出数据" sub="所选时间范围内各功能均无产出" />
      )}
    </Card>
  )
}

/* ================= 右上：需要关注 ================= */
export const DOT = {
  danger: "bg-danger ring-[3px] ring-danger/20",
  warning: "bg-warning ring-[3px] ring-warning/20",
  idle: "bg-fg-3 ring-[3px] ring-fg-3/15",
}
export const VALUE = {
  danger: "text-danger",
  warning: "text-warning",
  idle: "text-fg-3",
}

/** 告警行高与间距：容器固定显示 4.5 行（第 5 行露出一半），其余内部滚动，底部渐隐提示可滑动 */
const ALERT_ROW = 32
const ALERT_GAP = 6
const ALERT_VIEW = ALERT_ROW * 4.5 + ALERT_GAP * 4
const ALERT_FADE = "linear-gradient(180deg, black 78%, transparent)"

/** 告警区：无标题行；每条告警为独立的淡底圆角小卡片，左对齐纵向排列 */
export function AlertsCard({
  alerts,
  className = "",
  onOpen,
}: {
  alerts: Alert[]
  className?: string
  onOpen?: () => void
}) {
  return (
    <Card
      className={`shrink-0 ${className}`}
      clip
      onOpen={onOpen}
      label="告警信息"
    >
      {alerts.length ? (
        <ul
          aria-label={`需要关注 ${alerts.length} 项`}
          className="scroll-hover -mr-1 overflow-y-auto overscroll-contain pr-1"
          style={{
            height: ALERT_VIEW,
            maskImage: alerts.length > 4 ? ALERT_FADE : undefined,
            WebkitMaskImage: alerts.length > 4 ? ALERT_FADE : undefined,
          }}
        >
          {alerts.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-2.5 rounded-sm bg-surface-2/70 px-3 text-[12px]"
              style={{ height: ALERT_ROW, marginBottom: ALERT_GAP }}
            >
              <span
                className={`size-1.5 shrink-0 rounded-full ${DOT[a.level]}`}
              />
              <span className="min-w-0 flex-1 truncate text-fg-2">
                <span className="font-semibold text-fg">{a.who}</span> {a.text}
              </span>
              {a.value && (
                <span className={`num shrink-0 ${VALUE[a.level]}`}>
                  {a.value}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="flex items-center gap-2.5 text-[13px] text-fg-2"
          style={{ height: ALERT_VIEW }}
        >
          <CheckCircle2 size={16} className="text-success" />
          一切正常，暂无需要关注的事项
        </div>
      )}
    </Card>
  )
}

/* ================= 右下：员工效能榜（电子工牌） ================= */
const SLOTS = 8
/** 真实数据最多 6 人，其余槽位为空位骨架 */
export const FILLED = 6
export const AVATAR = [
  "bg-accent-soft text-accent",
  "bg-blue/15 text-blue",
  "bg-pink/15 text-pink",
  "bg-success/15 text-success",
  "bg-warning/15 text-warning",
  "bg-violet/15 text-violet",
]
type Status = "busy" | "queue" | "idle"
const STATUS: Record<Status, { name: string; dot: string }> = {
  busy: { name: "工作中", dot: "bg-success ring-2 ring-success/20" },
  queue: { name: "排队中", dot: "bg-warning ring-2 ring-warning/20" },
  idle: { name: "空闲", dot: "bg-fg-3" },
}
/** 活跃状态（示例）：长期无产出为空闲，其余按员工固定分配；接入后替换为实时任务状态 */
const statusOf = (r: StaffRow): Status =>
  r.s.idle
    ? "idle"
    : (["busy", "busy", "queue", "busy", "idle", "queue"] as const)[
        STAFF.indexOf(r.s) % 6
      ]

function Badge({ r }: { r: StaffRow }) {
  const st = STATUS[statusOf(r)]
  return (
    <li className="flex h-16 shrink-0 items-center justify-between gap-3 overflow-hidden rounded-lg bg-surface px-4 shadow-[var(--shadow-card)]">
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold ${AVATAR[STAFF.indexOf(r.s) % AVATAR.length]}`}
        >
          {r.s.name[0]}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-medium text-fg">
            {r.s.name}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg-3">
            <span className={`size-1.5 shrink-0 rounded-full ${st.dot}`} />
            {st.name}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="num block text-[20px] leading-tight font-bold text-fg">
          ¥{fmtWan(r.revenue)}
        </span>
        <span className="num block text-[11px] whitespace-nowrap text-fg-3">
          投入 {fmtInt(r.beans)} · 产出 {fmtInt(r.works)}
        </span>
      </span>
    </li>
  )
}

/** 空位骨架：与工牌同结构 */
function BadgeVacant({ dim }: { dim?: boolean }) {
  return (
    <li
      aria-hidden
      className={`flex h-16 shrink-0 items-center justify-between gap-3 rounded-lg bg-surface/70 px-4 transition-opacity duration-300 ${dim ? "opacity-20" : ""}`}
    >
      <span className="flex items-center gap-2.5">
        <span className="skeleton size-10 rounded-full opacity-50" />
        <span className="flex flex-col gap-1.5">
          <span className="skeleton h-2.5 w-12 rounded-full opacity-50" />
          <span className="skeleton h-2 w-8 rounded-full opacity-30" />
        </span>
      </span>
      <span className="flex flex-col items-end gap-1.5">
        <span className="skeleton h-3 w-14 rounded-full opacity-50" />
        <span className="skeleton h-2 w-20 rounded-full opacity-30" />
      </span>
    </li>
  )
}

/**
 * 员工效能榜（无标题、无外层卡片，左栏底部）：8 个固定高度（64）工牌，超出区域高度时内部纵向滚动；按带来收益排序，前 6 个为员工，其余为空位骨架。
 * 空状态：无员工数据，或当前时间范围内所有人产出均为 0 时，骨架整体弱化（20% 不透明度），中央悬浮提示 + 「去团队管理」入口；此时不响应下钻。
 */
export function StaffBoard({
  rows,
  className = "",
  onOpen,
}: {
  rows: StaffRow[]
  className?: string
  onOpen?: () => void
}) {
  const empty = !rows.length || rows.every((r) => !r.works)
  const top = empty ? [] : rows.slice(0, FILLED)
  const goTeam = () => (setProfileSection("team"), navigate("profile"))
  return (
    <ol
      {...(empty ? {} : openProps(onOpen, "员工效能"))}
      aria-label="员工效能榜（按带来收益排序）"
      className={`scroll-hover relative flex min-h-0 flex-col gap-[clamp(6px,1vh,10px)] overscroll-contain ${empty ? "overflow-hidden" : "overflow-y-auto"} ${className}`}
    >
      {Array.from({ length: SLOTS }, (_, i) =>
        top[i] ? (
          <Badge key={top[i].s.id} r={top[i]} />
        ) : (
          <BadgeVacant key={`vacant-${i}`} dim={empty} />
        ),
      )}
      {empty && (
        <li className="anim-fade-up absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent shadow-[var(--glow-accent)]">
            <UserPlus size={24} />
          </span>
          <p className="mt-4 text-[16px] font-semibold text-fg">暂无员工效能数据</p>
          <p className="mt-1.5 max-w-[280px] text-[12px] leading-relaxed text-fg-3">邀请成员开通子账号后，这里将展示他们的投入与产出情况</p>
          <Btn v="secondary" s="sm" className="mt-4" onClick={goTeam}>
            去团队管理
          </Btn>
        </li>
      )}
    </ol>
  )
}
