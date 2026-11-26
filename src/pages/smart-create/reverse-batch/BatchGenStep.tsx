import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Box,
  Btn,
  CheckCircle2,
  ChevronDown,
  Info,
  MediaBlank,
  Pager,
  PanelLeft,
  Pencil,
  Play,
  Repeat,
  Scissors,
  ScrollArea,
  Shuffle,
  Tag,
  WxBean,
  WxElementLab,
  WxHistory,
  WxMaterialLibrary,
  X,
  toast,
  type LucideIcon,
} from '@/aurora-kit'
import { PreviewModal } from '@/pages/assets/Modals'
import type { Asset } from '@/pages/assets/store'
import { GenConfirmModal, etaOf } from '../batch/GenConfirm'
import { LibraryPickerModal, type PickRoot } from '../batch/LibraryPicker'
import { SectionTitle } from '../element/ActEditor'
import { fmtSec } from '../element/analyze'
import { FLOAT_SPACE, FloatBar } from '../element/Chrome'
import { IconBtn } from '../element/ElementPanel'
import { OutputSettings, modelOf, type Output } from '../element/OutputSettings'
import type { Act } from '../element/workshopData'
import { ModelTip, useModelTip } from '../reverse/ModelTip'
import { ComboScriptDrawer, RenameElementModal, SingleShotTableModal } from './ComboScriptModal'
import DepthVideoSection from './DepthVideoSection'
import {
  MAX_BATCH_COMBOS,
  MAX_EL_MATS,
  RB_EL_META,
  RB_STEP,
  comboNoName,
  computeRBCombos,
  scriptDurationOf,
  singleComboCost,
  type RBCombo,
  type RBDepthVideo,
  type RBElement,
  type RBElType,
  type RBShotScript,
  type RBTrimAnalysis,
} from './data'

const PER_PAGE = 10

const ROOT_BY_TYPE: Record<RBElType, PickRoot> = {
  character: 'human',
  product: 'product',
  prop: 'material',
  scene: 'material',
}

const thCls = 'h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const tdCls = 'bg-surface px-4 py-2.5 text-[13px] transition-[background-color,box-shadow] duration-150'

/**
 * Step 2：批量生成（左右双栏布局，对齐「批量复刻 · 生成配置」结构）
 * - 左栏：全局元素（可收起，支持为各元素绑定多个素材自动交叉组合）
 * - 右栏上方：展示当前截取的视频片段预览与分镜概览
 * - 右栏下方：组合生成列表（不设编辑公共脚本按钮、不支持行内视频生成；勾选已合成组合点击下一步确认生成后进入「生成结果」）
 */
export default function BatchGenStep({
  data,
  baseAct,
  elements,
  onElements,
  depthVideos,
  onDepthVideos,
  script,
  initialScript,
  comboScripts,
  onSaveComboScript,
  onRenameElementInScript,
  tasksCount,
  focusComboReq,
  onClearEditSource,
  step,
  output,
  onOutput,
  onGo,
  onSubmit,
}: {
  data: RBTrimAnalysis
  baseAct: Act
  elements: RBElement[]
  onElements: (updater: (prev: RBElement[]) => RBElement[]) => void
  depthVideos: RBDepthVideo[]
  onDepthVideos: (updater: (prev: RBDepthVideo[]) => RBDepthVideo[]) => void
  script: RBShotScript[]
  initialScript: RBShotScript[]
  comboScripts: Record<string, RBShotScript[]>
  onSaveComboScript: (comboId: string, next: RBShotScript[]) => void
  onRenameElementInScript: (oldName: string, nextName: string) => void
  tasksCount: number
  /** 从生成结果页点击「编辑视频」跳转过来时，指定只选中该组合并自动打开其脚本详情抽屉 */
  focusComboReq?: { comboId: string; sourceTitle: string; seq: number } | null
  /** 用户在列表手动切走原编辑组合时清除单视频派生编辑上下文 */
  onClearEditSource?: (comboId?: string) => void
  step: number
  output: Output
  onOutput: (v: Output) => void
  onGo: (i: number) => void
  onSubmit: (combos: RBCombo[]) => void
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [clipFolded, setClipFolded] = useState(false)
  const [selIds, setSelIds] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [tableEdge, setTableEdge] = useState({ start: true, end: true })

  // 弹窗与脚本详情抽屉状态（抽屉收起动画期间保留 drawerTarget 避免空白闪烁）
  const [pickingEl, setPickingEl] = useState<RBElement | null>(null)
  const [renamingEl, setRenamingEl] = useState<RBElement | null>(null)
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null)
  const [tableOpen, setTableOpen] = useState(false)
  const [confirmBatch, setConfirmBatch] = useState(false)
  const [drawerTarget, setDrawerTarget] = useState<{ combo: RBCombo; no: number; titleLabel?: string } | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const combos = useMemo(() => computeRBCombos(elements), [elements])
  const activeCols = useMemo(() => elements.filter((e) => e.mats.length > 0), [elements])
  const unboundEls = useMemo(() => elements.filter((e) => !e.mats.length), [elements])
  const comboSig = combos.map((c) => c.id).join(',')

  // 组合变化时保留有效勾选，首次默认勾选前 MAX_BATCH_COMBOS 条
  useEffect(() => {
    setSelIds((old) => {
      const valid = new Set(combos.map((c) => c.id))
      const kept = [...old].filter((id) => valid.has(id)).slice(0, MAX_BATCH_COMBOS)
      return new Set(kept.length ? kept : combos.slice(0, MAX_BATCH_COMBOS).map((c) => c.id))
    })
    setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comboSig])

  // 响应从生成结果页点击「编辑视频」跳转：只选中当前组合，定位到对应分页并自动打开「脚本详情」抽屉
  const handledFocusSeqRef = useRef(0)
  useEffect(() => {
    if (!focusComboReq || handledFocusSeqRef.current === focusComboReq.seq || !combos.length) return
    const foundIdx = combos.findIndex((c) => c.id === focusComboReq.comboId)
    const idx = foundIdx >= 0 ? foundIdx : 0
    const target = combos[idx]
    handledFocusSeqRef.current = focusComboReq.seq
    setSelIds(new Set([target.id]))
    setPage(Math.floor(idx / PER_PAGE) + 1)
    setDrawerTarget({ combo: target, no: target.no, titleLabel: focusComboReq.sourceTitle })
    setDrawerOpen(true)
  }, [focusComboReq, combos])

  const unitCost = useMemo(
    () => singleComboCost(script, output.model, output.res),
    [script, output.model, output.res],
  )
  const totalDuration = useMemo(() => scriptDurationOf(script), [script])
  const costOfCombo = (comboId: string) =>
    singleComboCost(comboScripts[comboId] ?? script, output.model, output.res)
  const batchTotalCost = useMemo(
    () =>
      combos
        .filter((c) => selIds.has(c.id))
        .reduce((sum, c) => sum + singleComboCost(comboScripts[c.id] ?? script, output.model, output.res), 0),
    [combos, selIds, comboScripts, script, output.model, output.res],
  )

  /* ---------- 元素素材增删与重命名 ---------- */
  const handlePickMats = (el: RBElement, picked: Asset[]) => {
    setPickingEl(null)
    const curEl = elements.find((x) => x.id === el.id) ?? el
    const existingIds = new Set(curEl.mats.map((m) => m.asset.id))
    const fresh = picked.filter((a) => !existingIds.has(a.id)).slice(0, MAX_EL_MATS - curEl.mats.length)
    if (fresh.length < picked.length) toast.info('已自动跳过重复素材')
    if (!fresh.length) return
    onElements((prev) =>
      prev.map((item) =>
        item.id !== el.id
          ? item
          : {
              ...item,
              mats: [...item.mats, ...fresh.map((asset) => ({ id: `${el.id}:${asset.id}`, asset }))],
            },
      ),
    )
    toast.success(`已为「${curEl.name}」添加 ${fresh.length} 个替换素材`)
  }

  const handleRemoveMat = (elId: string, matId: string) => {
    onElements((prev) =>
      prev.map((el) => (el.id !== elId ? el : { ...el, mats: el.mats.filter((m) => m.id !== matId) })),
    )
  }

  const handleRenameEl = (el: RBElement, nextName: string) => {
    const oldName = el.name
    if (!nextName || nextName === oldName) return
    onElements((prev) => prev.map((x) => (x.id === el.id ? { ...x, name: nextName } : x)))
    onRenameElementInScript(oldName, nextName)
    toast.success(`已将「${oldName}」重命名为「${nextName}」`)
  }

  /* ---------- 勾选与分页 ---------- */
  const pages = Math.max(1, Math.ceil(combos.length / PER_PAGE))
  const pagedCombos = combos.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const allChecked = selIds.size > 0 && selIds.size === Math.min(combos.length, MAX_BATCH_COMBOS)
  const atLimit = selIds.size >= MAX_BATCH_COMBOS

  const toggleRow = (id: string) => {
    if (!selIds.has(id) && selIds.size >= MAX_BATCH_COMBOS) return
    if (selIds.has(id)) onClearEditSource?.(id)
    setSelIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selIds.size > 0) {
      onClearEditSource?.()
      setSelIds(new Set())
    } else {
      if (combos.length > MAX_BATCH_COMBOS) {
        toast.info(`已勾选前 ${MAX_BATCH_COMBOS} 条组合（单次上限）`)
      }
      setSelIds(new Set(combos.slice(0, MAX_BATCH_COMBOS).map((c) => c.id)))
    }
  }

  const tip = useModelTip('reverse-batch', step === RB_STEP.config, output.model)

  const handleConfirmGenerate = () => {
    const targets = combos.filter((c) => selIds.has(c.id))
    if (!targets.length) return
    setConfirmBatch(false)
    tip.count('batch-submit')
    onSubmit(targets)
    toast.success(`已提交 ${targets.length} 条逆向视频生成任务`)
    onGo(RB_STEP.result)
  }

  const currentPickingEl = pickingEl ? (elements.find((e) => e.id === pickingEl.id) ?? pickingEl) : null
  const usedElsCount = activeCols.length
  const trimLen = Math.max(1, data.trim[1] - data.trim[0])

  return (
    <div
      hidden={step !== RB_STEP.config}
      className="rb-config relative flex flex-col"
      style={{ height: 'calc(var(--app-vh) - 86px)' }}
    >
      <div className="flex min-h-0 flex-1 gap-4">
        {/* ================= 左栏：全局元素（样式对齐批量复刻 Materials） ================= */}
        {sidebarCollapsed ? (
          <aside
            aria-label="全局元素（已收起）"
            className="flex w-14 shrink-0 flex-col items-center gap-2 rounded-t-lg bg-surface py-3 shadow-[var(--shadow-card)]"
          >
            <IconBtn icon={PanelLeft} label="展开全局元素" onClick={() => setSidebarCollapsed(false)} />
            <span className="mt-2 text-[12px] font-medium tracking-[0.2em] text-fg-3 [writing-mode:vertical-rl]">
              全局元素
            </span>
            <button
              type="button"
              onClick={() => setTableOpen(true)}
              title="查看分镜拆解表"
              className="num mt-1 rounded-full bg-surface-2 px-1.5 py-1 text-[11px] font-semibold text-fg-2 transition-colors [writing-mode:vertical-rl] hover:text-accent"
            >
              {usedElsCount}/{elements.length}
            </button>
          </aside>
        ) : (
          <aside
            aria-label="全局元素"
            className="anim-fade-up flex w-[320px] shrink-0 flex-col rounded-t-lg bg-surface shadow-[var(--shadow-card)]"
          >
            <header className="flex h-14 shrink-0 items-center gap-1 pr-2 pl-4">
              <h2 className="flex min-w-0 items-center gap-2 text-[14px] font-semibold text-fg">
                <Repeat size={16} className="shrink-0 text-accent" />
                <span className="truncate">全局元素</span>
              </h2>
              <span className="flex-1" />
              <IconBtn icon={PanelLeft} label="收起" onClick={() => setSidebarCollapsed(true)} />
            </header>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-28">
              <ul className="space-y-2">
                {elements.map((el) => {
                  const meta = RB_EL_META[el.type]
                  const full = el.mats.length >= MAX_EL_MATS
                  return (
                    <li key={el.id}>
                      <div className="rounded-md bg-surface-2 p-3 transition-colors duration-200">
                        <div className="flex items-center gap-2.5">
                          <span className={`grid size-10 shrink-0 place-items-center rounded-sm ${meta.tint}`}>
                            <WxElementLab size={20} />
                          </span>
                          <button
                            type="button"
                            onClick={() => setRenamingEl(el)}
                            title="点击重命名元素"
                            className={`group/rn flex min-w-0 flex-1 items-center gap-1 text-left text-[13px] font-semibold ${meta.text}`}
                          >
                            <span className="truncate">{el.name}</span>
                            <Pencil
                              size={16}
                              className="shrink-0 scale-75 text-fg-3 opacity-0 transition-opacity group-hover/rn:opacity-100"
                            />
                          </button>
                          <Tag tone={meta.tone}>{meta.name}</Tag>
                        </div>

                        {el.mats.length > 0 && (
                          <ul className="mt-3 grid grid-cols-5 gap-1.5">
                            {el.mats.map((m) => (
                              <li
                                key={m.id}
                                className="group/m anim-fade-up relative aspect-square overflow-hidden rounded-xs bg-surface"
                              >
                                <button
                                  type="button"
                                  onClick={() => setPreviewAsset(m.asset)}
                                  aria-label={`预览 ${m.asset.name}`}
                                  title={m.asset.name}
                                  className="block size-full cursor-zoom-in"
                                >
                                  {m.asset.src ? (
                                    <img
                                      src={m.asset.src}
                                      alt={m.asset.name}
                                      draggable={false}
                                      className="size-full object-cover transition-transform duration-300 group-hover/m:scale-105"
                                    />
                                  ) : (
                                    <span className="grid size-full place-items-center text-fg-3">
                                      <WxMaterialLibrary size={16} />
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`移除 ${m.asset.name}`}
                                  title="移除"
                                  onClick={() => handleRemoveMat(el.id, m.id)}
                                  className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-[var(--glass)] text-fg opacity-0 transition-[opacity,color,background-color] duration-200 group-focus-within/m:opacity-100 group-hover/m:opacity-100 hover:bg-danger hover:text-white"
                                >
                                  <X size={16} className="scale-65" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}

                        <Btn
                          v="secondary"
                          s="sm"
                          disabled={full}
                          title={full ? `每个元素最多选择 ${MAX_EL_MATS} 个素材` : undefined}
                          onClick={() => setPickingEl(el)}
                          className="mt-3 w-full font-normal!"
                        >
                          <Repeat size={16} />
                          批量替换素材
                        </Btn>
                      </div>
                    </li>
                  )
                })}
              </ul>

              {/* 全局元素下方的「深度视频」模块 */}
              <div className="border-t border-line pt-4">
                <DepthVideoSection
                  originVideo={data.video}
                  originTrim={data.trim}
                  originPoster={baseAct.cover}
                  originFallbackClip={baseAct.clip}
                  items={depthVideos}
                  onChange={onDepthVideos}
                />
              </div>
            </div>
          </aside>
        )}

        {/* ================= 右栏：上方截取视频片段 + 下方组合生成列表 ================= */}
        <main
          aria-label="批量生成配置"
          className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto"
          style={{ paddingBottom: FLOAT_SPACE }}
        >
          {/* 模块 1：当前截取的视频片段 */}
          <section aria-label="当前截取的视频片段" className="rounded-lg bg-surface px-5 py-4 shadow-[var(--shadow-card)]">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle icon={Scissors} title="当前截取的视频片段">
                <Tag tone="accent">
                  截取范围 {fmtSec(data.trim[0])} - {fmtSec(data.trim[1])}（{trimLen}s）
                </Tag>
                <Tag>已选 {script.length} 个分镜</Tag>
              </SectionTitle>

              <div className="flex shrink-0 items-center gap-2">
                <span className="max-w-[220px] truncate text-[12px] text-fg-3" title={data.video.name}>
                  原视频：{data.video.name}
                </span>
                <Btn
                  v="ghost"
                  s="sm"
                  aria-expanded={!clipFolded}
                  onClick={() => setClipFolded((f) => !f)}
                  className="shrink-0 text-fg-3! hover:text-fg!"
                >
                  {clipFolded ? '展开' : '收起'}
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ease-[var(--ease-ui8)] ${clipFolded ? '' : 'rotate-180'}`}
                  />
                </Btn>
              </div>
            </header>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-ui8)] ${
                clipFolded ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
              }`}
            >
              <div inert={clipFolded} className="min-h-0 overflow-hidden">
                <div className="pt-3.5">
                  <TrimmedClipPreview data={data} baseAct={baseAct} script={script} paused={clipFolded} />
                </div>
              </div>
            </div>
          </section>

          {/* 模块 2：组合生成的列表（不显示右上角编辑公共脚本按钮、不支持行内视频生成） */}
          <section aria-label="组合生成" className="overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
            <header className="px-5 py-4">
              <SectionTitle icon={Shuffle} title="组合生成">
                <span className="group/tip relative inline-flex">
                  <button
                    type="button"
                    aria-label="组合生成说明"
                    className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:text-fg focus-visible:text-fg"
                  >
                    <Info size={16} className="scale-90" />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none invisible absolute top-full left-0 z-20 mt-1.5 w-[320px] rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-focus-within/tip:visible group-focus-within/tip:opacity-100 group-hover/tip:visible group-hover/tip:opacity-100"
                  >
                    每个已合成的组合将生成一条逆向视频，单次最多选择 {MAX_BATCH_COMBOS} 条
                    {unboundEls.length > 0 && `；${unboundEls.map((e) => `「${e.name}」`).join('')}未选素材，保留原视频内容`}
                  </span>
                </span>

                <span className="ml-auto flex shrink-0 items-center gap-2">
                  {atLimit && combos.length > MAX_BATCH_COMBOS && (
                    <Tag tone="warning">最多可选 {MAX_BATCH_COMBOS} 条</Tag>
                  )}
                  <StatBadge icon={CheckCircle2} title={`已选 ${selIds.size} 个组合，单次最多 ${MAX_BATCH_COMBOS} 个`}>
                    已选 {selIds.size}/{combos.length}
                  </StatBadge>
                </span>
              </SectionTitle>
            </header>

            <ScrollArea axis="x" showScrollbar drag={false} onEdge={setTableEdge}>
              <table className="w-max min-w-full border-separate border-spacing-0">
                <thead>
                  <tr>
                    <th
                      data-wheel-skip
                      className={`${thCls} sticky left-0 z-10 w-12 transition-shadow duration-150 ${
                        tableEdge.start ? '' : 'shadow-[var(--shadow-freeze-l)]'
                      }`}
                    >
                      <Box on={allChecked} half={selIds.size > 0 && !allChecked} onClick={toggleAll} />
                    </th>
                    <th className={`${thCls} w-28`}>组合号</th>
                    {activeCols.length > 0 ? (
                      activeCols.map((el) => (
                        <th key={el.id} className={`${thCls} min-w-[200px]`}>
                          <span className="inline-flex items-center gap-1.5">
                            <span>{el.name}</span>
                            <Tag tone={RB_EL_META[el.type].tone}>{RB_EL_META[el.type].name}</Tag>
                          </span>
                        </th>
                      ))
                    ) : (
                      <th className={thCls}>元素组合</th>
                    )}
                    <th className={`${thCls} w-24`}>消耗</th>
                    <th
                      data-wheel-skip
                      className={`${thCls} sticky right-0 z-10 w-28 transition-shadow duration-150 ${
                        tableEdge.end ? '' : 'shadow-[var(--shadow-freeze-r)]'
                      }`}
                    >
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="[&>tr>td]:border-t [&>tr>td]:border-line">
                  {pagedCombos.map((combo) => {
                    const no = combo.no
                    const checked = selIds.has(combo.id)
                    const rowDisabled = !checked && atLimit
                    const dimCls = rowDisabled ? 'opacity-45' : ''
                    const cellBgCls = checked
                      ? 'bg-[color-mix(in_srgb,var(--accent)_12%,var(--surface))]!'
                      : rowDisabled
                        ? ''
                        : 'group-hover/r:bg-surface-2'
                    const cellCls = `${tdCls} ${cellBgCls}`
                    const rowCost = costOfCombo(combo.id)
                    return (
                      <tr
                        key={combo.id}
                        onClick={() => !rowDisabled && toggleRow(combo.id)}
                        aria-selected={checked}
                        aria-disabled={rowDisabled || undefined}
                        title={rowDisabled ? `最多可选择 ${MAX_BATCH_COMBOS} 条进行批量生成` : undefined}
                        className={
                          rowDisabled
                            ? 'cursor-not-allowed select-none'
                            : 'group/r cursor-pointer'
                        }
                      >
                        <td
                          data-wheel-skip
                          className={`${cellCls} sticky left-0 z-[2] w-12 ${
                            tableEdge.start ? '' : 'shadow-[var(--shadow-freeze-l)]'
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {rowDisabled ? (
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={false}
                              disabled
                              aria-label={`最多可选择 ${MAX_BATCH_COMBOS} 条组合`}
                              className="grid size-4 cursor-not-allowed place-items-center rounded-xs border-2 border-line-2 bg-surface-2 opacity-45"
                            />
                          ) : (
                            <Box on={checked} onClick={() => toggleRow(combo.id)} />
                          )}
                        </td>
                        <td className={`${cellCls} num font-medium whitespace-nowrap text-fg-2`}>
                          <span className={dimCls}>{comboNoName(no)}</span>
                        </td>

                        {activeCols.length > 0 ? (
                          activeCols.map((el) => {
                            const pick = combo.picks.find((p) => p.elId === el.id)
                            return (
                              <td key={el.id} className={`${cellCls} whitespace-nowrap`}>
                                {pick && (
                                  <span className={`flex min-w-0 items-center gap-2.5 ${dimCls}`}>
                                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-3 text-fg-3">
                                      {pick.mat.asset.src ? (
                                        <img
                                          src={pick.mat.asset.src}
                                          alt={pick.mat.asset.name}
                                          className="size-full object-cover"
                                        />
                                      ) : (
                                        <WxMaterialLibrary size={16} />
                                      )}
                                    </span>
                                    <span className="max-w-[180px] truncate text-fg" title={pick.mat.asset.name}>
                                      {pick.mat.asset.name}
                                    </span>
                                  </span>
                                )}
                              </td>
                            )
                          })
                        ) : (
                          <td className={`${cellCls} whitespace-nowrap text-fg-3`}>
                            <span className={dimCls}>保留原视频默认元素（可在左侧「全局元素」中批量替换素材）</span>
                          </td>
                        )}

                        <td className={`${cellCls} num whitespace-nowrap text-fg-2`}>
                          <span className={`inline-flex items-center gap-1 ${dimCls}`}>
                            <WxBean size={16} />
                            <span>{rowCost}</span>
                          </span>
                        </td>

                        <td
                          data-wheel-skip
                          className={`${cellCls} sticky right-0 z-[2] w-28 whitespace-nowrap ${
                            tableEdge.end ? '' : 'shadow-[var(--shadow-freeze-r)]'
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Btn
                            v="ghost"
                            s="sm"
                            onClick={() => {
                              const keepSourceLabel =
                                focusComboReq && focusComboReq.comboId === combo.id
                                  ? drawerTarget?.titleLabel
                                  : undefined
                              setDrawerTarget({ combo, no, titleLabel: keepSourceLabel })
                              setDrawerOpen(true)
                            }}
                          >
                            脚本详情
                          </Btn>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </ScrollArea>

            {pages > 1 && (
              <footer className="flex h-14 items-center gap-4 border-t border-line px-4">
                <Pager className="flex-1" total={combos.length} cur={page} pages={pages} onGo={setPage} />
              </footer>
            )}
          </section>
        </main>
      </div>

      {/* 底部悬浮操作栏：勾选组合点击「下一步」弹出确认生成弹窗，确认后提交任务并进入生成结果页 */}
      <FloatBar
        overlay
        step={RB_STEP.config}
        hint={
          <>
            已选 <span className="num font-semibold text-fg">{selIds.size}</span> 条组合，预计消耗{' '}
            <span className="inline-flex items-center gap-0.5 align-[-3px]">
              <WxBean size={16} />
              <span className="num font-semibold text-fg">{batchTotalCost}</span>
            </span>{' '}
            影豆
          </>
        }
        nextDisabled={selIds.size === 0}
        onPrev={() => onGo(RB_STEP.select)}
        onNext={() => setConfirmBatch(true)}
        extra={
          <>
            {tasksCount > 0 && (
              <Btn
                v="outline"
                onClick={() => onGo(RB_STEP.result)}
                aria-label={`生成结果（${tasksCount} 条）`}
                title={`生成结果（${tasksCount} 条）`}
                className="w-10 px-0"
              >
                <WxHistory size={16} />
              </Btn>
            )}
            <ModelTip open={tip.open} onClose={tip.close}>
              <OutputSettings value={output} onChange={onOutput} />
            </ModelTip>
          </>
        }
      />

      {/* 素材库多选批量替换弹窗 */}
      <LibraryPickerModal
        open={!!currentPickingEl}
        onClose={() => setPickingEl(null)}
        root={currentPickingEl ? ROOT_BY_TYPE[currentPickingEl.type] : 'material'}
        max={currentPickingEl ? Math.max(1, MAX_EL_MATS - currentPickingEl.mats.length) : MAX_EL_MATS}
        title={currentPickingEl ? `为「${currentPickingEl.name}」批量替换素材` : '批量替换素材'}
        onPick={(list) => currentPickingEl && handlePickMats(currentPickingEl, list)}
      />

      {/* 元素重命名弹窗 */}
      <RenameElementModal
        el={renamingEl}
        taken={(n) => elements.some((x) => x.id !== renamingEl?.id && x.name === n)}
        onClose={() => setRenamingEl(null)}
        onSave={(nextName) => renamingEl && handleRenameEl(renamingEl, nextName)}
      />

      {/* 单片段分镜拆解表弹窗 */}
      <SingleShotTableModal
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        script={script}
        elements={elements}
      />

      {/* 脚本详情右侧抽屉（参考逆向工坊脚本展示与元素高亮编辑样式） */}
      <ComboScriptDrawer
        open={drawerOpen}
        combo={drawerTarget?.combo ?? null}
        comboNo={drawerTarget?.no ?? 0}
        titleLabel={drawerTarget?.titleLabel}
        elements={elements}
        depthVideos={depthVideos}
        script={drawerTarget ? (comboScripts[drawerTarget.combo.id] ?? script) : script}
        initialScript={initialScript}
        onClose={() => setDrawerOpen(false)}
        onSaveCombo={onSaveComboScript}
      />

      {/* 下一步确认生成弹窗 */}
      <GenConfirmModal
        open={confirmBatch}
        onClose={() => setConfirmBatch(false)}
        title={`确认生成 ${selIds.size} 条逆向视频？`}
        model={modelOf(output.model)}
        res={output.res}
        stats={[
          { label: '生成数量', parts: [[selIds.size, '条']] },
          { label: '脚本分镜', parts: [[script.length, '镜']] },
          { label: '单条消耗', parts: [[unitCost, '影豆']] },
          { label: '预计耗时', prefix: '约', parts: etaOf(selIds.size, totalDuration, output) },
        ]}
        cost={batchTotalCost}
        onConfirm={handleConfirmGenerate}
      />

      <PreviewModal a={previewAsset} onClose={() => setPreviewAsset(null)} />
    </div>
  )
}

/** 右栏上方：展示当前截取的视频片段（视觉对齐 ShotCard，播放器锁定在截取区间内循环/停止） */
function TrimmedClipPreview({
  data,
  baseAct,
  script,
  paused,
}: {
  data: RBTrimAnalysis
  baseAct: Act
  script: RBShotScript[]
  paused?: boolean
}) {
  const videoElRef = useRef<HTMLVideoElement>(null)
  const [start, end] = data.trim
  const clipLen = Math.max(1, end - start)
  const videoSrc = data.video.file ?? baseAct.clip
  const poster = data.video.thumb ?? baseAct.cover
  const descText = script.map((s) => s.desc).join('；')
  const voiceText = script.map((s) => s.line.text).join('')

  useEffect(() => {
    if (paused && videoElRef.current && !videoElRef.current.paused) {
      videoElRef.current.pause()
    }
  }, [paused])

  const fields: [string, string][] = [
    ['片段时长', `${clipLen}s · ${fmtSec(start)} - ${fmtSec(end)}`],
    ['片段画面', descText],
    ['片段场景', baseAct.scene || '实景背景'],
    ['片段口播', `「${voiceText}」`],
  ]

  return (
    <div className="ew-shotcard flex items-center gap-4 rounded-md bg-surface-2 p-3.5">
      <div className="relative aspect-video w-[240px] shrink-0 overflow-hidden rounded-sm bg-surface-3">
        {videoSrc ? (
          <video
            ref={videoElRef}
            key={`${videoSrc}:${start}-${end}`}
            src={videoSrc}
            poster={poster}
            controls
            muted
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              if (data.video.file && Number.isFinite(e.currentTarget.duration)) {
                e.currentTarget.currentTime = Math.min(start, Math.max(0, e.currentTarget.duration - 0.1))
              }
            }}
            onTimeUpdate={(e) => {
              if (!data.video.file) return
              const el = e.currentTarget
              if (el.currentTime >= end) {
                el.pause()
                el.currentTime = start
              }
            }}
            className="size-full object-cover"
          />
        ) : poster ? (
          <div className="relative size-full">
            <img src={poster} alt={data.video.name} className="size-full object-cover" />
            <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/25">
              <span className="grid size-10 place-items-center rounded-full bg-[var(--glass)] text-white">
                <Play size={16} variant="solid" />
              </span>
            </span>
          </div>
        ) : (
          <MediaBlank size={32} />
        )}
        <span className="pointer-events-none absolute top-2 left-2 flex rounded-xs bg-surface shadow-[var(--shadow-1)]">
          <Tag tone="accent">截取片段</Tag>
        </span>
      </div>

      <dl className="flex min-w-0 flex-1 flex-col gap-2">
        {fields.map(([label, val]) => (
          <div key={label} className="flex min-w-0 items-baseline gap-2.5">
            <dt className="shrink-0 text-[12px] text-fg-3">{label}</dt>
            <dd className="min-w-0 flex-1 truncate text-[13px] leading-relaxed text-fg" title={val}>
              {val}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function StatBadge({ icon: I, title, children }: { icon: LucideIcon; title?: string; children: ReactNode }) {
  return (
    <span
      title={title}
      className="num inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-surface-2 px-2.5 text-[12px] text-fg-3"
    >
      <I size={16} className="shrink-0 scale-90" />
      {children}
    </span>
  )
}
