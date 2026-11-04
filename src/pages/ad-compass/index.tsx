import { useEffect, useMemo, useState } from 'react'
import { ActionBtn, DateRangePicker, RefreshCw, Ring, SearchAction, TopBar, UnderlineTabs, lastDays, todayNo, toast, useCompact, type DateRange } from '@/aurora-kit'
import AnalysisDrawer from './Analysis'
import Materials from './Materials'
import Stats, { StatsSkeleton } from './Stats'
import { AccountSwitch, ConnectGate, SyncProgress } from './parts'
import { ACCOUNTS, daysOf, fmtStamp, logout, materialRows, startAuth, syncData, useCompass, type MaterialRow } from './data'

const TABS = ['投放统计', '素材分析']
type Query = { acc: string; range: DateRange }

export default function AdCompassPage() {
  const s = useCompass()
  const compact = useCompact()
  const [tab, setTab] = useState(0)
  const [draft, setDraft] = useState<Query>({ acc: ACCOUNTS[0].id, range: lastDays(7) })
  const [query, setQuery] = useState<Query>(draft)
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')
  const [analyze, setAnalyze] = useState<MaterialRow | null>(null)
  const today = todayNo()

  // 查询 / 账户切换：短暂加载态
  useEffect(() => {
    setLoading(true)
    const t = setTimeout(() => setLoading(false), 360)
    return () => clearTimeout(t)
  }, [query])

  const acc = ACCOUNTS.find((a) => a.id === query.acc)!
  const days = useMemo(() => daysOf(acc, query.range, s.ver, today), [acc, query.range, s.ver, today])
  const prev = useMemo(() => {
    const len = query.range.to - query.range.from + 1
    return daysOf(acc, { from: query.range.from - len, to: query.range.from - 1 }, s.ver, today)
  }, [acc, query.range, s.ver, today])
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return materialRows(days).filter((m) => !kw || m.name.toLowerCase().includes(kw) || m.qcId.includes(kw) || m.id.includes(kw))
  }, [days, q])

  if (!s.bound)
    return (
      <div className="g-sec relative h-[var(--app-vh)] content-start overflow-hidden">
        <StatsSkeleton />
        <div className="absolute inset-0 grid place-items-center">
          <ConnectGate authorizing={s.authorizing} onBind={() => startAuth(() => toast.success('千川账号绑定成功，已为你同步投放数据'))} />
        </div>
      </div>
    )

  // 素材分析无「查询」按钮：筛选即时生效
  const instant = tab === 1
  const change = (p: Partial<Query>) => {
    const next = { ...draft, ...p }
    setDraft(next)
    if (instant) setQuery(next)
  }
  const switchTab = (i: number) => {
    setTab(i)
    if (i === 1) setQuery(draft)
  }
  const signOut = () => {
    const reset = { ...draft, acc: ACCOUNTS[0].id }
    setDraft(reset)
    setQuery(reset)
    setAnalyze(null)
    logout()
    toast.success('已退出千川账号登录')
  }

  return (
    // 素材分析：底部留白 = 表格到页面底边的 24px，表格行数按剩余高度自适应，页面不滚动
    <div className={`g-sec content-start ${tab === 1 ? 'pb-6' : 'pb-12'}`}>
      <SyncProgress on={s.syncing} />
      <TopBar
        left={<UnderlineTabs tabs={TABS} value={tab} onChange={switchTab} />}
        right={
          <div className="flex shrink-0 items-center gap-2">
            <AccountSwitch accounts={ACCOUNTS} value={draft.acc} onChange={(acc) => change({ acc })} onLogout={signOut} />
            <DateRangePicker value={draft.range} onChange={(range) => change({ range })} />
            {tab === 0 ? (
              <>
                <ActionBtn icon={s.syncing ? <Ring size={16} stroke={2} /> : <RefreshCw size={16} />} active={s.syncing} onClick={() => syncData(() => toast.success('数据同步成功'))}>
                  {s.syncing ? '同步中…' : '同步数据'}
                </ActionBtn>
                {!compact && (
                  <span className="ml-1 text-[12px] whitespace-nowrap text-fg-3">
                    上次同步 <span className="num">{fmtStamp(s.lastSync)}</span>
                  </span>
                )}
              </>
            ) : (
              <SearchAction value={q} onChange={setQ} placeholder="搜索素材名称或 ID" />
            )}
          </div>
        }
      />
      <div className={`g-sec transition-opacity duration-200 ${loading ? 'pointer-events-none opacity-50' : ''}`}>
        {tab === 0 ? <Stats acc={acc} days={days} prev={prev} range={query.range} /> : <Materials rows={rows} q={q} hasData={days.length > 0} onAnalyze={setAnalyze} />}
      </div>
      <AnalysisDrawer m={analyze} acc={acc} ver={s.ver} today={today} onClose={() => setAnalyze(null)} />
    </div>
  )
}
