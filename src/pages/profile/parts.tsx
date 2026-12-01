import { Fragment, useState, type ReactNode } from 'react'
import { CheckCircle2, Clock, Info, Loader2, Panel, Pager, ScrollArea, TriangleAlert, WxBean, XCircle, toast } from '@/aurora-kit'
import TierEmblem from '@/app/TierEmblem'
import { beansLeft, useBeans } from '@/app/beans'
import { daysToExpire, useUser } from '@/app/user'
import { tierName } from '@/app/VersionTag'

/* ---------------- 状态文字 ---------------- */
export type StatusTone = 'success' | 'warning' | 'accent' | 'danger' | 'muted' | 'blue'
const toneText: Record<StatusTone, string> = { success: 'text-success', warning: 'text-warning', accent: 'text-accent', danger: 'text-danger', muted: 'text-fg-3', blue: 'text-blue' }
const toneIcon: Record<StatusTone, ReactNode> = {
  success: <CheckCircle2 size={16} />,
  warning: <TriangleAlert size={16} />,
  accent: <Loader2 size={16} className="animate-spin" />,
  danger: <XCircle size={16} />,
  muted: <XCircle size={16} />,
  blue: <Clock size={16} />,
}

/** 状态：语义色图标 + 文字（表格状态列） */
export function StatusText({ tone, icon, children }: { tone: StatusTone; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium ${toneText[tone]}`}>
      <span className="grid size-4 shrink-0 scale-[0.875] place-items-center">{icon ?? toneIcon[tone]}</span>
      {children}
    </span>
  )
}

/* ---------------- 表格 ---------------- */
const th = 'h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const td = 'bg-surface px-4 text-[13px] transition-[background-color,box-shadow] duration-150 group-hover/r:bg-surface-2'

export type Col<T> = { key: string; title: ReactNode; cell: (r: T) => ReactNode; align?: 'right'; className?: string }

/**
 * 数据表格（Aurora 表格范式）：单行 56px、分割线 border-line、悬停整行高亮；
 * 操作列冻结在右侧（默认右对齐，align: 'left' 可左对齐），横向滚动未到边时显示冻结投影；超过 per 条时底部分页。
 * after：在某行之后追加内容（如展开的明细行，需自行返回 <tr>）
 */
export function DataTable<T extends { id: string }>({ cols, rows, action, min = 880, per = 8, empty, after }: { cols: Col<T>[]; rows: T[]; action?: { title: string; w: string; cell: (r: T) => ReactNode; align?: 'left' | 'right' }; min?: number; per?: number; empty: ReactNode; after?: (r: T) => ReactNode }) {
  const [edge, setEdge] = useState({ start: true, end: true })
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / per))
  const cur = Math.min(page, pages)
  const shown = rows.slice((cur - 1) * per, cur * per)
  const freeze = `sticky right-0 z-[1] transition-shadow duration-150 ${edge.end ? '' : 'shadow-[var(--shadow-freeze-r)]'}`
  const span = cols.length + (action ? 1 : 0)
  return (
    <Panel pad={false} className="overflow-hidden">
      <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge}>
        <table className="w-full border-separate border-spacing-0" style={{ minWidth: min }}>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={`${th} ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.title}
                </th>
              ))}
              {action && (
                <th data-wheel-skip className={`${th} ${freeze} ${action.align === 'left' ? '' : 'text-right'} ${action.w}`}>
                  {action.title}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line">
            {shown.map((r) => (
              <Fragment key={r.id}>
                <tr className="group/r h-14">
                  {cols.map((c) => (
                    <td key={c.key} className={`${td} ${c.align === 'right' ? 'text-right' : ''} ${c.className ?? 'whitespace-nowrap'}`}>
                      {c.cell(r)}
                    </td>
                  ))}
                  {action && (
                    <td data-wheel-skip className={`${td} ${freeze}`}>
                      <div className={`flex items-center gap-1 ${action.align === 'left' ? '-ml-2 justify-start' : 'justify-end'}`}>{action.cell(r)}</div>
                    </td>
                  )}
                </tr>
                {after?.(r)}
              </Fragment>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={span} className="bg-surface px-4 py-14 text-center text-[13px] text-fg-3">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </ScrollArea>
      {rows.length > per && (
        <footer className="flex h-14 items-center gap-4 border-t border-line px-4">
          <Pager className="flex-1" total={rows.length} cur={cur} pages={pages} onGo={setPage} />
        </footer>
      )}
    </Panel>
  )
}

/** 表格内的文字按钮（操作列） */
export function LinkBtn({ children, onClick, tone = 'default', disabled }: { children: ReactNode; onClick?: () => void; tone?: 'default' | 'accent' | 'danger'; disabled?: boolean }) {
  const t = { default: 'text-fg-2 hover:bg-surface-3 hover:text-fg', accent: 'text-accent hover:bg-accent-soft', danger: 'text-fg-2 hover:bg-danger/15 hover:text-danger' }[tone]
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`h-7 shrink-0 rounded-xs px-2 text-[12px] font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-fg-3 ${t}`}>
      {children}
    </button>
  )
}

/** 时间：YYYY-MM-DD HH:mm */
export const fmtTime = (t: number) => {
  const d = new Date(t)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 复制到剪贴板并提示 */
export const copyText = (text: string, what: string) =>
  navigator.clipboard?.writeText(text).then(
    () => toast.success(`${what}已复制`),
    () => toast.error('复制失败'),
  )

/** 栏目标题：名称 + 说明，右侧放栏目级操作 */
export function SectionHead({ title, desc, right }: { title: string; desc?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h3 className="text-[16px] font-bold tracking-[-0.01em] text-fg">{title}</h3>
        {desc && <p className="mt-0.5 text-[12px] text-fg-3">{desc}</p>}
      </div>
      {right && <div className="flex shrink-0 flex-wrap items-center gap-2">{right}</div>}
    </header>
  )
}

/* ---------------- 会员 · 影豆卡（品牌渐变仅用于会员场景） ---------------- */
/** 渐变卡片右上角的玻璃描边按钮（充值 / 添加） */
export function GlassBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-10 shrink-0 rounded-md border border-white/80 bg-white/15 px-5 text-[14px] font-bold tracking-[0.2em] text-white transition-[background-color,transform] duration-200 ease-[var(--ease-ui8)] hover:bg-white/25 active:scale-95">
      {children}
    </button>
  )
}

/**
 * 影豆余额卡：左上标题与说明 + 右上充值，底部剩余 / 本周期总量、来源分账与进度条。
 * member 为 true（个人信息页）时标题为会员等级与有效期，并在余额上方附「剩余影豆」标签；
 * 否则（影豆记录页）标题为「剩余影豆」与消耗优先顺序说明；传 team（团队管理页）时标题为「团队剩余影豆」并展示团队数据。
 */
export function BeansCard({ member, team }: { member?: boolean; team?: { gift: number; member: number; recharge: number; total: number } }) {
  const user = useUser()
  const mine = useBeans()
  const beans = team ?? mine
  const left = beansLeft(beans)
  const parts = [
    ['赠送', beans.gift],
    ['会员', beans.member],
    ['充值', beans.recharge],
  ] as const
  return (
    <section className="relative overflow-hidden rounded-lg bg-linear-135 from-accent to-blue px-6 py-5 text-white shadow-[var(--shadow-card)]">
      {/* 装饰圆：右上大圆 + 左下小圆 */}
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-white/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-14 -left-10 size-28 rounded-full bg-white/10" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {member ? <TierEmblem tier={user.tier} size={32} className="-my-1.5 -ml-1.5" /> : <WxBean size={20} />}
            <span className="truncate text-[18px] font-bold">{member ? tierName(user.tier) : team ? '团队剩余影豆' : '剩余影豆'}</span>
          </div>
          <div className="num mt-2 flex items-center gap-1 text-[12px] text-white/70">
            {member && <Clock size={16} className="shrink-0 scale-75" />}
            <span className="truncate">{member ? `${user.tier}会员有效期至 ${user.expire.replace(/-/g, '/')}，剩余 ${daysToExpire()} 天` : '影豆消耗优先顺序为：赠送 > 会员 > 充值'}</span>
          </div>
        </div>
        <GlassBtn onClick={() => toast.info('影豆充值即将开放')}>充值</GlassBtn>
      </div>
      {member ? (
        <div className="relative mt-8 flex items-center gap-1.5 text-[14px] font-medium">
          <WxBean size={20} />
          剩余影豆
        </div>
      ) : (
        <div className="h-8" />
      )}
      <div className="relative mt-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="num text-[32px] leading-tight font-bold">
          {left.toLocaleString()}
          <span className="text-white/50"> / {beans.total.toLocaleString()}</span>
        </div>
        <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-white/90">
          {parts.map(([k, n], i) => (
            <span key={k} className="flex items-center gap-4 whitespace-nowrap">
              {i > 0 && <span aria-hidden className="h-3 w-px bg-white/30" />}
              {/* 中文与数字字体基线不同：文字按基线对齐，图标相对整行居中 */}
              <span className="flex items-baseline gap-1 leading-5">
                <span>{k}</span>
                <span className="num">{n.toLocaleString()}</span>
                <span title={`${k}影豆 · 消耗顺序：赠送 → 会员 → 充值`} className="grid size-4 scale-75 place-items-center self-center text-white/70">
                  <Info size={16} />
                </span>
              </span>
            </span>
          ))}
        </div>
      </div>
      <div role="progressbar" aria-label="剩余影豆" aria-valuemin={0} aria-valuemax={beans.total} aria-valuenow={left} className="relative mt-2 h-3 overflow-hidden rounded-full bg-white/25 p-0.5">
        <div className="h-full rounded-full bg-white transition-[width] duration-500 ease-[var(--ease-ui8)]" style={{ width: `${Math.min(100, (left / beans.total) * 100)}%` }} />
      </div>
    </section>
  )
}
