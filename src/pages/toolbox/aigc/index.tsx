import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Breadcrumb, TopBar, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { Console } from './Console'
import { Batch, EmptyCanvas, Lightbox, type ImageOps } from './Gallery'
import { SaveModal, type SaveTarget } from './SaveModal'
import { HistoryRail } from './History'
import { EMPTY_DRAFT, MAX_REFS, draftOf, generate, newChat, retry, useChats, type Draft, type Task } from './store'

/** 当前对话（模块级：离开页面再回来时停留在原对话） */
let lastChat: string | null = null

/**
 * 百宝箱 · AI 生图（#/toolbox/aigc）：左侧历史对话栏 + 中间主画布（独立滚动）+ 底部固定控制台。
 * 每个对话是一个独立任务，画布只展示当前对话内的多轮生成；未选中对话时为空白新对话，首次生成时创建。
 * 页面高度锁定为视口，只有对话列表与画布内部滚动；控制台始终固定在画布底部。
 */
export default function AiImagePage() {
  const chats = useChats()
  const [chatId, setChatId] = useState<string | null>(lastChat)
  const chat = chats.find((c) => c.id === chatId) ?? null
  const tasks = useMemo(() => chat?.tasks ?? [], [chat])
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [cited, setCited] = useState<string | null>(null)
  const [active, setActive] = useState<string | null>(null)
  const [flash, setFlash] = useState(0)
  const [view, setView] = useState<number | null>(null)
  const [saving, setSaving] = useState<SaveTarget | null>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const busy = tasks.some((t) => t.status === 'running')

  /** 画布中定位到某批次并高亮一次 */
  const focusBatch = useCallback((id: string, block: ScrollLogicalPosition = 'start') => {
    requestAnimationFrame(() => {
      const el = document.getElementById(`batch-${id}`)
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block })
      el.classList.remove('ai-flash')
      void el.offsetWidth
      el.classList.add('ai-flash')
    })
  }, [])

  // 当前对话被删除时回到空白新对话
  useEffect(() => {
    lastChat = chat ? chatId : null
    if (chatId && !chat) setChatId(null)
  }, [chat, chatId])

  /** 切换对话：重置控制台与引用状态，画布直接定位到最新一轮 */
  const open = (id: string | null) => {
    if (id === chatId) return
    setChatId(id)
    setDraft(EMPTY_DRAFT)
    setCited(null)
    setActive(null)
    setView(null)
    requestAnimationFrame(() => canvas.current?.scrollTo({ top: canvas.current.scrollHeight }))
  }
  const startNew = () => {
    if (!chat?.tasks.length && chatId) return toast.info('已在新对话中')
    open(newChat())
    setFlash((n) => n + 1)
  }

  // 当前对话内新批次追加后滚动到底部
  const count = tasks.length
  const prev = useRef({ chatId, count })
  useEffect(() => {
    if (prev.current.chatId === chatId && count > prev.current.count) canvas.current?.scrollTo({ top: canvas.current.scrollHeight, behavior: 'smooth' })
    prev.current = { chatId, count }
  }, [chatId, count])

  /** 回填：提示词、参数、参考图恢复到控制台；画布定位并高亮该批次 */
  const cite = (t: Task) => {
    setDraft(draftOf(t))
    setCited(t.id)
    setActive(t.id)
    setFlash((n) => n + 1)
    focusBatch(t.id)
  }
  const submit = () => {
    const id = chatId && chat ? chatId : newChat()
    if (id !== chatId) setChatId(id)
    generate(id, draft)
    setCited(null)
    setActive(null)
  }

  const gallery = useMemo(() => tasks.flatMap((t) => (t.status === 'done' ? t.images.map((img) => ({ img, t })) : [])), [tasks])
  const ops = (t: Task): ImageOps => ({
    open: (img) => setView(gallery.findIndex((g) => g.img === img && g.t.id === t.id)),
    asRef: (img) => {
      if (draft.refs.includes(img)) return toast.info('该图片已在参考图中')
      if (draft.refs.length >= MAX_REFS) return toast.warning(`最多添加 ${MAX_REFS} 张参考图`)
      setDraft((d) => ({ ...d, refs: [...d.refs, img] }))
      toast.success('已添加为参考图')
    },
    save: (img) => setSaving({ t, img }),
  })
  const citedTask = tasks.find((t) => t.id === cited) ?? null

  return (
    <div className="ai-page flex h-[var(--app-vh)] min-h-0 flex-col" style={{ gridColumn: '1 / -1' }}>
      <TopBar left={<Breadcrumb path={['百宝箱', 'AI生图']} onGo={() => navigate('toolbox')} />} />
      <div className="flex min-h-0 flex-1 gap-4 pb-4">
        <HistoryRail chats={chats} active={chatId} onPick={open} onNew={startNew} />

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {/* 主画布：独立垂直滚动；批次按时间正序，新结果追加在下方 */}
          <div ref={canvas} className="ai-canvas min-h-0 flex-1 overflow-y-auto rounded-lg">
            {tasks.length ? (
              <div className="space-y-2 pb-2">
                {tasks.map((t, i) => (
                  <div key={t.id}>
                    {i > 0 && <div aria-hidden className="mx-4 mb-2 h-px bg-line" />}
                    <Batch
                      t={t}
                      active={t.id === active}
                      onCite={() => cite(t)}
                      onAgain={() => (busy ? toast.info('当前有任务正在生成，请稍候') : generate(chatId!, t))}
                      onRetry={() => (busy ? toast.info('当前有任务正在生成，请稍候') : retry(t.id))}
                      ops={ops(t)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyCanvas onExample={(p) => (setDraft((d) => ({ ...d, prompt: p })), setFlash((n) => n + 1))} />
            )}
          </div>

          {/* 底部控制台：不随画布滚动 */}
          <Console draft={draft} onDraft={setDraft} cited={citedTask} onUncite={() => (setCited(null), setActive(null))} busy={busy} onGenerate={submit} flash={flash} />
        </div>
      </div>
      <SaveModal target={saving} onClose={() => setSaving(null)} />
      <Lightbox list={gallery} index={view} onIndex={setView} onClose={() => setView(null)} ops={ops(gallery[view ?? 0]?.t ?? tasks[0])} />
    </div>
  )
}
