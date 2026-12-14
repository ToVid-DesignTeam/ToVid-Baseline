import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { AssetGlyph, AssetWave, AudioWaveform, Btn, Check, ChevronDown, CloudUpload, Film, ImageIcon, Modal, ModalBody, ModalFoot, Music, Play, Plus, RotateCcw, TitleHead, TriangleAlert, WxDelete, X, toast } from '@/aurora-kit'
import { readMaterial } from './Modals'
import { AssetTagDrawer, DraftTagField } from './AssetTagDrawer'
import { addAssets, type Asset } from './store'

/* ================= 上传规则 ================= */
type Media = 'video' | 'image' | 'audio'
const MB = 1 << 20
const RULES: Record<Media, { label: string; ext: string[]; max: number; icon: typeof Film }> = {
  video: { label: '视频', ext: ['mp4', 'mov', 'webm'], max: 500 * MB, icon: Film },
  image: { label: '图片', ext: ['jpg', 'jpeg', 'png', 'webp', 'gif'], max: 20 * MB, icon: ImageIcon },
  audio: { label: '音频', ext: ['mp3', 'wav', 'm4a', 'aac'], max: 50 * MB, icon: Music },
}
const ORDER: Media[] = ['video', 'image', 'audio']
const ACCEPT = ORDER.flatMap((k) => [`${k}/*`, ...RULES[k].ext.map((e) => `.${e}`)]).join(',')
const extOf = (n: string) => (n.includes('.') ? (n.split('.').pop() ?? '').toLowerCase() : '')
const extList = (k: Media) => RULES[k].ext.filter((e) => e !== 'jpeg').map((e) => e.toUpperCase()).join(' / ')
export const fmtSize = (b: number) => (b >= MB ? `${(b / MB).toFixed(b >= 100 * MB ? 0 : 1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const keyOf = (f: File) => `${f.name}|${f.size}|${f.lastModified}`

/** 按 MIME（缺失时按扩展名）识别类型，再校验格式与大小；不符合时返回原因 */
function check(f: File, taken: Set<string>): { kind: Media } | { reason: string } {
  const ext = extOf(f.name)
  const kind = ORDER.find((k) => f.type.startsWith(`${k}/`)) ?? ORDER.find((k) => RULES[k].ext.includes(ext))
  if (!kind) return { reason: ext ? `不支持 .${ext} 文件，仅支持视频、图片、音频` : '无法识别文件类型' }
  const r = RULES[kind]
  if (!RULES[kind].ext.includes(ext)) return { reason: `${r.label}仅支持 ${extList(kind)} 格式` }
  if (f.size === 0) return { reason: '文件为空或已损坏' }
  if (f.size > r.max) return { reason: `${r.label}不能超过 ${fmtSize(r.max)}（当前 ${fmtSize(f.size)}）` }
  if (taken.has(keyOf(f))) return { reason: '已在上传列表中' }
  return { kind }
}

/* ================= 上传队列 ================= */
type Meta = NonNullable<Awaited<ReturnType<typeof readMaterial>>>
/** 音色分类（与资产库 · 系统预设的筛选维度一致），各维度单选、必选（上传素材 / 在线录音共用） */
export type VoiceTags = { gender?: string; lang?: string; age?: string }
export const VOICE_GROUPS: { key: keyof VoiceTags; label: string; options: string[] }[] = [
  { key: 'gender', label: '性别', options: ['男声', '女声'] },
  { key: 'lang', label: '语种', options: ['中文', '英文', '其他'] },
  { key: 'age', label: '年龄段', options: ['儿童', '少年', '成年', '老年'] },
]
/** 音色分类为必选：返回尚未选择的维度名称 */
export const missingTags = (v: VoiceTags) => VOICE_GROUPS.filter((g) => !v[g.key]).map((g) => g.label)
/** 入库字段：性别 / 语种 / 年龄段，风格副标题取性别 */
export const voiceTagFields = (v: VoiceTags) => ({ gender: v.gender, lang: v.lang, ageGroup: v.age, style: v.gender })

/** 音色分类标签：未选中浅灰底 + 深色文字，选中主题紫底 + 白字 */
export function VoiceChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`flex h-7 shrink-0 items-center rounded-full px-3 text-[12px] transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-accent/20 ${on ? 'bg-accent font-medium text-white' : 'bg-surface-3 text-fg hover:bg-surface'}`}
    >
      {children}
    </button>
  )
}
const needsTags = (x: { media: string; audioAs: string; voiceTags: VoiceTags }) => x.media === 'audio' && x.audioAs === 'voice' && missingTags(x.voiceTags).length > 0
type Item = {
  id: number
  key: string
  media: Media
  size: number
  name: string
  desc: string
  /** 视频：有口播 */
  speech: boolean
  /** 音频：作为音频还是音色入库 */
  audioAs: 'audio' | 'voice'
  /** 音色：分类标签 */
  voiceTags: VoiceTags
  /** 素材标签（与标签管理同步） */
  tags: string[]
  progress: number
  status: 'up' | 'done' | 'fail'
  /** 模拟上传失败的进度点（重试后清除） */
  failAt?: number
  meta?: Meta
}
type Reject = { id: number; name: string; reason: string }
let seq = 1

const urlsOf = (m?: Meta) => [m?.src, m?.file].filter((x): x is string => !!x)

/** 缩略图：图片 / 视频取画面；音频与素材库卡片一致 —— 音频为方形波形，音色为圆形声波 */
function Thumb({ it }: { it: Item }) {
  const box = 'relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-3'
  if (it.media === 'audio')
    return (
      <span className={box}>
        {it.audioAs === 'voice' ? (
          <AssetGlyph tone="violet" shape="circle">
            <AudioWaveform size={18} />
          </AssetGlyph>
        ) : (
          <AssetGlyph tone="accent">
            <AssetWave values={(it.meta?.wave ?? []).slice(0, 7)} />
          </AssetGlyph>
        )}
      </span>
    )
  if (!it.meta) return <span className={`skeleton ${box}`} />
  return (
    <span className={box}>
      {it.media === 'image' ? (
        <img src={it.meta.src} alt="" draggable={false} className="size-full object-cover" />
      ) : (
        <>
          <video src={`${it.meta.file}#t=0.1`} muted preload="metadata" className="size-full object-cover" />
          <span className="absolute grid size-5 place-items-center rounded-full bg-black/50 text-white">
            <Play size={10} className="translate-x-px fill-current" />
          </span>
        </>
      )}
    </span>
  )
}

const inputCls = 'h-8 min-w-0 rounded-xs border bg-surface/70 px-2.5 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-3 focus:border-accent focus:ring-4 focus:ring-accent/20'

/** 音色分类（必选）：选中「音色」时在卡片内平滑展开（grid-rows 过渡），卡片高度随之自适应；左侧与名称输入框对齐；未选完时末尾提示缺少的维度 */
function VoiceClassify({ open, value, onChange }: { open: boolean; value: VoiceTags; onChange: (v: VoiceTags) => void }) {
  const missing = missingTags(value)
  return (
    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-ui8)] ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
      <div className="min-h-0 overflow-hidden" inert={!open}>
        <div className="mr-2.5 mb-2.5 ml-[70px] flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-2.5">
          {VOICE_GROUPS.map((g) => (
            <div key={g.key} role="radiogroup" aria-label={`音色${g.label}`} className="flex items-center gap-2">
              <span className="shrink-0 text-[12px] text-fg-3">
                {g.label}
                <span aria-hidden className="ml-0.5 text-danger">*</span>
              </span>
              {g.options.map((o) => (
                <VoiceChip key={o} on={value[g.key] === o} onClick={() => onChange({ ...value, [g.key]: o })}>
                  {o}
                </VoiceChip>
              ))}
            </div>
          ))}
          {missing.length > 0 && (
            <span role="status" className="flex items-center gap-1 text-[12px] text-danger">
              <TriangleAlert size={14} className="shrink-0" />
              请选择{missing.join('、')}，否则无法上传该音色
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ it, onChange, onTag, onRetry, onRemove }: { it: Item; onChange: (p: Partial<Item>) => void; onTag: () => void; onRetry: () => void; onRemove: () => void }) {
  const fail = it.status === 'fail'
  const done = it.status === 'done'
  return (
    <li className={`anim-fade-up relative overflow-hidden rounded-md border transition-colors ${fail ? 'border-danger/40 bg-danger/10' : 'border-line bg-surface-2'}`}>
      {/* 整行背景即进度条：上传中由左向右填充，完成后淡出 */}
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 bg-accent-soft transition-[width,opacity] duration-200 ease-linear motion-reduce:transition-none ${done || fail ? 'opacity-0' : ''}`}
        style={{ width: `${done ? 100 : it.progress}%` }}
      />
      <div className="relative flex items-center gap-3 p-2.5">
        <Thumb it={it} />
        <input aria-label="素材名称" value={it.name} maxLength={40} onChange={(e) => onChange({ name: e.target.value })} placeholder="请输入素材名称" className={`${inputCls} w-52 shrink-0 font-medium ${it.name.trim() ? 'border-line-2 hover:border-fg-3/50' : 'border-danger'}`} />
        <input aria-label="素材描述" value={it.desc} maxLength={200} onChange={(e) => onChange({ desc: e.target.value })} placeholder="添加素材描述，便于检索与复用" className={`${inputCls} flex-1 border-line-2 hover:border-fg-3/50`} />
        <div role="radiogroup" aria-label={it.media === 'video' ? '口播' : '音频类型'} className="flex w-[152px] shrink-0 items-center gap-4">
          {it.media === 'video' &&
            ([true, false] as const).map((v) => <Check key={String(v)} radio label={v ? '有口播' : '无口播'} on={it.speech === v} onChange={() => onChange({ speech: v })} />)}
          {it.media === 'audio' &&
            (['audio', 'voice'] as const).map((v) => <Check key={v} radio label={v === 'audio' ? '音频' : '音色'} on={it.audioAs === v} onChange={() => onChange({ audioAs: v })} />)}
        </div>
        <div className="flex w-16 shrink-0 justify-end">
          {fail ? (
            <button onClick={onRetry} className="flex h-7 items-center gap-1 rounded-xs px-1.5 text-[12.5px] font-medium text-danger transition-colors hover:bg-danger/15">
              <RotateCcw size={14} />
              重试
            </button>
          ) : (
            <span className={`num text-[12.5px] ${done ? 'text-fg-3' : 'text-accent'}`}>{done ? fmtSize(it.size) : `${Math.floor(it.progress)}%`}</span>
          )}
        </div>
        <button onClick={onRemove} aria-label="删除" title="删除" className="grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-danger/15 hover:text-danger">
          <WxDelete size={16} />
        </button>
      </div>
      <div className="relative mr-2.5 mb-2.5 ml-[70px] border-t border-line pt-2">
        <DraftTagField inline value={it.tags} onChange={(tags) => onChange({ tags })} onOpenDrawer={onTag} />
      </div>
      {it.media === 'audio' && (
        <div className="relative">
          <VoiceClassify open={it.audioAs === 'voice'} value={it.voiceTags} onChange={(voiceTags) => onChange({ voiceTags })} />
        </div>
      )}
    </li>
  )
}

/** 不符合要求的文件：--danger 警告条；查看详情为向下展开的悬浮层，不占用列表空间 */
function RejectBar({ list, onClear }: { list: Reject[]; onClear: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  // 点击悬浮层以外区域收起
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [open])
  return (
    <div ref={ref} className="anim-fade-up sticky top-0 z-20 shrink-0">
      <div role="alert" className="flex h-9 items-center gap-2 rounded-md bg-danger pr-1.5 pl-3 text-[13px] text-white">
        <TriangleAlert size={16} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">有 {list.length} 条素材不符合要求，未加入上传列表</span>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-7 shrink-0 items-center gap-1 rounded-xs px-2 font-medium transition-colors hover:bg-white/15">
          {open ? '收起详情' : '查看详情'}
          <ChevronDown size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
        <button onClick={onClear} aria-label="关闭提示" className="grid size-7 shrink-0 place-items-center rounded-xs transition-colors hover:bg-white/15">
          <X size={14} />
        </button>
      </div>
      {open && (
        <div className="anim-fade-up absolute top-full right-0 left-0 mt-1.5 overflow-hidden rounded-md border border-line bg-surface-3 shadow-[var(--shadow-4)]">
          <div className="flex items-center justify-between border-b border-line px-3 py-2 text-[12px] text-fg-3">
            <span>不符合要求的素材</span>
            <span className="num">{list.length} 条</span>
          </div>
          <ul className="scroll-hover max-h-64 overflow-y-auto py-1">
            {list.map((r) => (
              <li key={r.id} className="flex items-center gap-4 px-3 py-1.5 text-[12.5px]">
                <span className="min-w-0 flex-1 truncate text-fg">{r.name}</span>
                <span className="shrink-0 text-danger">{r.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/* ================= 上传素材弹窗 ================= */
export function UploadMaterialModal({ open, parent, place, onClose, onDone }: { open: boolean; parent: string | null; place: string; onClose: () => void; onDone?: (added: Asset[]) => void }) {
  const [items, setItems] = useState<Item[]>([])
  const [rejects, setRejects] = useState<Reject[]>([])
  const [over, setOver] = useState(false)
  const [taggingId, setTaggingId] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const live = useRef(items)
  live.current = items
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // 每次打开都是新的上传会话
  useEffect(() => {
    if (!open) return
    setItems([])
    setRejects([])
    setOver(false)
    setTaggingId(null)
  }, [open])

  // 模拟上传：统一节拍推进所有上传中的素材，文件越大越慢
  const uploading = items.some((x) => x.status === 'up')
  useEffect(() => {
    if (!uploading) return
    const t = setInterval(() => {
      setItems((list) =>
        list.map((x) => {
          if (x.status !== 'up') return x
          const p = x.progress + (5 + Math.random() * 12) * Math.min(1.6, Math.max(0.3, (8 * MB) / x.size))
          if (x.failAt !== undefined && p >= x.failAt) return { ...x, progress: x.failAt, status: 'fail' }
          if (p >= 100 && x.meta) return { ...x, progress: 100, status: 'done' }
          return { ...x, progress: Math.min(p, 99) }
        }),
      )
    }, 180)
    return () => clearInterval(t)
  }, [uploading])

  const add = (files: File[]) => {
    if (!files.length) return
    const taken = new Set(live.current.map((x) => x.key))
    const next: Item[] = []
    const bad: Reject[] = []
    for (const f of files) {
      const r = check(f, taken)
      if ('reason' in r) {
        bad.push({ id: seq++, name: f.name, reason: r.reason })
        continue
      }
      taken.add(keyOf(f))
      next.push({ id: seq++, key: keyOf(f), media: r.kind, size: f.size, name: f.name.replace(/\.[^.]+$/, '').slice(0, 40), desc: '', speech: true, audioAs: 'audio', voiceTags: {}, tags: [], progress: 0, status: 'up', failAt: Math.random() < 0.12 ? 20 + Math.random() * 60 : undefined })
      // 读取尺寸 / 时长 / 缩略图等元数据（与上传进度并行）
      const id = next[next.length - 1].id
      // 部分系统拖入的文件缺少 MIME：按识别出的类型补齐后再读取
      const typed = f.type ? f : new File([f], f.name, { type: `${r.kind}/${extOf(f.name)}`, lastModified: f.lastModified })
      readMaterial(typed).then((meta) => {
        if (!meta) return patch(id, { status: 'fail', failAt: undefined })
        if (!live.current.some((x) => x.id === id)) return urlsOf(meta).forEach(URL.revokeObjectURL)
        setItems((list) => list.map((x) => (x.id === id ? { ...x, meta } : x)))
      })
    }
    if (next.length) setItems((list) => [...list, ...next])
    if (bad.length) setRejects((list) => [...bad, ...list])
  }

  const patch = (id: number, p: Partial<Item>) => setItems((list) => list.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const remove = (id: number) => {
    urlsOf(live.current.find((x) => x.id === id)?.meta).forEach(URL.revokeObjectURL)
    setItems((list) => list.filter((x) => x.id !== id))
  }
  // 保持引用稳定：Modal 会在 onClose 变化时重新聚焦面板，进度刷新时不能打断输入
  const close = useCallback(() => {
    live.current.forEach((x) => urlsOf(x.meta).forEach(URL.revokeObjectURL))
    closeRef.current()
  }, [])

  const done = items.filter((x) => x.status === 'done')
  const failed = items.filter((x) => x.status === 'fail').length
  const unnamed = done.some((x) => !x.name.trim())
  // 音色分类未选完的音色：不可完成上传
  const untagged = done.filter(needsTags).length
  const finish = () => {
    if (unnamed || untagged) return
    const added = addAssets(
      done.map(({ meta, media, size, name, desc, speech, audioAs, voiceTags, tags }) => ({
        ...meta!,
        root: 'material' as const,
        parent,
        size,
        name: name.trim(),
        desc: desc.trim() || undefined,
        tags: tags.length ? tags : undefined,
        ...(media === 'video' ? { speech } : {}),
        ...(media === 'audio' ? { kind: audioAs } : {}),
        // 音色分类写入素材，供音色筛选使用；风格副标题取性别
        ...(media === 'audio' && audioAs === 'voice' ? voiceTagFields(voiceTags) : {}),
      })),
    )
    // 未入库的失败 / 上传中素材释放本地地址
    items.filter((x) => x.status !== 'done').forEach((x) => urlsOf(x.meta).forEach(URL.revokeObjectURL))
    onDone?.(added)
    toast.success(`已上传 ${added.length} 个素材`)
    onClose()
  }

  // 仅响应外部文件拖入（忽略页面内卡片拖拽）
  const isFiles = (e: DragEvent) => e.dataTransfer.types.includes('Files')
  const drag = {
    onDragOver: (e: DragEvent) => {
      if (!isFiles(e)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      setOver(true)
    },
    onDragLeave: (e: DragEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false),
    onDrop: (e: DragEvent) => {
      if (!isFiles(e)) return
      e.preventDefault()
      setOver(false)
      add([...e.dataTransfer.files])
    },
  }
  const pick = () => input.current?.click()
  const empty = items.length === 0
  // 有音色素材时（含分类区）弹窗内容区随卡片增高，底部按钮相应下移；超出视口后内容区滚动
  const grow = items.some((x) => x.media === 'audio' && x.audioAs === 'voice')
  const taggingItem = items.find((x) => x.id === taggingId) ?? null

  return (
    <>
    <Modal open={open} onClose={close} size="xl" label="上传素材">
      <div className="relative flex min-h-0 flex-1 flex-col" {...drag}>
        <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => (add([...(e.target.files ?? [])]), (e.target.value = ''))} />
        <TitleHead title="上传素材" right={<span className="max-w-[50%] truncate text-[12px] text-fg-3">上传至：{place}</span>} />
        <ModalBody className="flex flex-col gap-3" style={grow ? { minHeight: 520, flex: '0 1 auto' } : { height: 520, flex: '0 1 auto' }}>
          {rejects.length > 0 && <RejectBar list={rejects} onClear={() => setRejects([])} />}
          {empty ? (
            <button
              type="button"
              onClick={pick}
              className={`flex min-h-0 flex-1 flex-col items-center justify-center gap-5 rounded-md border border-dashed px-6 text-center transition-all duration-200 outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/20 ${over ? 'border-accent bg-accent-soft' : 'border-fg-3/40 bg-surface-2 hover:border-accent/70 hover:bg-surface-3/60'}`}
            >
              <span className={`grid size-14 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
                <CloudUpload size={26} />
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-fg">{over ? '松开即可上传' : <>拖拽素材到此处，或 <span className="text-accent">点击上传</span></>}</span>
                <span className="mt-1.5 block text-[12.5px] text-fg-3">支持批量上传，视频、图片、音频可同时选择</span>
              </span>
              <span className="flex flex-wrap justify-center gap-2">
                {ORDER.map((k) => {
                  const I = RULES[k].icon
                  return (
                    <span key={k} className="flex items-center gap-1.5 rounded-full bg-surface-3/70 px-3 py-1 text-[12px] text-fg-2">
                      <I size={14} className="text-fg-3" />
                      {RULES[k].label}
                      <span className="text-fg-3">
                        {extList(k)} · ≤ {fmtSize(RULES[k].max)}
                      </span>
                    </span>
                  )
                })}
              </span>
            </button>
          ) : (
            <ul className="flex flex-col gap-2">
              {items.map((it) => (
                <Row key={it.id} it={it} onChange={(p) => patch(it.id, p)} onTag={() => setTaggingId(it.id)} onRetry={() => patch(it.id, { status: 'up', progress: 0, failAt: undefined })} onRemove={() => remove(it.id)} />
              ))}
            </ul>
          )}
        </ModalBody>
        <ModalFoot
          note={
            !empty && (
              <div className="flex items-center gap-3">
                <Btn v="secondary" onClick={pick}>
                  <Plus size={16} />
                  继续添加
                </Btn>
                <span>
                  已完成 {done.length} / {items.length}
                  {failed > 0 && <span className="text-danger"> · {failed} 个上传失败</span>}
                  {unnamed && <span className="text-danger"> · 请填写素材名称</span>}
                  {untagged > 0 && <span className="text-danger"> · {untagged} 个音色未完成分类（性别 / 语种 / 年龄段均为必选）</span>}
                </span>
              </div>
            )
          }
        >
          <Btn v="ghost" onClick={close}>
            取消
          </Btn>
          <Btn disabled={!done.length || uploading || unnamed || untagged > 0} onClick={finish}>
            {uploading ? '上传中…' : done.length ? `完成（${done.length}）` : '完成'}
          </Btn>
        </ModalFoot>
        {/* 已有列表时继续拖入：整窗高亮提示 */}
        {over && !empty && (
          <div className="pointer-events-none absolute inset-2 z-10 grid place-items-center rounded-lg border-2 border-dashed border-accent bg-surface/85 backdrop-blur-sm">
            <span className="flex items-center gap-2 text-[14px] font-semibold text-accent">
              <CloudUpload size={20} />
              松开即可继续添加素材
            </span>
          </div>
        )}
      </div>
    </Modal>
    <AssetTagDrawer
      open={!!taggingItem}
      value={taggingItem?.tags ?? []}
      onChange={(tags) => taggingItem && patch(taggingItem.id, { tags })}
      title={taggingItem?.name.trim() || '上传素材'}
      onClose={() => setTaggingId(null)}
    />
    </>
  )
}
