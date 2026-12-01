import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, CreditBtn, History, Loader2, Plus, SlidersHorizontal, UploadIcon, WxMaterialLibrary, X, toast } from '@/aurora-kit'
import BaseModelLabel from '@/components/BaseModelLabel'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import { COUNTS, MAX_REFS, RATIOS, RESOLUTIONS, SIZE_MAX, SIZE_MIN, costOf, dims, fmtClock, ratioOf, type Draft, type Ratio, type Res, type Task } from './store'

/** AI 生图使用的模型（不可选择，仅在参数栏左侧展示） */
const MODEL = 'GPT image 2.0'

/** 点击外部关闭 */
function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const on = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('pointerdown', on)
    window.addEventListener('keydown', key)
    return () => (window.removeEventListener('pointerdown', on), window.removeEventListener('keydown', key))
  }, [open, close])
  return ref
}

/** 高度平滑展开 / 收起（grid-rows 0fr ↔ 1fr，300ms） */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div aria-hidden={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-ui8)] ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

const chip = (open: boolean) => `flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors duration-200 ${open ? 'bg-surface-3 text-fg' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'}`
const pop = 'anim-fade-up absolute bottom-full left-0 z-30 mb-2 rounded-md bg-surface-3 shadow-[var(--shadow-4)]'

/** 选项按钮组（参数设置浮层内） */
function Options<T extends string | number>({ label, value, options, onChange, cols, render = (o) => String(o) }: { label: string; value: T | null; options: readonly T[]; onChange: (v: T) => void; cols: number; render?: (o: T, on: boolean) => ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="mb-2 text-[11px] text-fg-3">{label}</div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {options.map((o) => {
          const on = o === value
          return (
            <button key={o} role="radio" aria-checked={on} onClick={() => onChange(o)} className={`num flex h-8 items-center justify-center gap-1.5 rounded-xs px-1.5 text-[12px] font-medium transition-colors ${on ? 'bg-accent text-white' : 'bg-surface-2 text-fg-2 hover:text-fg'}`}>
              {render(o, on)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** 比例示意框：按宽高比缩放到 14px 方框内 */
function RatioGlyph({ r }: { r: Ratio }) {
  const { w, h } = ratioOf(r)
  const k = 14 / Math.max(w, h)
  return (
    <span aria-hidden className="grid size-3.5 shrink-0 place-items-center">
      <span className="rounded-xs border-[1.5px] border-current" style={{ width: Math.max(4, w * k), height: Math.max(4, h * k) }} />
    </span>
  )
}

/** 参数设置：胶囊按钮显示参数摘要，向上展开为分组选项（比例 / 清晰度 / 分辨率 / 生成数量） */
function ParamsPill({ draft, onDraft }: { draft: Draft; onDraft: (d: Draft) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => onDraft({ ...draft, [k]: v })
  const summary = [draft.ratio, draft.res, `${draft.w}×${draft.h}`, `${draft.count} 张`].filter(Boolean).join(' · ')
  // 比例 / 清晰度：选择后按二者回显分辨率；另一项未选择时（手动修改过分辨率）取默认值
  const pickRatio = (ratio: Ratio) => {
    const res: Res = draft.res ?? '1K'
    onDraft({ ...draft, ratio, res, ...dims(ratio, res) })
  }
  const pickRes = (res: Res) => {
    const ratio: Ratio = draft.ratio ?? '16:9'
    onDraft({ ...draft, ratio, res, ...dims(ratio, res) })
  }
  // 手动修改宽 / 高：比例与清晰度取消选择
  const setSize = (k: 'w' | 'h', v: string) => onDraft({ ...draft, ratio: null, res: null, [k]: Number(v.replace(/\D/g, '').slice(0, 4)) || 0 })
  const fix = (k: 'w' | 'h') => draft[k] !== Math.min(SIZE_MAX, Math.max(SIZE_MIN, draft[k])) && onDraft({ ...draft, [k]: Math.min(SIZE_MAX, Math.max(SIZE_MIN, draft[k])) })
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-haspopup="dialog" aria-expanded={open} aria-label={`参数设置：${summary}`} className={chip(open)}>
        <SlidersHorizontal size={16} className="shrink-0" />
        <span className="num text-fg">{summary}</span>
        <ChevronDown size={16} className={`-mr-1 shrink-0 text-fg-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="dialog" aria-label="参数设置" className={`${pop} scroll-hover max-h-[calc(100vh-200px)] w-[400px] space-y-4 overflow-y-auto p-4`}>
          <div className="text-[13px] font-semibold text-fg">参数设置</div>
          <Options label="比例" value={draft.ratio} options={RATIOS} onChange={pickRatio} cols={5} render={(o) => (<><RatioGlyph r={o} />{o}</>)} />
          <Options label="清晰度" value={draft.res} options={RESOLUTIONS.map((r) => r.v)} onChange={pickRes} cols={3} />
          <div>
            <div className="mb-2 text-[11px] text-fg-3">分辨率</div>
            <div className="flex items-center gap-2">
              {(['w', 'h'] as const).map((k, i) => (
                <Fragment key={k}>
                  {i > 0 && <X size={16} className="shrink-0 text-fg-3" />}
                  <label className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-xs bg-surface-2 px-2.5 text-[12px] text-fg-3 ring-1 ring-transparent transition-shadow focus-within:ring-accent">
                    {k === 'w' ? '宽' : '高'}
                    <input value={draft[k] || ''} inputMode="numeric" aria-label={k === 'w' ? '图片宽度（像素）' : '图片高度（像素）'} onChange={(e) => setSize(k, e.target.value)} onBlur={() => fix(k)} className="num min-w-0 flex-1 bg-transparent text-[12px] font-medium text-fg outline-none" />
                    px
                  </label>
                </Fragment>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-fg-3">{draft.ratio && draft.res ? '已按比例与清晰度自动计算，可手动修改' : `自定义尺寸，范围 ${SIZE_MIN}–${SIZE_MAX} px`}</p>
          </div>
          <Options label="生成数量" value={draft.count} options={COUNTS} onChange={(v) => set('count', v)} cols={4} render={(o) => `${o} 张`} />
        </div>
      )}
    </div>
  )
}

/**
 * 底部控制台（.ai-console）：参考图行（有参考图时平滑展开）+ 提示词 + 参数与操作栏。
 * cited：当前回填自的历史任务（显示引用提示，可取消引用）。
 */
export function Console({ draft, onDraft, cited, onUncite, busy, onGenerate, flash }: { draft: Draft; onDraft: (d: Draft) => void; cited: Task | null; onUncite: () => void; busy: boolean; onGenerate: () => void; flash: number }) {
  const file = useRef<HTMLInputElement>(null)
  const [lib, setLib] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => onDraft({ ...draft, [k]: v })
  const ready = !!draft.prompt.trim() || draft.refs.length > 0
  const img2img = draft.refs.length > 0

  // 提示词自适应高度（2–6 行）
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`
  }, [draft.prompt])
  // 回填：控制台描边高亮一次（重播 .ai-fill 动画），聚焦输入框并将光标置于末尾
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!flash || !area.current) return
    const el = root.current
    if (el) (el.classList.remove('ai-fill'), void el.offsetWidth, el.classList.add('ai-fill'))
    area.current.focus()
    area.current.setSelectionRange(draft.prompt.length, draft.prompt.length)
  }, [flash]) // eslint-disable-line react-hooks/exhaustive-deps

  const upload = (files: FileList | null) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('image/'))
    if (!list.length) return
    const room = MAX_REFS - draft.refs.length
    if (room <= 0) return toast.warning(`最多添加 ${MAX_REFS} 张参考图`)
    if (list.length > room) toast.warning(`最多添加 ${MAX_REFS} 张参考图，已添加前 ${room} 张`)
    set('refs', [...draft.refs, ...list.slice(0, room).map((f) => URL.createObjectURL(f))])
  }
  const submit = () => ready && !busy && onGenerate()
  const room = MAX_REFS - draft.refs.length

  return (
    <div ref={root} className="ai-console rounded-lg bg-surface p-3 shadow-[var(--shadow-4)]">
      <Collapse open={!!cited}>
        {cited && (
          <div className="mb-2 flex items-center gap-2 rounded-sm bg-accent-soft px-3 py-1.5 text-[12px] text-fg-2">
            <History size={16} className="shrink-0 text-accent" />
            <span className="min-w-0 truncate">
              已引用 <span className="font-medium text-fg">{fmtClock(cited.createdAt)}</span> 的任务，修改提示词或参考图后重新生成
            </span>
            <button onClick={onUncite} className="ml-auto shrink-0 font-medium text-fg-3 transition-colors hover:text-fg">
              取消引用
            </button>
          </div>
        )}
      </Collapse>

      <div>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => (upload(e.target.files), (e.target.value = ''))} />

        <div className="min-w-0">
          {/* 参考图缩略图行：有图时平滑展开，删除全部后回到文生图 */}
          <Collapse open={img2img}>
            <div className="flex items-center gap-2 pb-2.5">
              {draft.refs.map((r, i) => (
                <div key={r} className="anim-fade-up group relative size-14 shrink-0 overflow-hidden rounded-sm bg-surface-2">
                  <img src={r} alt={`参考图 ${i + 1}`} className="size-full object-cover" />
                  <button onClick={() => set('refs', draft.refs.filter((x) => x !== r))} aria-label={`删除参考图 ${i + 1}`} className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-danger">
                    <X size={12} />
                  </button>
                </div>
              ))}
              <span className="ml-1 text-[12px] text-fg-3">
                图生图 · <span className="num">{draft.refs.length}</span> / {MAX_REFS}
              </span>
            </div>
          </Collapse>
          <textarea
            ref={area}
            rows={2}
            value={draft.prompt}
            onChange={(e) => set('prompt', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), submit())}
            placeholder="描述你想要的画面（支持中英文，Shift+Enter 换行）"
            aria-label="提示词"
            className="block w-full resize-none bg-transparent py-1.5 text-[14px] leading-relaxed text-fg outline-none placeholder:text-fg-3"
          />
        </div>
      </div>

      {/* 参数与操作栏 */}
      <div className="mt-3 flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <BaseModelLabel name={MODEL} />
          <RefMenu count={draft.refs.length} onLocal={() => file.current?.click()} onLibrary={() => setLib(true)} />
          <ParamsPill draft={draft} onDraft={onDraft} />
        </div>
        <CreditBtn
          label={
            busy ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                生成中...
              </>
            ) : (
              '生成'
            )
          }
          cost={costOf(draft)}
          disabled={!ready || busy}
          onClick={submit}
        />
      </div>
      <MaterialPickerModal open={lib} onClose={() => setLib(false)} kind="image" title="从素材库选择参考图" multi max={Math.max(room, 1)} onPick={(list) => (set('refs', [...draft.refs, ...list.map((a) => a.src!).filter((u) => u && !draft.refs.includes(u))].slice(0, MAX_REFS)), setLib(false))} />
    </div>
  )
}

/** 参考图入口：胶囊按钮（已添加时显示数量），向上展开 本地上传 / 素材库选择；达到上限后禁用 */
function RefMenu({ count, onLocal, onLibrary }: { count: number; onLocal: () => void; onLibrary: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  const full = count >= MAX_REFS
  return (
    <div ref={ref} className="relative">
      <button onClick={() => (full ? toast.warning(`最多添加 ${MAX_REFS} 张参考图`) : setOpen(!open))} aria-haspopup="menu" aria-expanded={open} title="上传参考图，切换为图生图" className={count ? `flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors duration-200 ${open ? 'bg-accent text-white' : 'bg-accent-soft text-accent hover:bg-accent/20'}` : chip(open)}>
        <Plus size={16} className="shrink-0" />
        上传参考图
        {count > 0 && (
          <span className="num">
            {count}/{MAX_REFS}
          </span>
        )}
      </button>
      {open && (
        <div role="menu" aria-label="上传参考图" className={`${pop} w-44 p-1`}>
          {(
            [
              [UploadIcon, '本地上传', onLocal],
              [WxMaterialLibrary, '素材库选择', onLibrary],
            ] as const
          ).map(([I, label, f]) => (
            <button key={label} role="menuitem" onClick={() => (setOpen(false), f())} className="flex w-full items-center gap-2 rounded-xs px-2.5 py-2 text-left text-[12.5px] font-medium text-fg transition-colors hover:bg-surface-2">
              <I size={16} className="shrink-0 text-fg-2" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
