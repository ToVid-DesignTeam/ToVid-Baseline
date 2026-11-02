import { useLayoutEffect, useRef, useState, type RefObject } from "react"
import { Btn, CreditBtn, RotateCcw, Scissors, toast } from "@/aurora-kit"
import {
  analyzeVideo,
  historyOf,
  shotsOf,
  type Segment,
  type VideoSource,
} from "../element/analyze"
import { FloatBar, STEP } from "../element/Chrome"
import type { Analysis } from "../element/Workshop"
import { CostRow, MODELS, ModelCard, ResolutionSelect, costPerSec, type Model } from "../element/Picker"
import {
  PickerZone,
  type Resolution,
} from "./Picker"
import { ReportCard, ReportModal } from "./Report"
import { VideoPreview } from "./VideoPreview"
import { ShotLoading } from "./Shots"
// 分镜选择：与元素工坊选择爆款拆解完成后的分镜区一致（直接复用）
import { ShotError, ShotGrid, ShotLoading as ShotGridLoading } from "../element/Shots"
import { ProductCard } from "./Product"
import type { Asset } from "@/pages/assets/store"

/**
 * 逆向工坊 · 选择爆款（独立副本：初始内容与元素工坊一致，之后单独调整；拆解数据与示例视频仍取自 element/analyze）
 *
 * 选择爆款 · 状态机
 * idle（初始）→ picked（已选视频）→ analyzing（拆解中）→ done（完成）/ failed（失败）
 * 已拆解过的视频选择后直接进入 done。前两者为居中布局（.ew-layout--center），其余为左右分栏（.ew-layout--split）。
 */
export type Phase = "idle" | "picked" | "analyzing" | "done" | "failed"

const COST = 50
/** 居中布局：参数区与上方分割线、大框底边的间距 */
const PARAMS_TOP = 24
const PARAMS_BOTTOM = 28
const DURATION = 500
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"

/**
 * 共享布局位移动画（FLIP）：切换布局前 snap() 记录元素位置尺寸，布局提交后从旧位置/尺寸过渡到新位置（500ms）。
 * 舞台区（选择框 ↔ 分镜区）同时过渡宽高；参数区固定宽度，只做平移。
 */
export function useSharedLayout(layout: string, els: RefObject<HTMLElement | null>[]) {
  const snap = useRef<(DOMRect | undefined)[] | null>(null)
  useLayoutEffect(() => {
    const before = snap.current
    snap.current = null
    if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return
    els.forEach((r, i) => {
      const el = r.current
      const a = before[i]
      if (!el || !a) return
      const b = el.getBoundingClientRect()
      const t = `translate(${a.left - b.left}px, ${a.top - b.top}px)`
      el.style.overflow = "hidden"
      el.animate(
        [
          { transform: t, width: `${a.width}px`, height: `${a.height}px` },
          { transform: "none", width: `${b.width}px`, height: `${b.height}px` },
        ],
        { duration: DURATION, easing: EASE },
      ).finished.finally(() => (el.style.overflow = ""))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout])
  return () =>
    (snap.current = els.map((r) => r.current?.getBoundingClientRect()))
}

/**
 * onResult：前往后续步骤时回传拆解结果（视频、片段、已选分镜、分辨率、模型）。
 * product：是否在本步选择商品（批量复刻复用本步骤时关闭）；next：底部操作栏提示中的下一步名称。
 * shots：拆解完成后以分镜选择（同元素工坊）代替完整视频预览，拆解中 Loading 与底部提示均同元素工坊（批量复刻开启）。
 */
export default function SelectHit({
  step,
  onGo,
  onResult,
  product: withProduct = true,
  next: nextName = "逆向工坊",
  shots = false,
}: {
  step: number
  onGo: (i: number) => void
  onResult: (r: Analysis) => void
  product?: boolean
  next?: string
  shots?: boolean
}) {
  const [phase, setPhase] = useState<Phase>("idle")
  const [video, setVideo] = useState<VideoSource | null>(null)
  const [segments, setSegments] = useState<Segment[]>([])
  // 逆向工坊不在此步选择分镜：拆解完成后默认使用全部分镜
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [res, setRes] = useState<Resolution>("720P")
  const [model, setModel] = useState<Model>(MODELS[0])
  const [report, setReport] = useState(false)
  /** 选择商品（居中布局中位于选择视频下方；脚本将根据商品进行创作） */
  const [product, setProduct] = useState<Asset | null>(null)
  const run = useRef(0)
  const split = phase === "analyzing" || phase === "done" || phase === "failed"
  const stage = useRef<HTMLDivElement>(null)
  const params = useRef<HTMLDivElement>(null)
  const snap = useSharedLayout(split ? "split" : "center", [stage, params])
  // 居中布局：参数区（模型 / 分辨率）叠在大框下部，大框底部留白按参数区实际高度预留
  const [paramsH, setParamsH] = useState(0)
  useLayoutEffect(() => {
    const el = params.current
    if (split || !el) return
    const measure = () => setParamsH(el.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [split])

  const finish = (list: Segment[]) => {
    setSegments(list)
    setSel(new Set(shotsOf(list).map((s) => s.no)))
    setPhase("done")
  }
  const analyze = async (v: VideoSource) => {
    const id = ++run.current
    setPhase("analyzing")
    try {
      const list = await analyzeVideo(v)
      if (id === run.current) finish(list)
    } catch {
      if (id === run.current) setPhase("failed")
    }
  }
  const pick = (v: VideoSource) => {
    setVideo(v)
    const old = historyOf(v)
    if (!old) return setPhase("picked")
    snap()
    finish(old)
    toast.success("已加载历史拆解分镜")
  }
  const start = () => {
    if (!video) return
    snap()
    analyze(video)
  }
  const reselect = () => {
    run.current++ // 丢弃进行中的拆解结果
    snap()
    setPhase("idle")
    setVideo(null)
    setSegments([])
  }
  // 模型与分辨率联动：新模型不支持当前分辨率时切换为该模型的默认分辨率
  const pickModel = (m: Model) => {
    setModel(m)
    if (!(m.res as readonly Resolution[]).includes(res)) {
      setRes(m.def)
      toast.info(`${m.name} 不支持 ${res}，已切换为 ${m.def}`)
    }
  }
  const busy = phase === "analyzing" || phase === "failed"
  /** 预计生成消耗：模型基础价 × 分辨率系数，随选择实时计算 */
  const cost = <CostRow price={costPerSec(model.id, res)} />
  const ready = phase === "done" && sel.size > 0
  const total = shotsOf(segments).length
  const next = () =>
    video &&
    (onResult({ video, segments, sel: new Set(sel), res, model: model.id }),
    onGo(STEP.workshop))

  return (
    <div
      hidden={step !== STEP.select}
      className="ew-select flex flex-col"
      style={{ minHeight: "calc(var(--app-vh) - 136px)" }}
    >
      <div
        className={`ew-layout ew-layout--${
          split ? "split" : "center"
        } ew-phase--${phase} grid flex-1 content-start items-start ${
          split
            ? "grid-cols-[minmax(0,1fr)_300px] gap-4"
            : "mx-auto w-full max-w-[880px] grid-cols-1 pt-[6vh]"
        }`}
      >
        {/* 舞台区：居中时为虚线选择大框，分栏时为视频预览 / 分镜卡片（左栏，位于商品卡片下方） */}
        <section
          ref={stage}
          aria-label={split ? (shots ? "分镜" : "视频预览") : "选择爆款视频"}
          className={`ew-stage col-start-1 ${split && withProduct ? "row-start-2" : "row-start-1"} rounded-lg transition-[background-color,border-color] duration-500 ${
            split
              ? "border border-line bg-surface p-5"
              : "border-2 border-dashed border-line-2 bg-surface"
          }`}
          style={split ? undefined : { paddingBottom: paramsH + PARAMS_TOP + PARAMS_BOTTOM }}
        >
          {split ? (
            <div key="split" className="ew-fade-in">
              <header className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  {/* 爆款拆解图标：与百宝箱「爆款拆解」一致 */}
                  <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent">
                    <Scissors size={16} />
                  </span>
                  <div className="truncate text-[14px] font-semibold text-fg">
                    {video?.name}
                  </div>
                </div>
                <Btn v="secondary" s="sm" onClick={reselect}>
                  <RotateCcw size={14} />
                  重选视频
                </Btn>
              </header>
              {shots ? (
                <>
                  {/* 同元素工坊：拆解中为分镜骨架，完成后选择分镜，失败可重试 */}
                  {phase === "analyzing" && <ShotGridLoading />}
                  {phase === "failed" && video && <ShotError onRetry={() => analyze(video)} />}
                  {phase === "done" && video && <ShotGrid video={video} segments={segments} sel={sel} onSel={setSel} />}
                </>
              ) : (
                /* 拆解中：同元素工坊的拆解中状态；拆解完成后显示视频预览 */
                phase === "analyzing" ? <ShotLoading /> : video && <VideoPreview v={video} />
              )}
            </div>
          ) : (
            <div key="center" className="ew-fade-in">
              <PickerZone
                video={video}
                onPick={pick}
                onClear={() => (setVideo(null), setPhase("idle"))}
              />
              <div className="mx-8 border-t border-dashed border-line-2" />
              {withProduct && (
                <>
                  <div className="mx-8 my-6">
                    <ProductCard value={product} onChange={setProduct} />
                  </div>
                  <div className="mx-8 border-t border-dashed border-line-2" />
                </>
              )}
            </div>
          )}
        </section>

        {/* 左栏上方：已选择的商品卡片，位于片段分镜卡片之上（交互同拆解前选择框中的商品卡片，共用同一选择状态） */}
        {split && withProduct && (
          <section
            aria-label="商品"
            className="ew-fade-in col-start-1 row-start-1 rounded-lg border border-line bg-surface p-5"
          >
            <ProductCard value={product} onChange={setProduct} />
          </section>
        )}

        {/* 参数区：居中时叠在大框下部，分栏时为右侧配置面板（输出设置 + 拆解报告入口） */}
        <aside
          ref={params}
          aria-label="输出设置"
          className={`ew-params z-10 ${split ? "w-[300px]" : "w-[564px]"} ${
            split
              ? "sticky top-[88px] col-start-2 row-span-2 row-start-1 space-y-4"
              : "col-start-1 row-start-2 justify-self-center px-0 py-0"
          }`}
          style={split ? undefined : { marginTop: -(paramsH + PARAMS_BOTTOM) }}
        >
          <div
            className={
              split ? "rounded-lg border border-line bg-surface p-5" : ""
            }
          >
            {split && (
              <h3 className="mb-4 text-[14px] font-semibold text-fg">
                输出设置
              </h3>
            )}
            {/* 分栏布局：选择模型位于输出分辨率上方 */}
            {split && (
              <div className="mb-4">
                <ModelCard
                  maxRows={5.5}
                  footer={cost}
                  value={model.id}
                  onChange={pickModel}
                  disabled={busy}
                />
              </div>
            )}
            {/* 居中布局：选择模型与输出分辨率同一行 */}
            <div className={split ? "" : "flex items-center gap-6"}>
              {!split && (
                <div className="w-[240px] shrink-0">
                  <ModelCard compact maxRows={5.5} footer={cost} value={model.id} onChange={pickModel} />
                </div>
              )}
              <div
                className={`${busy ? "opacity-50" : ""} ${
                  split ? "" : "w-[240px] shrink-0"
                }`}
              >
                {/* 分辨率：带背景的下拉选择（同选择模型），浮层同自主创作参数设置 */}
                <ResolutionSelect
                  compact={!split}
                  value={res}
                  onChange={setRes}
                  disabled={busy}
                  allowed={model.res}
                  footer={cost}
                />
              </div>
            </div>
          </div>
          {split && (
            <ReportCard
              ready={phase === "done"}
              onOpen={() => setReport(true)}
            />
          )}
        </aside>

        {!split && (
          <div className="ew-start ew-fade-in col-start-1 row-start-3 mt-8 flex justify-center">
            <CreditBtn
              label="开始拆解"
              cost={COST}
              disabled={phase !== "picked"}
              onClick={start}
            />
          </div>
        )}
      </div>

      {split && (
        <FloatBar
          className="ew-fade-in mt-6"
          step={STEP.select}
          disabled={!ready}
          hint={
            shots ? (
              // 同元素工坊：显示已选分镜数量
              phase !== "done" ? (
                "拆解完成后选择需要复刻的分镜"
              ) : !sel.size ? (
                "请至少选择 1 个分镜"
              ) : (
                <>
                  已选择{" "}
                  <span className="num font-semibold text-fg">{sel.size}</span>/
                  <span className="num">{total}</span>{" "}
                  {/* 无商品（批量复刻）时文案与元素工坊完全一致 */}
                  个分镜，{withProduct ? `确认分镜与商品后下一步进入${nextName}` : "确认选择后下一步开始复刻吧"}
                </>
              )
            ) : phase !== "done" ? (
              `拆解完成后即可进入${nextName}`
            ) : !withProduct ? (
              `确认视频后下一步进入${nextName}`
            ) : (
              <>
                已拆解{" "}
                <span className="num font-semibold text-fg">{total}</span>{" "}
                个分镜，确认视频与商品后下一步进入{nextName}
              </>
            )
          }
          onNext={next}
        />
      )}
      <ReportModal
        open={report}
        onClose={() => setReport(false)}
        video={video}
      />
    </div>
  )
}
