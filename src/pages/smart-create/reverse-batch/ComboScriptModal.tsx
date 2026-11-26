import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AtSign,
  Btn,
  Camera,
  Drawer,
  ELEMENT_TONE,
  FIELD_GAP,
  Field,
  Grid3x3,
  IconBtn,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Modal,
  ModalBody,
  ModalFoot,
  RotateCcw,
  Play,
  ScrollText,
  Tag,
  TitleHead,
  WxMaterialLibrary,
  X,
  toast,
  type LucideIcon,
} from '@/aurora-kit'
import { SectionTitle } from '../element/ActEditor'
import { fmtSec } from '../element/analyze'
import { td as baseTd, th } from '../element/WorkshopModals'
import {
  RB_EL_META,
  cloneScript,
  comboNoName,
  pad2,
  type RBCombo,
  type RBComboPick,
  type RBDepthVideo,
  type RBElement,
  type RBShotScript,
} from './data'

/* ======================= 逆向工坊同款：元素位置高亮 + 绑定素材胶囊 + 行内富文本脚本编辑 ======================= */

/** @ 引用仅支持深度视频（不支持 @元素 与 @台词） */
type ScriptRef = { name: string; thumb?: string }
type ScriptDeco = {
  refs: ScriptRef[]
  els: {
    id: string
    name: string
    type: RBElement['type']
    pick?: RBComboPick
  }[]
}
type ScriptMention = {
  name: string
  thumb?: string
}

const esc = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const depthRefChip = (r: ScriptRef) =>
  `<span contenteditable="false" data-ref="${esc(r.name)}" class="mx-0.5 inline-flex h-5 items-center gap-1 rounded-xs bg-accent-soft px-1.5 align-middle text-[12px] leading-none font-medium text-accent">${r.thumb ? `<img src="${esc(r.thumb)}" alt="" class="size-3.5 rounded-xs object-cover grayscale" draggable="false">` : ''}${esc(r.name)}</span>`

const boundPickChip = (el: ScriptDeco['els'][number]) => {
  const pick = el.pick
  if (!pick) return ''
  const thumb = pick.mat.asset.src
  const matName = pick.mat.asset.name
  const tint = RB_EL_META[el.type].tint
  return `<span contenteditable="false" data-bind class="mr-0.5 ml-1 inline-flex h-5 items-center gap-1 rounded-full pr-2 ${thumb ? 'pl-0.5' : 'pl-2'} align-middle text-[12px] leading-none font-medium ${tint}">${thumb ? `<img src="${esc(thumb)}" alt="" class="size-4 rounded-full object-cover" draggable="false">` : ''}${esc(matName)}</span>`
}

/**
 * 将纯文本脚本渲染为带高亮的 HTML（完全对齐逆向工坊 ScriptEditor.toHtml）：
 * - 命中全局元素名称（如「出镜人物」「主推商品」「搭配道具」「实景背景」）时按 ELEMENT_TONE 分类色高亮文字，并在右侧紧跟当前组合绑定的素材胶囊
 * - 命中 @台词N 引用时渲染为台词胶囊标签
 */
function toScriptHtml(text: string, deco: ScriptDeco): string {
  const tokens = [
    ...deco.refs.map((r) => `@${r.name}`),
    ...deco.els.map((e) => e.name),
  ]
    .filter((t) => t.replace('@', '').trim().length > 0)
    .sort((a, b) => b.length - a.length)

  if (!tokens.length) return esc(text)

  let out = ''
  let last = 0
  const pattern = new RegExp(tokens.map(escRe).join('|'), 'g')
  for (const m of text.matchAll(pattern)) {
    const idx = m.index ?? 0
    out += esc(text.slice(last, idx))
    const tok = m[0]
    const ref = tok.startsWith('@') ? deco.refs.find((r) => `@${r.name}` === tok) : undefined
    const el = !ref ? deco.els.find((e) => e.name === tok) : undefined
    if (ref) {
      out += depthRefChip(ref)
    } else if (el) {
      out += `<span data-el class="font-semibold ${RB_EL_META[el.type].text}">${esc(tok)}</span>${boundPickChip(el)}`
    } else {
      out += esc(tok)
    }
    last = idx + tok.length
  }
  return out + esc(text.slice(last))
}

function toPlainScriptText(node: Node): string {
  let s = ''
  node.childNodes.forEach((c) => {
    if (c.nodeType === Node.TEXT_NODE) {
      s += c.textContent ?? ''
    } else if (c instanceof HTMLElement) {
      if (c.dataset.ref) {
        s += `@${c.dataset.ref}`
      } else if (c.dataset.bind === undefined && c.tagName !== 'BR') {
        s += toPlainScriptText(c)
      }
    }
  })
  return s.replace(/\n/g, '')
}

/** 只读高亮展示组件（供分镜拆解表等只读场景展示元素高亮） */
export function HighlightedScriptView({
  text,
  elements,
  picks = [],
  depthVideos = [],
}: {
  text: string
  elements: RBElement[]
  picks?: RBComboPick[]
  depthVideos?: RBDepthVideo[]
}) {
  const deco = useMemo<ScriptDeco>(
    () => ({
      refs: depthVideos.filter((d) => !d.extracting).map((d) => ({ name: d.name, thumb: d.poster })),
      els: elements.map((e) => ({
        id: e.id,
        name: e.name,
        type: e.type,
        pick: picks.find((p) => p.elId === e.id),
      })),
    }),
    [elements, picks, depthVideos],
  )
  return <span dangerouslySetInnerHTML={{ __html: toScriptHtml(text, deco) }} />
}

/**
 * 逆向工坊同款富文本行内脚本编辑框：
 * - 常态与失焦后自动高亮所有涉及全局元素的位置文字，并展示绑定素材胶囊与 @台词 标签
 * - 点击即可行内编辑，输入 @ 可快速插入全局元素或台词引用
 */
function RBScriptText({
  value,
  onChange,
  deco,
  mentions,
  label,
  placeholder,
}: {
  value: string
  onChange: (next: string) => void
  deco: ScriptDeco
  mentions: ScriptMention[]
  label: string
  placeholder: string
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState(false)
  const anchorRef = useRef<{ node: Text; at: number } | null>(null)
  const [pop, setPop] = useState<{ x: number; y: number; q: string } | null>(null)
  const [hi, setHi] = useState(0)

  const decoSig = useMemo(
    () =>
      JSON.stringify({
        refs: deco.refs,
        els: deco.els.map((e) => [e.id, e.name, e.type, e.pick?.mat.id, e.pick?.mat.asset.name]),
      }),
    [deco],
  )

  useLayoutEffect(() => {
    if (boxRef.current && !focused) {
      boxRef.current.innerHTML = toScriptHtml(value, deco)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, decoSig, focused])

  const filtered = pop
    ? mentions.filter((m) => m.name.toLowerCase().includes(pop.q.toLowerCase()))
    : []

  const closePop = () => {
    anchorRef.current = null
    setPop(null)
  }

  const emitChange = () => {
    if (boxRef.current) onChange(toPlainScriptText(boxRef.current))
  }

  const trackMention = () => {
    const sel = window.getSelection()
    const node = sel?.anchorNode
    if (!sel || !node || node.nodeType !== Node.TEXT_NODE || !sel.isCollapsed) {
      closePop()
      return
    }
    const offset = sel.anchorOffset
    const cur = anchorRef.current
    if (cur && cur.node === node && offset > cur.at && !/\s/.test(node.textContent!.slice(cur.at + 1, offset))) {
      setPop((p) => p && { ...p, q: node.textContent!.slice(cur.at + 1, offset) })
      return
    }
    if (node.textContent![offset - 1] === '@') {
      const rect = sel.getRangeAt(0).getBoundingClientRect()
      anchorRef.current = { node: node as Text, at: offset - 1 }
      setHi(0)
      setPop({ x: rect.left, y: rect.bottom + 6, q: '' })
      return
    }
    closePop()
  }

  const pickMention = (m: ScriptMention) => {
    const cur = anchorRef.current
    const sel = window.getSelection()
    if (!cur || !sel) {
      closePop()
      return
    }
    const end = sel.anchorNode === cur.node ? sel.anchorOffset : cur.at + 1
    const range = document.createRange()
    range.setStart(cur.node, cur.at)
    range.setEnd(cur.node, end)
    range.deleteContents()

    const tpl = document.createElement('template')
    tpl.innerHTML = depthRefChip({ name: m.name, thumb: m.thumb })
    const chip = tpl.content.firstChild!
    range.insertNode(chip)
    range.setStartAfter(chip)
    range.collapse(true)
    sel.removeAllRanges()
    sel.addRange(range)
    closePop()
    emitChange()
  }

  useEffect(() => {
    if (!pop) return
    const onOff = (e: Event) => {
      if (!(e.target instanceof Node && document.querySelector('[data-rb-mention-pop]')?.contains(e.target))) {
        closePop()
      }
    }
    window.addEventListener('scroll', onOff, true)
    window.addEventListener('resize', closePop)
    return () => {
      window.removeEventListener('scroll', onOff, true)
      window.removeEventListener('resize', closePop)
    }
  }, [pop])

  return (
    <>
      <div
        ref={boxRef}
        role="textbox"
        aria-label={label}
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        data-placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          closePop()
          emitChange()
        }}
        onInput={() => {
          emitChange()
          trackMention()
        }}
        onKeyUp={(e) => ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && trackMention()}
        onPaste={(e) => {
          e.preventDefault()
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' '))
        }}
        onKeyDown={(e) => {
          if (pop && filtered.length) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setHi((i) => (i + (e.key === 'ArrowDown' ? 1 : filtered.length - 1)) % filtered.length)
              return
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault()
              pickMention(filtered[Math.min(hi, filtered.length - 1)])
              return
            }
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            if (pop) closePop()
            else boxRef.current?.blur()
            return
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            boxRef.current?.blur()
          }
        }}
        className="-mx-2 min-h-8 rounded-sm px-2 py-1 text-[13px] leading-6 break-words whitespace-pre-wrap text-fg outline-none transition-colors empty:before:text-fg-3 empty:before:content-[attr(data-placeholder)] hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-accent/30"
      />

      {pop &&
        createPortal(
          <div
            data-rb-mention-pop
            role="listbox"
            aria-label="引用深度视频"
            className="anim-fade-up fixed z-[1100] w-60 overflow-hidden rounded-md bg-surface-3 p-1 shadow-[var(--shadow-4)]"
            style={{
              left: Math.min(pop.x, window.innerWidth - 256),
              top: Math.min(pop.y, window.innerHeight - 300),
            }}
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className="flex items-center gap-1.5 px-2 pt-1.5 pb-1 text-[11.5px] text-fg-3">
              <AtSign size={16} className="scale-75" />
              引用深度视频{pop.q && `：${pop.q}`}
            </div>
            {filtered.length ? (
              <div className="max-h-60 overflow-y-auto">
                {filtered.map((m, i) => (
                  <Btn
                    key={m.name}
                    v="ghost"
                    s="sm"
                    role="option"
                    aria-selected={i === hi}
                    onMouseEnter={() => setHi(i)}
                    onClick={() => pickMention(m)}
                    className={`w-full justify-start! gap-2 ${i === hi ? 'bg-surface-2!' : ''}`}
                  >
                    <span className="relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-xs bg-surface-2 text-fg-3">
                      {m.thumb ? (
                        <img src={m.thumb} alt="" className="size-5 rounded-xs object-cover" />
                      ) : (
                        <Play size={16} variant="solid" className="scale-65" />
                      )}
                    </span>
                    <span className="truncate">{m.name}</span>
                  </Btn>
                ))}
              </div>
            ) : (
              <p className="px-2 py-3 text-[12px] leading-relaxed text-fg-3">
                {mentions.length ? '没有匹配的深度视频' : '左侧「深度视频」暂无可用视频，请先选择或创建深度视频'}
              </p>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

/* ======================= 时间轴与时长输入（对齐逆向工坊 ActScript） ======================= */

const parseTimeSec = (raw: string): number | null => {
  const m = raw.trim().match(/^(?:(\d{1,2})[:：])?(\d{1,3})$/)
  return m ? Number(m[1] ?? 0) * 60 + Number(m[2]) : null
}

function ShotTimeInput({
  value,
  onCommit,
  locked,
  label,
}: {
  value: number
  onCommit?: (sec: number) => void
  locked?: string
  label: string
}) {
  const [draft, setDraft] = useState(fmtSec(value))
  useEffect(() => setDraft(fmtSec(value)), [value])

  if (locked || !onCommit) {
    return (
      <span title={locked} className="num inline-flex h-7 items-center px-1.5 text-[12px] text-fg-3">
        {fmtSec(value)}
      </span>
    )
  }

  const commit = () => {
    const sec = parseTimeSec(draft)
    if (sec === null) {
      toast.warning('请输入正确的时间格式，如 00:05')
      setDraft(fmtSec(value))
      return
    }
    if (sec !== value) onCommit(sec)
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

function ShotDurationInput({
  value,
  onCommit,
  label,
}: {
  value: number
  onCommit: (dur: number) => void
  label: string
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])

  const commit = () => {
    const d = Number(draft)
    if (!Number.isFinite(d) || d < 1) {
      toast.warning('分镜时长至少 1 秒')
      setDraft(String(value))
      return
    }
    const clamped = Math.min(15, Math.round(d))
    if (clamped !== value) onCommit(clamped)
    else setDraft(String(value))
  }

  return (
    <label
      title={label}
      className="inline-flex h-7 cursor-text items-center justify-center gap-0.5 rounded-xs px-2 text-[12px] font-medium text-fg transition-colors hover:bg-surface-3 focus-within:bg-surface-3 focus-within:ring-2 focus-within:ring-accent/30"
    >
      <input
        aria-label={`${label}（秒）`}
        value={draft}
        inputMode="numeric"
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        style={{ width: `${Math.max(1, draft.length)}ch` }}
        className="num bg-transparent text-right text-fg outline-none"
      />
      <span className="text-fg-2">s</span>
    </label>
  )
}

function RowLabel({ icon: I, children }: { icon: LucideIcon; children: string }) {
  return (
    <span className="flex h-8 items-center gap-1.5 text-[12px] text-fg-3">
      <I size={16} className="shrink-0 scale-90" />
      {children}
    </span>
  )
}

function LineRow({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <>
      <span className="flex h-8 items-center">
        <span
          className={`inline-flex h-5 items-center gap-1 rounded-xs px-1.5 text-[12px] leading-none font-medium ${ELEMENT_TONE.copy.tint}`}
        >
          <MessageSquare size={16} className="scale-75" />
          {name}
        </span>
      </span>
      {children}
    </>
  )
}

/* ======================= 单片段分镜脚本编辑列表（逆向工坊样式，弹窗与结果页二级编辑共用） ======================= */

export function ShotScriptEditorList({
  shots,
  elements,
  picks = [],
  depthVideos = [],
  onChange,
}: {
  shots: RBShotScript[]
  elements: RBElement[]
  picks?: RBComboPick[]
  depthVideos?: RBDepthVideo[]
  onChange: (next: RBShotScript[]) => void
}) {
  const readyDepths = useMemo(() => depthVideos.filter((d) => !d.extracting), [depthVideos])
  const deco = useMemo<ScriptDeco>(
    () => ({
      refs: readyDepths.map((d) => ({ name: d.name, thumb: d.poster })),
      els: elements.map((e) => ({
        id: e.id,
        name: e.name,
        type: e.type,
        pick: picks.find((p) => p.elId === e.id),
      })),
    }),
    [readyDepths, elements, picks],
  )

  const depthMentions = useMemo<ScriptMention[]>(
    () =>
      readyDepths.map((d) => ({
        name: d.name,
        thumb: d.poster,
      })),
    [readyDepths],
  )

  const patchShot = (idx: number, patch: Partial<Omit<RBShotScript, 'line'>> & { lineText?: string }) => {
    onChange(
      shots.map((s, i) =>
        i !== idx
          ? s
          : {
              ...s,
              ...(patch.title !== undefined && { title: patch.title }),
              ...(patch.camera !== undefined && { camera: patch.camera }),
              ...(patch.desc !== undefined && { desc: patch.desc }),
              ...(patch.lineText !== undefined && { line: { ...s.line, text: patch.lineText } }),
            },
      ),
    )
  }

  const handleBoundary = (idx: number, nextTime: number) => {
    if (idx < 0 || idx >= shots.length - 1) return
    const lo = shots[idx].start + 1
    const hi = shots[idx + 1].end - 1
    const clamped = Math.min(hi, Math.max(lo, nextTime))
    if (clamped !== nextTime) {
      toast.info(`已调整为 ${fmtSec(clamped)}，需保证每个分镜至少 1 秒且时间连续`)
    }
    onChange(
      shots.map((s, k) =>
        k === idx ? { ...s, end: clamped } : k === idx + 1 ? { ...s, start: clamped } : s,
      ),
    )
  }

  const handleDuration = (idx: number, nextDur: number) => {
    const dur = Math.max(1, Math.min(15, Math.round(nextDur)))
    let cursor = shots[0]?.start ?? 0
    onChange(
      shots.map((s, i) => {
        const d = i === idx ? dur : Math.max(1, s.end - s.start)
        const start = cursor
        const end = cursor + d
        cursor = end
        return { ...s, start, end }
      }),
    )
  }

  const lastIdx = shots.length - 1

  return (
    <ol className="space-y-2.5">
      {shots.map((s, i) => {
        const shotTag = `#${pad2(s.no)}`
        const dur = Math.max(1, s.end - s.start)
        return (
          <li key={s.no} className="rounded-md bg-surface-2/60 p-4">
            {/* 分镜标题行（完全对齐逆向工坊 ActScript） */}
            <div className="mb-2 flex items-center gap-2.5">
              <span className="num grid h-6 shrink-0 place-items-center rounded-xs bg-surface-3 px-1.5 text-[12px] font-semibold text-fg-2">
                {shotTag}
              </span>
              <input
                aria-label={`${shotTag} 分镜名称`}
                value={s.title}
                onChange={(e) => patchShot(i, { title: e.target.value })}
                className="min-w-0 flex-1 truncate rounded-xs bg-transparent px-1 py-0.5 text-[13.5px] font-semibold text-fg outline-none transition-colors hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-accent/30"
              />
              <span className="flex shrink-0 items-center rounded-sm bg-surface p-0.5">
                <ShotTimeInput
                  label={`${shotTag} 开始时间`}
                  value={s.start}
                  locked={i === 0 ? '首个分镜的开始时间不可修改' : undefined}
                  onCommit={(t) => handleBoundary(i - 1, t)}
                />
                <span className="text-[12px] text-fg-3">-</span>
                <ShotTimeInput
                  label={`${shotTag} 结束时间`}
                  value={s.end}
                  locked={i === lastIdx ? '可通过右侧秒数调整末尾分镜时长' : undefined}
                  onCommit={(t) => handleBoundary(i, t)}
                />
                <span className="mx-1 h-3.5 w-px bg-line" />
                <ShotDurationInput
                  label={`${shotTag} 分镜时长`}
                  value={dur}
                  onCommit={(d) => handleDuration(i, d)}
                />
              </span>
            </div>

            {/* 分镜镜头 / 画面描述 / 台词三栏行内编辑（元素位置高亮 + 绑定素材胶囊回显） */}
            <div className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-x-3 gap-y-1">
              <RowLabel icon={Camera}>分镜镜头</RowLabel>
              <RBScriptText
                label={`${shotTag} 分镜镜头`}
                placeholder="描述景别与运镜，输入 @ 引用深度视频"
                value={s.camera}
                onChange={(v) => v !== s.camera && patchShot(i, { camera: v })}
                deco={deco}
                mentions={depthMentions}
              />

              <RowLabel icon={ImageIcon}>画面描述</RowLabel>
              <RBScriptText
                label={`${shotTag} 画面描述`}
                placeholder="描述画面内容，输入 @ 引用深度视频"
                value={s.desc}
                onChange={(v) => v !== s.desc && patchShot(i, { desc: v })}
                deco={deco}
                mentions={depthMentions}
              />

              <LineRow name={s.line.label}>
                <RBScriptText
                  label={`${shotTag} ${s.line.label}`}
                  placeholder="输入台词"
                  value={s.line.text}
                  onChange={(v) => v !== s.line.text && patchShot(i, { lineText: v })}
                  deco={deco}
                  mentions={depthMentions}
                />
              </LineRow>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/* ======================= 脚本详情右侧抽屉（组合生成列表「脚本详情」及结果页「编辑视频」触发） ======================= */

export function ComboScriptDrawer({
  open,
  combo,
  comboNo,
  titleLabel,
  elements,
  depthVideos = [],
  script,
  initialScript,
  onClose,
  onSaveCombo,
}: {
  open: boolean
  combo: RBCombo | null
  comboNo: number
  /** 自定义标题后缀（例如从「组合 02-1」点击编辑跳回时展示「脚本详情 · 组合 02-1」） */
  titleLabel?: string
  elements: RBElement[]
  depthVideos?: RBDepthVideo[]
  script: RBShotScript[]
  initialScript: RBShotScript[]
  onClose: () => void
  onSaveCombo: (comboId: string, next: RBShotScript[]) => void
}) {
  const [draft, setDraft] = useState<RBShotScript[]>(() => cloneScript(script))

  useEffect(() => {
    if (open) {
      setDraft(cloneScript(script))
    }
  }, [open, script])

  const displayName = titleLabel || (comboNo > 0 ? comboNoName(comboNo) : '')
  const drawerTitle = displayName ? `脚本详情 · ${displayName}` : '脚本详情'
  const picks = combo?.picks ?? []

  return (
    <Drawer open={open} onClose={onClose} side="right" width={640} label={drawerTitle}>
      <TitleHead title={drawerTitle} right={<IconBtn n="x" label="关闭" onClick={onClose} />} />

      <ModalBody className="space-y-5">
        {/* 当前组合绑定的元素素材概览 */}
        <section aria-label="当前组合素材">
          <header className="mb-2.5 flex items-center justify-between gap-2">
            <SectionTitle icon={Layers} title="当前组合元素" />
            <span className="num text-[12px] text-fg-3">{picks.length} 项替换</span>
          </header>
          {picks.length > 0 ? (
            <ul className="grid grid-cols-2 gap-2">
              {picks.map((p) => {
                const meta = RB_EL_META[p.type]
                return (
                  <li
                    key={p.elId}
                    className="flex min-w-0 items-center gap-2 rounded-md bg-surface-2 p-2"
                  >
                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-xs bg-surface text-fg-3">
                      {p.mat.asset.src ? (
                        <img
                          src={p.mat.asset.src}
                          alt={p.mat.asset.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <WxMaterialLibrary size={16} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-[11px] font-medium ${meta.text}`}>
                        {p.elName}
                      </div>
                      <div className="truncate text-[12.5px] font-medium text-fg" title={p.mat.asset.name}>
                        {p.mat.asset.name}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="grid h-12 place-items-center rounded-md bg-surface-2 text-[12px] text-fg-3">
              保留原视频默认元素
            </div>
          )}
        </section>

        <section aria-label="片段分镜脚本">
          <header className="mb-3">
            <SectionTitle icon={ScrollText} title="片段脚本">
              <span className="ml-1 truncate text-[12px] text-fg-3">
                点击文字直接编辑，输入 @ 引用深度视频
              </span>
            </SectionTitle>
          </header>

          <ShotScriptEditorList
            shots={draft}
            elements={elements}
            picks={picks}
            depthVideos={depthVideos}
            onChange={setDraft}
          />
        </section>
      </ModalBody>

      <ModalFoot note="保存后仅作用于当前组合脚本">
        <Btn
          v="ghost"
          onClick={() => {
            setDraft(cloneScript(initialScript))
            toast.info('已恢复为拆解初始脚本，点击保存生效')
          }}
        >
          <RotateCcw size={16} />
          恢复默认
        </Btn>
        <Btn
          v="primary"
          onClick={() => {
            if (combo) {
              onSaveCombo(combo.id, draft)
              toast.success(`已保存${displayName || comboNoName(comboNo)}的脚本`)
            }
            onClose()
          }}
        >
          保存
        </Btn>
      </ModalFoot>
    </Drawer>
  )
}

/* ======================= 重命名全局元素弹窗 ======================= */

export function RenameElementModal({
  el,
  taken,
  onClose,
  onSave,
}: {
  el: RBElement | null
  taken: (name: string) => boolean
  onClose: () => void
  onSave: (nextName: string) => void
}) {
  const [name, setName] = useState('')
  useEffect(() => {
    if (el) setName(el.name)
  }, [el])

  const trimmed = name.trim()
  const dup = !!trimmed && taken(trimmed)

  return (
    <Modal open={!!el} onClose={onClose} size="sm" label="重命名全局元素">
      <TitleHead title="重命名全局元素" right={<IconBtn n="x" label="关闭" onClick={onClose} />} />
      <ModalBody className="flex flex-col" style={{ gap: FIELD_GAP }}>
        <Field
          label="元素名称"
          required
          value={name}
          onChange={setName}
          max={20}
          error={dup ? '已存在同名全局元素' : undefined}
          placeholder="请输入元素名称"
        />
        <p className="text-[12px] text-fg-3">重命名后，分镜脚本中对应的元素名称也将自动同步替换并保持高亮。</p>
      </ModalBody>
      <ModalFoot>
        <Btn v="ghost" onClick={onClose}>
          取消
        </Btn>
        <Btn
          v="primary"
          disabled={!trimmed || dup}
          onClick={() => {
            onSave(trimmed)
            onClose()
          }}
        >
          保存
        </Btn>
      </ModalFoot>
    </Modal>
  )
}

/* ======================= 单片段分镜拆解表弹窗 ======================= */

export function SingleShotTableModal({
  open,
  onClose,
  script,
  elements,
}: {
  open: boolean
  onClose: () => void
  script: RBShotScript[]
  elements: RBElement[]
}) {
  const cell = `${baseTd} border-l border-line`

  return (
    <Modal open={open} onClose={onClose} variant="media" label="分镜拆解表">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h3 className="flex items-center gap-2 text-[16px] font-bold tracking-[-0.015em] text-fg">
          <Grid3x3 size={20} className="text-accent" />
          截取片段分镜拆解表
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="grid size-8 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X size={16} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[860px] border-separate border-spacing-0">
          <thead>
            <tr>
              {['镜号', '时间轴', '分镜镜头', '画面描述', '口播台词', '已绑定素材数'].map((h, i) => (
                <th key={h} className={`${th} ${i ? 'border-l border-line' : ''}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {script.map((s, idx) => (
              <tr key={s.no}>
                <td className={`${baseTd} num font-semibold whitespace-nowrap text-accent`}>
                  {`#${pad2(s.no)}`}
                </td>
                <td className={`${cell} num whitespace-nowrap text-fg-2`}>
                  {fmtSec(s.start)} - {fmtSec(s.end)}
                </td>
                <td className={`${cell} w-[180px] text-fg-2`}>
                  <HighlightedScriptView text={s.camera} elements={elements} />
                </td>
                <td className={`${cell} min-w-[240px] text-fg`}>
                  <HighlightedScriptView text={s.desc} elements={elements} />
                </td>
                <td className={`${cell} min-w-[200px] font-medium text-fg`}>
                  「<HighlightedScriptView text={s.line.text} elements={elements} />」
                </td>
                {idx === 0 && (
                  <td rowSpan={Math.max(1, script.length)} className={`${cell} w-[200px] align-middle`}>
                    <ul className="space-y-2">
                      {elements.map((el) => {
                        const meta = RB_EL_META[el.type]
                        return (
                          <li key={el.id} className="flex items-center justify-between gap-2 text-[12px]">
                            <span className="flex min-w-0 items-center gap-1.5">
                              <Tag tone={meta.tone}>{meta.name}</Tag>
                              <span className="truncate text-fg-2">{el.name}</span>
                            </span>
                            <span className="num shrink-0 font-semibold text-fg">{el.mats.length} 个</span>
                          </li>
                        )
                      })}
                    </ul>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}
