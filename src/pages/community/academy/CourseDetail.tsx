import {
  ActionBtn,
  ArrowRight,
  Breadcrumb,
  Btn,
  Clock,
  G,
  GraduationCap,
  Lock,
  MonitorPlay,
  Play,
  Share2,
  ShieldCheck,
  Tag,
  TopBar,
  User,
  Users,
  copyText,
  nn,
  useCompact,
} from '@/aurora-kit'
import { CategoryBadge, CourseProgressBar, LevelBadge } from './atoms'
import type { Course, CourseLesson } from './data'
import type { CourseProgressInfo } from './store'

/** 页面 2（已购详情）与页面 4（未购转化详情）：高转化双栏信息架构 + 底部常驻转化/续学悬浮条 */
export function CourseDetail({
  course,
  progress,
  onBackHome,
  onGoMyCourses,
  onBuy,
  onPlayLesson,
  onOpenCertificate,
}: {
  course: Course
  progress: CourseProgressInfo
  onBackHome: () => void
  onGoMyCourses: () => void
  onBuy: () => void
  onPlayLesson: (lessonId: string) => void
  onOpenCertificate: () => void
}) {
  const compact = useCompact()
  const doneSet = new Set(progress.record?.completedLessons ?? [])

  const handleLessonClick = (lesson: CourseLesson) => {
    if (progress.isOwned) {
      onPlayLesson(lesson.id)
    } else {
      onBuy()
    }
  }

  return (
    <div className="g-sec relative content-start pb-24">
      <TopBar
        left={
          <Breadcrumb
            path={['电商Agent学院', course.title]}
            onGo={(depth) => {
              if (depth === 0) onBackHome()
            }}
          />
        }
        right={
          <div className="flex items-center gap-2">
            <ActionBtn
              icon={<Share2 size={16} />}
              onClick={() => copyText(window.location.href, '课程链接已复制')}
            >
              分享
            </ActionBtn>
            <ActionBtn icon={<GraduationCap size={16} />} onClick={onGoMyCourses}>
              我的课程
            </ActionBtn>
          </div>
        }
      />

      {/* 首屏核心决策双栏：左侧课程海报与核心元数据 + 右侧高可见转化 / 学习进度卡 */}
      <section className="g-row anim-fade-up items-stretch">
        <div
          className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-[var(--shadow-card)]"
          style={nn(15, 24, compact)}
        >
          <div>
            {/* 课程视觉海报（已购可点击续播，未购展示纯净课程封面） */}
            <div
              onClick={progress.isOwned ? () => onPlayLesson(progress.nextLesson.id) : undefined}
              className={`group/poster relative aspect-video w-full overflow-hidden rounded-lg bg-surface-2 ${
                progress.isOwned ? 'cursor-pointer' : ''
              }`}
            >
              <img
                src={course.cover}
                alt={course.title}
                className={`size-full object-cover ${
                  progress.isOwned ? 'transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/poster:scale-[1.03]' : ''
                }`}
              />
              {progress.isOwned && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/30 transition-colors group-hover/poster:bg-black/40">
                  <span className="grid size-14 place-items-center rounded-full bg-surface/95 text-fg shadow-[var(--shadow-3)] transition-transform duration-200 group-hover/poster:scale-110">
                    <Play size={24} />
                  </span>
                  <span className="rounded-full bg-black/65 px-3.5 py-1 text-[12px] font-medium text-white backdrop-blur-md">
                    {progress.isCompleted
                      ? '重温课程课时'
                      : `继续播放：第 ${progress.nextLesson.index} 节 · ${progress.nextLesson.title}`}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <CategoryBadge category={course.category} />
              <LevelBadge level={course.level} />
              <Tag tone="neutral">含官方结业证书</Tag>
            </div>

            <h1 className="mt-3 text-[26px] leading-[1.25] font-bold tracking-[-0.025em] text-fg">
              {course.title}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{course.subtitle}</p>
          </div>

          {/* 讲师与课时关键指标条 */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4 text-[13px] text-fg-2">
            <span className="inline-flex h-5 items-center gap-1.5">
              <User size={16} className="shrink-0 text-fg-3" />
              <span className="leading-none">{course.instructor}</span>
            </span>
            <span className="inline-flex h-5 items-center gap-1.5">
              <MonitorPlay size={16} className="shrink-0 text-fg-3" />
              <span className="leading-none">
                <span className="num font-medium text-fg">{course.lessons.length}</span> 节课程
              </span>
            </span>
            <span className="inline-flex h-5 items-center gap-1.5">
              <Clock size={16} className="shrink-0 text-fg-3" />
              <span className="leading-none font-medium text-fg tabular-nums">{course.durationText}</span>
            </span>
            <span className="inline-flex h-5 items-center gap-1.5">
              <Users size={16} className="shrink-0 text-fg-3" />
              <span className="leading-none">
                <span className="num font-medium text-fg">{course.learners.toLocaleString()}</span> 名学员在学
              </span>
            </span>
          </div>
        </div>

        {/* 右侧：购买转化漏斗卡（未购态） / 继续学习看板（已购态） */}
        <aside
          className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-[var(--shadow-card)]"
          style={nn(9, 24, compact)}
        >
          {progress.isOwned ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[12px] font-medium text-fg-3">已购课程</div>
                    <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-fg">课程已开通</h2>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[13px]">
                    <span className="text-fg-2">
                      已完成 <span className="num font-semibold text-fg">{progress.completedCount}</span> /{' '}
                      <span className="num">{progress.totalCount}</span> 节课时
                    </span>
                    <span className={`num font-bold ${progress.isCompleted ? 'text-success' : 'text-accent'}`}>
                      已完成 {progress.percent}%
                    </span>
                  </div>
                  <CourseProgressBar percent={progress.percent} />
                </div>

                <div className="mt-5 rounded-lg bg-surface-2 p-4">
                  {progress.isCompleted ? (
                    <div className="flex items-start gap-2.5">
                      <GraduationCap size={20} className="mt-0.5 shrink-0 text-success" />
                      <div>
                        <div className="text-[13px] font-semibold text-fg">全部课时已学完</div>
                        <p className="mt-1 text-[12px] leading-relaxed text-fg-3">
                          结业证书已生效，你可以随时查看高清认证证书或重温任意章节。
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-[11px] font-semibold text-accent">推荐继续学习</div>
                      <div className="mt-1 text-[14px] font-bold text-fg">
                        第 {progress.nextLesson.index} 节 · {progress.nextLesson.title}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] text-fg-3">
                        {progress.nextLesson.summary}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-2.5">
                  <Btn
                    v="primary"
                    s="lg"
                    onClick={() => onPlayLesson(progress.nextLesson.id)}
                    className="w-full justify-center"
                  >
                    {progress.isCompleted ? '重温课程' : '继续学习'}
                    <ArrowRight size={16} />
                  </Btn>

                  {progress.isCompleted && (
                    <Btn
                      v="secondary"
                      s="lg"
                      onClick={onOpenCertificate}
                      className="w-full justify-center"
                    >
                      <GraduationCap size={16} />
                      查看结业证书
                    </Btn>
                  )}
                </div>

                <CourseOutcomesList outcomes={course.outcomes} />
              </div>

              <div className="mt-6 rounded-lg bg-surface-2 p-4">
                <div className="flex items-start gap-2.5">
                  <GraduationCap size={20} className="mt-0.5 shrink-0 text-accent" />
                  <div>
                    <div className="text-[13px] font-semibold text-fg">按自己的节奏学习</div>
                    <p className="mt-1 text-[12px] leading-relaxed text-fg-3">
                      章节进度实时记录在当前浏览器中，完成全部课时后可随时领取并查看官方结业证书。
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-fg-3">课程价格</span>
                  <Tag tone="accent">永久有效 · 随时回看</Tag>
                </div>

                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-[20px] font-bold text-accent">¥</span>
                  <span className="num text-[40px] leading-none font-bold text-fg">{course.price}</span>
                </div>

                <p className="mt-2.5 text-[13px] leading-relaxed text-fg-2">
                  支付成功后，课程将自动出现在「我的课程」，立即解锁全部 {course.lessons.length} 节高清实操课时。
                </p>

                <div className="mt-5 space-y-2.5">
                  <Btn v="primary" s="lg" onClick={onBuy} className="w-full justify-center">
                    立即购买
                    <ArrowRight size={16} />
                  </Btn>
                </div>

                <CourseOutcomesList outcomes={course.outcomes} />
              </div>

              <div className="mt-6 rounded-lg bg-surface-2 p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck size={20} className="mt-0.5 shrink-0 text-accent" />
                  <div>
                    <div className="text-[13px] font-semibold text-fg">按自己的节奏学习</div>
                    <p className="mt-1 text-[12px] leading-relaxed text-fg-3">
                      购买后可以继续记录章节进度，完成全部课时后领取证书。
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </aside>
      </section>

      {/* 大纲与适用人群选项卡区 */}
      <section className="mt-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-fg">课程大纲</h2>
          <span className="num text-[12px] text-fg-3">
            共 {course.lessons.length} 节 · 总时长 {course.durationText}
          </span>
        </div>

        <div className="divide-y divide-line rounded-xl bg-surface p-4 shadow-[var(--shadow-card)]">
          {course.lessons.map((lesson) => {
            const done = doneSet.has(lesson.id)
            const unlocked = progress.isOwned
            const isNext = progress.isOwned && !progress.isCompleted && progress.nextLesson.id === lesson.id

            return (
              <div
                key={lesson.id}
                onClick={() => handleLessonClick(lesson)}
                className={`group/row flex cursor-pointer flex-wrap items-center justify-between gap-4 rounded-md px-3 py-4 transition-colors hover:bg-surface-2 ${
                  isNext ? 'bg-accent-soft/50' : ''
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span
                    className={`num mt-0.5 grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-bold ${
                      done
                        ? 'bg-success/15 text-success'
                        : isNext
                          ? 'bg-accent text-white'
                          : unlocked
                            ? 'bg-surface-2 text-fg-2 group-hover/row:bg-accent-soft group-hover/row:text-accent'
                            : 'bg-surface-2 text-fg-3'
                    }`}
                  >
                    {done ? <G n="check" size={14} /> : unlocked ? lesson.index : <Lock size={16} className="scale-90" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-fg transition-colors group-hover/row:text-accent">
                        {lesson.title}
                      </span>
                      {isNext && <Tag tone="accent">上次学到</Tag>}
                      {done && <Tag tone="success">已学完</Tag>}
                    </div>
                    <p className="mt-1 text-[13px] text-fg-3">{lesson.summary}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <span className="num text-[13px] text-fg-3">{lesson.duration}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[12px] font-semibold ${
                      unlocked ? 'text-accent' : 'text-fg-3'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <Play size={16} />
                        <span>{done ? '回看' : '学习'}</span>
                      </>
                    ) : (
                      <span>购课解锁</span>
                    )}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 悬浮底部快捷转化 / 续学栏：长页面浏览大纲时保持核心动作随时触达 */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--glass)] px-5 py-3.5 shadow-[var(--shadow-4)] backdrop-blur-md">
        <div className="min-w-0">
          <div className="truncate text-[14px] font-bold text-fg">{course.title}</div>
          <div className="mt-0.5 text-[12px] text-fg-2">
            {progress.isOwned
              ? `当前进度 ${progress.percent}% · 已学 ${progress.completedCount}/${progress.totalCount} 节`
              : `${course.instructor} · 共 ${course.lessons.length} 节（${course.durationText}）`}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {progress.isOwned ? (
            <>
              {progress.isCompleted && (
                <Btn v="secondary" s="md" onClick={onOpenCertificate}>
                  <GraduationCap size={16} />
                  查看证书
                </Btn>
              )}
              <Btn v="primary" s="md" onClick={() => onPlayLesson(progress.nextLesson.id)}>
                {progress.isCompleted ? '重温课程' : `继续学习：第 ${progress.nextLesson.index} 节`}
                <ArrowRight size={16} />
              </Btn>
            </>
          ) : (
            <Btn v="primary" s="md" onClick={onBuy}>
              立即购买 ¥{course.price}
              <ArrowRight size={16} />
            </Btn>
          )}
        </div>
      </div>
    </div>
  )
}

function CourseOutcomesList({ outcomes }: { outcomes: string[] }) {
  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="flex items-center justify-between">
        <span className="text-[14px] font-bold tracking-[-0.01em] text-fg">课程收获</span>
        <span className="text-[12px] text-fg-3">
          <span className="num font-medium text-fg-2">{outcomes.length}</span> 项核心能力
        </span>
      </div>
      <ul className="mt-3.5 space-y-3">
        {outcomes.map((outcome) => (
          <li key={outcome} className="flex items-center gap-2.5 text-[13px] text-fg">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
              <G n="check" size={12} />
            </span>
            <span className="leading-snug">{outcome}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
