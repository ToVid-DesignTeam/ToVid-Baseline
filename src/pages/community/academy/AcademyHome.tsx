import { useMemo, useState } from 'react'
import {
  ActionBtn,
  ArrowRight,
  AuroraBg,
  AutoGrid,
  Btn,
  GraduationCap,
  MediaBlank,
  PageTitle,
  SortAction,
  TopBar,
  UnderlineTabs,
  useGrid,
} from '@/aurora-kit'
import {
  AcademySearchBox,
  ContinueCourseCard,
  MarketCourseCard,
  SectionTitleRow,
} from './atoms'
import {
  ACADEMY_CATEGORIES,
  COURSES,
  type Course,
  type CourseLevel,
} from './data'
import { getCourseProgress, type AcademyState } from './store'

const SORT_OPTIONS = ['推荐排序', '价格', '课程时长', '在学人数']
const LEVEL_FILTERS: ('全部难度' | CourseLevel)[] = ['全部难度', '零基础入门', '进阶提升', '实战专精']

export function AcademyHome({
  academy,
  onOpenCourse,
  onLearnCourse,
  onBuyCourse,
  onOpenCertificate,
  onGoMyCourses,
}: {
  academy: AcademyState
  onOpenCourse: (courseId: string) => void
  onLearnCourse: (courseId: string, lessonId?: string) => void
  onBuyCourse: (course: Course) => void
  onOpenCertificate: (course: Course, certId?: string) => void
  onGoMyCourses: () => void
}) {
  const { PAD } = useGrid()

  const [query, setQuery] = useState('')
  const [catIdx, setCatIdx] = useState(0)
  const [levelFilter, setLevelFilter] = useState<'全部难度' | CourseLevel>('全部难度')
  const [onlyUnowned, setOnlyUnowned] = useState(false)
  const [sortKey, setSortKey] = useState(SORT_OPTIONS[0])
  const [sortDir, setSortDir] = useState('倒序')

  const withProgress = useMemo(
    () => COURSES.map((course) => ({ course, progress: getCourseProgress(academy, course) })),
    [academy],
  )

  const ownedItems = useMemo(
    () =>
      withProgress
        .filter((x) => x.progress.isOwned)
        .sort((a, b) => (b.progress.record?.updatedAt ?? 0) - (a.progress.record?.updatedAt ?? 0)),
    [withProgress],
  )

  const selectedCategory = ACADEMY_CATEGORIES[catIdx]
  const trimmedQuery = query.trim().toLowerCase()

  const marketItems = useMemo(() => {
    const filtered = withProgress.filter(({ course, progress }) => {
      if (onlyUnowned && progress.isOwned) return false
      if (selectedCategory !== '全部' && course.category !== selectedCategory) return false
      if (levelFilter !== '全部难度' && course.level !== levelFilter) return false
      if (trimmedQuery) {
        const hay = [
          course.title,
          course.subtitle,
          course.category,
          course.level,
          course.instructor,
          ...course.lessons.map((l) => l.title),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(trimmedQuery)) return false
      }
      return true
    })

    const dir = sortDir === '正序' ? 1 : -1
    return [...filtered].sort((a, b) => {
      if (sortKey === '推荐排序') {
        // 默认优先展示未购新课，帮助提升发现与转化效率
        if (a.progress.isOwned !== b.progress.isOwned) return a.progress.isOwned ? 1 : -1
        return (b.course.learners - a.course.learners) * (sortDir === '倒序' ? 1 : -1)
      }
      if (sortKey === '价格') return (a.course.price - b.course.price) * dir
      if (sortKey === '课程时长') return (a.course.totalMinutes - b.course.totalMinutes) * dir
      if (sortKey === '在学人数') return (a.course.learners - b.course.learners) * dir
      return 0
    })
  }, [withProgress, onlyUnowned, selectedCategory, levelFilter, trimmedQuery, sortKey, sortDir])

  const hasActiveFilter = catIdx !== 0 || levelFilter !== '全部难度' || onlyUnowned || !!trimmedQuery

  const resetFilters = () => {
    setQuery('')
    setCatIdx(0)
    setLevelFilter('全部难度')
    setOnlyUnowned(false)
  }

  return (
    <div className="g-sec relative content-start pb-12">
      {/* 柔和极光背景：深浅主题自适应，底部平滑融入页面底色 */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 h-[420px]"
        style={{
          left: -PAD,
          right: -PAD,
          WebkitMaskImage: 'linear-gradient(to bottom, black 35%, transparent)',
          maskImage: 'linear-gradient(to bottom, black 35%, transparent)',
        }}
      >
        <AuroraBg
          speed={4}
          veil="linear-gradient(180deg, color-mix(in srgb, var(--bg) 35%, transparent), color-mix(in srgb, var(--bg) 75%, transparent))"
        />
      </div>

      <TopBar
        left={<PageTitle name="电商Agent学院" />}
        right={
          <div className="flex items-center gap-2">
            <AcademySearchBox value={query} onChange={setQuery} />
            <SortAction
              value={sortKey}
              dir={sortDir}
              onChange={setSortKey}
              onDir={setSortDir}
              options={SORT_OPTIONS}
            />
            <ActionBtn icon={<GraduationCap size={16} />} onClick={onGoMyCourses}>
              我的课程
            </ActionBtn>
          </div>
        }
      />

      {/* 顶部标题区 */}
      <header className="anim-fade-up relative flex flex-col items-center py-8 text-center">
        <div className="inline-flex items-center gap-2.5">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-md text-white shadow-[var(--shadow-glow)]"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--blue))' }}
          >
            <GraduationCap size={24} variant="solid" />
          </span>
          <span className="text-[20px] leading-none font-bold tracking-[-0.02em] text-fg">
            ToVid 学院
          </span>
        </div>
        <h1 className="mt-4 text-center text-[44px] leading-[1.2] font-bold tracking-[-0.03em] text-fg">
          系统掌握 AI 创作，<span className="text-brand">从新手进阶创作高手</span>
        </h1>
      </header>

      {/* 模块一：我的课程（搜索态下自动收起，让搜索结果直达视口首屏） */}
      {!trimmedQuery && ownedItems.length > 0 && (
        <section className="relative mt-6 space-y-4">
          <SectionTitleRow
            title="我的课程"
            subtitle={
              <span>
                共 <span className="num font-semibold text-fg-2">{ownedItems.length}</span> 门已购课程
              </span>
            }
            right={
              <Btn v="ghost" s="sm" onClick={onGoMyCourses}>
                查看全部
                <ArrowRight size={16} />
              </Btn>
            }
          />

          <AutoGrid min={380} max={2} gap={16}>
            {ownedItems.slice(0, 2).map(({ course, progress }) => (
              <ContinueCourseCard
                key={course.id}
                course={course}
                progress={progress}
                onDetail={() => onOpenCourse(course.id)}
                onLearn={() => onLearnCourse(course.id, progress.nextLesson.id)}
                onCertificate={() => onOpenCertificate(course, progress.certId)}
              />
            ))}
          </AutoGrid>
        </section>
      )}

      {/* 模块二：课程广场（探索与筛选） */}
      <section className="relative mt-8 space-y-4">
        <SectionTitleRow
          title="课程广场"
          subtitle="探索体系化 AI 创作与工作流实战课"
          right={
            <span className="text-[12px] text-fg-3">
              当前展示 <span className="num font-semibold text-fg">{marketItems.length}</span> 门课程
            </span>
          }
        />

        {/* 分类下划线选项卡 + 难度与未购快捷筛选 */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-4 py-2.5 shadow-[var(--shadow-card)]">
          <UnderlineTabs tabs={ACADEMY_CATEGORIES} value={catIdx} onChange={setCatIdx} />

          <div className="flex flex-wrap items-center gap-1.5">
            {LEVEL_FILTERS.map((lv) => {
              const active = levelFilter === lv
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevelFilter(lv)}
                  className={`h-7 rounded-full px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active ? 'bg-accent text-white' : 'bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg'
                  }`}
                >
                  {lv}
                </button>
              )
            })}
            <span className="mx-1 h-4 w-px bg-line-2" />
            <button
              type="button"
              onClick={() => setOnlyUnowned((v) => !v)}
              className={`h-7 rounded-full px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                onlyUnowned ? 'bg-accent-soft text-accent ring-1 ring-accent' : 'bg-surface-2 text-fg-2 hover:text-fg'
              }`}
            >
              仅看未购
            </button>
          </div>
        </div>

        {marketItems.length > 0 ? (
          <AutoGrid min={310} max={3} gap={16}>
            {marketItems.map(({ course, progress }) => (
              <MarketCourseCard
                key={course.id}
                course={course}
                progress={progress}
                onDetail={() => onOpenCourse(course.id)}
                onBuy={() => onBuyCourse(course)}
                onLearn={() => onLearnCourse(course.id, progress.nextLesson.id)}
              />
            ))}
          </AutoGrid>
        ) : (
          <div className="grid place-items-center rounded-lg bg-surface px-6 py-16 text-center shadow-[var(--shadow-card)]">
            <div className="grid justify-items-center gap-3">
              <MediaBlank size={48} />
              <div className="text-[15px] font-bold text-fg">没有找到匹配的课程</div>
              <p className="max-w-sm text-[13px] text-fg-3">
                尝试切换分类、放宽难度筛选条件或清空搜索关键词以查看全部课程。
              </p>
              {hasActiveFilter && (
                <Btn v="secondary" s="sm" onClick={resetFilters}>
                  重置全部筛选
                </Btn>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
