import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionMenu, AtSign, Btn, ConfirmModal, Focus, Image as ImageIcon, Lightbulb, Link, Loader2, MessageSquare, Mic, Music, Package, Pencil, Plus, ScrollArea, ScrollText, Shapes, Sparkles, Tag, Trash2, UploadIcon, User, WxDigitalHuman, WxMaterialLibrary, WxProductLibrary, X, toast, type CardAction } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { AI_IMAGE_COST } from '@/pages/assets/AiImageModal'
import CreateHumanModal from '@/pages/assets/CreateHumanModal'
import { readMaterial } from '@/pages/assets/Modals'
import { FLOAT_SPACE, FloatBar } from '../element/Chrome'
import { GEN_COVERS, oid } from '../element/workshopData'
import { AiBindModal, AssetFormModal, DigitalHumanEditModal, ProductPhotoModal } from './AssetModals'
import { ASSET_TYPES, SLOT, SLOT_MAX, TYPE_CHIP, TYPE_NAME, TYPE_TEXT, TYPE_TONE, fullText, mentions, recognize, renameMention, textOf, tokenize, type AssetType, type BindAsset, type Binding, type FrameText } from './assets'
import { STEP, cnNum, fmtSec, frameNo, type Frame } from './data'
import type { Brief } from './SelectScript'

const TYPE_ICON: Record<AssetType, typeof User> = { product: Package, scene: ImageIcon, prop: Shapes, human: User, narration: Mic, anchor: Focus, audio: Music }
const aiPhoto = (i: number) => `https://images.unsplash.com/${GEN_COVERS[i % GEN_COVERS.length]}?auto=format&fit=crop&w=400&h=400&q=70`

/* ================= 文案 <-> 可编辑 HTML ================= */

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
/** @资产 胶囊（不可编辑）：data-text 为对应原文，取回文本时还原；未绑定的 @ 关联以虚线描边区分 */
const chipHtml = (a: BindAsset, text = `@${a.name}`) => {
  const b = a.bind
  const img = b?.thumb && !b.generating ? `<img src="${esc(b.thumb)}" alt="" class="size-3.5 shrink-0 rounded-full object-cover" />` : ''
  const tip = b ? (b.generating ? `${TYPE_NAME[a.type]}「${a.name}」AI 生成中` : `${TYPE_NAME[a.type]}「${a.name}」已绑定：${b.name}，点击更换`) : `${TYPE_NAME[a.type]}「${a.name}」未绑定，点击绑定元素`
  return `<span contenteditable="false" data-asset="${esc(a.id)}" data-text="${esc(text)}" title="${esc(tip)}" class="mx-0.5 inline-flex h-5 cursor-pointer items-center gap-1 rounded-full border px-1.5 align-middle text-[12px] leading-none font-medium transition-opacity duration-150 hover:opacity-80 ${b ? '' : 'border-dashed'} ${TYPE_CHIP[a.type]}">${img}@${esc(a.name)}</span>`
}
/** 系统识别词：未绑定时以类型主题色高亮，绑定后替换为 @资产 胶囊；@ 关联始终显示为胶囊 */
const toHtml = (text: string, assets: BindAsset[]) =>
  tokenize(text, assets)
    .map((p) => (!p.asset ? esc(p.text) : p.mention || p.asset.bind ? chipHtml(p.asset, p.text) : `<span class="font-medium ${TYPE_TEXT[p.asset.type]}">${esc(p.text)}</span>`))
    .join('')
function toText(n: Node): string {
  let s = ''
  n.childNodes.forEach((c) => {
    if (c.nodeType === Node.TEXT_NODE) s += c.textContent
    else if (c instanceof HTMLElement) s += c.dataset.text ?? (c.tagName === 'BR' ? '' : toText(c))
  })
  return s
}
const byType = (a: BindAsset, b: BindAsset) => ASSET_TYPES.indexOf(a.type) - ASSET_TYPES.indexOf(b.type)

/* ================= 可 @ 关联资产的行内文案 ================= */

function MentionText({ value, assets, label, placeholder, onChange, onOpen }: { value: string; assets: BindAsset[]; label: string; placeholder: string; onChange: (v: string) => void; onOpen: (id: string, rect: DOMRect) => void }) {
  const el = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState(false)
  const anchor = useRef<{ node: Text; at: number } | null>(null)
  const [pop, setPop] = useState<{ x: number; y: number; q: string } | null>(null)
  const [hi, setHi] = useState(0)
  const sig = useMemo(() => JSON.stringify(assets.map((a) => [a.id, a.type, a.name, a.words, a.bind?.thumb, a.bind?.name, a.bind?.generating])), [assets])
  useLayoutEffect(() => {
    if (el.current && !focused) el.current.innerHTML = toHtml(value, assets)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, sig, focused])

  const q = pop?.q.trim().toLowerCase() ?? ''
  const list = pop ? [...assets].sort(byType).filter((a) => !q || a.name.toLowerCase().includes(q) || TYPE_NAME[a.type].includes(q)) : []
  const close = () => ((anchor.current = null), setPop(null))
  const emit = () => el.current && onChange(toText(el.current))
  // 光标前一个字符为 @ 时打开选择器；继续输入的文字作为搜索词
  const track = () => {
    const s = window.getSelection()
    const n = s?.anchorNode
    if (!s || !n || n.nodeType !== Node.TEXT_NODE || !s.isCollapsed) return close()
    const off = s.anchorOffset
    const a = anchor.current
    if (a && a.node === n && off > a.at && !/\s/.test(n.textContent!.slice(a.at + 1, off))) return setPop((p) => p && { ...p, q: n.textContent!.slice(a.at + 1, off) })
    if (n.textContent![off - 1] === '@') {
      const r = s.getRangeAt(0).getBoundingClientRect()
      anchor.current = { node: n as Text, at: off - 1 }
      setHi(0)
      return setPop({ x: r.left, y: r.bottom + 6, q: '' })
    }
    close()
  }
  const pick = (m: BindAsset) => {
    const a = anchor.current
    const s = window.getSelection()
    if (!a || !s) return close()
    const range = document.createRange()
    range.setStart(a.node, a.at)
    range.setEnd(a.node, s.anchorNode === a.node ? s.anchorOffset : a.at + 1)
    range.deleteContents()
    const t = document.createElement('template')
    t.innerHTML = chipHtml(m)
    const chip = t.content.firstChild!
    range.insertNode(chip)
    range.setStartAfter(chip)
    range.collapse(true)
    s.removeAllRanges()
    s.addRange(range)
    close()
    emit()
  }
  useEffect(() => {
    if (!pop) return
    const off = (e: Event) => !(e.target instanceof Node && document.querySelector('[data-asset-pop]')?.contains(e.target)) && close()
    window.addEventListener('scroll', off, true)
    window.addEventListener('resize', close)
    return () => (window.removeEventListener('scroll', off, true), window.removeEventListener('resize', close))
  }, [pop])

  return (
    <>
      <div
        ref={el}
        role="textbox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={!!pop}
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        data-placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => (setFocused(false), close(), emit())}
        onInput={() => (emit(), track())}
        onKeyUp={(e) => ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && track()}
        onPaste={(e) => (e.preventDefault(), document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' ')))}
        onMouseDown={(e) => {
          const c = (e.target as HTMLElement).closest<HTMLElement>('[data-asset]')
          if (c) (e.preventDefault(), e.stopPropagation(), onOpen(c.dataset.asset!, c.getBoundingClientRect()))
        }}
        onKeyDown={(e) => {
          if (pop && list.length) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') return (e.preventDefault(), setHi((i) => (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length))
            if (e.key === 'Enter' || e.key === 'Tab') return (e.preventDefault(), pick(list[Math.min(hi, list.length - 1)]))
          }
          if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), pop ? close() : el.current?.blur())
          if (e.key === 'Enter') (e.preventDefault(), el.current?.blur())
        }}
        className="-mx-2 min-h-8 rounded-sm px-2 py-1 text-[13px] leading-6 break-words whitespace-pre-wrap text-fg outline-none transition-colors duration-150 empty:before:text-fg-3 empty:before:content-[attr(data-placeholder)] hover:bg-surface-3 focus:bg-surface-3 focus:ring-2 focus:ring-accent/30"
      />
      {pop &&
        createPortal(
          <div data-asset-pop role="listbox" aria-label="关联资产" className="anim-fade-up fixed z-[60] w-64 overflow-hidden rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]" style={{ left: Math.min(pop.x, window.innerWidth - 272), top: Math.min(pop.y, window.innerHeight - 320) }} onMouseDown={(e) => e.preventDefault()}>
            <div className="flex items-center gap-1.5 px-2 pt-1.5 pb-1 text-[12px] text-fg-3">
              <AtSign size={16} />
              <span className="truncate">{pop.q ? `搜索资产：${pop.q}` : '关联资产（输入文字搜索）'}</span>
            </div>
            {list.length ? (
              <div className="max-h-64 overflow-y-auto">
                {list.map((a, i) => {
                  const I = TYPE_ICON[a.type]
                  return (
                    <div key={a.id}>
                      {(i === 0 || list[i - 1].type !== a.type) && <div className="px-2 pt-2 pb-1 text-[11px] font-medium text-fg-3">{TYPE_NAME[a.type]}</div>}
                      <Btn v="ghost" s="sm" role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onClick={() => pick(a)} className={`w-full !justify-start gap-2 ${i === hi ? '!bg-surface-2' : ''}`}>
                        <I size={16} className={`shrink-0 ${TYPE_TEXT[a.type]}`} />
                        <span className="min-w-0 flex-1 truncate text-left">{a.name}</span>
                        <span className={`shrink-0 text-[11px] ${a.bind ? 'text-success' : 'text-fg-3'}`}>{a.bind ? '已绑定' : '未绑定'}</span>
                      </Btn>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="px-2 py-3 text-[12px] leading-relaxed text-fg-3">{assets.length ? '没有匹配的资产，可在右侧「手动新增资产」后再关联' : '暂无资产，请先在右侧「手动新增资产」'}</p>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

/* ================= 小部件 ================= */

function Thumb({ a, size = 'size-8' }: { a: BindAsset; size?: string }) {
  const I = TYPE_ICON[a.type]
  const b = a.bind
  if (b?.generating)
    return (
      <span className={`grid ${size} shrink-0 place-items-center rounded-sm bg-accent-soft text-accent`}>
        <Loader2 size={16} className="animate-spin" />
      </span>
    )
  if (b?.thumb) return a.type === 'human' ? <HumanThumb src={b.thumb} name={b.name} /> : <img src={b.thumb} alt="" className={`${size} shrink-0 rounded-sm object-cover`} />
  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-sm bg-surface-3 ${TYPE_TEXT[a.type]}`}>
      <I size={16} />
    </span>
  )
}

/** 数字人缩略图悬浮预览：用 portal 避免被资产表格的滚动容器裁切 */
function HumanThumb({ src, name }: { src: string; name: string }) {
  const [preview, setPreview] = useState<{ left: number; top: number } | null>(null)
  const open = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const width = 384
    const left = r.left > width + 24 ? r.left - width - 12 : r.right + 12
    setPreview({ left: Math.max(12, Math.min(left, window.innerWidth - width - 12)), top: Math.max(12, Math.min(r.top - 84, window.innerHeight - 260)) })
  }
  return (
    <>
      <span
        role="img"
        aria-label={`${name}形象，悬浮查看大图`}
        tabIndex={0}
        onMouseEnter={(e) => open(e.currentTarget)}
        onMouseLeave={() => setPreview(null)}
        onFocus={(e) => open(e.currentTarget)}
        onBlur={() => setPreview(null)}
        className="group/human relative size-12 shrink-0 cursor-zoom-in overflow-hidden rounded-sm outline-none ring-1 ring-line transition-shadow focus-visible:shadow-[var(--shadow-focus)]"
      >
        <img src={src} alt="" className="size-full object-cover transition-transform duration-200 group-hover/human:scale-105" />
      </span>
      {preview &&
        createPortal(
          <div className="pointer-events-none fixed z-[70] w-96 overflow-hidden rounded-lg bg-surface-3 p-1.5 shadow-[var(--shadow-4)]" style={preview}>
            <img src={src} alt={`${name}形象大图`} className="max-h-64 w-full rounded-md object-contain" />
            <div className="truncate px-2 py-1.5 text-[12px] text-fg-2">{name}</div>
          </div>,
          document.body,
        )}
    </>
  )
}

function Quota({ icon: I, label, n, max }: { icon: typeof User; label: string; n: number; max: number }) {
  const full = n >= max
  return (
    <span title={n > max ? `已关联 ${n} 个，超出上限的 ${n - max} 个不参与生成` : `本幕已占用 ${Math.min(n, max)} 个${label}名额，上限 ${max} 个`}>
      <Tag tone={full ? 'warning' : 'neutral'}>
        <span className="inline-flex items-center gap-1">
          <I size={16} />
          <span className="num">
            {label} {Math.min(n, max)}/{max}
          </span>
        </span>
      </Tag>
    </span>
  )
}

/** 关联分镜编号：可视区约 3.5 个（露出半个提示还有更多），滚轮 / 拖拽横向滚动查看全部；拖拽后不触发点击定位 */
function FrameNos({ nos, onGo }: { nos: { id: string; no: number }[]; onGo: (id: string) => void }) {
  if (!nos.length) return <span className="text-[12px] text-fg-3">未关联</span>
  return (
    <div title={`关联分镜：${nos.map((n) => String(n.no).padStart(2, '0')).join(', ')}`}>
      <ScrollArea axis="x" className="w-27.5">
        <span className="flex w-max items-center gap-1">
          {nos.map((n) => (
            <Btn key={n.id} v="ghost" s="sm" aria-label={`定位到${frameNo(n.no - 1)}`} onClick={() => onGo(n.id)} className="num !h-6 !w-7 !min-w-7 shrink-0 !rounded-xs !bg-surface-3 !px-0 text-[12px] !text-fg-2 hover:!bg-accent-soft hover:!text-accent">
              {String(n.no).padStart(2, '0')}
            </Btn>
          ))}
        </span>
      </ScrollArea>
    </div>
  )
}

/* ================= 第四步 · 资产绑定 ================= */

/**
 * 左侧按幕 / 分镜展示画面剧情与台词（可编辑，输入 @ 关联资产），右侧为识别资产列表与绑定入口。
 * 系统识别资产只读（可绑定 / 更换），手动新增资产可编辑 / 删除；各幕已绑定的画面类资产数通过 onUsage 传给画板与视频。
 */
export function AssetBinding({ hidden, brief, frames, onUsage, onPrev, onNext, extra }: { hidden: boolean; brief: Brief; frames: Frame[]; onUsage: (perAct: number[]) => void; onPrev: () => void; onNext: () => void; /** 底部操作栏附加按钮（输出设置） */ extra?: ReactNode }) {
  const sys = useMemo(() => recognize(frames, brief.product?.name), [frames, brief.product?.name])
  const [manual, setManual] = useState<BindAsset[]>([])
  const [binds, setBinds] = useState<Record<string, Binding>>({})
  // 仅记录改动过的分镜文案；未改动的分镜跟随分镜清单
  const [edits, setEdits] = useState<Record<string, FrameText>>({})
  const [form, setForm] = useState<{ edit: BindAsset | null } | null>(null)
  const [editingHuman, setEditingHuman] = useState<BindAsset | null>(null)
  const [removing, setRemoving] = useState<BindAsset | null>(null)
  // 绑定：先弹出来源菜单（旁白直接打开素材库），选择后进入对应弹窗 / 本地上传
  const [menu, setMenu] = useState<{ asset: BindAsset; rect: DOMRect } | null>(null)
  const [via, setVia] = useState<{ asset: BindAsset; how: 'lib' | 'create' | 'photo' | 'ai' } | null>(null)
  const binding = via?.asset ?? null
  const trigger = useRef<HTMLElement | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const uploadFor = useRef<BindAsset | null>(null)
  const [flash, setFlash] = useState('')
  const rows = useRef<Record<string, HTMLLIElement | null>>({})
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))

  const assets = useMemo<BindAsset[]>(
    () =>
      [...sys, ...manual].map((a) => {
        const binding = binds[a.id]
        const bind = binding?.name === '夜 · 二次元主播' && binding.voice === '少年音' ? { ...binding, voice: undefined, voiceId: undefined, voiceFile: undefined } : binding
        return { ...a, bind }
      }),
    [sys, manual, binds],
  )
  const byId = (id: string) => assets.find((a) => a.id === id)
  const texts = useMemo(() => new Map(frames.map((f) => [f.id, fullText(f, textOf(f, edits))])), [frames, edits])
  const nosOf = (a: BindAsset) => frames.flatMap((f, i) => (mentions(texts.get(f.id) ?? '', a) ? [{ id: f.id, no: i + 1 }] : []))
  const acts = useMemo(() => {
    const m = new Map<number, Frame[]>()
    frames.forEach((f) => m.set(f.act, [...(m.get(f.act) ?? []), f]))
    return [...m.entries()].map(([act, list]) => ({ act, list }))
  }, [frames])
  // 各幕占用：已绑定（且非生成中）并在本幕文案中关联的资产
  const usage = useMemo(
    () =>
      acts.map(({ list }) => {
        const used = assets.filter((a) => a.bind && !a.bind.generating && list.some((f) => mentions(texts.get(f.id) ?? '', a)))
        return { image: used.filter((a) => SLOT[a.type] === 'image').length, audio: used.filter((a) => SLOT[a.type] === 'audio').length }
      }),
    [acts, assets, texts],
  )
  useEffect(() => onUsage(usage.map((u) => Math.min(u.image, SLOT_MAX.image))), [usage, onUsage])
  const bound = assets.filter((a) => a.bind && !a.bind.generating).length

  const setText = (f: Frame, patch: (t: FrameText) => FrameText) =>
    setEdits((e) => {
      const cur = textOf(f, e)
      const next = patch(cur)
      return next.plot === cur.plot && next.lines.every((l, i) => l === cur.lines[i]) ? e : { ...e, [f.id]: next }
    })
  const goFrame = (id: string) => {
    rows.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setFlash(id)
    later(1600, () => setFlash((x) => (x === id ? '' : x)))
  }
  const startBind = (a: BindAsset, el: HTMLElement | null, rect: DOMRect) => {
    if (a.bind?.generating) return toast.info(`「${a.name}」正在 AI 生成，完成后可更换`)
    if (a.type === 'narration') return (setMenu(null), setVia({ asset: a, how: 'lib' }))
    trigger.current = el
    // 延后一帧：避开菜单「点击外部关闭」对同一次按下的处理
    later(0, () => setMenu((m) => (m?.asset.id === a.id && m.rect.top === rect.top && m.rect.left === rect.left ? null : { asset: a, rect })))
  }
  const open = (id: string, rect: DOMRect) => {
    const a = byId(id)
    if (a) startBind(a, null, rect)
  }
  const upload = (a: BindAsset) => {
    const el = file.current
    if (!el) return
    uploadFor.current = a
    el.accept = SLOT[a.type] === 'audio' ? 'audio/*' : 'image/*'
    el.click()
  }
  const onFile = async (f?: File) => {
    const a = uploadFor.current
    if (!f || !a) return
    const audio = SLOT[a.type] === 'audio'
    if (!f.type.startsWith(audio ? 'audio/' : 'image/')) return toast.warning(audio ? '请上传 MP3、WAV 等音频文件' : '请上传 JPG、PNG、WEBP 等图片文件')
    const m = await readMaterial(f)
    if (m) bind(a, { name: m.name, thumb: audio ? undefined : m.src, src: m.file ?? m.src, from: 'upload' })
  }
  const actionsOf = (a: BindAsset): CardAction[] => {
    const lib = { label: a.type === 'human' ? '数字人库选择' : '素材库选择', icon: a.type === 'human' ? <WxDigitalHuman size={16} /> : <WxMaterialLibrary size={16} />, onSelect: () => setVia({ asset: a, how: 'lib' }) }
    const local = { label: '本地上传', icon: <UploadIcon size={16} />, onSelect: () => upload(a) }
    const ai = { label: 'AI生图', icon: <Sparkles size={16} />, onSelect: () => setVia({ asset: a, how: 'ai' }) }
    if (a.type === 'human') return [lib, { label: '创建数字人', icon: <Plus size={16} />, onSelect: () => setVia({ asset: a, how: 'create' }) }]
    if (a.type === 'product') return [{ label: '选择商品图片', icon: <WxProductLibrary size={16} />, onSelect: () => setVia({ asset: a, how: 'photo' }) }, local]
    if (a.type === 'audio') return [lib, local]
    return [lib, local, ai]
  }

  const bind = (a: BindAsset, b: Binding) => {
    setBinds((m) => ({ ...m, [a.id]: b }))
    setVia(null)
    toast.success(`「${a.name}」已绑定 ${b.name}`)
  }
  const unbind = (a: BindAsset) => {
    setBinds(({ [a.id]: _, ...rest }) => rest)
    toast.info(`已解除「${a.name}」的绑定`)
  }
  const generate = (a: BindAsset, name: string) => {
    const b: Binding = { name, from: 'ai', generating: true }
    setBinds((m) => ({ ...m, [a.id]: b }))
    setVia(null)
    toast.info(`已扣除 ${AI_IMAGE_COST} 影豆，正在生成「${name}」`)
    later(3600, () => {
      const photo = aiPhoto(assets.indexOf(a) + name.length)
      setBinds((m) => (m[a.id] === b ? { ...m, [a.id]: { ...b, generating: false, thumb: photo, src: photo } } : m))
      toast.success(`「${name}」生成完成，已绑定到「${a.name}」`)
    })
  }
  const taken = (n: string) => assets.some((a) => a.id !== form?.edit?.id && (a.name === n || a.words.includes(n)))
  const submit = (type: AssetType, name: string) => {
    const e = form?.edit
    if (!e) {
      setManual((l) => [...l, { id: oid('as'), type, name, sys: false, words: [] }])
      toast.success(`已新增资产「${name}」，在左侧文案中输入 @ 即可关联`)
    } else {
      if (name !== e.name) setEdits((x) => renameMention(x, frames, e.name, name))
      if (type !== e.type) setBinds(({ [e.id]: _, ...rest }) => rest)
      setManual((l) => l.map((m) => (m.id === e.id ? { ...m, type, name } : m)))
      toast.success('资产已更新')
    }
    setForm(null)
  }
  const remove = (a: BindAsset) => {
    setEdits((x) => renameMention(x, frames, a.name, null))
    setManual((l) => l.filter((m) => m.id !== a.id))
    setBinds(({ [a.id]: _, ...rest }) => rest)
    setRemoving(null)
    toast.success(`已删除资产「${a.name}」，文案中的关联已转为普通文字`)
  }
  const hint = binding ? textOf(frames.find((f) => mentions(texts.get(f.id) ?? '', binding)) ?? frames[0], edits).plot.replace(/@/g, '').slice(0, 300) : ''
  const pickerOpen = (how: 'lib' | 'create' | 'photo', ...types: AssetType[]) => via?.how === how && types.includes(via.asset.type)
  const product = brief.product

  return (
    <div hidden={hidden} className="ew-fade-in relative flex-col [&:not([hidden])]:flex" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="flex min-h-0 flex-1 gap-4">
        {/* 左侧：脚本与分镜 */}
        <main aria-label="脚本与分镜" className="min-w-0 flex-[2] overflow-y-auto pr-1" style={{ paddingBottom: FLOAT_SPACE }}>
          <p className="mb-4 flex items-start gap-2 rounded-md bg-accent-soft px-3 py-2.5 text-[12px] leading-relaxed text-fg-2">
            <Lightbulb size={16} className="mt-px shrink-0 text-accent" />
            在下方文案中输入 @ 可关联资产，资产绑定元素后，对应文案自动替换为@资产卡片。
          </p>
          <div className="flex flex-col gap-4">
            {acts.map(({ act, list }, ai) => (
              <section key={act} aria-label={`第${cnNum(act + 1)}幕`} className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
                <header className="mb-4 flex items-center gap-3">
                  <h3 className="text-[16px] font-semibold text-fg">第{cnNum(act + 1)}幕</h3>
                  <span className="num text-[12px] text-fg-3">
                    {fmtSec(list[0].start)} - {fmtSec(list[list.length - 1].end)}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <Quota icon={ImageIcon} label="图片" n={usage[ai].image} max={SLOT_MAX.image} />
                    <Quota icon={Music} label="音频" n={usage[ai].audio} max={SLOT_MAX.audio} />
                  </span>
                </header>
                <ol className="flex flex-col gap-5">
                  {list.map((f) => {
                    const i = frames.indexOf(f)
                    const t = textOf(f, edits)
                    return (
                      <li key={f.id} ref={(n) => void (rows.current[f.id] = n)} className={`-m-2 rounded-md p-2 transition-shadow duration-300 ${flash === f.id ? 'ring-2 ring-accent/40' : ''}`}>
                        <div className="mb-2 flex items-center gap-2">
                          <span className="num inline-flex h-6 items-center rounded-xs bg-accent-soft px-2 text-[12px] font-semibold text-accent">{frameNo(i)}</span>
                          <span className="num text-[12px] text-fg-3">
                            {fmtSec(f.start)} - {fmtSec(f.end)}
                          </span>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="rounded-md bg-surface-2 px-3 py-2.5">
                            <div className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-fg-3">
                              <ScrollText size={16} />
                              画面剧情
                            </div>
                            <MentionText value={t.plot} assets={assets} label={`${frameNo(i)}画面剧情`} placeholder="输入画面剧情，输入 @ 关联资产" onOpen={open} onChange={(v) => setText(f, (x) => ({ ...x, plot: v }))} />
                          </div>
                          {f.lines.length > 0 && (
                            <div className="rounded-md bg-surface-2 px-3 py-2.5">
                              <div className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-fg-3">
                                <MessageSquare size={16} />
                                台词
                              </div>
                              <div className="flex flex-col gap-2">
                                {f.lines.map((l, k) => {
                                  const who = assets.find((a) => a.sys && a.words.includes(l.who))
                                  return (
                                    <div key={k}>
                                      <div className="flex min-w-0 items-center gap-2 text-[12px]">
                                        <span className="num text-fg-3">台词{String(k + 1).padStart(2, '0')}</span>
                                        {who?.bind ? (
                                          <Btn v="ghost" s="sm" title={`${TYPE_NAME[who.type]}「${who.name}」已绑定：${who.bind.name}，点击更换`} onClick={(e) => startBind(who, e.currentTarget, e.currentTarget.getBoundingClientRect())} className={`!h-5 gap-1 !rounded-full border !px-1.5 text-[12px] ${TYPE_CHIP[who.type]}`}>
                                            {who.bind.thumb && !who.bind.generating && <img src={who.bind.thumb} alt="" className="size-3.5 rounded-full object-cover" />}@{who.name}
                                          </Btn>
                                        ) : (
                                          <span className={`font-medium ${who ? TYPE_TEXT[who.type] : 'text-fg'}`}>{l.who}</span>
                                        )}
                                        <span className="min-w-0 truncate text-fg-3" title={l.tone}>
                                          {l.tone}
                                        </span>
                                      </div>
                                      <MentionText value={t.lines[k] ?? ''} assets={assets} label={`${frameNo(i)}台词${k + 1}`} placeholder="输入台词，输入 @ 关联资产" onOpen={open} onChange={(v) => setText(f, (x) => ({ ...x, lines: x.lines.map((s, j) => (j === k ? v : s)) }))} />
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>
            ))}
          </div>
        </main>

        {/* 右侧：资产列表 */}
        <aside aria-label="资产列表" className="flex min-w-0 flex-[3] flex-col" style={{ paddingBottom: FLOAT_SPACE }}>
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
            <header className="flex shrink-0 items-center justify-between gap-3 px-5 py-4">
              <span className="text-[14px] font-semibold text-fg" aria-live="polite">
                已绑定 <span className="num text-accent">{bound}</span>
                <span className="num text-fg-3">/{assets.length}</span> 资产
              </span>
              <Btn s="sm" onClick={() => setForm({ edit: null })}>
                <Plus size={16} />
                手动新增资产
              </Btn>
            </header>
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full min-w-176 table-fixed border-collapse text-[13px]">
                {/* 固定列宽：按各列最宽状态预留（关联分镜 3 个编号 + 更多；操作列为已绑定的手动资产：解绑 / 更换 / 编辑 / 删除），资产名称占剩余宽度 */}
                <colgroup>
                  <col />
                  <col className="w-20" />
                  <col className="w-36" />
                  <col className="w-38" />
                  <col className="w-53" />
                </colgroup>
                <thead>
                  <tr>
                    {['资产名称', '类型', '关联分镜', '绑定元素', '操作'].map((h, i) => (
                      <th key={h} scope="col" className={`sticky top-0 z-[1] h-9 bg-surface-2 px-3 text-[12px] font-medium whitespace-nowrap text-fg-3 ${i === 0 ? 'pl-5 text-left' : i === 4 ? 'pr-5 text-right' : 'text-left'}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => {
                    const td = 'border-t border-line px-3 py-3 align-middle whitespace-nowrap transition-colors duration-150 group-hover/r:bg-surface-2'
                    return (
                      <tr key={a.id} className="group/r">
                        <td className={`${td} pl-5`}>
                          <div className="truncate font-medium text-fg" title={a.name}>
                            {a.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-fg-3">{a.sys ? '系统识别' : '手动新增'}</div>
                        </td>
                        <td className={td}>
                          <Tag tone={TYPE_TONE[a.type]}>{TYPE_NAME[a.type]}</Tag>
                        </td>
                        <td className={td}>
                          <FrameNos nos={nosOf(a)} onGo={goFrame} />
                        </td>
                        <td className={td}>
                          {a.bind ? (
                            <span className="flex min-w-0 items-center gap-2">
                              <Thumb a={a} />
                              <span className="min-w-0">
                                <span className="block truncate text-[12px] text-fg" title={a.bind.name}>
                                  {a.bind.generating ? '生成中' : a.bind.name}
                                </span>
                                {a.type === 'human' && !a.bind.generating && (
                                  <span className={`mt-0.5 flex items-center gap-1.5 text-[11px] ${a.bind.voice ? 'text-success' : 'text-danger'}`}>
                                    <span className={`size-1.5 shrink-0 rounded-full ${a.bind.voice ? 'bg-success' : 'bg-danger'}`} />
                                    <span className="truncate">{a.bind.voice ?? '未绑定音色'}</span>
                                  </span>
                                )}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[12px] text-fg-3">未绑定</span>
                          )}
                        </td>
                        <td className={`${td} pr-5`}>
                          <div className="flex items-center justify-end gap-1">
                            {a.bind && !a.bind.generating && (
                              <Btn v="ghost" s="sm" aria-label={`解除「${a.name}」的绑定`} title="解除绑定" onClick={() => unbind(a)} className="!w-8 !px-0 !text-fg-3 hover:!text-fg">
                                <X size={16} />
                              </Btn>
                            )}
                            <Btn v={a.bind ? 'ghost' : 'secondary'} s="sm" disabled={a.bind?.generating} aria-label={`${a.bind ? '更换' : '绑定'}「${a.name}」`} aria-haspopup={a.type === 'narration' ? 'dialog' : 'menu'} aria-expanded={menu?.asset.id === a.id} onClick={(e) => startBind(a, e.currentTarget, e.currentTarget.getBoundingClientRect())} className="gap-1">
                              <Link size={16} />
                              {a.bind ? '更换' : '绑定'}
                            </Btn>
                            {a.type === 'human' && a.bind && !a.bind.generating && (
                              <Btn v="ghost" s="sm" aria-label={`编辑数字人「${a.bind.name}」`} title="编辑数字人" onClick={() => setEditingHuman(a)} className="!w-8 !px-0 !text-fg-3 hover:!text-fg">
                                <Pencil size={16} />
                              </Btn>
                            )}
                            {!a.sys && (
                              <>
                                <Btn v="ghost" s="sm" aria-label={`编辑「${a.name}」`} title="编辑" onClick={() => setForm({ edit: a })} className="!w-8 !px-0 !text-fg-3 hover:!text-fg">
                                  <Pencil size={16} />
                                </Btn>
                                <Btn v="ghost" s="sm" aria-label={`删除「${a.name}」`} title="删除" onClick={() => setRemoving(a)} className="!w-8 !px-0 !text-fg-3 hover:!bg-danger/15 hover:!text-danger">
                                  <Trash2 size={16} />
                                </Btn>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!assets.length && <p className="px-5 py-10 text-center text-[13px] text-fg-3">暂未识别到资产，可点击「手动新增资产」添加</p>}
            </div>
          </section>
        </aside>
      </div>

      <FloatBar overlay step={STEP.assets} hint={`已绑定 ${bound}/${assets.length} 个资产，未绑定的资产将由 AI 自动生成`} onPrev={onPrev} onNext={onNext} extra={extra} />

      <AssetFormModal open={!!form} edit={form?.edit ?? null} taken={taken} onClose={() => setForm(null)} onSubmit={submit} />
      <DigitalHumanEditModal
        asset={editingHuman}
        onClose={() => setEditingHuman(null)}
        onSave={(next) => {
          if (!editingHuman) return
          setBinds((all) => ({ ...all, [editingHuman.id]: next }))
          setEditingHuman(null)
          toast.success(`已保存数字人「${next.name}」`)
        }}
      />
      <ConfirmModal open={!!removing} title="删除资产" desc={removing ? `删除后，文案中的「@${removing.name}」将转为普通文字，且不可恢复。` : ''} confirm="删除" onClose={() => setRemoving(null)} onConfirm={() => void (removing && remove(removing))} />
      {menu && <ActionMenu anchor={{ kind: 'below', rect: menu.rect }} title={menu.asset.name} actions={actionsOf(menu.asset)} keep={trigger} onClose={() => setMenu(null)} />}
      <input ref={file} type="file" hidden aria-hidden tabIndex={-1} onChange={(e) => (onFile(e.target.files?.[0]), (e.target.value = ''))} />
      <MaterialPickerModal
        open={pickerOpen('lib', 'human')}
        kind="human"
        root="human"
        title={binding ? `绑定数字人 · ${binding.name}` : '绑定数字人'}
        onClose={() => setVia(null)}
        onPick={(l) => {
          const h = l[0]
          if (binding && h) bind(binding, { name: h.name, thumb: h.src, src: h.src, from: 'human', desc: h.desc, gender: h.persona?.gender, age: h.persona?.age, look: h.persona?.look, voice: h.persona?.voice ?? h.style })
        }}
      />
      <CreateHumanModal
        open={pickerOpen('create', 'human')}
        mode="text"
        context="创建完成后将直接绑定到该资产"
        onClose={() => setVia(null)}
        onCreated={(h) => binding && bind(binding, { name: h.name, thumb: h.src, src: h.src, from: 'human', desc: h.desc, gender: h.persona?.gender, age: h.persona?.age, look: h.persona?.look, voice: h.persona?.voice ?? h.style })}
      />
      {product ? (
        <ProductPhotoModal open={pickerOpen('photo', 'product')} asset={binding} product={product} onClose={() => setVia(null)} onBind={(b) => binding && bind(binding, b)} />
      ) : (
        <MaterialPickerModal open={pickerOpen('photo', 'product')} kind="product" root="product" title={binding ? `选择商品图片 · ${binding.name}` : '选择商品图片'} onClose={() => setVia(null)} onPick={(l) => binding && l[0] && bind(binding, { name: l[0].name, thumb: l[0].src, src: l[0].src, from: 'product' })} />
      )}
      <MaterialPickerModal open={pickerOpen('lib', 'narration')} kind="voice" root="material" title={binding ? `选择旁白音色 · ${binding.name}` : '选择旁白音色'} onClose={() => setVia(null)} onPick={(l) => binding && l[0] && bind(binding, { name: l[0].name, from: 'voice' })} />
      <MaterialPickerModal open={pickerOpen('lib', 'scene', 'prop', 'anchor')} kind="image" root="material" title={binding ? `素材库选择 · ${binding.name}` : '素材库选择'} onClose={() => setVia(null)} onPick={(l) => binding && l[0] && bind(binding, { name: l[0].name, thumb: l[0].src, src: l[0].src, from: 'library' })} />
      <MaterialPickerModal open={pickerOpen('lib', 'audio')} kind="audio" root="material" title={binding ? `素材库选择 · ${binding.name}` : '素材库选择'} onClose={() => setVia(null)} onPick={(l) => binding && l[0] && bind(binding, { name: l[0].name, src: l[0].file ?? l[0].src, from: 'library' })} />
      <AiBindModal asset={via?.how === 'ai' ? via.asset : null} hint={hint} onClose={() => setVia(null)} onGenerate={(name) => binding && generate(binding, name)} />
    </div>
  )
}
