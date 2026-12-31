import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  ActionBtn, ArrowRight, AutoGrid, BrainCircuit, Breadcrumb, Btn, Clapperboard, ConfirmModal, Database,
  ChevronDown, ChevronUp, CircleAlert, Dropdown, Field, FileText, Folder, Lightbulb, ListFilter, MoreMenu, PageTitle, Pager, Panel, Pencil,
  Mic, Plus, RefreshCw, ScrollArea, SearchAction, ShieldCheck, Sparkles, TopBar, Trash2, UnderlineTabs,
  UploadIcon, Video, X, toast,
} from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import { useCurrentSpace, useSpace, useUser } from '@/app/user'
import { goRecharge } from '@/app/recharge'
import zhouAvatar from '@/assets/crew/photo-1740252117027-4275d3f84385.jpg'
import chenAvatar from '@/assets/crew/photo-1740252117044-2af197eea287.jpg'
import xuAvatar from '@/assets/crew/photo-1740252117012-bb53ad05e370.jpg'
import { CreatorAvatar } from '@/pages/assets/creator'
import { canReference, fileType, formatTime, GENERAL_BASE_IDS, isGeneralBase, normalize, pointCount, type Base, type Doc, type Entry, type KnowledgeCreator, type Point } from './model'
import { useKnowledge } from './store'
import { BaseForm, DeletePointConfirm, DocumentDrawer, NewPointForm, PointDrawer, UploadForm } from './Panels'
import KnowledgeOverview from './KnowledgeOverview'
import DocumentStatus, { documentStatusLabel, documentStatusOptions } from './DocumentStatus'
import KnowledgeBadge, { KnowledgeCategoryBadge, knowledgeCategory } from './KnowledgeBadge'
import KnowledgeStorage from './KnowledgeStorage'
import LockedKnowledge from './LockedKnowledge'
import { PointThumbnail } from './PointImage'
import { KNOWLEDGE_RETENTION_DAYS, knowledgeExpiry, type KnowledgeExpiry } from './expiry'

const home = 'knowledge-base'
const pageSize = 10
const states = ['全部状态', ...documentStatusOptions]
const generalOrder = (id: string) => isGeneralBase(id) ? GENERAL_BASE_IDS.indexOf(id) : GENERAL_BASE_IDS.length
const looks = {
  brand: [BrainCircuit, 'bg-accent-soft text-accent'],
  creative: [Clapperboard, 'bg-blue/10 text-blue'],
  rules: [ShieldCheck, 'bg-success/10 text-success'],
  custom: [Database, 'bg-accent-soft text-accent'],
} as const

function Identity({ base }: { base: Base }) {
  const [Icon, tone] = looks[base.id === 'brand' || base.id === 'creative' || base.id === 'rules' ? base.id : 'custom']
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={`grid size-11 shrink-0 place-items-center rounded-md ${tone}`}><Icon size={24} /></span>
      <div className="min-w-0">
        <p className="truncate text-base font-semibold" title={base.name}>{base.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <KnowledgeCategoryBadge id={base.id} />
          <BaseStatus base={base} showOtherStatuses={false} />
        </div>
      </div>
    </div>
  )
}

function BaseStatus({ base, showOtherStatuses }: { base: Base; showOtherStatuses: boolean }) {
  if (base.docs.some(d => d.state === '解析失败')) return <KnowledgeBadge tone="plain" className="bg-danger/10 px-1.5! font-medium text-[color:color-mix(in_srgb,var(--danger)_60%,var(--fg))]">有解析失败</KnowledgeBadge>
  if (!showOtherStatuses) return null
  if (base.docs.some(d => d.state === '待解析' || d.state === '解析中')) return <KnowledgeBadge tone="accent">解析中</KnowledgeBadge>
  if (base.docs.some(d => d.points.some(p => canReference(p)))) return null
  return <span className="whitespace-nowrap text-xs text-fg-2">{base.docs.length ? '暂无可用知识' : '待上传'}</span>
}

const cardStyles = {
  video: {
    background: 'bg-linear-to-br from-blue/5 via-blue/10 to-blue/20',
    badge: 'bg-surface/70 text-[color:color-mix(in_srgb,var(--blue)_65%,var(--fg))]',
    glow: 'bg-blue/25',
  },
  live: {
    background: 'bg-linear-to-br from-pink/5 via-pink/10 to-warning/20',
    badge: 'bg-surface/70 text-[color:color-mix(in_srgb,var(--pink)_65%,var(--fg))]',
    glow: 'bg-pink/25',
  },
  personal: {
    background: 'bg-linear-to-r from-transparent via-transparent to-accent/5',
    badge: '',
    glow: 'bg-accent/15',
  },
}

function BaseArtwork({ kind }: { kind: keyof typeof cardStyles }) {
  const glass = 'absolute bottom-0 left-0 grid place-items-center bg-linear-to-br text-white shadow-[var(--shadow-2)] ring-1 ring-inset ring-white/40 backdrop-blur-sm'
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/2 right-0 h-20 w-22 -translate-y-1/2 origin-right scale-70 @xs/card:scale-90 @sm/card:scale-100">
      <span className={`absolute inset-2 rounded-full blur-xl transition-opacity duration-300 group-hover/c:opacity-100 ${cardStyles[kind].glow} opacity-70`} />
      <div className="relative size-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[var(--ease-ui8)] motion-safe:group-hover/c:-translate-y-1 motion-safe:group-hover/c:scale-105">
        {kind === 'video' ? (
          <>
            <span className="absolute top-1 right-1 h-13 w-16 rotate-12 rounded-md bg-linear-to-br from-blue via-blue to-accent-press" />
            <span className={`${glass} bottom-1! h-14 w-18 -rotate-6 rounded-lg from-blue/45 to-blue/80`}>
              <span className="absolute inset-x-3 top-0 h-px bg-linear-to-r from-transparent via-white/80 to-transparent" />
              <span className="flex items-center gap-1">
                <Video variant="solid" size={24} />
                <span className="rounded-xs bg-surface px-1 text-sm leading-5 font-bold text-fg">LIVE</span>
              </span>
            </span>
          </>
        ) : kind === 'live' ? (
          <>
            <span className="absolute top-0 right-0 size-14 rounded-full bg-linear-to-br from-warning via-danger to-pink" />
            <span className={`${glass} left-1! size-16 -rotate-6 rounded-xl rounded-bl-xs from-pink/40 to-pink/80`}>
              <Mic variant="solid" size={40} />
            </span>
          </>
        ) : (
          <>
            <span className="absolute top-1 right-1 h-13 w-16 rotate-12 rounded-md bg-linear-to-br from-violet via-accent to-accent-press" />
            <span className={`${glass} bottom-1! h-14 w-18 -rotate-6 rounded-lg from-accent/45 to-accent/80`}>
              <span className="absolute inset-x-3 top-0 h-px bg-linear-to-r from-transparent via-white/80 to-transparent" />
              <Folder variant="solid" size={32} />
            </span>
          </>
        )}
      </div>
    </div>
  )
}

function BaseCard({ base, edit, remove }: { base: Base; edit: () => void; remove: () => void }) {
  const { name, avatar } = useUser()
  const preset = isGeneralBase(base.id)
  const kind = !preset ? 'personal' : base.id === 'creative' ? 'video' : 'live'
  const style = cardStyles[kind]
  const open = (points = false) => navigate(`${home}/${base.id}${points ? '/points' : ''}`)
  // 菜单通过 portal 渲染，从这组图标限定样式，不影响其他操作菜单。
  const compactMenu = '[[role=menu]:has(>[role=menuitem]>&)]:w-fit! [[role=menuitem]:has(>&)]:w-fit!'
  return (
    <Panel pad={false} className={`group/c @container/card relative isolate h-full ${style.background} transition-[translate,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:shadow-[var(--shadow-3)] focus-within:shadow-[var(--shadow-3)] motion-safe:hover:-translate-y-0.5 [&>div]:h-full`}>
      <div className="flex flex-col px-4 py-4 @xs/card:px-5 @xs/card:pt-5">
        <Btn v="ghost" className="absolute! inset-0 h-full! w-full cursor-pointer rounded-lg! hover:bg-transparent! focus-visible:outline-2 focus-visible:outline-accent active:scale-100!" aria-label={`进入${base.name}`} onClick={() => open()}>
          <span className="sr-only">{base.name}</span>
        </Btn>
        <div className="flex items-start justify-between">
          <div className="flex min-h-7 min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <div className="flex min-w-0 items-center gap-2">
              <p className="truncate text-base leading-7 font-bold tracking-tight text-fg @xs/card:text-lg" title={base.name}>{base.name}</p>
              {preset
                ? <KnowledgeBadge tone="plain" className={`font-semibold ${style.badge}`}>{knowledgeCategory(base.id)}</KnowledgeBadge>
                : <KnowledgeCategoryBadge id={base.id} />}
            </div>
            <BaseStatus base={base} showOtherStatuses />
          </div>
          {!preset && <div className="relative z-10 -mr-1 shrink-0 pointer-coarse:[&>div]:translate-x-0! pointer-coarse:[&>div]:opacity-100! [&_button]:cursor-pointer [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-accent">
            <MoreMenu title={base.name} place="below" actions={[
              { label: '编辑', icon: <Pencil size={16} className={compactMenu} aria-hidden />, onSelect: edit },
              { label: '删除', icon: <Trash2 size={16} className={compactMenu} aria-hidden />, danger: true, onSelect: remove },
            ]} />
          </div>}
        </div>
        <div className="pointer-events-none relative mt-2 flex flex-1 flex-col justify-between gap-2">
          <BaseArtwork kind={kind} />
          <p className="mr-17 line-clamp-2 min-h-10 text-sm leading-5 wrap-anywhere text-fg-2 @xs/card:mr-22 @sm/card:mr-26">{base.description || '暂无描述'}</p>
          <div className="-ml-2 flex flex-wrap items-center gap-x-1 @xs/card:gap-x-3">
            <Btn s="sm" v="ghost" className="pointer-events-auto cursor-pointer gap-1! rounded-sm! px-2! font-medium! hover:bg-surface/75! hover:text-accent!" onClick={() => open()}>
              <FileText size={16} />文档<span className="num ml-0.5 text-base font-semibold text-fg">{base.docs.length}</span>
            </Btn>
            <Btn s="sm" v="ghost" className="pointer-events-auto cursor-pointer gap-1! rounded-sm! px-2! font-medium! hover:bg-surface/75! hover:text-accent!" onClick={() => open(true)}>
              <Lightbulb size={16} />知识点<span className="num ml-0.5 text-base font-semibold text-fg">{pointCount(base)}</span>
            </Btn>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 text-xs leading-5 text-fg-2">
          {preset ? (
            <span className="flex shrink-0 items-center gap-1.5"><ShieldCheck size={16} />系统预置</span>
          ) : (
            <span className="flex min-w-0 items-center gap-1.5" title={`创建人：${name}`}>
              <CreatorAvatar name={name} src={avatar} />
              <span className="sr-only">创建人：</span><span className="truncate">{name}</span>
            </span>
          )}
          <span className="shrink-0">更新于 <span className="num">{formatTime(base.updated).slice(0, 10)}</span></span>
        </div>
      </div>
    </Panel>
  )
}

const cardGrid = { min: 250, max: 3, gap: 16 }

function BaseGallery({ bases, query, edit, remove }: {
  bases: Base[]; query: string; edit: (base: Base) => void; remove: (base: Base) => void
}) {
  const region = useRef<HTMLDivElement>(null)
  const [columns, setColumns] = useState(cardGrid.max)
  const [expanded, setExpanded] = useState(false)
  const collapsedRows = Math.max(1, Math.ceil(bases.filter(b => isGeneralBase(b.id)).length / columns))
  const hasMore = bases.length > columns * collapsedRows
  const isExpanded = hasMore && expanded

  useLayoutEffect(() => {
    const el = region.current
    if (!el) return
    const { min, max, gap } = cardGrid
    const measure = () => setColumns(Math.max(1, Math.min(max, Math.floor((el.clientWidth + gap) / (min + gap)))))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section aria-labelledby="knowledge-gallery-title" className="mt-4 space-y-2">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <div className="flex items-center gap-2">
          <p id="knowledge-gallery-title" role="heading" aria-level={2} className="font-bold tracking-tight leading-(--text-xl--line-height) text-[18px]">知识库</p>
          <span className="num text-base font-semibold text-fg-3">{bases.length}</span>
        </div>
        {hasMore && (
          <Btn v="ghost" className="ml-auto min-h-11 gap-1! p-0! text-sm! hover:bg-transparent! focus-visible:outline-2 focus-visible:outline-accent active:scale-100! active:bg-transparent!"
            aria-controls="knowledge-gallery-cards" aria-expanded={isExpanded}
            onClick={() => setExpanded(open => !open)}>
            {isExpanded ? '收起' : '展开'}
            {isExpanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
            {!isExpanded && <br className="hidden" />}
          </Btn>
        )}
      </div>
      <div ref={region} id="knowledge-gallery-cards">
        {bases.length > 0 ? (
          <AutoGrid {...cardGrid} rows={isExpanded ? undefined : collapsedRows}>
            {bases.map(b => <BaseCard key={b.id} base={b} edit={() => edit(b)} remove={() => remove(b)} />)}
          </AutoGrid>
        ) : (
          <Panel className="py-12 text-center">
            <Database size={40} className="mx-auto text-accent" />
            <p className="mt-4 text-base font-semibold">{query ? '没有匹配的知识库' : '还没有知识库'}</p>
            <p className="mt-2 text-sm text-fg-2">{query ? '换个名称或业务范围试试。' : '点击右上角「新建知识库」，开始整理业务资料。'}</p>
          </Panel>
        )}
      </div>
    </section>
  )
}

type Overlay =
  | { kind: 'form'; base?: Base }
  | { kind: 'delete'; base: Base }
  | { kind: 'upload'; base: Base }
  | { kind: 'remove' | 'retry'; entry: Entry }
  | { kind: 'remove-point'; entry: Entry; point: Point }
  | { kind: 'new-point'; entry: Entry; returnToDoc?: boolean; highlight?: string }
  | { kind: 'view'; docId: string; pointId?: string; highlight?: string; startEditing?: boolean }

function DocState({ doc, hideError }: { doc: Doc; hideError?: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <DocumentStatus state={doc.state} />
      {doc.error && !hideError && <span className="text-sm text-fg-2">{doc.error}</span>}
    </div>
  )
}

const documentTones: Record<string, [string, string]> = {
  XLSX: ['success', 'success'], 'FAQ.XLSX': ['success', 'blue'], CSV: ['success', 'success'],
  DOC: ['success', 'blue'], DOCX: ['blue', 'blue'], PDF: ['danger', 'danger'],
  PPT: ['warning', 'danger'], PPTX: ['warning', 'pink'], TXT: ['warning', 'warning'],
  EPUB: ['violet', 'accent'], MD: ['accent', 'blue'], MARKDOWN: ['blue', 'accent'],
  HTML: ['pink', 'danger'], JSONL: ['violet', 'pink'],
  PNG: ['pink', 'violet'], JPEG: ['warning', 'danger'], WEBP: ['blue', 'violet'],
}

function DocumentIcon({ name, compact = false }: { name: string; compact?: boolean }) {
  const id = useId()
  const ext = fileType(name)
  const label = ext === 'MARKDOWN' ? 'MD' : ext === 'FAQ.XLSX' ? 'FAQ' : ext
  const [top, bottom] = documentTones[ext] ?? ['accent', 'blue']
  const paper = 'M8.5 1H25L37 13V33.5Q37 39 31.5 39H8.5Q3 39 3 33.5V6.5Q3 1 8.5 1Z'
  return (
      <span aria-hidden="true" className={`relative shrink-0 text-white ${compact ? 'size-6' : 'size-7'}`}>
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id={`${id}-paper`} x1="25%" y1="0%" x2="75%" y2="100%" colorInterpolation="sRGB">
              <stop stopColor={`var(--${top})`} />
              <stop offset="1" stopColor={`var(--${bottom})`} />
            </linearGradient>
            <linearGradient id={`${id}-light`} x2="35%" y2="100%">
              <stop stopColor="currentColor" stopOpacity=".42" />
              <stop offset=".52" stopColor="currentColor" stopOpacity="0" />
              <stop offset=".87" stopColor="var(--color-black)" stopOpacity=".18" />
              <stop offset="1" stopColor="var(--color-black)" stopOpacity=".04" />
            </linearGradient>
            <linearGradient id={`${id}-fold`} x1="0%" y1="100%" x2="65%" y2="35%">
              <stop stopColor="currentColor" stopOpacity=".78" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".38" />
            </linearGradient>
          </defs>
          <path d={paper} fill={`url(#${id}-paper)`} />
          <path d={paper} fill={`url(#${id}-light)`} stroke="currentColor" strokeOpacity=".23" />
          <path d="M25 1V9Q25 13 29 13H37V18L26 15Q23 14 23.5 10Z" className="fill-black/10" />
          <path d="M25 1V9Q25 13 29 13H37Z" fill={`url(#${id}-fold)`} />
          <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity=".72">
            {['XLSX', 'FAQ.XLSX', 'CSV'].includes(ext) ? (
              <path d="M8 8H17M8 13H21" strokeDasharray="1.5 4" />
            ) : ['PNG', 'JPEG', 'WEBP', 'PPT', 'PPTX'].includes(ext) ? (
              <>
                <circle cx="10" cy="8" r="1.6" fill="currentColor" stroke="none" />
                <path d="M8 15L12 12L14 13.5L18 9L22 14" />
              </>
            ) : (
              <path d="M8 8H19M8 13H14" />
            )}
          </g>
        </svg>
        <span className="absolute inset-x-0 top-1/2 flex h-3 items-center justify-center rounded-xs bg-linear-to-br from-white/40 via-white/15 to-white/25 shadow-[var(--shadow-1)] ring-1 ring-white/40 ring-inset backdrop-blur-xs backdrop-saturate-150">
          <span className={`shrink-0 text-xs leading-none font-bold tracking-tight ${label.length > 4 ? 'scale-x-65' : label.length > 3 ? 'scale-x-75' : ''}`}>{label}</span>
        </span>
      </span>
  )
}

function DocumentName({ doc }: { doc: Doc }) {
  return (
    <div className="flex items-center gap-3">
      <DocumentIcon name={doc.name} compact />
      <span className="truncate font-medium" title={doc.name}>{doc.name}</span>
    </div>
  )
}

const exampleAvatars: Record<string, string | undefined> = { m2: zhouAvatar, m3: chenAvatar, m4: xuAvatar }

function CreatorCell({ creator, user }: { creator?: KnowledgeCreator; user: ReturnType<typeof useUser> }) {
  if (!creator) return <td className="whitespace-nowrap text-fg-2">未记录</td>
  const isCurrentUser = creator.id === user.id
  const name = isCurrentUser ? user.name : creator.name
  return (
    <td className="whitespace-nowrap text-fg-2">
      <span className="flex max-w-32 items-center gap-2" title={name}>
        <CreatorAvatar name={name} src={isCurrentUser ? user.avatar : exampleAvatars[creator.id]} />
        <span className="truncate">{name}</span>
      </span>
    </td>
  )
}

function Filter({ label, options, value, select }: { label: string; options: string[]; value: string; select: (s: string) => void }) {
  return (
    <div className="max-w-full [&_button>span]:max-w-36 [&_button>span]:truncate [&_div>div]:max-h-72 [&_div>div]:max-w-72 [&_div>div]:overflow-auto">
      <Dropdown icon={<ListFilter size={16} />} label={label} value={value} options={options} onChange={select} />
    </div>
  )
}

function readGuideHidden(key: string) {
  try { return sessionStorage.getItem(key) === 'hidden' } catch { return false }
}

export default function KnowledgePage() {
  const space = useSpace()
  return space === 'personal' ? <LockedKnowledge /> : <KnowledgeWorkspace />
}

function ExpiryReminder({ expiry, canRenew }: { expiry: KnowledgeExpiry; canRenew: boolean }) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const { remainingDays, expired, retentionDays } = expiry
  const title = expired ? '企业会员已到期' : `企业会员还有 ${remainingDays} 天到期`
  const renew = canRenew ? '请在保留期内续费' : '请联系企业管理员在保留期内续费'
  const message = !expired
    ? `会员到期后，知识库内容将保留 ${KNOWLEDGE_RETENTION_DAYS} 天。${renew}，逾期未续费，知识库内容将失效。`
    : retentionDays > 0
      ? `知识库内容还有 ${retentionDays} 天保留期。${renew}，逾期未续费，知识库内容将失效。`
      : `到期后的 ${KNOWLEDGE_RETENTION_DAYS} 天保留期已结束。未续费的知识库内容将失效。`
  return (
    <section aria-label="会员到期提醒" className={`rounded-lg px-4 py-3 ${expired ? 'bg-danger/10' : 'bg-warning/10'}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div role="status" className="flex min-w-0 flex-[1_1_20rem] items-start gap-3">
          <CircleAlert size={20} aria-hidden className={`mt-0.5 shrink-0 ${expired ? 'text-danger' : 'text-warning'}`} />
          <div className="min-w-0">
            <p className="text-base font-semibold text-fg">{title}</p>
            <p className="mt-0.5 text-sm leading-6 text-fg-2">{message}</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Btn type="button" v="secondary" className="relative h-9! text-sm after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:outline-2 focus-visible:outline-accent" onClick={() => goRecharge('enterprise')}>
            {canRenew ? '立即续费' : '查看企业套餐'}<ArrowRight size={16} aria-hidden />
          </Btn>
          <Btn type="button" v="ghost" className="size-11! p-0! hover:bg-transparent! active:bg-transparent! focus-visible:outline-2 focus-visible:outline-accent" aria-label="关闭会员到期提醒" onClick={() => setDismissed(true)}>
            <X size={16} aria-hidden />
          </Btn>
        </div>
      </div>
    </section>
  )
}

function KnowledgeWorkspace() {
  const [id, tab, docId, pointId] = useSubPath()
  const user = useUser()
  const space = useCurrentSpace()
  const expiry = knowledgeExpiry(space.expire)
  const canRenew = space.role === '管理员'
  const { key, bases, store } = useKnowledge()
  const base = bases.find(b => b.id === id)
  const guideKey = `wx:knowledge:guide:${key}`
  const [guidePreference, setGuidePreference] = useState<{ key: string; hidden: boolean } | null>(null)
  const guideHidden = guidePreference?.key === guideKey ? guidePreference.hidden : readGuideHidden(guideKey)
  function toggleGuide() {
    const hidden = !guideHidden
    setGuidePreference({ key: guideKey, hidden })
    try {
      if (hidden) sessionStorage.setItem(guideKey, 'hidden')
      else sessionStorage.removeItem(guideKey)
    } catch {
      // 浏览器禁用存储时，仍可在当前页面切换指引。
    }
  }
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [library, setLibrary] = useState('')
  const [source, setSource] = useState('')
  const [points, setPoints] = useState(tab === 'points')
  const [page, setPage] = useState(1)
  const [edge, setEdge] = useState({ start: true, end: true })
  const frozen = `@min-2xl:sticky right-0 transition-[background-color,box-shadow] ${edge.end ? '' : '@min-2xl:shadow-[var(--shadow-freeze-r)]'}`
  const [overlay, show] = useState<Overlay | null>(null)
  const close = () => show(null)
  const reset = () => { setSearch(''); setFilter(''); setLibrary(''); setSource(''); setPage(1) }
  const changeTab = (next: boolean, doc?: Doc) => {
    reset()
    setPoints(next)
    if (doc) setSource(doc.id)
    close()
  }
  useEffect(() => {
    changeTab(tab === 'points')
    setQuery('')
    if (tab === 'source' && docId) show({ kind: 'view', docId, highlight: pointId })
  }, [id, tab, docId, pointId])

  const readOnly = !!base && isGeneralBase(base.id)
  const visible = base ? [base] : bases
    .filter(b => normalize(`${b.name} ${knowledgeCategory(b.id)} ${b.scope} ${b.description}`).includes(normalize(query)))
    .sort((a, b) => generalOrder(a.id) - generalOrder(b.id))
  const allDocs = visible.filter(b => !library || b.id === library)
    .flatMap(base => base.docs.map(doc => ({ base, doc }))).sort((a, b) => b.doc.uploaded - a.doc.uploaded)
  const rows: (Entry & { point?: Point })[] = points
    ? allDocs.filter(e => !source || e.doc.id === source)
      .flatMap(e => e.doc.points.map(point => ({ ...e, point })))
      .filter(({ point }) => normalize(point.title + point.content).includes(normalize(search)))
      .sort((a, b) => b.point.updated - a.point.updated)
    : allDocs.filter(({ doc }) => (!filter || documentStatusLabel(doc.state) === filter) && normalize(doc.name).includes(normalize(search)))
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const cur = Math.min(page, pages)
  const current = overlay?.kind === 'view' ? allDocs.find(e => e.doc.id === overlay.docId) : undefined
  const selected = overlay?.kind === 'view' && current?.doc.points.find(p => p.id === overlay.pointId)
  const upload = () => base && show({ kind: 'upload', base })
  const view = (doc: Doc, point?: Point) => show({ kind: 'view', docId: doc.id, pointId: point?.id })
  const headings = [
    points ? '知识点' : '文档名称', ...(!base ? ['所属知识库'] : []),
    ...(points ? ['来源文档'] : ['文件类型', '解析状态', '知识点']), '创建人', points ? '更新时间' : '上传时间', '操作',
  ]
  const title = '创作智库'
  const names = allDocs.map(({ doc, base }) => allDocs.some(e => e.doc.id !== doc.id && e.doc.name === doc.name)
    ? `${base.name} · ${doc.name}` : doc.name)
  const createWithKnowledge = () => navigate(`director-workflow/knowledge${base ? `/${base.id}` : ''}`)

  if (id && !base) return (
    <div className="g-sec content-start">
      <TopBar left={<PageTitle name={title} />} />
      <Panel className="py-10 text-center">
        <p className="mb-4 text-fg-2">该知识库已删除或当前空间无权访问</p>
        <Btn v="secondary" onClick={() => navigate(home)}>返回知识库列表</Btn>
      </Panel>
    </div>
  )

  const actions = (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {!base && <div className="max-w-full [&>div]:max-w-full"><SearchAction value={query} placeholder="搜索知识库" onChange={v => { setQuery(v); reset() }} /></div>}
      {!base && (
        <Btn v="ghost" className="relative h-9! gap-1.5! bg-surface px-3! font-normal! tracking-normal! shadow-[var(--shadow-card)] after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:outline-2 focus-visible:outline-accent active:scale-100! active:bg-surface-2!"
          aria-expanded={!guideHidden} aria-controls="knowledge-guide" onClick={toggleGuide}>
          <Lightbulb size={16} aria-hidden />
          {guideHidden ? '显示指引' : '隐藏指引'}
        </Btn>
      )}
      <ActionBtn icon={<Sparkles size={16} />} onClick={createWithKnowledge}>去创作</ActionBtn>
      {base ? (
        !readOnly && <ActionBtn primary="accent" icon={<UploadIcon size={16} />} onClick={upload}>上传文档</ActionBtn>
      ) : (
        <ActionBtn primary="accent" icon={<Plus size={16} />} onClick={() => show({ kind: 'form' })}>新建知识库</ActionBtn>
      )}
      {!base && <KnowledgeStorage bases={bases} space={space} expiry={expiry} />}
    </div>
  )

  return (
    <div className="g-sec @container relative isolate content-start pb-10">
      <TopBar left={base ? <Breadcrumb path={[title, base.name]} onGo={() => navigate(home)} /> : <div className="flex items-center gap-2"><PageTitle name={title} /></div>} right={actions}
        className="@max-2xl:static @max-2xl:[&>div:last-child]:h-auto! @max-2xl:[&>div:last-child]:flex-col @max-2xl:[&>div:last-child]:items-start @max-2xl:[&>div:last-child]:gap-3 [&>div:last-child>div:first-child]:min-w-0 [&>div:last-child>div:first-child]:max-w-full" />
      {!base && expiry.showReminder && <ExpiryReminder expiry={expiry} canRenew={canRenew} />}
      {base ? (
        <Panel className="[&>div]:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Identity base={base} />
            {readOnly ? <p className="text-sm text-fg-2">系统预置 · 只读</p> : <div className="flex flex-wrap items-center gap-3">
              <Btn s="sm" v="secondary" onClick={() => show({ kind: 'form', base })}><Pencil size={16} />编辑信息</Btn>
              <Btn s="sm" v="ghost" className="w-8 px-0! hover:text-danger!" aria-label="删除知识库" onClick={() => show({ kind: 'delete', base })}><Trash2 size={16} /></Btn>
            </div>}
          </div>
          {base.description && <p className="mt-3 text-sm leading-6 break-all text-fg-2">{base.description}</p>}
        </Panel>
      ) : (
        <>
          <KnowledgeOverview bases={bases} guideHidden={guideHidden} />
          <BaseGallery key={normalize(query)} bases={visible} query={query}
            edit={base => show({ kind: 'form', base })} remove={base => show({ kind: 'delete', base })} />
        </>
      )}
      {visible.length > 0 && (
        <Panel pad={false} className="mt-2">
          <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 @min-2xl:px-5 @max-sm:[&_[role=tablist]]:gap-3">
            <UnderlineTabs tabs={[
              `${base ? '文档管理' : '全部文档'} (${visible.reduce((n, b) => n + b.docs.length, 0)})`,
              `${base ? '知识点管理' : '全部知识点'} (${visible.reduce((n, b) => n + pointCount(b), 0)})`,
            ]} value={points ? 1 : 0} onChange={i => changeTab(i === 1)} />
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Field layout="icon" icon="search" value={search} placeholder={points ? '搜索知识点标题或内容' : '搜索文档名称'} className="w-52 max-w-full" onChange={v => { setSearch(v); setPage(1) }} />
              {!base && <Filter label="所属知识库" options={['全部知识库', ...visible.map(b => b.name)]} value={visible.find(b => b.id === library)?.name ?? '全部知识库'}
                select={name => { setLibrary(visible.find(b => b.name === name)?.id ?? ''); setSource(''); setPage(1) }} />}
              {points && <Filter label="来源文档" options={['全部文档', ...names]} value={names[allDocs.findIndex(e => e.doc.id === source)] ?? '全部文档'}
                select={name => { setSource(allDocs[names.indexOf(name)]?.doc.id ?? ''); setPage(1) }} />}
              {!points && <Filter label="解析状态" options={states}
                value={filter || '全部状态'} select={v => { setFilter(v === '全部状态' ? '' : v); setPage(1) }} />}
            </div>
          </div>
          {rows.length ? (
            <ScrollArea axis="x" showScrollbar onEdge={setEdge}>
              <table className="w-full min-w-max text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
                <thead className="bg-surface-2 text-xs text-fg-2">
                  <tr>{headings.map(h => h === '操作'
                    ? <th key={h} data-wheel-skip className={`${frozen} bg-surface-2 text-right`}>{h}</th>
                    : <th key={h} className="first:pl-5!">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.slice((cur - 1) * pageSize, cur * pageSize).map(({ doc, base: b, point }) => {
                    const entry = { base: b, doc }
                    const rowReadOnly = isGeneralBase(b.id)
                    const pointLabel = point?.title || point?.image?.alt || '知识点'
                    return (
                      <tr key={point?.id ?? doc.id} className="group/c cursor-pointer transition-colors hover:bg-surface-2/60" onClick={() => view(doc, point)}>
                        <td className="max-w-72 pl-5!">
                          {point?.image ? (
                            <div className="flex items-center gap-3">
                              <PointThumbnail image={point.image} onOpen={() => view(doc, point)} />
                              <span className="min-w-0 line-clamp-2 text-sm leading-5 text-fg" title={point.content}>{point.content}</span>
                            </div>
                          ) : point ? (
                            <>
                              <span className="block truncate font-medium" title={point.title}>{point.title}</span>
                              <span className="mt-1 block truncate text-xs text-fg-2">{point.content}</span>
                            </>
                          ) : <DocumentName doc={doc} />}
                        </td>
                        {!base && <td className="max-w-44 truncate text-fg-2" title={b.name}>{b.name}</td>}
                        {point ? (
                          <td className="max-w-44 truncate text-fg-2" title={doc.name}>{doc.name}</td>
                        ) : (
                          <>
                            <td className="text-xs font-medium text-fg-2">{fileType(doc.name)}</td>
                            <td className="max-w-48 whitespace-normal">
                              <DocState doc={doc} hideError={base?.id === 'rules' && doc.name === '预算与审批规则.docx' && doc.error === '解析服务超时，请重新解析。'} />
                            </td>
                            <td className="num cursor-default text-fg-2" onClick={e => e.stopPropagation()}>{doc.points.length}</td>
                          </>
                        )}
                        <CreatorCell creator={point?.manual ? point.creator : doc.creator} user={user} />
                        <td className="num text-fg-2">{formatTime(point?.updated ?? doc.uploaded)}</td>
                        <td data-wheel-skip className={`${frozen} bg-surface group-hover/c:bg-surface-2`} onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            {!rowReadOnly && !point && doc.state === '解析失败'
                              ? <Btn s="sm" v="ghost" className="text-accent!" onClick={() => show({ kind: 'retry', entry })}>重新解析</Btn>
                              : <Btn s="sm" v="ghost" className={`text-accent! ${point ? 'min-h-11 focus-visible:outline-2 focus-visible:outline-accent' : ''}`} aria-label={point ? `查看 ${pointLabel}` : undefined} onClick={() => view(doc, point)}>查看</Btn>}
                            {!rowReadOnly && <div className={`[&>div]:translate-x-0! [&>div]:opacity-100! ${point ? 'ml-1 [&>div>button]:relative [&>div>button]:after:absolute [&>div>button]:after:-inset-2 [&>div>button]:focus-visible:outline-2 [&>div>button]:focus-visible:outline-accent' : ''}`}>
                              <MoreMenu title={point ? pointLabel : doc.name} actions={point ? [
                                { label: '编辑', icon: <Pencil size={16} />, onSelect: () => show({ kind: 'view', docId: doc.id, pointId: point.id, startEditing: true }) },
                                { label: '删除', icon: <Trash2 size={16} />, danger: true, onSelect: () => show({ kind: 'remove-point', entry, point }) },
                              ] : [
                                { label: '新增知识点', icon: <Plus size={16} />, onSelect: () => show({ kind: 'new-point', entry }) },
                                ...(doc.state === '已完成' ? [{ label: '重新解析', icon: <RefreshCw size={16} />, onSelect: () => show({ kind: 'retry', entry }) }] : []),
                                ...(doc.state === '解析失败' ? [{ label: '查看文档', icon: <FileText size={16} />, onSelect: () => view(doc) }] : []),
                                { label: '删除文档', icon: <Trash2 size={16} />, danger: true, onSelect: () => show({ kind: 'remove', entry }) },
                              ]} />
                            </div>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
              <div className="grid size-16 place-items-center rounded-lg bg-accent-soft text-accent">{points ? <Lightbulb size={32} /> : <FileText size={32} />}</div>
              {search || filter || library || source ? (
                <><span>没有符合条件的{points ? '知识点' : '文档'}</span><Btn v="secondary" s="sm" onClick={reset}>清除筛选</Btn></>
              ) : (
                <>
                  <p className="font-semibold">{points ? '暂无知识点' : '还没有文档'}</p>
                  <p className="text-sm text-fg-2">文档解析完成后，提取的知识点会自动用于相关创作。</p>
                  {base && !readOnly && !base.docs.length && <Btn onClick={upload}><UploadIcon size={16} />上传第一份文档</Btn>}
                </>
              )}
            </div>
          )}
          {pages > 1 && <footer className="flex h-14 items-center border-t border-line px-4"><Pager className="flex-1" cur={cur} pages={pages} total={rows.length} onGo={setPage} /></footer>}
        </Panel>
      )}
      {overlay?.kind === 'form' && <BaseForm base={overlay.base} close={close} onCreated={id => navigate(`${home}/${id}`)} />}
      {overlay?.kind === 'upload' && <UploadForm base={overlay.base} close={close} done={() => changeTab(false)} />}
      {overlay?.kind === 'delete' && (
        <ConfirmModal open title="删除知识库？" desc={`「${overlay.base.name}」及其中的 ${overlay.base.docs.length} 份文档、${pointCount(overlay.base)} 个知识点将永久删除。关联任务和项目不再检索该库，历史生成结果保留，但无法回查原文。`}
          onClose={close} onConfirm={() => {
            store.deleteBase(overlay.base.id)
            reset()
            if (base) navigate(home)
            toast.success('知识库已删除')
          }} />
      )}
      {overlay?.kind === 'remove' && (
        <ConfirmModal open title="删除文档？" desc={`「${overlay.entry.doc.name}」及关联的 ${overlay.entry.doc.points.length} 个知识点将被删除，后续任务无法再引用，历史结果不受影响。`}
          onClose={close} onConfirm={() => {
            store.deleteDoc(overlay.entry.base.id, overlay.entry.doc.id)
            toast.success('文档和关联知识点已删除')
          }} />
      )}
      {overlay?.kind === 'remove-point' && (
        <DeletePointConfirm entry={overlay.entry} point={overlay.point} close={close} onDeleted={close} />
      )}
      {overlay?.kind === 'new-point' && (
        <NewPointForm entry={overlay.entry}
          close={() => show(overlay.returnToDoc ? { kind: 'view', docId: overlay.entry.doc.id, highlight: overlay.highlight } : null)}
          onCreated={point => show(overlay.returnToDoc ? { kind: 'view', docId: overlay.entry.doc.id, highlight: point.id } : null)} />
      )}
      {overlay?.kind === 'retry' && (
        <ConfirmModal open title="重新解析文档？" tone="warning" confirm="重新解析"
          desc={`将根据「${overlay.entry.doc.name}」的原文重新提取知识点。原文提取的知识点会重置，手动新增的知识点会保留。`}
          onClose={close} onConfirm={() => { store.retry(overlay.entry.base.id, overlay.entry.doc); changeTab(false); toast.info('已开始重新解析') }} />
      )}
      {overlay?.kind === 'view' && current && (selected ? (
        <PointDrawer key={selected.id} entry={current} point={selected} startEditing={overlay.startEditing} close={close}
          onSource={() => show({ kind: 'view', docId: current.doc.id, highlight: selected.id })} />
      ) : (
        <DocumentDrawer entry={current} icon={<DocumentIcon name={current.doc.name} />} highlight={overlay.highlight} close={close} onPoint={p => view(current.doc, p)}
          onAddPoint={() => show({ kind: 'new-point', entry: current, returnToDoc: true, highlight: overlay.highlight })}
          onRetry={() => show({ kind: 'retry', entry: current })} />
      ))}
    </div>
  )
}
