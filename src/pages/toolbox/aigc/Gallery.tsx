import { useEffect, useState, type ReactNode } from 'react'
import { Btn, ChevronLeft, ChevronRight, Download, FolderPlus, Images, Loader2, Modal, RotateCcw, Tag, TriangleAlert, WandSparkles, WxHistory, toast } from '@/aurora-kit'
import { download } from '@/pages/assets/Modals'
import { fmtClock, ratioOf, sizeOf, type Task } from './store'

/** 示例提示词：点击填入控制台 */
const EXAMPLES = ['一瓶玫瑰金香水置于白色大理石台面，晨光斜射，商业产品摄影', '雨夜霓虹街头，穿风衣的女孩回眸，电影感构图，青橙色调', '柔和马卡龙色的几何体悬浮组合，3D 渲染，干净背景']

/** 空态：居中引导 */
export function EmptyCanvas({ onExample }: { onExample: (p: string) => void }) {
  return (
    <div className="ai-empty anim-fade-up flex h-full flex-col items-center justify-center px-6 text-center">
      <span className="grid size-16 place-items-center rounded-xl bg-accent-soft text-accent">
        <WandSparkles size={32} />
      </span>
      <h2 className="mt-5 text-[20px] font-bold tracking-[-0.02em] text-fg">输入描述，开启你的第一次创作</h2>
      <p className="mt-2 text-[13px] text-fg-3">在下方描述想要的画面，也可以上传参考图进行图生图</p>
      <div className="mt-6 flex max-w-[720px] flex-wrap justify-center gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} onClick={() => onExample(e)} className="max-w-[340px] truncate rounded-full bg-surface px-4 py-2 text-[12px] text-fg-2 shadow-[var(--shadow-1)] transition-colors hover:bg-surface-2 hover:text-fg">
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 结果网格固定一行四列：每张占一列，不足四张时右侧留空 */
const COLS = 4

export type ImageOps = { open: (img: string) => void; asRef: (img: string) => void; save: (img: string) => void }

/** 一次生成任务的结果分组（.ai-batch）：标题行（提示词 + 参数 + 时间 + 操作）+ 结果网格 / 骨架 / 失败卡片 */
export function Batch({ t, active, onCite, onAgain, onRetry, ops }: { t: Task; active: boolean; onCite: () => void; onAgain: () => void; onRetry: () => void; ops: ImageOps }) {
  const { w, h } = ratioOf(t.ratio)
  const aspect = `${w} / ${h}`
  return (
    <section id={`batch-${t.id}`} className={`ai-batch scroll-mt-4 rounded-lg p-4 transition-colors duration-300 ${active ? 'bg-surface' : ''}`} aria-label={`生成任务 ${fmtClock(t.createdAt)}`}>
      <header className="mb-3 flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[14px] leading-relaxed font-medium text-fg">{t.prompt || '（无提示词 · 仅参考图）'}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] text-fg-3">
            {t.refs.length > 0 && <Tag tone="accent">图生图</Tag>}
            <Meta>{t.model}</Meta>
            <Meta>{t.quality}</Meta>
            <Meta>{t.res}</Meta>
            <Meta>{t.ratio}</Meta>
            <Meta>{t.count} 张</Meta>
            {t.refs.length > 0 && (
              <span className="ml-1 flex -space-x-1.5">
                {t.refs.map((r, i) => (
                  <img key={r} src={r} alt={`参考图 ${i + 1}`} className="size-6 rounded-xs object-cover ring-2 ring-[var(--bg)]" />
                ))}
              </span>
            )}
            <span className="num ml-1">{fmtClock(t.createdAt)}</span>
          </div>
        </div>
        {t.status !== 'running' && (
          <div className="flex shrink-0 items-center gap-1">
            <Btn v="ghost" s="sm" onClick={onCite} title="将提示词、参数与参考图回填到控制台">
              <WxHistory size={16} />
              引用修改
            </Btn>
            {t.status === 'done' && (
              <Btn v="ghost" s="sm" onClick={onAgain}>
                <RotateCcw size={16} />
                再次生成
              </Btn>
            )}
          </div>
        )}
      </header>

      {t.status === 'failed' ? (
        <FailCard t={t} onRetry={onRetry} onCite={onCite} />
      ) : (
        <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
          {t.status === 'running'
            ? Array.from({ length: t.count }, (_, i) => <SkeletonTile key={i} aspect={aspect} i={i} />)
            : t.images.map((img, i) => <ImageTile key={img + i} t={t} img={img} i={i} aspect={aspect} ops={ops} />)}
        </div>
      )}
    </section>
  )
}

const Meta = ({ children }: { children: ReactNode }) => <span className="num inline-flex h-5 items-center rounded-xs bg-surface-2 px-1.5 text-[11px] text-fg-2">{children}</span>

/** 加载态：与生成数量一致的骨架，循环流光 */
function SkeletonTile({ aspect, i }: { aspect: string; i: number }) {
  return (
    <div className="skeleton relative overflow-hidden rounded-md" style={{ aspectRatio: aspect, animationDelay: `${i * 120}ms` }} role="status" aria-label="生成中">
      {i === 0 && (
        <span className="absolute inset-0 flex items-center justify-center gap-2 text-[12px] font-medium text-fg-3">
          <Loader2 size={16} className="animate-spin" />
          正在生成...
        </span>
      )}
    </div>
  )
}

/** 结果图片：点击进入大图预览；悬浮浮现操作栏（下载 / 作参考图 / 保存至素材库） */
function ImageTile({ t, img, i, aspect, ops }: { t: Task; img: string; i: number; aspect: string; ops: ImageOps }) {
  const acts: [typeof Download, string, string, () => void][] = [
    [Download, '下载', '下载原图', () => download(img, `AI生图-${i + 1}.jpg`)],
    [Images, '作参考图', '添加到控制台作为参考图', () => ops.asRef(img)],
    [FolderPlus, '保存至素材库', '保存至素材库', () => ops.save(img)],
  ]
  return (
    <div className="ai-image anim-fade-up group relative overflow-hidden rounded-md bg-surface-2" style={{ aspectRatio: aspect, animationDelay: `${i * 60}ms` }}>
      <button onClick={() => ops.open(img)} aria-label={`预览第 ${i + 1} 张`} className="block size-full cursor-zoom-in">
        <img src={img} alt={`${t.prompt} · 第 ${i + 1} 张`} loading="lazy" className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover:scale-[1.03]" />
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-black/60 to-transparent p-3 pt-10 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-black/45 p-1 backdrop-blur-md">
          {acts.map(([I, label, tip, f]) => (
            <button key={label} onClick={f} aria-label={label} title={tip} className="grid size-8 place-items-center rounded-full text-white transition-colors hover:bg-white/20">
              <I size={16} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** 失败卡片（警告态）：超时可重试；违规提示修改提示词 */
function FailCard({ t, onRetry, onCite }: { t: Task; onRetry: () => void; onCite: () => void }) {
  const violation = t.error === 'violation'
  return (
    <div role="alert" className="ai-failed anim-fade-up flex max-w-[640px] items-start gap-4 rounded-md bg-warning/10 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning/15 text-warning">
        <TriangleAlert size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-fg">{violation ? '生成失败：内容不符合规范' : '生成失败：模型响应超时'}</p>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-2">{violation ? '提示词中包含不合规内容，请修改后重新生成。本次未扣除影豆。' : '当前生成人数较多，模型未能及时返回结果。本次未扣除影豆，可直接重试。'}</p>
        <div className="mt-3 flex gap-2">
          <Btn s="sm" onClick={onRetry}>
            <RotateCcw size={16} />
            重试
          </Btn>
          {violation && (
            <Btn v="secondary" s="sm" onClick={onCite}>
              修改提示词
            </Btn>
          )}
        </div>
      </div>
    </div>
  )
}

/** 全屏大图预览：遮罩 + 原比例大图，左右切换（← → 键），底部提示词与序号 */
export function Lightbox({ list, index, onIndex, onClose, ops }: { list: { img: string; t: Task }[]; index: number | null; onIndex: (i: number) => void; onClose: () => void; ops: ImageOps }) {
  const [last, setLast] = useState(index)
  if (index !== null && index !== last) setLast(index)
  const i = index ?? last
  const cur = i !== null ? list[i] : undefined
  useEffect(() => {
    if (index === null) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
      if (e.key === 'ArrowRight' && index < list.length - 1) onIndex(index + 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [index, list.length, onIndex])
  const nav = 'pointer-events-auto grid size-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:pointer-events-none disabled:opacity-0'
  return (
    <Modal open={index !== null} onClose={onClose} variant="bare" label="大图预览">
      {cur && i !== null && (
        <div className="pointer-events-none flex flex-col items-center gap-4" style={{ width: 'calc(100vw - 48px)', height: 'calc(100vh - 48px)' }}>
          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center gap-6">
            <button onClick={() => onIndex(i - 1)} disabled={i === 0} aria-label="上一张" className={nav}>
              <ChevronLeft size={24} />
            </button>
            <img key={cur.img} src={cur.img} alt={cur.t.prompt} className="anim-fade-up pointer-events-auto max-h-full min-w-0 max-w-[calc(100%-168px)] rounded-md object-contain shadow-[var(--shadow-4)]" />
            <button onClick={() => onIndex(i + 1)} disabled={i === list.length - 1} aria-label="下一张" className={nav}>
              <ChevronRight size={24} />
            </button>
          </div>
          <div className="pointer-events-auto flex max-w-[720px] items-center gap-4 rounded-full bg-white/10 py-1.5 pr-1.5 pl-4 text-white backdrop-blur-md">
            <span className="num shrink-0 text-[13px] font-semibold">
              {i + 1} / {list.length}
            </span>
            <span className="min-w-0 truncate text-[12px] text-white/70">{cur.t.prompt}</span>
            <span className="num shrink-0 text-[12px] text-white/70">
              {sizeOf(cur.t.ratio, cur.t.res).w} × {sizeOf(cur.t.ratio, cur.t.res).h}
            </span>
            <div className="flex shrink-0 gap-1">
              {(
                [
                  [Download, '下载', () => download(cur.img, `AI生图-${i + 1}.jpg`)],
                  [Images, '作参考图', () => (ops.asRef(cur.img), onClose())],
                  [FolderPlus, '保存至素材库', () => ops.save(cur.img)],
                ] as const
              ).map(([I, label, f]) => (
                <button key={label} onClick={f} aria-label={label} title={label} className="grid size-8 place-items-center rounded-full transition-colors hover:bg-white/20">
                  <I size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
