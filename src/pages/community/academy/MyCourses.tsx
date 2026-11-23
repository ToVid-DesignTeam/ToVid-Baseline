import { useMemo, useState } from 'react'
import {
  ArrowRight,
  AutoGrid,
  Breadcrumb,
  Btn,
  CheckCircle2,
  Clock,
  GraduationCap,
  IconBtn,
  MediaBlank,
  MonitorPlay,
  RotateCcw,
  SortAction,
  TopBar,
  UnderlineTabs,
  toast,
} from '@/aurora-kit'
import { AcademySearchBox, OwnedCourseCard } from './atoms'
import { COURSES, getCourseById, type Course } from './data'
import {
  dismissPaidNotice,
  getCourseProgress,
  resetAcademyDemo,
  type AcademyState,
} from './store'

const MY_SORT_OPTIONS = ['最近学习', '学习进度', '课程时长', '名称']

/** 页面 8：我的课程（已购课程进度管理、筛选排序与证书领取） */
export function MyCourses({
  academy,
  onBackHome,
  onOpenCourse,
  onLearnCourse,
  onOpenCertificate,
}: {
  academy: AcademyState
  onBackHome: () => void
  onOpenCourse: (courseId: string) => void
  onLearnCourse: (courseId: string, lessonId?: string) => void
  onOpenCertificate: (course: Course, certId?: string) => void
}) {
  const [tab, setTab] = useState(0)
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState(MY_SORT_OPTIONS[0])
  const [sortDir, setSortDir] = useState('倒序')

  const recentPaidCourse = academy.recentPaidCourseId
    ? getCourseById(academy.recentPaidCourseId)
    : undefined

  const allOwned = useMemo(
    () =>
      COURSES.map((course) => ({ course, progress: getCourseProgress(academy, course) })).filter(
        (x) => x.progress.isOwned,
      ),
    [academy],
  )

  const learningCount = useMemo(
    () => allOwned.filter((x) => !x.progress.isCompleted).length,
    [allOwned],
  )
  const completedCount = useMemo(
    () => allOwned.filter((x) => x.progress.isCompleted).length,
    [allOwned],
  )
  const totalLearnedLessons = useMemo(
    () => allOwned.reduce((acc, x) => acc + x.progress.completedCount, 0),
    [allOwned],
  )

  const tabs = [
    `全部 (${allOwned.length})`,
    `学习中 (${learningCount})`,
    `已完成 (${completedCount})`,
  ]

  const trimmed = query.trim().toLowerCase()

  const shown = useMemo(() => {
    const filtered = allOwned.filter(({ course, progress }) => {
      if (tab === 1 && progress.isCompleted) return false
      if (tab === 2 && !progress.isCompleted) return false
      if (trimmed) {
        const hay = `${course.title} ${course.subtitle} ${course.category} ${course.instructor}`.toLowerCase()
        if (!hay.includes(trimmed)) return false
      }
      return true
    })

    const dir = sortDir === '正序' ? 1 : -1
    return [...filtered].sort((a, b) => {
      if (sortKey === '最近学习') {
        return ((a.progress.record?.updatedAt ?? 0) - (b.progress.record?.updatedAt ?? 0)) * dir
      }
      if (sortKey === '学习进度') {
        return (a.progress.percent - b.progress.percent) * dir
      }
      if (sortKey === '课程时长') {
        return (a.course.totalMinutes - b.course.totalMinutes) * dir
      }
      return a.course.title.localeCompare(b.course.title, 'zh-CN') * dir
    })
  }, [allOwned, tab, trimmed, sortKey, sortDir])

  return (
    <div className="g-sec content-start pb-12">
      <TopBar
        left={
          <Breadcrumb
            path={['电商Agent学院', '我的课程']}
            onGo={(depth) => {
              if (depth === 0) onBackHome()
            }}
          />
        }
        right={
          <div className="flex items-center gap-2">
            <AcademySearchBox value={query} onChange={setQuery} placeholder="搜索已购课程或讲师" />
            <SortAction
              value={sortKey}
              dir={sortDir}
              onChange={setSortKey}
              onDir={setSortDir}
              options={MY_SORT_OPTIONS}
            />
          </div>
        }
      />

      {/* 支付成功顶部横幅反馈（对应原型页面 8） */}
      {recentPaidCourse && (
        <div
          role="status"
          className="anim-fade-down flex flex-wrap items-center justify-between gap-3 rounded-lg bg-success/15 px-5 py-3.5 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-2.5 text-[13px] text-fg">
            <CheckCircle2 size={20} className="shrink-0 text-success" />
            <span>
              支付成功，课程《<span className="font-semibold">{recentPaidCourse.title}</span>》已自动加入我的课程。
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Btn
              v="primary"
              s="sm"
              onClick={() => {
                const cid = recentPaidCourse.id
                const lid = recentPaidCourse.lessons[0]?.id
                dismissPaidNotice()
                onLearnCourse(cid, lid)
              }}
            >
              立即开始学习
              <ArrowRight size={16} />
            </Btn>
            <IconBtn n="x" label="关闭提示" onClick={dismissPaidNotice} />
          </div>
        </div>
      )}

      {/* 页面标题与学习资产统计 */}
      <header className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.025em] text-fg">我的课程</h1>
          <p className="mt-1 text-[13px] text-fg-3">
            已购买课程会显示在这里，学习进度实时保存在当前浏览器中。
          </p>
        </div>
        <Btn
          v="ghost"
          s="sm"
          onClick={() => {
            resetAcademyDemo()
            toast.info('已恢复默认演示课程与进度状态')
          }}
        >
          <RotateCcw size={16} />
          重置演示数据
        </Btn>
      </header>

      <AutoGrid min={200} max={4} gap={12}>
        {[
          { label: '已购课程', value: `${allOwned.length}`, unit: '门', icon: MonitorPlay, tone: 'text-accent' },
          { label: '学习中 / 待开启', value: `${learningCount}`, unit: '门', icon: Clock, tone: 'text-blue' },
          { label: '已完成课程', value: `${completedCount}`, unit: '门', icon: CheckCircle2, tone: 'text-success' },
          { label: '累计学完课时', value: `${totalLearnedLessons}`, unit: '节', icon: GraduationCap, tone: 'text-warning' },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center justify-between rounded-lg bg-surface p-4 shadow-[var(--shadow-card)]">
            <div>
              <div className="text-[12px] text-fg-3">{stat.label}</div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="num text-[24px] leading-none font-bold text-fg">{stat.value}</span>
                <span className="text-[12px] text-fg-3">{stat.unit}</span>
              </div>
            </div>
            <span className={`grid size-10 place-items-center rounded-md bg-surface-2 ${stat.tone}`}>
              <stat.icon size={20} />
            </span>
          </div>
        ))}
      </AutoGrid>

      {/* 状态筛选选项卡 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-4 py-2.5 shadow-[var(--shadow-card)]">
        <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />
        <span className="text-[12px] text-fg-3">
          共匹配 <span className="num font-semibold text-fg">{shown.length}</span> 门课程
        </span>
      </div>

      {shown.length > 0 ? (
        <AutoGrid min={310} max={3} gap={16}>
          {shown.map(({ course, progress }) => (
            <OwnedCourseCard
              key={course.id}
              course={course}
              progress={progress}
              onDetail={() => onOpenCourse(course.id)}
              onLearn={() => onLearnCourse(course.id, progress.nextLesson.id)}
              onCertificate={() => onOpenCertificate(course, progress.certId)}
            />
          ))}
        </AutoGrid>
      ) : (
        <div className="grid place-items-center rounded-lg bg-surface px-6 py-16 text-center shadow-[var(--shadow-card)]">
          <div className="grid justify-items-center gap-3">
            <MediaBlank size={48} />
            <div className="text-[15px] font-bold text-fg">当前分类下暂无课程</div>
            <p className="max-w-sm text-[13px] text-fg-3">
              你可以切换上方筛选状态，或前往课程广场挑选新的实战课程。
            </p>
            <div className="flex items-center gap-2">
              {(tab !== 0 || trimmed) && (
                <Btn
                  v="secondary"
                  s="sm"
                  onClick={() => {
                    setTab(0)
                    setQuery('')
                  }}
                >
                  显示全部已购
                </Btn>
              )}
              <Btn v="primary" s="sm" onClick={onBackHome}>
                前往课程广场
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
