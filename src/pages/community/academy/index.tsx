import { useState } from 'react'
import { navigate, useSubPath } from '@/app/router'
import { AcademyHome } from './AcademyHome'
import { CertificateModal, CheckoutModal } from './CheckoutModal'
import { CourseDetail } from './CourseDetail'
import { CoursePlayer } from './CoursePlayer'
import { MyCourses } from './MyCourses'
import { COURSES, getCourseById, type Course } from './data'
import { getCourseProgress, useAcademy } from './store'

/**
 * 社区 · 电商Agent学院（多屏高保真交互原型）：
 * - #/academy                         → 页面 1：学院首页（续学焦点 + 我的课程 + 课程广场）
 * - #/academy/my                      → 页面 8：我的课程（支付成功反馈 + 状态筛选排序 + 证书与续学）
 * - #/academy/course/:courseId        → 页面 2 & 4：课程详情页（已购续学态 / 未购转化态）
 * - #/academy/learn/:courseId/:lesson → 页面 3：沉浸式课程播放页（视频播放 + 目录导航 + 进度记录）
 * - 全局挂载 CheckoutModal（页面 5/6/7：确认订单 → 扫码支付 → 支付成功）与 CertificateModal（结业证书）
 */
export default function AcademyModule() {
  const sub = useSubPath()
  const academy = useAcademy()

  const [buyingCourse, setBuyingCourse] = useState<Course | null>(null)
  const [certState, setCertState] = useState<{ course: Course; certId?: string } | null>(null)

  const goHome = () => navigate('academy')
  const goMyCourses = () => navigate('academy/my')
  const goCourseDetail = (courseId: string) => navigate(`academy/course/${courseId}`)
  const goLearn = (courseId: string, lessonId?: string) => {
    const c = getCourseById(courseId)
    if (!c) return
    const targetLesson = lessonId ?? getCourseProgress(academy, c).nextLesson.id
    navigate(`academy/learn/${courseId}/${targetLesson}`)
  }

  const view = sub[0]
  let content

  if (view === 'my') {
    content = (
      <MyCourses
        academy={academy}
        onBackHome={goHome}
        onOpenCourse={goCourseDetail}
        onLearnCourse={goLearn}
        onOpenCertificate={(course, certId) => setCertState({ course, certId })}
      />
    )
  } else if (view === 'course') {
    const course = getCourseById(sub[1]) ?? COURSES[0]
    const progress = getCourseProgress(academy, course)
    content = (
      <CourseDetail
        course={course}
        progress={progress}
        onBackHome={goHome}
        onGoMyCourses={goMyCourses}
        onBuy={() => setBuyingCourse(course)}
        onPlayLesson={(lessonId) => goLearn(course.id, lessonId)}
        onOpenCertificate={() => setCertState({ course, certId: progress.certId })}
      />
    )
  } else if (view === 'learn') {
    const course = getCourseById(sub[1]) ?? COURSES[0]
    const progress = getCourseProgress(academy, course)
    if (!progress.isOwned) {
      content = (
        <CourseDetail
          course={course}
          progress={progress}
          onBackHome={goHome}
          onGoMyCourses={goMyCourses}
          onBuy={() => setBuyingCourse(course)}
          onPlayLesson={(lessonId) => goLearn(course.id, lessonId)}
          onOpenCertificate={() => setCertState({ course, certId: progress.certId })}
        />
      )
    } else {
      const activeLesson =
        course.lessons.find((l) => l.id === sub[2]) ?? progress.nextLesson

      content = (
        <CoursePlayer
          course={course}
          lesson={activeLesson}
          progress={progress}
          onBackHome={goHome}
          onBackCourse={() => goCourseDetail(course.id)}
          onSelectLesson={(lessonId) => goLearn(course.id, lessonId)}
          onOpenCertificate={() => setCertState({ course, certId: progress.certId })}
        />
      )
    }
  } else {
    content = (
      <AcademyHome
        academy={academy}
        onOpenCourse={goCourseDetail}
        onLearnCourse={goLearn}
        onBuyCourse={(course) => setBuyingCourse(course)}
        onOpenCertificate={(course, certId) => setCertState({ course, certId })}
        onGoMyCourses={goMyCourses}
      />
    )
  }

  return (
    <>
      {content}
      <CheckoutModal
        course={buyingCourse}
        onClose={() => setBuyingCourse(null)}
        onStartLearning={(c) => goLearn(c.id, c.lessons[0]?.id)}
        onGoMyCourses={() => goMyCourses()}
      />
      <CertificateModal
        course={certState?.course ?? null}
        certId={certState?.certId}
        onClose={() => setCertState(null)}
      />
    </>
  )
}
