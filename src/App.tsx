import { useMemo } from 'react'
import { AppNav, Clapperboard, Database, FeedbackHost, WxLogoFullDark, WxLogoFullLight, WxLogoMarkDark, WxLogoMarkLight, toast, type NavGroup, type NavItem } from './aurora-kit'
import { GridLayout } from './aurora-kit/grid-kit'
import { DEFAULT_ROUTE, FULLSCREEN, navGroups, routes } from './app/routes'
import { navigate, useRoute, useSubPath } from './app/router'
import NavAuto from './app/NavAuto'
import UserAvatar from './app/UserAvatar'
import { SearchEntry, SearchPalette } from './app/GlobalSearch'
import { useCurrentSpace, useSpaceId, useSpaceSwitching } from './app/user'
import { useTheme } from './app/theme'
import WelfareBanner from './app/welfare/Banner'
import WelfareModal from './app/welfare/WelfareModal'
import { AiTagReviewPage, useHasAiTagReviewPage } from './pages/assets/AssetTagDrawer'
import SearchTasks from './pages/inspiration/SearchTasks'

/** 深色主题用浅色 LOGO，浅色主题用深色 LOGO */
const LOGOS = {
  dark: { full: WxLogoFullLight, mark: WxLogoMarkLight },
  light: { full: WxLogoFullDark, mark: WxLogoMarkDark },
}

const DIRECTOR_NAV_ITEM: NavItem = { id: 'director-workflow', label: '编导产线', en: 'Director Workflow', icon: (props) => <Clapperboard {...props} /> }
const KNOWLEDGE_NAV_ITEM: NavItem = { id: 'knowledge-base', label: '万象智库', en: 'Knowledge Base', icon: (props) => <Database {...props} /> }

export default function App() {
  const theme = useTheme()
  const { full: LogoFull, mark: LogoMark } = LOGOS[theme]
  const active = useRoute(DEFAULT_ROUTE, routes.map((r) => r.id))
  const sub = useSubPath()
  const hasAiReview = useHasAiTagReviewPage()
  const route = routes.find((r) => r.id === active)!
  const Page = route.component
  const space = useSpaceId()
  const currentSpace = useCurrentSpace()
  const isEnterprise = currentSpace.kind === 'enterprise'
  const isEntAdmin = isEnterprise && currentSpace.role === '管理员'
  // 企业空间管理员视角下，「我的作品」菜单名称显示为「所有作品」
  const groups: NavGroup[] = useMemo(
    () =>
      navGroups.map((grp) => ({
        ...grp,
        items: routes
          .filter((r) => r.group === grp.id)
          .map(({ id, label, en, icon }) => ({
            id,
            label: id === 'works' && isEntAdmin ? '所有作品' : label,
            en,
            icon,
          })),
      })),
    [isEntAdmin],
  )
  const sidebarGroups = useMemo(
    () => groups.map((group) => {
      if (group.id === 'create') return { ...group, items: [DIRECTOR_NAV_ITEM, ...group.items] }
      if (group.id === 'discover' && isEnterprise) return { ...group, items: [...group.items, KNOWLEDGE_NAV_ITEM] }
      return group
    }),
    [groups, isEnterprise],
  )
  const goFromSidebar = (id: string) => {
    if (id === DIRECTOR_NAV_ITEM.id) {
      toast.info('编导产线即将上线')
      return
    }
    if (id === KNOWLEDGE_NAV_ITEM.id) {
      if (isEnterprise) toast.info('万象智库暂未开放')
      return
    }
    navigate(id)
  }
  const switching = useSpaceSwitching()
  const fullscreen = FULLSCREEN.includes(active) && !hasAiReview
  // 画布编辑器等全屏页面完全隐藏导航
  const hideNav = !hasAiReview && ((active === 'canvas' && sub[0] === 'edit') || active === 'cockpit')
  return (
    <SearchTasks key={space}>
      {fullscreen ? <Page /> : <>
      {/* 新人福利横幅位于全局布局之上并占位下推；GridLayout 根节点内联 100vh，此处以 !important 改为填满剩余高度 */}
      <div className="flex h-screen flex-col">
        <WelfareBanner hidden={hideNav} />
        <div className="min-h-0 flex-1 [&>div]:!h-full">
          <GridLayout
            container={hideNav ? 'fluid' : (route.container ?? 'fluid')}
            hideNav={hideNav}
            navStyle={{ background: 'var(--nav)' }}
            nav={(g) => <AppNav g={g} groups={sidebarGroups} active={active} onGo={goFromSidebar} brand="" logo={g.navOpen ? <LogoFull size={28} /> : <LogoMark size={32} />} header={(open, tip) => <SearchEntry open={open} tip={tip} />} footer={(open, tip) => <UserAvatar open={open} tip={tip} active={active === 'profile'} />} />}
          >
            {/* 二级页面或声明 collapseNav 的模块按「深层页面」处理：进入时收起导航 */}
            <NavAuto depth={(active !== 'inspiration' && sub.length) || route.collapseNav || hasAiReview ? 1 : 0} />
            {/* 切换空间：内容区骨架屏过渡后按新空间重新挂载页面 */}
            <div className={hasAiReview ? 'hidden' : 'contents'}>{switching ? <SpaceSkeleton /> : <Page key={space} />}</div>
            {hasAiReview && <AiTagReviewPage fromLabel={route.label} />}
            <WelfareModal />
          </GridLayout>
        </div>
      </div>
      <SearchPalette groups={groups} onGo={navigate} />
      </>}
      <FeedbackHost />
    </SearchTasks>
  )
}

/** 切换空间时的页面骨架屏：顶栏 + 指标行 + 卡片网格 */
function SpaceSkeleton() {
  return (
    <div aria-busy className="g-sec content-start pt-6">
      <div className="flex h-9 items-center justify-between" style={{ gridColumn: '1 / -1' }}>
        <span className="skeleton h-6 w-40 rounded-sm" />
        <span className="skeleton h-9 w-56 rounded-sm" />
      </div>
      <div className="grid grid-cols-3 gap-4" style={{ gridColumn: '1 / -1' }}>
        {[0, 1, 2].map((i) => <span key={i} className="skeleton h-28 rounded-lg" />)}
      </div>
      <div className="grid grid-cols-4 gap-4" style={{ gridColumn: '1 / -1' }}>
        {Array.from({ length: 8 }, (_, i) => <span key={i} className="skeleton aspect-video rounded-lg" />)}
      </div>
    </div>
  )
}
