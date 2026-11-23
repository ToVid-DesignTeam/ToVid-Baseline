import { useRef, type ReactNode } from 'react'
import {
  ArrowRight,
  Btn,
  CheckCircle2,
  Clock,
  GraduationCap,
  MonitorPlay,
  Play,
  Search,
  Tag,
  User,
  Users,
  X,
} from '@/aurora-kit'
import { CATEGORY_TONE, LEVEL_TONE, type Course, type CourseCategory, type CourseLevel } from './data'
import type { CourseProgressInfo } from './store'

/** 原子：课程分类标签 */
export function CategoryBadge({ category }: { category: CourseCategory }) {
  return <Tag tone={CATEGORY_TONE[category]}>{category}</Tag>
}

/** 原子：课程难度标签 */
export function LevelBadge({ level }: { level: CourseLevel }) {
  return <Tag tone={LEVEL_TONE[level]}>{level}</Tag>
}

/** 原子：线性进度条（100% 自动切换为完成态绿色） */
export function CourseProgressBar({ percent, size = 'md' }: { percent: number; size?: 'sm' | 'md' }) {
  const clamped = Math.max(0, Math.min(100, percent))
  const done = clamped >= 100
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full overflow-hidden rounded-full bg-surface-3 ${size === 'sm' ? 'h-1.5' : 'h-2'}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-[var(--ease-ui8)] ${
          done ? 'bg-success' : 'bg-accent'
        }`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

/** 原子：与顶栏控件同高（36px）的常驻展开搜索框 */
export function AcademySearchBox({
  value,
  onChange,
  placeholder = '搜索课程、讲师或创作方向',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="group/s flex h-9 w-64 shrink-0 cursor-text items-center rounded-sm bg-surface shadow-[var(--shadow-card)] transition-[background,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:bg-surface-2 focus-within:bg-surface-2 focus-within:ring-1 focus-within:ring-accent"
    >
      <span className="grid size-9 shrink-0 place-items-center text-fg-3 transition-colors group-focus-within/s:text-accent">
        <Search size={16} />
      </span>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onChange('')}
        aria-label={placeholder}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent pr-2 text-[13px] text-fg outline-none placeholder:text-fg-3"
      />
      {value && (
        <button
          type="button"
          aria-label="清除搜索"
          onClick={() => {
            onChange('')
            inputRef.current?.focus()
          }}
          className="mr-1 grid size-7 shrink-0 place-items-center rounded-xs text-fg-3 transition-colors hover:text-fg"
        >
          <X size={16} className="scale-90" />
        </button>
      )}
    </div>
  )
}

/** 分子：区块标题栏 */
export function SectionTitleRow({
  title,
  subtitle,
  right,
}: {
  title: string
  subtitle?: ReactNode
  right?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-fg">{title}</h2>
          {subtitle && <span className="text-[12px] text-fg-3">{subtitle}</span>}
        </div>
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </div>
  )
}

/** 组织：学院首页「我的课程」横向学习进度卡 —— 突出下一步学习动作与当前进度 */
export function ContinueCourseCard({
  course,
  progress,
  onDetail,
  onLearn,
  onCertificate,
}: {
  course: Course
  progress: CourseProgressInfo
  onDetail: () => void
  onLearn: () => void
  onCertificate: () => void
}) {
  const done = progress.isCompleted
  return (
    <article
      onClick={onDetail}
      className="group/cc flex cursor-pointer items-stretch gap-4 rounded-lg bg-surface p-3.5 shadow-[var(--shadow-card)] transition-[background-color,transform,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-[var(--shadow-3)]"
    >
      <div className="relative min-h-[108px] w-48 shrink-0 self-stretch overflow-hidden rounded-md bg-surface-2">
        <img
          src={course.cover}
          alt={course.title}
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/cc:scale-105"
        />
        <div className="absolute inset-0 grid place-items-center bg-black/25 opacity-90 transition-opacity group-hover/cc:opacity-100">
          <span
            className={`grid size-10 place-items-center rounded-full backdrop-blur-md transition-transform duration-200 group-hover/cc:scale-110 ${
              done ? 'bg-success text-white' : 'bg-surface/90 text-fg shadow-[var(--shadow-2)]'
            }`}
          >
            {done ? <GraduationCap size={20} /> : <Play size={20} />}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={course.category} />
            <span className="num text-[12px] text-fg-3">
              {course.lessons.length} 节课程 · {course.durationText}
            </span>
          </div>
          <h3 className="mt-1.5 truncate text-[16px] font-bold tracking-[-0.015em] text-fg transition-colors group-hover/cc:text-accent">
            {course.title}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-[12px] text-fg-2">
            {done ? (
              <>
                <CheckCircle2 size={16} className="shrink-0 text-success" />
                <span>证书已领取 · 已完成全部 {progress.totalCount} 节课时</span>
              </>
            ) : progress.percent > 0 ? (
              <>
                <Play size={16} className="shrink-0 text-accent" />
                <span className="truncate">
                  继续：{progress.nextLesson.title}
                </span>
              </>
            ) : (
              <>
                <Play size={16} className="shrink-0 text-accent" />
                <span className="truncate">开始第 01 节：{progress.nextLesson.title}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-between text-[12px]">
              <span className="text-fg-3">学习进度</span>
              <span className={`num font-bold ${done ? 'text-success' : 'text-accent'}`}>{progress.percent}%</span>
            </div>
            <CourseProgressBar percent={progress.percent} size="sm" />
          </div>

          <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <Btn v="secondary" s="sm" onClick={onCertificate}>
                查看证书
                <GraduationCap size={16} />
              </Btn>
            ) : (
              <Btn v="primary" s="sm" onClick={onLearn}>
                {progress.percent > 0 ? '继续学习' : '开始学习'}
                <ArrowRight size={16} />
              </Btn>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

/** 组织：学院首页「课程广场」探索卡片 —— 强化价值主张与购买转化 */
export function MarketCourseCard({
  course,
  progress,
  onDetail,
  onBuy,
  onLearn,
}: {
  course: Course
  progress: CourseProgressInfo
  onDetail: () => void
  onBuy: () => void
  onLearn: () => void
}) {
  return (
    <article
      onClick={onDetail}
      className="group/mc flex h-full cursor-pointer flex-col rounded-lg bg-surface p-4 shadow-[var(--shadow-card)] transition-[background-color,transform,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-[var(--shadow-3)]"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-md bg-surface-2">
        <img
          src={course.cover}
          alt={course.title}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/mc:scale-105"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-xs bg-surface/90 px-2 py-0.5 text-[11px] font-semibold text-fg shadow-[var(--shadow-1)] backdrop-blur-md">
            {course.category}
          </span>
          <span className="rounded-xs bg-surface/80 px-2 py-0.5 text-[11px] text-fg-2 shadow-[var(--shadow-1)] backdrop-blur-md">
            {course.level}
          </span>
        </div>

        {progress.isOwned && (
          <div className="absolute top-2.5 right-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-[var(--shadow-1)]">
              已购买 · <span className="num">{progress.percent}%</span>
            </span>
          </div>
        )}

        <div className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-xs bg-black/65 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm">
          <Clock size={16} className="scale-75" />
          <span className="num">
            {course.lessons.length} 节 · {course.durationText}
          </span>
        </div>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col">
        <h3 className="line-clamp-1 text-[16px] font-bold tracking-[-0.015em] text-fg transition-colors group-hover/mc:text-accent">
          {course.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 min-h-[40px] text-[13px] leading-relaxed text-fg-2">{course.subtitle}</p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-fg-3">
          <span className="inline-flex items-center gap-1.5 truncate">
            <User size={16} className="shrink-0" />
            <span className="truncate">{course.instructor}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Users size={16} className="scale-90" />
            <span className="num">{course.learners.toLocaleString()}</span>
            <span>人学习</span>
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3.5">
            {progress.isOwned ? (
              <>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-fg-3">
                    <span>已学 <span className="num">{progress.completedCount}/{progress.totalCount}</span> 节</span>
                    <span className={`num font-semibold ${progress.isCompleted ? 'text-success' : 'text-accent'}`}>
                      {progress.percent}%
                    </span>
                  </div>
                  <CourseProgressBar percent={progress.percent} size="sm" />
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <Btn v="secondary" s="sm" onClick={onLearn}>
                    {progress.isCompleted ? '重温课程' : '继续学习'}
                    <ArrowRight size={16} />
                  </Btn>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-baseline gap-0.5">
                  <span className="text-[13px] font-bold text-accent">¥</span>
                  <span className="num text-[24px] leading-none font-bold text-fg">{course.price}</span>
                </div>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <Btn v="ghost" s="sm" onClick={onDetail}>
                    课程详情
                  </Btn>
                  <Btn v="primary" s="sm" onClick={onBuy}>
                    购买课程
                    <ArrowRight size={16} />
                  </Btn>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

/** 组织：「我的课程」页面专属课程管理卡片 —— 清晰区分未开始、学习中与已结课领证 */
export function OwnedCourseCard({
  course,
  progress,
  onDetail,
  onLearn,
  onCertificate,
}: {
  course: Course
  progress: CourseProgressInfo
  onDetail: () => void
  onLearn: () => void
  onCertificate: () => void
}) {
  const done = progress.isCompleted
  const statusBadge = done ? (
    <Tag tone="success">已完成</Tag>
  ) : progress.percent > 0 ? (
    <Tag tone="accent">学习中</Tag>
  ) : (
    <Tag tone="blue">已购买 · 待开启</Tag>
  )

  return (
    <article
      onClick={onDetail}
      className="group/oc flex h-full cursor-pointer flex-col rounded-lg bg-surface p-4 shadow-[var(--shadow-card)] transition-[background-color,transform,box-shadow] duration-200 ease-[var(--ease-ui8)] hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-[var(--shadow-3)]"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-md bg-surface-2">
        <img
          src={course.cover}
          alt={course.title}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 ease-[var(--ease-ui8)] group-hover/oc:scale-105"
        />
        <div className="absolute top-2.5 left-2.5">
          <span className="rounded-xs bg-surface/90 px-2 py-0.5 text-[11px] font-semibold text-fg shadow-[var(--shadow-1)] backdrop-blur-md">
            {course.category}
          </span>
        </div>
        <div className="absolute top-2.5 right-2.5">
          <span className="rounded-xs bg-surface/90 px-2 py-0.5 text-[11px] font-semibold text-fg shadow-[var(--shadow-1)] backdrop-blur-md">
            已购买
          </span>
        </div>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          {statusBadge}
          <span className="num text-[12px] text-fg-3">
            已完成 {progress.completedCount}/{progress.totalCount} 节
          </span>
        </div>

        <h3 className="mt-2 line-clamp-1 text-[16px] font-bold tracking-[-0.015em] text-fg transition-colors group-hover/oc:text-accent">
          {course.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 min-h-[40px] text-[13px] leading-relaxed text-fg-2">{course.subtitle}</p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-fg-3">
          <span>{course.instructor}</span>
          <span>·</span>
          <span className="num">{course.lessons.length} 节</span>
          <span>·</span>
          <span className="num">{course.durationText}</span>
        </div>

        <div className="mt-3.5 rounded-md bg-surface-2 px-3 py-2 text-[12px] text-fg-2">
          {done ? (
            <span className="flex items-center gap-1.5 text-success">
              <GraduationCap size={16} className="shrink-0" />
              <span className="truncate">全部课时已完成，结业证书已生效</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <MonitorPlay size={16} className="shrink-0 text-accent" />
              <span className="truncate">
                {progress.percent > 0 ? '上次学到：' : '首节课程：'}
                第 {progress.nextLesson.index} 节 · {progress.nextLesson.title}
              </span>
            </span>
          )}
        </div>

        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex items-center justify-between text-[12px]">
            <span className="text-fg-3">学习进度</span>
            <span className={`num font-bold ${done ? 'text-success' : 'text-accent'}`}>{progress.percent}%</span>
          </div>
          <CourseProgressBar percent={progress.percent} />

          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-4 flex items-center gap-2 border-t border-line pt-3.5"
          >
            {done ? (
              <>
                <Btn v="primary" s="sm" onClick={onCertificate}>
                  <GraduationCap size={16} />
                  查看证书
                </Btn>
                <Btn v="secondary" s="sm" onClick={onLearn}>
                  回顾课时
                </Btn>
              </>
            ) : (
              <Btn v="primary" s="sm" onClick={onLearn}>
                {progress.percent > 0 ? '继续学习' : '开始学习'}
                <ArrowRight size={16} />
              </Btn>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
