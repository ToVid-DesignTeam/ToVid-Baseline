import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ActionBtn, Btn, ConfirmModal, TopBar, WxBean, WxHistory, WxVideo, toast } from '@/aurora-kit'
import { SaveToLibraryModal, type SaveTarget } from '@/components/SaveToLibrary'
import { addAssets } from '@/pages/assets/store'
import { MaterialPickerModal } from '@/components/MaterialPicker'
import type { Asset as LibAsset } from '@/pages/assets/store'
import { AssetPanel } from './AssetPanel'
import { Composing, composeCost } from './Compose'
import { EraseModal, type EraseOpts } from './EraseModal'
import { HistoryDrawer, renderName, type Render } from './HistoryDrawer'
import { Inspector } from './Inspector'
import { FloatBar, STEP } from '../Chrome'
import {
  CAT_TRACK,
  FANCY_TPL,
  MAX_TOTAL,
  SFX,
  SUB_TPL,
  TR_TPL,
  addAsset,
  addTransition,
  autoSubtitles,
  contentEnd,
  cutTo,
  end,
  findClip,
  fmtClock,
  fitInto,
  initialDoc,
  isText,
  junctions,
  parseRatio,
  patchClip,
  patchTr,
  removeSel,
  removeTrack,
  setSpeed,
  splitAt,
  stripAudio,
  uid,
  videoAssets,
  type ActSnap,
  type Asset,
  type AssetCat,
  type Clip,
  type Doc,
  type Drop,
  type Sel,
} from './model'
import { Preview } from './Stage'
import { Timeline, type AssetDrag, type View } from './Timeline'

type Lib = 'video' | 'audio' | 'image'
const ACCEPT: Record<Lib, string> = { video: 'video/*', audio: 'audio/*', image: 'image/*' }
/** 撤销历史上限 */
const HISTORY = 50
/** 同一 key 的连续修改（拖动、滑块、输入）在此间隔内合并为一步撤销 */
const MERGE_MS = 1500
/** 进入历史的快照不保留处理中状态，撤销后不会卡在「剥离中 / 擦除中」 */
const settle = (d: Doc): Doc => (d.tracks.some((t) => t.clips.some((c) => c.busy)) ? { ...d, tracks: d.tracks.map((t) => ({ ...t, clips: t.clips.map((c): Clip => (c.busy ? { ...c, busy: undefined } : c)) })) } : d)
export type SetDoc = (f: (d: Doc) => Doc, key?: string | false) => void

/**
 * 剪辑合成步骤（.ce-editor）：上半部分 素材管理 / 视频预览 / 参数设置，下半部分 功能按钮 + 轨道操作 / 时间轴。
 * acts 为元素工坊各片段的生成记录（实时同步到视频素材）；时间线在首次进入时以爱心版本初始化。
 * at / prev：本步骤序号与「上一步」目标（默认三步流程 STEP.editor / STEP.workshop；多步流程如自主创作传入自身序号）。
 */
/**
 * 独立模式（百宝箱 · 剪辑合成）：不显示底部悬浮操作栏，「历史 / 合成成片」放在页面顶栏右侧；
 * 合成成片先弹出命名 + 保存目录弹窗（复用保存至素材库），合成完成后成片存入所选目录；时间线从 seed 恢复并实时回传（按任务切换）。
 */
export type Standalone = {
  /** 顶栏左侧（面包屑） */
  top: ReactNode
  seed?: Doc
  onDoc?: (d: Doc) => void
  onHistory: () => void
  /** 默认成片名称 */
  name: string
  onStart?: (name: string) => void
  onComposed?: (r: { name: string; path: string; render: Render; doc: Doc }) => void
}
export default function Editor({ acts, ratio = '9:16', step, onGo, task = '元素工坊', at = STEP.editor, prev = STEP.workshop, standalone }: { acts: ActSnap[]; ratio?: string; step: number; onGo: (step: number) => void; /** 任务名称（成片命名） */ task?: string; at?: number; prev?: number; standalone?: Standalone }) {
  const { W, H } = parseRatio(ratio)
  const videos = useMemo(() => videoAssets(acts), [acts])
  const [extra, setExtra] = useState<Record<Lib, Asset[]>>({ video: [], audio: [], image: [] })
  const lists: Record<AssetCat, Asset[]> = { video: [...videos, ...extra.video], audio: extra.audio, image: extra.image, subtitle: SUB_TPL, fancy: FANCY_TPL, transition: TR_TPL, sfx: SFX }

  const [doc, setDocRaw] = useState<Doc>(() => standalone?.seed ?? initialDoc(videos, W, H))
  // 独立模式：时间线实时回传（切换任务时保留）
  const onDocRef = useRef(standalone?.onDoc)
  onDocRef.current = standalone?.onDoc
  useEffect(() => onDocRef.current?.(doc), [doc])
  // 拖放回调可能在旧闭包中触发，统一读取最新文档
  const docRef = useRef(doc)
  docRef.current = doc
  /* ---------- 撤销 / 重做历史：每次修改前的快照；key 相同的连续修改合并，key 为 false 不记录；新的修改清空重做栈 ---------- */
  const [past, setPast] = useState<Doc[]>([])
  const [future, setFuture] = useState<Doc[]>([])
  const lastKey = useRef<{ key: string; at: number } | null>(null)
  const setDoc = useCallback<SetDoc>((f, key) => {
    const d = docRef.current
    const n = f(d)
    if (n === d) return
    docRef.current = n
    setDocRaw(n)
    if (key === false) return
    const now = Date.now()
    const merge = !!key && lastKey.current?.key === key && now - lastKey.current.at < MERGE_MS
    lastKey.current = key ? { key, at: now } : null
    if (!merge) setPast((p) => [...p.slice(1 - HISTORY), settle(d)])
    setFuture([])
  }, [])
  /** 在撤销 / 重做栈之间移动一步：取出目标快照，当前文档压入另一侧 */
  const travel = (from: Doc[], setFrom: (l: Doc[]) => void, setTo: (f: (l: Doc[]) => Doc[]) => void) => {
    const target = from[from.length - 1]
    if (!target) return
    const cur = settle(docRef.current)
    setFrom(from.slice(0, -1))
    setTo((l) => [...l.slice(1 - HISTORY), cur])
    lastKey.current = null
    docRef.current = target
    setDocRaw(target)
  }
  const undo = () => travel(past, setPast, setFuture)
  const redo = () => travel(future, setFuture, setPast)
  const [sel, setSel] = useState<Sel>(null)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [cat, setCat] = useState<AssetCat>('video')
  const [collapsed, setCollapsed] = useState(false)
  const [subBusy, setSubBusy] = useState(false)
  const [composing, setComposing] = useState(false)
  const [erase, setErase] = useState<string | null>(null)
  const [picker, setPicker] = useState<Lib | null>(null)
  const [drag, setDrag] = useState<AssetDrag | null>(null)
  /** 单击视频素材：在预览区播放该素材，播放完恢复默认预览 */
  const [peek, setPeek] = useState<Asset | null>(null)
  const used = useMemo(() => new Set(doc.tracks.flatMap((x) => x.clips.map((c) => c.assetId))), [doc])
  const file = useRef<HTMLInputElement>(null)
  const uploadCat = useRef<Lib>('video')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))

  /* ---------- 时长与可视区间：总时长为内容的两倍（取整，最长 300 秒）；首次缩放到「内容 + 6 秒」 ---------- */
  const content = contentEnd(doc)
  const total = Math.min(MAX_TOTAL, Math.max(10, Math.ceil(content * 2)))
  const [view, setView] = useState<View>(() => ({ v0: 0, v1: Math.min(total, content + 6) }))
  useEffect(() => {
    setView((v) => {
      const sp = Math.min(v.v1 - v.v0, total)
      const v0 = Math.min(v.v0, total - sp)
      return v0 === v.v0 && sp === v.v1 - v.v0 ? v : { v0, v1: v0 + sp }
    })
  }, [total])

  /* ---------- 播放：播放头随时间前进，到片尾自动停止 ---------- */
  const contentRef = useRef(content)
  contentRef.current = content
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      let stop = false
      setT((x) => {
        const n = x + dt
        if (n >= contentRef.current) return (stop = true), contentRef.current
        return n
      })
      if (stop) setPlaying(false)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])
  const togglePlay = () => {
    setPeek(null)
    if (!playing && t >= content - 0.05) setT(0)
    setPlaying((p) => !p && content > 0)
  }
  const seek = (x: number) => setT(Math.max(0, Math.min(x, total)))
  useEffect(() => {
    if (step !== at) setPlaying(false)
  }, [step, at])
  // 播放时播放头离开可视区间则翻页跟随
  useEffect(() => {
    if (!playing) return
    setView((v) => {
      const sp = v.v1 - v.v0
      if (t >= v.v0 && t <= v.v1) return v
      const v0 = Math.max(0, Math.min(t - sp * 0.1, total - sp))
      return { v0, v1: v0 + sp }
    })
  }, [t, playing, total])

  /* ---------- 编辑操作 ---------- */
  const selClip = sel?.kind === 'clip' ? findClip(doc, sel.id) : null
  const split = () => sel?.kind === 'clip' && setDoc((d) => splitAt(d, sel.id, t))
  const cut = (side: 'l' | 'r') => sel?.kind === 'clip' && setDoc((d) => cutTo(d, sel.id, t, side))
  const del = () => {
    if (!sel) return
    setDoc((d) => removeSel(d, sel))
    setSel(null)
  }
  // 选中的片段被移除（如所在轨道被清空）时清除选中
  useEffect(() => {
    if (sel?.kind === 'clip' && !findClip(doc, sel.id)) setSel(null)
    if (sel?.kind === 'tr' && !doc.transitions.some((x) => x.id === sel.id)) setSel(null)
  }, [doc, sel])

  const strip = (id: string) => {
    setDoc((d) => patchClip(d, id, { busy: 'strip' }), false)
    later(1200, () => {
      setDoc((d) => stripAudio(d, id))
      toast.success('已剥离音轨，音视频保持绑定')
    })
  }
  const startErase = (id: string, o: EraseOpts) => {
    setErase(null)
    setDoc((d) => patchClip(d, id, { busy: 'erase' }), false)
    later(o.mode === 'deep' ? 4200 : 2600, () => {
      setDoc((d) => patchClip(d, id, { busy: undefined, erased: true }))
      toast.success(`${o.mode === 'deep' ? '深度' : '普通'}去除完成，已擦除字幕`)
    })
  }

  /** 智能生成字幕：为当前视频轨（选中片段所在视频轨，否则第一条）整体识别语音 */
  const autoSub = () => {
    const track = selClip?.track.type === 'video' ? selClip.track : doc.tracks.find((x) => x.type === 'video')
    if (!track?.clips.length) return toast.warning('视频轨上还没有视频片段')
    setSubBusy(true)
    const voice = new Map(acts.map((a) => [a.no, a]))
    later(1800, () => {
      setDoc((d) =>
        autoSubtitles(
          d,
          track.id,
          (c) => {
            const a = c.actNo ? voice.get(c.actNo) : undefined
            return a?.clips.find((g) => g.id === c.ref)?.voiceSnap ?? a?.voice ?? ''
          },
          W,
          H,
        ),
      )
      setSubBusy(false)
      toast.success('已生成字幕轨')
    })
  }

  /* ---------- 添加素材：拖入 / 双击 ---------- */
  const durOf = (a: Asset) => (a.cat === 'video' ? (a.duration ?? 5) : a.cat === 'image' || isText(a.cat) ? 3 : (a.duration ?? 3))
  const drop = (a: Asset, target: { drop: Drop } | { j: { track: string; a: string; b: string; at: number } }) => {
    if ('j' in target) {
      const r = addTransition(docRef.current, target.j, a.tr!)
      setDoc(() => r.doc)
      setSel({ kind: 'tr', id: r.id })
      return
    }
    const r = addAsset(docRef.current, a, target.drop, W, H)
    setDoc(() => r.doc)
    setSel({ kind: 'clip', id: r.id })
  }
  /** 双击：视频接到视频轨末尾；其他素材放在播放头处（放不下则新建轨道）；转场放到离播放头最近的交接处 */
  const addDefault = (a: Asset) => {
    if (a.cat === 'transition') {
      const js = junctions(doc)
      if (!js.length) return toast.warning('转场需放在两段连续视频的交接处')
      return drop(a, { j: js.reduce((b, j) => (Math.abs(j.at - t) < Math.abs(b.at - t) ? j : b)) })
    }
    const type = CAT_TRACK[a.cat]!
    const tr = doc.tracks.find((x) => x.type === type && !x.locked)
    const d = durOf(a)
    if (tr) {
      const s = type === 'video' ? Math.max(0, ...tr.clips.map(end)) : fitInto(tr, t, d, 0)
      if (s !== null) return drop(a, { drop: { kind: 'into', track: tr.id, start: s } })
    }
    const firstVideo = doc.tracks.findIndex((x) => x.type === 'video')
    const index = isText(type) ? 0 : type === 'audio' ? doc.tracks.length : Math.max(0, firstVideo)
    drop(a, { drop: { kind: 'new', index: tr ? doc.tracks.indexOf(tr) : index, start: type === 'video' ? 0 : t } })
  }

  // 拖拽素材：跟随指针的缩略预览；松手时由时间轴判定落点
  useEffect(() => {
    if (!drag) return
    const mv = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY })
    const up = () => setTimeout(() => setDrag(null))
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
    }
  }, [!!drag])

  /* ---------- 本地上传 / 素材库 ---------- */
  const onFiles = (files: FileList | null) => {
    const c = uploadCat.current
    const list = Array.from(files ?? [])
    const added: Asset[] = list.map((f) => {
      const url = URL.createObjectURL(f)
      const a: Asset = { id: uid('a'), cat: c, name: f.name.replace(/\.[^.]+$/, ''), src: url, cover: c === 'image' ? url : undefined, hasAudio: c === 'video' }
      // 读取时长 / 尺寸
      if (c === 'image') {
        const img = new Image()
        img.onload = () => patchExtra(c, a.id, { w: img.naturalWidth, h: img.naturalHeight })
        img.src = url
      } else {
        const m = document.createElement(c === 'video' ? 'video' : 'audio')
        m.preload = 'metadata'
        m.onloadedmetadata = () => patchExtra(c, a.id, { duration: Math.round(m.duration * 10) / 10 || 5, ...(m instanceof HTMLVideoElement ? { w: m.videoWidth, h: m.videoHeight } : {}) })
        m.src = url
      }
      return { ...a, duration: c === 'image' ? undefined : 5 }
    })
    if (added.length) {
      setExtra((x) => ({ ...x, [c]: [...x[c], ...added] }))
      toast.success(`已添加 ${added.length} 个素材`)
    }
  }
  const patchExtra = (c: Lib, id: string, p: Partial<Asset>) => setExtra((x) => ({ ...x, [c]: x[c].map((a) => (a.id === id ? { ...a, ...p } : a)) }))
  const fromLibrary = (list: LibAsset[]) => {
    const c = picker!
    const added = list.map<Asset>((l) => ({ id: uid('a'), cat: c, name: l.name, cover: l.src, src: l.file ?? l.src, duration: c === 'image' ? undefined : (l.duration ?? 5), w: l.w, h: l.h, hasAudio: c === 'video' }))
    setExtra((x) => ({ ...x, [c]: [...x[c], ...added] }))
    setPicker(null)
    if (added.length) toast.success(`已从素材库添加 ${added.length} 个素材`)
  }

  /* ---------- 快捷键：空格播放 / 暂停，Delete 删除选中，Ctrl / ⌘ + Z 撤销，Ctrl / ⌘ + Shift + Z 或 Ctrl + Y 重做 ---------- */
  const keys = useRef({ togglePlay, del, undo, redo, composing })
  keys.current = { togglePlay, del, undo, redo, composing }
  useEffect(() => {
    if (step !== at) return
    const on = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement
      // 合成中锁定时间线，快捷键不生效
      if (keys.current.composing || tg.closest('input, textarea, [contenteditable="true"]') || document.querySelector('[role="dialog"]')) return
      if (e.code === 'Space') (e.preventDefault(), keys.current.togglePlay())
      if (e.key === 'Delete' || e.key === 'Backspace') keys.current.del()
      const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && k === 'z') (e.preventDefault(), e.shiftKey ? keys.current.redo() : keys.current.undo())
      if (e.ctrlKey && !e.metaKey && k === 'y') (e.preventDefault(), keys.current.redo())
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [step, at])

  /** 合成成片：先二次确认，确认后按当前时间线导出（演示：模拟合成耗时），期间锁定编辑区；结果记入本任务的历史成片 */
  const [renders, setRenders] = useState<Render[]>([])
  const renderNo = useRef(0)
  const [history, setHistory] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const job = useRef<Omit<Render, 'id' | 'no' | 'createdAt'> | null>(null)
  const askCompose = () => {
    if (content <= 0) return toast.warning('时间轴上还没有内容，请先添加素材')
    setPlaying(false)
    if (standalone) return setNaming(true)
    setConfirm(true)
  }
  /** 独立模式：命名 + 保存目录 */
  const [naming, setNaming] = useState(false)
  const target = useRef<SaveTarget | null>(null)
  const compose = () => {
    // 以发起合成时的时间线为准：封面 / 预览取最早出现的视频片段
    const vids = doc.tracks.filter((x) => x.type === 'video').flatMap((x) => x.clips)
    const first = [...vids].sort((a, b) => a.start - b.start)[0]
    job.current = { duration: content, w: W, h: H, cover: first?.cover, src: first?.src, clips: vids.length }
    setPlaying(false)
    setPeek(null)
    setComposing(true)
  }
  const composed = () => {
    setComposing(false)
    if (!job.current) return
    const r: Render = { id: uid('r'), no: ++renderNo.current, createdAt: Date.now(), ...job.current }
    job.current = null
    setRenders((list) => [r, ...list])
    const t = target.current
    if (standalone && t) {
      target.current = null
      addAssets([{ kind: 'video', root: 'material', parent: t.parent, name: t.name, desc: t.desc, file: r.src, src: r.cover, w: r.w, h: r.h, duration: r.duration, format: 'MP4' }])
      standalone.onComposed?.({ name: t.name, path: t.path, render: r, doc: docRef.current })
      return toast.success(`「${t.name}」合成完成，已保存至「${t.path}」`)
    }
    toast.success(`${renderName(r)} 合成完成，时长 ${fmtClock(r.duration)}，可在「历史成片」中查看`)
  }

  const eraseClip = erase ? (findClip(doc, erase)?.clip ?? null) : null
  const ghost = drag?.asset

  const naming_item = naming ? (() => {
    const vids = doc.tracks.filter((x) => x.type === 'video').flatMap((x) => x.clips)
    const first = [...vids].sort((a, b) => a.start - b.start)[0]
    return { kind: 'video' as const, name: standalone?.name ?? task, src: first?.cover, file: first?.src, w: W, h: H, duration: content, format: 'MP4', meta: [['分辨率', `${W} × ${H}`], ['时长', fmtClock(content)]] as [string, ReactNode][] }
  })() : null

  return (
    <>
    {standalone && (
      <TopBar
        left={standalone.top}
        right={
          <div className="flex items-center gap-2">
            <ActionBtn icon={<WxHistory size={16} />} onClick={standalone.onHistory}>
              历史
            </ActionBtn>
            <ActionBtn primary="accent" icon={<WxVideo size={16} />} onClick={composing ? () => {} : askCompose} active={composing}>
              {composing ? '合成中…' : '合成成片'}
            </ActionBtn>
          </div>
        }
      />
    )}
    <div hidden={step !== at} className="ce-editor relative flex flex-col gap-3 pb-4" style={{ height: 'calc(var(--app-vh) - 86px)' }}>
      {/* 编辑区：合成中整体降至 40% 并禁止交互 */}
      <div aria-busy={composing} aria-hidden={composing || undefined} className={`flex min-h-0 flex-1 flex-col gap-3 transition-opacity duration-300 ${composing ? 'pointer-events-none opacity-40 select-none' : ''}`}>
      <div className="flex min-h-0 flex-1 gap-3">
        <AssetPanel
          cat={cat}
          onCat={setCat}
          lists={lists}
          collapsed={collapsed}
          onCollapse={setCollapsed}
          onLocal={(c) => {
            uploadCat.current = c as Lib
            if (file.current) (file.current.accept = ACCEPT[c as Lib]), file.current.click()
          }}
          onLibrary={(c) => setPicker(c as Lib)}
          onAutoSub={autoSub}
          subBusy={subBusy}
          onDragStart={(asset, x, y) => (setPeek(null), setDrag({ asset, x, y }))}
          onAdd={addDefault}
          used={used}
          peek={peek?.id}
          onPeek={(a) => (setPlaying(false), setPeek(a))}
        />
        <Preview
          doc={doc}
          sel={sel}
          t={t}
          total={content}
          playing={playing}
          muted={muted}
          W={W}
          H={H}
          onSelect={(s) => (s && setPeek(null), setSel(s))}
          peek={peek}
          onPeekEnd={() => setPeek(null)}
          onTf={(id, tf) => setDoc((d) => patchClip(d, id, { tf }))}
          onPlay={togglePlay}
          onSeek={(x) => (setPlaying(false), setPeek(null), seek(x))}
          onMute={() => setMuted((m) => !m)}
        />
        <Inspector
          doc={doc}
          sel={sel}
          onClip={(id, p) => setDoc((d) => patchClip(d, id, p), `clip:${id}:${Object.keys(p).join()}`)}
          onSpeed={(id, v) => setDoc((d) => setSpeed(d, id, v), `speed:${id}`)}
          onStrip={strip}
          onErase={setErase}
          onTr={(id, p) => setDoc((d) => patchTr(d, id, p), `tr:${id}:${Object.keys(p).join()}`)}
        />
      </div>
      <Timeline
        doc={doc}
        setDoc={setDoc}
        sel={sel}
        onSelect={(s) => (s && setPeek(null), setSel(s))}
        t={t}
        onSeek={(x) => (setPeek(null), seek(x))}
        total={total}
        view={view}
        onView={setView}
        assetDrag={drag}
        onAssetDrop={drop}
        onUndo={past.length ? undo : undefined}
        onRedo={future.length ? redo : undefined}
        onSplit={split}
        onCut={cut}
        onDelete={del}
        onDeleteTrack={(id) => setDoc((d) => removeTrack(d, id))}
      />
      </div>

      {composing && <Composing onDone={composed} hidden={step !== at} />}

      {/* 底部悬浮操作栏：与其他步骤一致，主按钮为「合成成片」；悬浮在内容上层，不占据布局空间（独立模式改为顶栏按钮） */}
      {!standalone && <FloatBar
        overlay
        step={at}
        hint={
          <>
            成片时长 <span className="num text-fg">{fmtClock(content)}</span>，确认剪辑效果后合成成片
          </>
        }
        onPrev={() => onGo(prev)}
        onNext={askCompose}
        next={composing ? '合成中…' : '合成成片'}
        nextDisabled={composing}
        extra={
          <Btn v="outline" onClick={() => setHistory(true)} aria-label="历史成片" title="历史成片" className="w-10 px-0">
            <WxHistory size={16} />
          </Btn>
        }
      />}

      {/* 拖拽中的素材缩略 */}
      {ghost && drag && (
        <div className="pointer-events-none fixed z-50 w-16 -translate-x-2 -translate-y-2 overflow-hidden rounded-sm bg-surface-3 opacity-85 shadow-[var(--shadow-drag)]" style={{ left: drag.x, top: drag.y }}>
          {ghost.cover ? <img src={ghost.cover} alt="" className="aspect-square w-full object-cover" /> : <span className={`grid aspect-square place-items-center px-1 text-center text-[10px] text-fg-2 ${ghost.gradient ?? ''}`}>{ghost.sample ?? ghost.name}</span>}
        </div>
      )}

      <input ref={file} type="file" multiple hidden onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
      <MaterialPickerModal open={!!picker} onClose={() => setPicker(null)} onPick={fromLibrary} kind={picker ?? 'video'} multi max={20} title={`从素材库选择${picker === 'audio' ? '音频' : picker === 'image' ? '图片' : '视频'}`} />
      <EraseModal clip={eraseClip} ratio={W / H} onClose={() => setErase(null)} onStart={startErase} />
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} onConfirm={compose} tone="info" title="是否确认合成？" desc="请确认画面、字幕、音频均已校对无误。" cancel="取消" confirm="确认合成" cost={composeCost(content)} />
      <HistoryDrawer open={history} onClose={() => setHistory(false)} list={renders} composing={composing} task={task} />
      {standalone && (
        <SaveToLibraryModal item={naming_item} onClose={() => setNaming(false)} title="合成成片" ok="确认合成" onConfirm={(t) => ((target.current = t), standalone.onStart?.(t.name), compose())}>
          <span className="num inline-flex items-center gap-1 text-[12px] text-fg-3">
            预计消耗 <WxBean size={16} /> <span className="font-semibold text-fg-2">{composeCost(content)}</span>
          </span>
        </SaveToLibraryModal>
      )}
    </div>
    </>
  )
}
