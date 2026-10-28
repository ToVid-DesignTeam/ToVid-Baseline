import { useEffect, useRef, useState, type ClipboardEvent, type Dispatch, type KeyboardEvent, type ReactNode, type SetStateAction } from 'react'
import { Icons, Lock, PencilLine, ScrollArea, Tag, WxBind, WxScript, WxStoryboard, toast } from '@/aurora-kit'
import { SectionTitle } from '../element/ActEditor'
import { FLOAT_SPACE, FloatBar } from '../element/Chrome'
import { AiAssistant } from '../reverse/AiAssistant'
import { STEP, actTitle, cnNum, draftFrames, fmtSec, frameNo, reviseFrames, reviseShots, totalSec, type Change, type Frame, type Shot } from './data'
import type { Brief } from './SelectScript'

const pad = (n: number) => String(n).padStart(2, '0')
/** 步骤页容器：撑满视口，底部悬浮操作栏吸底 */
function StepPage({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return (
    <div hidden={hidden} className="ew-fade-in flex-col pb-4 [&:not([hidden])]:flex" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      {children}
    </div>
  )
}

/* ================= 第二步 · 脚本编辑 ================= */

const Sk = ({ className = '' }: { className?: string }) => <div aria-hidden className={`skeleton rounded-xs ${className}`} />

/** 脚本骨架：按幕排列的标题 + 段落文本条 */
function ScriptSkeleton({ n }: { n: number }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="space-y-3 px-3 py-5 first:pt-1 last:pb-1">
          <Sk className="mb-4 h-4 w-32" />
          <Sk className="h-3 w-full" />
          <Sk className="h-3 w-11/12" />
          <Sk className="h-3 w-3/5" />
        </div>
      ))}
    </div>
  )
}

/** AI 助手骨架：外框同 AiAssistant（360 宽），内部为聊天气泡骨架条 */
function AssistantSkeleton() {
  const bubble = (mine: boolean, w: string, h: string) => (
    <div className={`flex items-start gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
      <Sk className="size-8 shrink-0 rounded-full!" />
      <Sk className={`${w} ${h} rounded-lg!`} />
    </div>
  )
  return (
    <aside aria-hidden className="mb-6 flex w-[360px] shrink-0 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      <div className="flex h-14 shrink-0 items-center gap-2 px-4">
        <Sk className="size-4 rounded-full!" />
        <Sk className="h-3.5 w-16" />
      </div>
      <div className="flex-1 space-y-4 px-4 pt-1">
        {bubble(false, 'w-[72%]', 'h-16')}
        {bubble(true, 'w-[46%]', 'h-9')}
        {bubble(false, 'w-[78%]', 'h-24')}
      </div>
      <div className="px-3 pb-3">
        <Sk className="h-[76px] w-full rounded-md!" />
      </div>
    </aside>
  )
}

/**
 * 行内编辑文本块（类文档编辑器）：悬浮极淡高亮 + 文本光标 + 铅笔提示，点击直接修改；
 * 失去焦点自动保存，Esc 撤销本次修改，⌘ / Ctrl + Enter 完成。只读时为普通段落。
 */
function EditableBlock({ label, value, readOnly, flash, onCommit }: { label: string; value: string; readOnly: boolean; flash: boolean; onCommit: (t: string) => void }) {
  const tone = flash ? 'bg-accent-soft' : ''
  if (readOnly) return <p className={`rounded-md px-3 py-2 text-[14px] leading-[1.9] whitespace-pre-wrap text-fg-2 transition-colors duration-500 ${tone}`}>{value}</p>
  const restore = (el: HTMLElement) => (el.innerText = value)
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') (restore(e.currentTarget), e.currentTarget.blur())
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) (e.preventDefault(), e.currentTarget.blur())
  }
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
  }
  return (
    <div className="group/edit relative">
      <div
        key={value}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline
        aria-label={label}
        tabIndex={0}
        spellCheck={false}
        onKeyDown={onKey}
        onPaste={onPaste}
        onBlur={(e) => {
          const t = e.currentTarget.innerText.replace(/\n{3,}/g, '\n\n').trim()
          if (!t) return void (restore(e.currentTarget), toast.warning('脚本内容不能为空'))
          if (t !== value) onCommit(t)
        }}
        className={`cursor-text rounded-md px-3 py-2 pr-9 text-[14px] leading-[1.9] whitespace-pre-wrap text-fg outline-none transition-colors duration-200 hover:bg-surface-2/60 focus:bg-surface-2 focus:ring-1 focus:ring-accent/40 ${tone}`}
      >
        {value}
      </div>
      <PencilLine aria-hidden size={14} className="pointer-events-none absolute top-3 right-3 text-fg-3 opacity-0 transition-opacity duration-200 group-hover/edit:opacity-100 group-focus-within/edit:opacity-0!" />
    </div>
  )
}

/**
 * 第二步 · 脚本编辑：左侧按幕排列的脚本（行内编辑，失焦自动保存），右侧 AI 助手（复用逆向工坊，默认展开，右上角可收起 / 展开）。
 * 首次进入时两栏均为骨架屏，脚本生成完毕后渲染；确认生成分镜（locked）后脚本与 AI 助手均为只读。
 */
export function ScriptEdit({ hidden, brief, shots, onShots, locked, onPrev, onNext, extra }: { hidden: boolean; brief: Brief; shots: Shot[]; onShots: Dispatch<SetStateAction<Shot[]>>; locked: boolean; onPrev: () => void; onNext: () => void; /** 底部操作栏附加按钮（输出设置） */ extra?: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(0)
  const [flash, setFlash] = useState<number[]>([])
  const main = useRef<HTMLElement>(null)
  const timer = useRef(0)
  const gen = brief.source === 'generate'
  useEffect(() => {
    // 演示：模拟脚本生成 / 解析耗时
    const t = window.setTimeout(() => (setLoading(false), toast.success(`${gen ? '脚本已生成' : '脚本解析完成'}，共 ${brief.shots.length} 幕`)), 1600)
    return () => window.clearTimeout(t)
  }, [brief, gen])
  useEffect(() => {
    if (!saved) return
    const t = window.setTimeout(() => setSaved(0), 2000)
    return () => window.clearTimeout(t)
  }, [saved])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const pulse = (list: number[]) => {
    setFlash(list)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFlash([]), 1600)
  }
  const commit = (i: number, text: string) => (onShots((all) => all.map((x, j) => (j === i ? { ...x, text } : x))), setSaved(Date.now()))
  const revise = (prompt: string) => {
    const r = reviseShots(prompt, shots)
    return { ...r, apply: () => (onShots((cur) => reviseShots(prompt, cur).shots), pulse([...new Set(r.changes.map((c) => c.shot - 1))])) }
  }
  const jump = (c: Change) => {
    main.current?.querySelector(`[data-act="${c.shot - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    pulse([c.shot - 1])
  }

  return (
    <div hidden={hidden} className="ew-fade-in relative flex-col [&:not([hidden])]:flex" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="flex min-h-0 flex-1 gap-4">
        <main ref={main} aria-label="脚本编辑" aria-busy={loading} className="min-w-0 flex-1 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE }}>
          <div className="rounded-lg bg-surface shadow-[var(--shadow-card)]">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 rounded-t-lg border-b border-line bg-surface px-5">
              <SectionTitle icon={WxScript} title="脚本编辑">
                {!loading && (
                  <span className="num ml-1 flex items-center gap-1.5 truncate text-[12px] text-fg-3">
                    {shots.length} 幕 · 约 {totalSec(shots)} 秒
                    {saved > 0 && (
                      <span className="anim-fade-up flex items-center gap-1 text-success">
                        <Icons.CheckCircle2 size={12} />
                        已自动保存
                      </span>
                    )}
                  </span>
                )}
              </SectionTitle>
              <span className="flex shrink-0 items-center gap-1.5 text-[12px] text-fg-3">
                {locked && <Lock size={12} />}
                {locked ? '脚本已锁定为只读' : '确认生成分镜后，脚本将锁定为只读'}
              </span>
            </header>
            <section aria-label="分幕脚本" className="p-5">
              {loading ? (
                <>
                  <span className="sr-only">{gen ? '正在生成脚本' : '正在解析脚本'}</span>
                  <ScriptSkeleton n={Math.min(brief.shots.length, 5)} />
                </>
              ) : (
                <ol className="ew-fade-in divide-y divide-line">
                  {shots.map((s, i) => (
                    <li key={s.id} data-act={i} className="py-5 first:pt-1 last:pb-1">
                      <div role="heading" aria-level={3} className="mb-2 flex items-center gap-2 px-3 text-[16px] font-semibold text-fg">
                        <span aria-hidden className="h-3.5 w-1 rounded-full bg-accent" />
                        {actTitle(i, s)}
                      </div>
                      <EditableBlock label={`${actTitle(i, s)} 脚本`} value={s.text} readOnly={locked} flash={flash.includes(i)} onCommit={(t) => commit(i, t)} />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </main>
        {loading ? (
          <AssistantSkeleton />
        ) : (
          <AiAssistant
            defaultOpen
            scope={{ id: 'script', label: '整片' }}
            locked={locked ? '脚本已锁定为只读，无法继续修改' : undefined}
            changeLabel={(c) => `第${cnNum(c.shot)}幕`}
            onRevise={revise}
            onJump={(_, c) => jump(c)}
          />
        )}
      </div>
      <FloatBar
        overlay
        step={STEP.edit}
        disabled={loading}
        hint={loading ? (gen ? '正在生成脚本…' : '正在解析脚本…') : locked ? '脚本已锁定，可继续查看分镜清单' : `共 ${shots.length} 幕 · 约 ${totalSec(shots)} 秒，确认后生成分镜清单`}
        onPrev={onPrev}
        onNext={onNext}
        extra={extra}
      />
    </div>
  )
}

/* ================= 第三步 · 分镜清单 ================= */

/* 表格单元格（同 Aurora Kit 表格范式）：表头 surface-2，行间细分割线，悬停整行高亮；多行内容顶部对齐 */
const th = 'h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const td = 'bg-surface px-4 py-3.5 align-middle text-[13px] leading-relaxed transition-[background-color,box-shadow] duration-150 group-hover/r:bg-surface-2'
/** 左侧冻结列：分镜号 / 所在幕 / 分镜时长；最后一列在左侧有被遮挡内容时显示动态投影 */
const FROZEN = ['sticky left-0 w-22 min-w-22', 'sticky left-22 w-24 min-w-24', 'sticky left-46 w-22 min-w-22']
/** 右侧活动列：标题 + 最小宽度 + 渲染 */
// 横向滚动的活动列统一固定 320px
const COL_W = 'w-80 min-w-80 max-w-80'
const COLS: [string, string, (f: Frame) => ReactNode][] = [
  ['画面剧情', COL_W, (f) => <Plot text={f.plot} />],
  ['台词', COL_W, (f) => <Lines f={f} />],
  ['镜头语言', COL_W, (f) => f.lens],
  ['摄影技术', COL_W, (f) => f.photo],
  ['一致性锁定', COL_W, (f) => f.lock],
  ['负面约束', COL_W, (f) => f.negative],
  ['音效', COL_W, (f) => f.sfx],
]
const parseTime = (t: string) => {
  const m = t.trim().match(/^(?:(\d{1,2})[:：])?(\d{1,3})$/)
  return m ? Number(m[1] ?? 0) * 60 + Number(m[2]) : null
}
/** 分镜结束时间（mm:ss）：至少 1 秒；有下一分镜时不得超过其结束时间前 1 秒（下一分镜的起始时间随之改变） */
function EndInput({ f, next, label, onCommit }: { f: Frame; next?: Frame; label: string; onCommit: (end: number) => void }) {
  const [draft, setDraft] = useState(fmtSec(f.end))
  useEffect(() => setDraft(fmtSec(f.end)), [f.end])
  const commit = () => {
    const s = parseTime(draft)
    const min = f.start + 1
    const max = next ? next.end - 1 : f.start + 60
    const reset = () => setDraft(fmtSec(f.end))
    if (s === null) return (toast.warning('请输入正确的时间，如 00:05'), reset())
    if (s < min || s > max) return (toast.warning(min > max ? '相邻分镜时长已最短，无法调整' : `结束时间需在 ${fmtSec(min)} ~ ${fmtSec(max)} 之间`), reset())
    if (s !== f.end) onCommit(s)
    else reset()
  }
  return (
    <input
      aria-label={label}
      title="点击修改结束时间"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => (e.key === 'Enter' ? e.currentTarget.blur() : e.key === 'Escape' && (setDraft(fmtSec(f.end)), e.currentTarget.blur()))}
      className="num h-7 w-14 rounded-xs bg-transparent text-center text-fg outline-none transition-colors duration-150 hover:bg-surface-3 focus:bg-surface-3 focus:ring-2 focus:ring-accent/30"
    />
  )
}
/** 画面剧情：「台词N」以主色标出，对应台词列的编号 */
function Plot({ text }: { text: string }) {
  return (
    <p className="text-fg">
      {text.split(/(台词\d+)/).map((part, i) =>
        /^台词\d+$/.test(part) ? (
          <span key={i} className="mx-0.5 font-medium text-accent">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  )
}
function Lines({ f }: { f: Frame }) {
  return (
    <ol className="space-y-2.5">
      {f.lines.map((l, i) => (
        <li key={i}>
          <div className="num text-[12px] font-semibold text-accent">台词{pad(i + 1)}</div>
          <p className="text-fg">
            <span className="font-medium">@{l.who}</span> <span className="text-fg-3">{l.tone}：</span>「{l.text}」
          </p>
        </li>
      ))}
    </ol>
  )
}
/** 分镜表格骨架：表头 + 行条 */
function BoardSkeleton({ n }: { n: number }) {
  return (
    <div className="space-y-3 p-5">
      <Sk className="h-8 w-full" />
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex gap-4 py-2">
          <Sk className="h-4 w-16" />
          <Sk className="h-4 w-12" />
          <Sk className="h-4 w-14" />
          <div className="flex-1 space-y-2">
            <Sk className="h-3 w-full" />
            <Sk className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * 第三步 · 分镜清单：布局同脚本编辑——左侧分镜表格（左三列冻结，其余字段横向滚动），右侧 AI 助手（同脚本编辑，默认展开可收起）。
 * 首次进入时按脚本拆解分镜（骨架屏），AI 助手按需求改写对应字段，点击改动项定位并高亮该分镜。
 */
export function Storyboard({ hidden, brief, shots, onFrames, onPrev, onNext, extra }: { hidden: boolean; brief: Brief; shots: Shot[]; /** 分镜变化时同步给画板与视频步骤 */ onFrames: (f: Frame[]) => void; onPrev: () => void; onNext: () => void; /** 底部操作栏附加按钮（输出设置） */ extra?: ReactNode }) {
  const [frames, setFrames] = useState(() => draftFrames(shots, brief.product?.name))
  useEffect(() => onFrames(frames), [frames, onFrames])
  const [loading, setLoading] = useState(true)
  const [edge, setEdge] = useState({ start: true, end: true })
  const [flash, setFlash] = useState<number[]>([])
  const main = useRef<HTMLElement>(null)
  const timer = useRef(0)
  useEffect(() => {
    // 演示：模拟分镜拆解耗时
    const t = window.setTimeout(() => (setLoading(false), toast.success(`分镜已生成，共 ${frames.length} 个镜头`)), 1400)
    return () => window.clearTimeout(t)
  }, [frames.length])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const pulse = (list: number[]) => {
    setFlash(list)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFlash([]), 1600)
  }
  const revise = (prompt: string) => {
    const r = reviseFrames(prompt, frames)
    return { ...r, apply: () => (setFrames((cur) => reviseFrames(prompt, cur).frames), pulse([...new Set(r.changes.map((c) => c.shot - 1))])) }
  }
  const jump = (c: Change) => {
    main.current?.querySelector(`[data-frame="${c.shot - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    pulse([c.shot - 1])
  }
  const total = frames.length ? frames[frames.length - 1].end : 0
  const freezeL = edge.start ? '' : 'shadow-[var(--shadow-freeze-l)]'

  return (
    <div hidden={hidden} className="ew-fade-in relative flex-col [&:not([hidden])]:flex" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      <div className="flex min-h-0 flex-1 gap-4">
        <main ref={main} aria-label="分镜清单" aria-busy={loading} className="min-w-0 flex-1 overflow-y-auto" style={{ paddingBottom: FLOAT_SPACE }}>
          <div className="rounded-lg bg-surface shadow-[var(--shadow-card)]">
            <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 rounded-t-lg border-b border-line bg-surface px-5">
              <SectionTitle icon={WxStoryboard} title="分镜清单">
                {!loading && (
                  <span className="num ml-1 truncate text-[12px] text-fg-3">
                    {frames.length} 个分镜 · {shots.length} 幕 · 约 {total} 秒
                  </span>
                )}
              </SectionTitle>
              {!loading && <span className="shrink-0 text-[12px] text-fg-3">左侧三列固定，横向滚动查看更多字段</span>}
            </header>
            {loading ? (
              <>
                <span className="sr-only">正在生成分镜</span>
                <BoardSkeleton n={Math.min(frames.length, 6)} />
              </>
            ) : (
              <ScrollArea axis="x" showScrollbar drag={false} onEdge={setEdge} className="rounded-b-lg">
                <table className="ew-fade-in w-max min-w-full border-separate border-spacing-0">
                  <thead>
                    <tr>
                      {['分镜号', '所在幕', '分镜时长'].map((h, i) => (
                        <th key={h} data-wheel-skip className={`${th} ${FROZEN[i]} z-10 text-center ${i === 2 ? `transition-shadow duration-150 ${freezeL}` : ''}`}>
                          {h}
                        </th>
                      ))}
                      {COLS.map(([h, w]) => (
                        <th key={h} className={`${th} ${w}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line">
                    {frames.map((f, i) => {
                      const c = `${td} ${flash.includes(i) ? '!bg-accent-soft' : ''}`
                      return (
                        <tr key={f.id} data-frame={i} className="group/r">
                          <td data-wheel-skip className={`${c} ${FROZEN[0]} z-[1] text-center font-semibold whitespace-nowrap text-fg`}>
                            {frameNo(i)}
                          </td>
                          <td data-wheel-skip className={`${c} ${FROZEN[1]} z-[1] text-center whitespace-nowrap text-fg-3`}>
                            第{cnNum(f.act + 1)}幕
                          </td>
                          <td data-wheel-skip className={`${c} ${FROZEN[2]} z-[1] ${freezeL}`}>
                            <span className="num flex flex-col items-center leading-snug text-fg">
                              <span title={i ? '起始时间跟随上一分镜的结束时间' : '起始时间不可修改'}>{fmtSec(f.start)}</span>
                              <span className="text-fg-3">~</span>
                              <EndInput f={f} next={frames[i + 1]} label={`${frameNo(i)}结束时间`} onCommit={(end) => setFrames((cur) => cur.map((x, j) => (j === i ? { ...x, end } : j === i + 1 ? { ...x, start: end } : x)))} />
                            </span>
                          </td>
                          {COLS.map(([h, w, render]) => (
                            <td key={h} className={`${c} ${w} text-fg-2`}>
                              {render(f)}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </ScrollArea>
            )}
          </div>
        </main>
        {loading ? (
          <AssistantSkeleton />
        ) : (
          <AiAssistant defaultOpen scope={{ id: 'board', label: '全部分镜' }} changeLabel={(c) => `${frameNo(c.shot - 1)} · ${c.field}`} onRevise={revise} onJump={(_, c) => jump(c)} />
        )}
      </div>
      <FloatBar overlay step={STEP.board} disabled={loading} hint={loading ? '正在生成分镜…' : `共 ${frames.length} 个分镜 · 约 ${total} 秒，确认后进入资产绑定`} onPrev={onPrev} onNext={onNext} extra={extra} />
    </div>
  )
}

/* ================= 第三 / 四步 · 分镜清单、资产绑定（占位） ================= */

const PENDING = {
  [STEP.board]: { icon: <WxStoryboard size={30} />, title: '分镜清单', desc: '按脚本拆解每个镜头的景别、运镜与画面要素，生成可逐条确认的分镜清单。' },
  [STEP.assets]: { icon: <WxBind size={30} />, title: '资产绑定', desc: '为每个镜头绑定商品、数字人与素材等资产，作为画板与视频生成的参考。' },
} as const

/** 第三 / 四步占位页：功能建设中，展示步骤说明与当前脚本概况，可直接进入下一步 */
export function PendingStep({ hidden, step, shots, onPrev, onNext }: { hidden: boolean; step: typeof STEP.board | typeof STEP.assets; shots: Shot[]; onPrev: () => void; onNext: () => void }) {
  const p = PENDING[step]
  return (
    <StepPage hidden={hidden}>
      <section aria-label={p.title} className="grid flex-1 place-items-center rounded-lg border border-dashed border-line-2 bg-surface px-6 py-16">
        <div className="flex max-w-[420px] flex-col items-center text-center">
          <span className="grid size-20 place-items-center rounded-full bg-accent-soft text-accent">{p.icon}</span>
          <div className="mt-5 flex items-center gap-2">
            <span className="text-[18px] font-semibold text-fg">{p.title}</span>
            <Tag>建设中</Tag>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-fg-3">{p.desc}</p>
          <p className="num mt-4 text-[12px] text-fg-3">
            当前脚本 {shots.length} 个镜头 · 约 {totalSec(shots)} 秒
          </p>
        </div>
      </section>
      <FloatBar className="mt-auto pt-6" step={step} hint="该步骤功能建设中，可直接进入下一步" onPrev={onPrev} onNext={onNext} />
    </StepPage>
  )
}
