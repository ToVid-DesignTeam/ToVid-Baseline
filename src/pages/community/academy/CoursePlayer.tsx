import { useEffect, useRef, useState } from 'react'
import {
  ActionBtn,
  Breadcrumb,
  Btn,
  CheckCircle2,
  G,
  GraduationCap,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  TopBar,
  Volume2,
  VolumeX,
  nn,
  toast,
  useCompact,
} from '@/aurora-kit'
import brandVideo from '@/assets/login/brand-video.mp4'
import { CourseProgressBar } from './atoms'
import type { Course, CourseLesson } from './data'
import {
  setLastWatchedLesson,
  toggleLessonDone,
  type CourseProgressInfo,
} from './store'

const SPEEDS = [1, 1.25, 1.5, 2] as const
const CLAIMED_CERTS_KEY = 'tovid.academy.claimedCerts.v1'

function readClaimedCerts(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(CLAIMED_CERTS_KEY)
    if (raw) return JSON.parse(raw) as Record<string, boolean>
  } catch {
    // 忽略读取异常
  }
  return { 'ai-video-from-idea': true }
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = String(s % 60).padStart(2, '0')
  return `${m}:${r}`
}

/** 页面 3：沉浸式课程播放页 —— 专注视频舞台 + 低干扰章节导航 + 实时进度与笔记 */
export function CoursePlayer({
  course,
  lesson,
  progress,
  onBackHome,
  onBackCourse,
  onSelectLesson,
  onOpenCertificate,
}: {
  course: Course
  lesson: CourseLesson
  progress: CourseProgressInfo
  onBackHome: () => void
  onBackCourse: () => void
  onSelectLesson: (lessonId: string) => void
  onOpenCertificate: () => void
}) {
  const compact = useCompact()
  const videoRef = useRef<HTMLVideoElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [speedIdx, setSpeedIdx] = useState(0)
  const [ratio, setRatio] = useState(0)
  const [focusWide, setFocusWide] = useState(false)
  const [claimedCerts, setClaimedCerts] = useState<Record<string, boolean>>(readClaimedCerts)

  const doneSet = new Set(progress.record?.completedLessons ?? [])
  const isLessonDone = doneSet.has(lesson.id)
  const lessonPos = course.lessons.findIndex((l) => l.id === lesson.id)
  const nextLesson = lessonPos < course.lessons.length - 1 ? course.lessons[lessonPos + 1] : undefined
  const isCertClaimed = !!claimedCerts[course.id]

  const handleClaimOrViewCert = () => {
    if (!progress.isCompleted) return
    if (!isCertClaimed) {
      const next = { ...claimedCerts, [course.id]: true }
      setClaimedCerts(next)
      try {
        window.localStorage.setItem(CLAIMED_CERTS_KEY, JSON.stringify(next))
      } catch {
        // 忽略写入异常
      }
      toast.success('结业证书领取成功')
    }
    onOpenCertificate()
  }

  useEffect(() => {
    if (progress.isOwned) setLastWatchedLesson(course.id, lesson.id)
    setPlaying(false)
    setRatio(0)
    const v = videoRef.current
    if (v) {
      v.pause()
      v.currentTime = 0
    }
  }, [course.id, lesson.id, progress.isOwned])

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      v.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      )
    } else {
      v.pause()
      setPlaying(false)
    }
  }

  const cycleSpeed = () => {
    const next = (speedIdx + 1) % SPEEDS.length
    setSpeedIdx(next)
    if (videoRef.current) videoRef.current.playbackRate = SPEEDS[next]
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (videoRef.current) videoRef.current.muted = next
  }

  const handleSeek = (nextRatio: number) => {
    const clamped = Math.max(0, Math.min(1, nextRatio))
    setRatio(clamped)
    const v = videoRef.current
    if (v && Number.isFinite(v.duration) && v.duration > 0) {
      v.currentTime = clamped * v.duration
    }
  }

  const skipBy = (deltaRatio: number) => {
    handleSeek(ratio + deltaRatio)
  }

  const handleFullscreen = () => {
    const el = stageRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else {
      el.requestFullscreen?.().catch(() => {})
    }
  }

  const handleMarkDone = (advanceAfter: boolean) => {
    if (!progress.isOwned) return
    const { justCompletedCourse } = toggleLessonDone(course.id, lesson.id, true)
    if (justCompletedCourse) {
      toast.success('恭喜完成全部课时，已为你解锁官方结业证书')
    } else {
      toast.success(`第 ${lesson.index} 节已标记为完成`)
    }
    if (advanceAfter && nextLesson) {
      onSelectLesson(nextLesson.id)
    }
  }

  const handlePickChapter = (target: CourseLesson) => {
    onSelectLesson(target.id)
  }

  const currentSec = Math.round(ratio * lesson.seconds)

  return (
    <div className="g-sec content-start pb-12">
      <TopBar
        left={
          <Breadcrumb
            path={['返回课程', course.title, lesson.title]}
            onGo={(depth) => {
              if (depth <= 1) onBackCourse()
              else onBackHome()
            }}
          />
        }
        right={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2.5 rounded-sm bg-surface px-3 py-1.5 text-[12px] shadow-[var(--shadow-card)]">
              <span className="text-fg-3">已完成</span>
              <span className={`num font-bold ${progress.isCompleted ? 'text-success' : 'text-accent'}`}>
                {progress.percent}%
              </span>
              <div className="w-20">
                <CourseProgressBar percent={progress.percent} size="sm" />
              </div>
            </div>

            <ActionBtn
              icon={focusWide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              active={focusWide}
              onClick={() => setFocusWide((v) => !v)}
            >
              {focusWide ? '显示目录' : '专注模式'}
            </ActionBtn>
          </div>
        }
      />

      <section className="g-row items-start">
        {/* 主舞台：沉浸式视频播放器 + 当前章节操作与随堂笔记 */}
        <div className="space-y-4" style={nn(focusWide ? 24 : 16, 24, compact)}>
          <div
            ref={stageRef}
            className="group/player relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-[var(--shadow-3)] select-none"
          >
            <video
              ref={videoRef}
              src={brandVideo}
              poster={course.cover}
              playsInline
              muted={muted}
              onClick={togglePlay}
              onTimeUpdate={(e) => {
                const v = e.currentTarget
                if (v.duration > 0) setRatio(v.currentTime / v.duration)
              }}
              onEnded={() => {
                setPlaying(false)
                setRatio(1)
                if (progress.isOwned && !isLessonDone) {
                  handleMarkDone(false)
                }
              }}
              className="size-full cursor-pointer object-cover"
            />

            {/* 暂停态左上角静默展示当前章节标题，播放后自动淡出避免干扰画面 */}
            <div
              className={`pointer-events-none absolute top-5 left-6 transition-opacity duration-300 ${
                playing ? 'opacity-0 group-hover/player:opacity-100' : 'opacity-100'
              }`}
            >
              <div className="inline-flex items-center gap-2 rounded-xs bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md">
                <span className="num">第 {lesson.index} 节</span>
                <span>·</span>
                <span>{course.title}</span>
              </div>
              <div className="mt-2 text-[20px] font-bold text-white drop-shadow">{lesson.title}</div>
            </div>

            {/* 中央播放按钮（仅暂停态显现） */}
            {!playing && (
              <button
                type="button"
                aria-label="播放课时视频"
                onClick={togglePlay}
                className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black shadow-[var(--shadow-4)] transition-transform duration-200 hover:scale-110"
              >
                <Play size={24} />
              </button>
            )}

            {/* 底部沉浸式播放控制条 */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pt-10 pb-4">
              {/* 可拖拽/点击跳转进度轨 */}
              <div
                role="slider"
                tabIndex={0}
                aria-label="播放进度"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(ratio * 100)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect()
                  handleSeek((e.clientX - rect.left) / rect.width)
                }}
                className="group/bar relative mb-3 flex h-4 cursor-pointer items-center"
              >
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25 transition-[height] group-hover/bar:h-2">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.round(ratio * 100)}%` }}
                  />
                </div>
                <span
                  className="pointer-events-none absolute size-3.5 -translate-x-1/2 rounded-full bg-white shadow-[var(--shadow-2)]"
                  style={{ left: `${Math.round(ratio * 100)}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-3 text-[12px] text-white">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={playing ? '暂停' : '播放'}
                    onClick={togglePlay}
                    className="grid size-8 place-items-center rounded-xs transition-colors hover:bg-white/15"
                  >
                    {playing ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <button
                    type="button"
                    aria-label="后退 10%"
                    onClick={() => skipBy(-0.1)}
                    className="grid size-8 place-items-center rounded-xs text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <SkipBack size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="快进 10%"
                    onClick={() => skipBy(0.1)}
                    className="grid size-8 place-items-center rounded-xs text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <SkipForward size={16} />
                  </button>
                  <span className="num text-[12px] text-white/90">
                    {fmtClock(currentSec)} / {lesson.duration}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    className="num rounded-xs bg-white/15 px-2.5 py-1 text-[12px] font-semibold text-white transition-colors hover:bg-white/25"
                  >
                    {SPEEDS[speedIdx]}x
                  </button>
                  <button
                    type="button"
                    aria-label={muted ? '取消静音' : '静音'}
                    onClick={toggleMute}
                    className="grid size-8 place-items-center rounded-xs text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                  <button
                    type="button"
                    aria-label="全屏"
                    onClick={handleFullscreen}
                    className="grid size-8 place-items-center rounded-xs text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <Maximize2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 当前课时信息与完成状态操作栏 */}
          <div className="rounded-xl bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[12px] text-fg-3">
                  <span className="num font-semibold text-accent">第 {lesson.index} 节</span>
                  <span>·</span>
                  <span>{course.category}</span>
                  {isLessonDone && (
                    <span className="inline-flex items-center gap-1 font-semibold text-success">
                      <CheckCircle2 size={16} className="scale-90" />
                      已完成
                    </span>
                  )}
                </div>
                <h1 className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] text-fg">{lesson.title}</h1>
                <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">{lesson.summary}</p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                {progress.isCompleted ? (
                  isCertClaimed ? (
                    <Btn v="secondary" s="sm" onClick={handleClaimOrViewCert}>
                      <GraduationCap size={16} className="text-success" />
                      查看结业证书
                    </Btn>
                  ) : (
                    <>
                      <Btn v="primary" s="sm" onClick={handleClaimOrViewCert}>
                        <GraduationCap size={16} />
                        领取结业证书
                      </Btn>
                      <span className="text-[12px] text-success">全部课时已学完，可立即领取</span>
                    </>
                  )
                ) : (
                  <>
                    <Btn v="secondary" s="sm" disabled>
                      <Lock size={16} />
                      领取结业证书
                    </Btn>
                    <span className="text-[12px] text-fg-3">
                      学完全部 <span className="num">{progress.totalCount}</span> 节课程后可领取（当前{' '}
                      <span className="num">{progress.completedCount}/{progress.totalCount}</span>）
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：克制清晰的课程章节目录（不与主视频争夺视觉中心） */}
        {!focusWide && (
          <aside
            className="flex flex-col rounded-xl bg-surface p-5 shadow-[var(--shadow-card)]"
            style={nn(8, 24, compact)}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg">课程目录</h2>
              <span className="num text-[12px] text-fg-3">
                {progress.completedCount}/{progress.totalCount}
              </span>
            </div>

            <div className="mt-3 space-y-1.5">
              {course.lessons.map((item) => {
                const active = item.id === lesson.id
                const done = doneSet.has(item.id)

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickChapter(item)}
                    className={`flex w-full items-center gap-3 rounded-md p-3 text-left transition-colors ${
                      active
                        ? 'bg-accent-soft text-fg ring-1 ring-accent'
                        : 'bg-surface-2/60 text-fg-2 hover:bg-surface-2 hover:text-fg'
                    }`}
                  >
                    <span
                      className={`num grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                        done
                          ? 'bg-success text-white'
                          : active
                            ? 'bg-accent text-white'
                            : 'bg-surface-3 text-fg-3'
                      }`}
                    >
                      {done ? <G n="check" size={12} /> : item.index}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`truncate text-[13px] ${active ? 'font-bold text-fg' : 'font-medium'}`}>
                          {item.title}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-fg-3">
                        <span className="num">{item.duration}</span>
                      </div>
                    </div>

                    {active && <Play size={16} className="shrink-0 text-accent" />}
                  </button>
                )
              })}
            </div>

            {/* 目录底部整体进度总结 */}
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-2 flex items-center justify-between text-[12px]">
                <span className="text-fg-3">整体进度</span>
                <span className={`num font-bold ${progress.isCompleted ? 'text-success' : 'text-accent'}`}>
                  {progress.percent}%
                </span>
              </div>
              <CourseProgressBar percent={progress.percent} size="sm" />
            </div>
          </aside>
        )}
      </section>
    </div>
  )
}
