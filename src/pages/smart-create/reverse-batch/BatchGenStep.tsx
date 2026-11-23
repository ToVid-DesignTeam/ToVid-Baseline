import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  AutoGrid,
  Box,
  Btn,
  CheckCircle2,
  ChevronDown,
  CreditBtn,
  Grid3x3,
  Info,
  Loader2,
  Pager,
  Pencil,
  Repeat,
  ScrollText,
  Shuffle,
  StepCollapse,
  Tag,
  WxBean,
  WxElementLab,
  WxMaterialLibrary,
  X,
  toast,
  useStepDock,
  type LucideIcon,
} from '@/aurora-kit'
import { SaveToLibraryModal, type SaveItem } from '@/components/SaveToLibrary'
import { PreviewModal, download } from '@/pages/assets/Modals'
import { useAssets, type Asset } from '@/pages/assets/store'
import { GenConfirmModal, etaOf } from '../batch/GenConfirm'
import { LibraryPickerModal, type PickRoot } from '../batch/LibraryPicker'
import { ClipList, SectionTitle, type ClipOps } from '../element/ActEditor'
import { FLOAT_SPACE, STEP } from '../element/Chrome'
import type { ActSnap } from '../element/editor/model'
import { IconBtn } from '../element/ElementPanel'
import { OutputSettings, modelOf, type Output } from '../element/OutputSettings'
import { ClipPreviewModal, type PreviewTarget } from '../element/WorkshopModals'
import { fmtStamp, type Act } from '../element/workshopData'
import { ModelTip, useModelTip } from '../reverse/ModelTip'
import { ComboScriptModal, RenameElementModal, SingleShotTableModal } from './ComboScriptModal'
import {
  MAX_BATCH_COMBOS,
  MAX_EL_MATS,
  RB_EL_META,
  RB_STEPS,
  buildGeneratedClipForCombo,
  buildInitialBatchData,
  comboTitleOf,
  computeRBCombos,
  singleComboCost,
  type RBCombo,
  type RBComboGenState,
  type RBElement,
  type RBElType,
  type RBShotScript,
  type RBTrimAnalysis,
} from './data'

const PER_PAGE = 10
const GEN_DELAY_MS = 2200
const CONCURRENCY = 2

const ROOT_BY_TYPE: Record<RBElType, PickRoot> = {
  character: 'human',
  product: 'product',
  prop: 'material',
  scene: 'material',
}

const RES_DIMENSIONS: Record<string, { w: number; h: number }> = {
  '480P': { w: 480, h: 854 },
  '720P': { w: 720, h: 1280 },
  '1080P': { w: 1080, h: 1920 },
}

const thCls = 'h-10 bg-surface-2 px-4 text-left text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-fg-3'
const tdCls = 'border-b border-line px-4 py-3 text-[13px] transition-colors duration-150'

/**
 * Step 2：批量生成（对应图 4 & 图 5）
 * - 上部「全局元素」卡片：支持为人物 / 商品 / 道具 / 场景绑定多个素材（最多 9 个），自动做笛卡尔积生成组合
 * - 下部「组合生成」表格：支持勾选组合、展开单行「视频生成」（复用 ClipList 多版本抽卡与爱心选片）、点击「查看脚本」打开单段可编辑脚本
 * - 脚本修改保存后递增版本号，后续单条与批量生成均严格按照最新脚本逻辑生成，并同步至剪辑合成的字幕与素材快照
 */
export default function BatchGenStep({
  data,
  step,
  output,
  onOutput,
  onGo,
  onSnapshot,
}: {
  data: RBTrimAnalysis
  step: number
  output: Output
  onOutput: (v: Output) => void
  onGo: (i: number) => void
  onSnapshot: (snaps: ActSnap[]) => void
}) {
  const { items: libraryAssets } = useAssets()
  const initBundle = useMemo(() => buildInitialBatchData(data, libraryAssets), [data]) // eslint-disable-line react-hooks/exhaustive-deps

  const [elements, setElements] = useState<RBElement[]>(initBundle.elements)
  const [script, setScript] = useState<RBShotScript[]>(initBundle.script)
  const [scriptVer, setScriptVer] = useState(1)
  const [elsFolded, setElsFolded] = useState(false)

  // 各组合独立的视频生成记录与选中成片状态
  const [genMap, setGenMap] = useState<Record<string, RBComboGenState>>({})
  // 当前展开「视频生成」抽屉的组合 id（默认展开第 1 行，直观展示视频生成区）
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [selIds, setSelIds] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)

  // 各类弹窗状态
  const [pickingEl, setPickingEl] = useState<RBElement | null>(null)
  const [renamingEl, setRenamingEl] = useState<RBElement | null>(null)
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null)
  const [scriptModal, setScriptModal] = useState<{ combo: RBCombo | null; no: number } | null>(null)
  const [tableOpen, setTableOpen] = useState(false)
  const [confirmBatch, setConfirmBatch] = useState(false)
  const [previewClip, setPreviewClip] = useState<PreviewTarget | null>(null)
  const [savingClip, setSavingClip] = useState<SaveItem | null>(null)

  const timersRef = useRef<number[]>([])
  const latestScriptRef = useRef({ script, scriptVer })
  latestScriptRef.current = { script, scriptVer }
  const latestOutputRef = useRef(output)
  latestOutputRef.current = output

  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  const combos = useMemo(() => computeRBCombos(elements), [elements])
  const activeCols = useMemo(() => elements.filter((e) => e.mats.length > 0), [elements])
  const comboSig = combos.map((c) => c.id).join(',')

  // 组合变化时保持有效勾选，首次默认全选（上限 MAX_BATCH_COMBOS），并默认展开第 1 行
  useEffect(() => {
    setSelIds((old) => {
      const valid = new Set(combos.map((c) => c.id))
      const kept = [...old].filter((id) => valid.has(id))
      return new Set(kept.length ? kept : combos.slice(0, MAX_BATCH_COMBOS).map((c) => c.id))
    })
    setExpandedId((cur) => (cur && combos.some((c) => c.id === cur) ? cur : (combos[0]?.id ?? null)))
    setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comboSig])

  const unitCost = useMemo(
    () => singleComboCost(script, output.model, output.res),
    [script, output.model, output.res],
  )
  const totalDuration = useMemo(
    () => Math.max(1, script.reduce((sum, s) => sum + Math.max(1, s.end - s.start), 0)),
    [script],
  )

  // 将已勾选且已生成视频的组合同步为剪辑合成所需的 ActSnap[]
  const readySnaps = useMemo<ActSnap[]>(() => {
    const list: ActSnap[] = []
    combos.forEach((combo, idx) => {
      if (!selIds.has(combo.id)) return
      const st = genMap[combo.id]
      if (!st || !st.clips.length) return
      const chosen = st.clips.find((c) => c.id === st.selectedId) ?? st.clips[st.clips.length - 1]
      if (!chosen) return
      list.push({
        id: `rb-act-${idx + 1}-${combo.id}`,
        no: list.length + 1,
        name: combo.isBaseline ? `组合 #${String(idx + 1).padStart(2, '0')}` : comboTitleOf(combo),
        voice: chosen.voiceSnap,
        cover: chosen.cover,
        clips: st.clips,
        selected: chosen.id,
      })
    })
    return list
  }, [combos, selIds, genMap])

  useEffect(() => {
    onSnapshot(readySnaps)
  }, [readySnaps, onSnapshot])

  /* ---------- 元素素材增删与重命名 ---------- */
  const handlePickMats = (el: RBElement, picked: Asset[]) => {
    setPickingEl(null)
    const existingIds = new Set(el.mats.map((m) => m.asset.id))
    const fresh = picked.filter((a) => !existingIds.has(a.id)).slice(0, MAX_EL_MATS - el.mats.length)
    if (fresh.length < picked.length) toast.info('已自动跳过重复素材')
    if (!fresh.length) return
    setElements((prev) =>
      prev.map((item) =>
        item.id !== el.id
          ? item
          : {
              ...item,
              mats: [...item.mats, ...fresh.map((asset) => ({ id: `${el.id}:${asset.id}`, asset }))],
            },
      ),
    )
    toast.success(`已为「${el.name}」绑定 ${fresh.length} 个素材`)
  }

  const handleRemoveMat = (elId: string, matId: string) => {
    setElements((prev) =>
      prev.map((el) => (el.id !== elId ? el : { ...el, mats: el.mats.filter((m) => m.id !== matId) })),
    )
  }

  const handleRenameEl = (el: RBElement, nextName: string) => {
    const oldName = el.name
    if (!nextName || nextName === oldName) return
    setElements((prev) => prev.map((x) => (x.id === el.id ? { ...x, name: nextName } : x)))
    setScript((prev) =>
      prev.map((s) => ({
        ...s,
        camera: s.camera.split(oldName).join(nextName),
        desc: s.desc.split(oldName).join(nextName),
        line: { ...s.line, text: s.line.text.split(oldName).join(nextName) },
      })),
    )
    setScriptVer((v) => v + 1)
    toast.success(`已将「${oldName}」重命名为「${nextName}」，脚本已同步更新`)
  }

  /* ---------- 脚本编辑保存 ---------- */
  const handleSaveScript = (nextScript: RBShotScript[]) => {
    setScript(nextScript)
    setScriptVer((v) => v + 1)
    toast.success('片段脚本已保存，后续单条与批量生成均按新脚本执行')
  }

  /* ---------- 单组合视频生成 & 批量并发生成 ---------- */
  const tip = useModelTip('reverse-batch', step === STEP.workshop, output.model)

  const triggerSingleGenerate = (combo: RBCombo, comboIndex: number) => {
    const cur = genMap[combo.id]
    if (cur?.generating) return
    tip.count(combo.id)
    setGenMap((prev) => ({
      ...prev,
      [combo.id]: {
        clips: prev[combo.id]?.clips ?? [],
        selectedId: prev[combo.id]?.selectedId ?? '',
        generating: true,
        queued: false,
      },
    }))

    const tid = window.setTimeout(() => {
      const { script: liveScript, scriptVer: liveVer } = latestScriptRef.current
      const liveOut = latestOutputRef.current
      setGenMap((prev) => {
        const prevClips = prev[combo.id]?.clips ?? []
        const clip = buildGeneratedClipForCombo({
          combo,
          clipIndex: prevClips.length + 1,
          script: liveScript,
          scriptVer: liveVer,
          modelName: modelOf(liveOut.model).name,
          res: liveOut.res,
        })
        return {
          ...prev,
          [combo.id]: {
            clips: [...prevClips, clip],
            selectedId: clip.id,
            generating: false,
            queued: false,
          },
        }
      })
      toast.success(`组合 #${String(comboIndex + 1).padStart(2, '0')} 已按当前脚本生成新视频`)
    }, GEN_DELAY_MS)
    timersRef.current.push(tid)
  }

  const triggerBatchGenerate = () => {
    const targets = combos.filter((c) => selIds.has(c.id))
    if (!targets.length) return
    setConfirmBatch(false)
    tip.count('batch-all')
    if (targets[0]) setExpandedId(targets[0].id)

    // 标记所有勾选组合进入排队/生成状态，按 CONCURRENCY 分批完成
    setGenMap((prev) => {
      const next = { ...prev }
      targets.forEach((c, idx) => {
        next[c.id] = {
          clips: prev[c.id]?.clips ?? [],
          selectedId: prev[c.id]?.selectedId ?? '',
          generating: idx < CONCURRENCY,
          queued: idx >= CONCURRENCY,
        }
      })
      return next
    })

    targets.forEach((combo, idx) => {
      const wave = Math.floor(idx / CONCURRENCY)
      if (wave > 0) {
        const startTid = window.setTimeout(() => {
          setGenMap((prev) =>
            prev[combo.id]
              ? { ...prev, [combo.id]: { ...prev[combo.id], generating: true, queued: false } }
              : prev,
          )
        }, wave * GEN_DELAY_MS)
        timersRef.current.push(startTid)
      }

      const finishTid = window.setTimeout(() => {
        const { script: liveScript, scriptVer: liveVer } = latestScriptRef.current
        const liveOut = latestOutputRef.current
        setGenMap((prev) => {
          const prevClips = prev[combo.id]?.clips ?? []
          const clip = buildGeneratedClipForCombo({
            combo,
            clipIndex: prevClips.length + 1,
            script: liveScript,
            scriptVer: liveVer,
            modelName: modelOf(liveOut.model).name,
            res: liveOut.res,
          })
          return {
            ...prev,
            [combo.id]: {
              clips: [...prevClips, clip],
              selectedId: clip.id,
              generating: false,
              queued: false,
            },
          }
        })
        if (idx === targets.length - 1) {
          toast.success(`已完成 ${targets.length} 条组合的逆向批量视频生成`)
        }
      }, (wave + 1) * GEN_DELAY_MS)
      timersRef.current.push(finishTid)
    })
  }

  /* ---------- 勾选与分页 ---------- */
  const pages = Math.max(1, Math.ceil(combos.length / PER_PAGE))
  const pagedCombos = combos.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const allChecked = selIds.size > 0 && selIds.size === Math.min(combos.length, MAX_BATCH_COMBOS)

  const toggleRow = (id: string) => {
    if (!selIds.has(id) && selIds.size >= MAX_BATCH_COMBOS) {
      toast.warning(`单次最多选择 ${MAX_BATCH_COMBOS} 条组合`)
      return
    }
    setSelIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selIds.size > 0) {
      setSelIds(new Set())
    } else {
      setSelIds(new Set(combos.slice(0, MAX_BATCH_COMBOS).map((c) => c.id)))
    }
  }

  const anyGenerating = Object.values(genMap).some((g) => g.generating || g.queued)
  const batchTotalCost = selIds.size * unitCost

  const makeActForCombo = (combo: RBCombo, idx: number): Act => ({
    ...initBundle.baseAct,
    id: combo.id,
    no: idx + 1,
    name: comboTitleOf(combo),
    end: totalDuration,
    start: 0,
  })

  const makeClipOps = (combo: RBCombo, idx: number): ClipOps => {
    const st = genMap[combo.id]
    const findClip = (cid: string) => st?.clips.find((c) => c.id === cid)
    const labelPrefix = `组合 #${String(idx + 1).padStart(2, '0')}`
    return {
      select: (cid) =>
        setGenMap((prev) => ({
          ...prev,
          [combo.id]: { ...(prev[combo.id] ?? { clips: [], generating: false }), selectedId: cid },
        })),
      preview: (cid) => {
        const c = findClip(cid)
        if (!c) return
        setPreviewClip({
          title: `${labelPrefix} · ${c.label}`,
          src: c.src,
          cover: c.cover,
          clip: c,
          meta: [
            ['生成时间', fmtStamp(c.createdAt)],
            ['视频模型', c.model],
            ['输出分辨率', c.res],
            ['片段时长', `${c.duration}s`],
            ['脚本版本', `V${c.scriptVer}`],
          ],
        })
      },
      download: (cid) => {
        const c = findClip(cid)
        if (!c?.src) {
          toast.warning('暂无可下载视频文件')
          return
        }
        download(c.src, `${labelPrefix}_${c.label}`)
      },
      save: (cid) => {
        const c = findClip(cid)
        if (!c) return
        const dim = RES_DIMENSIONS[c.res] ?? RES_DIMENSIONS['720P']
        setSavingClip({
          kind: 'video',
          file: c.src,
          src: c.cover,
          ...dim,
          duration: c.duration,
          format: 'MP4',
          name: `${data.video.name} · ${labelPrefix} ${c.label}`,
          desc: c.voiceSnap,
          meta: [
            ['分辨率', c.res],
            ['时长', `${c.duration}s`],
            ['模型', c.model],
          ],
        })
      },
      remove: (cid) => {
        setGenMap((prev) => {
          const cur = prev[combo.id]
          if (!cur) return prev
          const remaining = cur.clips.filter((c) => c.id !== cid)
          return {
            ...prev,
            [combo.id]: {
              ...cur,
              clips: remaining,
              selectedId: cur.selectedId === cid ? (remaining[remaining.length - 1]?.id ?? '') : cur.selectedId,
            },
          }
        })
        toast.success('已删除该生成视频')
      },
    }
  }

  const currentPickingEl = pickingEl ? (elements.find((e) => e.id === pickingEl.id) ?? pickingEl) : null

  return (
    <div
      hidden={step !== STEP.workshop}
      className="relative flex flex-col"
      style={{ minHeight: 'calc(var(--app-vh) - 110px)', paddingBottom: FLOAT_SPACE }}
    >
      <div className="space-y-4">
        {/* ================= 模块 1：全局元素（多选素材绑定，参考图 4 上部与逆向工坊） ================= */}
        <section aria-label="全局元素" className="rounded-lg bg-surface p-5 shadow-[var(--shadow-card)]">
          <header className={elsFolded ? '' : 'mb-4'}>
            <SectionTitle icon={Repeat} title="全局元素">
              <span className="-my-1.5 ml-0.5">
                <IconBtn icon={Grid3x3} label="查看分镜拆解表" onClick={() => setTableOpen(true)} />
              </span>
              <span className="text-[12px] text-fg-3">为各元素绑定多个素材，系统将自动组合批量生成不同版本</span>
              <Btn
                v="ghost"
                s="sm"
                aria-expanded={!elsFolded}
                onClick={() => setElsFolded((f) => !f)}
                className="ml-auto shrink-0 text-fg-3! hover:text-fg!"
              >
                {elsFolded ? '展开' : '折叠'}
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-200 ${elsFolded ? '' : 'rotate-180'}`}
                />
              </Btn>
            </SectionTitle>
          </header>

          {!elsFolded && (
            <AutoGrid min={230} max={4} gap={12}>
              {elements.map((el) => {
                const meta = RB_EL_META[el.type]
                const full = el.mats.length >= MAX_EL_MATS
                return (
                  <div
                    key={el.id}
                    className={`flex flex-col rounded-md p-3.5 transition-colors duration-200 ${
                      el.mats.length ? 'bg-accent-soft/65' : 'bg-surface-2'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-sm ${meta.tint}`}>
                        <WxElementLab size={20} />
                      </span>
                      <button
                        type="button"
                        onClick={() => setRenamingEl(el)}
                        title="点击重命名元素"
                        className={`group/rn flex min-w-0 flex-1 items-center gap-1 text-left text-[13px] font-semibold ${meta.text}`}
                      >
                        <span className="truncate">{el.name}</span>
                        <Pencil size={16} className="shrink-0 scale-75 text-fg-3 opacity-0 transition-opacity group-hover/rn:opacity-100" />
                      </button>
                      <Tag tone={meta.tone}>{meta.name}</Tag>
                    </div>

                    <div className="mt-2.5 text-[11px] text-fg-3">
                      {el.mats.length > 0 ? (
                        <>
                          已选 <span className="num font-semibold text-fg-2">{el.mats.length}</span>/{MAX_EL_MATS}{' '}
                          个素材，将分别生成不同版本
                        </>
                      ) : (
                        '暂未绑定素材，生成时保留原视频该元素'
                      )}
                    </div>

                    {el.mats.length > 0 && (
                      <ul className="mt-2 grid grid-cols-4 gap-1.5">
                        {el.mats.map((m) => (
                          <li
                            key={m.id}
                            className="group/m relative aspect-square overflow-hidden rounded-xs bg-surface"
                          >
                            <button
                              type="button"
                              onClick={() => setPreviewAsset(m.asset)}
                              title={m.asset.name}
                              className="block size-full cursor-zoom-in"
                            >
                              {m.asset.src ? (
                                <img
                                  src={m.asset.src}
                                  alt={m.asset.name}
                                  draggable={false}
                                  className="size-full object-cover transition-transform duration-200 group-hover/m:scale-105"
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
                              onClick={() => handleRemoveMat(el.id, m.id)}
                              className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-[var(--glass)] text-fg opacity-0 transition-opacity group-hover/m:opacity-100 hover:bg-danger hover:text-white"
                            >
                              <X size={16} className="scale-65" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto pt-3">
                      <Btn
                        v="secondary"
                        s="sm"
                        disabled={full}
                        onClick={() => setPickingEl(el)}
                        className="w-full justify-center"
                      >
                        <Repeat size={16} />
                        绑定素材
                      </Btn>
                    </div>
                  </div>
                )
              })}
            </AutoGrid>
          )}
        </section>

        {/* ================= 模块 2：组合生成（对应图 4 下部 + 展开式视频生成 + 查看单段脚本） ================= */}
        <section aria-label="组合生成" className="overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-card)]">
          <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <SectionTitle icon={Shuffle} title="组合生成">
              <span className="group/tip relative inline-flex">
                <button
                  type="button"
                  aria-label="组合生成说明"
                  className="grid size-5 place-items-center rounded-full text-fg-3 transition-colors hover:text-fg"
                >
                  <Info size={16} className="scale-90" />
                </button>
                <span
                  role="tooltip"
                  className="pointer-events-none invisible absolute top-full left-0 z-20 mt-1.5 w-[320px] rounded-md bg-surface-3 px-3 py-2 text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-[var(--shadow-4)] transition-opacity group-hover/tip:visible group-hover/tip:opacity-100"
                >
                  已绑定的全局元素自动交叉组合；你也可以点击「查看脚本」统一编辑片段分镜脚本，编辑后所有新生成的视频都按最新脚本逻辑执行。
                </span>
              </span>
            </SectionTitle>

            <div className="flex flex-wrap items-center gap-2">
              <Btn
                v="ghost"
                s="sm"
                onClick={() => setScriptModal({ combo: null, no: 0 })}
              >
                <ScrollText size={16} />
                编辑公共脚本
                {scriptVer > 1 && <Tag tone="accent">已修改</Tag>}
              </Btn>
              <StatBadge icon={Grid3x3}>已配置 {combos.length} 组合</StatBadge>
              <StatBadge icon={CheckCircle2}>
                已选 {selIds.size}/{combos.length}
              </StatBadge>
            </div>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${thCls} w-12`}>
                    <Box on={allChecked} half={selIds.size > 0 && !allChecked} onClick={toggleAll} />
                  </th>
                  <th className={`${thCls} w-16`}>序号</th>
                  {activeCols.length > 0 ? (
                    activeCols.map((el) => (
                      <th key={el.id} className={thCls}>
                        <span className="inline-flex items-center gap-1.5">
                          <span>{el.name}</span>
                          <Tag tone={RB_EL_META[el.type].tone}>{RB_EL_META[el.type].name}</Tag>
                        </span>
                      </th>
                    ))
                  ) : (
                    <th className={thCls}>元素配置</th>
                  )}
                  <th className={`${thCls} w-24`}>消耗</th>
                  <th className={`${thCls} w-28`}>生成状态</th>
                  <th className={`${thCls} w-52`}>操作</th>
                </tr>
              </thead>
              <tbody>
                {pagedCombos.map((combo, localIdx) => {
                  const globalIdx = (page - 1) * PER_PAGE + localIdx
                  const checked = selIds.has(combo.id)
                  const expanded = expandedId === combo.id
                  const st = genMap[combo.id]
                  const chosenClip = st?.clips.find((c) => c.id === st.selectedId) ?? st?.clips[st.clips.length - 1]
                  const scriptOutdated = !!chosenClip && chosenClip.scriptVer < scriptVer
                  const colSpan = 5 + Math.max(1, activeCols.length)

                  return (
                    <Fragment key={combo.id}>
                      <tr
                        onClick={() => toggleRow(combo.id)}
                        aria-selected={checked}
                        className={`cursor-pointer ${checked ? 'bg-accent-soft/30' : 'hover:bg-surface-2'}`}
                      >
                        <td className={tdCls} onClick={(e) => e.stopPropagation()}>
                          <Box on={checked} onClick={() => toggleRow(combo.id)} />
                        </td>
                        <td className={`${tdCls} num font-medium text-fg-2`}>
                          {String(globalIdx + 1).padStart(2, '0')}
                        </td>

                        {activeCols.length > 0 ? (
                          activeCols.map((el) => {
                            const pick = combo.picks.find((p) => p.elId === el.id)
                            return (
                              <td key={el.id} className={tdCls}>
                                {pick && (
                                  <span className="flex min-w-0 items-center gap-2.5">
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
                                    <span className="max-w-[160px] truncate font-medium text-fg" title={pick.mat.asset.name}>
                                      {pick.mat.asset.name}
                                    </span>
                                  </span>
                                )}
                              </td>
                            )
                          })
                        ) : (
                          <td className={`${tdCls} text-fg-3`}>保留原视频默认元素（可在上方绑定替换素材）</td>
                        )}

                        <td className={`${tdCls} num text-fg-2`}>
                          <span className="inline-flex items-center gap-1">
                            <WxBean size={16} />
                            <span>{unitCost}</span>
                          </span>
                        </td>

                        <td className={tdCls}>
                          {st?.generating ? (
                            <span className="inline-flex items-center gap-1.5 text-[12px] text-accent">
                              <Loader2 size={16} className="animate-spin" />
                              生成中
                            </span>
                          ) : st?.queued ? (
                            <Tag tone="neutral">排队中</Tag>
                          ) : st?.clips.length ? (
                            <div className="flex flex-wrap items-center gap-1">
                              <Tag tone="success">已生成 {st.clips.length}</Tag>
                              {scriptOutdated && <Tag tone="warning">脚本已改</Tag>}
                            </div>
                          ) : (
                            <span className="text-[12px] text-fg-3">待生成</span>
                          )}
                        </td>

                        <td className={tdCls} onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedId(expanded ? null : combo.id)}
                              className={`inline-flex h-8 items-center gap-1.5 rounded-xs px-3 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                                expanded
                                  ? 'bg-accent-soft text-accent'
                                  : 'bg-surface-2 text-fg hover:bg-surface-3'
                              }`}
                            >
                              <span>视频生成</span>
                              <ChevronDown
                                size={16}
                                className={`scale-90 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                              />
                            </button>

                            <Btn
                              v="secondary"
                              s="sm"
                              onClick={() => setScriptModal({ combo, no: globalIdx + 1 })}
                            >
                              查看脚本
                            </Btn>
                          </div>
                        </td>
                      </tr>

                      {/* 展开抽屉：该组合的「视频生成」多版本卡片区（直接复用拓影 ClipList） */}
                      {expanded && (
                        <tr className="bg-surface-2/35">
                          <td colSpan={colSpan} className="border-b border-line px-6 py-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[13px] font-semibold text-fg">视频生成</span>
                                <span className="text-[12px] text-fg-3">
                                  点击左侧按钮按当前脚本（V{scriptVer}）生成；生成多版时悬浮卡片点亮爱心即可选为合成成片
                                </span>
                              </div>
                              {scriptOutdated && (
                                <span className="text-[12px] text-warning">
                                  脚本已更新，重新生成后将应用新脚本内容
                                </span>
                              )}
                            </div>

                            <ClipList
                              act={{
                                ...makeActForCombo(combo, globalIdx),
                                // 让 ClipList 内的按钮消耗胶囊与当前模型分辨率单价同步（genCost 按时长 × 6，此处换算等效秒数匹配显示）
                                start: 0,
                                end: Math.max(2, Math.round(unitCost / 6)),
                              }}
                              state={{
                                clips: st?.clips ?? [],
                                selected: st?.selectedId ?? '',
                                generating: !!st?.generating,
                              }}
                              orig={false}
                              genLabel="生成视频"
                              onGenerate={() => triggerSingleGenerate(combo, globalIdx)}
                              ops={makeClipOps(combo, globalIdx)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <footer className="flex h-14 items-center gap-4 border-t border-line px-4">
              <Pager className="flex-1" total={combos.length} cur={page} pages={pages} onGo={setPage} />
            </footer>
          )}
        </section>
      </div>

      {/* 底部悬浮操作栏（对应图 4 底部悬浮条：支持批量生成选中组合 + 选择就绪视频进入剪辑合成） */}
      <BatchStepBar
        hint={
          readySnaps.length > 0 ? (
            <>
              已选 <span className="num font-semibold text-fg">{selIds.size}</span> 条组合 · 已就绪{' '}
              <span className="num font-semibold text-accent">{readySnaps.length}</span> 条视频可进入剪辑合成
            </>
          ) : (
            <>
              已选 <span className="num font-semibold text-fg">{selIds.size}</span> 条组合，请先批量生成或展开单行生成视频后再进入剪辑合成
            </>
          )
        }
        onPrev={() => onGo(STEP.select)}
        confirmBtn={
          <CreditBtn
            v="primary"
            s="md"
            label={anyGenerating ? '批量生成中...' : `确认生成 ${selIds.size} 条`}
            cost={batchTotalCost}
            disabled={selIds.size === 0 || anyGenerating}
            onClick={() => setConfirmBatch(true)}
          />
        }
        nextDisabled={readySnaps.length === 0}
        onNext={() => onGo(STEP.editor)}
        extra={
          <ModelTip open={tip.open} onClose={tip.close}>
            <OutputSettings value={output} onChange={onOutput} />
          </ModelTip>
        }
      />

      {/* 素材库多选绑定弹窗 */}
      <LibraryPickerModal
        open={!!currentPickingEl}
        onClose={() => setPickingEl(null)}
        root={currentPickingEl ? ROOT_BY_TYPE[currentPickingEl.type] : 'material'}
        max={currentPickingEl ? Math.max(1, MAX_EL_MATS - currentPickingEl.mats.length) : MAX_EL_MATS}
        title={currentPickingEl ? `为「${currentPickingEl.name}」绑定素材` : '绑定素材'}
        onPick={(list) => currentPickingEl && handlePickMats(currentPickingEl, list)}
      />

      {/* 元素重命名弹窗 */}
      <RenameElementModal
        el={renamingEl}
        taken={(n) => elements.some((x) => x.id !== renamingEl?.id && x.name === n)}
        onClose={() => setRenamingEl(null)}
        onSave={(nextName) => renamingEl && handleRenameEl(renamingEl, nextName)}
      />

      {/* 查看 / 编辑唯一一段脚本弹窗 */}
      <ComboScriptModal
        open={!!scriptModal}
        combo={scriptModal?.combo ?? null}
        comboNo={scriptModal?.no ?? 0}
        script={script}
        initialScript={initBundle.script}
        onClose={() => setScriptModal(null)}
        onSave={handleSaveScript}
      />

      {/* 单片段分镜拆解表弹窗 */}
      <SingleShotTableModal
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        script={script}
        elements={elements}
      />

      {/* 批量生成确认弹窗（复用批量复刻 GenConfirmModal） */}
      <GenConfirmModal
        open={confirmBatch}
        onClose={() => setConfirmBatch(false)}
        title={`确认按当前脚本生成 ${selIds.size} 条视频？`}
        model={modelOf(output.model)}
        res={output.res}
        stats={[
          { label: '生成数量', parts: [[selIds.size, '条']] },
          { label: '脚本分镜', parts: [[script.length, '镜']] },
          { label: '单条消耗', parts: [[unitCost, '影豆']] },
          { label: '预计耗时', prefix: '约', parts: etaOf(selIds.size, totalDuration, output) },
        ]}
        cost={batchTotalCost}
        onConfirm={triggerBatchGenerate}
      />

      <PreviewModal a={previewAsset} onClose={() => setPreviewAsset(null)} />
      <ClipPreviewModal target={previewClip} onClose={() => setPreviewClip(null)} />
      <SaveToLibraryModal item={savingClip} onClose={() => setSavingClip(null)} />
    </div>
  )
}

function StatBadge({ icon: I, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="num inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-surface-2 px-2.5 text-[12px] text-fg-3">
      <I size={16} className="shrink-0 scale-90" />
      {children}
    </span>
  )
}

/** 批量生成步骤悬浮操作栏：保持与全站 FloatBar 同款外观及收起同步，按钮顺序为 [← 上一步] → [确认生成（紫色主按钮）] → [下一步 →] */
function BatchStepBar({
  hint,
  onPrev,
  confirmBtn,
  nextDisabled,
  onNext,
  extra,
}: {
  hint: ReactNode
  onPrev: () => void
  confirmBtn: ReactNode
  nextDisabled: boolean
  onNext: () => void
  extra?: ReactNode
}) {
  const [collapsed, setCollapsed] = useStepDock()
  const step = STEP.workshop
  const total = RB_STEPS.length

  if (collapsed) {
    const r = 25
    const c = 2 * Math.PI * r
    return (
      <div className="anim-fade-up fixed right-6 bottom-6 z-40 rounded-full shadow-[var(--shadow-4)] transition-transform duration-200 ease-[var(--ease-ui8)] hover:scale-105 active:scale-95">
        <div className="spin-border rounded-full! p-[2px]!">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label={`展开操作栏（第 ${step + 1} / ${total} 步）`}
            title="展开操作栏"
            className="relative grid size-14 place-items-center rounded-full bg-surface-3 outline-none"
          >
            <svg viewBox="0 0 56 56" className="absolute inset-0 size-full -rotate-90 opacity-40" aria-hidden>
              <circle cx={28} cy={28} r={r} fill="none" stroke="var(--line-2)" strokeWidth={3} />
              <circle
                cx={28}
                cy={28}
                r={r}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - (step + 1) / total)}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <span className="num relative text-[14px] font-bold text-fg">
              {step + 1}
              <span className="text-fg-3">/{total}</span>
            </span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ew-floatbar anim-fade-up pointer-events-none sticky bottom-4 z-30 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-4 rounded-lg bg-surface-3 py-2 pr-2 pl-4 shadow-[var(--shadow-4)] ring-1 ring-line-2">
        <span className="flex items-center gap-3 text-[13px] whitespace-nowrap text-fg-2">
          <span>
            第 <span className="num font-bold text-fg">{step + 1}</span> / {total} 步
          </span>
          <span aria-hidden className="h-3.5 w-px bg-line-2" />
          <span>{hint}</span>
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label="上一步"
            title="上一步"
            className="grid size-9 place-items-center rounded-sm bg-surface-2 text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            <ArrowLeft size={16} />
          </button>
          {confirmBtn}
          <Btn v="primary" s="md" disabled={nextDisabled} onClick={onNext}>
            下一步
            <ArrowRight size={16} />
          </Btn>
          {extra}
        </div>

        <span className="flex items-center gap-2">
          <StepCollapse onClick={() => setCollapsed(true)} />
        </span>
      </div>
    </div>
  )
}
