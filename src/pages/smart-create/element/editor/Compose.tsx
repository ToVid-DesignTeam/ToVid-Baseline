import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AudioLines, Btn, CheckIcon, Film, Layers, Loader2, ProgressRing, Scissors, Sparkles, toast } from '@/aurora-kit'
import { navigate } from '@/app/router'

/** 合成成片消耗影豆：按成片时长计（演示规则） */
export const composeCost = (sec: number) => Math.max(10, Math.ceil(sec) * 2)

/** 合成流程（演示时长）：对应设计规范加载组件「带工作流程 Loading · Workflow」的多阶段任务 */
const FLOW = [
  { t: '解析时间线', d: '读取轨道、片段与转场', icon: <Layers size={15} />, ms: 1200 },
  { t: '处理素材', d: '应用变速、擦除与画面调节', icon: <Scissors size={15} />, ms: 1500 },
  { t: '渲染画面', d: '逐帧合成 1080p 画面', icon: <Film size={15} />, ms: 2200 },
  { t: '混合音轨', d: '对齐配乐、音效与字幕', icon: <AudioLines size={15} />, ms: 1300 },
  { t: '编码输出', d: '封装 MP4 成片', icon: <Sparkles size={15} />, ms: 1000 },
]
const TICK = 100
/** 步骤滚动窗口的行高：窗口显示 3 行，当前步骤始终位于中间行 */
const ROW = 52
// 遮罩只取 alpha 通道：用关键字 black 表示不透明，与主题色无关
const MASK = 'linear-gradient(to bottom, transparent, black 30%, black 70%, transparent)'
/** 内层圆角 = 外层 rounded-lg（--radius-lg）- 1px 描边，保证描边宽度在圆角处均匀 */
const INNER_RADIUS = { borderRadius: 'calc(var(--radius-lg) - 1px)' }

/**
 * 合成中浮层（.ce-composing）：渲染到 body，相对浏览器视口水平 / 垂直居中。
 * 外圈为动效库「描边流光」的聚焦态（.spin-border.is-focus：1.6s / 圈 + 紫色柔光环）；
 * 内容沿用加载组件「带工作流程 Loading · Workflow」：进度环 + 当前阶段 + 步数 / 用时 + 多阶段步骤轮播，全部完成后回调 onDone。
 */
export function Composing({ onDone, hidden }: { onDone: () => void; /** 剪辑区不可见（切到其他步骤）时隐藏浮层，合成进度继续 */ hidden?: boolean }) {
  const [st, setSt] = useState({ i: 0, p: 0 })
  const { i, p } = st
  const [sec, setSec] = useState(0)
  const start = useRef(Date.now())
  const done = useRef(onDone)
  done.current = onDone
  const finished = i >= FLOW.length
  useEffect(() => {
    if (finished) {
      const t = window.setTimeout(() => done.current(), 600)
      return () => clearTimeout(t)
    }
    const step = (100 * TICK) / FLOW[i].ms
    const t = window.setInterval(() => {
      setSt((s) => (s.p + step >= 100 ? { i: s.i + 1, p: 0 } : { i: s.i, p: s.p + step }))
      setSec(Math.floor((Date.now() - start.current) / 1000))
    }, TICK)
    return () => clearInterval(t)
  }, [i, finished])
  const total = finished ? 100 : Math.round(((i + p / 100) / FLOW.length) * 100)
  return (
    // 同规范「阻断式 Loading」：渲染到 body、相对浏览器视口居中（不随导航宽度与页面滚动偏移）；层级低于弹窗 / 抽屉（z-1000）
    hidden ? null : createPortal(
    <div className="ce-composing pointer-events-none fixed inset-0 z-[80] grid place-items-center">
      {/* 入场动效放在外层：.spin-border 自身的 animation 不能与 .anim-fade-up 叠在同一元素上，否则会相互覆盖 */}
      <div className="anim-fade-up pointer-events-auto rounded-lg shadow-[var(--shadow-4)]">
        {/* .spin-border 为非 layer 样式，自带 8px 圆角会压过 rounded-lg，需强制为 16px；内层圆角 = 外层 - 1px 描边 */}
        <div role="status" aria-live="polite" aria-label={finished ? '合成完成' : `${FLOW[i].t}中`} className="spin-border is-focus rounded-lg!">
          <div className="flex w-[400px] flex-col items-center gap-4 bg-surface px-6 pt-7 pb-5 text-center" style={INNER_RADIUS}>
            <ProgressRing value={total} size={64} />
            <div>
              <div className="text-[14px] font-bold text-fg">{finished ? '合成完成' : `${FLOW[i].t}中…`}</div>
              <div className="mt-0.5 text-[12px] text-fg-3">
                第 <span className="num text-fg-2">{Math.min(i + 1, FLOW.length)}</span> / <span className="num">{FLOW.length}</span> 步 · 已用时 <span className="num text-fg-2">{sec}s</span>
              </div>
            </div>
            {/* 滚动窗口：当前步骤始终位于中间行，已完成的向上滚出 */}
            <div className="relative w-full overflow-hidden" style={{ height: ROW * 3, maskImage: MASK, WebkitMaskImage: MASK }}>
              <ol className="transition-transform duration-500 ease-[var(--ease-ui8)]" style={{ transform: `translateY(${(1 - Math.min(i, FLOW.length - 1)) * ROW}px)` }}>
                {FLOW.map((f, k) => {
                  const s = k < i ? 'done' : k === i ? 'run' : 'todo'
                  return (
                    <li key={f.t} className={`flex items-center gap-3 rounded-sm px-3 text-left transition-all duration-500 ${s === 'run' ? 'bg-accent-soft' : 'opacity-70'}`} style={{ height: ROW }}>
                      <span className={`grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-300 ${s === 'done' ? 'bg-accent text-white' : s === 'run' ? 'bg-surface text-accent' : 'bg-surface-2 text-fg-3'}`}>
                        {s === 'done' ? <CheckIcon size={14} strokeWidth={3} /> : s === 'run' ? <Loader2 size={15} className="animate-spin text-accent" aria-hidden /> : f.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className={`text-[13px] font-semibold ${s === 'todo' ? 'text-fg-3' : 'text-fg'}`}>{f.t}</div>
                        <div className="truncate text-[11.5px] text-fg-3">{f.d}</div>
                      </div>
                      <span className={`num shrink-0 text-[12px] ${s === 'done' ? 'text-success' : s === 'run' ? 'text-accent' : 'text-fg-3'}`}>{s === 'done' ? '完成' : s === 'run' ? `${Math.round(p)}%` : '等待'}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
            <div className="flex gap-2">
              <Btn v="ghost" s="sm" onClick={() => navigate('smart-create')}>
                新的创作
              </Btn>
              <Btn v="secondary" s="sm" onClick={() => toast.info('队列管理即将开放')}>
                任务队列
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
    )
  )
}
