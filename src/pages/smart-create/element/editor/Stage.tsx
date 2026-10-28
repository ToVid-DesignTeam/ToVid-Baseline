import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react'
import { Eye, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from '@/aurora-kit'
import { FONT_FAMILY, clamp, end, fmtClock, gainOf, isText, partnerOf, type Asset, type Clip, type Doc, type Sel, type SubStyle, type Track, type Transform } from './model'

/** 字幕样式 → 画面内文字样式（字幕是画面内容，按数据渲染） */
export function subCss(s: SubStyle): CSSProperties {
  const deco = [s.underline && 'underline', s.strike && 'line-through'].filter(Boolean).join(' ')
  const css: CSSProperties = {
    fontFamily: FONT_FAMILY[s.font],
    fontSize: s.size,
    color: s.color,
    fontWeight: s.bold ? 700 : 400,
    fontStyle: s.italic ? 'italic' : 'normal',
    textDecoration: deco || 'none',
    textAlign: s.align,
    letterSpacing: s.letter,
    lineHeight: s.line,
    whiteSpace: 'pre-wrap',
    textShadow: '0 2px 6px color-mix(in srgb, black 55%, transparent)',
  }
  if (s.effect === 'title') css.fontWeight = 900
  if (s.effect === 'stroke' || s.effect === 'bounce') Object.assign(css, { WebkitTextStroke: `${Math.max(2, s.size / 14)}px ${s.effect === 'bounce' ? 'white' : 'black'}`, paintOrder: 'stroke fill', textShadow: 'none' })
  if (s.effect === 'gradient') Object.assign(css, { backgroundImage: `linear-gradient(180deg, ${s.color}, orangered)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', textShadow: 'none' })
  if (s.effect === 'box') Object.assign(css, { background: 'color-mix(in srgb, black 60%, transparent)', padding: `${s.size * 0.15}px ${s.size * 0.35}px`, borderRadius: s.size * 0.18, textShadow: 'none' })
  return css
}

/**
 * 浏览器原生倍速范围（Chrome 为 0.0625–16，超出直接抛 NotSupportedError）。
 * 片段倍速可达 60X，超出部分由下方的漂移校正（currentTime 跳转）补齐。
 */
const RATE_MIN = 0.0625
const RATE_MAX = 16

/** 视频 / 音频与播放头同步：暂停时逐帧定位，播放时漂移超过 0.3s 才校正 */
function useMediaSync(ref: React.RefObject<HTMLMediaElement | null>, c: Clip, t: number, playing: boolean, volume: number) {
  const local = c.srcOffset + clamp(t - c.start, 0, c.duration) * c.speed
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const rate = clamp(c.speed, RATE_MIN, RATE_MAX)
    if (m.playbackRate !== rate) {
      try {
        m.playbackRate = rate
      } catch {
        // 个别浏览器范围更窄：退回原速，由漂移校正保证画面位置
        m.playbackRate = 1
      }
    }
    m.volume = clamp(volume, 0, 1)
    m.muted = volume <= 0
    if (playing) {
      if (Math.abs(m.currentTime - local) > 0.3) m.currentTime = local
      if (m.paused) m.play().catch(() => {})
    } else {
      if (!m.paused) m.pause()
      if (Math.abs(m.currentTime - local) > 0.04) m.currentTime = local
    }
  })
}

function StageVideo({ c, t, playing, volume }: { c: Clip; t: number; playing: boolean; volume: number }) {
  const ref = useRef<HTMLVideoElement>(null)
  useMediaSync(ref, c, t, playing, volume)
  return c.src ? <video ref={ref} src={c.src} poster={c.cover} playsInline preload="auto" className="size-full object-cover" /> : <img src={c.cover} alt="" draggable={false} className="size-full object-cover" />
}
function StageAudio({ c, t, playing, volume }: { c: Clip; t: number; playing: boolean; volume: number }) {
  const ref = useRef<HTMLAudioElement>(null)
  useMediaSync(ref, c, t, playing, volume)
  return <audio ref={ref} src={c.src} preload="auto" />
}

const boxOf = (tf: Transform, W: number, H: number): CSSProperties => {
  const w = (tf.w * tf.scale) / 100
  const h = (tf.h * tf.scale) / 100
  return { left: W / 2 + tf.x - w / 2, top: H / 2 + tf.y - h / 2, width: w, height: h, transform: `rotate(${tf.rotate}deg)` }
}
const subPos = (tf: Transform, W: number, H: number): CSSProperties => ({ left: W / 2 + tf.x, top: H / 2 + tf.y, transform: `translate(-50%, -50%) rotate(${tf.rotate}deg) scale(${tf.scale / 100})`, maxWidth: W * 0.9 })

const HANDLES: [number, number][] = [
  [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0],
]

type Props = {
  doc: Doc
  sel: Sel
  t: number
  total: number
  playing: boolean
  muted: boolean
  W: number
  H: number
  onSelect: (s: Sel) => void
  onTf: (id: string, tf: Transform) => void
  onPlay: () => void
  onSeek: (t: number) => void
  onMute: () => void
  /** 正在预览的素材（单击素材卡片） */
  peek?: Asset | null
  onPeekEnd: () => void
}

/**
 * 视频预览（.ce-preview）：画布按任务比例等比自适应（至少填满宽或高一边），仅画面区域为画面底色。
 * 优先显示选中的视频 / 图片片段，否则合成播放头处画面；字幕叠加。选中视频 / 图片出现 8 手柄缩放框，字幕出现调整框。
 */
export function Preview({ doc, sel, t, total, playing, muted, W, H, onSelect, onTf, onPlay, onSeek, onMute, peek, onPeekEnd }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = area.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const k = size.w && size.h ? Math.min(size.w / W, size.h / H) : 0

  // 图层：轨道列表靠上的在上层 → 逆序绘制
  const layers = [...doc.tracks].reverse().filter((tr) => !tr.hidden)
  const at = (c: Clip) => t >= c.start - 1e-6 && t < end(c)
  const selClip = sel?.kind === 'clip' ? doc.tracks.flatMap((tr) => tr.clips.map((c) => ({ c, tr }))).find((x) => x.c.id === sel.id) : undefined
  const visual = (k: string) => k === 'video' || k === 'image'
  const solo = selClip && visual(selClip.c.kind) && !selClip.tr.hidden && !at(selClip.c) ? selClip : undefined
  const items: { c: Clip; tr: Track }[] = solo ? [solo] : layers.flatMap((tr) => tr.clips.filter((c) => visual(tr.type) && at(c)).map((c) => ({ c, tr })))
  const subs = layers.filter((tr) => isText(tr.type)).flatMap((tr) => tr.clips.filter((c) => at(c) || (sel?.kind === 'clip' && sel.id === c.id)).map((c) => ({ c, tr })))
  const audios = playing ? layers.filter((tr) => tr.type === 'audio' && !tr.muted).flatMap((tr) => tr.clips.filter((c) => c.src && at(c))) : []
  const solot = solo ? solo.c.start : t

  /** 视频音量：绑定音轨承担声音时取音轨音量与静音状态 */
  const volumeOf = (c: Clip, tr: Track) => {
    if (muted || tr.muted) return 0
    const p = partnerOf(doc, c)
    if (p) return p.track.muted ? 0 : gainOf(c.volume) * gainOf(p.clip.volume)
    return c.hasAudio ? gainOf(c.volume) : 0
  }

  /* ---------- 拖动 / 缩放 ---------- */
  const drag = (e: RPointerEvent, c: Clip, mode: 'move' | [number, number], el?: HTMLElement | null) => {
    if (!c.tf || e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    onSelect({ kind: 'clip', id: c.id })
    const base = c.tf
    const x0 = e.clientX
    const y0 = e.clientY
    const s = base.scale / 100
    // 字幕按文字实际尺寸（画布像素）计算
    const hw = isText(c.kind) ? ((el?.offsetWidth ?? 100) * s) / 2 : (base.w * s) / 2
    const hh = isText(c.kind) ? ((el?.offsetHeight ?? 40) * s) / 2 : (base.h * s) / 2
    const th = (base.rotate * Math.PI) / 180
    const cos = Math.cos(th)
    const sin = Math.sin(th)
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / k
      const dy = (ev.clientY - y0) / k
      if (mode === 'move') return onTf(c.id, { ...base, x: Math.round(base.x + dx), y: Math.round(base.y + dy) })
      const [sx, sy] = mode
      // 指针位移换算到元素自身（旋转后）的坐标系
      const lx = dx * cos + dy * sin
      const ly = -dx * sin + dy * cos
      let cx = 0
      let cy = 0
      const next = { ...base }
      if (sx && sy) {
        const ux = 2 * sx * hw
        const uy = 2 * sy * hh
        const f = Math.max(0.05, ((ux + lx) * ux + (uy + ly) * uy) / (ux * ux + uy * uy))
        next.scale = Math.round(base.scale * f * 10) / 10
        cx = sx * hw * (f - 1)
        cy = sy * hh * (f - 1)
      } else if (sx) {
        const nw = Math.max(16, 2 * hw + sx * lx)
        next.w = Math.round(nw / s)
        cx = (sx * (nw - 2 * hw)) / 2
      } else {
        const nh = Math.max(16, 2 * hh + sy * ly)
        next.h = Math.round(nh / s)
        cy = (sy * (nh - 2 * hh)) / 2
      }
      next.x = Math.round(base.x + cx * cos - cy * sin)
      next.y = Math.round(base.y + cx * sin + cy * cos)
      onTf(c.id, next)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const editable = (tr: Track) => !tr.locked
  const subRef = useRef<HTMLDivElement>(null)

  const frame = selClip && !selClip.tr.locked && selClip.c.tf && (visual(selClip.c.kind) ? items.some((x) => x.c.id === selClip.c.id) : isText(selClip.c.kind) && subs.some((x) => x.c.id === selClip.c.id)) ? selClip.c : undefined
  const hs = 10 / (k || 1)
  const bw = 1.5 / (k || 1)

  return (
    <section aria-label="视频预览" className="ce-preview flex min-w-0 flex-1 flex-col rounded-lg bg-surface shadow-[var(--shadow-card)]">
      <div ref={area} className="relative m-4 mb-0 min-h-0 flex-1" onPointerDown={() => !peek && onSelect(null)}>
        {/* 素材预览：在画布内播放素材，播完恢复默认预览 */}
        {peek && k > 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xs bg-black" style={{ width: W * k, height: H * k }}>
            <video key={peek.id} src={peek.src} poster={peek.cover} autoPlay muted={muted} playsInline onEnded={onPeekEnd} onError={onPeekEnd} className="size-full object-contain" />
          </div>
        )}
        {peek && (
          <div className="anim-fade-down absolute top-0 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--glass)] py-1 pr-1 pl-3 text-[12px] whitespace-nowrap text-fg shadow-[var(--shadow-2)] backdrop-blur-md">
            <Eye size={16} className="text-accent" />
            正在预览 {peek.name}
            <button onClick={onPeekEnd} aria-label="结束预览" title="结束预览" className="grid size-6 place-items-center rounded-full text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg">
              <X size={16} />
            </button>
          </div>
        )}
        {!peek && k > 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: W * k, height: H * k }}>
            {/* 画面层：裁切在画布内 */}
            <div className="absolute inset-0 overflow-hidden rounded-xs bg-black">
              <div className="relative origin-top-left" style={{ width: W, height: H, transform: `scale(${k})` }}>
                {items.map(({ c, tr }) => (
                  <div key={c.id} className={`absolute ${editable(tr) ? 'cursor-move' : ''}`} style={{ ...boxOf(c.tf!, W, H), opacity: c.tf!.opacity / 100 }} onPointerDown={(e) => editable(tr) && drag(e, c, 'move')}>
                    {c.kind === 'video' ? <StageVideo key={c.src} c={c} t={solo ? solot : t} playing={playing && !solo} volume={volumeOf(c, tr)} /> : <img src={c.cover} alt="" draggable={false} className="size-full object-cover" />}
                    {c.erased && <span className="pointer-events-none absolute inset-x-[8%] top-[74%] h-[9%] rounded-xs bg-linear-to-b from-transparent via-black/20 to-transparent backdrop-blur-md" />}
                  </div>
                ))}
                {subs.map(({ c, tr }) => (
                  <div key={c.id} className={`absolute ${editable(tr) ? 'cursor-move' : ''}`} style={{ ...subPos(c.tf!, W, H), opacity: c.tf!.opacity / 100 }} onPointerDown={(e) => editable(tr) && drag(e, c, 'move', e.currentTarget as HTMLElement)}>
                    <div className={c.sub!.effect === 'bounce' && playing ? 'animate-bounce' : ''} style={subCss(c.sub!)}>
                      {c.text || ' '}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* 调整框层：不裁切，手柄按缩放反向放大保持屏幕尺寸 */}
            {frame && (
              <div className="pointer-events-none absolute inset-0">
                <div className="relative origin-top-left" style={{ width: W, height: H, transform: `scale(${k})` }}>
                  {isText(frame.kind) ? (
                    <div className="pointer-events-auto absolute cursor-move" style={subPos(frame.tf!, W, H)} onPointerDown={(e) => drag(e, frame, 'move', subRef.current)}>
                      <div ref={subRef} className="invisible" style={subCss(frame.sub!)}>
                        {frame.text || ' '}
                      </div>
                      <span className="absolute inset-0 border-accent" style={{ borderWidth: bw / (frame.tf!.scale / 100), borderStyle: 'solid' }} />
                      {HANDLES.filter(([x, y]) => x && y).map(([x, y]) => (
                        <Handle key={`${x}${y}`} x={x} y={y} size={hs / (frame.tf!.scale / 100)} onDown={(e) => drag(e, frame, [x, y], subRef.current)} />
                      ))}
                    </div>
                  ) : (
                    <div className="pointer-events-auto absolute cursor-move" style={boxOf(frame.tf!, W, H)} onPointerDown={(e) => drag(e, frame, 'move')}>
                      <span className="absolute inset-0 border-accent" style={{ borderWidth: bw, borderStyle: 'solid' }} />
                      {HANDLES.map(([x, y]) => (
                        <Handle key={`${x}${y}`} x={x} y={y} size={hs} onDown={(e) => drag(e, frame, [x, y])} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {audios.map((c) => (
          <StageAudio key={c.id} c={c} t={t} playing={playing} volume={muted ? 0 : gainOf(c.volume)} />
        ))}
      </div>
      <Transport t={t} total={total} playing={playing} muted={muted} onPlay={onPlay} onSeek={onSeek} onMute={onMute} />
    </section>
  )
}

const CURSOR: Record<string, string> = { '-1-1': 'nwse-resize', '11': 'nwse-resize', '1-1': 'nesw-resize', '-11': 'nesw-resize', '0-1': 'ns-resize', '01': 'ns-resize', '-10': 'ew-resize', '10': 'ew-resize' }
function Handle({ x, y, size, onDown }: { x: number; y: number; size: number; onDown: (e: RPointerEvent) => void }) {
  return (
    <span
      onPointerDown={onDown}
      className="absolute rounded-full bg-white shadow-[var(--shadow-2)] ring-accent"
      style={{ width: size, height: size, left: `${((x + 1) / 2) * 100}%`, top: `${((y + 1) / 2) * 100}%`, transform: 'translate(-50%, -50%)', cursor: CURSOR[`${x}${y}`], boxShadow: `0 0 0 ${size / 6}px var(--accent)` }}
    />
  )
}

/** 播放控制栏：转到开始 / 播放暂停 / 转到结束 · 静音 · 当前时间 / 总时长 */
function Transport({ t, total, playing, muted, onPlay, onSeek, onMute }: { t: number; total: number; playing: boolean; muted: boolean; onPlay: () => void; onSeek: (t: number) => void; onMute: () => void }) {
  const btn = 'grid size-8 place-items-center rounded-sm text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg'
  return (
    <div className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center px-4">
      <span className="num text-[13px] text-fg-3">
        <span className="text-fg">{fmtClock(t)}</span> / {fmtClock(total)}
      </span>
      <div className="flex items-center gap-2">
        <button className={btn} aria-label="转到开始" title="转到开始" onClick={() => onSeek(0)}>
          <SkipBack size={16} />
        </button>
        <button aria-label={playing ? '暂停' : '播放'} title={playing ? '暂停（空格）' : '播放（空格）'} onClick={onPlay} className="grid size-9 place-items-center rounded-full bg-accent text-white transition-transform hover:brightness-110 active:scale-95">
          {playing ? <Pause size={16} variant="solid" /> : <Play size={16} variant="solid" className="translate-x-px" />}
        </button>
        <button className={btn} aria-label="转到结束" title="转到结束" onClick={() => onSeek(total)}>
          <SkipForward size={16} />
        </button>
      </div>
      <div className="flex justify-end">
        <button className={`${btn} ${muted ? 'text-accent' : ''}`} aria-label={muted ? '取消静音' : '静音'} title={muted ? '取消静音' : '静音'} onClick={onMute}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
    </div>
  )
}
