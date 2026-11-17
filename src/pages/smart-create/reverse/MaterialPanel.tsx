import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Btn, ConfirmModal, CreditBtn, FIELD_GAP, Field, Loader2, Modal, ModalBody, ModalFoot, PanelLeft, Pencil, Plus, TabHead, TitleHead, Trash2, UploadIcon, WxDigitalHuman, WxMaterialLibrary, toast, type LucideIcon } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import CreateHumanModal from '@/pages/assets/CreateHumanModal'
import { AI_IMAGE_COST, LibraryDrawer, RefPicker, type Ref } from '@/pages/assets/AiImageModal'
import type { Asset } from '@/pages/assets/store'
import { IconBtn } from '../element/ElementPanel'
import { GEN_COVERS, oid } from '../element/workshopData'
import { DigitalHumanEditModal } from '../free/AssetModals'
import type { BindAsset, Binding } from '../free/assets'
import { MAT_NAME, type Mat, type MatKind } from './script'

const GEN_MS = 4000
const fromAsset = (kind: MatKind) => (a: Asset): Mat => ({
  id: oid('m'),
  kind,
  name: a.name,
  desc: a.desc ?? '',
  thumb: a.src,
  asset: a.id,
  ...(kind === 'human' && {
    gender: a.persona?.gender,
    age: a.persona?.age,
    look: a.persona?.look,
    voice: a.persona?.voice ?? a.style,
  }),
})

/**
 * 左栏 · 素材选择（.rw-materials）：可折叠；按「图片 / 数字人」分类添加素材，供全局元素绑定与脚本 @ 引用。
 */
export function MaterialPanel({ mats, onChange, collapsed, onCollapse, onRename, onRemove, enhancedHumans = false }: { mats: Mat[]; onChange: (f: (list: Mat[]) => Mat[]) => void; collapsed: boolean; onCollapse: (v: boolean) => void; onRename: (m: Mat, name: string) => void; onRemove: (m: Mat) => void; /** 自主创作：展示数字人音色、悬浮大图与专用编辑弹窗 */ enhancedHumans?: boolean }) {
  const [modal, setModal] = useState<'pickImage' | 'upload' | 'pickHuman' | 'createHuman' | null>(null)
  const [editing, setEditing] = useState<Mat | null>(null)
  const [editingHuman, setEditingHuman] = useState<Mat | null>(null)
  const [removing, setRemoving] = useState<Mat | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const add = (list: Mat[]) => {
    const fresh = list.filter((m) => !m.asset || !mats.some((x) => x.asset === m.asset))
    if (fresh.length < list.length) toast.info('已跳过重复添加的素材')
    if (fresh.length) onChange((all) => [...all, ...fresh])
    setModal(null)
  }
  /** AI 生图：先加入「生成中」占位，完成后回填缩略图 */
  const generate = (m: Mat, ref: Ref | null) => {
    add([{ ...m, generating: true }])
    timers.current.push(
      window.setTimeout(() => {
        const cover = ref?.src ?? `https://images.unsplash.com/${GEN_COVERS[mats.length % GEN_COVERS.length]}?auto=format&fit=crop&w=400&h=400&q=70`
        onChange((all) => all.map((x) => (x.id === m.id ? { ...x, thumb: cover, generating: false } : x)))
        toast.success(`图片「${m.name}」已生成`)
      }, GEN_MS),
    )
  }

  const modals = (
    <>
      <MaterialPickerModal open={modal === 'pickImage'} onClose={() => setModal(null)} kind="image" multi max={Infinity} title="从素材库选择图片" onPick={(l) => add(l.map(fromAsset('image')))} />
      <MaterialPickerModal open={modal === 'pickHuman'} onClose={() => setModal(null)} kind="human" root="human" multi max={Infinity} title="选择数字人" onPick={(l) => add(l.map(fromAsset('human')))} />
      <CreateHumanModal open={modal === 'createHuman'} onClose={() => setModal(null)} mode="text" context="保存后将直接加入素材选择，任务进度不受影响" onCreated={(a) => add([fromAsset('human')(a)])} />
      <UploadModal open={modal === 'upload'} onClose={() => setModal(null)} onUpload={(m) => add([m])} onGenerate={(m, r) => (setModal(null), generate(m, r))} />
      <EditModal mat={editing} onClose={() => setEditing(null)} taken={(n) => mats.some((x) => x.id !== editing?.id && x.name === n)} onSave={(name, desc) => {
        if (!editing) return
        if (name !== editing.name) onRename(editing, name)
        onChange((all) => all.map((x) => (x.id === editing.id ? { ...x, name, desc } : x)))
        setEditing(null)
        toast.success('素材信息已更新')
      }} />
      <DigitalHumanEditModal
        asset={editingHuman ? humanAsset(editingHuman) : null}
        onClose={() => setEditingHuman(null)}
        onSave={(binding) => {
          if (!editingHuman) return
          const before = editingHuman
          if (binding.name !== before.name) onRename(before, binding.name)
          onChange((all) => all.map((m) => (m.id === before.id ? { ...m, name: binding.name, desc: binding.desc ?? '', gender: binding.gender, age: binding.age, look: binding.look, voice: binding.voice, voiceId: binding.voiceId, voiceFile: binding.voiceFile } : m)))
          setEditingHuman(null)
          toast.success(`已保存数字人「${binding.name}」`)
        }}
      />
      <ConfirmModal open={!!removing} onClose={() => setRemoving(null)} title={`删除${removing ? MAT_NAME[removing.kind] : ''}「${removing?.name ?? ''}」？`} desc="删除后将解除与全局元素的绑定，脚本中对该素材的引用会保留为普通文字。" onConfirm={() => {
        if (removing) (onRemove(removing), toast.success('已删除素材'))
        setRemoving(null)
      }} />
    </>
  )

  if (collapsed)
    return (
      <aside aria-label="素材选择（已收起）" className="rw-materials flex w-14 shrink-0 flex-col items-center gap-2 rounded-t-lg bg-surface py-3 shadow-[var(--shadow-card)]">
        <IconBtn icon={PanelLeft} label="展开素材选择" onClick={() => onCollapse(false)} />
        <span className="mt-2 text-[12px] font-medium tracking-[0.2em] text-fg-3 [writing-mode:vertical-rl]">素材选择</span>
        <span className="num mt-1 rounded-full bg-surface-2 px-1.5 py-1 text-[11px] font-semibold text-fg-2 [writing-mode:vertical-rl]">{mats.length}</span>
        {modals}
      </aside>
    )
  return (
    <aside aria-label="素材选择" className="rw-materials anim-fade-up flex w-[300px] shrink-0 flex-col rounded-t-lg bg-surface shadow-[var(--shadow-card)]">
      <header className="flex h-14 shrink-0 items-center gap-1 pr-2 pl-4">
        <span className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-semibold text-fg">
          <WxMaterialLibrary size={16} className="shrink-0 text-accent" />
          <span className="truncate">素材选择</span>
        </span>
        <IconBtn icon={PanelLeft} label="收起" onClick={() => onCollapse(true)} />
      </header>
      {/* 底部留白：避免末尾素材被悬浮操作栏遮挡 */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-28">
        <Group kind="image" mats={mats} onEdit={setEditing} onRemove={setRemoving} actions={[
          { icon: WxMaterialLibrary, label: '选择图片', onClick: () => setModal('pickImage') },
          { icon: UploadIcon, label: '上传图片', onClick: () => setModal('upload') },
        ]} />
        <Group kind="human" mats={mats} enhancedHuman={enhancedHumans} onEdit={enhancedHumans ? setEditingHuman : setEditing} onRemove={setRemoving} actions={[
          { icon: WxDigitalHuman, label: '选择数字人', onClick: () => setModal('pickHuman') },
          { icon: Plus, label: '创建数字人', onClick: () => setModal('createHuman') },
        ]} />
      </div>
      {modals}
    </aside>
  )
}

function Group({ kind, mats, actions, onEdit, onRemove, enhancedHuman = false }: { kind: MatKind; mats: Mat[]; actions: { icon: LucideIcon; label: string; onClick: () => void }[]; onEdit: (m: Mat) => void; onRemove: (m: Mat) => void; enhancedHuman?: boolean }) {
  const list = mats.filter((m) => m.kind === kind)
  return (
    <section aria-label={MAT_NAME[kind]}>
      <div className="mb-2 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-fg">
        {MAT_NAME[kind]}
        <span className="num text-[12px] font-normal text-fg-3">{list.length}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {actions.map(({ icon: I, label, onClick }) => (
          <Btn key={label} v="secondary" s="sm" onClick={onClick}>
            <I size={16} />
            {label}
          </Btn>
        ))}
      </div>
      {list.length ? (
        <ul className="mt-2 space-y-1.5">
          {list.map((m) => (
            <li key={m.id} className="group anim-fade-up flex items-center gap-2.5 rounded-md bg-surface-2 p-2 pr-1">
              {enhancedHuman ? <HumanMatThumb m={m} /> : <MatThumb m={m} className="size-11" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-fg" title={m.name}>
                  {m.name}
                </span>
                {enhancedHuman && !m.generating ? (
                  <span className={`mt-0.5 flex items-center gap-1.5 text-[11.5px] ${m.voice ? 'text-success' : 'text-danger'}`}>
                    <span className={`size-1.5 shrink-0 rounded-full ${m.voice ? 'bg-success' : 'bg-danger'}`} />
                    <span className="truncate">{m.voice ?? '未绑定音色'}</span>
                  </span>
                ) : (
                  <span className="mt-0.5 block truncate text-[11.5px] text-fg-3" title={m.desc}>
                    {m.generating ? 'AI 生成中，完成后可绑定使用' : m.desc || '暂无描述'}
                  </span>
                )}
              </span>
              <span className="flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                <IconBtn icon={Pencil} label={enhancedHuman ? '编辑数字人' : '编辑名称与描述'} onClick={() => onEdit(m)} />
                <IconBtn icon={Trash2} label="删除" tone="danger" onClick={() => onRemove(m)} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 rounded-md border border-dashed border-line px-3 py-4 text-center text-[12px] text-fg-3">暂无{MAT_NAME[kind]}，添加后可绑定到全局元素或在脚本中 @ 引用</p>
      )}
    </section>
  )
}

const humanAsset = (m: Mat): BindAsset => ({
  id: m.id,
  type: 'human',
  name: m.name,
  sys: false,
  words: [],
  bind: {
    name: m.name,
    thumb: m.thumb,
    src: m.thumb,
    from: 'human',
    desc: m.desc,
    gender: m.gender,
    age: m.age,
    look: m.look,
    voice: m.voice,
    voiceId: m.voiceId,
    voiceFile: m.voiceFile,
  } satisfies Binding,
})

function HumanMatThumb({ m }: { m: Mat }) {
  const [preview, setPreview] = useState<{ left: number; top: number } | null>(null)
  const open = (el: HTMLElement) => {
    if (!m.thumb) return
    const r = el.getBoundingClientRect()
    const width = 384
    const left = r.right + width + 24 < window.innerWidth ? r.right + 12 : r.left - width - 12
    setPreview({ left: Math.max(12, Math.min(left, window.innerWidth - width - 12)), top: Math.max(12, Math.min(r.top - 84, window.innerHeight - 260)) })
  }
  return (
    <>
      <span
        role="img"
        aria-label={`${m.name}形象，悬浮查看大图`}
        tabIndex={0}
        onMouseEnter={(e) => open(e.currentTarget)}
        onMouseLeave={() => setPreview(null)}
        onFocus={(e) => open(e.currentTarget)}
        onBlur={() => setPreview(null)}
        className="group/human grid size-11 shrink-0 cursor-zoom-in place-items-center overflow-hidden rounded-sm bg-surface-3 text-fg-3 outline-none ring-1 ring-line focus-visible:shadow-[var(--shadow-focus)]"
      >
        {m.thumb ? <img src={m.thumb} alt="" draggable={false} className="size-full object-cover transition-transform duration-200 group-hover/human:scale-105" /> : <WxDigitalHuman size={16} />}
      </span>
      {preview && m.thumb &&
        createPortal(
          <div className="pointer-events-none fixed z-[70] w-96 overflow-hidden rounded-lg bg-surface-3 p-1.5 shadow-[var(--shadow-4)]" style={preview}>
            <img src={m.thumb} alt={`${m.name}形象大图`} className="max-h-64 w-full rounded-md object-contain" />
            <div className="truncate px-2 py-1.5 text-[12px] text-fg-2">{m.name}</div>
          </div>,
          document.body,
        )}
    </>
  )
}

/** 素材缩略图；AI 生成中显示加载占位 */
export function MatThumb({ m, className = 'size-8' }: { m: Pick<Mat, 'thumb' | 'name' | 'generating'>; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-3 text-fg-3 ${m.generating ? 'animate-pulse' : ''} ${className}`}>
      {m.generating ? <Loader2 size={16} className="animate-spin" /> : m.thumb ? <img src={m.thumb} alt={m.name} draggable={false} className="size-full object-cover" /> : <WxMaterialLibrary size={16} />}
    </span>
  )
}

/* ---------- 上传图片：本地上传 / 文生图 / 图生图 ---------- */
const UP_TABS = ['本地上传', '文生图', '图生图']
function UploadModal({ open, onClose, onUpload, onGenerate }: { open: boolean; onClose: () => void; onUpload: (m: Mat) => void; onGenerate: (m: Mat, ref: Ref | null) => void }) {
  const [tab, setTab] = useState(0)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [img, setImg] = useState<string | null>(null)
  const [ref, setRef] = useState<Ref | null>(null)
  const [lib, setLib] = useState(false)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (open) (setTab(0), setName(''), setDesc(''), setImg(null), setRef(null))
  }, [open])
  const read = (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.warning('请上传 JPG、PNG、WEBP 等图片文件')
    setImg(URL.createObjectURL(f))
    if (!name.trim()) setName(f.name.replace(/\.[^.]+$/, ''))
  }
  const local = tab === 0
  const img2img = tab === 2
  const ok = local ? !!img && !!name.trim() : !!name.trim() && !!desc.trim() && (!img2img || !!ref)
  const mat = (): Mat => ({ id: oid('m'), kind: 'image', name: name.trim(), desc: desc.trim(), thumb: img ?? undefined })
  return (
    <>
      <Modal open={open} onClose={onClose} size="md" label="上传图片">
        <TabHead tabs={UP_TABS} value={tab} onChange={setTab} />
        <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
          <Field label={local ? '图片名称' : '图片标题'} required value={name} onChange={setName} max={40} placeholder={local ? '请输入图片名称' : '为生成的图片命名'} />
          <Field kind="textarea" rows={local ? 3 : 4} label={local ? '图片描述' : '画面描述'} required={!local} value={desc} onChange={setDesc} max={300} placeholder={local ? '描述图片内容，便于 AI 在脚本中准确引用' : '描述想要生成的画面主体、风格、光线与构图'} />
          {local ? (
            <>
              <Btn
                v="ghost"
                onClick={() => input.current?.click()}
                onDragOver={(e) => (e.preventDefault(), setOver(true))}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => (e.preventDefault(), setOver(false), read(e.dataTransfer.files[0]))}
                className={`!h-44 w-full overflow-hidden !p-0 ${over ? '!bg-accent-soft !text-accent' : '!bg-surface-2 !text-fg-3 hover:!bg-surface-3 hover:!text-fg'}`}
              >
                {img ? (
                  <img src={img} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-[13px]">
                    <UploadIcon size={24} />
                    点击或拖拽图片到这里上传
                    <span className="text-[12px] text-fg-3">支持 JPG / PNG / WebP</span>
                  </span>
                )}
              </Btn>
              <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (read(e.target.files?.[0]), (e.target.value = ''))} />
            </>
          ) : (
            img2img && <RefPicker value={ref} onChange={setRef} onLibrary={() => setLib(true)} />
          )}
        </ModalBody>
        <ModalFoot note={local ? '上传后加入左侧「素材选择」' : '生成后加入左侧「素材选择」'}>
          <Btn v="ghost" onClick={onClose}>
            取消
          </Btn>
          {local ? (
            <Btn disabled={!ok} onClick={() => onUpload(mat())}>
              确认上传
            </Btn>
          ) : (
            <CreditBtn label="创建任务" cost={AI_IMAGE_COST} disabled={!ok} onClick={() => onGenerate(mat(), img2img ? ref : null)} />
          )}
        </ModalFoot>
      </Modal>
      <LibraryDrawer open={lib} onClose={() => setLib(false)} onConfirm={setRef} />
    </>
  )
}

function EditModal({ mat, onClose, onSave, taken }: { mat: Mat | null; onClose: () => void; onSave: (name: string, desc: string) => void; taken: (name: string) => boolean }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  useEffect(() => {
    if (mat) (setName(mat.name), setDesc(mat.desc))
  }, [mat])
  const n = name.trim()
  const dup = !!n && taken(n)
  return (
    <Modal open={!!mat} onClose={onClose} size="md" label="编辑素材">
      <TitleHead title={`编辑${mat ? MAT_NAME[mat.kind] : '素材'}`} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <Field label="名称" required value={name} onChange={setName} max={40} error={dup ? '已有同名素材' : undefined} />
        <Field kind="textarea" rows={3} label="描述" value={desc} onChange={setDesc} max={300} placeholder="描述素材内容，便于 AI 在脚本中准确引用" />
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!n || dup} onClick={() => onSave(n, desc.trim())}>
          保存
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
