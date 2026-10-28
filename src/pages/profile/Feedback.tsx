import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Btn, CircleAlert, Info, FIELD_GAP, Field, FieldLayout, FileText, HelpCircle, Icons, Lightbulb, Panel, Tag, X, cols, toast, useCompact } from '@/aurora-kit'
import { useUser } from '@/app/user'
import { Seg } from '@/pages/ad-compass/parts'
import { DataTable, LinkBtn, StatusText, fmtTime, type Col, type StatusTone } from './parts'

const KINDS = [
  { k: 'bug', name: 'Bug 反馈', desc: '功能异常、报错或卡顿', icon: <CircleAlert size={20} />, tone: 'danger' },
  { k: 'idea', name: '功能建议', desc: '希望新增或改进的能力', icon: <Lightbulb size={20} />, tone: 'violet' },
  { k: 'ask', name: '使用疑问', desc: '不清楚如何操作或计费', icon: <HelpCircle size={20} />, tone: 'warning' },
] as const
type Kind = (typeof KINDS)[number]['k']
const kindOf = (k: Kind) => KINDS.find((x) => x.k === k)!

const MODULES = ['爆款拆解', '爆款复刻', '一键梦工厂', '画布', '工具箱', '资产库', '我的作品', '会员与影豆', '其他']

type TicketStatus = '待处理' | '处理中' | '已解决' | '已关闭'
const STATUS_TONE: Record<TicketStatus, StatusTone> = { 待处理: 'blue', 处理中: 'warning', 已解决: 'success', 已关闭: 'muted' }
type Ticket = { id: string; kind: Kind; module: string; content: string; files: number; at: number; status: TicketStatus; reply?: string }

/* 工单记录（模块级：切换栏目后保留新提交的工单） */
const d = (n: number) => Date.now() - n * 864e5
let tickets: Ticket[] = [
  { id: 'FB2506180012', kind: 'bug', module: '画布', content: '画布中拖动视频节点时偶尔会卡顿，节点较多（30 个以上）时尤为明显，刷新后恢复。', files: 2, at: d(0.2), status: '待处理' },
  { id: 'FB2506150087', kind: 'idea', module: '爆款复刻', content: '希望批量复刻支持为每条视频单独设置字幕样式，目前只能统一设置。', files: 0, at: d(3), status: '处理中', reply: '感谢建议，产品团队已评估，预计在 7 月版本支持单条字幕样式。' },
  { id: 'FB2506090033', kind: 'ask', module: '会员与影豆', content: '会员发放的影豆到期后会清零吗？充值的影豆有没有有效期？', files: 0, at: d(9), status: '已解决', reply: '会员影豆随会员周期发放，周期结束后清零；充值影豆长期有效。消耗时优先使用赠送与会员影豆。' },
  { id: 'FB2505280104', kind: 'bug', module: '工具箱', content: '视频去水印处理 4K 素材时提示失败，但影豆已被扣除。', files: 1, at: d(21), status: '已解决', reply: '问题已修复，失败任务的影豆已退回账户，请在影豆记录中查看。' },
  { id: 'FB2505120019', kind: 'idea', module: '资产库', content: '资产库文件夹希望支持按颜色标记。', files: 0, at: d(37), status: '已关闭', reply: '已记录到需求池，当前版本暂不排期，感谢反馈。' },
]
const subs = new Set<() => void>()
const useTickets = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => tickets,
  )
const addTicket = (t: Ticket) => {
  tickets = [t, ...tickets]
  subs.forEach((f) => f())
}

const TABS = [
  { k: 'new', name: '提交反馈' },
  { k: 'list', name: '反馈记录' },
] as const

/** 用户反馈：提交工单（类型 / 关联功能 / 描述 / 附件 / 联系方式）与工单记录 */
export default function FeedbackSection() {
  const list = useTickets()
  const [tab, setTab] = useState<'new' | 'list'>('new')
  return (
    <>
      <div className="flex">
        <Seg label="反馈" options={TABS.map((t) => (t.k === 'list' ? { ...t, name: `${t.name} ${list.length}` } : t))} value={tab} onChange={setTab} />
      </div>
      {tab === 'new' ? <FeedbackForm onDone={() => setTab('list')} /> : <TicketTable list={list} />}
    </>
  )
}

type Attach = { id: number; file: File; url?: string }
const MAX_FILES = 6
const MAX_SIZE = 20 << 20
let fileSeq = 1

function FeedbackForm({ onDone }: { onDone: () => void }) {
  const compact = useCompact()
  const user = useUser()
  const [kind, setKind] = useState<Kind>('bug')
  const [module, setModule] = useState('')
  const [content, setContent] = useState('')
  const [files, setFiles] = useState<Attach[]>([])
  const [over, setOver] = useState(false)
  const [contact, setContact] = useState(user.phone)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const filesRef = useRef(files)
  filesRef.current = files
  useEffect(() => () => filesRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url)), [])

  const tooShort = content.trim().length < 10
  const add = (list: File[]) => {
    const ok = list.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))
    if (ok.length < list.length) toast.error('仅支持图片或视频文件')
    const sized = ok.filter((f) => f.size <= MAX_SIZE)
    if (sized.length < ok.length) toast.error('单个文件不能超过 20 MB')
    const room = MAX_FILES - files.length
    if (sized.length > room) toast.warning(`最多上传 ${MAX_FILES} 个附件`)
    setFiles((fs) => [...fs, ...sized.slice(0, Math.max(0, room)).map((file) => ({ id: fileSeq++, file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined }))])
  }
  const remove = (id: number) =>
    setFiles((fs) => {
      const f = fs.find((x) => x.id === id)
      if (f?.url) URL.revokeObjectURL(f.url)
      return fs.filter((x) => x.id !== id)
    })
  const submit = () => {
    setTried(true)
    if (tooShort) return toast.error('请至少用 10 个字描述问题')
    setBusy(true)
    window.setTimeout(() => {
      const now = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      addTicket({ id: `FB${String(now.getFullYear()).slice(2)}${p(now.getMonth() + 1)}${p(now.getDate())}${String(Math.floor(Math.random() * 1e4)).padStart(4, '0')}`, kind, module: module || '其他', content: content.trim(), files: files.length, at: now.getTime(), status: '待处理' })
      setBusy(false)
      toast.success('工单已提交，处理进度可在反馈记录中查看')
      onDone()
    }, 600)
  }

  return (
    <Panel>
      {/* 表单项统一内嵌标签；各项之间统一 FIELD_GAP 间距 */}
      <FieldLayout value="inline">
      <div className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <div role="radiogroup" aria-label="反馈类型" aria-required style={cols(3, 3, compact)}>
          {KINDS.map((k) => {
            const on = k.k === kind
            return (
              <button
                key={k.k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setKind(k.k)}
                className={`flex min-w-0 items-center gap-3 rounded-md border p-3 text-left transition-all duration-200 ease-[var(--ease-ui8)] outline-none focus-visible:ring-4 focus-visible:ring-accent/25 ${on ? 'border-accent bg-accent-soft' : 'border-line-2 bg-surface-2 hover:border-fg-3/50'}`}
              >
                <span className={`grid size-10 shrink-0 place-items-center rounded-sm transition-colors ${on ? 'bg-accent text-white' : 'bg-surface-3 text-fg-2'}`}>{k.icon}</span>
                <span className="min-w-0">
                  <span className={`block truncate text-[14px] font-semibold ${on ? 'text-accent' : 'text-fg'}`}>{k.name}</span>
                  <span className="mt-0.5 block truncate text-[12px] text-fg-3">{k.desc}</span>
                </span>
              </button>
            )
          })}
        </div>

      <Field kind="select" label="关联功能" placeholder="选择问题所在的功能（选填）" options={MODULES} value={module} onChange={setModule} />

      <Field kind="textarea" label="详细描述" required rows={6} max={500} value={content} onChange={setContent} state={tried && tooShort ? 'error' : 'default'} error="请至少用 10 个字描述问题" placeholder={kind === 'bug' ? '请描述问题出现的页面、操作步骤与期望结果，例如：在画布中连续拖动 30 个节点后出现卡顿…' : kind === 'idea' ? '希望增加什么功能？在什么场景下使用？' : '请描述你遇到的疑问，我们会尽快回复'} />

      <div aria-label="截图 / 录屏" className="flex flex-wrap gap-2">
          {files.map((f) => (
            <div key={f.id} className="group relative size-24 overflow-hidden rounded-sm bg-surface-2">
              {f.url ? (
                <img src={f.url} alt={f.file.name} className="size-full object-cover" />
              ) : (
                <span className="flex size-full flex-col items-center justify-center gap-1 px-2 text-fg-3">
                  <FileText size={20} />
                  <span className="w-full truncate text-center text-[11px]">{f.file.name}</span>
                </span>
              )}
              <button type="button" onClick={() => remove(f.id)} aria-label={`移除 ${f.file.name}`} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/55 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100">
                <X size={16} className="scale-75" />
              </button>
            </div>
          ))}
          {files.length < MAX_FILES && (
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => (e.preventDefault(), setOver(true))}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setOver(false)
                add([...e.dataTransfer.files])
              }}
              className={`flex h-24 min-w-24 flex-col items-center justify-center gap-1.5 rounded-sm border border-dashed px-4 text-center transition-all duration-200 outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20 ${over ? 'border-accent bg-accent-soft' : 'border-fg-3/40 bg-surface-2 hover:border-accent/70'} ${files.length ? '' : 'flex-1 flex-row gap-3'}`}
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-full ${over ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
                <Icons.Upload size={16} />
              </span>
              {files.length ? (
                <span className="text-[12px] text-fg-3">
                  继续添加 <span className="num">{files.length}/{MAX_FILES}</span>
                </span>
              ) : (
                <span className="text-left">
                  <span className="block text-[13px] font-semibold text-fg">
                    {over ? '松开即可上传' : '拖拽截图或录屏到此处，或'} {!over && <span className="text-accent">点击选择</span>}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-fg-3">支持图片与视频，最多 {MAX_FILES} 个，单个不超过 20 MB</span>
                </span>
              )}
            </button>
          )}
          <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => (add([...(e.target.files ?? [])]), (e.target.value = ''))} />
      </div>

      <HintInput label="联系方式" hint="仅用于工作人员回访，不会公开展示" value={contact} onChange={setContact} placeholder="手机号 / 邮箱 / 微信号，便于工作人员回访" />

      <div className="mt-3 flex items-center justify-end gap-2 border-t border-line pt-4">
        <Btn v="ghost" disabled={busy} onClick={() => (setContent(''), setModule(''), setFiles([]), setTried(false))}>
          清空
        </Btn>
        <Btn onClick={submit} disabled={busy}>
          {busy ? '提交中…' : '提交工单'}
        </Btn>
      </div>
      </div>
      </FieldLayout>
    </Panel>
  )
}

/**
 * 内嵌标签单行输入框（外观与 Aurora Field layout="inline" 一致），标签右侧附提示按钮：悬浮 / 聚焦时展开说明。
 * Field 的 label 仅支持纯文本，故在此组合。
 */
function HintInput({ label, hint, value, onChange, placeholder }: { label: string; hint: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="group/f relative flex h-10 w-full items-center rounded-sm border border-line-2 bg-surface-2 text-[14px] text-fg transition-all duration-200 ease-[var(--ease-ui8)] focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20 hover:border-fg-3/50">
      <label htmlFor="fb-contact" className="shrink-0 pl-3 whitespace-nowrap text-fg-3">
        {label}
      </label>
      <span className="group/h relative ml-1 inline-flex">
        <button type="button" aria-label={`${label}说明`} className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors outline-none hover:text-fg focus-visible:text-fg">
          <Info size={14} />
        </button>
        <span role="tooltip" className="pointer-events-none invisible absolute top-full left-0 z-20 mt-1.5 rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed whitespace-nowrap text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-focus-within/h:visible group-focus-within/h:opacity-100 group-hover/h:visible group-hover/h:opacity-100">
          {hint}
        </span>
      </span>
      {/* 半高分割线：与 Field 内嵌标签一致 */}
      <span className="ml-2 h-5 w-px shrink-0 bg-fg-3/30" />
      <input id="fb-contact" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-full min-w-0 flex-1 bg-transparent pr-3 pl-2.5 outline-none placeholder:text-fg-3" />
    </div>
  )
}

function TicketTable({ list }: { list: Ticket[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const cols: Col<Ticket>[] = [
    { key: 'id', title: '工单编号', cell: (r) => <span className="num text-fg-2">{r.id}</span> },
    { key: 'kind', title: '反馈类型', cell: (r) => <Tag tone={kindOf(r.kind).tone}>{kindOf(r.kind).name}</Tag> },
    { key: 'module', title: '关联功能', cell: (r) => <span className="text-fg-2">{r.module}</span> },
    {
      key: 'content',
      title: '反馈内容',
      className: 'max-w-[300px]',
      cell: (r) => (
        <span className="block truncate" title={r.content}>
          {r.content}
        </span>
      ),
    },
    { key: 'files', title: '附件', align: 'right', cell: (r) => <span className="num text-fg-2">{r.files || '—'}</span> },
    { key: 'at', title: '提交时间', cell: (r) => <span className="num text-fg-2">{fmtTime(r.at)}</span> },
    { key: 'status', title: '处理状态', cell: (r) => <StatusText tone={STATUS_TONE[r.status]}>{r.status}</StatusText> },
  ]
  return (
    <DataTable
      cols={cols}
      rows={list}
      min={1000}
      empty="暂无反馈记录"
      action={{
        title: '操作',
        w: 'w-[96px]',
        cell: (r) => (
          <LinkBtn tone="accent" onClick={() => setOpen(open === r.id ? null : r.id)}>
            {open === r.id ? '收起' : '查看'}
          </LinkBtn>
        ),
      }}
      after={(r) =>
        open === r.id && (
          <tr>
            <td colSpan={cols.length + 1} className="bg-surface-2 px-4 py-4">
              <Detail label="反馈内容">{r.content}</Detail>
              <Detail label="官方回复">{r.reply ?? <span className="text-fg-3">工作人员处理中，回复后将通过站内消息与联系方式通知你</span>}</Detail>
            </td>
          </tr>
        )
      }
    />
  )
}

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <Fragment>
    <div className="text-[12px] text-fg-3 not-first:mt-3">{label}</div>
    <p className="mt-1 max-w-[72ch] text-[13px] leading-relaxed whitespace-normal text-fg">{children}</p>
  </Fragment>
)
