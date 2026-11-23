import { useSyncExternalStore } from 'react'
import { addOrder } from '@/pages/profile/Orders'
import { COURSES, getCourseById, type Course, type CourseLesson } from './data'

export interface OwnedCourseRecord {
  courseId: string
  purchasedAt: number
  updatedAt: number
  orderId: string
  completedLessons: string[]
  lastLessonId: string
  note: string
  certId?: string
}

export interface AcademyState {
  owned: Record<string, OwnedCourseRecord>
  recentPaidCourseId: string | null
}

const STORAGE_KEY = 'tovid.academy.state.v1'

const now = Date.now()
const day = 86_400_000

/** 初始状态严格还原原型：2 门已购课程（100% 已领证 + 40% 学习中），4 门待探索课程 */
function createInitialState(): AcademyState {
  const c1 = COURSES[0]
  const c2 = COURSES[1]
  return {
    owned: {
      [c1.id]: {
        courseId: c1.id,
        purchasedAt: now - 14 * day,
        updatedAt: now - 2 * day,
        orderId: c1.orderCode,
        completedLessons: c1.lessons.map((l) => l.id),
        lastLessonId: c1.lessons[c1.lessons.length - 1].id,
        note: '全片色调与角色三视图需在立项阶段先行锁定，再进入批量图生视频环节。',
        certId: 'TV-CERT-2026-0108',
      },
      [c2.id]: {
        courseId: c2.id,
        purchasedAt: now - 5 * day,
        updatedAt: now - 3600_000 * 3,
        orderId: c2.orderCode,
        completedLessons: ['d-01', 'd-02'],
        lastLessonId: 'd-03',
        note: '短片前 5 秒先建立人物外部动作阻碍，再用环境镜头交代人物关系。',
      },
    },
    recentPaidCourseId: null,
  }
}

function loadState(): AcademyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as AcademyState
    if (parsed && typeof parsed === 'object' && parsed.owned) {
      return {
        owned: parsed.owned,
        recentPaidCourseId: parsed.recentPaidCourseId ?? null,
      }
    }
  } catch {
    // 忽略隐私模式或解析异常，回退默认演示数据
  }
  return createInitialState()
}

let state: AcademyState = loadState()
const listeners = new Set<() => void>()

function commit(next: AcademyState) {
  state = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 忽略写入异常
  }
  listeners.forEach((fn) => fn())
}

export function useAcademy(): AcademyState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    () => state,
  )
}

export function makeCertId(courseId: string): string {
  const suffix = courseId
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 4)
    .toUpperCase()
  return `TV-CERT-2026-${suffix}89`
}

export function makeOrderCode(course: Course): string {
  return course.orderCode
}

/** 购买课程并同步写入个人中心「我的订单」 */
export function purchaseCourse(courseId: string, orderId?: string) {
  const course = getCourseById(courseId)
  if (!course) return
  if (state.owned[courseId]) {
    commit({ ...state, recentPaidCourseId: courseId })
    return
  }
  const finalOrderId = orderId ?? makeOrderCode(course)
  const ts = Date.now()
  const record: OwnedCourseRecord = {
    courseId,
    purchasedAt: ts,
    updatedAt: ts,
    orderId: finalOrderId,
    completedLessons: [],
    lastLessonId: course.lessons[0].id,
    note: '',
  }
  addOrder({
    id: finalOrderId,
    type: '购买',
    content: `学院课程 · 《${course.title}》`,
    amount: course.price,
    beans: 0,
    at: ts,
    status: '已完成',
  })
  commit({
    owned: { ...state.owned, [courseId]: record },
    recentPaidCourseId: courseId,
  })
}

export function dismissPaidNotice() {
  if (!state.recentPaidCourseId) return
  commit({ ...state, recentPaidCourseId: null })
}

export function setLastWatchedLesson(courseId: string, lessonId: string) {
  const rec = state.owned[courseId]
  if (!rec || rec.lastLessonId === lessonId) return
  commit({
    ...state,
    owned: {
      ...state.owned,
      [courseId]: { ...rec, lastLessonId: lessonId, updatedAt: Date.now() },
    },
  })
}

/** 切换或标记章节完成；全部完成时自动颁发结业证书编号 */
export function toggleLessonDone(courseId: string, lessonId: string, forceDone?: boolean): { justCompletedCourse: boolean } {
  const course = getCourseById(courseId)
  const rec = state.owned[courseId]
  if (!course || !rec) return { justCompletedCourse: false }

  const exists = rec.completedLessons.includes(lessonId)
  const shouldDone = forceDone !== undefined ? forceDone : !exists
  const nextSet = new Set(rec.completedLessons)
  if (shouldDone) nextSet.add(lessonId)
  else nextSet.delete(lessonId)

  const completedLessons = course.lessons.filter((l) => nextSet.has(l.id)).map((l) => l.id)
  const allDone = completedLessons.length === course.lessons.length
  const wasAllDone = rec.completedLessons.length === course.lessons.length
  const nextIncomplete = course.lessons.find((l) => !nextSet.has(l.id))

  commit({
    ...state,
    owned: {
      ...state.owned,
      [courseId]: {
        ...rec,
        completedLessons,
        lastLessonId: nextIncomplete ? nextIncomplete.id : lessonId,
        updatedAt: Date.now(),
        certId: allDone ? (rec.certId ?? makeCertId(courseId)) : rec.certId,
      },
    },
  })
  return { justCompletedCourse: allDone && !wasAllDone }
}

export function updateCourseNote(courseId: string, note: string) {
  const rec = state.owned[courseId]
  if (!rec) return
  commit({
    ...state,
    owned: {
      ...state.owned,
      [courseId]: { ...rec, note, updatedAt: Date.now() },
    },
  })
}

export function resetAcademyDemo() {
  commit(createInitialState())
}

export interface CourseProgressInfo {
  isOwned: boolean
  record?: OwnedCourseRecord
  completedCount: number
  totalCount: number
  percent: number
  isCompleted: boolean
  status: 'unpurchased' | 'not-started' | 'learning' | 'completed'
  nextLesson: CourseLesson
  certId?: string
}

export function getCourseProgress(academy: AcademyState, course: Course): CourseProgressInfo {
  const record = academy.owned[course.id]
  const totalCount = course.lessons.length
  if (!record) {
    return {
      isOwned: false,
      completedCount: 0,
      totalCount,
      percent: 0,
      isCompleted: false,
      status: 'unpurchased',
      nextLesson: course.lessons[0],
    }
  }
  const doneSet = new Set(record.completedLessons)
  const completedCount = course.lessons.filter((l) => doneSet.has(l.id)).length
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  const isCompleted = completedCount >= totalCount
  const nextLesson =
    course.lessons.find((l) => l.id === record.lastLessonId && !doneSet.has(l.id)) ??
    course.lessons.find((l) => !doneSet.has(l.id)) ??
    course.lessons[0]

  const status = isCompleted ? 'completed' : completedCount > 0 ? 'learning' : 'not-started'
  return {
    isOwned: true,
    record,
    completedCount,
    totalCount,
    percent,
    isCompleted,
    status,
    nextLesson,
    certId: record.certId ?? (isCompleted ? makeCertId(course.id) : undefined),
  }
}
