import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ASSET_TONE, AudioWaveform, Btn, CalendarDays, ChevronLeft, ChevronRight, Clock, History, ConfirmModal, Download, Images, Maximize, Monitor, Paperclip, FileText, FileImage, RectangleHorizontal, Drawer, FIELD_GAP, Field, Folder, FolderOpen, MediaDetail, Modal, ModalBody, ModalFoot, RotateCcw, Tag, TitleHead, TreeGroup, TreeRow, Trash2, UploadIcon, WxHitBreakdown, WxNewFolder, toast, type MediaStat, type MediaTag } from '@/aurora-kit'
import { humanAgeOf } from '@/components/humanOptions'
import { MiniThumb, mediaOf } from './AssetItem'
import { useSpace } from '@/app/user'
import { CreatorChip, verbOf } from './creator'
import { entChildren, entCreate, entPath, entReceive, useEntFolders } from './enterprise'
import { AssetTagDrawer, AssetTagSection } from './AssetTagDrawer'
import { KIND_NAME, SYSTEM, addAssets, countFiles, derivedOf, editAsset, ancestors, fmtDur, foldersOf, isWithin, move, pinFirst, purge, resOf, restore, rootOf, trashOf, useAssets, type Asset, type RootId } from './store'

export const fmtTime = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/* ================= 移动至文件夹 ================= */
export function MoveModal({ root, ids, onClose }: { root: RootId; ids: string[] | null; onClose: () => void }) {
  const { items } = useAssets()
  const [to, setTo] = useState<string | null>(null)
  const open = !!ids
  const list = items.filter((a) => ids?.includes(a.id))
  useEffect(() => {
    if (open) setTo(list[0]?.parent ?? null)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const blocked = (id: string) => list.some((a) => a.kind === 'folder' && isWithin(items, id, a.id))
  const same = list.every((a) => a.parent === to)
  const r = rootOf(root)

  const branch = (parent: string | null, depth: number): ReactNode =>
    foldersOf(items, root, parent)
      .sort((a, b) => pinFirst(a, b) || a.name.localeCompare(b.name, 'zh'))
      .map((f) => {
        const dis = blocked(f.id)
        const on = to === f.id
        const kids = foldersOf(items, root, f.id).length > 0
        const Icon = kids ? FolderOpen : Folder
        return (
          <div key={f.id} className={dis ? 'pointer-events-none opacity-40' : ''}>
            <TreeRow depth={depth} open={kids} expandable={kids} selected={on} icon={<Icon size={16} className={ASSET_TONE[root].text} />} onClick={() => setTo(f.id)}>
              {f.name}
            </TreeRow>
            {kids && <TreeGroup depth={depth}>{branch(f.id, depth + 1)}</TreeGroup>}
          </div>
        )
      })

  return (
    <Modal open={open} onClose={onClose} size="sm" label="移动至">
      <TitleHead title={`移动 ${list.length} 项至`} />
      <ModalBody>
        <div role="tree" className="max-h-[360px] overflow-y-auto rounded-md bg-surface-2 p-1.5">
          <TreeRow depth={0} open expandable selected={to === null} icon={<r.icon size={16} className={ASSET_TONE[root].text} />} onClick={() => setTo(null)}>
            <span className="font-semibold text-fg">{r.name}</span>
          </TreeRow>
          <TreeGroup depth={0}>{branch(null, 1)}</TreeGroup>
        </div>
      </ModalBody>
      <ModalFoot note={same ? '已位于该文件夹' : undefined}>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          disabled={same}
          onClick={() => {
            move(
              list.map((a) => a.id),
              to,
            )
            toast.success(`已移动至「${to ? ancestors(items, to).map((x) => x.name).join(' / ') : r.name}」`)
            onClose()
          }}
        >
          移动
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/* ================= 详情预览（规范组件 MediaDetail：左媒体右信息） ================= */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
export const ratioText = (w = 0, h = 0) => {
  if (!w || !h) return '—'
  const g = gcd(w, h)
  const [x, y] = [w / g, h / g]
  return x <= 32 && y <= 32 ? `${x}:${y}` : (w / h).toFixed(2)
}
export const download = (url: string, name: string) => {
  const el = document.createElement('a')
  el.href = url
  el.download = name
  el.target = '_blank'
  el.rel = 'noopener'
  el.click()
}

/** 素材下载地址：本地上传的文件或原图；音色等无文件的素材返回 undefined */
export const urlOf = (a: Asset) => a.file ?? a.src
export const downloadAsset = (a: Asset) => {
  const url = urlOf(a)
  if (!url) return toast.warning(`该${KIND_NAME[a.kind]}暂无可下载的文件`)
  download(url, a.name)
}

/* ================= 编辑素材（素材库：视频 / 图片 / 音频 / 音色） ================= */
export function EditModal({ a, onClose }: { a: Asset | null; onClose: () => void }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [last, setLast] = useState(a)
  useEffect(() => {
    if (!a) return
    setLast(a)
    setName(a.name)
    setDesc(a.desc ?? '')
  }, [a])
  const it = a ?? last
  if (!it) return null
  const noun = KIND_NAME[it.kind]
  return (
    <Modal open={!!a} onClose={onClose} size="md" label={`编辑${noun}`}>
      <TitleHead title={`编辑${noun}`} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <Field label={`${noun}名称`} required value={name} onChange={setName} max={40} placeholder={`请输入${noun}名称`} />
        <Field kind="textarea" rows={4} label={`${noun}描述`} value={desc} onChange={setDesc} max={200} placeholder={`请输入${noun}描述，便于检索与复用`} />
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          disabled={!name.trim()}
          onClick={() => {
            editAsset(it.id, { name: name.trim(), desc: desc.trim() })
            toast.success(`已保存${noun}「${name.trim()}」`)
            onClose()
          }}
        >
          保存
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

const fmtBytes = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/** 商品图查看：完整显示（contain）+ 左右切换 + 底部居中方位标签 */
function ProductViewer({ photo, name, index, total, onPrev, onNext }: { photo: { src: string; view: string }; name: string; index: number; total: number; onPrev: () => void; onNext: () => void }) {
  const arrow = 'absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20'
  return (
    <>
      <img key={photo.src} src={photo.src.replace('w=640', 'w=1600')} alt={`${name} · ${photo.view}`} className="anim-fade-up size-full object-contain" />
      {total > 1 && (
        <>
          <button onClick={onPrev} aria-label="上一张" className={`${arrow} left-4`}>
            <ChevronLeft size={20} />
          </button>
          <button onClick={onNext} aria-label="下一张" className={`${arrow} right-4`}>
            <ChevronRight size={20} />
          </button>
        </>
      )}
      <span className="absolute bottom-3 left-1/2 flex h-7 -translate-x-1/2 items-center gap-2 rounded-full bg-black/55 px-3 text-[12px] whitespace-nowrap text-white backdrop-blur-sm">
        {photo.view}
        {total > 1 && (
          <span className="num text-white/60">
            {index + 1} / {total}
          </span>
        )}
      </span>
    </>
  )
}

/** 商品附件列表（置于 MediaDetail 描述段落 <p> 内，故只用行内元素） */
function DocList({ docs }: { docs: { name: string; size: number }[] }) {
  if (!docs.length) return <span className="text-fg-3">暂无附件</span>
  return (
    <span className="flex flex-col gap-1.5 whitespace-normal">
      {docs.map((d, i) => {
        const I = /\.pdf$/i.test(d.name) ? FileText : FileImage
        return (
          <span key={i} className="flex items-center gap-2.5 rounded-sm bg-surface-2 px-3 py-2">
            <I size={16} className="shrink-0 text-fg-3" />
            <span className="min-w-0 flex-1 truncate text-fg" title={d.name}>
              {d.name}
            </span>
            <span className="num shrink-0 text-[12px] text-fg-3">{fmtBytes(d.size)}</span>
          </span>
        )
      })}
    </span>
  )
}

export function PreviewModal({ a, onClose }: { a: Asset | null; onClose: () => void }) {
  const { items } = useAssets()
  const team = useSpace() === 'enterprise'
  const [last, setLast] = useState(a)
  const [tagging, setTagging] = useState(false)
  useEffect(() => void (a && setLast(a)), [a])
  useEffect(() => {
    if (!a) setTagging(false)
  }, [a])
  const raw = a ?? last
  const it = raw ? (items.find((x) => x.id === raw.id) ?? raw) : null
  // 商品：多张商品图左右切换（切换商品时回到第一张）
  const [idx, setIdx] = useState(0)
  useEffect(() => setIdx(0), [it?.id])
  const photos = it?.kind === 'product' ? (it.photos?.length ? it.photos : it.src ? [{ src: it.src, w: it.w ?? 1, h: it.h ?? 1, view: '正面' }] : []) : []
  const n = photos.length
  const go = (d: number) => n > 1 && setIdx((i) => (i + d + n) % n)
  useEffect(() => {
    if (!a || n < 2) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  if (!it) return null
  if (it.kind === 'folder') return <FolderPreview folder={it} items={items} open={!!a} onClose={onClose} />
  const root = rootOf(it.root)
  const folders = ancestors(items, it.parent).map((x) => x.name)
  const derived = it.kind === 'human' ? derivedOf(items, it.id) : []
  const p = it.persona
  // 3 核心数据矩阵：可量化的指标（数量不限，自动平铺）
  const res = it.w && it.h ? `${it.w}×${it.h}` : '—'
  const stats: Record<Asset['kind'], MediaStat[]> = {
    folder: [],
    video: [
      { icon: Monitor, label: '清晰度', value: it.w && it.h ? resOf(it.w, it.h) : '—' },
      { icon: Maximize, label: '分辨率', value: res },
      { icon: Clock, label: '时长', value: fmtDur(it.duration) },
      { icon: RectangleHorizontal, label: '宽高比例', value: ratioText(it.w, it.h) },
    ],
    image: [
      { icon: Maximize, label: '分辨率', value: res },
      { icon: RectangleHorizontal, label: '宽高比例', value: ratioText(it.w, it.h) },
    ],
    audio: [{ icon: Clock, label: '时长', value: fmtDur(it.duration) }],
    voice: [],
    human: [],
    product: [
      { icon: Images, label: '商品图片', value: `${n} 张` },
      { icon: Paperclip, label: '商品附件', value: `${it.docs?.length ?? 0} 个` },
    ],
  }
  // 4 标签：类型 + 状态 / 业务属性（拆解状态、音色风格、数字人特征等）
  const extra: Record<Asset['kind'], MediaTag[]> = {
    folder: [],
    video: [...(it.speech === undefined ? [] : [it.speech ? '有口播' : '无口播']), it.analyzed ? { label: '已拆解', tone: 'accent' } : '未拆解'],
    image: [],
    audio: [],
    voice: [it.style, it.lang, it.ageGroup].filter((x): x is string => !!x),
    human: [p?.gender, p?.age ? humanAgeOf(p.age) : undefined, p?.look, it.lang, it.style].filter((x): x is string => !!x),
    // 适用人群：按顿号 / 逗号拆成多个标签
    product: (it.crowd ?? '').split(/[、,，]/).map((x) => x.trim()).filter(Boolean),
  }
  const seen = new Set<string>()
  // 文件格式也作为短标识放进标签流
  const tags = [KIND_NAME[it.kind], it.format, ...extra[it.kind]].filter((t): t is MediaTag => !!t).filter((t) => {
    const k = typeof t === 'string' ? t : t.label
    return !seen.has(k) && !!seen.add(k)
  })
  const photo = photos[Math.min(idx, n - 1)]
  const media =
    it.kind === 'product' && photo ? (
      <ProductViewer key={it.id} photo={photo} name={it.name} index={idx} total={n} onPrev={() => go(-1)} onNext={() => go(1)} />
    ) : it.kind === 'video' && it.file ? (
      <video key={it.id} src={it.file} controls autoPlay className="anim-fade-up size-full object-contain" />
    ) : it.src ? (
      <img key={it.id} src={it.src.replace('w=640&h=360', 'w=1600&h=900').replace('w=640', 'w=1600')} alt={it.name} className="anim-fade-up size-full object-contain" />
    ) : (
      // 音频 / 音色：主题色图形 + 播放器（本地上传的音频）
      <div className="flex size-full flex-col items-center justify-center gap-8">
        <div className="flex h-56 w-56 items-center justify-center">{mediaOf(it)}</div>
        {it.file && <audio src={it.file} controls className="w-[360px] max-w-full" />}
      </div>
    )
  const url = it.kind === 'product' && photo ? photo.src : urlOf(it)
  const product = it.kind === 'product'
  const edited = it.updatedAt && it.updatedAt !== it.createdAt
  const system = it.by === SYSTEM
  return (
    <>
    <MediaDetail
      open={!!a}
      onClose={onClose}
      label={it.name}
      media={media}
      strip={
        product && n > 1
          ? photos.map((ph, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                aria-label={`查看${ph.view}图`}
                aria-current={i === idx}
                title={ph.view}
                className={`size-12 shrink-0 overflow-hidden rounded-sm transition-[opacity,box-shadow] ${i === idx ? 'opacity-100 ring-2 ring-white' : 'opacity-45 hover:opacity-80'}`}
              >
                <img src={ph.src} alt="" className="size-full object-cover" />
              </button>
            ))
          : undefined
      }
      title={it.name}
      // 商品：品牌作为副标题显示在名称下方；企业空间同行显示创建者（头像 + 名称）；创建时间按来源写作 上传于 / 新建于 / 生成于 / 录制于；系统预设不显示创建时间
      meta={[product && it.brand, system ? '系统预设' : team && <CreatorChip a={it} />, !system && { icon: CalendarDays, text: `${verbOf(it)}于 ${fmtTime(it.createdAt)}` }, edited && { icon: History, text: `更新于 ${fmtTime(it.updatedAt!)}` }]}
      // 2 来源卡片：图片不展示；其余为所属资产库 + 所在文件夹
      source={it.kind === 'image' ? undefined : { icon: <root.icon size={20} className={ASSET_TONE[it.root].text} />, name: root.name, sub: folders.length ? folders.join(' / ') : '根目录' }}
      stats={stats[it.kind]}
      tags={tags}
      // 商品：类目为文本块；附件紧随其后（MediaDetail 仅有一个文本块位，小标题沿用其样式）
      desc={
        product ? (
          <>
            {it.category ? it.category.join(' / ') : '未分类'}
            <span className="mt-5 mb-2.5 block text-[12px] font-semibold text-fg-3">商品附件</span>
            <DocList docs={it.docs ?? []} />
            <AssetTagSection asset={it} onOpenDrawer={() => setTagging(true)} />
          </>
        ) : (
          <>
            {it.desc || '暂无描述'}
            <AssetTagSection asset={it} onOpenDrawer={() => setTagging(true)} />
          </>
        )
      }
      descLabel={product ? '商品类目' : `${KIND_NAME[it.kind]}描述`}
      gallery={derived.length ? { title: '衍生形象', items: derived.map((d) => ({ src: d.src, name: d.name })) } : undefined}
      actions={
        it.kind === 'video' && it.analyzed
          ? // TODO：拆解报告页面上线后改为跳转至对应报告
            [{ icon: <WxHitBreakdown size={16} />, label: '拆解报告', onClick: () => toast.info('拆解报告页面即将上线') }]
          : undefined
      }
      primary={
        <Btn disabled={!url} onClick={() => url && download(url, it.name)}>
          <Download size={16} />
          下载
        </Btn>
      }
    />
    <AssetTagDrawer asset={it} open={tagging} onClose={() => setTagging(false)} onCloseParent={onClose} />
    </>
  )
}

/** 文件夹详情：内容字段参考线上信息结构，使用普通信息弹窗，不显示媒体预览区。 */
function FolderPreview({ folder, items, open, onClose }: { folder: Asset; items: Asset[]; open: boolean; onClose: () => void }) {
  const root = rootOf(folder.root)
  const path = [root.name, ...ancestors(items, folder.parent).map((item) => item.name)].join(' / ')
  const files = items.filter((item) => !item.deletedAt && item.kind !== 'folder' && !item.base && item.root === folder.root && isWithin(items, item.parent, folder.id))
  const knownSize = files.reduce((sum, item) => sum + (item.size ?? 0), 0)
  const totalSize = files.length === 0 ? '0 KB' : files.every((item) => item.size !== undefined) ? fmtBytes(knownSize) : '—'
  return (
    <Modal open={open} onClose={onClose} size="sm" label={`${folder.name}文件夹详情`}>
      <TitleHead title="文件夹详情" />
      <ModalBody>
        <div className="grid grid-cols-2 gap-3">
          <FolderField label="文件夹名称" wide>
            {folder.name}
          </FolderField>
          <FolderField label="位置" wide>
            {path}
          </FolderField>
          <FolderField label="格式">文件夹</FolderField>
          <FolderField label={`包含${root.item}`}>{countFiles(items, folder)} 个</FolderField>
          <FolderField label="总大小">{totalSize}</FolderField>
          <FolderField label="创建者">
            <CreatorChip a={folder} />
          </FolderField>
          <FolderField label="创建时间" wide>
            <span className="num">{fmtTime(folder.createdAt)}</span>
          </FolderField>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn onClick={onClose}>关闭</Btn>
      </ModalFoot>
    </Modal>
  )
}

function FolderField({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 rounded-md bg-surface-2 p-3 ${wide ? 'col-span-2' : ''}`}>
      <span className="block text-[12px] text-fg-3">{label}</span>
      <span className="mt-1.5 block min-w-0 truncate text-[14px] font-medium text-fg">{children}</span>
    </div>
  )
}

/* ================= 回收站 ================= */
export function TrashDrawer({ root, open, onClose }: { root: RootId; open: boolean; onClose: () => void }) {
  const { items } = useAssets()
  const list = trashOf(items, root)
  const r = rootOf(root)
  const [purging, setPurging] = useState<Asset[] | null>(null)
  return (
    <>
    <Drawer open={open} onClose={onClose} side="right" label="回收站">
      <TitleHead
        title={`回收站 · ${r.name}`}
        right={
          list.length > 0 && (
            <Btn v="ghost" s="sm" className="text-danger" onClick={() => setPurging(list)}>
              清空
            </Btn>
          )
        }
      />
      <ModalBody>
        {list.length ? (
          <ul className="space-y-1.5">
            {list.map((a) => (
              <li key={a.id} className="group flex items-center gap-3 rounded-md bg-surface-2 p-2 pr-2.5">
                <span className="grid size-10 shrink-0 place-items-center">
                  <MiniThumb a={a} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] text-fg">{a.name}</div>
                  <div className="num mt-0.5 truncate text-[12px] text-fg-3">
                    {KIND_NAME[a.kind]} · 删除于 {fmtTime(a.deletedAt!)}
                  </div>
                </div>
                <Btn v="ghost" s="sm" onClick={() => (restore(a.id), toast.success(`已恢复「${a.name}」`))}>
                  <RotateCcw size={16} />
                  恢复
                </Btn>
                <button onClick={() => setPurging([a])} aria-label="彻底删除" title="彻底删除" className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-danger/10 hover:text-danger">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid h-48 place-items-center text-[13px] text-fg-3">回收站是空的</div>
        )}
      </ModalBody>
    </Drawer>
      <ConfirmModal
        open={!!purging}
        onClose={() => setPurging(null)}
        title={purging && purging.length > 1 ? '清空回收站？' : '彻底删除？'}
        desc={purging && purging.length > 1 ? `回收站中的 ${purging.length} 项将被彻底删除，此操作无法撤销。` : `「${purging?.[0]?.name ?? ''}」将被彻底删除，此操作无法撤销。`}
        confirm="彻底删除"
        onConfirm={() => {
          purge(purging!.map((a) => a.id))
          toast.success(purging!.length > 1 ? '已清空回收站' : '已彻底删除')
        }}
      />
    </>
  )
}

/* ================= 新建商品 / 数字人 ================= */
export const readImage = (file: File) =>
  new Promise<{ src: string; w: number; h: number }>((ok) => {
    const src = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => ok({ src, w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = () => ok({ src, w: 1, h: 1 })
    img.src = src
  })

/** onCreated：创建完成后回传新条目（如在创作流程中创建数字人后直接使用） */
export function CreateModal({ root, parent, open, onClose, onCreated }: { root: 'product' | 'human'; parent: string | null; open: boolean; onClose: () => void; onCreated?: (a: Asset) => void }) {
  const product = root === 'product'
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [lang, setLang] = useState('中文')
  const [style, setStyle] = useState('温柔女声')
  const [img, setImg] = useState<{ src: string; w: number; h: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (open) (setName(''), setPrice(''), setImg(null))
  }, [open])
  const label = product ? '商品' : '数字人'
  const ok = name.trim() && img

  return (
    <Modal open={open} onClose={onClose} size="sm" label={`新建${label}`}>
      <TitleHead title={`新建${label}`} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <div>
          <div className="mb-1.5 text-[12px] text-fg-2">
            {product ? '商品主图' : '形象图'}
            <span className="ml-0.5 text-danger">*</span>
          </div>
          <button onClick={() => input.current?.click()} className="group grid h-40 w-full place-items-center overflow-hidden rounded-md bg-surface-2 text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
            {img ? (
              <img src={img.src} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="flex flex-col items-center gap-2 text-[13px]">
                <UploadIcon size={24} />
                点击选择图片
              </span>
            )}
          </button>
          <input ref={input} type="file" accept="image/*" hidden onChange={async (e) => (e.target.files?.[0] && setImg(await readImage(e.target.files[0])), (e.target.value = ''))} />
        </div>
        <Field label={`${label}名称`} required value={name} onChange={setName} max={40} placeholder={`请输入${label}名称`} />
        {product ? (
          <Field label="售价（元）" value={price} onChange={setPrice} inputMode="numeric" format={(v) => v.replace(/[^\d.]/g, '')} placeholder="0.00" />
        ) : (
          <>
            <Field kind="select" label="语种" value={lang} onChange={setLang} options={['中文', '英文', '中文 / 英文']} />
            <Field kind="select" label="风格" value={style} onChange={setStyle} options={['温柔女声', '知性播报', '活力女声', '沉稳男声', '亲和口播']} />
          </>
        )}
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          disabled={!ok}
          onClick={() => {
            const [made] = addAssets([{ root, parent, kind: root, name: name.trim(), src: img!.src, w: img!.w, h: img!.h, ...(product ? { price: Number(price) || 0, pics: 1 } : { lang, style }) }])
            onCreated?.(made)
            toast.success(`已新建${label}「${name.trim()}」`)
            onClose()
          }}
        >
          创建
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/* ================= 上传素材 ================= */
export async function readMaterial(file: File): Promise<Omit<Asset, 'id' | 'createdAt' | 'root' | 'parent'> | null> {
  const url = URL.createObjectURL(file)
  const name = file.name.replace(/\.[^.]+$/, '')
  const format = (file.name.split('.').pop() ?? '').toUpperCase()
  if (file.type.startsWith('image/')) {
    const { w, h } = await readImage(file)
    return { kind: 'image', name, src: url, w, h, format }
  }
  if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
    const video = file.type.startsWith('video/')
    const el = document.createElement(video ? 'video' : 'audio')
    el.preload = 'metadata'
    await new Promise((ok) => ((el.onloadedmetadata = ok), (el.onerror = ok), (el.src = url)))
    const duration = Number.isFinite(el.duration) ? Math.round(el.duration) : 0
    if (video) return { kind: 'video', name, file: url, w: (el as HTMLVideoElement).videoWidth || 1920, h: (el as HTMLVideoElement).videoHeight || 1080, duration }
    return { kind: 'audio', name, file: url, duration, format, wave: Array.from({ length: 20 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 0.9 + name.length))) }
  }
  return null
}

/* ================= 迁移到企业空间 ================= */
/**
 * 迁移到企业空间（弹窗样式同「移动至」MoveModal）：展示企业空间中与当前根目录（商品 / 数字人 / 素材库）对应的目录树，
 * 选择目标目录（可在其中新建文件夹）后确认；迁移完成后素材从个人空间移出，全局提示结果。
 */
export function MigrateModal({ root, ids, onClose }: { root: RootId; ids: string[] | null; onClose: () => void }) {
  const { items } = useAssets()
  const folders = useEntFolders()
  const [to, setTo] = useState<string | null>(null)
  const [naming, setNaming] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const open = !!ids
  const list = items.filter((a) => ids?.includes(a.id))
  useEffect(() => {
    if (open) (setTo(null), setNaming(null), setBusy(false))
  }, [open])
  const r = rootOf(root)
  const where = (id: string | null) => ['企业空间', r.name, ...entPath(folders, id).map((f) => f.name)].join(' / ')
  const addFolder = () => {
    if (naming === null) return
    setTo(entCreate(root, to, naming))
    setNaming(null)
  }
  const branch = (parent: string | null, depth: number): ReactNode => {
    const kids = entChildren(folders, root, parent)
    const input =
      naming !== null && to === parent ? (
        <div className="py-1" style={{ paddingLeft: depth * 18 + 8 }}>
          {/* 行内命名（同目录树行内重命名）：回车确认，Esc 取消，失焦时有内容即创建 */}
          <input autoFocus value={naming} maxLength={30} onChange={(e) => setNaming(e.target.value)} placeholder="输入文件夹名称，回车确认" onKeyDown={(e) => (e.key === 'Enter' ? addFolder() : e.key === 'Escape' && setNaming(null))} onBlur={() => (naming.trim() ? addFolder() : setNaming(null))} className="h-8 w-full rounded-xs bg-surface-3 px-2.5 text-[13px] text-fg outline-none ring-1 ring-accent placeholder:text-fg-3" />
        </div>
      ) : null
    return (
      <>
        {kids.map((f) => {
          const sub = entChildren(folders, root, f.id).length > 0 || (naming !== null && to === f.id)
          const Icon = sub ? FolderOpen : Folder
          return (
            <div key={f.id}>
              <TreeRow depth={depth} open={sub} expandable={sub} selected={to === f.id} icon={<Icon size={16} className={ASSET_TONE[root].text} />} onClick={() => setTo(f.id)} tail={<span className="num text-[12px] text-fg-3">{f.count}</span>}>
                {f.name}
              </TreeRow>
              {sub && <TreeGroup depth={depth}>{branch(f.id, depth + 1)}</TreeGroup>}
            </div>
          )
        })}
        {input}
      </>
    )
  }
  const submit = () => {
    if (!list.length || busy) return
    setBusy(true)
    const t = toast.loading(`正在迁移 ${list.length} 项到企业空间…`)
    window.setTimeout(() => {
      // 演示：网络异常时失败（约 5%）
      if (Math.random() < 0.05) {
        setBusy(false)
        return t.update('迁移失败，请检查网络后重试', 'error')
      }
      const n = list.length
      purge(list.map((a) => a.id))
      entReceive(to, n)
      t.update(`已迁移 ${n} 项至「${where(to)}」`, 'success')
      onClose()
    }, 1200)
  }
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} size="md" label="迁移到企业空间">
      <TitleHead title={`迁移 ${list.length} 项至企业空间`} />
      <ModalBody>
        {/* 样式同保存至素材库：小标题行（左侧说明 · 右侧新建文件夹）+ 固定高度目录区 + 目标位置 */}
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] text-fg-2">迁移至企业空间</span>
          <Btn v="ghost" s="sm" disabled={busy || naming !== null} onClick={() => setNaming('')}>
            <WxNewFolder size={16} />
            新建文件夹
          </Btn>
        </div>
        <div role="tree" className="h-[360px] overflow-y-auto rounded-md bg-surface-2 p-1.5">
          <TreeRow depth={0} open expandable selected={to === null} icon={<r.icon size={16} className={ASSET_TONE[root].text} />} onClick={() => setTo(null)}>
            <span className="font-semibold text-fg">{r.name}</span>
          </TreeRow>
          <TreeGroup depth={0}>{branch(null, 1)}</TreeGroup>
        </div>
        <p className="mt-2 truncate text-[12px] text-fg-3" title={where(to)}>
          目标位置：<span className="text-fg-2">{where(to)}</span>
        </p>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" disabled={busy} onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={busy} onClick={submit}>
          {busy ? '迁移中…' : '确认迁移'}
        </Btn>
      </ModalFoot>
    </Modal>
  )
}
