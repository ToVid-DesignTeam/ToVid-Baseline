import { useRef, useState, type ReactNode } from 'react'
import { Btn, CheckCircle2, Clapperboard, CreditBtn, Field, Info, Lock, Package, Pencil, RotateCcw, Sparkles, WxQueue, WxSliceFission, toast, type LucideIcon } from '@/aurora-kit'
import type { VideoSource } from '../element/analyze'
import { FloatBar } from '../element/Chrome'
import { PickerZone } from '../reverse/Picker'
import { useSharedLayout } from '../reverse/SelectHit'
import { VideoPreview } from '../reverse/VideoPreview'
import { EMPTY_INFO, PARSE_COST, SSTEP, parseSlice, type SliceInfo, type SliceParse, type SliceResult } from './data'

/**
 * 切片裂变 · 素材上传（布局同逆向工坊 · 选择爆款）
 *
 * edit（居中：虚线大框内为上传区 + 信息补充区，框下方为「开始解析」）
 * → analyzing（单栏：视频卡片显示解析中 + 信息补充卡片只读，均拉满宽度）
 * → done（单栏：视频卡片回显视频 + 解析结果卡片区）
 * 重选视频 / 修改信息回到居中布局（修改信息保留已选视频）。
 */
type Phase = 'edit' | 'analyzing' | 'done'

const FIELDS: { key: keyof SliceInfo; label: string; placeholder: string }[] = [
  { key: 'action', label: '镜头动作', placeholder: '例如：人物咬一口桃子，果肉爆汁（描述核心动作画面）' },
  { key: 'points', label: '核心卖点', placeholder: '例如：爆汁、高甜度、自然成熟（多个词用逗号隔开）' },
  { key: 'product', label: '产品信息', placeholder: '例如：露天高山脆桃，5斤装，现摘现发...（描述产品详情，信息越具体生成的脚本越准确）' },
]

export default function Upload({ step, onGo, onResult }: { step: number; onGo: (i: number) => void; onResult: (r: SliceResult) => void }) {
  const [phase, setPhase] = useState<Phase>('edit')
  const [video, setVideo] = useState<VideoSource | null>(null)
  const [info, setInfo] = useState<SliceInfo>(EMPTY_INFO)
  const [parse, setParse] = useState<SliceParse | null>(null)
  const [excluded, setExcluded] = useState<string[]>([])
  const run = useRef(0)
  const split = phase !== 'edit'
  const stage = useRef<HTMLElement>(null)
  const snap = useSharedLayout(split ? 'split' : 'center', [stage])

  const missing = FIELDS.filter((f) => !info[f.key].trim()).map((f) => f.label)
  const canStart = !!video && !missing.length
  const start = async () => {
    if (!video || !canStart) return
    const id = ++run.current
    snap()
    setPhase('analyzing')
    const r = await parseSlice(video, info)
    if (id !== run.current) return // 解析期间已重选视频 / 返回修改
    setParse(r)
    setExcluded([])
    setPhase('done')
  }
  /** 回到居中布局：重选视频时清空视频，修改信息时保留 */
  const back = (keepVideo: boolean) => {
    run.current++
    snap()
    setPhase('edit')
    setParse(null)
    if (!keepVideo) setVideo(null)
  }
  const toggle = (k: string) => {
    if (!parse) return
    const off = excluded.includes(k)
    if (!off && excluded.length >= parse.keywords.length - 1) return toast.warning('至少保留 1 个核心卖点')
    setExcluded((list) => (off ? list.filter((x) => x !== k) : [...list, k]))
  }
  const next = () => {
    if (!video || !parse) return
    onResult({ video, info, parse, excluded })
    onGo(SSTEP.bind)
  }
  const kept = parse ? parse.keywords.length - excluded.length : 0

  return (
    <div hidden={step !== SSTEP.upload} className="sf-upload flex flex-col" style={{ minHeight: 'calc(var(--app-vh) - 136px)' }}>
      <div className={`sf-layout sf-layout--${split ? 'split' : 'center'} flex flex-1 flex-col ${split ? 'gap-4' : 'mx-auto w-full max-w-[880px] pt-[6vh]'}`}>
        {/* 舞台区：居中时为虚线大框（上传区 + 信息补充区），分栏时为视频卡片 */}
        <section
          ref={stage}
          aria-label={split ? '视频素材' : '上传视频素材'}
          className={`ew-stage rounded-lg transition-[background-color,border-color] duration-500 ${split ? 'border border-line bg-surface p-5' : 'border-2 border-dashed border-line-2 bg-surface'}`}
        >
          {split ? (
            <div key="split" className="ew-fade-in">
              <header className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
                    <WxSliceFission size={16} />
                  </span>
                  <div className="truncate text-[14px] font-semibold text-fg">{video?.name}</div>
                </div>
                <Btn v="secondary" s="sm" onClick={() => back(false)}>
                  <RotateCcw size={16} />
                  重选视频
                </Btn>
              </header>
              {phase === 'analyzing' ? <ParseLoading /> : video && <VideoPreview v={video} />}
            </div>
          ) : (
            <div key="center" className="ew-fade-in">
              <PickerZone title="拖拽视频素材到这里，或从下方选择" video={video} onPick={setVideo} onClear={() => setVideo(null)} />
              <div className="mx-8 border-t border-dashed border-line-2" />
              <div className="mx-8 my-6">
                <InfoFields value={info} onChange={setInfo} />
              </div>
            </div>
          )}
        </section>

        {/* 解析中：信息补充卡片（只读，拉满宽度） */}
        {phase === 'analyzing' && (
          <section aria-label="补充信息" className="ew-fade-in rounded-lg border border-line bg-surface p-5">
            <InfoFields value={info} disabled />
          </section>
        )}

        {/* 解析完成：解析结果卡片区 */}
        {phase === 'done' && parse && (
          <section aria-label="解析结果" className="ew-fade-in rounded-lg border border-line bg-surface p-5">
            <header className="mb-4 flex items-center justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 text-[14px] text-fg-2" role="status">
                <CheckCircle2 size={16} className="shrink-0 text-success" />
                <span className="truncate">
                  <span className="font-semibold text-success">解析完成</span> - 以下信息将锁定到所有生成的脚本中
                </span>
              </p>
              <Btn v="ghost" s="sm" onClick={() => back(true)}>
                <Pencil size={16} />
                修改信息
              </Btn>
            </header>
            <div className="grid grid-cols-3 gap-4">
              <ResultCard icon={Clapperboard} title="核心动作" tip={`此动作将出现在每条脚本的「核心固定镜头」中，不可删除。脚本第 ${parse.insertAt} 段强制插入。`}>
                <p className="text-[14px] leading-relaxed text-fg">{parse.action}</p>
                <span className="mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] text-accent">
                  <Lock size={16} className="size-3" />
                  核心固定镜头 · 第 <span className="num">{parse.insertAt}</span> 段
                </span>
              </ResultCard>
              <ResultCard icon={Sparkles} title="核心卖点关键词" tip="点击关键词排除不需要的卖点。AI将在不同脚本中组合使用这些卖点，保证话术差异。">
                <div className="flex flex-wrap gap-2">
                  {parse.keywords.map((k) => {
                    const off = excluded.includes(k)
                    return (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={!off}
                        title={off ? '已排除，点击恢复' : '点击排除'}
                        onClick={() => toggle(k)}
                        className={`h-7 rounded-full px-3 text-[13px] transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${off ? 'bg-surface-3 text-fg-3 line-through hover:text-fg-2' : 'bg-accent-soft text-accent hover:bg-accent/25'}`}
                      >
                        {k}
                      </button>
                    )
                  })}
                </div>
                <span className="mt-auto text-[12px] text-fg-3">
                  已选 <span className="num text-fg-2">{kept}</span> / <span className="num">{parse.keywords.length}</span> 个卖点
                  {excluded.length > 0 && <> · 已排除 <span className="num">{excluded.length}</span> 个</>}
                </span>
              </ResultCard>
              <ResultCard icon={Package} title="产品信息" tip="所有脚本中产品相关描述将基于此信息生成。">
                <p className="line-clamp-5 text-[13px] leading-relaxed text-fg-2" title={parse.product}>
                  {parse.product}
                </p>
              </ResultCard>
            </div>
          </section>
        )}

        {!split && (
          <div className="ew-fade-in mt-8 flex flex-col items-center gap-2">
            <CreditBtn label="开始解析" cost={PARSE_COST} disabled={!canStart} onClick={start} />
            <p className="text-[12px] text-fg-3" aria-live="polite">
              {!video ? '请先上传视频素材' : missing.length ? `请填写${missing.join('、')}` : '解析视频画面并提取核心动作与卖点，约需 1 分钟'}
            </p>
          </div>
        )}
      </div>

      {split && (
        <FloatBar
          className="ew-fade-in mt-6"
          step={SSTEP.upload}
          disabled={phase !== 'done'}
          hint={
            phase !== 'done' ? (
              '解析完成后即可进入信息绑定'
            ) : (
              <>
                已锁定 <span className="num font-semibold text-fg">{kept}</span> 个核心卖点，确认后下一步进入信息绑定
              </>
            )
          }
          onNext={next}
        />
      )}
    </div>
  )
}

/** 信息补充区：3 列多行文本框（均必填）；disabled 时只读 */
function InfoFields({ value, onChange, disabled }: { value: SliceInfo; onChange?: (v: SliceInfo) => void; disabled?: boolean }) {
  return (
    <div className="sf-info">
      <div className="mb-3 flex items-baseline gap-2">
        <h3 className="text-[14px] font-semibold text-fg">补充信息</h3>
        <span className="text-[12px] text-fg-3">信息越具体，生成的脚本越准确</span>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {FIELDS.map((f) => (
          <Field key={f.key} layout="top" kind="textarea" rows={5} max={200} required label={f.label} placeholder={f.placeholder} value={value[f.key]} state={disabled ? 'disabled' : 'default'} onChange={(v) => onChange?.({ ...value, [f.key]: v })} />
        ))}
      </div>
    </div>
  )
}

/** 解析结果卡片：标题行（图标 + 标题 + 右上角提示图标）+ 内容 */
function ResultCard({ icon: I, title, tip, children }: { icon: LucideIcon; title: string; tip: string; children: ReactNode }) {
  return (
    <article className="flex min-h-[156px] min-w-0 flex-col gap-3 rounded-md bg-surface-2 p-4">
      <header className="flex items-center gap-2">
        <I size={16} className="shrink-0 text-accent" />
        <h4 className="min-w-0 flex-1 truncate text-[14px] font-semibold text-fg">{title}</h4>
        {/* 提示：悬浮 / 聚焦时展开 */}
        <span className="group/h relative inline-flex">
          <button type="button" aria-label={`${title}说明`} className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:text-fg focus-visible:text-fg">
            <Info size={16} className="size-3.5" />
          </button>
          <span role="tooltip" className="pointer-events-none invisible absolute top-full right-0 z-20 mt-1.5 w-[260px] rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-hover/h:visible group-hover/h:opacity-100 group-focus-within/h:visible group-focus-within/h:opacity-100">
            {tip}
          </span>
        </span>
      </header>
      {children}
    </article>
  )
}

/** 解析中：结构同逆向工坊拆解中（进度提示 + 视频骨架） */
function ParseLoading() {
  return (
    <div className="ew-loading ew-fade-in">
      <div className="mx-auto flex max-w-[420px] flex-col items-center py-6 text-center" role="status" aria-live="polite">
        <p className="text-[14px] font-semibold text-fg">
          正在解析视频素材，提取核心动作与卖点... <span className="font-normal text-fg-3">约需 1 分钟</span>
        </p>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <div className="ew-indeterminate h-full w-1/3 rounded-full bg-accent" />
        </div>
        <p className="mt-3 flex items-center gap-1 text-[12px] text-fg-3">
          可前往
          <button onClick={() => toast.info('队列管理即将开放')} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
            <WxQueue size={16} className="size-[13px]" />
            【队列管理】
          </button>
          查看进度
        </p>
      </div>
      <div className="skeleton aspect-video w-full rounded-md" aria-hidden />
    </div>
  )
}
