import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { AudioLines, Btn, Layers, Eraser, SlidersHorizontal, Field, Loader2, RefreshCw, Slider, UploadIcon, WxMaterialLibrary, toast, UnderlineTabs, WxAlignCenter, WxAlignLeft, WxAlignRight, WxBold, WxItalic, WxStrikethrough, WxUnderline, type LucideIcon } from '@/aurora-kit'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { readMaterial } from '@/pages/assets/Modals'
import { ColorPicker } from './ColorPicker'
import { FONTS, SPEED_MAX, SPEED_MIN, TR_TYPES, VOL_MAX, clamp, isText, partnerOf, type Clip, type Doc, type Sel, type SubStyle, type Transform, type Transition } from './model'

type Props = {
  doc: Doc
  sel: Sel
  onClip: (id: string, p: Partial<Clip>) => void
  onSpeed: (id: string, v: number) => void
  onStrip: (id: string) => void
  onErase: (id: string) => void
  onTr: (id: string, p: Partial<Transition>) => void
}

/** 各类型的设置选项卡 */
const TABS = { video: ['基础', '画面变换', '高级'], audio: ['基础'], image: ['画面变换'], subtitle: ['文本', '画面变换'], fancy: ['文本', '画面变换'], tr: ['转场'] }
type Kind = keyof typeof TABS

/** 参数设置（.ce-inspector）：未选中时显示视频设置（视频封面）；选中后顶部按内容显示选项卡切换设置，每行「左侧标题 + 右侧控件」 */
export function Inspector({ doc, sel, onClip, onSpeed, onStrip, onErase, onTr }: Props) {
  const clip = sel?.kind === 'clip' ? doc.tracks.flatMap((t) => t.clips).find((c) => c.id === sel.id) : undefined
  const tr = sel?.kind === 'tr' ? doc.transitions.find((t) => t.id === sel.id) : undefined
  const kind: Kind | null = clip ? clip.kind : tr ? 'tr' : null
  // 每种类型记住上次选中的选项卡
  const [tabs, setTabs] = useState<Partial<Record<Kind, number>>>({})
  const tab = kind ? Math.min(tabs[kind] ?? 0, TABS[kind].length - 1) : 0
  // 视频封面：面板常驻挂载，切换选中后保留
  const [cover, setCover] = useState<Cover | null>(null)
  return (
    <aside aria-label="参数设置" className="ce-inspector flex w-[300px] shrink-0 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)]">
      {kind ? (
        <>
          <div className="shrink-0 px-4 pt-2">
            <UnderlineTabs tabs={TABS[kind]} value={tab} onChange={(i) => setTabs((o) => ({ ...o, [kind]: i }))} />
          </div>
          <div key={`${sel?.id}:${tab}`} className="anim-fade-up min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-4 pb-4">
            {clip && <ClipParams doc={doc} c={clip} tab={TABS[kind][tab]} onClip={onClip} onSpeed={onSpeed} onStrip={onStrip} onErase={onErase} />}
            {tr && <TrParams tr={tr} doc={doc} onTr={onTr} />}
          </div>
        </>
      ) : (
        // 未选中轨道或片段：顶部显示视频设置（视频封面）
        <div className="anim-fade-up min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-4 pb-4">
          <h3 className="text-[13px] font-semibold text-fg">视频设置</h3>
          <div className="text-[12px] text-fg-2">视频封面</div>
          <CoverPicker value={cover} onChange={setCover} />
          <p className="pt-2 text-[12px] leading-relaxed text-fg-3">选择下方轨道或片段后，在此设置其参数</p>
        </div>
      )}
    </aside>
  )
}

function Row({ label, children, top }: { label: string; children: ReactNode; top?: boolean }) {
  return (
    <div className={`flex gap-3 ${top ? 'items-start' : 'items-center'}`}>
      <span className={`w-14 shrink-0 text-[12px] text-fg-2 ${top ? 'pt-2.5' : ''}`}>{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
    </div>
  )
}
const numFmt = (v: string) => v.replace(/[^\d.-]/g, '')
/** 数字输入：输入合法数字即生效（越界自动夹取） */
function Num({ label, value, onChange, min = -99999, max = 99999, unit, digits = 0 }: { label?: string; value: number; onChange: (v: number) => void; min?: number; max?: number; unit?: string; digits?: number }) {
  const p = 10 ** digits
  return (
    <Field
      layout={label ? 'inline' : 'none'}
      label={label}
      className="flex-1"
      inputMode="numeric"
      format={numFmt}
      value={String(Math.round(value * p) / p)}
      onChange={(s) => {
        const n = parseFloat(s)
        if (Number.isFinite(n)) onChange(clamp(n, min, max))
      }}
      suffix={unit && <span className="mr-3 shrink-0 text-[12px] text-fg-3">{unit}</span>}
    />
  )
}
function Toggle({ icon: I, label, on, onClick }: { icon: LucideIcon; label: string; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on} aria-label={label} title={label} className={`grid size-9 shrink-0 place-items-center rounded-sm transition-colors ${on ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`}>
      <I size={16} />
    </button>
  )
}
/** 百分比滑块（不透明度） */
function Percent({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <>
      <Slider value={value} onChange={onChange} />
      <span className="num w-8 shrink-0 text-right text-[12px] text-fg-2">{value}</span>
    </>
  )
}

/**
 * 分段刻度：滑块位置 0–100 等分到各节点之间，段内线性插值；
 * 首节点为 -∞ 时，首段按 floor（dB）到下一节点线性取值，位置 0 即 -∞。
 */
/** origin：默认值（倍速 1.0X / 音量 0dB），轨道仅在此处显示节点竖线，填充色从这里向滑块方向延伸 */
type Scale = { nodes: number[]; origin: number; unit: string; floor?: number; min: number; max: number; digits: number }
const SPEED_SCALE: Scale = { nodes: [SPEED_MIN, 1, 2, 5, 10, SPEED_MAX], origin: 1, unit: 'X', min: SPEED_MIN, max: SPEED_MAX, digits: 1 }
const VOL_SCALE: Scale = { nodes: [-Infinity, 0, VOL_MAX], origin: 0, unit: 'dB', floor: -60, min: -Infinity, max: VOL_MAX, digits: 1 }
/** 靠近节点（位置差 ≤ 2）时吸附到节点 */
const SNAP = 2
const segLo = (s: Scale, i: number) => (Number.isFinite(s.nodes[i]) ? s.nodes[i] : s.floor!)
function toPos(s: Scale, v: number) {
  const seg = 100 / (s.nodes.length - 1)
  if (v <= s.nodes[0]) return 0
  for (let i = 0; i < s.nodes.length - 1; i++) {
    const lo = segLo(s, i)
    const hi = s.nodes[i + 1]
    if (v <= hi) return Math.round((i + clamp((v - lo) / (hi - lo), 0, 1)) * seg)
  }
  return 100
}
function fromPos(s: Scale, p: number) {
  const seg = 100 / (s.nodes.length - 1)
  const k = s.nodes.findIndex((_, i) => Math.abs(p - i * seg) <= SNAP)
  if (k >= 0) return s.nodes[k]
  const i = Math.min(Math.floor(p / seg), s.nodes.length - 2)
  const lo = segLo(s, i)
  const v = lo + ((p - i * seg) / seg) * (s.nodes[i + 1] - lo)
  const q = 10 ** s.digits
  return Math.round(v * q) / q
}
const fmtScale = (s: Scale, v: number) => (v === -Infinity ? '-∞' : v.toFixed(s.digits))
/** 输入解析：dB 刻度中「∞」或低于 floor 视为 -∞ */
function parseScale(s: Scale, raw: string) {
  if (s.floor !== undefined && raw.includes('∞')) return -Infinity
  const n = parseFloat(raw)
  if (!Number.isFinite(n)) return null
  if (s.floor !== undefined && n <= s.floor) return -Infinity
  return clamp(n, s.min, s.max)
}

/** 左侧分段滑块（仅默认值处一根节点竖线，填充从默认值向两侧延伸）+ 右侧数字输入框；拖到节点附近自动吸附，输入框可精确微调 */
function ScaleSlider({ scale: s, value, onChange }: { scale: Scale; value: number; onChange: (v: number) => void }) {
  const [txt, setTxt] = useState(() => fmtScale(s, value))
  // 外部改值（拖动滑块 / 撤销）时同步；正在输入且数值一致时不打断
  useEffect(() => {
    if (parseScale(s, txt) !== value) setTxt(fmtScale(s, value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const pos = toPos(s, value)
  const org = toPos(s, s.origin)
  return (
    <>
      <div className="relative flex h-10 min-w-0 flex-1 items-center">
        {/* 自绘轨道（原生滑块背景已隐藏）：底轨 + 默认值到当前值的填充段 + 默认值节点竖线；填充与竖线按圆点中心坐标（两端各缩进 8）定位 */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-3" />
        <div aria-hidden className="pointer-events-none absolute inset-x-2 top-1/2 h-3 -translate-y-1/2">
          <span className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent" style={{ left: `${Math.min(org, pos)}%`, width: `${Math.abs(pos - org)}%` }} />
          <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-fg-2" style={{ left: `${org}%` }} />
        </div>
        <div className="relative flex w-full [&_input]:bg-none!">
          <Slider value={pos} onChange={(p) => onChange(fromPos(s, p))} />
        </div>
      </div>
      <div className="w-19 shrink-0" onBlur={() => setTxt(fmtScale(s, value))}>
        <Field
          layout="none"
          inputMode="numeric"
          format={(v) => v.replace(/[^\d.\-∞]/g, '')}
          value={txt}
          onChange={(raw) => {
            setTxt(raw)
            const n = parseScale(s, raw)
            if (n !== null) onChange(n)
          }}
          suffix={<span className="mr-2.5 shrink-0 text-[12px] text-fg-3">{s.unit}</span>}
        />
      </div>
    </>
  )
}

function TransformRows({ tf, onTf, size = true }: { tf: Transform; onTf: (p: Partial<Transform>) => void; size?: boolean }) {
  return (
    <>
      <Row label="位置">
        <Num label="X" value={tf.x} onChange={(x) => onTf({ x })} />
        <Num label="Y" value={tf.y} onChange={(y) => onTf({ y })} />
      </Row>
      {size && (
        <Row label="尺寸">
          <Num label="W" value={tf.w} min={1} onChange={(w) => onTf({ w })} />
          <Num label="H" value={tf.h} min={1} onChange={(h) => onTf({ h })} />
        </Row>
      )}
      <Row label="缩放">
        <Num value={tf.scale} min={1} max={1000} digits={1} unit="%" onChange={(scale) => onTf({ scale })} />
      </Row>
      <Row label="旋转">
        <Num value={tf.rotate} min={-360} max={360} unit="°" onChange={(rotate) => onTf({ rotate })} />
      </Row>
      <Row label="不透明度">
        <Percent value={tf.opacity} onChange={(opacity) => onTf({ opacity })} />
      </Row>
    </>
  )
}

function ClipParams({ doc, c, tab, onClip, onSpeed, onStrip, onErase }: { doc: Doc; c: Clip; tab: string } & Pick<Props, 'onClip' | 'onSpeed' | 'onStrip' | 'onErase'>) {
  const tf = (p: Partial<Transform>) => onClip(c.id, { tf: { ...c.tf!, ...p } })
  if (tab === '画面变换') return <TransformRows tf={c.tf!} onTf={tf} size={!isText(c.kind)} />
  // 高级：设置项待定，先显示空状态
  if (tab === '高级')
    return (
      <div className="grid place-items-center px-6 py-12 text-center">
        <SlidersHorizontal size={32} className="text-fg-3" />
        <p className="mt-3 text-[13px] text-fg-3">高级设置即将上线</p>
      </div>
    )
  const linked = !!partnerOf(doc, c)
  // 同一轨道的其他视频片段
  const peers = (doc.tracks.find((t) => t.clips.some((x) => x.id === c.id))?.clips ?? []).filter((x) => x.id !== c.id && x.kind === 'video')
  const applyAll = () => {
    peers.forEach((x) => (x.speed !== c.speed && onSpeed(x.id, c.speed), onClip(x.id, { volume: c.volume })))
    toast.success(`已将倍速与音量应用到本轨道 ${peers.length} 个视频片段`)
  }
  const speed = (
    <Row label="倍速">
      <ScaleSlider scale={SPEED_SCALE} value={c.speed} onChange={(v) => onSpeed(c.id, v)} />
    </Row>
  )
  const volume = (
    <Row label="音量">
      <ScaleSlider scale={VOL_SCALE} value={c.volume} onChange={(v) => onClip(c.id, { volume: v })} />
    </Row>
  )
  if (c.kind === 'video')
    return (
      <>
        {speed}
        {volume}
        <Row label="剥离音轨">
          <Btn v="secondary" s="sm" disabled={!c.hasAudio || !!c.busy} onClick={() => onStrip(c.id)} title={c.hasAudio ? '把视频声音剥离为独立音轨' : linked ? '声音已在绑定音轨中' : '视频无声音'}>
            {c.busy === 'strip' ? <Loader2 size={16} className="animate-spin" /> : <AudioLines size={16} />}
            {c.busy === 'strip' ? '剥离中…' : c.hasAudio ? '剥离音轨' : linked ? '已剥离' : '无声音'}
          </Btn>
        </Row>
        <Row label="字幕擦除">
          <Btn v="secondary" s="sm" disabled={!!c.busy} onClick={() => onErase(c.id)}>
            {c.busy === 'erase' ? <Loader2 size={16} className="animate-spin" /> : <Eraser size={16} />}
            {c.busy === 'erase' ? '擦除中…' : c.erased ? '重新擦除' : '字幕擦除'}
          </Btn>
        </Row>
        {/* 应用到全部：把当前片段的倍速、音量同步到同一轨道的其他视频片段 */}
        <div className="border-t border-line pt-3">
          <Btn v="secondary" s="sm" className="w-full" disabled={!peers.length} title={peers.length ? '将倍速、音量应用到同一轨道的全部视频片段' : '同一轨道没有其他视频片段'} onClick={applyAll}>
            <Layers size={16} />
            应用到全部
          </Btn>
        </div>
      </>
    )
  if (c.kind === 'audio')
    return (
      <>
        {volume}
        {speed}
      </>
    )
  const s = c.sub!
  const sub = (p: Partial<SubStyle>) => onClip(c.id, { sub: { ...s, ...p } })
  return (
    <>
      <Row label="内容" top>
        <Field kind="textarea" layout="none" rows={3} className="flex-1" value={c.text ?? ''} placeholder="请输入字幕内容" onChange={(text) => onClip(c.id, { text })} />
      </Row>
      <Row label="字体">
        <Field kind="select" layout="none" className="flex-1" options={FONTS} value={s.font} onChange={(font) => sub({ font })} />
      </Row>
      <Row label="字号">
        <Num value={s.size} min={8} max={400} unit="px" onChange={(size) => sub({ size })} />
      </Row>
      <Row label="颜色">
        <ColorPicker value={s.color} onChange={(color) => sub({ color })} label="字幕颜色" />
      </Row>
      <Row label="样式">
        <Toggle icon={WxBold} label="加粗" on={s.bold} onClick={() => sub({ bold: !s.bold })} />
        <Toggle icon={WxItalic} label="斜体" on={s.italic} onClick={() => sub({ italic: !s.italic })} />
        <Toggle icon={WxUnderline} label="下划线" on={s.underline} onClick={() => sub({ underline: !s.underline })} />
        <Toggle icon={WxStrikethrough} label="删除线" on={s.strike} onClick={() => sub({ strike: !s.strike })} />
      </Row>
      <Row label="对齐">
        <Toggle icon={WxAlignLeft} label="左对齐" on={s.align === 'left'} onClick={() => sub({ align: 'left' })} />
        <Toggle icon={WxAlignCenter} label="居中" on={s.align === 'center'} onClick={() => sub({ align: 'center' })} />
        <Toggle icon={WxAlignRight} label="右对齐" on={s.align === 'right'} onClick={() => sub({ align: 'right' })} />
      </Row>
      <Row label="间距">
        <Num label="字" value={s.letter} min={-20} max={100} onChange={(letter) => sub({ letter })} />
        <Num label="行" value={s.line} min={0.5} max={4} digits={1} onChange={(line) => sub({ line })} />
      </Row>
    </>
  )
}

function TrParams({ tr, doc, onTr }: { tr: Transition; doc: Doc; onTr: Props['onTr'] }) {
  const clips = doc.tracks.find((t) => t.id === tr.track)?.clips ?? []
  const a = clips.find((c) => c.id === tr.a)
  const b = clips.find((c) => c.id === tr.b)
  const max = Math.max(0.1, Math.min(a?.duration ?? 1, b?.duration ?? 1) / 2)
  return (
    <>
      <Row label="转场类型">
        <Field kind="select" layout="none" className="flex-1" options={TR_TYPES} value={tr.type} onChange={(type) => onTr(tr.id, { type })} />
      </Row>
      <Row label="转场时长">
        <Num value={tr.duration} min={0.1} max={max} digits={1} unit="秒" onChange={(duration) => onTr(tr.id, { duration })} />
      </Row>
    </>
  )
}

/* ================= 视频封面 ================= */
type Cover = { name: string; src: string }
/**
 * 视频封面选择（样式与交互同素材库 AI 生图「参考图」选择框 RefPicker）：16:9 虚线框，居中提示 + 本地上传 / 素材库选择（支持拖入图片）；
 * 已选择：实底回显，图片 object-contain 完整居中显示；悬浮出现半透明遮罩 +「重新选择」，点击清空回到虚线框。素材库选择调用标准 MaterialPickerModal（单选图片）。
 */
function CoverPicker({ value, onChange }: { value: Cover | null; onChange: (c: Cover | null) => void }) {
  const file = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [lib, setLib] = useState(false)
  const read = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.warning('请上传 JPG、PNG、WEBP 等图片文件')
    const m = await readMaterial(f)
    if (m?.src) onChange({ name: m.name, src: m.src })
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    read(e.dataTransfer.files[0])
  }
  return (
    <div
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`group/ref relative aspect-video overflow-hidden rounded-sm border border-dashed transition-colors duration-200 ${over ? 'border-accent bg-accent-soft' : value ? 'border-transparent bg-surface-2' : 'border-fg-3/40 bg-surface-2 hover:border-accent/70'}`}
    >
      {value ? (
        <>
          <img src={value.src} alt={value.name} draggable={false} className="anim-fade-up size-full object-contain" />
          {/* 悬浮：半透明遮罩 + 重新选择 */}
          <div className="absolute inset-0 grid place-items-center bg-[var(--glass)] opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover/ref:opacity-100 focus-within:opacity-100">
            <Btn v="secondary" s="sm" onClick={() => onChange(null)}>
              <RefreshCw size={16} />
              重新选择
            </Btn>
          </div>
        </>
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-3 px-4 text-center">
          <span className="text-[12px] text-fg-3">{over ? '松开即可上传' : '选择视频封面'}</span>
          <div className="flex items-center gap-2">
            <Btn v="secondary" s="sm" onClick={() => file.current?.click()}>
              <UploadIcon size={16} />
              本地上传
            </Btn>
            <Btn v="secondary" s="sm" onClick={() => setLib(true)}>
              <WxMaterialLibrary size={16} />
              素材库选择
            </Btn>
          </div>
        </div>
      )}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (read(e.target.files?.[0]), (e.target.value = ''))} />
      <MaterialPickerModal open={lib} onClose={() => setLib(false)} kind="image" title="从素材库选择视频封面" onPick={([a]) => (a?.src && onChange({ name: a.name, src: a.src }), setLib(false))} />
    </div>
  )
}
