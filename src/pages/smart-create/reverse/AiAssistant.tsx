import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp, Bot, Brain, Btn, CheckIcon, Loader2, PanelLeft, Square, User } from '@/aurora-kit'
import type { Change, Revision } from './script'

type Msg = { id: number; role: 'ai' | 'user'; text: string; phase?: 'thinking' | 'done' | 'stopped'; steps?: string[]; step?: number; changes?: Change[]; act?: string }

const WELCOME = '你好，我是 AI 脚本助手。告诉我你想怎么调整脚本，我会直接帮你修改，并说明具体改动点。'
const SUGGEST = ['台词改得更口语化', '开场画面更吸引人', '镜头节奏更紧凑', '精简所有台词']
const STEP_MS = 650

/**
 * 右栏 · AI 脚本助手（.rw-assistant）：对话修改当前片段脚本。
 * 发送后进入 Thinking，逐条展示正在修改的内容（Timeline）；完成后 Timeline 收起，输出修改结果清单。
 * 默认收起为窄条；卡片四角圆角，底部距页面底部 24px。
 * collapsible=false 时常驻展开（无收起按钮）；defaultOpen 时可收起但初始为展开；locked 传入说明文字时输入区禁用（如脚本已锁定为只读）。
 */
export function AiAssistant({
  scope,
  onRevise,
  onJump,
  collapsible = true,
  defaultOpen = false,
  locked,
  changeLabel = (c) => `分镜 #${String(c.shot).padStart(2, '0')} · ${c.field}`,
}: {
  /** 当前修改范围（如「片段 2」） */ scope: { id: string; label: string }
  onRevise: (prompt: string) => Pick<Revision, 'steps' | 'changes'> & { apply: () => void }
  onJump: (actId: string, change: Change) => void
  collapsible?: boolean
  /** 可收起时初始是否展开 */ defaultOpen?: boolean
  locked?: string
  /** 改动清单每项的标题 */ changeLabel?: (c: Change) => string
}) {
  const [collapsed, setCollapsed] = useState(collapsible && !defaultOpen)
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, role: 'ai', text: WELCOME }])
  const [text, setText] = useState('')
  const busy = msgs.some((m) => m.phase === 'thinking')
  const seq = useRef(1)
  const timers = useRef<number[]>([])
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useLayoutEffect(() => {
    // 平滑滚动在部分浏览器中返回 Promise，不能作为 effect 返回值
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, collapsed])
  useLayoutEffect(() => {
    const el = input.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [text, collapsed])

  const patch = (id: number, f: (m: Msg) => Partial<Msg>) => setMsgs((all) => all.map((m) => (m.id === id ? { ...m, ...f(m) } : m)))
  const send = (raw = text) => {
    const prompt = raw.trim()
    if (!prompt || busy || locked) return
    const rev = onRevise(prompt)
    const id = seq.current + 1
    seq.current += 2
    setMsgs((all) => [...all, { id: id - 1, role: 'user', text: prompt }, { id, role: 'ai', text: '', phase: 'thinking', steps: rev.steps, step: 0, act: scope.id }])
    setText('')
    rev.steps.forEach((_, i) => timers.current.push(window.setTimeout(() => patch(id, () => ({ step: i + 1 })), STEP_MS * (i + 1))))
    timers.current.push(
      window.setTimeout(() => {
        rev.apply()
        patch(id, () => ({
          phase: 'done',
          changes: rev.changes,
          text: rev.changes.length ? `已按你的要求修改「${scope.label}」的脚本，共 ${rev.changes.length} 处改动：` : `「${scope.label}」的脚本已符合要求，暂未做修改。可以告诉我更具体的调整方向，例如“台词更口语化”“镜头节奏更紧凑”。`,
        }))
      }, STEP_MS * (rev.steps.length + 1)),
    )
  }
  const stop = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setMsgs((all) => all.map((m) => (m.phase === 'thinking' ? { ...m, phase: 'stopped', text: '已停止修改，脚本保持不变。' } : m)))
  }

  if (collapsed)
    return (
      <aside aria-label="AI 脚本助手（已收起）" className="rw-assistant mb-6 flex w-14 shrink-0 flex-col items-center gap-2 rounded-lg bg-surface py-3 shadow-[var(--shadow-card)]">
        <ToggleBtn label="展开 AI 助手" onClick={() => setCollapsed(false)} />
        <Bot size={16} className="mt-2 text-accent" />
        <span className="text-[12px] font-medium tracking-[0.2em] text-fg-3 [writing-mode:vertical-rl]">
          {/* AI 横排为一个整体，不随竖排旋转 */}
          <span className="tracking-normal [text-combine-upright:all]">AI</span>
          助手
        </span>
        {busy && <Loader2 size={14} aria-label="修改中" className="mt-1 animate-spin text-accent" />}
      </aside>
    )

  return (
    <aside aria-label="AI 脚本助手" className="rw-assistant anim-fade-up mb-6 flex w-[360px] shrink-0 flex-col overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
      <header className="flex h-14 shrink-0 items-center gap-2 pr-2 pl-4">
        <Bot size={16} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-fg">AI 助手</span>
        {collapsible && <ToggleBtn label="收起" onClick={() => setCollapsed(true)} />}
      </header>

      <div ref={list} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pt-1 pb-4">
        {msgs.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="anim-fade-up flex flex-row-reverse items-start gap-2.5">
              <Avatar role="user" />
              <p className="max-w-[78%] rounded-lg rounded-tr-xs bg-accent px-3 py-2 text-[13px] leading-[1.6] break-words whitespace-pre-wrap text-white">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="anim-fade-up flex items-start gap-2.5">
              <Avatar role="ai" />
              <div className="min-w-0 max-w-[82%] rounded-lg rounded-tl-xs bg-surface-2 px-3 py-2 text-[13px] leading-[1.6] text-fg">
                {m.phase === 'thinking' ? <Thinking steps={m.steps ?? []} step={m.step ?? 0} /> : <p className={`break-words whitespace-pre-wrap ${m.phase === 'stopped' ? 'text-fg-3' : ''}`}>{m.text}</p>}
                {m.phase === 'done' && !!m.changes?.length && (
                  <ol className="mt-2 space-y-1.5">
                    {m.changes.map((c, i) => (
                      <li key={i} className="rounded-sm bg-surface px-2.5 py-2">
                        <Btn v="ghost" s="sm" onClick={() => m.act && onJump(m.act, c)} className="!h-auto !justify-start gap-1.5 !p-0 !text-[12px] font-medium text-fg-2 hover:!bg-transparent hover:!text-accent">
                          <CheckIcon size={12} className="text-success" />
                          {changeLabel(c)}
                        </Btn>
                        <p className="mt-1 line-clamp-2 text-[12px] text-fg-3 line-through">{c.before}</p>
                        <p className="mt-0.5 text-[12px] text-fg">{c.after}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          ),
        )}
        {msgs.length === 1 && !locked && (
          <div className="flex flex-wrap gap-1.5 pl-[42px]">
            {SUGGEST.map((s) => (
              <Btn key={s} v="outline" s="sm" className="!rounded-full !text-[12px]" onClick={() => send(s)}>
                {s}
              </Btn>
            ))}
          </div>
        )}
      </div>

      {/* 底部输入区：Enter 发送，Shift + Enter 换行 */}
      <div className="shrink-0 px-3 pb-3">
        <div className={`rounded-md bg-surface-2 p-2 ring-accent/30 transition-shadow focus-within:ring-2 ${locked ? 'opacity-60' : ''}`}>
          <textarea
            ref={input}
            rows={1}
            value={text}
            disabled={!!locked}
            aria-label="输入修改需求"
            placeholder={locked ?? `告诉 AI 如何修改${scope.label}脚本…`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) (e.preventDefault(), send())
            }}
            className="block max-h-[120px] min-h-6 w-full resize-none bg-transparent disabled:cursor-not-allowed px-1.5 py-1 text-[13px] leading-6 text-fg outline-none placeholder:text-fg-3"
          />
          <div className="mt-1 flex items-center justify-end">
            {busy ? (
              <Btn v="secondary" s="sm" aria-label="停止" title="停止" onClick={stop} className="!w-8 !rounded-full !px-0">
                <Square size={12} className="fill-current" />
              </Btn>
            ) : (
              <Btn s="sm" aria-label="发送" title="发送" disabled={!text.trim() || !!locked} onClick={() => send()} className="!w-8 !rounded-full !px-0">
                <ArrowUp size={16} />
              </Btn>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}

/** 右栏收起 / 展开按钮（侧栏图标镜像，与左栏素材选择对称） */
function ToggleBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid size-8 shrink-0 place-items-center rounded-sm text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
      <PanelLeft size={16} className="-scale-x-100" />
    </button>
  )
}

function Avatar({ role }: { role: Msg['role'] }) {
  return role === 'ai' ? (
    <span aria-label="AI 助手" className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
      <Bot size={16} />
    </span>
  ) : (
    <span aria-label="我" className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 text-fg-2">
      <User size={16} />
    </span>
  )
}

function Thinking({ steps, step }: { steps: string[]; step: number }) {
  return (
    <div>
      <span className="flex items-center gap-1.5 font-medium text-fg-2">
        <Brain size={14} className="animate-pulse text-accent" />
        Thinking
        <span className="flex gap-0.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1 animate-pulse rounded-full bg-fg-3" style={{ animationDelay: `${i * 200}ms` }} />
          ))}
        </span>
      </span>
      <ol className="mt-2 space-y-1 border-l border-line pl-3">
        {steps.slice(0, step + 1).map((s, i) => (
          <li key={i} className="anim-fade-up flex items-center gap-1.5 text-[11.5px] leading-[1.5] text-fg-3">
            {i < step ? <CheckIcon size={11} className="shrink-0" /> : <Loader2 size={11} className="shrink-0 animate-spin" />}
            <span className="min-w-0 truncate">{i < step ? s : `正在${s}…`}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
