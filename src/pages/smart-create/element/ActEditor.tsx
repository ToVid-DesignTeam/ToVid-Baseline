import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Btn, ConfirmModal, Download, Eraser, Eye, Heart, Layers, Loader2, MediaBlank, Modal, ModalBody, ModalFoot, Plus, Repeat, Save, ScrollArea, Sparkles, Tag, TitleHead, Trash2, UploadIcon, WxBean, WxMaterialLibrary, X, type LucideIcon } from '@/aurora-kit'
import { IconBtn, type Sources } from './ElementPanel'
import { videoModelLabel } from '@/app/videoModels'
import { OP_NAME, fmtRange, fmtStamp, genCost, oid, type Act, type ActState, type ElementOp, type GenClip, type Material, type OpType } from './workshopData'

/* ================= 区块标题 ================= */

/** 工坊区块标题（批量替换元素 / 修改口播文案 / 元素操作 / 片段视频 同级）：主题色图标 + 标题，children 为同行补充信息 */
export function SectionTitle({ icon: I, title, children }: { icon: LucideIcon; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <I size={16} className="shrink-0 text-accent" />
      <h2 className="shrink-0 text-[14px] font-semibold text-fg">{title}</h2>
      {children}
    </div>
  )
}

/* ================= 幕标签栏 ================= */

/** 横向滚动的幕标签：当前幕高亮并平滑居中；两侧按实际滚动位置显示渐隐提示 */
export function ActTabs({ acts, states, active, onPick }: { acts: Act[]; states: Record<string, ActState>; active: string; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ l: false, r: false })
  const measure = () => {
    const el = box.current
    if (!el) return
    setEdge({ l: el.scrollLeft > 1, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 })
  }
  useLayoutEffect(() => {
    measure()
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [acts.length])
  useEffect(() => {
    box.current?.querySelector<HTMLElement>(`[data-act="${active}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [active])
  return (
    <div className="ew-acts relative">
      <div ref={box} onScroll={measure} role="tablist" aria-label="片段" className="flex gap-3 overflow-x-auto p-1">
        {acts.map((a) => {
          const s = states[a.id]
          const on = a.id === active
          const cur = s.clips.find((c) => c.id === s.selected)
          return (
            <button key={a.id} data-act={a.id} role="tab" aria-selected={on} onClick={() => onPick(a.id)} className="group w-[120px] shrink-0 text-center">
              <span className={`relative block aspect-video overflow-hidden rounded-md bg-surface-2 transition-all duration-200 ${on ? 'ring-2 ring-accent' : 'opacity-70 group-hover:opacity-100'}`}>
                {(cur?.cover ?? a.cover) ? <img src={cur?.cover ?? a.cover} alt="" className="size-full object-cover" /> : <MediaBlank size={24} />}
                {s.clips.length > 0 && (
                  <span className="absolute top-1 left-1 flex rounded-xs bg-surface shadow-[var(--shadow-1)]">
                    <Tag tone="success">已生成</Tag>
                  </span>
                )}
                {s.generating && (
                  <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-black/55 text-white">
                    <Loader2 size={12} className="animate-spin" />
                  </span>
                )}
              </span>
              <span className={`mt-1.5 block text-[12px] transition-colors ${on ? 'font-semibold text-accent' : 'text-fg-3 group-hover:text-fg-2'}`}>片段 {a.no}</span>
            </button>
          )
        })}
      </div>
      <span aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 w-12 bg-linear-to-r from-bg to-transparent transition-opacity duration-200 ${edge.l ? 'opacity-100' : 'opacity-0'}`} />
      <span aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-l from-bg to-transparent transition-opacity duration-200 ${edge.r ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}

/* ================= 分镜卡片 ================= */

/** 单行显示，超出省略并出现「查看全部」；点击「查看全部」或被截断的文字，弹出纯文本弹窗展示完整内容 */
function Clamp({ label, children }: { label: string; children: string }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [over, setOver] = useState(false)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () => setOver(el.scrollWidth > el.clientWidth + 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [children])
  return (
    <div className="flex min-w-0 items-center gap-2">
      <button
        ref={ref}
        type="button"
        tabIndex={over ? 0 : -1}
        onClick={() => over && setOpen(true)}
        title={over ? '点击查看全部' : undefined}
        className={`min-w-0 flex-1 truncate text-left text-[13px] leading-relaxed text-fg outline-none ${over ? 'cursor-pointer transition-colors hover:text-accent focus-visible:text-accent' : 'cursor-text select-text'}`}
      >
        {children}
      </button>
      {over && (
        <button type="button" onClick={() => setOpen(true)} className="shrink-0 text-[12px] font-medium text-accent hover:underline">
          查看全部
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} size="md" label={label}>
        <TitleHead title={label} />
        <ModalBody>
          <p className="text-[14px] leading-[1.7] whitespace-pre-wrap break-words text-fg-2">{children}</p>
        </ModalBody>
        <ModalFoot>
          <Btn v="secondary" onClick={() => setOpen(false)}>
            关闭
          </Btn>
        </ModalFoot>
      </Modal>
    </div>
  )
}

/** 分镜卡片（.ew-shotcard）：左侧当前选中片段预览（原视频 / 生成 N），右侧原片信息；noun 为字段名前缀（批量复刻整段视频传「视频」） */
export function ShotCard({ act, clip, noun = '片段' }: { act: Act; clip?: GenClip; noun?: string }) {
  const src = clip?.src ?? act.clip
  const fields: [string, ReactNode][] = [
    [`${noun}时长`, <Clamp label={`${noun}时长`}>{`${act.end - act.start}s · ${fmtRange(act)}`}</Clamp>],
    [`${noun}画面`, <Clamp label={`${noun}画面`}>{act.desc}</Clamp>],
    [`${noun}场景`, <Clamp label={`${noun}场景`}>{act.scene}</Clamp>],
    [`${noun}口播`, <Clamp label={`${noun}口播`}>{`「${act.voice}」`}</Clamp>],
  ]
  return (
    <div className="ew-shotcard flex gap-5 rounded-md bg-surface-2 p-4">
      <div className="relative aspect-video w-[320px] shrink-0 overflow-hidden rounded-sm bg-surface-3">
        {src ? <video key={src} src={src} poster={clip?.cover ?? act.cover} controls muted playsInline preload="metadata" className="size-full object-cover" /> : <MediaBlank size={32} />}
        <span className="pointer-events-none absolute top-2 left-2 flex rounded-xs bg-surface shadow-[var(--shadow-1)]">
          <Tag tone={clip ? 'accent' : 'neutral'}>{clip ? clip.label : '原视频'}</Tag>
        </span>
      </div>
      <dl className="flex min-w-0 flex-1 flex-col gap-3">
        {fields.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="mb-1 text-[12px] text-fg-3">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* ================= 元素操作 ================= */

const OP_TONE = { replace: 'accent', add: 'success', remove: 'warning' } as const
const OP_ICON = { replace: Repeat, add: Plus, remove: Eraser }

export function newOp(type: OpType): ElementOp {
  return { id: oid(), type, target: '', materialDesc: '' }
}

/** 元素操作列表：三种操作按钮 + 句式填写的操作条目（批量替换产生的条目带来源标识） */
/** 单个片段最多同时操作的元素数 */
const OPS_MAX = 4

export function OpsEditor({ ops, onChange, sources }: { ops: ElementOp[]; onChange: (ops: ElementOp[]) => void; sources: Sources }) {
  const patch = (id: string, p: Partial<ElementOp>) => onChange(ops.map((o) => (o.id === id ? { ...o, ...p } : o)))
  const full = ops.length >= OPS_MAX
  return (
    <div className="ew-ops">
      <div className="mb-3 flex items-center justify-between gap-3">
        <SectionTitle icon={Layers} title="元素操作">
          {full && (
            <span role="status" className="anim-fade-up min-w-0 truncate text-[12px] text-warning" title="已达上限：为保证效果，最多同时操作4个元素">
              已达上限：为保证效果，最多同时操作<span className="num">{OPS_MAX}</span>个元素
            </span>
          )}
        </SectionTitle>
        <div className="flex shrink-0 gap-2">
          {(['replace', 'add', 'remove'] as const).map((t) => {
            const I = OP_ICON[t]
            return (
              <Btn key={t} v="secondary" s="sm" disabled={full} onClick={() => !full && onChange([...ops, newOp(t)])}>
                <I size={16} />
                {OP_NAME[t]}元素
              </Btn>
            )
          })}
        </div>
      </div>
      {ops.length ? (
        <ul className="space-y-2">
          {ops.map((o) => (
            <li key={o.id} className="anim-fade-up flex flex-wrap items-center gap-x-2 gap-y-2 rounded-md bg-surface-2 py-2.5 pr-2 pl-3 text-[13px] text-fg-2">
              <Tag tone={OP_TONE[o.type]}>{OP_NAME[o.type]}</Tag>
              {o.type === 'replace' && (
                <>
                  将画面中的 <Blank value={o.target} onChange={(v) => patch(o.id, { target: v })} placeholder="例：红色花瓶" /> 替换为
                  <Slot op={o} onChange={(p) => patch(o.id, p)} sources={sources} />
                </>
              )}
              {o.type === 'add' && (
                <>
                  在画面中的 <Blank value={o.target} onChange={(v) => patch(o.id, { target: v })} placeholder="例：桌子中间" /> 位置添加
                  <Slot op={o} onChange={(p) => patch(o.id, p)} sources={sources} />
                </>
              )}
              {o.type === 'remove' && (
                <>
                  消除视频中的 <Blank value={o.target} onChange={(v) => patch(o.id, { target: v })} placeholder="例：人物" />
                </>
              )}
              {o.source && <span className="rounded-xs bg-surface px-1.5 py-0.5 text-[11px] text-fg-3">批量替换</span>}
              <span className="ml-auto">
                <IconBtn icon={Trash2} label="删除操作" tone="danger" onClick={() => onChange(ops.filter((x) => x.id !== o.id))} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid h-16 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">暂无元素操作，可通过上方按钮替换、新增或消除画面中的元素</div>
      )}
    </div>
  )
}

/** 句式中的填空输入框：随行内剩余空间伸展（最小 160），避免整行内容挤在左侧 */
function Blank({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder.replace('例：', '')} className="h-8 min-w-40 flex-1 rounded-xs bg-surface px-2.5 text-[13px] text-fg outline-none transition-shadow placeholder:text-fg-3 focus:ring-2 focus:ring-accent/40" />
}

/** 素材位：缩略图选择器，点击向上弹出「选择图片 / 上传图片」；选好后显示缩略图与素材描述 */
function Slot({ op, onChange, sources }: { op: ElementOp; onChange: (p: Partial<ElementOp>) => void; sources: Sources }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const on = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('pointerdown', on)
    return () => window.removeEventListener('pointerdown', on)
  }, [open])
  const set = (m: Material) => onChange({ material: m, materialDesc: op.materialDesc || m.name })
  return (
    <>
      <div ref={ref} className="relative">
        <button onClick={() => setOpen(!open)} aria-label={op.material ? `更换素材：${op.material.name}` : '选择素材'} title={op.material?.name ?? '选择素材'} className={`group relative grid size-10 place-items-center overflow-hidden rounded-sm transition-colors ${op.material ? 'bg-surface' : 'border border-dashed border-line-2 bg-surface text-fg-3 hover:border-accent hover:text-accent'}`}>
          {op.material?.thumb ? (
            <>
              <img src={op.material.thumb} alt="" className="size-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Repeat size={16} />
              </span>
            </>
          ) : (
            <Plus size={16} />
          )}
        </button>
        {open && (
          <div role="menu" className="anim-fade-up absolute bottom-full left-0 z-30 mb-2 w-36 rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]">
            {(
              [
                [WxMaterialLibrary, '选择图片', () => sources.pickImage(set)],
                [UploadIcon, '上传图片', () => sources.uploadImage(set)],
              ] as const
            ).map(([I, label, f]) => (
              <button key={label} role="menuitem" onClick={() => (setOpen(false), f())} className="flex w-full items-center gap-2 rounded-xs px-2.5 py-2 text-left text-[12.5px] font-medium text-fg transition-colors hover:bg-surface-2">
                <I size={16} className="text-fg-2" />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {op.material && (
        <span className="flex min-w-32 flex-1 items-center gap-1">
          <input value={op.materialDesc} onChange={(e) => onChange({ materialDesc: e.target.value })} placeholder="素材描述" aria-label="素材描述" className="h-8 w-full min-w-0 rounded-xs bg-surface px-2.5 text-[13px] text-fg outline-none placeholder:text-fg-3 focus:ring-2 focus:ring-accent/40" />
          <button onClick={() => onChange({ material: undefined, materialDesc: '' })} aria-label="移除素材" className="grid size-6 place-items-center rounded-xs text-fg-3 hover:text-fg">
            <X size={14} />
          </button>
        </span>
      )}
    </>
  )
}

/* ================= 片段视频列表 ================= */

/** 卡片悬浮操作（选择 / 预览 / 下载 / 保存） */
export type ClipAction = 'pick' | 'preview' | 'download' | 'save'
const ALL_ACTIONS: ClipAction[] = ['pick', 'preview', 'download', 'save']

export type ClipOps = { select: (id: string) => void; preview: (id: string) => void; download: (id: string) => void; save: (id: string) => void; /** 删除生成结果（传入后生成卡片信息区悬浮显示删除按钮；原视频不可删除） */ remove?: (id: string) => void }

/**
 * 片段视频列表：超出宽度时按规范横向滚动（ScrollArea x：滚轮映射为横向 + 按住左键拖拽内容），生成按钮 · 原视频 · 已生成片段 · 生成中占位。
 * wrap：卡片换行排列（纵向滚动由外层容器负责）；orig=false：无原视频卡片（如自主创作，没有原片）。
 * actions：生成卡片悬浮层保留的操作（默认四项，如专业模式「画面」只保留预览）；genLabel：生成按钮文字。
 */
export function ClipList({ act, state, onGenerate, ops, wrap, orig = true, actions = ALL_ACTIONS, genLabel = '生成片段视频' }: { act: Act; state: Pick<ActState, 'clips' | 'selected' | 'generating'>; onGenerate: () => void; ops: ClipOps; wrap?: boolean; orig?: boolean; actions?: ClipAction[]; genLabel?: string }) {
  const gen = (
      <button onClick={onGenerate} disabled={state.generating} className="group flex aspect-[3/4] w-[148px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-accent/50 bg-accent-soft text-accent transition-colors hover:border-accent hover:bg-accent/20 disabled:cursor-not-allowed disabled:border-line-2 disabled:bg-surface-2 disabled:text-fg-3">
        {state.generating ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
        <span className="text-[13px] font-semibold">{state.generating ? '生成中...' : genLabel}</span>
        <span className="num inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[12px] font-bold text-fg-2">
          <WxBean size={16} />
          {genCost(act)}
        </span>
      </button>
  )
  const cards = (
    <>
      {orig && <ClipCard title="原视频" sub={fmtRange(act)} cover={act.cover} on={state.selected === 'orig'} id="orig" ops={ops} actions={actions} />}
      {state.clips.map((c) => (
        <ClipCard key={c.id} title={fmtStamp(c.createdAt)} sub={videoModelLabel(c.model)} cover={c.cover} on={state.selected === c.id} id={c.id} ops={ops} removable={!!ops.remove} actions={actions} />
      ))}
      {state.generating && (
        <div className="w-[148px] shrink-0" role="status" aria-label="片段生成中">
          <div className="skeleton flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md text-[12px] text-fg-3">
            <Loader2 size={16} className="animate-spin" />
            生成 {state.clips.length + 1}
          </div>
          <div className="skeleton mt-2 h-3.5 w-24 rounded-xs" />
          <div className="skeleton mt-1.5 h-3 w-16 rounded-xs" />
        </div>
      )}
    </>
  )
  if (wrap)
    return (
      <div className="ew-clips -m-1">
        <div className="flex flex-wrap items-start gap-3 p-1">
          {gen}
          {cards}
        </div>
      </div>
    )
  // 生成按钮固定在左侧，仅右侧卡片列表横向滚动
  return (
    <div className="ew-clips -m-1 flex items-start">
      <div className="m-1 mr-2 shrink-0">{gen}</div>
      <ScrollArea axis="x" className="min-w-0 flex-1">
        <div className="flex w-max items-start gap-3 p-1">{cards}</div>
      </ScrollArea>
    </div>
  )
}

/** 悬浮层四宫格的入场延迟：选择 → 预览（50ms）→ 下载 → 保存，依次浮现；移出时同时淡出 */
const CELL_DELAY = ['group-hover/c:delay-0', 'group-hover/c:delay-[50ms]', 'group-hover/c:delay-100', 'group-hover/c:delay-150']
const CELL_IN = 'translate-y-1 opacity-0 transition-[opacity,translate] duration-200 ease-out group-hover/c:translate-y-0 group-hover/c:opacity-100 group-has-[:focus-visible]/c:translate-y-0 group-has-[:focus-visible]/c:opacity-100 motion-reduce:transition-none'

/**
 * 片段视频卡片：悬浮时整卡出现 2 × 2 操作层（选择 / 预览 / 下载 / 保存），中间淡十字分割线。
 * 由未选中切换为选中时播放爱心动画（HeartPick）。
 * removable：信息区右侧悬浮显示删除按钮，确认后卡片缩小淡出再移除。
 */
export function ClipCard({ id, title, sub, cover, on, ops, removable, actions = ALL_ACTIONS }: { id: string; title: string; sub: string; cover?: string; on: boolean; ops: ClipOps; removable?: boolean; actions?: ClipAction[] }) {
  const [burst, setBurst] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const remove = () => {
    setLeaving(true)
    window.setTimeout(() => ops.remove?.(id), LEAVE_MS)
  }
  const pick = () => {
    if (!on) setBurst((n) => n + 1)
    ops.select(id)
  }
  const all: { key: ClipAction; label: string; aria: string; icon: ReactNode; onClick: () => void; pressed?: boolean }[] = [
    { key: 'pick', label: on ? '已选择' : '选择', aria: on ? `${title}（当前使用）` : `选择${title}`, icon: <HeartPick on={on} burst={burst} />, onClick: pick, pressed: on },
    { key: 'preview', label: '预览', aria: `预览${title}`, icon: <Eye size={20} />, onClick: () => ops.preview(id) },
    { key: 'download', label: '下载', aria: `下载${title}`, icon: <Download size={20} />, onClick: () => ops.download(id) },
    { key: 'save', label: '保存', aria: `保存${title}`, icon: <Save size={20} />, onClick: () => ops.save(id) },
  ]
  const cells = all.filter((c) => actions.includes(c.key))
  // 操作数决定悬浮层格子：1 项整卡、2 项左右平分、其余 2 × 2
  const grid = cells.length === 1 ? 'grid-cols-1 grid-rows-1' : cells.length === 2 ? 'grid-cols-2 grid-rows-1' : 'grid-cols-2 grid-rows-2'
  return (
    <div aria-hidden={leaving || undefined} className={`ew-clip group/c w-[148px] shrink-0 transition-[opacity,scale] duration-200 ease-in motion-reduce:transition-none ${leaving ? 'pointer-events-none scale-90 opacity-0' : 'anim-fade-up'}`}>
      <div className={`relative aspect-[3/4] overflow-hidden rounded-md bg-surface-2 transition-shadow duration-200 ${on ? 'ring-2 ring-accent' : ''}`}>
        {cover ? <img src={cover} alt="" className="size-full object-cover" /> : <MediaBlank size={32} />}
        {on && (
          <span className="anim-fade-up absolute top-2 left-2 grid size-6 place-items-center rounded-full bg-black/55 text-danger backdrop-blur-sm transition-opacity duration-200 group-hover/c:opacity-0" title="当前使用">
            <Heart size={16} variant="solid" />
          </span>
        )}
        {/* 悬浮操作层：遮罩先淡入，四个操作按序浮现 */}
        <div role="group" aria-label={`${title}操作`} className={`absolute inset-0 grid ${grid} bg-black/45 opacity-0 transition-opacity duration-200 group-hover/c:opacity-100 group-has-[:focus-visible]/c:opacity-100`}>
          {/* 淡十字分割线（按格子数显示竖线 / 横线） */}
          {cells.length > 1 && <span aria-hidden className={`pointer-events-none absolute inset-y-3 left-1/2 w-px -translate-x-1/2 bg-white/15 opacity-0 transition-opacity duration-200 group-hover/c:opacity-100 group-has-[:focus-visible]/c:opacity-100`} />}
          {cells.length > 2 && <span aria-hidden className={`pointer-events-none absolute inset-x-3 top-1/2 h-px -translate-y-1/2 bg-white/15 opacity-0 transition-opacity duration-200 group-hover/c:opacity-100 group-has-[:focus-visible]/c:opacity-100`} />}
          {cells.map((c, i) => (
            <button
              key={c.key}
              type="button"
              onClick={c.onClick}
              aria-pressed={c.pressed}
              aria-label={c.aria}
              className={`${c.key === 'pick' ? 'group/sel' : ''} flex flex-col items-center justify-center gap-1 text-white outline-none transition-colors hover:bg-white/10 focus-visible:bg-white/10`}
            >
              <span className={`flex flex-col items-center gap-1 ${CELL_IN} ${CELL_DELAY[i]}`}>
                <span className="grid h-8 place-items-center">{c.icon}</span>
                <span className="text-[12px] font-semibold">{c.label}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {/* 信息区：左侧时间 / 模型（超出省略），右侧删除按钮悬浮卡片时淡入 */}
      <div className="mt-2 flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[12.5px] ${on ? 'font-semibold text-fg' : 'font-medium text-fg-2'}`}>{title}</div>
          <div className="truncate text-[11px] text-fg-3">{sub}</div>
        </div>
        {removable && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={`删除${title}`}
            title="删除"
            className="grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 opacity-0 transition-[opacity,color,background-color] duration-200 group-hover/c:opacity-100 hover:bg-danger/15 hover:text-danger focus-visible:opacity-100"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
      {removable && <ConfirmModal open={confirming} onClose={() => setConfirming(false)} title="确认删除该视频吗？" desc={`「${title}」生成的片段视频将被删除，此操作无法撤销。`} onConfirm={remove} />}
    </div>
  )
}

/** 删除卡片的缩小淡出时长，与 duration-200 保持一致 */
const LEAVE_MS = 200

/** 粒子方向（度）与飞出距离：6 个微光点，长短交错，克制不过分烟花化 */
const DOTS: [number, number][] = [
  [0, 30],
  [60, 26],
  [120, 30],
  [180, 26],
  [240, 30],
  [300, 26],
]

/**
 * 选择爱心（约 400ms，弹性曲线，仅 transform / opacity / clip-path）：
 * 1. 按压（0–100ms）：外层随 :active 缩至 0.8，线条变为 --danger 红；
 * 2. 爆发与填充（100–250ms）：内层 1 → 1.3 → 1 回弹，实心爱心自中心向外展开，同时一圈细线光晕扩散淡出；
 * 3. 粒子（100–400ms）：6 个微光点向四周飞出约 30px，渐隐缩小。
 * burst 变化时重新挂载动画层以重播；初始已选中（burst = 0）时直接显示实心，不播放动画。
 */
function HeartPick({ on, burst }: { on: boolean; burst: number }) {
  const play = burst > 0
  return (
    <span className="relative grid size-8 place-items-center">
      <span className="grid place-items-center transition-transform duration-100 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] group-active/sel:scale-80">
        <span key={burst} className={`relative grid place-items-center ${play ? 'ew-heart-pop' : ''}`}>
          <Heart size={26} className={`transition-colors duration-100 ${on ? 'text-danger' : 'text-white group-active/sel:text-danger'}`} />
          {on && (
            <span className={`absolute inset-0 grid place-items-center text-danger ${play ? 'ew-heart-fill' : ''}`}>
              <Heart size={26} variant="solid" />
            </span>
          )}
        </span>
      </span>
      {play && on && (
        <span key={`fx${burst}`} aria-hidden className="pointer-events-none absolute inset-0">
          <span className="ew-heart-ripple absolute inset-0 rounded-full border border-danger" />
          {DOTS.map(([a, d], i) => (
            <span key={a} className={`ew-heart-dot absolute top-1/2 left-1/2 rounded-full bg-danger ${i % 2 ? 'size-[3px]' : 'size-1'}`} style={{ '--a': `${a}deg`, '--d': `${-d}px` } as CSSProperties} />
          ))}
        </span>
      )}
    </span>
  )
}
