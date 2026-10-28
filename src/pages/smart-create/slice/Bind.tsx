import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Btn, Field, ImageIcon, Megaphone, Package, Sparkles, UploadIcon, WxMaterialLibrary, X, toast } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { readMaterial } from '@/pages/assets/Modals'
import { FloatBar } from '../element/Chrome'
import { SectionCard as Card } from './SectionCard'
import { EMPTY_BIND, GUIDE_MAX, GUIDE_PRESETS, PERSONA_MAX, PIC_SLOTS, SSTEP, type BindPic, type SliceBind } from './data'

/**
 * 切片裂变 · 信息绑定：居中单栏，自上而下三张卡片（人物设定 / 产品绑定 / 带货口径），卡片间距 24。
 * 产品绑定：6 个等宽方形图片槽位（默认仅图标 + 「选择图片」，悬浮浮现本地上传 / 素材库选择；已上传悬浮变暗 + 取消）
 * + 下方 3 列属性表单（与槽位整体同宽对齐）。
 * 带货口径：固定引导语（内嵌标签）+ 快捷填充胶囊，点击后插入到输入框光标位置。
 */
const uid = () => Math.random().toString(36).slice(2, 10)

export default function Bind({ step, onGo, onResult }: { step: number; onGo: (i: number) => void; onResult: (b: SliceBind) => void }) {
  const [v, setV] = useState<SliceBind>(EMPTY_BIND)
  const set = <K extends keyof SliceBind>(k: K, x: SliceBind[K]) => setV((o) => ({ ...o, [k]: x }))
  const count = v.pics.filter(Boolean).length
  const ok = !!v.name.trim()

  const next = () => {
    if (!ok) return toast.warning('请填写产品全称')
    onResult(v)
    onGo(SSTEP.config)
  }

  return (
    <div hidden={step !== SSTEP.bind} className="sf-bind flex flex-col" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      <div className="anim-fade-up flex w-full flex-1 flex-col gap-6 pt-2">
        <Card icon={Sparkles} title="人物设定" desc="用自然语言描述出镜人物的人设风格，AI 将据此统一口播语气与表达方式">
          <Field layout="none" kind="textarea" rows={3} max={PERSONA_MAX} placeholder="例：一个朴实的果园大姐，真诚接地气，说话像跟邻居聊天，偶尔带点方言口头禅，喜欢边摘边介绍..." value={v.persona} onChange={(x) => set('persona', x)} />
        </Card>

        <Card
          icon={Package}
          title="产品绑定"
          desc="上传产品图并补充关键信息，脚本中的产品画面与话术将以此为准"
          extra={
            <span className="text-[12px] text-fg-3">
              已添加 <span className="num text-fg-2">{count}</span> / <span className="num">{PIC_SLOTS}</span> 张
            </span>
          }
        >
          <PicSlots value={v.pics} onChange={(pics) => set('pics', pics)} />
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Field layout="top" label="产品全称" required max={40} placeholder="请输入产品名称，如：高山露天脆桃 5 斤装" value={v.name} onChange={(x) => set('name', x)} />
            <Field layout="top" label="价格优势" max={40} placeholder="如：原价 69，直播间到手 39.9" value={v.price} onChange={(x) => set('price', x)} />
            <Field layout="top" label="适用人群" max={40} placeholder="如：爱吃水果的上班族、宝妈" value={v.audience} onChange={(x) => set('audience', x)} />
          </div>
        </Card>

        <Card icon={Megaphone} title="带货口径" desc="设置每条视频结尾统一使用的引导话术，引导观众下单">
          <GuideInput value={v.guide} onChange={(x) => set('guide', x)} />
        </Card>
      </div>

      <FloatBar
        className="mt-6"
        step={SSTEP.bind}
        nextDisabled={!ok}
        hint={
          ok ? (
            <>
              已绑定 <span className="num font-semibold text-fg">{count}</span> 张产品图，确认后进入参数配置
            </>
          ) : (
            '请填写产品全称后进入参数配置'
          )
        }
        onPrev={() => onGo(SSTEP.upload)}
        onNext={next}
      />
    </div>
  )
}

/* ================= 产品图槽位 ================= */

/** 6 个等宽方形槽位：本地上传 / 素材库选择会从当前槽位起依次填入空槽 */
function PicSlots({ value, onChange }: { value: (BindPic | null)[]; onChange: (v: (BindPic | null)[]) => void }) {
  const file = useRef<HTMLInputElement>(null)
  const from = useRef(0)
  const [lib, setLib] = useState<number | null>(null)
  const empties = value.filter((p) => !p).length

  /** 从槽位 at 开始（之后再回绕）依次填入空槽 */
  const fill = (at: number, pics: BindPic[]) => {
    const list = [...value]
    const order = [...Array(PIC_SLOTS).keys()].map((i) => (at + i) % PIC_SLOTS).filter((i) => !list[i])
    pics.slice(0, order.length).forEach((p, k) => (list[order[k]] = p))
    if (pics.length > order.length) toast.warning(`最多添加 ${PIC_SLOTS} 张产品图，已忽略多余的 ${pics.length - order.length} 张`)
    onChange(list)
  }
  const readFiles = async (at: number, files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith('image/'))
    if (imgs.length < files.length) toast.warning('仅支持 JPG、PNG、WEBP 等图片文件')
    const ms = await Promise.all(imgs.map(readMaterial))
    const pics = ms.flatMap((m) => (m?.src ? [{ id: uid(), name: m.name, src: m.src }] : []))
    if (pics.length) fill(at, pics)
  }
  const local = (i: number) => {
    from.current = i
    file.current?.click()
  }
  const remove = (i: number) => onChange(value.map((p, k) => (k === i ? null : p)))

  return (
    <>
      <div className="grid grid-cols-6 gap-3" role="list" aria-label="产品图片">
        {value.map((p, i) => (
          <Slot key={p?.id ?? `empty-${i}`} pic={p} index={i} onLocal={() => local(i)} onLibrary={() => setLib(i)} onDrop={(fs) => readFiles(i, fs)} onRemove={() => remove(i)} />
        ))}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          readFiles(from.current, [...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
      <MaterialPickerModal
        open={lib !== null}
        onClose={() => setLib(null)}
        kind="image"
        multi
        max={Math.max(1, empties)}
        title="从素材库选择产品图"
        onPick={(list) => {
          const at = lib ?? 0
          setLib(null)
          fill(
            at,
            list.flatMap((a) => (a.src ? [{ id: uid(), name: a.name, src: a.src }] : [])),
          )
        }}
      />
    </>
  )
}

/** 单个槽位：空槽默认仅图标 + 文案，悬浮 / 聚焦时浮现两个来源按钮；已上传时悬浮图片变暗并出现「取消」 */
function Slot({ pic, index, onLocal, onLibrary, onDrop, onRemove }: { pic: BindPic | null; index: number; onLocal: () => void; onLibrary: () => void; onDrop: (files: File[]) => void; onRemove: () => void }) {
  const [over, setOver] = useState(false)
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    onDrop([...e.dataTransfer.files])
  }
  const reveal = 'opacity-0 transition-all duration-200 ease-[var(--ease-ui8)] group-hover/s:opacity-100 group-focus-within/s:opacity-100'

  if (pic)
    return (
      <div role="listitem" className="group/s anim-fade-up relative aspect-square overflow-hidden rounded-md bg-surface-2">
        <img src={pic.src} alt={pic.name} draggable={false} className="size-full object-cover transition-[filter] duration-200 ease-[var(--ease-ui8)] group-hover/s:brightness-50 group-focus-within/s:brightness-50" />
        {index === 0 && <span className="pointer-events-none absolute top-2 left-2 rounded-xs bg-[var(--glass)] px-1.5 text-[11px] leading-5 text-fg backdrop-blur-md">主图</span>}
        <div className={`absolute inset-0 grid place-items-center ${reveal}`}>
          <Btn v="secondary" s="sm" className="!rounded-full" onClick={onRemove} aria-label={`取消产品图 ${index + 1}`}>
            <X size={16} />
            取消
          </Btn>
        </div>
      </div>
    )

  return (
    <div
      role="listitem"
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`group/s relative aspect-square overflow-hidden rounded-md border border-dashed transition-colors duration-200 ease-[var(--ease-ui8)] ${over ? 'border-accent bg-accent-soft' : 'border-line-2 bg-surface-2 hover:border-accent/60 hover:bg-surface-3 focus-within:border-accent/60 focus-within:bg-surface-3'}`}
    >
      {/* 默认：图标 + 选择图片（悬浮时淡出） */}
      <div aria-hidden className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-fg-3 transition-opacity duration-200 ease-[var(--ease-ui8)] group-hover/s:opacity-0 group-focus-within/s:opacity-0 ${over ? 'opacity-0' : ''}`}>
        <ImageIcon size={24} />
        <span className="text-[12px]">{index === 0 ? '选择主图' : '选择图片'}</span>
      </div>
      {over && <div className="pointer-events-none absolute inset-0 grid place-items-center text-[12px] text-accent">松开即可上传</div>}
      {/* 悬浮：来源按钮上下堆叠 */}
      <div className={`absolute inset-0 flex translate-y-1 flex-col items-center justify-center gap-2 group-hover/s:translate-y-0 group-focus-within/s:translate-y-0 ${over ? 'hidden' : ''} ${reveal}`}>
        <Btn v="secondary" s="sm" onClick={onLocal} aria-label={`本地上传产品图 ${index + 1}`}>
          <UploadIcon size={16} />
          本地上传
        </Btn>
        <Btn v="secondary" s="sm" onClick={onLibrary} aria-label={`从资产库选择产品图 ${index + 1}`}>
          <WxMaterialLibrary size={16} />
          资产库选择
        </Btn>
      </div>
    </div>
  )
}

/* ================= 带货口径 ================= */

/** 句首 / 句尾已有分隔符时不再补「，」 */
const SEP = /[，,。！!？?、；;\s]/

/** 固定引导语 + 快捷填充：点击胶囊在光标位置插入话术（未聚焦过时追加到末尾），自动补逗号分隔 */
function GuideInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  /** 失焦时记住选区，点击胶囊后仍插入到原光标处 */
  const sel = useRef<[number, number] | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const save = () => (sel.current = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length])
    el.addEventListener('blur', save)
    return () => el.removeEventListener('blur', save)
  }, [])

  const insert = (t: string) => {
    const el = ref.current
    const [a, b] = el && document.activeElement === el ? [el.selectionStart ?? value.length, el.selectionEnd ?? value.length] : (sel.current ?? [value.length, value.length])
    const before = value.slice(0, Math.min(a, value.length))
    const after = value.slice(Math.min(b, value.length))
    const lead = before && !SEP.test(before.slice(-1)) ? '，' : ''
    const tail = after && !SEP.test(after[0]) ? '，' : ''
    const text = before + lead + t + tail + after
    if (text.length > GUIDE_MAX) return toast.warning(`固定引导语最多 ${GUIDE_MAX} 字`)
    const pos = before.length + lead.length + t.length
    sel.current = [pos, pos]
    onChange(text)
    // 等受控值同步到输入框后再恢复光标
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el?.focus()
        el?.setSelectionRange(pos, pos)
      }),
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Field layout="inline" label="固定引导语" max={GUIDE_MAX} placeholder="请输入结尾引导话术..." value={value} onChange={onChange} inputRef={ref} />
      <div className="flex items-start gap-2">
        <span className="shrink-0 text-[12px] leading-7 text-fg-3">快捷填充：</span>
        <div className="flex flex-wrap gap-2">
          {GUIDE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              title={`插入：${p.text}`}
              // 阻止按下时输入框失焦，保持当前光标
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(p.text)}
              className="h-7 rounded-full border border-line bg-surface-2 px-3 text-[12px] text-fg-2 transition-colors duration-200 ease-[var(--ease-ui8)] outline-none hover:border-accent/50 hover:bg-accent-soft hover:text-accent focus-visible:ring-2 focus-visible:ring-accent/40 active:scale-[.97]"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
