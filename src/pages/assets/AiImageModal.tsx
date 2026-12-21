import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Btn, CreditBtn, Drawer, FIELD_GAP, Field, Modal, ModalBody, ModalFoot, TabHead, UploadIcon, WxMaterialLibrary, X, toast } from '@/aurora-kit'
import { useLibraryBrowser, type PickerFilter } from '@/components/MaterialPicker'
import BaseModelLabel from '@/components/BaseModelLabel'
import { Sheet } from './CreateHumanModal'
import { readMaterial } from './Modals'
import { startAiImage, uid, type Asset, type Kind } from './store'

/**
 * 素材库 · AI生图弹窗：选项卡切换「文字生图 / 图生图」。
 * 文字生图：图片标题 + 图片描述；图生图：另需一张参考图（虚线选择框：本地上传 / 素材库选择，选中后回显，悬浮可取消）。
 * 点击「创建任务」后关闭弹窗，在当前目录顶部新增一张生成中的图片卡片（见 AssetItem · GenCard）。
 */

/** 单次生图消耗影豆（同百宝箱 AI 生图默认参数：高画质 · 2K · 1 张） */
export const AI_IMAGE_COST = 6
const TABS = ['文字生图', '图生图']

export type Ref = { id: string; name: string; src: string; w?: number; h?: number }
const IMAGE_KINDS: Exclude<Kind, 'folder'>[] = ['image']

/* ---------- 素材库筛选：方向 / 格式 ---------- */
const ORIENTS = ['横图', '竖图', '方图']
const FORMATS = ['JPG', 'PNG', 'WEBP']
const orientOf = (a: Asset) => (!a.w || !a.h ? '方图' : a.w > a.h * 1.05 ? '横图' : a.h > a.w * 1.05 ? '竖图' : '方图')
const IMAGE_FILTER: PickerFilter = {
  groups: { 方向: ORIENTS, 格式: FORMATS },
  test: (a, v) => {
    const o = v.filter((x) => ORIENTS.includes(x))
    const f = v.filter((x) => FORMATS.includes(x))
    const fmt = (a.format ?? '').toUpperCase().replace('JPEG', 'JPG')
    return (!o.length || o.includes(orientOf(a))) && (!f.length || f.includes(fmt))
  },
}

/* ================= 弹窗 ================= */
export default function AiImageModal({
  open,
  from,
  parent,
  place,
  onClose,
  onStart,
}: {
  open: boolean
  /** 重新生成：以该图片素材预填（默认进入图生图，带入名称 / 描述 / 参考图），切换到文字生图同样保留名称与描述 */
  from?: Asset | null
  parent: string | null
  /** 保存位置（当前目录路径） */
  place: string
  onClose: () => void
  onStart?: () => void
}) {
  const [tab, setTab] = useState(0)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [ref, setRef] = useState<Ref | null>(null)
  const [lib, setLib] = useState(false)
  useEffect(() => {
    if (!open) return
    const src = from?.src
    setTab(from && src ? 1 : 0)
    setName(from?.name.slice(0, 40) ?? '')
    setDesc(from?.desc?.slice(0, 500) ?? '')
    setRef(from && src ? { id: from.id, name: from.name, src, w: from.w, h: from.h } : null)
    setLib(false)
  }, [open])

  const img2img = tab === 1
  const ok = !!name.trim() && !!desc.trim() && (!img2img || !!ref)
  const submit = () => {
    if (!ok) return
    startAiImage({ name: name.trim(), desc: desc.trim(), parent, ref: img2img && ref ? ref : undefined })
    onStart?.()
    toast.info(`已扣除 ${AI_IMAGE_COST} 影豆，正在生成「${name.trim()}」`)
    onClose()
  }

  return (
    <>
      {/* 素材库抽屉打开时 Esc / 遮罩只关闭抽屉 */}
      <Modal open={open} onClose={onClose} size="md" label="AI生图" dismissible={!lib}>
        <TabHead tabs={TABS} value={tab} onChange={setTab} />
        <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
          {/* 标题与描述在两种模式间共用，切换选项卡不丢失输入 */}
          <Field label="图片标题" required max={40} value={name} onChange={setName} placeholder="例如：香氛新品 · 主视觉" />
          <Field
            kind="textarea"
            rows={img2img ? 4 : 6}
            label="图片描述"
            required
            max={500}
            value={desc}
            onChange={setDesc}
            placeholder={img2img ? '描述希望在参考图基础上做出的变化，例如：保留产品主体，背景换成清晨的海边沙滩，暖色逆光' : '描述画面主体、场景、光线与风格，例如：一瓶玫瑰金香水置于大理石台面，柔和侧光，背景是虚化的粉色花瓣，商业产品摄影'}
          />
          {img2img && <RefPicker value={ref} onChange={setRef} onLibrary={() => setLib(true)} />}
        </ModalBody>
        <ModalFoot note={<BaseModelLabel name="GPT image 2.5" />}>
          <Btn v="ghost" onClick={onClose}>
            取消
          </Btn>
          <CreditBtn label="创建任务" cost={AI_IMAGE_COST} disabled={!ok} onClick={submit} />
        </ModalFoot>
      </Modal>
      <LibraryDrawer open={lib} onClose={() => setLib(false)} onConfirm={setRef} />
    </>
  )
}

/* ---------- 参考图选择框：虚线框，表单标题在框内 ---------- */
export function RefPicker({ value, onChange, onLibrary }: { value: Ref | null; onChange: (r: Ref | null) => void; onLibrary: () => void }) {
  const file = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const read = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.warning('请上传 JPG、PNG、WEBP 等图片文件')
    const m = await readMaterial(f)
    if (m?.src) onChange({ id: uid('r'), name: m.name, src: m.src, w: m.w, h: m.h })
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    read(e.dataTransfer.files[0])
  }
  const label = (
    <span className="pointer-events-none absolute top-2.5 left-3 z-[1] text-[12px] text-fg-2">
      参考图<span className="ml-0.5 text-danger">*</span>
    </span>
  )

  return (
    <div
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`group/ref relative h-52 overflow-hidden rounded-sm border border-dashed transition-colors duration-200 ${over ? 'border-accent bg-accent-soft' : value ? 'border-transparent bg-surface-2' : 'border-fg-3/40 bg-surface-2 hover:border-accent/70'}`}
    >
      {value ? (
        <>
          <img src={value.src} alt={value.name} draggable={false} className="anim-fade-up size-full object-contain p-2 pt-8" />
          <span className="pointer-events-none absolute top-2.5 left-3 z-[1] rounded-xs bg-[var(--glass)] px-1.5 text-[12px] leading-5 text-fg backdrop-blur-md">参考图</span>
          <span className="absolute right-3 bottom-2.5 left-3 truncate text-center text-[11px] text-fg-3 transition-opacity duration-200 group-hover/ref:opacity-0">{value.name}</span>
          {/* 悬浮：中间出现取消按钮 */}
          <div className="absolute inset-0 grid place-items-center bg-[var(--glass)] opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover/ref:opacity-100 focus-within:opacity-100">
            <Btn v="secondary" s="sm" onClick={() => onChange(null)}>
              <X size={16} />
              取消
            </Btn>
          </div>
        </>
      ) : (
        <>
          {label}
          <div className="flex size-full flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="text-[12px] text-fg-3">{over ? '松开即可上传' : '拖拽图片到此处，或选择以下方式添加一张参考图'}</span>
            <div className="flex items-center gap-2">
              <Btn v="secondary" s="sm" onClick={() => file.current?.click()}>
                <UploadIcon size={16} />
                本地上传
              </Btn>
              <Btn v="secondary" s="sm" onClick={onLibrary}>
                <WxMaterialLibrary size={16} />
                素材库选择
              </Btn>
            </div>
            <span className="text-[11px] text-fg-3">支持 JPG / PNG / WEBP，生成图片沿用参考图比例</span>
          </div>
        </>
      )}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (read(e.target.files?.[0]), (e.target.value = ''))} />
    </div>
  )
}

/* ================= 底部抽屉：从素材库选择一张参考图 ================= */
export function LibraryDrawer({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (r: Ref) => void }) {
  const [picked, setPicked] = useState<Ref | null>(null)
  useEffect(() => void (open && setPicked(null)), [open])
  const b = useLibraryBrowser({
    root: 'material',
    kinds: IMAGE_KINDS,
    filter: IMAGE_FILTER,
    sel: picked ? [picked.id] : [],
    // 单选：点选即替换
    onToggle: (a, on) => setPicked(on ? { id: a.id, name: a.name, src: a.src ?? '', w: a.w, h: a.h } : null),
  })
  const foot = (
    <>
      <div className="flex flex-wrap gap-2">
        <Btn disabled={!picked} onClick={() => picked && (onConfirm(picked), onClose())}>
          确认
        </Btn>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-3">
        {picked ? <img src={picked.src} alt={picked.name} draggable={false} className="anim-fade-up size-10 rounded-sm object-cover" /> : <span className="size-10 rounded-sm bg-surface-2" />}
        <span className="truncate text-[13px] text-fg-3">{picked ? <span className="text-fg">{picked.name}</span> : '请选择一张图片作为参考图'}</span>
      </div>
    </>
  )
  return (
    <Drawer open={open} onClose={onClose} side="bottom" label="从素材库选择参考图">
      <Sheet title="从素材库选择参考图" tools={b.tools} foot={foot} onClose={onClose}>
        {b.body}
      </Sheet>
    </Drawer>
  )
}
