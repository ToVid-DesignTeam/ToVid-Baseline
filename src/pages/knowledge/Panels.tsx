import { useState } from 'react'
import {
  ArrowRight, Btn, CheckIcon, Drawer, Field, FileText, ImageIcon, Modal, ModalBody, ModalFoot, RefreshCw,
  Ring, Switch, Table2, Tag, TitleHead, Upload, Video, X, toast,
} from '@/aurora-kit'
import { availability, fileType, formats, formatTime, normalize, sampleName, sampleText, type Base, type Entry, type Point } from './model'
import { useKnowledge } from './store'

type Close = { close: () => void }
export function CloseBtn({ close }: Close) {
  return <Btn s="sm" v="ghost" className="w-8 px-0!" aria-label="关闭" onClick={close}><X size={20} /></Btn>
}

const futureContentTypes = [
  { id: 'media', label: '音视频', icon: Video },
  { id: 'structured', label: '结构化文档', icon: Table2 },
]

function KnowledgeContentTypes() {
  return (
    <div role="group" aria-labelledby="knowledge-content-type" className="space-y-2">
      <p id="knowledge-content-type" className="text-sm font-medium text-fg-2">知识库内容</p>
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-accent-soft px-3 text-sm font-semibold text-fg">
          <ImageIcon size={16} aria-hidden />图像/富文本<CheckIcon size={16} aria-hidden />
          <span className="sr-only">（当前支持）</span>
        </span>
        {futureContentTypes.map(({ id, label, icon: Icon }) => (
          <div key={id} className="group/soon relative">
            <Btn type="button" v="ghost" aria-disabled="true" aria-describedby={`knowledge-content-${id}`}
              className="min-h-11 cursor-not-allowed! bg-surface-2 px-3! text-sm! text-fg-2! hover:bg-surface-2! focus-visible:outline-2 focus-visible:outline-accent active:scale-100! active:bg-surface-2!">
              <Icon size={16} aria-hidden />{label}
            </Btn>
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
    toast.success(base ? '知识库已更新' : '知识库已创建')
    close()
    if (!base) onCreated(id)
  }
  return (
    <Modal open label={title} width={520} onClose={close}>
      <TitleHead title={title} right={<CloseBtn close={close} />} />
      <ModalBody>
        <div className="space-y-3">
          <Field layout={base ? undefined : 'top'} label={base ? '知识库名称' : '知识库中文名称'} required placeholder="例如：售后政策知识库" max={40} value={name} onChange={setName}
            state={duplicate ? 'error' : 'default'} error="该知识库名称已存在" />
          <Field layout={base ? undefined : 'top'} label="知识库英文名称" required={!base} placeholder="例如：after_sales_policy" max={64}
            value={englishName} onChange={setEnglishName} state={englishError ? 'error' : 'default'} error={englishError} />
          {!base && !englishError && <p className="text-sm text-fg-2">以字母开头，可含字母、数字和下划线。</p>}
          {!!base && <Field label="业务范围" placeholder="例如：户外服饰、品牌运营" max={24} value={scope} onChange={setScope} />}
          <Field layout={base ? undefined : 'top'} kind="textarea" label="知识库描述" required={!base} placeholder="例如：退换货、保修与安装规则" rows={3} max={240} value={description} onChange={setDescription} />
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

export function UploadForm({ base, close, done }: Close & { base: Base; done: () => void }) {
  const { store } = useKnowledge()
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [batch, setBatch] = useState(0)
  function add(list: File[]) {
    const next = [...files]
    const errors: string[] = []
    for (const file of list) {
      if (!formats.includes(fileType(file.name))) errors.push(`${file.name} 格式不支持`)
      else if (file.size > 10 * 1024 * 1024) errors.push(`${file.name} 超过 10 MB`)
      else if ([...base.docs, ...next].some(d => normalize(d.name) === normalize(file.name))) errors.push(`已有同名文件「${file.name}」`)
      else next.push(file)
    }
    setFiles(next)
    setError(errors.join('；'))
    setBatch(b => b + 1)
  }
  return (
    <Modal open label="上传文档" width={540} onClose={close}>
      <TitleHead title="上传文档" right={<CloseBtn close={close} />} />
      <ModalBody>
        <p className="mb-3 truncate text-sm text-fg-2">上传至「{base.name}」</p>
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
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={close}>取消</Btn>
        <Btn disabled={!files.length} onClick={() => { store.upload(base.id, files); done(); toast.success(`已上传 ${files.length} 份文档，正在排队解析`) }}>上传并解析</Btn>
      </ModalFoot>
    </Modal>
  )
}

export function DocumentDrawer({ entry: { base, doc }, highlight, close, onPoint, onRetry }: Close & {
  entry: Entry; highlight?: string; onPoint: (p: Point) => void; onRetry: () => void
}) {
  return (
    <Drawer open side="right" width={560} label="查看文档" onClose={close}>
      <TitleHead title={doc.name} right={<CloseBtn close={close} />} />
      <ModalBody>
        <p className="text-xs leading-5 break-all text-fg-2">{base.name} · {fileType(doc.name)} · {formatTime(doc.uploaded)} 上传</p>
        {doc.simulated && <p className="mt-3 text-xs text-warning">本地演示：以下为模拟提取的示例内容，不是文件原文。</p>}
        {doc.error ? (
          <p role="alert" className="mt-5 rounded-md bg-danger/10 p-4 text-sm text-danger">解析失败 · {doc.error}</p>
        ) : doc.state !== '已完成' ? (
          <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm"><Ring size={20} />{doc.state}，完成后将自动展示知识点</div>
        ) : (
          <>
            <p className="mt-6 mb-3 text-sm font-semibold">{doc.simulated ? '解析示例' : '原文片段'} · {doc.points.length} 个知识点</p>
            <div className="space-y-3">
              {doc.source.map((s, i) => {
                const point = doc.points[i]
                const focus = point?.id === highlight
                return (
                  <div key={i} ref={el => { if (el && focus) el.scrollIntoView({ block: 'nearest' }) }}
                    className={`rounded-md p-4 ${focus ? 'bg-accent-soft' : 'bg-surface-2'}`}>
                    <div className="mb-2 flex items-center gap-2 text-xs text-fg-2">
                      <span>{s.location}</span><Tag tone="accent">{s.kind}</Tag>
                      {point && <Btn s="sm" v="ghost" className="ml-auto px-1! text-accent!" onClick={() => onPoint(point)}>查看知识点<ArrowRight size={16} /></Btn>}
                    </div>
                    <p className="text-sm font-semibold break-all">{s.product && `${s.product} · `}{s.title}</p>
                    <p className="mt-1 text-sm leading-6 break-all whitespace-pre-wrap text-fg-2">{s.content}</p>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </ModalBody>
      <ModalFoot>
        {(doc.error || doc.state === '已完成') && <Btn v="secondary" onClick={onRetry}><RefreshCw size={16} />重新解析</Btn>}
        <Btn onClick={close}>完成</Btn>
      </ModalFoot>
    </Drawer>
  )
}

export function PointDrawer({ entry: { base, doc }, point, close, onSource }: Close & {
  entry: Entry; point: Point; onSource: () => void
}) {
  const { store } = useKnowledge()
  const [title, setTitle] = useState(point.title)
  const [content, setContent] = useState(point.content)
  const [enabled, setEnabled] = useState(point.enabled)
  const status = availability({ ...point, title, content, enabled })
  const changed = title.trim() !== point.title || content.trim() !== point.content || point.enabled !== enabled
  return (
    <Drawer open side="right" label="知识点详情" width={520} onClose={close}>
      <TitleHead title="知识点详情" right={<CloseBtn close={close} />} />
      <ModalBody>
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center gap-2"><Tag tone="accent">{point.kind}</Tag>{point.edited && <Tag>已编辑</Tag>}</div>
            <p className="mt-2 text-xs text-fg-3">{base.name} · 更新于 {formatTime(point.updated)}</p>
          </div>
          <div className="space-y-3">
            <Field label="知识点标题" value={title} onChange={setTitle} required />
            <Field kind="textarea" label="知识点内容" value={content} rows={7} onChange={setContent} required />
            <p className="text-xs leading-5 text-fg-2">保存只修改知识点，不改动来源文档。重新解析文档会覆盖手动编辑的内容和启用设置。</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm font-semibold">启用知识点</p>
              <p className="mt-1 text-xs text-fg-2" role="status">{status === '已启用' ? '相关任务可自动检索此知识点' : `${status}，不会用于新任务`}</p>
            </div>
            <Switch on={enabled} onChange={setEnabled} />
          </div>
          <div className="rounded-md bg-surface-2 p-4">
            <p className="text-xs text-fg-2">来源文档 · {point.location}{doc.simulated && ' · 模拟解析'}</p>
            <p className="my-2 break-all text-sm font-semibold">{doc.name}</p>
            <Btn s="sm" v="ghost" className="px-0! text-accent!" disabled={changed} onClick={onSource}>
              查看来源文档<ArrowRight size={16} />
            </Btn>
            {changed && <p className="text-xs text-fg-2">请先保存修改，再查看来源。</p>}
          </div>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="secondary" onClick={close}>取消</Btn>
        <Btn disabled={!title.trim() || !content.trim() || !changed} onClick={() => {
          store.savePoint(base.id, doc.id, { ...point, title: title.trim(), content: content.trim(), enabled })
          toast.success('知识点已保存，新任务将使用最新设置')
          close()
        }}><CheckIcon size={16} />保存修改</Btn>
      </ModalFoot>
    </Drawer>
  )
}
