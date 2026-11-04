import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  AuroraBg,
  Btn,
  CalendarDays,
  Clock,
  DateRangePicker,
  ExternalLink,
  FEED_CARD_EXTRA,
  FeedVideoCard,
  FeedVideoSkeleton,
  Heart,
  MasonryGrid,
  MediaDetail,
  PageTitle,
  Play,
  RectangleHorizontal,
  Tag,
  TopBar,
  WxHitReplicate,
  fmtRange,
  lastDays,
  toast,
  useGrid,
  type DateRange,
} from "@/aurora-kit"
import { useTitleFade } from "@/components/useTitleFade"
import {
  INSPOS,
  TODAY,
  fmtClock,
  fmtCount,
  fmtDate,
  thumb,
  type Inspo,
} from "./data"

/** 每批加载数量 */
const PAGE = 20
/** 加载中骨架卡片的比例（最多 8 张），模拟瀑布流高低错落 */
const SK_RATIOS = [9 / 16, 1, 3 / 4, 9 / 16, 4 / 3, 3 / 4, 9 / 16, 1]

/** 灵感中心（一级页面）：顶栏右侧日期范围筛选（默认近 7 天），左侧页面名称随标题区被顶栏遮挡的比例淡入（同精选作品）；顶部背景渐变飘逸（4 倍速）+ 标题区；下方瀑布流视频列表（分批懒加载，按播放数排名） */
export default function InspirationPage() {
  const { PAD } = useGrid()
  const [range, setRange] = useState<DateRange>(() => lastDays(7))
  const [cur, setCur] = useState<Inspo | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const fade = useTitleFade(root, title)

  const list = useMemo(
    () =>
      INSPOS.filter(
        (it) => TODAY - it.days >= range.from && TODAY - it.days <= range.to,
      ),
    [range],
  )

  return (
    <div ref={root} className="g-sec relative content-start pb-10">
      {/* 顶部背景：背景渐变飘逸 4 倍速，左右铺满内容区，底部渐隐过渡到页面背景 */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 h-[520px]"
        style={{
          left: -PAD,
          right: -PAD,
          WebkitMaskImage: "linear-gradient(to bottom, black 40%, transparent)",
          maskImage: "linear-gradient(to bottom, black 40%, transparent)",
        }}
      >
        <AuroraBg
          speed={4}
          veil="linear-gradient(180deg, color-mix(in srgb, var(--bg) 25%, transparent), color-mix(in srgb, var(--bg) 60%, transparent))"
        />
      </div>

      <TopBar
        left={
          <div
            aria-hidden={fade < 0.5}
            className="transition-opacity duration-150"
            style={{ opacity: fade }}
          >
            <PageTitle name="灵感中心" />
          </div>
        }
        right={
          <DateRangePicker label="发布日期" value={range} onChange={setRange} />
        }
      />

      {/* 标题区 */}
      <header className="anim-fade-up relative pt-10 pb-14 text-center">
        <h1 ref={title} className="t-hero">
          <span className="text-brand mr-6">爆款灵感</span>一站汇集
        </h1>
        <p className="mx-auto mt-4 max-w-[600px] text-[16px] leading-relaxed text-fg-2">
          精选各平台高点赞、高转化的带货视频，在这里汲取创意，打开脑洞。
        </p>
        <div className="mt-8 flex items-center justify-center gap-8">
          <Stat value="12,800+" label="精选视频" num />
          <span className="h-8 w-px bg-line-2" />
          <Stat value="每日" label="持续更新" />
        </div>
      </header>

      {list.length ? (
        // 切换日期范围时重新从第一批开始加载
        <Feed key={`${range.from}-${range.to}`} items={list} onOpen={setCur} />
      ) : (
        <Empty>
          <div className="flex flex-col items-center gap-3">
            <span>{`${fmtRange(range)} 没有视频`}</span>
            <Btn v="secondary" s="sm" onClick={() => setRange(lastDays(30))}>
              查看近 30 天
            </Btn>
          </div>
        </Empty>
      )}

      <InspoDetail it={cur} onClose={() => setCur(null)} />
    </div>
  )
}

type Cell = { k: "v"; it: Inspo; rank: number } | {
  k: "s"
  id: string
  ratio: number
}

/**
 * 瀑布流懒加载：首批 PAGE 个；底部哨兵进入滚动容器可视区时加载下一批，加载期间在列表下方追加骨架卡片（最多 8 张）；
 * 全部加载完后不再触发，并显示列表结束提示。卡片左上角为当前列表中的排名（列表按播放数从高到低）。
 */
function Feed({
  items,
  onOpen,
}: {
  items: Inspo[]
  onOpen: (it: Inspo) => void
}) {
  const [count, setCount] = useState(PAGE)
  const [loading, setLoading] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const more = count < items.length

  useEffect(() => {
    const el = end.current
    if (!el || !more || loading) return
    let root: HTMLElement | null = el.parentElement
    while (root && !/(auto|scroll)/.test(getComputedStyle(root).overflowY))
      root = root.parentElement
    // 每次加载完成后重新观察：若哨兵仍在可视区（屏幕较高），会继续加载下一批
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setLoading(true),
      { root, rootMargin: "0px 0px 120px 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [more, loading, count])

  useEffect(() => {
    if (!loading) return
    // 模拟接口请求耗时；接入接口后改为请求下一页
    const t = setTimeout(() => {
      setCount((c) => c + PAGE)
      setLoading(false)
    }, 1200)
    return () => clearTimeout(t)
  }, [loading])

  const sk = loading ? Math.min(SK_RATIOS.length, items.length - count) : 0
  const cells: Cell[] = [
    ...items
      .slice(0, count)
      .map((it, i): Cell => ({ k: "v", it, rank: i + 1 })),
    ...SK_RATIOS.slice(0, sk).map(
      (ratio, i): Cell => ({ k: "s", id: `sk${i}`, ratio }),
    ),
  ]

  return (
    <div className="relative">
      <MasonryGrid
        items={cells}
        ratio={(c) => (c.k === "v" ? c.it.ratio : c.ratio)}
        keyOf={(c) => (c.k === "v" ? c.it.id : c.id)}
        extra={FEED_CARD_EXTRA}
        render={(c) =>
          c.k === "v" ? (
            <FeedVideoCard
              v={{
                ...c.it,
                plays: fmtCount(c.it.plays),
                likes: fmtCount(c.it.likes),
              }}
              rank={c.rank}
              // 复刻：点击后逻辑待接入（逆向工坊）
              onReplicate={() => {}}
              onOpen={() => onOpen(c.it)}
            />
          ) : (
            <FeedVideoSkeleton ratio={c.ratio} />
          )
        }
      />
      <div ref={end} aria-hidden className="h-px" />
      <p
        role="status"
        aria-live="polite"
        className="pt-8 text-center text-[12px] text-fg-3"
      >
        {loading ? (
          <span className="sr-only">正在加载更多视频</span>
        ) : !more && items.length > PAGE ? (
          `已加载全部 ${items.length} 个视频`
        ) : null}
      </p>
    </div>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid h-60 place-items-center rounded-lg bg-surface text-[13px] text-fg-3">
      {children}
    </div>
  )
}

function Stat({
  value,
  label,
  num,
}: {
  value: string
  label: string
  num?: boolean
}) {
  return (
    <div className="flex items-baseline gap-2">
      <span
        className={`text-[32px] leading-none font-bold tracking-[-0.02em] text-fg ${
          num ? "num" : ""
        }`}
      >
        {value}
      </span>
      <span className="text-[13px] text-fg-3">{label}</span>
    </div>
  )
}

/** 视频详情：规范组件多媒体详情弹窗 MediaDetail —— 作者卡片 + 播放 / 点赞 / 时长指标 + 带货标签；主操作为复刻 */
function InspoDetail({
  it,
  onClose,
}: {
  it: Inspo | null
  onClose: () => void
}) {
  const [last, setLast] = useState(it)
  useEffect(() => void (it && setLast(it)), [it])
  const v = it ?? last
  if (!v) return null
  return (
    <MediaDetail
      open={!!it}
      onClose={onClose}
      label={v.title}
      media={
        <video
          key={v.id}
          src={v.video}
          poster={thumb(v.photo, v.ratio, 1080)}
          autoPlay
          muted
          loop
          playsInline
          controls
          className="anim-fade-up size-full object-contain"
        />
      }
      title={v.title}
      meta={[{ icon: CalendarDays, text: `发布于 ${fmtDate(TODAY - v.days)}` }]}
      source={{
        avatar: v.avatar,
        name: v.author,
        sub: `${fmtCount(v.fans)} 粉丝`,
        badge: <Tag tone="accent">达人Lv.{v.level}</Tag>,
      }}
      stats={[
        { icon: Play, label: "播放量", value: fmtCount(v.plays) },
        { icon: Heart, label: "点赞量", value: fmtCount(v.likes) },
        { icon: Clock, label: "时长", value: fmtClock(v.duration) },
        {
          icon: RectangleHorizontal,
          label: "宽高比例",
          value: v.ratio > 1 ? "16:9" : v.ratio < 1 ? "9:16" : "1:1",
        },
      ]}
      tags={["带货视频", "抖音"]}
      actions={[
        // 正式环境：在新窗口打开该视频的抖音页面；演示环境不跳转
        {
          icon: <ExternalLink size={16} />,
          label: "在抖音打开",
          onClick: () => toast.info("演示环境不跳转，正式版将在新窗口打开抖音"),
        },
      ]}
      primary={
        // TODO：逆向工坊上线后接入复刻流程（与视频卡片的复刻按钮一致）
        <Btn onClick={() => toast.info("复刻功能即将上线")}>
          <WxHitReplicate size={16} variant="solid" />
          复刻
        </Btn>
      }
    />
  )
}
