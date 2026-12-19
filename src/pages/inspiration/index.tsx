import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  ActionBtn,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  AuroraBg,
  Bell,
  BellRing,
  History,
  Btn,
  CalendarDays,
  Clock,
  ConfirmModal,
  Dropdown,
  ExternalLink,
  FEED_CARD_EXTRA,
  FeedVideoCard,
  FeedVideoSkeleton,
  Heart,
  MasonryGrid,
  MediaDetail,
  Pencil,
  Play,
  RectangleHorizontal,
  Ring,
  Search,
  Tag,
  TopBar,
  UnderlineTabs,
  WxHitReplicate,
  X,
  fmtRange,
  lastDays,
  toast,
  useCompact,
  useGrid,
} from "@/aurora-kit"
import { useSpaceId, useUser } from "@/app/user"
import { navigate, useSubPath } from "@/app/router"
import { useSearchTasks, type SearchTask } from "./SearchTasks"
import SearchHistory, { Elapsed } from "./SearchHistory"
import DiscoveryBar, { FeedDateFilter } from "./DiscoveryBar"
import SubscriptionDialog from "./SubscriptionDialog"
import VideoTagFilter from "./VideoTagFilter"
import {
  defaults, defaultVideoTag, orders, queryKey, queryLabel, readSubscriptions, saveSubscription, selectVideos, subscriptionFeed, SUBSCRIPTION_LIMIT,
  type Order, type Period, type SearchQuery, type Subscription, type VideoTag,
} from "./discovery"
import {
  DOUYIN_SAMPLE,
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

const subscriptionPath = 'inspiration/subscriptions'
const resultPeriods: Period[] = ['不限', '近 1 天', '近 7 天', '近半年']
const resultDefaults: { period: Period; order: Order; videoTag: VideoTag } = { period: resultPeriods[0], order: orders[0], videoTag: defaultVideoTag }

export default function InspirationPage() {
  const key = `inspiration:subscriptions:v1:${useUser().id}:${useSpaceId()}`
  const [subscriptions, setSubscriptions] = useState(() => readSubscriptions(key))
  const [editor, setEditor] = useState<{ initial?: Subscription; query: SearchQuery; videos: Inspo[] } | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Subscription | null>(null)
  const [selected, setSelected] = useState('')
  const [draft, setDraft] = useState<SearchQuery | null>(null)
  const [history, setHistory] = useState(false)
  const [range, setRange] = useState(() => lastDays(7, TODAY))
  const [resultFilters, setResultFilters] = useState(resultDefaults)
  const [cur, setCur] = useState<Inspo | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const cancelTrigger = useRef<HTMLButtonElement>(null)
  const compact = useCompact()
  const { PAD } = useGrid()
  const { tasks, start, markSeen } = useSearchTasks()
  const [section, id] = useSubPath()
  const mine = section === 'subscriptions' || section === 'search'
  const task = section === 'search' ? tasks.find(t => t.id === id) : undefined
  const preview = task?.state === 'ready' ? task : undefined
  const current = subscriptions.find(s => queryKey(s) === selected)
  const existing = preview && subscriptions.find(s => queryKey(s) === queryKey(preview))
  const pending = tasks.filter(t => t.state === 'pending')
  const unread = tasks.filter(t => t.state !== 'pending' && !t.seen).length
  const showComposer = !subscriptions.length || draft !== null
  const remaining = SUBSCRIPTION_LIMIT - subscriptions.length
  const tabLabel = `我的订阅 (${subscriptions.length}/${SUBSCRIPTION_LIMIT})`
  const showFirst = () => root.current?.scrollIntoView({ block: 'start' })

  useEffect(() => {
    showFirst()
    setCur(null)
    setEditor(null)
    setCancelTarget(null)
    setResultFilters(resultDefaults)
  }, [section, id])
  useEffect(() => {
    if (section === 'search' && !preview) {
      // “查看任务”通知指向没有结果页的任务，直接打开记录。
      setHistory(!!task)
      navigate(subscriptionPath)
    } else if (!mine || preview) {
      setHistory(false)
      if (preview && !preview.seen) markSeen(preview.id)
    }
  }, [section, task, preview, mine, markSeen])

  const batch = useMemo(() => {
    if (!mine) return selectVideos(INSPOS, TODAY, '', { ...defaults, period: range })
    if (preview) return preview.ids.flatMap(id => DOUYIN_SAMPLE.filter(video => video.id === id))
    return subscriptionFeed(DOUYIN_SAMPLE, TODAY, current ? [current] : subscriptions)
  }, [preview, range, mine, current, subscriptions])
  const list = useMemo(() => mine
    ? selectVideos(batch, TODAY, '', resultFilters)
    : batch, [batch, mine, resultFilters])
  const showResultFilters = !!preview || (section === 'subscriptions' && subscriptions.length > 0)

  const changeTab = (index: number) => {
    setSelected('')
    setDraft(null)
    setHistory(false)
    setEditor(null)
    setCur(null)
    setResultFilters(resultDefaults)
    navigate(index === 1 ? subscriptionPath : 'inspiration')
    showFirst()
  }
  const view = (item: SearchTask) => {
    setHistory(false)
    navigate(`inspiration/search/${item.id}`)
  }
  const compose = ({ keyword, category }: SearchQuery) => {
    setHistory(false)
    setDraft({ keyword, category })
    navigate(subscriptionPath)
    showFirst()
  }
  const select = (sub: Subscription) => {
    changeTab(1)
    setSelected(queryKey(sub))
  }
  const edit = (sub: Subscription) => setEditor({
    initial: sub, query: sub, videos: selectVideos(DOUYIN_SAMPLE, TODAY, sub.keyword, { ...defaults, category: sub.category }),
  })
  const updateSubscriptions = (next: Subscription[], message: string) => {
    setSubscriptions(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      toast.success(message)
    } catch {
      toast.warning('浏览器无法保存订阅，本次修改仅在当前页面有效')
    }
  }
  const save = (next: Subscription, replace?: Subscription) => {
    let updated: Subscription[]
    try {
      updated = saveSubscription(subscriptions, next, editor?.initial ?? replace)
    } catch (error) {
      toast.warning(error instanceof Error ? error.message : '订阅未保存，请重试')
      return
    }
    updateSubscriptions(updated, editor?.initial ? '已更新订阅' : replace
      ? `已将「${queryLabel(replace)}」替换为「${queryLabel(next)}」`
      : `已订阅「${queryLabel(next)}」`)
    setEditor(null)
    select(next)
  }
  const removeSubscription = (sub: Subscription) => {
    updateSubscriptions(subscriptions.filter(s => s !== sub), remaining === 0 ? '已取消订阅，还可订阅 1 个关键词' : '已取消订阅')
    setSelected('')
    setEditor(null)
  }
  const toggle = (sub: Subscription) => {
    updateSubscriptions(
      subscriptions.map(s => s === sub ? { ...s, paused: !s.paused } : s),
      sub.paused ? '已恢复订阅' : '已暂停订阅',
    )
    showFirst()
  }

  const searchUpdate = !mine && (pending.length > 0 || unread > 0) ? (
    <Btn s="sm" v="ghost" className="min-w-0 shrink! rounded-full! bg-accent-soft text-accent!" aria-haspopup="dialog" onClick={() => {
      changeTab(1)
      setHistory(true)
    }}>
      {unread ? `${unread} 条检索更新` : <><Ring size={16} />{pending.length} 个检索中</>}
    </Btn>
  ) : null
  const resultControls = (
    <div aria-label="视频结果筛选" role="group" className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 [&_button]:min-h-11 [&_button]:text-sm [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-accent">
      <Dropdown
        label="发布时间"
        icon={<CalendarDays size={16} aria-hidden />}
        options={resultPeriods.map(period => period === '不限' ? '发布时间不限' : period)}
        value={resultFilters.period === '不限' ? '发布时间不限' : resultFilters.period}
        onChange={value => setResultFilters(filters => ({ ...filters, period: value === '发布时间不限' ? '不限' : value as Period }))}
      />
      {preview && <VideoTagFilter value={resultFilters.videoTag} onChange={videoTag => setResultFilters(filters => ({ ...filters, videoTag }))} />}
      <Dropdown
        label="排序方式"
        icon={<ArrowUpDown size={16} aria-hidden />}
        options={[orders[0], ...orders.slice(1).reverse()]}
        value={resultFilters.order}
        onChange={value => setResultFilters(filters => ({ ...filters, order: value as Order }))}
      />
    </div>
  )
  return (
    <div ref={root} className="g-sec relative content-start pb-10">
      {(!mine || (section === 'subscriptions' && showComposer)) && (
        <div
          aria-hidden
          className="hero-glow pointer-events-none absolute top-0 h-96 mask-b-from-40% mask-b-to-100%"
          style={{ left: -PAD, right: -PAD }}
        >
          <AuroraBg className="motion-reduce:hidden" veil="linear-gradient(to bottom, color-mix(in srgb, var(--bg) 25%, transparent), color-mix(in srgb, var(--bg) 60%, transparent))" />
        </div>
      )}
      <TopBar
        className={mine ? '[&>div:last-child]:h-auto! [&>div:last-child]:flex-wrap [&>div:last-child]:gap-y-2 [&>div:last-child]:py-2.5 [&>div:last-child>div:first-child]:basis-auto' : compact ? '[&>div:last-child]:gap-2' : undefined}
        left={
          <div className="flex items-center gap-3 [&>[role=tablist]]:gap-y-3!">
            <UnderlineTabs tabs={['为你推荐', tabLabel]} value={mine ? 1 : 0} onChange={changeTab} />
            {!compact && searchUpdate}
          </div>
        }
        right={
          <div className="flex items-center gap-2">
            {!mine ? (
              <FeedDateFilter range={range} max={TODAY} onChange={next => { setRange(next); showFirst() }} />
            ) : preview ? (
              <>
                <ActionBtn icon={<ArrowLeft size={16} />} onClick={() => changeTab(1)}>返回订阅</ActionBtn>
                <ActionBtn
                  primary="accent" icon={<BellRing size={16} />}
                  onClick={() => {
                    if (existing) select(existing)
                    else if (remaining < 0) changeTab(1)
                    else setEditor({ query: preview, videos: batch })
                  }}
                >{existing ? '查看订阅' : remaining < 0 ? '管理订阅' : remaining === 0 ? '替换订阅' : '订阅此关键词'}</ActionBtn>
              </>
            ) : (
              <>
                <ActionBtn icon={<History size={16} />} active={history} onClick={() => setHistory(true)}>
                  检索记录
                  {unread > 0 && (
                    <span className="num rounded-full bg-accent-soft px-1.5 text-xs font-semibold text-accent" aria-label={`${unread} 条未读记录`}>{unread}</span>
                  )}
                </ActionBtn>
                {subscriptions.length > 0 && (
                  <ActionBtn primary="accent" icon={<Search size={16} />} onClick={() => showComposer ? setDraft(null) : compose({ keyword: '' })}>
                    {showComposer ? '收起检索' : '检索视频'}
                  </ActionBtn>
                )}
              </>
            )}
          </div>
        }
      />
      {compact && searchUpdate && (
        <div className="relative flex items-center">{searchUpdate}</div>
      )}
      {!mine && <RecommendationHero compact={compact} />}
      {mine && !preview && (
        <>
          <SearchHistory open={history} onClose={() => setHistory(false)} onView={view} onEdit={compose} onBrowse={() => changeTab(0)} />
          {section === 'subscriptions' && pending.length > 0 && (
            <section aria-label="检索进度" className="anim-fade-up relative flex flex-wrap items-center gap-4 rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex min-w-0 flex-1 basis-80 items-center gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-md bg-accent-soft">
                  <Ring size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div role="status" className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-base font-semibold" title={queryLabel(pending[0])}>{queryLabel(pending[0])}</span>
                      {pending.length > 1 && <span className="shrink-0 text-sm font-medium">等 {pending.length} 个任务</span>}
                      <Tag tone="accent">检索中</Tag>
                    </div>
                    {pending.length === 1 && (
                      <span className="text-xs text-fg-2">已等待 <Elapsed started={pending[0].started} /></span>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-6 text-fg-2">检索可能需要十几分钟，可以先去看推荐。完成后会通过站内消息通知你。</p>
                </div>
              </div>
              <div className="ml-auto flex flex-wrap justify-end gap-2">
                <Btn v="ghost" aria-haspopup="dialog" onClick={() => setHistory(true)}>查看进度</Btn>
                <Btn v="secondary" onClick={() => changeTab(0)}>先看推荐<ArrowRight size={16} aria-hidden /></Btn>
              </div>
            </section>
          )}
          {showComposer && (
            <DiscoveryBar
              key={JSON.stringify(draft)} initial={draft ?? { keyword: '' }}
              fullBleed={section === 'subscriptions'}
              subscriptions={subscriptions} onSelect={select} onView={view}
              onClose={subscriptions.length ? () => setDraft(null) : undefined}
              onSubmit={query => {
                start(query)
                setDraft(null)
                navigate(subscriptionPath)
                showFirst()
              }}
            />
          )}
          {remaining < 0 && (
            <p className="text-sm text-fg-2" role="status">
              最多可订阅 {SUBSCRIPTION_LIMIT} 个关键词，原有订阅已保留。请选中关键词，取消至少 {-remaining} 条订阅后再替换。
            </p>
          )}
          {subscriptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-2">
                <Btn data-all-subscriptions="" s="sm" v="ghost" aria-pressed={!current} className={`rounded-sm! ${!current ? 'bg-accent-soft text-accent!' : ''}`} onClick={() => setSelected('')}>
                  全部订阅
                </Btn>
                {subscriptions.map(s => {
                  const active = s === current
                  return (
                    <div key={queryKey(s)} className={`inline-flex h-8 min-w-0 max-w-full items-center rounded-sm hover:bg-surface-2 [&_button]:bg-transparent! ${active ? 'bg-accent-soft' : 'bg-surface'}`}>
                      <Btn s="sm" v="ghost" aria-pressed={active} className={`min-w-0 shrink! [&>span]:min-w-0 ${active ? 'text-accent!' : ''}`} onClick={() => setSelected(queryKey(s))}>
                        <span className="max-w-48 truncate" title={queryLabel(s)}>{queryLabel(s)}</span>
                        {s.paused && <span className="text-fg-3">已暂停</span>}
                      </Btn>
                    </div>
                  )
                })}
              </div>
              <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2">
                {section === 'subscriptions' && resultControls}
                {current && (
                  <div role="group" aria-label="当前关键词的订阅操作" className="flex flex-wrap justify-end gap-2">
                    <Btn v="secondary" className="min-h-11 text-sm!" aria-label={`编辑「${queryLabel(current)}」订阅`} aria-haspopup="dialog" onClick={() => edit(current)}>
                      <Pencil size={16} aria-hidden />编辑订阅
                    </Btn>
                    <Btn v="secondary" className="min-h-11 text-sm!" aria-label={`取消「${queryLabel(current)}」订阅`} aria-haspopup="dialog" onClick={event => {
                      cancelTrigger.current = event.currentTarget
                      setCancelTarget(current)
                    }}>
                      <X size={16} aria-hidden />取消订阅
                    </Btn>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
      {preview && (
        <div className="anim-fade-up flex flex-wrap items-center gap-3 rounded-lg bg-surface p-5">
          <div className="min-w-0 flex-1 basis-48">
            <div className="flex items-center gap-2">
              <span className="truncate text-lg font-semibold" title={queryLabel(preview)}>{queryLabel(preview)}</span>
              <Tag tone={existing ? 'success' : 'accent'}>{existing ? '已订阅' : '检索结果'}</Tag>
            </div>
            <p className="mt-1 text-sm text-fg-2" aria-live="polite">
              找到 {list.length} 个视频
              {!existing && (remaining < 0 ? `。已有订阅超过 ${SUBSCRIPTION_LIMIT} 条，请先管理订阅。`
                : remaining === 0 ? `。已订满 ${SUBSCRIPTION_LIMIT} 个关键词，可替换一条已有订阅。`
                : `。还可订阅 ${remaining} 个关键词，确认订阅后才会定期推送。`)}
            </p>
          </div>
          <Btn v="secondary" s="sm" onClick={() => compose(preview)}><Pencil size={16} />修改关键词</Btn>
        </div>
      )}
      {preview && resultControls}
      {list.length ? (
        <Feed key={JSON.stringify([id, mine ? resultFilters : range, mine, selected])} items={list} onOpen={setCur} />
      ) : !mine ? (
        <Empty icon={<CalendarDays size={32} />} title="所选日期内暂无推荐视频" detail={`${fmtRange(range)} 没有视频，可试试其他日期。`} action="查看近 30 天" onClick={() => { setRange(lastDays(30, TODAY)); showFirst() }} />
      ) : preview && resultFilters.videoTag !== defaultVideoTag ? (
        <Empty icon={<Search size={32} />} title="当前筛选下暂无视频"
          detail={`未找到符合「${resultFilters.videoTag}」及所选发布时间的视频。`}
          action="清除筛选"
          onClick={() => setResultFilters(filters => ({ ...filters, period: '不限', videoTag: defaultVideoTag }))} />
      ) : showResultFilters && batch.length > 0 ? (
        <Empty icon={<CalendarDays size={32} />} title="所选时间内暂无视频"
          detail="放宽发布时间可查看本批结果中的其他视频。" action="查看全部时间"
          onClick={() => setResultFilters(filters => ({ ...filters, period: '不限' }))} />
      ) : current ? (
        <Empty icon={<Bell size={32} className="text-accent" />} title={current.paused ? '订阅已暂停' : '暂时没有符合条件的视频'}
          detail={current.paused ? '恢复后将按原有设置继续推送。' : '可以放宽发布时间，或等待下次更新。'}
          action={current.paused ? '恢复订阅' : '编辑订阅'} onClick={() => current.paused ? toggle(current) : edit(current)} />
      ) : subscriptions.length > 0 && (
        <Empty icon={<Bell size={32} />} title={subscriptions.every(s => s.paused) ? '所有订阅已暂停' : '暂时没有符合条件的视频'}
          detail="选择上方关键词，可查看或调整推送设置。" action="先看推荐" onClick={() => changeTab(0)} />
      )}
      {editor && (
        <SubscriptionDialog {...editor} subscriptions={subscriptions} onSave={save} onClose={() => setEditor(null)} onRemove={removeSubscription} />
      )}
      {cancelTarget && (
        <ConfirmModal
          open
          title="取消订阅？"
          desc={`取消后，「${queryLabel(cancelTarget)}」将从我的订阅中移除，不再接收该订阅的推送。`}
          confirm="取消订阅"
          cancel="保留订阅"
          onClose={() => {
            setCancelTarget(null)
            requestAnimationFrame(() => {
              const target = cancelTrigger.current?.isConnected
                ? cancelTrigger.current
                : root.current?.querySelector<HTMLButtonElement>('[data-all-subscriptions]')
              target?.focus({ preventScroll: true })
            })
          }}
          onConfirm={() => removeSubscription(cancelTarget)}
        />
      )}
      <InspoDetail it={cur} onClose={() => setCur(null)} />
    </div>
  )
}

function RecommendationHero({ compact }: { compact: boolean }) {
  return (
    <header className={`relative text-center ${compact ? 'pt-5 pb-8' : 'pt-10 pb-14'}`}>
      <div style={{ fontSize: "40px" }} role="heading" aria-level={1} className={compact ? 'text-3xl font-extrabold tracking-tight' : 't-hero'}>
        <span className="inline-block text-brand">爆款灵感</span>，<span className="inline-block">一站汇集</span>
      </div>
      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-fg-2">
        精选各平台高点赞、高转化的带货视频，在这里汲取创意，打开脑洞。
      </p>
      <div className={`flex flex-wrap items-center justify-center ${compact ? 'mt-5 gap-3' : 'mt-8 gap-8'}`}>
        <div className="flex items-baseline gap-2">
          <span className={`num font-bold ${compact ? 'text-2xl' : 'text-3xl'}`}>12,800+</span>
          <span className="text-sm text-fg-2">精选视频</span>
        </div>
        {!compact && <span aria-hidden className="h-8 w-px bg-line-2" />}
        <div className="flex items-baseline gap-2">
          <span className={`font-bold ${compact ? 'text-2xl' : 'text-3xl'}`}>每日</span>
          <span className="text-sm text-fg-2">持续更新</span>
        </div>
      </div>
    </header>
  )
}

type Cell = { k: "v"; it: Inspo; rank: number } | {
  k: "s"
  id: string
  ratio: number
}

/**
 * 瀑布流懒加载：首批 PAGE 个；底部哨兵进入滚动容器可视区时加载下一批，加载期间在列表下方追加骨架卡片（最多 8 张）；
 * 全部加载完后不再触发，并显示列表结束提示。卡片左上角为当前筛选和排序下的排名。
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

function Empty({ icon, title, detail, action, onClick }: {
  icon: ReactNode; title: string; detail: string; action: string; onClick: () => void
}) {
  return (
    <div className="relative flex min-h-60 flex-col items-center justify-center gap-2 rounded-lg bg-surface p-6 text-sm text-fg-3">
      {icon}
      <span className="text-base font-semibold text-fg">{title}</span>
      <p className="text-fg-2">{detail}</p>
      <Btn v="secondary" className="mt-3" onClick={onClick}>{action}</Btn>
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
          poster={v.photo.startsWith("photo-") ? thumb(v.photo, v.ratio, 1080) : v.img}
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
