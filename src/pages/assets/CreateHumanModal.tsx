import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AudioWaveform, Btn, CheckIcon, CloudUpload, ConfirmModal, CreditBtn, Drawer, FIELD_GAP, Field, FieldLayout, IconBtn, ImageIcon, Lock, Plus, ProgressRing, RefreshCw, Sparkles, Tag, UnderlineTabs, User, X, toast } from '@/aurora-kit'
import { useLibraryBrowser, type PickerFilter } from '@/components/MaterialPicker'
import { HUMAN_AGES, humanAgeOf } from '@/components/humanOptions'
import { mediaOf } from './AssetItem'
import { useVoiceBrowse, voiceOf, type Voice } from './voiceBrowse'
import { HUMAN_IMAGES, pickHumanImage } from './humans'
import { readMaterial } from './Modals'
import { NAME_MAX, VoiceMetaForm, useVoiceRecorder } from './RecordModal'
import { missingTags, voiceTagFields, type VoiceTags } from './UploadMaterialModal'
import { KIND_NAME, addAssets, fmtDur, patchAsset, uid, useAssets, type Asset, type Kind } from './store'
import { AssetTagDrawer, DraftTagField } from './AssetTagDrawer'

export { voiceOf, type Voice }

/**
 * 新建数字人：全屏大弹窗（距视口四边 24px），资产库与创作流程共用。
 * 左 45% 配置表单（形象生成 / 衍生两种模式各自独立缓存）/ 右 55% 实时预览（只展示生成结果，始终为单张图片）；
 * 音色、基底形象、参考图等复杂选择统一从底部抽屉中完成。
 * 重新生成（RegenHumanModal）复用同一布局：标题改为「重新生成」，无顶部模式选项卡，从数字人卡片操作进入。
 */

export type HumanMode = 'text' | 'image' | 'derive' | 'regen'

const MODES: { id: HumanMode; label: string; placeholder: string }[] = [
  { id: 'text', label: '文生形象', placeholder: '描述人物的外貌、发型、服装与气质，例如：二十多岁的亚洲女性，黑色齐肩短发，米白色针织衫，笑容亲和，适合直播带货' },
  { id: 'image', label: '形象生成', placeholder: '补充希望保留或调整的特征，例如：保留参考图的五官与发型，换成职业西装，背景简洁干净' },
  { id: 'derive', label: '衍生形象', placeholder: '描述要在基底形象上做的变化，例如：换成冬季长款大衣，发型改为低马尾，其余特征保持一致' },
  { id: 'regen', label: '重新生成', placeholder: '可在原始描述基础上调整，例如：表情更自然，光线更柔和，保持原有服装' },
]
/** 新建数字人的模式选项卡：形象生成 / 衍生形象（文生形象已并入形象生成：参考图选填，未添加参考图时按形象描述生成；重新生成为独立弹窗） */
const CREATE_MODES = MODES.filter((m) => m.id === 'image' || m.id === 'derive')
/** 形象生成未添加参考图时的描述提示（同原文生形象） */
const TEXT_PLACEHOLDER = MODES[0].placeholder
const GENDERS = ['女', '男']
const HUMAN_TYPES = ['真人', '动漫角色', '动物', '其他']
/** 兼容历史数字人的旧风格值：写实归为真人，3D / 卡通 / 国风归为动漫角色。 */
const humanTypeOf = (value?: string) => {
  if (HUMAN_TYPES.includes(value ?? '')) return value!
  if (value === '写实') return '真人'
  if (value === '3D' || value === '卡通' || value === '国风') return '动漫角色'
  return '其他'
}
const MAX_REFS = 3
/** 模拟生成耗时（毫秒） */
const GEN_MS = 2400

type Ref = { id: string; name: string; src: string }
type Form = { name: string; desc: string; gender: string; age: string; look: string; voice: Voice | null; refs: Ref[]; base: Asset | null; result: string | null; tries: number; tags: string[] }

const VOICE_KINDS: Exclude<Kind, 'folder'>[] = ['voice']
const HUMAN_KINDS: Exclude<Kind, 'folder'>[] = ['human']
const REF_KINDS: Exclude<Kind, 'folder'>[] = ['image', 'video']
const REF_FILTER: PickerFilter = { groups: { 类型: ['图片', '视频'] }, test: (a, v) => v.includes(KIND_NAME[a.kind]) }

const blank = (): Form => ({ name: '', desc: '', gender: '女', age: '成年', look: '真人', voice: null, refs: [], base: null, result: null, tries: 0, tags: [] })
/** 衍生形象名称：「基底数字人名称 · 衍生数字人名称」 */
export const derivedName = (base: string, name: string) => `${base} · ${name}`
/** 选择基底形象时排除衍生形象（衍生只基于基底数字人） */
const isDerived = (a: Asset) => !!a.base
/** 形象图尺寸：示例形象图取原始尺寸，其余（本地上传等）按 16:9 */
const sizeOf = (src: string) => HUMAN_IMAGES.find((h) => h.src === src) ?? { w: 1920, h: 1080 }

/** 重新生成：按原数字人回填参数（新建时保存在 persona；示例数据按音色风格推断） */
function backfill(t: Asset, voices: Asset[]): Form {
  const p = t.persona
  const voiceName = p?.voice ?? t.style
  const hit = voices.find((v) => v.name === voiceName)
  return {
    ...blank(),
    name: t.name,
    desc: t.desc ?? `${t.name}，${t.style ?? '亲和'}风格的数字人形象，正面半身，自然光，适合口播与直播讲解`,
    gender: p?.gender ?? (/男/.test(t.style ?? '') ? '男' : '女'),
    age: humanAgeOf(p?.age),
    look: humanTypeOf(p?.look),
    voice: hit ? voiceOf(hit) : voiceName ? { id: `v:${t.id}`, name: voiceName, sub: t.lang } : null,
  }
}

type ShellProps = { open: boolean; onClose: () => void; parent?: string | null; mode?: HumanMode; base?: Asset | null; context?: string; onCreated?: (a: Asset) => void }

/** 新建数字人：形象生成 / 衍生形象；derive 模式可传入基底形象（旧入口传入的 text 模式按形象生成打开） */
export default function CreateHumanModal({ mode = 'image', ...rest }: Omit<ShellProps, 'mode'> & { mode?: Exclude<HumanMode, 'regen'> }) {
  return <Shell mode={mode === 'text' ? 'image' : mode} {...rest} />
}

/** 重新生成：独立弹窗（布局与新建数字人一致），回填目标数字人参数，保存后替换原形象 */
export function RegenHumanModal({ target, open, onClose, onCreated }: { target: Asset | null; open: boolean; onClose: () => void; onCreated?: (a: Asset) => void }) {
  return <Shell open={open} onClose={onClose} mode="regen" base={target} onCreated={onCreated} />
}

function Shell({ open, onClose, parent = null, mode = 'image', base = null, context, onCreated }: ShellProps) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const [session, setSession] = useState(0)
  // 关闭动画期间保留最后一次传入的数字人
  const [last, setLast] = useState(base)
  useEffect(() => void (base && setLast(base)), [base])
  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
      setSession((n) => n + 1)
    } else if (mounted) {
      setClosing(true)
      const t = setTimeout(() => setMounted(false), 160)
      return () => clearTimeout(t)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!mounted) return null
  return createPortal(<Creator key={session} closing={closing} onClose={onClose} parent={parent} mode={mode} base={base ?? last} context={context} onCreated={onCreated} />, document.body)
}

function Creator({ closing, onClose, parent, mode: initMode, base: initBase, context, onCreated }: { closing: boolean; onClose: () => void; parent: string | null; mode: HumanMode; base: Asset | null; context?: string; onCreated?: (a: Asset) => void }) {
  const { items } = useAssets()
  const voices = useMemo(() => items.filter((a) => a.kind === 'voice' && !a.deletedAt), [items])
  // 重新生成弹窗：只处理入口传入的数字人，不显示模式选项卡
  const regenOnly = initMode === 'regen'
  const [target] = useState<Asset | null>(() => (regenOnly ? initBase : null))
  const [mode, setMode] = useState<HumanMode>(initMode)
  const [forms, setForms] = useState<Record<HumanMode, Form>>(() => ({
    text: blank(),
    image: blank(),
    derive: initBase && initMode === 'derive' ? { ...blank(), base: initBase, ...(initBase.persona && { gender: initBase.persona.gender, age: humanAgeOf(initBase.persona.age), look: humanTypeOf(initBase.persona.look) }) } : blank(),
    regen: target ? backfill(target, voices) : blank(),
  }))
  const [busy, setBusy] = useState<Partial<Record<HumanMode, number>>>({})
  const [drawer, setDrawer] = useState<'voice' | 'base' | 'refs' | 'tags' | null>(null)
  const [leaving, setLeaving] = useState(false)
  const timers = useRef<number[]>([])
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => () => timers.current.forEach(clearInterval), [])

  const f = forms[mode]
  const meta = MODES.find((m) => m.id === mode)!
  const title = regenOnly ? '重新生成' : '新建数字人'
  const derive = mode === 'derive'
  const patch = (p: Partial<Form>, m: HumanMode = mode) => setForms((s) => ({ ...s, [m]: { ...s[m], ...p } }))
  const dirty = (Object.keys(forms) as HumanMode[]).some((m) => m !== 'regen' && (forms[m].name || forms[m].desc || forms[m].voice || forms[m].refs.length || forms[m].result)) || !!forms.regen.result
  const requestClose = () => (dirty ? setLeaving(true) : onClose())

  // 抽屉 / 确认弹窗打开时，Esc 只关闭上层
  const top = !drawer && !leaving
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => void (document.body.style.overflow = prev)
  }, [])
  useEffect(() => {
    if (!top) return
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && requestClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /** 生成前置条件（各模式的形象来源） */
  const source = mode === 'text' ? (f.desc.trim() ? null : '填写形象描述') : mode === 'image' ? (f.refs.length || f.desc.trim() ? null : '上传参考图或填写形象描述') : mode === 'derive' ? (f.base ? null : '选择基底形象') : target ? null : '重生成对象'
  const missing = [!f.name.trim() && '填写名称', !f.voice && '选择音色', source].filter((x): x is string => !!x)
  const progress = busy[mode]
  const generating = progress !== undefined

  const generate = () => {
    if (source || generating) return
    const m = mode
    const exclude = m === 'derive' ? forms.derive.base?.src : m === 'regen' ? target?.src : undefined
    const t0 = performance.now()
    setBusy((b) => ({ ...b, [m]: 0 }))
    const id = window.setInterval(() => {
      const p = Math.min(100, Math.round(((performance.now() - t0) / GEN_MS) * 100))
      if (p < 100) return setBusy((b) => ({ ...b, [m]: p }))
      clearInterval(id)
      setBusy(({ [m]: _, ...rest }) => rest)
      setForms((s) => {
        const cur = s[m]
        return { ...s, [m]: { ...cur, result: pickHumanImage(cur, cur.tries, exclude).src, tries: cur.tries + 1 } }
      })
    }, 80)
    timers.current.push(id)
  }

  const save = () => {
    if (missing.length || !f.result) return
    const persona = { gender: f.gender, age: f.age, look: f.look, voice: f.voice!.name }
    const { w, h } = sizeOf(f.result)
    const name = derive && f.base ? derivedName(f.base.name, f.name.trim()) : f.name.trim()
    const fields = { name, src: f.result, w, h, desc: f.desc.trim(), style: f.voice!.name, persona }
    let made: Asset
    if (mode === 'regen' && target) {
      patchAsset(target.id, fields)
      made = { ...target, ...fields }
      toast.success(`已更新数字人「${fields.name}」`)
    } else {
      // 衍生形象与基底同目录，收纳在基底卡片内
      ;[made] = addAssets([{ root: 'human', parent: derive && f.base ? f.base.parent : parent, kind: 'human', lang: derive && f.base?.lang ? f.base.lang : '中文', ...(derive && f.base && { base: f.base.id }), ...fields, tags: f.tags.length ? f.tags : undefined }])
      toast.success(`已创建数字人「${fields.name}」`)
    }
    onCreated?.(made)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true" aria-label={title}>
      {/* 遮罩与系统弹窗一致：60% 黑 + 背景模糊 */}
      <div className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-150 ${closing ? 'opacity-0' : 'opacity-100'}`} />
      <div ref={panel} tabIndex={-1} className={`anim-fade-up absolute inset-6 flex overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-4)] outline-none transition-[opacity,transform] duration-150 ${closing ? 'scale-[.98] opacity-0' : ''}`}>
        {/* ---------- 左：配置表单 45% ---------- */}
        <section className="flex w-[45%] min-w-0 shrink-0 flex-col">
          <header className="shrink-0 px-8 pt-7">
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">{title}</h2>
            <p className="mt-1 text-[12px] text-fg-3">{context ?? (regenOnly ? '调整参数后重新生成，保存后替换原形象' : '生成满意的形象后保存到数字人库')}</p>
          </header>
          {!regenOnly && (
            <div className="shrink-0 px-8 pt-5">
              <UnderlineTabs tabs={CREATE_MODES.map((m) => m.label)} value={CREATE_MODES.findIndex((m) => m.id === mode)} onChange={(i) => setMode(CREATE_MODES[i].id)} />
            </div>
          )}
          {/* 顶部来源卡片（参考图 / 基底形象等）与下方表单统一使用 FIELD_GAP 间距 */}
          <div key={mode} className="scroll-hover anim-fade-up flex min-h-0 flex-1 flex-col overflow-y-auto px-8 pt-6 pb-8" style={{ gap: FIELD_GAP }}>
            {mode === 'image' && (
              <RefSlots refs={f.refs} onAdd={() => setDrawer('refs')} onRemove={(id) => patch({ refs: f.refs.filter((r) => r.id !== id) })} />
            )}
            {mode === 'derive' && (
              <Trigger
                onClick={() => setDrawer('base')}
                lead={f.base ? <img src={f.base.src} alt="" draggable={false} className="aspect-[7/4] w-24 rounded-sm object-cover" /> : <Lead><User size={24} /></Lead>}
                title={f.base?.name ?? '选择基底形象'}
                required
                sub={f.base ? '在该形象基础上衍生新形象' : '从数字人库中选择一个已有形象'}
                action={f.base ? '更换' : '选择'}
                filled={!!f.base}
              />
            )}
            {mode === 'regen' && (
              <Block label="重生成对象">
                {target ? (
                  <div className="flex items-center gap-4 rounded-md bg-surface-2 p-3">
                    <img src={target.src} alt="" draggable={false} className="aspect-[7/4] w-24 rounded-sm object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-[14px] font-semibold">{target.name}</span>
                        <Tag tone="blue">原形象</Tag>
                      </div>
                      <p className="mt-1 truncate text-[12px] text-fg-3">已回填原始参数，可调整后重新生成</p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-[12px] text-fg-3">
                      <Lock size={16} />
                      不可更换
                    </span>
                  </div>
                ) : (
                  <div className="rounded-md bg-surface-2 p-4 text-[13px] text-fg-3">数字人库中还没有可重新生成的形象</div>
                )}
              </Block>
            )}

            {/* 自建全屏弹窗：与 Modal 一致，表单使用内嵌标签；字段与下方卡片统一使用 FIELD_GAP 间距 */}
            <div className="flex flex-col" style={{ gap: FIELD_GAP }}>
              <FieldLayout value="inline">
                {derive ? (
                  <div className="flex flex-col gap-1.5">
                    <Field label="衍生名称" required max={20} placeholder="例如：冬季大衣" value={f.name} onChange={(v) => patch({ name: v })} />
                    {/* 衍生形象保存名称：基底名称 · 衍生名称 */}
                    <p className="truncate text-[12px] text-fg-3">
                      保存为「<span className="text-fg-2">{derivedName(f.base?.name ?? '基底形象名称', f.name.trim() || '衍生名称')}</span>」
                    </p>
                  </div>
                ) : (
                  <Field label="名称" required max={20} placeholder="例如：凌 · 虚拟主播" value={f.name} onChange={(v) => patch({ name: v })} />
                )}
                <Field kind="textarea" rows={5} label="形象描述" required={mode === 'text' || (mode === 'image' && !f.refs.length)} max={500} placeholder={mode === 'image' && !f.refs.length ? TEXT_PLACEHOLDER : meta.placeholder} value={f.desc} onChange={(v) => patch({ desc: v })} />
              </FieldLayout>

              <div className="flex flex-col gap-3 rounded-md bg-surface-2 p-4">
                <Pills label="类型" options={HUMAN_TYPES} value={f.look} onChange={(v) => patch({ look: v })} />
                {(f.look === '真人' || f.look === '动漫角色') && (
                  <>
                    <Pills label="性别" options={GENDERS} value={f.gender} onChange={(v) => patch({ gender: v })} />
                    <Pills label="年龄段" options={[...HUMAN_AGES]} value={f.age} onChange={(v) => patch({ age: v })} />
                  </>
                )}
              </div>

              <Trigger
                onClick={() => setDrawer('voice')}
                lead={
                  <Lead tone={f.voice ? 'accent' : undefined} round>
                    <AudioWaveform size={24} />
                  </Lead>
                }
                title={f.voice?.name ?? '选择音色'}
                required
                sub={f.voice ? f.voice.sub || '已选择音色' : '从素材库选择或本地上传音色样本'}
                action={f.voice ? '更换' : '选择'}
                filled={!!f.voice}
              />
              {/* 标签：与上传素材一致，点击「添加标签」唤起打标签抽屉（重新生成沿用原形象标签，不在此编辑） */}
              {!regenOnly && <DraftTagField value={f.tags} onChange={(tags) => patch({ tags })} onOpenDrawer={() => setDrawer('tags')} />}
            </div>
          </div>
          <footer className="flex shrink-0 items-center justify-between gap-4 px-8 py-5">
            <span className="min-w-0 truncate text-[12px] text-fg-3">{source ? `生成前请${source}` : generating ? (regenOnly ? '正在生成，请稍候' : '正在生成，可切换模式继续编辑') : '生成结果将在右侧预览'}</span>
            {/* 由外层捕获点击（禁用态按钮不会触发） */}
            <span onClick={generate} className="shrink-0">
              <CreditBtn label={generating ? '生成中…' : f.result ? '再次生成' : '生成形象'} cost={20} disabled={!!source || generating} />
            </span>
          </footer>
        </section>

        {/* ---------- 右：实时预览 55% ---------- */}
        <section className="flex min-w-0 flex-1 p-3 pl-0">
          <div className="dot-grid relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-md bg-surface-2">
            <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold">实时预览</span>
                <Tag tone="blue">{meta.label}</Tag>
              </div>
              <Btn v="secondary" s="sm" aria-label="关闭" title="关闭" onClick={requestClose} className="w-8 !px-0">
                <X size={16} />
              </Btn>
            </div>
            <Preview mode={mode} f={f} target={target} progress={progress} />
            <div className="flex shrink-0 items-center justify-between gap-4 px-5 pb-5">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <Tag>{f.gender}</Tag>
                <Tag>{f.age}</Tag>
                <Tag>{f.look}</Tag>
                <Tag tone={f.voice ? 'accent' : 'neutral'}>{f.voice ? f.voice.name : '未选音色'}</Tag>
              </div>
              {f.result && !generating && (
                <div className="flex shrink-0 items-center gap-3">
                  {missing.length > 0 && <span className="text-[12px] text-fg-3">保存前还需{missing.join('、')}</span>}
                  <Btn disabled={missing.length > 0} onClick={save}>
                    保存并使用
                  </Btn>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <VoiceDrawer open={drawer === 'voice'} onClose={() => setDrawer(null)} current={f.voice} onPick={(v) => patch({ voice: v })} />
      <AssetTagDrawer open={drawer === 'tags'} value={f.tags} onChange={(tags) => patch({ tags })} title={f.name.trim() || title} onClose={() => setDrawer(null)} />
      <BaseDrawer
        open={drawer === 'base'}
        onClose={() => setDrawer(null)}
        current={f.base}
        onPick={(a) => patch({ base: a, ...(a.persona && { gender: a.persona.gender, age: humanAgeOf(a.persona.age), look: humanTypeOf(a.persona.look) }), voice: f.voice ?? (voices.find((v) => v.name === a.style) ? voiceOf(voices.find((v) => v.name === a.style)!) : null), result: null }, 'derive')}
      />
      <RefDrawer open={drawer === 'refs'} onClose={() => setDrawer(null)} value={forms.image.refs} onConfirm={(refs) => patch({ refs }, 'image')} />
      <ConfirmModal open={leaving} onClose={() => setLeaving(false)} onConfirm={() => (setLeaving(false), onClose())} tone="warning" title={regenOnly ? '放弃本次重新生成？' : '放弃本次创建？'} desc={regenOnly ? '生成结果不会保存，原形象保持不变。' : '已填写的内容和生成结果不会保存。'} confirm="放弃" cancel="继续编辑" />
    </div>
  )
}

/* ================= 预览区 ================= */
/** 所有模式都只展示生成后的形象图（参考图、基底形象、原形象均不在预览区展示） */
function Preview({ mode, f, target, progress }: { mode: HumanMode; f: Form; target: Asset | null; progress?: number }) {
  // 形象图为设定图（特写 + 三视图，约 7:4），完整展示不裁切
  const frame = 'relative aspect-[7/4] w-full max-w-[1080px] overflow-hidden rounded-md shadow-[var(--shadow-3)]'
  let body: ReactNode
  if (progress !== undefined)
    body = (
      <div className={`${frame} skeleton`}>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <ProgressRing value={progress} size={64} />
          <div className="text-center">
            <p className="text-[16px] font-semibold">正在生成形象</p>
            <p className="num mt-1 text-[12px] text-fg-3">{progress}%</p>
          </div>
        </div>
      </div>
    )
  else if (f.result)
    body = (
      <div key={f.result} className={`${frame} anim-fade-up bg-surface`}>
        <img src={f.result} alt={f.name || '生成结果'} draggable={false} className="size-full object-contain" />
        <span className="absolute top-3 left-3">
          <Tag tone="success">生成结果</Tag>
        </span>
      </div>
    )
  else if (mode === 'regen') body = <Empty icon={<RefreshCw size={32} />} title={target ? `重新生成「${target.name}」` : '重新生成形象'} desc="调整左侧参数后点击「生成形象」，生成结果将在此展示" />
  else if (mode === 'image') body = <Empty icon={<ImageIcon size={32} />} title={f.refs.length ? `已添加 ${f.refs.length} 张参考图` : '添加参考图或填写形象描述'} desc={f.refs.length ? '完善名称与音色后点击「生成形象」，生成结果将在此展示' : `参考图选填，最多 ${MAX_REFS} 张，人物正脸、光线均匀的照片效果更好`} />
  else if (mode === 'derive') body = <Empty icon={<Sparkles size={32} />} title={f.base ? `基于「${f.base.name}」衍生` : '在左侧选择基底形象'} desc={f.base ? '描述要做的变化后点击「生成形象」，生成结果将在此展示' : '衍生形象会保留基底的核心面部特征'} />
  else body = <Empty icon={<User size={32} />} title="描述你想要的数字人" desc="填写形象描述并设置特征后，点击「生成形象」" />
  return <div className="flex min-h-0 flex-1 items-center justify-center p-8">{body}</div>
}

function Empty({ icon, title, desc }: { icon: ReactNode; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="grid size-20 place-items-center rounded-full bg-surface-3 text-fg-3">{icon}</span>
      <p className="mt-4 text-[16px] font-semibold">{title}</p>
      <p className="mt-1 text-[12px] text-fg-3">{desc}</p>
    </div>
  )
}

/* ================= 表单小组件 ================= */
function Block({ label, required, extra, children }: { label: string; required?: boolean; extra?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[12px] text-fg-2">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </span>
        {extra}
      </div>
      {children}
    </div>
  )
}

/** 胶囊单选 */
function Pills({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3" role="radiogroup" aria-label={label}>
      <span className="w-12 shrink-0 text-[12px] text-fg-3">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Btn key={o} s="sm" role="radio" aria-checked={o === value} v={o === value ? 'primary' : 'secondary'} onClick={() => onChange(o)} className="min-w-14 !rounded-full">
            {o}
          </Btn>
        ))}
      </div>
    </div>
  )
}

function Lead({ children, tone, round }: { children: ReactNode; tone?: 'accent'; round?: boolean }) {
  return <span className={`grid size-12 shrink-0 place-items-center ${round ? 'rounded-full' : 'rounded-sm'} ${tone ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-fg-3'}`}>{children}</span>
}

/** 选择触发卡片：未选为引导态，已选展示名称并可更换 */
const press = (fn: () => void) => (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), fn())
function Trigger({ lead, title, sub, action, filled, required, onClick }: { lead: ReactNode; title: string; sub: string; action: string; filled: boolean; required?: boolean; onClick: () => void }) {
  return (
    <div role="button" tabIndex={0} onClick={onClick} onKeyDown={press(onClick)} className="group/t flex cursor-pointer items-center gap-4 rounded-md bg-surface-2 p-3 transition-colors duration-200 outline-none hover:bg-surface-3 focus-visible:shadow-[var(--shadow-focus)]">
      {lead}
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[14px] ${filled ? 'font-semibold text-fg' : 'text-fg-2'}`}>
          {title}
          {required && <span className="ml-0.5 font-normal text-danger">*</span>}
        </p>
        <p className="mt-0.5 truncate text-[12px] text-fg-3">{sub}</p>
      </div>
      <span className={`flex shrink-0 items-center gap-1 text-[13px] font-semibold ${filled ? 'text-fg-2 group-hover/t:text-fg' : 'text-accent'}`}>
        {!filled && <Plus size={16} />}
        {action}
      </span>
    </div>
  )
}

/** 参考图槽位：已选缩略图（可移除）+ 添加入口 */
function RefSlots({ refs, onAdd, onRemove }: { refs: Ref[]; onAdd: () => void; onRemove: (id: string) => void }) {
  if (!refs.length) return <Trigger onClick={onAdd} lead={<Lead><ImageIcon size={24} /></Lead>} title="添加参考图" sub={`选填，最多 ${MAX_REFS} 张，支持素材库选择或本地上传`} action="添加" filled={false} />
  return (
    <div className="grid grid-cols-3 gap-2">
      {refs.map((r) => (
        <div key={r.id} className="group/r relative aspect-square overflow-hidden rounded-md bg-surface-2">
          <img src={r.src} alt={r.name} draggable={false} className="size-full object-cover" />
          <span className="absolute top-1.5 right-1.5 rounded-xs bg-[var(--glass)] opacity-0 transition-opacity group-hover/r:opacity-100">
            <IconBtn n="x" label="移除" tone="danger" onClick={() => onRemove(r.id)} />
          </span>
        </div>
      ))}
      {refs.length < MAX_REFS && (
        <div role="button" tabIndex={0} onClick={onAdd} onKeyDown={press(onAdd)} className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md bg-surface-2 text-fg-3 transition-colors outline-none hover:bg-surface-3 hover:text-fg focus-visible:shadow-[var(--shadow-focus)]">
          <Plus size={20} />
          <span className="text-[12px]">继续添加</span>
          <span className="num text-[12px]">{refs.length} / {MAX_REFS}</span>
        </div>
      )}
    </div>
  )
}

/* ================= 底部抽屉 ================= */
/** 底部抽屉内容骨架（标题 + 选项卡 + 工具 / 内容 / 底部），资产库内的选择抽屉共用 */
export function Sheet({ title, tabs, tab = 0, onTab, tools, foot, onClose, children }: { title: string; tabs?: string[]; tab?: number; onTab?: (i: number) => void; tools?: ReactNode; foot?: ReactNode; onClose: () => void; children: ReactNode }) {
  return (
    <div className="flex h-[66vh] min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-8 border-b border-line px-6 pb-3">
        <h3 className="text-[16px] font-bold tracking-[-0.015em]">{title}</h3>
        {tabs && onTab && <UnderlineTabs tabs={tabs} value={tab} onChange={onTab} />}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {tools}
          {tools && <span className="mx-1 h-5 w-px bg-line-2" />}
          <Btn v="ghost" s="sm" aria-label="关闭" title="关闭" onClick={onClose} className="w-8 !px-0">
            <X size={16} />
          </Btn>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">{children}</div>
      {foot && <footer className="flex shrink-0 flex-wrap items-center justify-start gap-x-4 gap-y-2 border-t border-line px-6 py-4">{foot}</footer>}
    </div>
  )
}

/** 本地上传：虚线拖拽区，点击调起系统文件选择 */
function UploadArea({ accept, multiple, title, hint, onFiles, children }: { accept: string; multiple?: boolean; title: string; hint: string; onFiles: (files: File[]) => void; children?: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const open = () => input.current?.click()
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
      <div
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={press(open)}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), onFiles([...e.dataTransfer.files]))}
        className={`flex min-h-60 flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed text-center transition-colors duration-200 outline-none focus-visible:shadow-[var(--shadow-focus)] ${over ? 'border-accent bg-accent-soft' : 'border-line-2 hover:bg-surface-2'}`}
      >
        <span className={`grid size-16 place-items-center rounded-full transition-colors ${over ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
          <CloudUpload size={32} />
        </span>
        <p className="mt-4 text-[16px] font-semibold">{over ? '松开即可上传' : title}</p>
        <p className="mt-1 text-[12px] text-fg-3">{hint}</p>
      </div>
      {children}
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => (onFiles([...(e.target.files ?? [])]), (e.target.value = ''))} />
    </div>
  )
}

export function VoiceDrawer({ open, onClose, current, onPick }: { open: boolean; onClose: () => void; current: Voice | null; onPick: (v: Voice) => void }) {
  const [tab, setTab] = useState(0)
  const voiceBrowse = useVoiceBrowse(open)
  const pick = (v: Voice) => (onPick(v), onClose())
  // 上传音色 Tab：音频文件 + 音色名称 / 音色描述 / 音色分类（与在线录音 · 录制完成一致）
  type UpFile = NonNullable<Awaited<ReturnType<typeof readMaterial>>>
  const [upFile, setUpFile] = useState<UpFile | null>(null)
  const [upName, setUpName] = useState('')
  const [upDesc, setUpDesc] = useState('')
  const [upTags, setUpTags] = useState<VoiceTags>({})
  const [upTried, setUpTried] = useState(false)
  const upSaved = useRef(false)
  const upInput = useRef<HTMLInputElement>(null)
  const [upOver, setUpOver] = useState(false)
  useEffect(() => {
    if (!open) return
    setUpFile(null)
    setUpName('')
    setUpDesc('')
    setUpTags({})
    setUpTried(false)
    upSaved.current = false
  }, [open])
  // 在线录音 Tab：内容与交互同素材库 · 在线录音弹窗，保存至素材库并直接选用为当前音色
  const rec = useVoiceRecorder({ active: open && tab === 2, parent: null, place: '素材库', onClose, onSaved: (a) => onPick(voiceOf(a)), primaryFirst: true })
  const closeDrawer = () => {
    if (upFile?.file && !upSaved.current) URL.revokeObjectURL(upFile.file)
    rec.close()
  }
  const b = useLibraryBrowser({
    root: 'material',
    kinds: VOICE_KINDS,
    ...voiceBrowse,
    current: current?.id,
    onPick: (a) => pick(voiceOf(a)),
  })
  const upload = async (files: File[]) => {
    const file = files.find((x) => x.type.startsWith('audio/'))
    if (!file) return toast.warning('请上传 MP3、WAV 等音频文件')
    const m = await readMaterial(file)
    if (!m) return toast.error('音频读取失败，请换一个文件')
    if (upFile?.file && !upSaved.current) URL.revokeObjectURL(upFile.file)
    setUpFile(m)
    if (!upName.trim()) setUpName(m.name.slice(0, NAME_MAX))
    toast.success(`已选择音频「${m.name}」`)
  }
  const saveUpload = () => {
    if (!upFile) return
    const n = upName.trim()
    if (!n || missingTags(upTags).length) return setUpTried(true)
    const [added] = addAssets([
      {
        root: 'material',
        parent: null,
        kind: 'voice',
        name: n,
        desc: upDesc.trim() || undefined,
        file: upFile.file,
        duration: upFile.duration,
        format: upFile.format,
        wave: upFile.wave,
        ...voiceTagFields(upTags),
      },
    ])
    upSaved.current = true
    toast.success(`「${n}」已保存至「素材库」`)
    pick(voiceOf(added))
  }
  return (
    <Drawer open={open} onClose={closeDrawer} side="bottom" label="选择音色">
      <Sheet
        title="选择音色"
        tabs={['素材库选择', '上传音色', '在线录音']}
        tab={tab}
        onTab={setTab}
        tools={tab === 0 ? b.tools : undefined}
        foot={
          tab === 1 ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Btn disabled={!upFile} onClick={saveUpload}>
                  <CheckIcon size={16} />
                  保存
                </Btn>
                <Btn v="ghost" onClick={closeDrawer}>
                  取消
                </Btn>
              </div>
              <span className="ml-auto min-w-0 text-sm text-fg-2">{upFile ? '保存至「素材库」' : '上传音频并填写音色信息后即可保存'}</span>
            </>
          ) : tab === 2 ? (
            <>
              <div className="flex flex-wrap items-center gap-2">{rec.actions}</div>
              <span className="ml-auto min-w-0 text-sm text-fg-2">{rec.note}</span>
            </>
          ) : undefined
        }
        onClose={closeDrawer}
      >
        {tab === 0 ? (
          b.body
        ) : tab === 1 ? (
          <div className="scroll-hover flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 py-4">
            <div className="flex w-full max-w-140 flex-col" style={{ gap: FIELD_GAP }}>
              <VoiceMetaForm name={upName} onName={setUpName} desc={upDesc} onDesc={setUpDesc} tags={upTags} onTags={setUpTags} tried={upTried} />
              {upFile ? (
                <div className="flex items-center gap-4 rounded-lg bg-surface-2 px-5 py-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                    <AudioWaveform size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-fg">{upName.trim() || upFile.name}</div>
                    <div className="num mt-0.5 text-[12px] text-fg-3">
                      {upFile.format ?? 'AUDIO'} · {fmtDur(upFile.duration)}
                    </div>
                  </div>
                  <Btn v="secondary" s="sm" onClick={() => upInput.current?.click()}>
                    <RefreshCw size={14} />
                    重新上传
                  </Btn>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => upInput.current?.click()}
                  onKeyDown={press(() => upInput.current?.click())}
                  onDragOver={(e) => (e.preventDefault(), setUpOver(true))}
                  onDragLeave={() => setUpOver(false)}
                  onDrop={(e) => (e.preventDefault(), setUpOver(false), void upload([...e.dataTransfer.files]))}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed py-6 text-center transition-colors duration-200 outline-none focus-visible:shadow-[var(--shadow-focus)] ${upOver ? 'border-accent bg-accent-soft' : 'border-line-2 hover:bg-surface-2'}`}
                >
                  <span className={`grid size-12 place-items-center rounded-full transition-colors ${upOver ? 'bg-accent text-white' : 'bg-accent-soft text-accent'}`}>
                    <CloudUpload size={24} />
                  </span>
                  <p className="mt-2.5 text-[14px] font-semibold">{upOver ? '松开即可上传' : '点击或拖拽音频到此处上传'}</p>
                  <p className="mt-1 text-[12px] text-fg-3">支持 MP3 / WAV / M4A，建议 10 – 60 秒清晰人声</p>
                </div>
              )}
              <input ref={upInput} type="file" accept="audio/*" hidden onChange={(e) => (void upload([...(e.target.files ?? [])]), (e.target.value = ''))} />
            </div>
          </div>
        ) : (
          <div className="scroll-hover min-h-0 flex-1 overflow-y-auto px-6 py-2">{rec.studio}</div>
        )}
      </Sheet>
    </Drawer>
  )
}

function BaseDrawer({ open, onClose, current, onPick }: { open: boolean; onClose: () => void; current: Asset | null; onPick: (a: Asset) => void }) {
  const b = useLibraryBrowser({ root: 'human', kinds: HUMAN_KINDS, hide: isDerived, current: current?.id, onPick: (a) => (onPick(a), onClose()) })
  return (
    <Drawer open={open} onClose={onClose} side="bottom" label="选择基底形象">
      <Sheet title="选择基底形象" tools={b.tools} onClose={onClose}>
        {b.body}
      </Sheet>
    </Drawer>
  )
}

function RefDrawer({ open, onClose, value, onConfirm }: { open: boolean; onClose: () => void; value: Ref[]; onConfirm: (refs: Ref[]) => void }) {
  const [tab, setTab] = useState(0)
  const [picked, setPicked] = useState<Ref[]>(value)
  const [local, setLocal] = useState<Ref[]>([])
  useEffect(() => void (open && setPicked(value)), [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const full = picked.length >= MAX_REFS
  const add = (list: Ref[]) => {
    const room = MAX_REFS - picked.length
    if (room <= 0) return toast.warning(`最多选择 ${MAX_REFS} 张参考图`)
    if (list.length > room) toast.warning(`最多选择 ${MAX_REFS} 张，已保留前 ${room} 张`)
    setPicked((s) => [...s, ...list.slice(0, room)])
  }
  const b = useLibraryBrowser({
    root: 'material',
    kinds: REF_KINDS,
    filter: REF_FILTER,
    sel: picked.map((r) => r.id),
    onToggle: (a, on) => (on ? add([{ id: a.id, name: a.name, src: a.src ?? '' }]) : setPicked((s) => s.filter((r) => r.id !== a.id))),
  })
  const upload = async (files: File[]) => {
    const imgs = files.filter((x) => x.type.startsWith('image/'))
    if (!imgs.length) return toast.warning('请上传 JPG、PNG 等图片文件')
    const read = (await Promise.all(imgs.slice(0, MAX_REFS).map(readMaterial))).filter((m): m is NonNullable<typeof m> => !!m).map((m) => ({ id: uid('r'), name: m.name, src: m.src ?? '' }))
    setLocal((s) => [...read, ...s])
    add(read)
  }
  const foot = (
    <>
      <div className="flex flex-wrap gap-2">
        <Btn onClick={() => (onConfirm(picked), onClose())}>确认</Btn>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
      </div>
      <div className="ml-auto flex min-w-0 flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          {Array.from({ length: MAX_REFS }, (_, i) => {
            const r = picked[i]
            return r ? (
              <span key={r.id} className="group/p relative size-10 overflow-hidden rounded-sm bg-surface-2">
                <img src={r.src} alt={r.name} draggable={false} className="size-full object-cover" />
                <span className="absolute inset-0 grid place-items-center bg-[var(--glass)] opacity-0 transition-opacity group-hover/p:opacity-100">
                  <IconBtn n="x" label={`移除${r.name}`} onClick={() => setPicked((s) => s.filter((x) => x.id !== r.id))} />
                </span>
              </span>
            ) : (
              <span key={i} className="size-10 rounded-sm bg-surface-2" />
            )
          })}
        </div>
        <span className="truncate text-[13px] text-fg-3">
          已选择 <span className="num font-medium text-fg">{picked.length}</span> / {MAX_REFS} 张{full && '（已达上限）'}
        </span>
      </div>
    </>
  )
  return (
    <Drawer open={open} onClose={onClose} side="bottom" label="选择参考图">
      <Sheet title="选择参考图" tabs={['素材库选择', '本地上传']} tab={tab} onTab={setTab} tools={tab === 0 ? b.tools : undefined} foot={foot} onClose={onClose}>
        {tab === 0 ? (
          b.body
        ) : (
          <UploadArea accept="image/*" multiple title="点击或拖拽图片到此处上传" hint={`支持 JPG / PNG / WEBP，可多选，最多 ${MAX_REFS} 张；人物正脸、光线均匀效果更好`} onFiles={upload}>
            {local.length > 0 && (
              <div className="grid grid-cols-6 gap-2">
                {local.map((r) => {
                  const on = picked.some((x) => x.id === r.id)
                  const flip = () => (on ? setPicked((s) => s.filter((x) => x.id !== r.id)) : add([r]))
                  return (
                    <div key={r.id} role="checkbox" aria-checked={on} tabIndex={0} onClick={flip} onKeyDown={press(flip)} className={`relative aspect-square cursor-pointer overflow-hidden rounded-md bg-surface-2 outline-none transition-shadow focus-visible:shadow-[var(--shadow-focus)] ${on ? 'shadow-[var(--glow-accent)]' : 'opacity-60 hover:opacity-100'}`}>
                      <img src={r.src} alt={r.name} draggable={false} className="size-full object-cover" />
                      {on && (
                        <span className="absolute top-1.5 left-1.5">
                          <Tag tone="accent">已选</Tag>
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </UploadArea>
        )}
      </Sheet>
    </Drawer>
  )
}
