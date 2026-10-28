import { useEffect, useRef, useState } from 'react'
import { Btn, CheckIcon, ChevronDown, ChevronUp, CreditBtn, Eye, FileText, Image as ImageIcon, Images, Info, Layers, Loader2, Modal, RefreshCw, WxBean, X, toast } from '@/aurora-kit'
import { SectionTitle } from '../element/ActEditor'
import type { Act } from '../element/workshopData'
import { MAX_IMAGE, ScriptView, UsageTag, usedMats } from '../reverse/ScriptEditor'
import type { BindEl, Mat, ShotScript } from '../reverse/script'
import { STYLES, styleCover } from '../free/data'

/** 单张画板消耗的影豆（演示） */
export const BOARD_COST = 10
const BOARD_MS = 1600
/**
 * 画板列表至少展示一行半卡片：右栏 480 → 卡片宽 (480 − 2 × 12) / 3 = 152，卡片高 = 152 方图 + 40 底栏 = 192；
 * 一行半 = 192 + 12 + 96 = 300。模块最小高度 = 标题栏 57 + 内边距 32 + 用途说明约 80 + 间距 12 + 300。
 */
const LIST_MIN = 300
const BOARD_MIN = 57 + 32 + 80 + 12 + LIST_MIN
/** 片段时长可调范围（秒） */
export const SEC_RANGE = [1, 15] as const

/** 画板：vers 为历史生成图，cur 为当前版本，on 为是否参与片段生成 */
export type Board = { vers: string[]; cur: number; busy: boolean; on: boolean }
export const EMPTY_BOARD: Board = { vers: [], cur: 0, busy: false, on: false }
export const boardKey = (act: string, no: number) => `${act}:${no}`
/** 画板图（演示）：按分镜序号依次取风格示例图，每次重新生成换一张 */
const boardImg = (no: number, v: number) => styleCover(STYLES[(no + v * 5) % STYLES.length], 1, 480)
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * 片段生成 · 生成故事画板：标题栏（参与片段生成数 · 当前片段素材数 · 批量生成画板）→ 左栏当前片段分镜脚本（只读，元素高亮与素材标签同脚本编辑）+ 片段时长；
 * 右栏画板用途说明 + 分镜画板（一行三列：未生成点击生成 → 生成中 → 已生成可预览 / 重新生成，勾选「参与生成」作为片段视频参考图）。
 */
export function StoryBoard({ act, shots, els, mats, sec, onSec, boards, onBoards }: { act: Act; shots: ShotScript[]; els: BindEl[]; mats: Mat[]; sec: number; onSec: (s: number) => void; boards: Record<string, Board>; onBoards: (f: (all: Record<string, Board>) => Record<string, Board>) => void }) {
  const [look, setLook] = useState<{ src: string; title: string } | null>(null)
  const [tip, setTip] = useState(true)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const of = (s: ShotScript) => boards[boardKey(act.id, s.no)] ?? EMPTY_BOARD
  const patch = (s: ShotScript, f: (b: Board) => Partial<Board>) => onBoards((all) => ({ ...all, [boardKey(act.id, s.no)]: { ...(all[boardKey(act.id, s.no)] ?? EMPTY_BOARD), ...f(all[boardKey(act.id, s.no)] ?? EMPTY_BOARD) } }))
  const made = shots.filter((s) => of(s).vers.length)
  const used = made.filter((s) => of(s).on).length
  // 当前片段素材：脚本中引用的素材 + 参与生成的画板，与脚本编辑共用图片上限
  const mat = usedMats(shots, els, mats).image + used
  const empties = shots.filter((s) => !of(s).vers.length && !of(s).busy)

  const gen = (s: ShotScript) => {
    if (of(s).busy) return
    patch(s, () => ({ busy: true }))
    timers.current.push(window.setTimeout(() => patch(s, (b) => ({ busy: false, vers: [...b.vers, boardImg(s.no, b.vers.length)], cur: b.vers.length, on: b.vers.length ? b.on : mat + 1 <= MAX_IMAGE })), BOARD_MS))
  }
  const batch = () => {
    empties.forEach(gen)
    toast.success(`已开始生成 ${empties.length} 张画板`)
  }
  const toggle = (s: ShotScript) => {
    if (!of(s).on && mat >= MAX_IMAGE) return toast.warning(`当前片段素材已达上限 ${MAX_IMAGE}，请先取消其他画板或素材引用`)
    patch(s, (b) => ({ on: !b.on }))
  }
  const t0 = shots[0]?.start ?? act.start
  const t1 = shots.at(-1)?.end ?? act.end

  return (
    <section aria-label="生成故事画板" className="flex flex-1 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]" style={{ minHeight: BOARD_MIN }}>
      <header className="flex shrink-0 items-center gap-4 border-b border-line px-5 py-3">
        <SectionTitle icon={FileText} title="生成故事画板" />
        <span className="ml-auto flex shrink-0 items-center gap-2">
          <UsageTag icon={Layers} label="参与片段生成" used={used} max={made.length} title={`已生成 ${made.length} 张画板，其中 ${used} 张参与片段视频生成`} />
          <UsageTag icon={Images} label="当前片段素材" used={mat} max={MAX_IMAGE} title={mat > MAX_IMAGE ? `已超出上限 ${MAX_IMAGE}，请减少画板或素材引用` : `脚本中引用的素材 + 参与生成的画板共 ${mat} 张，上限 ${MAX_IMAGE}`} />
          <CreditBtn
            s="sm"
            disabled={!empties.length}
            onClick={batch}
            cost={empties.length * BOARD_COST}
            title={empties.length ? `为 ${empties.length} 个未生成的分镜生成画板，消耗 ${empties.length * BOARD_COST} 影豆` : '当前片段的分镜画板均已生成'}
            label="批量生成画板"
          />
        </span>
      </header>

      <div className="flex min-h-0 flex-1 gap-4 p-4">
        {/* 左栏：当前片段分镜脚本（只读），独立滚动 */}
        <div key={act.id} className="anim-fade-up flex min-w-0 flex-1 flex-col overflow-hidden rounded-md bg-surface-2/60">
          <div className="flex shrink-0 items-center gap-3 px-4 pt-3 pb-2 text-[12.5px]">
            <span className="min-w-0 truncate font-medium text-accent" title={act.name}>
              片段 {act.no}：{act.name}
            </span>
            <span className="num shrink-0 text-accent">
              0s-{t1 - t0}s
            </span>
            <span className="ml-1 shrink-0 text-fg-3">时长</span>
            <SecInput value={sec} onChange={onSec} />
            <span className="shrink-0 text-fg-3">秒</span>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4 text-[13.5px] leading-7 text-fg-2">
            {/* 每个分镜一段小说式文案（同上一步脚本编辑）：镜头，画面。“台词” */}
            {shots.map((s, i) => (
              <div key={s.no}>
                <div className="num font-semibold text-fg">
                  分镜{i + 1}：{s.start - t0}s-{s.end - t0}s
                </div>
                <p className="indent-[2em]">
                  <ScriptView text={s.camera} shots={shots} els={els} mats={mats} />
                  <span className="text-fg-3">，</span>
                  <ScriptView text={s.desc} shots={shots} els={els} mats={mats} />
                  <span className="text-fg-3">。</span>
                  {s.lines.map((l) => (
                    <span key={l.id}>
                      <span className="text-fg-3">“</span>
                      <ScriptView text={l.text} shots={shots} els={els} mats={mats} />
                      <span className="text-fg-3">”</span>
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 右栏：画板用途 + 分镜画板（一行三列，超出纵向滚动） */}
        <aside aria-label="分镜画板" className="flex w-120 shrink-0 flex-col gap-3">
          {tip && (
            <div role="note" className="anim-fade-up flex shrink-0 items-start gap-2 rounded-md bg-accent-soft py-2.5 pr-1.5 pl-3 text-[12px] leading-relaxed text-fg-2">
              <Info size={14} className="mt-0.5 shrink-0 text-accent" />
              <p className="min-w-0 flex-1">
                <b className="font-semibold text-fg">画板用途：</b>提前确认每个分镜的人物、产品、场景和画面构图。
                <br />
                <b className="font-semibold text-fg">使用场景：</b>生成片段视频时优先参考画板，并结合分镜文案、人物和声音；产品、场景等视觉信息以画板为准。
              </p>
              <button type="button" onClick={() => setTip(false)} aria-label="关闭提示" title="关闭" className="grid size-6 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
                <X size={14} />
              </button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto" style={{ minHeight: LIST_MIN }}>
            <div className="grid grid-cols-3 gap-3">
              {shots.map((s, i) => (
                <BoardCard key={s.no} label={`S${pad(i + 1)}`} plot={s.desc} board={of(s)} onGenerate={() => gen(s)} onToggle={() => toggle(s)} onPreview={(src) => setLook({ src, title: `片段 ${act.no} · S${pad(i + 1)} 画板` })} />
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* 画板预览：纯媒体预览（图片直接落在遮罩上） */}
      <Modal open={!!look} onClose={() => setLook(null)} variant="bare" label={look?.title ?? '画板预览'}>
        {look && <img src={look.src} alt={look.title} className="pointer-events-auto block rounded-md object-contain shadow-[var(--shadow-4)]" style={{ maxWidth: 'calc(100vw - 192px)', maxHeight: 'calc(100vh - 128px)' }} />}
      </Modal>
    </section>
  )
}

/** 片段时长：整数秒输入 + 上下微调，限制在 SEC_RANGE 内 */
function SecInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [lo, hi] = SEC_RANGE
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  const set = (n: number) => {
    const c = Math.min(hi, Math.max(lo, Math.round(n)))
    if (c !== n) toast.info(`片段时长范围为 ${lo}–${hi} 秒`)
    setDraft(String(c))
    if (c !== value) onChange(c)
  }
  const arrow = 'grid h-3.5 w-5 place-items-center text-fg-3 transition-colors hover:text-fg disabled:pointer-events-none disabled:opacity-40'
  return (
    <span className="flex h-8 shrink-0 items-center rounded-sm bg-surface-3 pl-2">
      <input aria-label="片段时长（秒）" value={draft} inputMode="numeric" onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))} onBlur={() => set(Number(draft) || value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="num w-8 bg-transparent text-center text-[13px] font-semibold text-fg outline-none" />
      <span className="flex flex-col pr-0.5">
        <button type="button" tabIndex={-1} aria-label="片段时长加 1 秒" disabled={value >= hi} onClick={() => set(value + 1)} className={arrow}>
          <ChevronUp size={14} />
        </button>
        <button type="button" tabIndex={-1} aria-label="片段时长减 1 秒" disabled={value <= lo} onClick={() => set(value - 1)} className={arrow}>
          <ChevronDown size={14} />
        </button>
      </span>
    </span>
  )
}

/** 分镜画板卡片：未生成为空槽位（点击生成，显示消耗）→ 生成中 → 已生成图片（悬浮预览 / 重新生成）；底部为分镜编号 +「参与生成」勾选 */
function BoardCard({ label, plot, board, onGenerate, onToggle, onPreview }: { label: string; plot: string; board: Board; onGenerate: () => void; onToggle: () => void; onPreview: (src: string) => void }) {
  const has = board.vers.length > 0
  const src = board.vers[board.cur]
  return (
    <article className="anim-fade-up min-w-0 overflow-hidden rounded-md bg-surface-2">
      {!has ? (
        <button
          type="button"
          onClick={onGenerate}
          disabled={board.busy}
          title={plot}
          aria-label={`${label}：${board.busy ? '画板生成中' : '点击生成画板'}`}
          className="group relative grid aspect-square w-full place-items-center text-accent transition-colors outline-none hover:bg-surface-3 focus-visible:bg-surface-3 disabled:cursor-default disabled:hover:bg-transparent"
        >
          {board.busy ? (
            <span role="status" className="skeleton absolute inset-0 flex flex-col items-center justify-center gap-2 text-[12px] text-fg-3">
              <Loader2 size={20} className="animate-spin text-accent" />
              画板生成中
            </span>
          ) : (
            <span className="flex flex-col items-center gap-2">
              <ImageIcon size={20} />
              <span className="text-[12px] font-medium">点击生成画板</span>
              <span className="num inline-flex items-center gap-1 rounded-full bg-surface px-1.5 py-0.5 text-[11px] font-bold text-fg-2">
                <WxBean size={14} />
                {BOARD_COST}
              </span>
            </span>
          )}
        </button>
      ) : (
        <div className="group/b relative aspect-square overflow-hidden">
          <img key={src} src={src} alt={`${label}画板`} className="ew-fade-in size-full object-cover" />
          <div className={`absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 transition-opacity duration-200 ${board.busy ? 'opacity-100' : 'opacity-0 group-hover/b:opacity-100 group-focus-within/b:opacity-100'}`}>
            {board.busy ? (
              <span role="status" className="flex flex-col items-center gap-2 text-[12px] text-white">
                <Loader2 size={20} className="animate-spin" />
                重新生成中
              </span>
            ) : (
              <>
                <Btn v="secondary" s="sm" onClick={() => onPreview(src)}>
                  <Eye size={14} />
                  预览
                </Btn>
                <Btn v="secondary" s="sm" onClick={onGenerate} title={`重新生成，消耗 ${BOARD_COST} 影豆`}>
                  <RefreshCw size={14} />
                  重新生成
                </Btn>
              </>
            )}
          </div>
        </div>
      )}
      <div className="flex h-10 items-center justify-between gap-2 px-2.5">
        <span className="num text-[12px] font-semibold text-fg">{label}</span>
        {has && (
          <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-fg-2">
            <input type="checkbox" checked={board.on} onChange={onToggle} className="peer sr-only" />
            <span className={`grid size-4 place-items-center rounded-xs border-2 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-accent/25 ${board.on ? 'border-accent bg-accent text-white' : 'border-fg-3/50 text-transparent hover:border-fg-3'}`}>
              <CheckIcon size={11} strokeWidth={3.5} />
            </span>
            参与生成
          </label>
        )}
      </div>
    </article>
  )
}
