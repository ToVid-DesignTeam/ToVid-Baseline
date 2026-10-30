import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AtSign, Btn, Camera, CheckIcon, ChevronDown, FIELD_GAP, Field, Grid3x3, Image as ImageIcon, Link, MessageSquare, Minus, Modal, ModalBody, ModalFoot, Pencil, Plus, RotateCcw, ScrollArea, ScrollText, Tag, TitleHead, User, X, toast, type LucideIcon } from '@/aurora-kit'
import { fmtSec } from '../element/analyze'
import { SectionTitle } from '../element/ActEditor'
import { Frame, IconBtn } from '../element/ElementPanel'
import { TONE } from '../element/WorkshopModals'
import type { Act } from '../element/workshopData'
import { MatThumb } from './MaterialPanel'
import { ScriptTableModal } from './ScriptTable'
import { EL_CHIP, EL_TEXT, MAT_NAME, boundMats, hiddenIn, fmtShot, fmtShotRange, lineNames, type BindEl, type BindType, type Mat, type Scripts, type ShotScript } from './script'

/* ======================= 富文本脚本输入（纯文本存储，标签回显） ======================= */

type Ref = { name: string; thumb?: string; kind: 'mat' | 'line' }
type Deco = { refs: Ref[]; els: { id: string; name: string; type: BindType; mats: Mat[] }[] }
type Mention = { name: string; thumb?: string; group: string; kind: Ref['kind'] }

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const X_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>'

const refChip = (r: Ref) =>
  `<span contenteditable="false" data-ref="${esc(r.name)}" class="mx-0.5 inline-flex h-5 items-center gap-1 rounded-xs px-1.5 align-middle text-[12px] leading-none font-medium ${r.kind === 'line' ? 'bg-violet/15 text-violet' : 'bg-accent-soft text-accent'}">${r.thumb ? `<img src="${esc(r.thumb)}" alt="" class="size-3.5 rounded-xs object-cover" draggable="false">` : ''}${esc(r.name)}</span>`
/** 绑定素材标签：元素绑定的每个素材各一个完整标签（缩略图 + 名称 + 移除），按绑定顺序排列 */
const bindChip = (e: Deco['els'][number], m: Mat) =>
  `<span contenteditable="false" data-bind class="mr-0.5 ml-1 inline-flex h-5 items-center gap-1 rounded-full pr-1 ${m.thumb ? 'pl-0.5' : 'pl-2'} align-middle text-[12px] leading-none font-medium ${EL_CHIP[e.type]}">${m.thumb ? `<img src="${esc(m.thumb)}" alt="" class="size-4 rounded-full object-cover" draggable="false">` : ''}${esc(m.name)}<span data-unbind="${e.id}" data-mat="${m.id}" role="button" aria-label="移除标签" title="移除标签（不影响全局绑定）" class="grid size-4 cursor-pointer place-items-center rounded-full transition-colors hover:bg-surface">${X_SVG}</span></span>`

/** hidden：该字段中已移除的标签「元素id:素材id」 */
function toHtml(text: string, d: Deco, hidden: string[] = []) {
  const tokens = [...d.refs.map((r) => `@${r.name}`), ...d.els.map((e) => e.name)].filter((t) => t.replace('@', '')).sort((a, b) => b.length - a.length)
  if (!tokens.length) return esc(text)
  let out = ''
  let last = 0
  for (const m of text.matchAll(new RegExp(tokens.map(escRe).join('|'), 'g'))) {
    out += esc(text.slice(last, m.index))
    const t = m[0]
    const r = t.startsWith('@') && d.refs.find((x) => `@${x.name}` === t)
    const e = !r && d.els.find((x) => x.name === t)
    out += r ? refChip(r) : e ? `<span data-el class="font-medium ${EL_TEXT[e.type]}">${esc(t)}</span>${e.mats.filter((m) => !hidden.includes(`${e.id}:${m.id}`)).map((m) => bindChip(e, m)).join('')}` : esc(t)
    last = m.index + t.length
  }
  return out + esc(text.slice(last))
}
function toText(n: Node): string {
  let s = ''
  n.childNodes.forEach((c) => {
    if (c.nodeType === Node.TEXT_NODE) s += c.textContent ?? ''
    else if (c instanceof HTMLElement) {
      if (c.dataset.ref) s += `@${c.dataset.ref}`
      else if (c.dataset.bind === undefined && c.tagName !== 'BR') s += toText(c)
    }
  })
  return s.replace(/\n/g, '')
}

/** 脚本文字行内编辑：点击即可修改；输入 @ 弹出素材候选；元素名称高亮，绑定素材 / 引用以标签显示 */
function ScriptText({ value, onChange, deco, hidden, mentions, label, placeholder, onUnbind, inline }: { value: string; onChange: (v: string) => void; deco: Deco; /** 该字段中已移除的绑定素材标签 */ hidden: string[]; mentions: Mention[]; label: string; placeholder: string; /** 移除单个绑定素材标签（仅作用于该字段） */ onUnbind: (key: string) => void; /** 行内排版：嵌在连续段落中（小说式脚本） */ inline?: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState(false)
  const anchor = useRef<{ node: Text; at: number } | null>(null)
  const [pop, setPop] = useState<{ x: number; y: number; q: string } | null>(null)
  const [hi, setHi] = useState(0)
  const sig = useMemo(() => JSON.stringify([deco, hidden]), [deco, hidden])
  useLayoutEffect(() => {
    if (el.current && !focused) el.current.innerHTML = toHtml(value, deco, hidden)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, sig, focused])

  const list = pop ? mentions.filter((m) => m.name.toLowerCase().includes(pop.q.toLowerCase())) : []
  const close = () => ((anchor.current = null), setPop(null))
  const emit = () => el.current && onChange(toText(el.current))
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
  const pick = (m: Mention) => {
    const a = anchor.current
    const s = window.getSelection()
    if (!a || !s) return close()
    const end = s.anchorNode === a.node ? s.anchorOffset : a.at + 1
    const range = document.createRange()
    range.setStart(a.node, a.at)
    range.setEnd(a.node, end)
    range.deleteContents()
    const t = document.createElement('template')
    t.innerHTML = refChip(m)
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
    const off = (e: Event) => !(e.target instanceof Node && document.querySelector('[data-mention-pop]')?.contains(e.target)) && close()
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
          const u = (e.target as HTMLElement).closest<HTMLElement>('[data-unbind]')
          if (u) (e.preventDefault(), e.stopPropagation(), onUnbind(`${u.dataset.unbind}:${u.dataset.mat}`))
        }}
        onKeyDown={(e) => {
          if (pop && list.length) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') return (e.preventDefault(), setHi((i) => (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length))
            if (e.key === 'Enter' || e.key === 'Tab') return (e.preventDefault(), pick(list[Math.min(hi, list.length - 1)]))
          }
          if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), pop ? close() : el.current?.blur())
          if (e.key === 'Enter') (e.preventDefault(), el.current?.blur())
        }}
        className={`${inline ? 'inline rounded-xs px-0.5 box-decoration-clone' : '-mx-2 min-h-8 rounded-sm px-2 py-1 text-[13px] leading-6'} break-words whitespace-pre-wrap text-fg outline-none transition-colors empty:before:text-fg-3 empty:before:content-[attr(data-placeholder)] hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-accent/30`}
      />
      {pop &&
        createPortal(
          <div data-mention-pop role="listbox" aria-label="引用素材" className="anim-fade-up fixed z-[60] w-60 overflow-hidden rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]" style={{ left: Math.min(pop.x, window.innerWidth - 256), top: Math.min(pop.y, window.innerHeight - 300) }} onMouseDown={(e) => e.preventDefault()}>
            <div className="flex items-center gap-1.5 px-2 pt-1.5 pb-1 text-[11.5px] text-fg-3">
              <AtSign size={12} />
              引用左侧素材{pop.q && `：${pop.q}`}
            </div>
            {list.length ? (
              <div className="max-h-64 overflow-y-auto">
                {list.map((m, i) => (
                  <div key={`${m.group}:${m.name}`}>
                    {(i === 0 || list[i - 1].group !== m.group) && <div className="px-2 pt-2 pb-1 text-[11px] font-medium text-fg-3">{m.group}</div>}
                    <Btn v="ghost" s="sm" role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onClick={() => pick(m)} className={`w-full !justify-start gap-2 ${i === hi ? '!bg-surface-2' : ''}`}>
                      {m.kind === 'line' ? <MessageSquare size={14} className="text-violet" /> : <MatThumb m={m} className="size-5" />}
                      <span className="truncate">{m.name}</span>
                    </Btn>
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-2 py-3 text-[12px] text-fg-3">{mentions.length ? '没有匹配的素材' : '左侧「素材选择」暂无素材，请先添加图片或数字人'}</p>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

/* ======================= 时间输入（mm:ss） ======================= */

const parseTime = (t: string) => {
  const m = t.trim().match(/^(?:(\d{1,2})[:：])?(\d{1,3})$/)
  return m ? Number(m[1] ?? 0) * 60 + Number(m[2]) : null
}
function TimeInput({ value, onCommit, locked, label }: { value: number; onCommit?: (s: number) => void; locked?: string; label: string }) {
  const [draft, setDraft] = useState(fmtSec(value))
  useEffect(() => setDraft(fmtSec(value)), [value])
  if (locked || !onCommit)
    return (
      <span title={locked} className="num inline-flex h-7 items-center px-1.5 text-[12px] text-fg-3">
        {fmtSec(value)}
      </span>
    )
  const commit = () => {
    const s = parseTime(draft)
    if (s === null) return (toast.warning('请输入正确的时间，如 00:05'), setDraft(fmtSec(value)))
    if (s !== value) onCommit(s)
    else setDraft(fmtSec(value))
  }
  return (
    <input
      aria-label={label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className="num h-7 w-14 rounded-xs bg-transparent text-center text-[12px] text-fg outline-none transition-colors hover:bg-surface-3 focus:bg-surface-3 focus:ring-2 focus:ring-accent/30"
    />
  )
}

/** 只读脚本文字（如自主创作 v2 片段生成）：元素名称高亮，绑定素材 / @ 引用以标签显示；解除绑定按钮隐藏 */
export function ScriptView({ text, shots, els, mats, hidden }: { text: string; shots: ShotScript[]; els: BindEl[]; mats: Mat[]; /** 该字段中已移除的绑定素材标签（hiddenIn） */ hidden?: string[] }) {
  const deco = useMemo<Deco>(() => {
    const names = lineNames(shots)
    return {
      refs: [...mats.filter((m) => !m.generating).map((m) => ({ name: m.name, thumb: m.thumb, kind: 'mat' as const })), ...[...names.values()].map((n) => ({ name: n, kind: 'line' as const }))],
      els: els.map((e) => ({ id: e.id, name: e.name, type: e.type, mats: boundMats(e, mats) })),
    }
  }, [shots, els, mats])
  return <span className="[&_[data-unbind]]:hidden" dangerouslySetInnerHTML={{ __html: toHtml(text, deco, hidden) }} />
}

/* ======================= 当前幕脚本 ======================= */

export type ShotPatch = Partial<Pick<ShotScript, 'camera' | 'desc'>> & { line?: { id: string; text: string }; /** 移除单个绑定素材标签「字段:元素id:素材id」 */ hide?: string }

/** 单个片段可引用的素材上限：数字人同时占用一个图片名额 */
export const MAX_IMAGE = 9
const MAX_HUMAN = 3
/** 统计片段脚本中已引用的素材：@ 引用 + 出现在脚本中的已绑定元素（按素材去重） */
export function usedMats(shots: ShotScript[], els: BindEl[], mats: Mat[]) {
  const used = new Set<string>()
  shots.forEach((s) =>
    [['camera', s.camera], ['desc', s.desc], ...s.lines.map((l) => [l.id, l.text])].forEach(([f, text]) => {
      mats.forEach((m) => !m.generating && text.includes(`@${m.name}`) && used.add(m.id))
      els.forEach((e) => text.includes(e.name) && e.bound?.forEach((id) => !s.hidden?.includes(`${f}:${e.id}:${id}`) && used.add(id)))
    }),
  )
  const list = mats.filter((m) => used.has(m.id))
  return { image: list.length, human: list.filter((m) => m.kind === 'human').length }
}

/** 统计标签：图标 + 名称 + 已用 / 上限，超出上限时标红；title 可覆盖默认悬浮说明 */
export function UsageTag({ icon: I, label, used, max, title }: { icon: LucideIcon; label: string; used: number; max: number; title?: string }) {
  const over = used > max
  return (
    <span title={title ?? (over ? `已超出上限 ${max}，请减少引用` : `${label}已引用 ${used}，上限 ${max}`)} className={`num inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-surface-2 px-2.5 text-[12px] ${over ? 'text-danger' : 'text-fg-3'}`}>
      <I size={14} className="shrink-0" />
      {label} {used}/{max}
    </span>
  )
}

/** 当前幕脚本编辑区：展示片段全部分镜，分镜时长 / 镜头 / 画面描述 / 台词可行内编辑 */
export function ActScript({ act, shots, els, mats, onPatch, onBoundary }: { act: Act; shots: ShotScript[]; els: BindEl[]; mats: Mat[]; onPatch: (i: number, p: ShotPatch) => void; /** 修改第 i 与 i+1 个分镜之间的分界时间 */ onBoundary: (i: number, t: number) => void }) {
  const names = useMemo(() => lineNames(shots), [shots])
  const deco = useMemo<Deco>(
    () => ({
      refs: [...mats.filter((m) => !m.generating).map((m) => ({ name: m.name, thumb: m.thumb, kind: 'mat' as const })), ...[...names.values()].map((n) => ({ name: n, kind: 'line' as const }))],
      els: els.map((e) => ({ id: e.id, name: e.name, type: e.type, mats: boundMats(e, mats) })),
    }),
    [mats, els, names],
  )
  const matMentions = useMemo<Mention[]>(() => (['image', 'human'] as const).flatMap((k) => mats.filter((m) => m.kind === k && !m.generating).map((m) => ({ name: m.name, thumb: m.thumb, group: MAT_NAME[k], kind: 'mat' as const }))), [mats])
  const descMentions = useMemo<Mention[]>(() => [...matMentions, ...[...names.values()].map((n) => ({ name: n, group: '台词', kind: 'line' as const }))], [matMentions, names])
  const usage = useMemo(() => usedMats(shots, els, mats), [shots, els, mats])
  const last = shots.length - 1
  return (
    <section key={act.id} aria-label={`片段 ${act.no} 脚本`} className="anim-fade-up rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      <header className="mb-3">
        <SectionTitle icon={ScrollText} title={`片段 ${act.no} 脚本`}>
          <span className="ml-1 min-w-0 truncate text-[12px] text-fg-3">点击文字直接修改，输入 @ 引用左侧素材</span>
          <span className="ml-auto flex shrink-0 items-center gap-2">
            <UsageTag icon={ImageIcon} label="图片" used={usage.image} max={MAX_IMAGE} />
            <UsageTag icon={User} label="数字人" used={usage.human} max={MAX_HUMAN} />
          </span>
        </SectionTitle>
      </header>
      <ol className="space-y-2.5">
        {shots.map((s, i) => {
          const dur = s.end - s.start
          const durEditable = last > 0
          return (
            <li key={s.no} className="rounded-md bg-surface-2/60 p-4">
              <div className="mb-2 flex items-center gap-2.5">
                <span className="num grid h-6 shrink-0 place-items-center rounded-xs bg-surface-3 px-1.5 text-[12px] font-semibold text-fg-2">{fmtShot(s)}</span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-fg" title={s.name}>
                  {s.name}
                </span>
                <span className="flex shrink-0 items-center rounded-sm bg-surface px-1">
                  <TimeInput label={`${fmtShot(s)} 开始时间`} value={s.start} locked={i === 0 ? '首个分镜的开始时间不可修改' : undefined} onCommit={(t) => onBoundary(i - 1, t)} />
                  <span className="text-[12px] text-fg-3">-</span>
                  <TimeInput label={`${fmtShot(s)} 结束时间`} value={s.end} locked={i === last ? '最后一个分镜的结束时间不可修改' : undefined} onCommit={(t) => onBoundary(i, t)} />
                  <span className="mx-1 h-3.5 w-px bg-line" />
                  <DurationInput value={dur} disabled={!durEditable} onCommit={(d) => (i < last ? onBoundary(i, s.start + d) : onBoundary(i - 1, s.end - d))} />
                </span>
              </div>
              <div className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-x-3 gap-y-1">
                <RowLabel icon={Camera}>分镜镜头</RowLabel>
                <ScriptText label={`${fmtShot(s)} 分镜镜头`} placeholder="描述景别与运镜" value={s.camera} onChange={(v) => v !== s.camera && onPatch(i, { camera: v })} deco={deco} hidden={hiddenIn(s, 'camera')} mentions={matMentions} onUnbind={(k) => onPatch(i, { hide: `camera:${k}` })} />
                <RowLabel icon={ImageIcon}>画面描述</RowLabel>
                <ScriptText label={`${fmtShot(s)} 画面描述`} placeholder="描述画面内容，输入 @ 引用素材或台词" value={s.desc} onChange={(v) => v !== s.desc && onPatch(i, { desc: v })} deco={deco} hidden={hiddenIn(s, 'desc')} mentions={descMentions} onUnbind={(k) => onPatch(i, { hide: `desc:${k}` })} />
                {s.lines.length ? (
                  s.lines.map((l) => (
                    <LineRow key={l.id} name={names.get(l.id)!}>
                      <ScriptText label={`${fmtShot(s)} ${names.get(l.id)}`} placeholder="输入台词" value={l.text} onChange={(v) => v !== l.text && onPatch(i, { line: { id: l.id, text: v } })} deco={deco} hidden={hiddenIn(s, l.id)} mentions={matMentions} onUnbind={(k) => onPatch(i, { hide: `${l.id}:${k}` })} />
                    </LineRow>
                  ))
                ) : (
                  <>
                    <RowLabel icon={MessageSquare}>台词</RowLabel>
                    <span className="py-1 text-[13px] leading-6 text-fg-3">本分镜无台词</span>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/**
 * 小说式片段脚本（自主创作 v2，置于「编辑脚本」总卡片内，无独立卡片背景）：不按分镜镜头 / 画面描述 / 台词分栏，整个片段连成一段完整文案；
 * 每个分镜依次为「镜头，画面。“台词”」，各部分行内可编辑，分镜数据结构不变（片段生成按分镜出画板）。
 * 标题行：片段名 · 起止时间（只读，随时长变化）· 片段总时长（可编辑，至少每个分镜 1 秒）· 素材引用统计。
 */
export function ActProse({ act, shots, els, mats, onPatch, onDuration }: { act: Act; shots: ShotScript[]; els: BindEl[]; mats: Mat[]; onPatch: (i: number, p: ShotPatch) => void; /** 修改片段总时长（秒） */ onDuration: (d: number) => void }) {
  const names = useMemo(() => lineNames(shots), [shots])
  const deco = useMemo<Deco>(
    () => ({
      refs: [...mats.filter((m) => !m.generating).map((m) => ({ name: m.name, thumb: m.thumb, kind: 'mat' as const })), ...[...names.values()].map((n) => ({ name: n, kind: 'line' as const }))],
      els: els.map((e) => ({ id: e.id, name: e.name, type: e.type, mats: boundMats(e, mats) })),
    }),
    [mats, els, names],
  )
  const matMentions = useMemo<Mention[]>(() => (['image', 'human'] as const).flatMap((k) => mats.filter((m) => m.kind === k && !m.generating).map((m) => ({ name: m.name, thumb: m.thumb, group: MAT_NAME[k], kind: 'mat' as const }))), [mats])
  const descMentions = useMemo<Mention[]>(() => [...matMentions, ...[...names.values()].map((n) => ({ name: n, group: '台词', kind: 'line' as const }))], [matMentions, names])
  const usage = useMemo(() => usedMats(shots, els, mats), [shots, els, mats])
  const mark = 'text-fg-3'
  const dur = shots.length ? shots[shots.length - 1].end - shots[0].start : 0
  return (
    <section aria-label={`片段 ${act.no} 脚本`}>
      <header className="mb-3 flex min-w-0 items-center gap-3">
        <h3 className="shrink-0 text-[14px] font-semibold text-fg">片段 {act.no}</h3>
        <span className="flex shrink-0 items-center rounded-sm bg-surface-2 pl-2.5">
          <span className="num text-[12px] text-fg-3" title="起止时间随片段时长自动调整">
            {fmtShotRange(shots)}
          </span>
          <span className="mx-2 h-3.5 w-px bg-line" />
          <DurationInput stepper value={dur} disabled={!shots.length} min={Math.max(1, shots.length)} label="片段时长" onCommit={onDuration} />
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          <UsageTag icon={ImageIcon} label="图片" used={usage.image} max={MAX_IMAGE} />
          <UsageTag icon={User} label="数字人" used={usage.human} max={MAX_HUMAN} />
        </span>
      </header>
      <div className="rounded-md bg-surface-2/60 px-5 py-4 text-[14px] leading-8 text-fg indent-[2em] [&_[data-bind]]:indent-0 [&_[data-ref]]:indent-0">
        {shots.map((s, i) => (
          <span key={s.no}>
            <ScriptText inline label={`${fmtShot(s)} 分镜镜头`} placeholder="镜头" value={s.camera} onChange={(v) => v !== s.camera && onPatch(i, { camera: v })} deco={deco} hidden={hiddenIn(s, 'camera')} mentions={matMentions} onUnbind={(k) => onPatch(i, { hide: `camera:${k}` })} />
            <span className={mark}>，</span>
            <ScriptText inline label={`${fmtShot(s)} 画面描述`} placeholder="画面" value={s.desc} onChange={(v) => v !== s.desc && onPatch(i, { desc: v })} deco={deco} hidden={hiddenIn(s, 'desc')} mentions={descMentions} onUnbind={(k) => onPatch(i, { hide: `desc:${k}` })} />
            <span className={mark}>。</span>
            {s.lines.map((l) => (
              <span key={l.id}>
                <span className={mark}>“</span>
                <ScriptText inline label={`${fmtShot(s)} ${names.get(l.id)}`} placeholder="台词" value={l.text} onChange={(v) => v !== l.text && onPatch(i, { line: { id: l.id, text: v } })} deco={deco} hidden={hiddenIn(s, l.id)} mentions={matMentions} onUnbind={(k) => onPatch(i, { hide: `${l.id}:${k}` })} />
                <span className={mark}>”</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </section>
  )
}

function RowLabel({ icon: I, children }: { icon: LucideIcon; children: string }) {
  return (
    <span className="flex h-8 items-center gap-1.5 text-[12px] text-fg-3">
      <I size={14} className="shrink-0" />
      {children}
    </span>
  )
}
function LineRow({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <>
      <span className="flex h-8 items-center">
        <span className="inline-flex h-5 items-center gap-1 rounded-xs bg-violet/15 px-1.5 text-[12px] leading-none font-medium text-violet">
          <MessageSquare size={12} />
          {name}
        </span>
      </span>
      {children}
    </>
  )
}
function DurationInput({ value, disabled, onCommit, min = 1, label = '分镜时长', stepper }: { value: number; disabled: boolean; onCommit: (d: number) => void; /** 最小时长（秒） */ min?: number; label?: string; /** 两侧加减按钮（每次 1 秒）+ 放大居中数字（片段总时长使用） */ stepper?: boolean }) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  if (disabled)
    return (
      <span title="仅一个分镜时时长与片段一致" className="num px-1.5 text-[12px] font-medium text-fg-2">
        {value}s
      </span>
    )
  const commit = () => {
    const d = Number(draft)
    if (!Number.isFinite(d) || d < min) return (toast.warning(min > 1 ? `${label}至少 ${min} 秒（每个分镜至少 1 秒）` : `${label}至少 1 秒`), setDraft(String(value)))
    if (Math.round(d) !== value) onCommit(Math.round(d))
    else setDraft(String(value))
  }
  if (stepper) {
    const stepCls = 'grid size-7 shrink-0 place-items-center rounded-xs text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg disabled:pointer-events-none disabled:opacity-40'
    return (
      <span role="group" aria-label={label} className="flex items-center gap-0.5 p-0.5">
        <button type="button" aria-label={`${label}减 1 秒`} title={value <= min ? `${label}至少 ${min} 秒` : '减 1 秒'} disabled={value <= min} onClick={() => onCommit(value - 1)} className={stepCls}>
          <Minus size={14} />
        </button>
        <label className="flex items-baseline justify-center text-[14px] font-semibold text-fg" title={label}>
          <input aria-label={`${label}（秒）`} value={draft} inputMode="numeric" onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="num h-7 w-9 rounded-xs bg-transparent text-center outline-none transition-colors hover:bg-surface-3 focus:bg-surface-3 focus:ring-2 focus:ring-accent/30" />
          <span className="text-[12px] font-medium text-fg-3">s</span>
        </label>
        <button type="button" aria-label={`${label}加 1 秒`} title="加 1 秒" onClick={() => onCommit(value + 1)} className={stepCls}>
          <Plus size={14} />
        </button>
      </span>
    )
  }
  return (
    <label className="flex items-center pr-1.5 text-[12px] font-medium text-fg-2" title={label}>
      <input aria-label={`${label}（秒）`} value={draft} inputMode="numeric" onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="num h-7 w-8 rounded-xs bg-transparent text-right outline-none transition-colors hover:bg-surface-3 focus:bg-surface-3 focus:ring-2 focus:ring-accent/30" />s
    </label>
  )
}

/* ======================= 全局绑定元素 ======================= */

/** 单选绑定的元素类型：人物元素（绑定数字人）只绑定一个素材，回显为独占一行的素材卡片；其余类型可多选 */
const SINGLE_BIND: Partial<Record<BindType, true>> = { character: true }
const isSingle = (el: Pick<BindEl, 'type'>) => !!SINGLE_BIND[el.type]

export function ElementBar({ els, acts, mats, scripts, onRename, onBind, onUnbind }: { els: BindEl[]; acts: Act[]; mats: Mat[]; /** 各片段分镜脚本：传入时标题右侧显示「分镜拆解表」按钮 */ scripts?: Scripts; /** 不传时元素卡片不显示「重命名」 */ onRename?: (el: BindEl, name: string) => void; onBind: (el: BindEl, matIds: string[]) => void; /** 不传 matId 时解除全部绑定 */ onUnbind: (el: BindEl, matId?: string) => void }) {
  const [table, setTable] = useState(false)
  const [renaming, setRenaming] = useState<BindEl | null>(null)
  const [binding, setBinding] = useState<BindEl | null>(null)
  const [folded, setFolded] = useState(false)
  return (
    <section aria-label="全局绑定元素" className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
      <header className={folded ? '' : 'mb-3'}>
        <SectionTitle icon={Link} title="全局绑定元素">
          {scripts && (
            <span className="-my-1.5 ml-0.5">
              <IconBtn icon={Grid3x3} label="分镜拆解表" onClick={() => setTable(true)} />
            </span>
          )}
          <Btn v="ghost" s="sm" aria-expanded={!folded} onClick={() => setFolded((f) => !f)} className="ml-auto shrink-0 !text-fg-3 hover:!text-fg">
            {folded ? '展开' : '折叠'}
            <ChevronDown size={16} className={`transition-transform duration-200 ${folded ? '' : 'rotate-180'}`} />
          </Btn>
        </SectionTitle>
      </header>
      {folded ? null : els.length ? (
        <ScrollArea axis="x" buttons>
          <ul className="flex items-stretch gap-2.5">
            {els.map((el) => {
              const single = isSingle(el)
              const all = boundMats(el, mats)
              const bound = single ? all.slice(0, 1) : all
              return (
                <li key={el.id} className={`flex w-[264px] shrink-0 flex-col rounded-md p-3 transition-colors duration-200 ${bound.length ? 'bg-accent-soft' : 'bg-surface-2'}`}>
                  <div className="flex items-center gap-2.5">
                    <Frame el={el} act={acts.find((a) => el.acts.includes(a.id) && (a.cover || a.clip))} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[13px] font-semibold ${EL_TEXT[el.type]}`} title={el.name}>
                        {el.name}
                      </span>
                      <span className="block truncate text-[11px] text-fg-3">{el.name !== el.original ? `原名：${el.original}` : `出现在 ${el.acts.length} 个片段`}</span>
                    </span>
                    <Tag tone={TONE[el.type]}>{el.typeName}</Tag>
                  </div>
                  {bound.length > 0 && (
                    <div className="anim-fade-up mt-2.5 flex items-center gap-1.5 rounded-sm bg-surface p-1.5">
                      {single ? <BoundOne m={bound[0]} onRemove={() => onUnbind(el)} /> : <BoundStack list={bound} onRemove={(m) => onUnbind(el, m.id)} />}
                    </div>
                  )}
                  <div className={`mt-auto grid gap-2 pt-3 ${onRename ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {onRename && (
                      <Btn v="secondary" s="sm" onClick={() => setRenaming(el)}>
                        <Pencil size={16} />
                        重命名
                      </Btn>
                    )}
                    <Btn v="secondary" s="sm" onClick={() => setBinding(el)}>
                      {single && bound.length ? <RotateCcw size={16} /> : <Link size={16} />}
                      {!bound.length ? '绑定素材' : single ? '重新选择' : `管理素材 ${bound.length}`}
                    </Btn>
                  </div>
                </li>
              )
            })}
          </ul>
        </ScrollArea>
      ) : (
        <p className="rounded-md bg-surface-2 px-4 py-6 text-center text-[12.5px] text-fg-3">当前拆解结果中没有可绑定的人物、商品或场景元素</p>
      )}
      <RenameModal el={renaming} taken={(n) => els.some((e) => e.id !== renaming?.id && e.name === n)} onClose={() => setRenaming(null)} onSave={(n) => (renaming && onRename?.(renaming, n), setRenaming(null))} />
      <BindModal el={binding} mats={mats} onClose={() => setBinding(null)} onBind={(ids) => (binding && onBind(binding, ids), setBinding(null))} />
      {scripts && <ScriptTableModal open={table} onClose={() => setTable(false)} acts={acts} scripts={scripts} els={els} mats={mats} />}
    </section>
  )
}

const THUMB = 40
const THUMB_GAP = 6

/** 单选绑定的素材：独占一行，左侧缩略图、右侧名称与类型 / 描述；悬停时右上角出现与多选缩略图一致的移除按钮 */
function BoundOne({ m, onRemove }: { m: Mat; onRemove: () => void }) {
  const sub = m.desc ? `${MAT_NAME[m.kind]} · ${m.desc}` : MAT_NAME[m.kind]
  return (
    <div className="group/mat relative flex min-w-0 flex-1 items-center gap-2.5">
      <MatThumb m={m} className="size-10" />
      <span className="min-w-0 flex-1 pr-3">
        <span className="block truncate text-[13px] font-medium text-fg" title={m.name}>
          {m.name}
        </span>
        <span className="mt-0.5 block truncate text-[11.5px] text-fg-3" title={sub}>
          {sub}
        </span>
      </span>
      <button
        type="button"
        aria-label={`移除「${m.name}」`}
        title="移除"
        onClick={onRemove}
        className="absolute -top-2.5 -right-2.5 grid size-4 cursor-pointer place-items-center rounded-full bg-fg/80 text-surface opacity-0 transition-opacity duration-150 outline-none group-hover/mat:opacity-100 hover:bg-danger focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <X size={10} strokeWidth={3} />
      </button>
    </div>
  )
}

/** 已绑定素材缩略图：按绑定顺序横向排列；超出展示区域时收拢为扑克牌式堆叠，悬停 / 聚焦的素材浮至最上层 */
function BoundStack({ list, onRemove }: { list: Mat[]; onRemove: (m: Mat) => void }) {
  const ref = useRef<HTMLUListElement>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const n = list.length
  const step = n > 1 && w ? Math.max(8, Math.min(THUMB + THUMB_GAP, (w - THUMB) / (n - 1))) : THUMB + THUMB_GAP
  const stacked = step < THUMB + THUMB_GAP
  return (
    <ul ref={ref} aria-label="已绑定素材" className="relative h-10 min-w-0 flex-1">
      {list.map((m, i) => (
        <li
          key={m.id}
          title={m.name}
          style={{ left: i * step, '--z': i + 1 } as CSSProperties}
          className="group/mat absolute top-0 z-[var(--z)] transition-[left,translate] duration-200 focus-within:z-50 focus-within:-translate-y-0.5 hover:z-50 hover:-translate-y-0.5"
        >
          <MatThumb m={m} className={`size-10 ring-2 ring-surface ${stacked ? 'shadow-[var(--shadow-1)]' : ''}`} />
          <button
            type="button"
            aria-label={`移除「${m.name}」`}
            title="移除"
            onClick={() => onRemove(m)}
            className="absolute -top-1 -right-1 grid size-4 cursor-pointer place-items-center rounded-full bg-fg/80 text-surface opacity-0 transition-opacity duration-150 outline-none group-hover/mat:opacity-100 hover:bg-danger focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <X size={10} strokeWidth={3} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function RenameModal({ el, onClose, onSave, taken }: { el: BindEl | null; onClose: () => void; onSave: (name: string) => void; taken: (n: string) => boolean }) {
  const [name, setName] = useState('')
  useEffect(() => void (el && setName(el.name)), [el])
  const n = name.trim()
  const dup = !!n && taken(n)
  return (
    <Modal open={!!el} onClose={onClose} size="md" label="重命名元素">
      <TitleHead title="重命名元素" />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <div className="flex flex-col gap-2">
          <Field label={`${el?.typeName ?? ''}名称`} required value={name} onChange={setName} max={20} error={dup ? '已有同名元素' : undefined} />
          <p className="text-[12px] whitespace-nowrap text-fg-3">将同步修改所有片段脚本中的「{el?.name ?? ''}」</p>
        </div>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn disabled={!n || dup || n === el?.name} onClick={() => onSave(n)}>
          确认
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

function BindModal({ el, mats, onClose, onBind }: { el: BindEl | null; mats: Mat[]; onClose: () => void; onBind: (matIds: string[]) => void }) {
  const [sel, setSel] = useState<string[]>([])
  const [single, setSingle] = useState(false) // 关闭动画期间保持打开时的模式
  useEffect(() => {
    if (!el) return
    const s = isSingle(el)
    setSingle(s)
    const ids = boundMats(el, mats).map((m) => m.id)
    setSel(s ? ids.slice(0, 1) : ids)
  }, [el]) // eslint-disable-line react-hooks/exhaustive-deps
  const ready = mats.filter((m) => !m.generating)
  // 单选：点击即替换为当前素材；多选：加选 / 反选
  const toggle = (id: string) => setSel((l) => (single ? [id] : l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  const had = !!el?.bound?.length
  const title = single && had ? '重新选择' : had ? '管理素材' : '绑定素材'
  return (
    <Modal open={!!el} onClose={onClose} size="md" label={title}>
      <TitleHead title={`${title} · ${el?.name ?? ''}`} />
      <ModalBody className="space-y-4">
        {ready.length ? (
          (['image', 'human'] as const).map((k) => {
            const list = ready.filter((m) => m.kind === k)
            return (
              list.length > 0 && (
                <div key={k}>
                  <div className="mb-2 text-[12px] font-medium text-fg-3">{MAT_NAME[k]}</div>
                  <div className="grid grid-cols-4 gap-2.5">
                    {list.map((m) => {
                      const no = sel.indexOf(m.id) + 1
                      return (
                        <Btn key={m.id} v="ghost" aria-pressed={!!no} onClick={() => toggle(m.id)} className={`relative !h-auto flex-col !items-stretch gap-1.5 !p-1.5 ${no ? '!bg-accent-soft ring-2 ring-accent' : '!bg-surface-2'}`}>
                          <MatThumb m={m} className="aspect-square w-full" />
                          <span className="truncate text-[12px] text-fg">{m.name}</span>
                          {no > 0 && <span className="num absolute top-2.5 right-2.5 grid size-5 place-items-center rounded-full bg-accent text-[11px] font-semibold text-white shadow-sm">{single ? <CheckIcon size={12} strokeWidth={3} /> : no}</span>}
                        </Btn>
                      )
                    })}
                  </div>
                </div>
              )
            )
          })
        ) : (
          <p className="rounded-md bg-surface-2 px-4 py-8 text-center text-[13px] text-fg-3">左侧「素材选择」暂无可用素材，请先添加图片或数字人</p>
        )}
      </ModalBody>
      <ModalFoot note={single ? '单选，确认后替换当前绑定；仅可选择左侧「素材选择」中的素材' : '可多选，按选择顺序排列；仅可选择左侧「素材选择」中的素材'}>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        {single ? (
          <Btn disabled={!sel.length} onClick={() => onBind(sel)}>
            确认绑定
          </Btn>
        ) : (
          <Btn disabled={!sel.length && !had} onClick={() => onBind(sel)}>
            {sel.length ? `确认绑定（${sel.length}）` : '解除全部绑定'}
          </Btn>
        )}
      </ModalFoot>
    </Modal>
  )
}
