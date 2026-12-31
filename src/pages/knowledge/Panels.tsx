import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight, Btn, Check, CheckIcon, ChevronDown, ConfirmModal, Database, Drawer, Field, FileText, Modal, ModalBody, ModalFoot, Pencil, Plus, RefreshCw,
  Ring, TitleHead, Trash2, UnderlineTabs, Upload, X, toast,
} from '@/aurora-kit'
import { useUser } from '@/app/user'
import { fileType, formats, formatTime, isGeneralBase, isText, maxDocumentSize, normalize, sampleName, sampleText, type Base, type Entry, type Point } from './model'
import DocumentStatus from './DocumentStatus'
import { PointImage, PointImagePreview, PointImageTrigger } from './PointImage'
import { downloadDocument, downloadUrl, linkFormats, suggestedFile } from './linkUpload'
import { useKnowledge } from './store'

type Close = { close: () => void }
export function CloseBtn({ close }: Close) {
  return <Btn s="sm" v="ghost" className="w-8 px-0!" aria-label="关闭" onClick={close}><X size={20} /></Btn>
}

const futureContentTypes = [
  { id: 'media', label: '音视频' },
  { id: 'structured', label: '结构化文档' },
]

function KnowledgeContentTypes() {
  return (
    <div role="radiogroup" aria-labelledby="knowledge-content-type" className="space-y-1">
      <p id="knowledge-content-type" className="text-sm font-medium text-fg-2">内容</p>
      <div className="flex flex-wrap gap-x-4 [&_label]:min-h-11">
        <Check radio on label="图像/富文本" />
        {futureContentTypes.map(({ id, label }) => (
          <div key={id} role="group" tabIndex={0} aria-label={label} aria-describedby={`knowledge-content-${id}`}
            className="group/soon relative rounded-xs text-fg-2 focus-visible:outline-2 focus-visible:outline-accent [&>label]:opacity-100!">
            <Check radio on={false} disabled label={label} />
            <span role="tooltip" id={`knowledge-content-${id}`}
              className="invisible absolute bottom-full left-0 z-10 mb-1 whitespace-nowrap rounded-sm bg-surface-3 px-2 py-1 text-sm text-fg shadow-[var(--shadow-2)] group-focus-within/soon:visible group-hover/soon:visible">
              敬请期待
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function BaseForm({ base, close, onCreated }: Close & { base?: Base; onCreated: (id: string) => void }) {
  const { store, bases } = useKnowledge()
  const [name, setName] = useState(base?.name ?? '')
  const [englishName, setEnglishName] = useState(base?.englishName ?? '')
  const [description, setDescription] = useState(base?.description ?? '')
  const [scope, setScope] = useState(base?.scope ?? '')
  const title = base ? '编辑知识库' : '新建知识库'
  const duplicate = bases.some(b => b.id !== base?.id && normalize(b.name) === normalize(name))
  const englishError = !englishName ? '' : !/^[a-z][a-z0-9_]{0,63}$/i.test(englishName)
    ? '以字母开头，仅可含字母、数字和下划线，最多 64 位'
    : bases.some(b => b.id !== base?.id && b.englishName?.toLowerCase() === englishName.toLowerCase())
      ? '该英文名称已存在'
      : ''
  const canSave = !!name.trim() && !duplicate && !englishError && (!!base || (!!englishName && !!description.trim()))
  const save = () => {
    if (!canSave) return
    const id = store.saveBase({ name: name.trim(), englishName: englishName || undefined, description: description.trim(), scope: scope.trim() }, base?.id)
    if (!id) return
    toast.success(base ? '知识库已更新' : '知识库已创建')
    close()
    if (!base) onCreated(id)
  }
  return (
    <Modal open label={title} width={520} onClose={close}>
      <TitleHead title={title} right={<CloseBtn close={close} />} />
      <ModalBody>
        <div className="space-y-3">
          <Field label={base ? '知识库名称' : '中文名称'} required placeholder="例如：售后政策知识库" max={40} value={name} onChange={setName}
            state={duplicate ? 'error' : 'default'} error="该知识库名称已存在" />
          <Field label={base ? '知识库英文名称' : '英文名称'} required={!base} placeholder="例如：after_sales_policy" max={64}
            value={englishName} onChange={setEnglishName} state={englishError ? 'error' : 'default'} error={englishError} />
          {!base && !englishError && <p className="text-sm text-fg-2">以字母开头，可含字母、数字和下划线。</p>}
          <Field kind="textarea" label={base ? '知识库描述' : '描述'} required={!base} placeholder="例如：退换货、保修与安装规则" rows={3} max={240} value={description} onChange={setDescription} />
          {!base && <KnowledgeContentTypes />}
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={close}>取消</Btn>
        <Btn disabled={!canSave} onClick={save}>{base ? '保存修改' : '创建知识库'}</Btn>
      </ModalFoot>
    </Modal>
  )
}

type LinkDraft = { address: string; name?: string; suffix?: string }

export function UploadForm({ base, close, done }: Close & { base: Base; done: () => void }) {
  const { store } = useKnowledge()
  const { id, name } = useUser()
  const [tab, setTab] = useState(0)
  const [files, setFiles] = useState<File[]>([])
  const [draft, setDraft] = useState<LinkDraft>({ address: '' })
  const [loading, setLoading] = useState(false)
  const submit = (batch: File[]) => {
    store.upload(base.id, batch, { id, name })
    done()
    toast.success(`已上传 ${batch.length} 份文档，正在排队解析`)
  }
  return (
    <Modal open label="上传文档" width={540} onClose={close}>
      <TitleHead title="上传文档" right={<CloseBtn close={close} />} />
      <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6">
        <div inert={loading}>
          <UnderlineTabs tabs={['本地上传', '网页链接']} value={tab} onChange={setTab} />
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-fg-2" title={`上传至「${base.name}」`}>
          <Database size={16} className="shrink-0" />
          <span className="truncate">上传至「{base.name}」</span>
        </div>
      </div>
      {tab === 0 ? (
        <>
          <ModalBody>
            <LocalFiles base={base} files={files} setFiles={setFiles} />
          </ModalBody>
          <ModalFoot>
            <Btn v="secondary" onClick={close}>取消</Btn>
            <Btn disabled={!files.length} onClick={() => submit(files)}>上传并解析</Btn>
          </ModalFoot>
        </>
      ) : (
        <LinkUpload base={base} draft={draft} change={setDraft} loading={loading} setLoading={setLoading}
          close={close} submit={file => submit([file])} />
      )}
    </Modal>
  )
}

function LocalFiles({ base, files, setFiles }: { base: Base; files: File[]; setFiles: (files: File[]) => void }) {
  const [error, setError] = useState('')
  const [batch, setBatch] = useState(0)
  function add(list: File[]) {
    const next = [...files]
    const errors: string[] = []
    for (const file of list) {
      if (!formats.includes(fileType(file.name))) errors.push(`${file.name} 格式不支持`)
      else if (file.size > maxDocumentSize) errors.push(`${file.name} 超过 10 MB`)
      else if ([...base.docs, ...next].some(d => normalize(d.name) === normalize(file.name))) errors.push(`已有同名文件「${file.name}」`)
      else next.push(file)
    }
    setFiles(next)
    setError(errors.join('；'))
    setBatch(b => b + 1)
  }
  return (
    <>
      {/* Kit 的 Upload 没有文件回调，捕获原生选择和拖放事件，统一在此校验及展示文件队列。 */}
      <div className="[&_[role=button]>span:last-of-type>span:last-child]:hidden"
        onChangeCapture={e => {
          if (e.target instanceof HTMLInputElement) {
            e.stopPropagation()
            add(Array.from(e.target.files ?? []))
          }
        }}
        onDropCapture={e => {
          e.preventDefault()
          e.stopPropagation()
          add(Array.from(e.dataTransfer.files))
        }}>
        <Upload key={batch} />
      </div>
      <p className="mt-3 text-xs leading-5 text-fg-2">
        每份不超过 10 MB。TXT、MD、CSV 按行提取文本；PDF、DOCX、XLSX 使用示例内容模拟解析。解析结果仅保存在本机浏览器。
      </p>
      {error && <p role="alert" className="mt-2 text-xs break-all text-danger">{error}</p>}
      <div className="mt-3 space-y-2">
        {files.map(f => (
          <div key={f.name} className="flex items-center gap-2 rounded-sm bg-surface-2 px-3 py-1 text-sm">
            <FileText size={16} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="num text-xs text-fg-3">{Math.ceil(f.size / 1024)} KB</span>
            <Btn s="sm" v="ghost" className="w-8 px-0!" aria-label={`移除${f.name}`} onClick={() => { setFiles(files.filter(item => item !== f)); setError('') }}><X size={16} /></Btn>
          </div>
        ))}
      </div>
      {!files.length && !base.docs.some(d => d.name === sampleName) && (
        <Btn s="sm" v="ghost" className="px-0! text-accent!" onClick={() => add([new File([sampleText], sampleName)])}>
          <FileText size={16} />使用示例文档 · 云栖随行杯
        </Btn>
      )}
    </>
  )
}

function LinkUpload({ base, draft, change, loading, setLoading, close, submit }: Close & {
  base: Base; draft: LinkDraft; change: (draft: LinkDraft) => void
  loading: boolean; setLoading: (loading: boolean) => void; submit: (file: File) => void
}) {
  const [showFormats, setShowFormats] = useState(false)
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const url = downloadUrl(draft.address)
  const suggestion = suggestedFile(url)
  const name = draft.name ?? suggestion?.name ?? ''
  const suffix = draft.suffix ?? suggestion?.suffix ?? ''
  const trimmed = name.trim()
  const stem = suffix && trimmed.toLowerCase().endsWith(`.${suffix}`)
    ? trimmed.slice(0, -suffix.length - 1).trim() : trimmed
  const filename = stem && suffix ? `${stem}.${suffix}` : ''
  const invalidUrl = touched && !!draft.address && !url
  const nameError = /[\\/:*?"<>|]/.test(name) || (name && (!stem || stem.endsWith('.')))
    ? '请填写有效的文件名，不要包含路径或特殊符号。'
    : filename && base.docs.some(d => normalize(d.name) === normalize(filename))
      ? '知识库中已有同名文件，请修改文件名称。' : ''
  const update = (patch: Partial<LinkDraft>) => {
    setError('')
    change({ ...draft, ...patch })
  }
  const upload = async () => {
    if (!url || !filename || nameError || loading) return
    setLoading(true)
    setShowFormats(false)
    setError('')
    const controller = new AbortController()
    request.current = controller
    const timeout = setTimeout(() => controller.abort('timeout'), 30000)
    try {
      const file = await downloadDocument(url, filename, controller.signal)
      if (!controller.signal.aborted) submit(file)
    } catch (reason) {
      if (controller.signal.reason === 'timeout') setError('下载超时，请重试或改用本地上传。')
      else if (!controller.signal.aborted) {
        setError(reason instanceof TypeError || !(reason instanceof Error)
          ? '无法读取链接，请检查网络和网站的跨域访问权限，或下载文件后使用本地上传。'
          : reason.message)
      }
    } finally {
      clearTimeout(timeout)
      controller.abort()
      request.current = null
      setLoading(false)
    }
  }
  return (
    <>
      <ModalBody>
        <div className="space-y-3">
          <div onBlur={() => setTouched(true)}>
            <Field label="下载链接" type="url" required autoComplete="off" placeholder="请输入 https:// 或 http:// 链接"
              value={draft.address} onChange={address => update({ address })}
              state={loading ? 'disabled' : invalidUrl ? 'error' : 'default'} error="请输入有效的 HTTP 或 HTTPS 网址，不要包含账号和密码。" />
            {!invalidUrl && <p className="mt-1.5 text-xs leading-5 text-fg-2">请使用无需登录即可直接下载的公开链接，单个文件不超过 10 MB。</p>}
          </div>
          <Field label="文件名称" required placeholder="请输入文件名" value={name} onChange={value => update({ name: value })}
            state={loading ? 'disabled' : nameError ? 'error' : 'default'} error={nameError}
            suffix={<>
              <span className="h-5 w-px shrink-0 bg-fg-3/30" />
              <Btn v="ghost" s="sm" disabled={loading} aria-expanded={showFormats} aria-label={`选择文件后缀${suffix ? `，当前为 ${suffix}` : ''}`}
                className={`mx-1 min-w-24 justify-between! gap-1! px-2! ${suffix ? 'text-fg!' : 'text-fg-3!'}`}
                onClick={() => setShowFormats(!showFormats)}>
                {suffix ? `.${suffix}` : '选择后缀'}<ChevronDown size={16} className={showFormats ? 'rotate-180' : ''} />
              </Btn>
            </>} />
          {showFormats && (
            <div role="group" aria-label="文件后缀" className="flex flex-wrap gap-2 rounded-md bg-surface-2 p-3">
              {linkFormats.map(ext => (
                <Btn key={ext} s="sm" v={ext === suffix ? 'primary' : 'secondary'} aria-pressed={ext === suffix}
                  onClick={() => { update({ suffix: ext }); setShowFormats(false) }}>{ext}</Btn>
              ))}
            </div>
          )}
          {filename && !nameError && (
            <div className="flex items-center gap-2 rounded-sm bg-surface-2 px-3 py-2.5 text-sm">
              <FileText size={16} className="shrink-0 text-accent" />
              <span className="truncate" title={filename}>{filename}</span>
            </div>
          )}
          <p className="text-xs leading-5 text-fg-2">
            {!suffix ? 'TXT、MD、MARKDOWN、CSV、JSONL 按行提取文本，其他格式使用示例内容模拟解析。'
              : isText(`file.${suffix}`) ? '按行提取文本，请使用 UTF-8 编码。' : '该格式使用示例内容模拟解析，不提取文件原文。'}
            解析结果仅保存在本机浏览器。
          </p>
          {error && <p role="alert" className="text-xs leading-5 text-danger">{error}</p>}
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={close}>取消</Btn>
        <Btn disabled={!url || !filename || !!nameError || loading} onClick={upload}>
          {loading ? <><Ring size={16} />正在下载</> : '上传并解析'}
        </Btn>
      </ModalFoot>
    </>
  )
}

export function NewPointForm({ entry: { base, doc }, close, onCreated }: Close & {
  entry: Entry; onCreated: (point: Point) => void
}) {
  const { store } = useKnowledge()
  const { id, name } = useUser()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus() }, [])
  return (
    <Modal open label="新建知识点" width={520} onClose={close}>
      <TitleHead title="新建知识点" right={<CloseBtn close={close} />} />
      <ModalBody>
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-md bg-surface-2 p-3 text-sm">
            <FileText size={16} className="mt-0.5 shrink-0 text-accent" />
            <p className="min-w-0 wrap-anywhere"><span className="text-fg-2">来源文档：</span>{doc.name}<span className="mt-1 block text-fg-2">{base.name}</span></p>
          </div>
          <Field inputRef={input} className="[&_input]:min-h-11 [&:has(input)>div]:min-h-11" label="知识点标题" placeholder="请输入知识点标题" value={title} onChange={setTitle} required />
          <Field kind="textarea" label="知识点内容" placeholder="请输入知识点内容" value={content} onChange={setContent} rows={5} required />
          <p className="text-sm text-fg-2">新增后会自动参与相关创作匹配，不修改文档原文，重新解析时也会保留。</p>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" className="min-h-11" onClick={close}>取消</Btn>
        <Btn className="min-h-11" disabled={!title.trim() || !content.trim()} onClick={() => {
          const point = store.createPoint(base.id, doc.id, { title, content }, { id, name })
          if (!point) { toast.error('未能新增知识点，请确认文档仍存在'); return }
          toast.success('知识点已新增')
          onCreated(point)
        }}>创建知识点</Btn>
      </ModalFoot>
    </Modal>
  )
}

export function DocumentDrawer({ entry: { base, doc }, icon, highlight, close, onPoint, onRetry, onAddPoint }: Close & {
  entry: Entry; icon: ReactNode; highlight?: string; onPoint: (p: Point) => void; onRetry: () => void; onAddPoint: () => void
}) {
  const readOnly = isGeneralBase(base.id)
  const manualPoints = doc.points.filter(point => point.manual)
  const pointsByLocation = new Map(doc.points.filter(point => !point.manual).map(point => [point.location, point]))
  return (
    <Drawer open side="right" width={560} label="查看文档" onClose={close}>
      <div className="relative shrink-0 [&_header]:gap-2 [&_header>div:first-child]:flex-[0_1_auto] [&_h3]:pl-10">
        <span className="pointer-events-none absolute bottom-2 left-6 flex">{icon}</span>
        <TitleHead title={doc.name} right={
          <div className="flex flex-1 items-center gap-1">
            <span aria-live="polite"><DocumentStatus state={doc.state} /></span>
            <div className="ml-auto [&_button]:min-h-11 [&_button]:min-w-11 [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-accent">
              <CloseBtn close={close} />
            </div>
          </div>
        } />
      </div>
      <ModalBody className="pt-0!">
        <p className="text-xs leading-5 break-all text-fg-2">{base.name} · {fileType(doc.name)} · {formatTime(doc.uploaded)} 上传</p>
        {doc.simulated && <p className="mt-3 text-xs text-warning">本地演示：以下为模拟提取的示例内容，不是文件原文。</p>}
        <div className="mt-5 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-sm font-semibold">
            {doc.state === '已完成' && !doc.error ? `${doc.simulated ? '解析示例' : '原文片段'} · ${doc.points.length - manualPoints.length} 个知识点` : '知识点'}
          </p>
          {!readOnly && <Btn s="sm" v="secondary" className="relative ml-auto after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-accent" onClick={onAddPoint}>
            <Plus size={16} />新增知识点
          </Btn>}
        </div>
        {doc.error ? (
          <p role="alert" className="rounded-md bg-danger/10 p-4 text-sm text-danger">解析失败 · {doc.error}</p>
        ) : doc.state !== '已完成' ? (
          <p className="py-16 text-center text-sm text-fg-2">文档解析完成后，将自动展示知识点。</p>
        ) : (
            <div className="space-y-3">
              {doc.source.map((s, i) => {
                const point = pointsByLocation.get(s.location)
                const focus = !!point && point.id === highlight
                return (
                  <div key={i} ref={el => { if (el && focus) el.scrollIntoView({ block: 'nearest' }) }}
                    className={`rounded-md p-4 ${focus ? 'bg-accent-soft' : 'bg-surface-2'}`}>
                    <div className="mb-2 flex items-center gap-2 text-xs text-fg-2">
                      <span>{s.location}</span>
                      {point && <Btn s="sm" v="ghost" className="ml-auto px-1! text-accent!" onClick={() => onPoint(point)}>查看知识点<ArrowRight size={16} /></Btn>}
                    </div>
                    {(s.product || s.title) && <p className="text-sm font-semibold break-all">{[s.product, s.title].filter(Boolean).join(' · ')}</p>}
                    <p className="mt-1 text-sm leading-6 break-all whitespace-pre-wrap text-fg-2">{s.content}</p>
                  </div>
                )
              })}
            </div>
        )}
        {manualPoints.length > 0 && (
          <section className="mt-6 space-y-3" aria-label="手动新增的知识点">
            <p className="text-sm font-semibold">手动新增 · {manualPoints.length} 个知识点</p>
            {manualPoints.map(point => (
              <div key={point.id} ref={el => { if (el && point.id === highlight) el.scrollIntoView({ block: 'nearest' }) }}
                className={`rounded-md p-4 ${point.id === highlight ? 'bg-accent-soft' : 'bg-surface-2'}`}>
                <p className="text-sm font-semibold wrap-anywhere">{point.title}</p>
                <p className="mt-1 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-fg-2">{point.content}</p>
                <Btn s="sm" v="ghost" className="mt-1 min-h-11 px-0! text-accent!" onClick={() => onPoint(point)}>查看知识点<ArrowRight size={16} /></Btn>
              </div>
            ))}
          </section>
        )}
      </ModalBody>
      <ModalFoot>
        {readOnly ? <Btn className="min-h-11" onClick={close}>完成</Btn> : doc.state === '解析失败' ? (
          <>
            <Btn className="min-h-11" onClick={onRetry}><RefreshCw size={16} />重新解析</Btn>
            <Btn v="secondary" className="min-h-11" onClick={close}>完成</Btn>
          </>
        ) : (
          <>
            <Btn className="min-h-11" onClick={close}>完成</Btn>
            {doc.state === '已完成' && <Btn v="secondary" className="min-h-11" onClick={onRetry}><RefreshCw size={16} />重新解析</Btn>}
          </>
        )}
      </ModalFoot>
    </Drawer>
  )
}

export function DeletePointConfirm({ entry: { base, doc }, point, close, onDeleted }: Close & {
  entry: Entry; point: Point; onDeleted: () => void
}) {
  const { store } = useKnowledge()
  return (
    <ConfirmModal open tone="danger" title="删除知识点？" confirm="确认删除"
      desc={`删除后，该知识点${point.title ? `「${point.title}」` : ''}将不再用于后续创作，且无法恢复。来源文档和已生成的内容不受影响。`}
      onClose={close}
      onConfirm={() => {
        store.deletePoint(base.id, doc.id, point.id)
        onDeleted()
        toast.success('知识点已删除')
      }} />
  )
}

export function PointDrawer({ entry, point, close, onSource, startEditing = false }: Close & {
  entry: Entry; point: Point; onSource: () => void; startEditing?: boolean
}) {
  const { base, doc } = entry
  const { store } = useKnowledge()
  const readOnly = isGeneralBase(base.id)
  const [editing, setEditing] = useState(startEditing && !readOnly)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [title, setTitle] = useState(point.title)
  const [content, setContent] = useState(point.content)
  const titleInput = useRef<HTMLInputElement>(null)
  const editFields = useRef<HTMLDivElement>(null)
  const imageTrigger = useRef<HTMLDivElement>(null)
  const editAction = useRef<HTMLDivElement>(null)
  const deleteAction = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef<'edit' | 'delete' | null>(null)
  useEffect(() => {
    if (editing) (titleInput.current ?? editFields.current?.querySelector('textarea'))?.focus()
    else if (!confirmingDelete && restoreFocus.current) {
      const action = restoreFocus.current === 'delete' ? deleteAction : editAction
      action.current?.querySelector('button')?.focus()
      restoreFocus.current = null
    }
  }, [editing, confirmingDelete])
  const changed = title.trim() !== point.title.trim() || content.trim() !== point.content.trim()
  const finishEditing = () => {
    restoreFocus.current = 'edit'
    setEditing(false)
  }
  const drawerTitle = editing ? '编辑知识点' : '知识点详情'
  if (confirmingDelete) return (
    <DeletePointConfirm entry={entry} point={point} onDeleted={close}
      close={() => {
        restoreFocus.current = 'delete'
        setConfirmingDelete(false)
      }} />
  )
  return (
    <>
    <Drawer open side="right" label={drawerTitle} width={520} onClose={editing ? finishEditing : close}>
      <div className="contents" inert={previewing}>
      <TitleHead title={drawerTitle} right={<CloseBtn close={editing ? finishEditing : close} />} />
      <ModalBody className="pt-0!">
        <div className="space-y-5">
          <div>
            <p className="mt-2 text-xs text-fg-3">{base.name} · 更新于 {formatTime(point.updated)}</p>
          </div>
          {editing ? (
            <div ref={editFields} className="space-y-3">
              {point.image ? <PointImage image={point.image} className="aspect-video rounded-md bg-surface-2 object-contain" /> :
                <Field inputRef={titleInput} label="知识点标题" placeholder="请输入知识点标题" value={title} onChange={setTitle} required />}
              <Field kind="textarea" label="知识点内容" placeholder="请输入知识点内容" value={content} rows={7} onChange={setContent} required />
              <p className="text-sm leading-5 text-fg-2">保存只修改知识点，不改动来源文档。{point.manual ? '重新解析不会覆盖此知识点。' : '重新解析文档会覆盖此知识点的手动修改。'}</p>
            </div>
          ) : (
            <div className="space-y-4 rounded-md bg-surface-2 p-4">
              {point.image ? <PointImageTrigger image={point.image} triggerRef={imageTrigger} onOpen={() => setPreviewing(true)} /> : <div>
                <p className="text-sm text-fg-2">知识点标题</p>
                <p className="mt-1 text-base font-semibold wrap-anywhere">{point.title}</p>
              </div>}
              <div>
                <p className="text-sm text-fg-2">知识点内容</p>
                <p className="mt-1 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">{point.content}</p>
              </div>
            </div>
          )}
          <div className="rounded-md bg-surface-2 p-4">
            <p className="text-xs text-fg-2">来源文档 · {point.location}{!point.manual && doc.simulated && ' · 模拟解析'}</p>
            <p className="my-2 break-all text-sm font-semibold">{doc.name}</p>
            <Btn s="sm" v="ghost" className="min-h-11 px-0! text-accent!" disabled={editing} onClick={onSource}>
              查看来源文档<ArrowRight size={16} />
            </Btn>
            {editing && <p className="text-sm text-fg-2">退出编辑后可查看来源。</p>}
          </div>
        </div>
      </ModalBody>
      <ModalFoot>
        {readOnly ? <Btn className="min-h-11" onClick={close}>完成</Btn> : editing ? (
          <>
            <Btn className="min-h-11" disabled={(!point.image && !title.trim()) || !content.trim() || !changed} onClick={() => {
              store.savePoint(base.id, doc.id, { ...point, title: title.trim(), content: content.trim() })
              toast.success('知识点已保存，新任务将匹配最新内容')
              finishEditing()
            }}><CheckIcon size={16} />保存修改</Btn>
            <Btn v="secondary" className="min-h-11" onClick={finishEditing}>取消</Btn>
          </>
        ) : (
          <>
            <div ref={editAction}>
              <Btn className="min-h-11" onClick={() => {
                setTitle(point.title)
                setContent(point.content)
                setEditing(true)
              }}><Pencil size={16} />编辑</Btn>
            </div>
            <div ref={deleteAction}>
              <Btn v="ghost" className="min-h-11 text-danger!" onClick={() => setConfirmingDelete(true)}><Trash2 size={16} />删除</Btn>
            </div>
          </>
        )}
      </ModalFoot>
      </div>
    </Drawer>
    {previewing && point.image && <PointImagePreview image={point.image} onClose={() => {
      setPreviewing(false)
      requestAnimationFrame(() => imageTrigger.current?.querySelector('button')?.focus())
    }} />}
    </>
  )
}
