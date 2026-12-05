import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Btn, CheckIcon, ChevronDown, ChevronRight, CircleAlert, CloudUpload, FIELD_GAP, Field, FileImage, FileText, Info, Loader2, Modal, ModalBody, ModalFoot, Plus, TitleHead, X, toast } from '@/aurora-kit'
import { readImage } from './Modals'
import { addAssets, type Asset } from './store'
import { AssetTagDrawer, DraftTagField } from './AssetTagDrawer'

/* ================= 天猫商品类目（一级 / 二级） ================= */
const CATEGORIES: [string, string[]][] = [
  ['美妆 / 个人护理', ['面部护肤', '彩妆 / 香水', '洗发护发', '沐浴 / 身体护理', '口腔护理', '美容工具']],
  ['女装 / 男装', ['连衣裙', 'T 恤', '衬衫', '外套', '裤装', '针织衫 / 毛衣']],
  ['鞋靴', ['运动鞋', '休闲鞋', '帆布鞋', '靴子', '凉鞋 / 拖鞋']],
  ['箱包配饰', ['女包', '男包', '旅行箱', '钱包 / 卡包', '帽子 / 围巾']],
  ['运动户外', ['运动服', '跑步装备', '健身器材', '户外装备', '骑行装备']],
  ['食品 / 生鲜', ['零食 / 坚果', '茶 / 冲饮', '粮油米面', '生鲜水果', '酒类']],
  ['母婴 / 玩具', ['奶粉 / 辅食', '纸尿裤', '童装 / 童鞋', '玩具 / 益智', '孕产用品']],
  ['家用电器', ['厨房电器', '生活电器', '个护电器', '大家电']],
  ['手机数码', ['手机', '平板 / 电脑', '耳机 / 音箱', '智能穿戴', '数码配件']],
  ['家居家纺', ['床上用品', '收纳整理', '家居饰品', '厨房餐具', '清洁用品']],
  ['珠宝 / 饰品', ['黄金', '银饰', '时尚饰品', '手表']],
  ['医药保健', ['营养保健', '隐形眼镜 / 护理液', '计生用品']],
]

/* ================= 上传规则 ================= */
const MB = 1024 * 1024
const DOC_EXT = ['pdf', 'jpg', 'jpeg', 'png']
const IMG_EXT = ['jpg', 'jpeg', 'png', 'webp']
const IMG_MAX = 10 * MB
const IMG_EDGE = 6000
const extOf = (name: string) => (name.split('.').pop() ?? '').toLowerCase()
const fmtSize = (b: number) => (b >= MB ? `${(b / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/** 商品图片方位：前六个各一张；「其他」每上传一张自动补一个新的上传格 */
const VIEWS = ['正面', '背面', '左侧', '右侧', '顶部', '细节 / 内部质感']
type Pic = { src: string; w: number; h: number }
type Doc = { id: number; name: string; size: number; progress: number; error?: string }
let docSeq = 0

export function CreateProductModal({ parent, open, onClose, onCreated }: { parent: string | null; open: boolean; onClose: () => void; onCreated?: (a: Asset) => void }) {
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [cat, setCat] = useState<[string, string] | null>(null)
  const [crowd, setCrowd] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [views, setViews] = useState<(Pic | null)[]>(VIEWS.map(() => null))
  const [others, setOthers] = useState<Pic[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [tagging, setTagging] = useState(false)
  useEffect(() => {
    if (!open) return
    setName('')
    setBrand('')
    setCat(null)
    setCrowd('')
    setDocs([])
    setViews(VIEWS.map(() => null))
    setOthers([])
    setTags([])
    setTagging(false)
  }, [open])

  const pics = [...views.filter((p): p is Pic => !!p), ...others]
  const uploading = docs.some((d) => !d.error && d.progress < 100)
  const ok = !!name.trim() && !!cat && pics.length > 0 && !uploading

  const create = () => {
    // 按方位顺序保存（正面 → … → 其他），第一张作为封面
    const photos = [...views.flatMap((p, i) => (p ? [{ ...p, view: VIEWS[i] }] : [])), ...others.map((p) => ({ ...p, view: '其他' }))]
    const cover = photos[0]
    const [made] = addAssets([
      {
        root: 'product',
        parent,
        kind: 'product',
        name: name.trim(),
        src: cover.src,
        w: cover.w,
        h: cover.h,
        pics: photos.length,
        brand: brand.trim() || undefined,
        category: cat ?? undefined,
        crowd: crowd.trim() || undefined,
        photos,
        docs: docs.filter((d) => !d.error).map(({ name, size }) => ({ name, size })),
        tags: tags.length ? tags : undefined,
      },
    ])
    onCreated?.(made)
    toast.success(`已新建商品「${name.trim()}」`)
    onClose()
  }

  return (
    <>
    {/* 表单含两列输入 + 七个方位图片格，需宽于 lg（上限 920）：采用规范内最宽的 media 规格（≤1120，随视口收缩） */}
    <Modal open={open} onClose={onClose} variant="media" label="新建商品">
      <TitleHead title="新建商品" />
      <ModalBody className="flex flex-col overflow-x-hidden" style={{ gap: FIELD_GAP }}>
        <div className="grid grid-cols-2" style={{ gap: FIELD_GAP }}>
          <Field label="商品名称" required value={name} onChange={setName} max={40} placeholder="请输入商品名称" />
          <Field label="商品品牌" value={brand} onChange={setBrand} max={30} placeholder="请输入商品品牌" />
        </div>
        <div className="grid grid-cols-2" style={{ gap: FIELD_GAP }}>
          <CategoryPicker value={cat} onChange={setCat} />
          <Field label="适用人群" value={crowd} onChange={setCrowd} max={30} placeholder="如：敏感肌女性、25-35 岁" />
        </div>
        <DocUpload docs={docs} setDocs={setDocs} />
        <PicUpload views={views} setViews={setViews} others={others} setOthers={setOthers} />
        {/* 标签：与上传素材一致，点击「添加标签」唤起打标签抽屉 */}
        <DraftTagField value={tags} onChange={setTags} onOpenDrawer={() => setTagging(true)} />
      </ModalBody>
      <ModalFoot note={uploading ? '附件上传中，请稍候' : undefined}>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!ok} onClick={create}>
          创建
        </Btn>
      </ModalFoot>
    </Modal>
    <AssetTagDrawer open={tagging} value={tags} onChange={setTags} title={name.trim() || '新建商品'} onClose={() => setTagging(false)} />
    </>
  )
}

/* ================= 商品类目：二级级联下拉（样式同 Field 内嵌标签） ================= */
function CategoryPicker({ value, onChange }: { value: [string, string] | null; onChange: (v: [string, string]) => void }) {
  const [open, setOpen] = useState(false)
  const [l1, setL1] = useState(value?.[0] ?? CATEGORIES[0][0])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    setL1(value?.[0] ?? CATEGORIES[0][0])
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), setOpen(false))
    document.addEventListener('pointerdown', down)
    window.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', key, true)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const subs = CATEGORIES.find(([k]) => k === l1)?.[1] ?? []
  const item = 'flex w-full items-center justify-between gap-2 rounded-xs px-2.5 py-1.5 text-left text-[14px] transition-colors hover:bg-fg/5'

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-10 w-full items-center rounded-sm border bg-surface-2 text-[14px] text-fg transition-all duration-200 ease-[var(--ease-ui8)] ${open ? 'border-accent ring-4 ring-accent/20' : 'border-line-2 hover:border-fg-3/50'}`}
      >
        <span className="shrink-0 pl-3 whitespace-nowrap text-fg-3">
          商品类目<span className="ml-0.5 text-danger">*</span>
        </span>
        <span className="ml-3 h-5 w-px shrink-0 bg-fg-3/30" />
        <span className={`min-w-0 flex-1 truncate px-3 text-left ${value ? '' : 'text-fg-3'}`}>{value ? `${value[0]} / ${value[1]}` : '请选择商品类目'}</span>
        <ChevronDown size={14} className={`mr-3 shrink-0 text-fg-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="anim-fade-up absolute top-full right-0 left-0 z-20 mt-1.5 flex rounded-md border border-line bg-surface-3 p-1 shadow-[var(--shadow-4)]">
          <ul role="listbox" aria-label="一级类目" className="scroll-hover max-h-64 w-1/2 overflow-y-auto border-r border-line pr-1">
            {CATEGORIES.map(([k]) => (
              <li key={k}>
                <button type="button" onMouseEnter={() => setL1(k)} onClick={() => setL1(k)} className={`${item} ${k === l1 ? 'bg-fg/5 text-accent' : ''}`}>
                  <span className="truncate">{k}</span>
                  <ChevronRight size={14} className="shrink-0 text-fg-3" />
                </button>
              </li>
            ))}
          </ul>
          <ul role="listbox" aria-label="二级类目" className="scroll-hover max-h-64 w-1/2 overflow-y-auto pl-1">
            {subs.map((s) => {
              const on = value?.[0] === l1 && value[1] === s
              return (
                <li key={s}>
                  <button type="button" role="option" aria-selected={on} onClick={() => (onChange([l1, s]), setOpen(false))} className={`${item} ${on ? 'text-accent' : ''}`}>
                    <span className="truncate">{s}</span>
                    {on && <CheckIcon size={14} className="shrink-0" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

/* ================= 商品附件：大文件上传框（标题与文件列表都在框内） ================= */
function DocUpload({ docs, setDocs }: { docs: Doc[]; setDocs: (f: (d: Doc[]) => Doc[]) => void }) {
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const run = (id: number) => {
    const t = setInterval(() => {
      setDocs((ds) => {
        const d = ds.find((x) => x.id === id)
        if (!d || d.progress >= 100) {
          clearInterval(t)
          return ds
        }
        return ds.map((x) => (x.id === id ? { ...x, progress: Math.min(100, x.progress + 8 + Math.random() * 18) } : x))
      })
    }, 180)
  }
  const add = (files: File[]) => {
    const next = files.map((f): Doc => {
      const ext = extOf(f.name)
      const error = !DOC_EXT.includes(ext) ? '格式不支持' : ext !== 'pdf' && f.size > IMG_MAX ? '图片超过 10MB' : undefined
      return { id: docSeq++, name: f.name, size: f.size, progress: 0, error }
    })
    setDocs((ds) => [...ds, ...next])
    next.filter((d) => !d.error).forEach((d) => run(d.id))
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    add([...e.dataTransfer.files])
  }
  const has = docs.length > 0

  return (
    <>
    <div
      role="button"
      tabIndex={0}
      aria-label="上传商品附件"
      onClick={() => input.current?.click()}
      onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && input.current?.click()}
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={`cursor-pointer rounded-sm border border-dashed transition-colors duration-200 outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20 ${over ? 'border-accent bg-accent-soft' : 'border-fg-3/40 bg-surface-2 hover:border-accent/70'}`}
    >
      <div className={`flex gap-3 ${has ? 'items-center px-4 py-3.5' : 'flex-col items-center px-6 py-6 text-center'}`}>
        <span className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
          <CloudUpload size={18} />
        </span>
        <div className="w-full min-w-0 flex-1">
          <div className="text-[14px] font-semibold text-fg">
            {over ? '松开即可上传' : <>上传商品附件 <span className="font-normal text-fg-3">· 点击或拖拽文件到此处</span></>}
          </div>
          <p className="mt-1 text-[12px] leading-relaxed break-words whitespace-normal text-fg-3">可上传关键参数 / 配料表（含净含量）、使用方法 / 步骤、产地说明等；仅支持 PDF、JPG、JPEG、PNG 格式，图片单张不超过 10MB，扫描版 PDF 暂不支持上传</p>
        </div>
      </div>
      {has && (
        // 文件卡片每行三列，不满一行时居中
        <ul className="flex flex-wrap justify-center gap-2 border-t border-line p-3" onClick={(e) => e.stopPropagation()}>
          {docs.map((d) => {
            const done = d.progress >= 100
            const Icon = extOf(d.name) === 'pdf' ? FileText : FileImage
            return (
              <li key={d.id} className="anim-fade-up flex w-[calc((100%-16px)/3)] min-w-0 cursor-default items-center gap-3 rounded-sm bg-surface-3 px-3 py-2">
                <span className={`grid size-8 shrink-0 place-items-center rounded-xs ${d.error ? 'bg-danger/15 text-danger' : 'bg-surface-2 text-fg-2'}`}>
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] text-fg" title={d.name}>
                    {d.name}
                  </div>
                  <div className={`num mt-0.5 flex min-w-0 items-center gap-1 text-[12px] ${d.error ? 'text-danger' : done ? 'text-success' : 'text-fg-2'}`}>
                    <span className="shrink-0 text-fg-3">{fmtSize(d.size)}</span>
                    <span className="shrink-0 text-fg-3">·</span>
                    {d.error ? <CircleAlert size={12} className="shrink-0" /> : done ? <CheckIcon size={12} className="shrink-0" /> : <Loader2 size={12} className="shrink-0 animate-spin" />}
                    <span className="truncate">{d.error ?? (done ? '已上传' : `上传中 ${Math.floor(d.progress)}%`)}</span>
                  </div>
                </div>
                <button type="button" onClick={() => setDocs((ds) => ds.filter((x) => x.id !== d.id))} aria-label={`移除 ${d.name}`} className="grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-danger/15 hover:text-danger">
                  <X size={14} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={(e) => {
          add([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
    </>
  )
}

/* ================= 商品图片：方位上传格 ================= */
/** 校验格式 / 大小 / 宽高，通过后读取尺寸 */
async function pickImage(file: File): Promise<Pic | null> {
  if (!IMG_EXT.includes(extOf(file.name))) return toast.error('仅支持 JPG、JPEG、PNG、WEBP 格式'), null
  if (file.size > IMG_MAX) return toast.error('单张图片不能超过 10MB'), null
  const img = await readImage(file)
  if (img.w > IMG_EDGE || img.h > IMG_EDGE) return toast.error(`图片宽高不能超过 ${IMG_EDGE}px × ${IMG_EDGE}px`), null
  return img
}

function PicUpload({ views, setViews, others, setOthers }: { views: (Pic | null)[]; setViews: (f: (v: (Pic | null)[]) => (Pic | null)[]) => void; others: Pic[]; setOthers: (f: (v: Pic[]) => Pic[]) => void }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1 text-[12px] text-fg-2">
        <span>
          商品图片<span className="ml-0.5 text-danger">*</span>
        </span>
        <Hint>至少上传一张图片；支持上传格式：JPG、JPEG、PNG、WEBP | 单文件大小上限：≤10MB | 最大宽高范围：6000px × 6000px</Hint>
      </div>
      {/* 每行七格，格宽随弹窗宽度等分自适应 */}
      <div className="grid grid-cols-7 gap-3">
        {VIEWS.map((v, i) => (
          <Slot key={v} label={v} pic={views[i]} onPick={(p) => setViews((s) => s.map((x, j) => (j === i ? p : x)))} onClear={() => setViews((s) => s.map((x, j) => (j === i ? null : x)))} />
        ))}
        {others.map((p, i) => (
          <Slot key={p.src} label="其他" pic={p} onPick={(n) => setOthers((s) => s.map((x, j) => (j === i ? n : x)))} onClear={() => setOthers((s) => s.filter((_, j) => j !== i))} />
        ))}
        {/* 「其他」始终保留一个空上传格，上传一张新增一个 */}
        <Slot label="其他" pic={null} multiple onPick={(p) => setOthers((s) => [...s, p])} />
      </div>
    </div>
  )
}

/** 提示按钮：悬浮 / 聚焦时展开说明 */
function Hint({ children }: { children: ReactNode }) {
  return (
    <span className="group/h relative inline-flex">
      <button type="button" aria-label="上传说明" className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:text-fg focus-visible:text-fg">
        <Info size={14} />
      </button>
      <span role="tooltip" className="pointer-events-none invisible absolute top-full left-1/2 z-20 mt-1.5 w-[300px] -translate-x-1/2 rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-hover/h:visible group-hover/h:opacity-100 group-focus-within/h:visible group-focus-within/h:opacity-100">
        {children}
      </span>
    </span>
  )
}

function Slot({ label, pic, multiple, onPick, onClear }: { label: string; pic: Pic | null; multiple?: boolean; onPick: (p: Pic) => void; onClear?: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const take = async (files: File[]) => {
    for (const f of multiple ? files : files.slice(0, 1)) {
      const p = await pickImage(f)
      if (p) onPick(p)
    }
  }
  let body: ReactNode
  if (pic) {
    body = (
      <>
        <img src={pic.src} alt={label} className="size-full object-cover" />
        <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-12px)] truncate rounded-xs bg-surface/90 px-1.5 text-[11px] leading-[18px] text-fg-2">{label}</span>
        {/* 悬浮遮罩 + 居中文字按钮 */}
        <span className="absolute inset-0 grid place-items-center bg-bg/60 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button type="button" onClick={(e) => (e.stopPropagation(), onClear?.())} aria-label={`取消选择${label}图片`} className="h-7 rounded-sm bg-surface px-3 text-[12px] text-fg transition-colors hover:text-danger">
            取消选择
          </button>
        </span>
      </>
    )
  } else {
    body = (
      <span className="flex min-w-0 flex-col items-center gap-1.5 px-2 text-center text-fg-3 transition-colors group-hover:text-accent">
        <Plus size={20} />
        <span className="text-[12px] leading-snug">{label}</span>
      </span>
    )
  }
  return (
    <div className="min-w-0">
      <div
        role="button"
        tabIndex={0}
        aria-label={pic ? `更换${label}图片` : `上传${label}图片`}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => (e.preventDefault(), take([...e.dataTransfer.files]))}
        className={`group relative grid aspect-square w-full cursor-pointer place-items-center overflow-hidden rounded-sm bg-surface-2 outline-none transition-colors focus-visible:ring-4 focus-visible:ring-accent/20 ${pic ? '' : 'border border-dashed border-fg-3/40 hover:border-accent/70'}`}
      >
        {body}
      </div>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept=".jpg,.jpeg,.png,.webp"
        onChange={(e) => {
          take([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
    </div>
  )
}
