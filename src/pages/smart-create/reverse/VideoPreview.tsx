import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Maximize, Pause, Play, Volume2, VolumeX } from '@/aurora-kit'
import type { VideoSource } from '../element/analyze'

/** 演示用示例视频：素材库 / 我的作品条目只有封面没有视频文件时，按视频 id 固定取一条播放 */
const SAMPLES = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
const srcOf = (v: VideoSource) => v.file ?? SAMPLES[[...v.id].reduce((n, c) => n + c.charCodeAt(0), 0) % SAMPLES.length]
const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0))
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

/**
 * 视频预览（.rw-preview，16:9 黑底，原比例完整显示）：
 * 暂停时悬浮显示中央播放按钮，点击画面播放 / 暂停；悬浮（或暂停在中途）时底部出现播放控制栏 ——
 * 播放 / 暂停、当前 / 总时长、可点击与拖动的进度条、静音、全屏。空格键在聚焦时切换播放。
 */
export function VideoPreview({ v }: { v: VideoSource }) {
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState(v.duration)
  const [muted, setMuted] = useState(false)
  const [scrub, setScrub] = useState(false)

  // 播放中逐帧同步进度（timeupdate 约 4Hz，进度条不够顺滑）
  useEffect(() => {
    const el = video.current
    if (!playing || !el) return
    let raf = 0
    const tick = () => (setT(el.currentTime), (raf = requestAnimationFrame(tick)))
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  const toggle = () => {
    const el = video.current
    if (!el) return
    if (el.paused) el.play().catch(() => {})
    else el.pause()
  }
  const seekTo = (e: RPointerEvent<HTMLDivElement>) => {
    const el = video.current
    if (!el || !d) return
    const r = e.currentTarget.getBoundingClientRect()
    el.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d
    setT(el.currentTime)
  }
  const pct = d ? Math.min(100, (t / d) * 100) : 0
  const started = t > 0 || playing
  const btn = 'grid size-8 shrink-0 place-items-center rounded-sm text-white/85 transition-colors hover:bg-white/15 hover:text-white'

  return (
    <div
      ref={box}
      tabIndex={0}
      aria-label={`视频预览：${v.name}`}
      onKeyDown={(e) => e.target === e.currentTarget && e.key === ' ' && (e.preventDefault(), toggle())}
      className="rw-preview group/v relative aspect-video max-h-[62vh] w-full overflow-hidden rounded-md bg-black outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <video
        ref={video}
        key={v.id}
        src={srcOf(v)}
        poster={v.thumb}
        muted={muted}
        playsInline
        preload="metadata"
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => (setPlaying(false), video.current && setT(video.current.currentTime))}
        onEnded={() => setPlaying(false)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setD(e.currentTarget.duration)}
        className="size-full cursor-pointer object-contain"
      />

      {/* 中央播放按钮：暂停时悬浮显示（尚未播放过时常显半透明提示） */}
      {!playing && (
        <button type="button" onClick={toggle} aria-label="播放" className={`absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/20 backdrop-blur-sm transition-[opacity,scale,background-color] duration-200 ease-[var(--ease-ui8)] hover:scale-105 hover:bg-accent group-hover/v:opacity-100 ${started ? 'opacity-0' : 'opacity-80'}`}>
          <Play size={22} className="translate-x-0.5 fill-current" />
        </button>
      )}

      {/* 播放控制栏：悬浮 / 拖动进度 / 键盘聚焦时显示 */}
      <div className={`absolute inset-x-0 bottom-0 transition-opacity duration-200 ${scrub ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/v:pointer-events-auto group-hover/v:opacity-100 group-has-[:focus-visible]/v:pointer-events-auto group-has-[:focus-visible]/v:opacity-100'}`}>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/70 to-transparent" />
        <div className="relative px-3 pb-2">
          <div
            role="slider"
            tabIndex={0}
            aria-label="播放进度"
            aria-valuemin={0}
            aria-valuemax={Math.floor(d)}
            aria-valuenow={Math.floor(t)}
            aria-valuetext={`${clock(t)} / ${clock(d)}`}
            onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), setScrub(true), seekTo(e))}
            onPointerMove={(e) => scrub && seekTo(e)}
            onPointerUp={() => setScrub(false)}
            onPointerCancel={() => setScrub(false)}
            onKeyDown={(e) => {
              const el = video.current
              if (!el || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
              e.preventDefault()
              el.currentTime = Math.max(0, Math.min(d, el.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)))
              setT(el.currentTime)
            }}
            className="group/p relative flex h-4 cursor-pointer touch-none items-center outline-none"
          >
            <div className="relative h-1 w-full rounded-full bg-white/25 transition-[height] duration-150 group-hover/p:h-1.5">
              <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${pct}%` }} />
              <span className={`absolute top-1/2 size-3 -translate-1/2 rounded-full bg-white shadow-[var(--shadow-1)] transition-opacity ${scrub ? 'opacity-100' : 'opacity-0 group-hover/p:opacity-100 group-focus-visible/p:opacity-100'}`} style={{ left: `${pct}%` }} />
            </div>
          </div>
          <div className="mt-0.5 flex items-center gap-1">
            <button type="button" onClick={toggle} aria-label={playing ? '暂停' : '播放'} title={playing ? '暂停' : '播放'} className={btn}>
              {playing ? <Pause size={16} className="fill-current" /> : <Play size={16} className="fill-current" />}
            </button>
            <span className="num ml-1 text-[12px] text-white/85">
              {clock(t)} <span className="text-white/50">/ {clock(d)}</span>
            </span>
            <span className="flex-1" />
            <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? '取消静音' : '静音'} title={muted ? '取消静音' : '静音'} className={btn}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen())?.catch(() => {})} aria-label="全屏" title="全屏" className={btn}>
              <Maximize size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
