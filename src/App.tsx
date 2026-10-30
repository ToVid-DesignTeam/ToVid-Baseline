import { AppNav, FeedbackHost, WxLogoFullDark, WxLogoFullLight, WxLogoMarkDark, WxLogoMarkLight, type NavGroup } from './aurora-kit'
import { GridLayout } from './aurora-kit/grid-kit'
import { DEFAULT_ROUTE, FULLSCREEN, navGroups, routes } from './app/routes'
import { navigate, useRoute, useSubPath } from './app/router'
import NavAuto from './app/NavAuto'
import UserAvatar from './app/UserAvatar'
import { useTheme } from './app/theme'
import WelfareBanner from './app/welfare/Banner'
import WelfareModal from './app/welfare/WelfareModal'
import RouteSkeletonBoundary from './components/skeleton/RouteSkeletonBoundary'

const groups: NavGroup[] = navGroups.map((grp) => ({
  ...grp,
  items: routes.filter((r) => r.group === grp.id).map(({ id, label, en, icon }) => ({ id, label, en, icon })),
}))

/** 深色主题用浅色 LOGO，浅色主题用深色 LOGO */
const LOGOS = {
  dark: { full: WxLogoFullLight, mark: WxLogoMarkLight },
  light: { full: WxLogoFullDark, mark: WxLogoMarkDark },
}

export default function App() {
  const theme = useTheme()
  const { full: LogoFull, mark: LogoMark } = LOGOS[theme]
  const active = useRoute(DEFAULT_ROUTE, routes.map((r) => r.id))
  const sub = useSubPath()
  const route = routes.find((r) => r.id === active)!
  const Page = route.component
  if (FULLSCREEN.includes(active))
    return (
      <>
        <Page />
        <FeedbackHost />
      </>
    )
  // 画布编辑器等全屏页面完全隐藏导航
  const hideNav = active === 'canvas' && sub[0] === 'edit'
  return (
    <>
      {/* 新人福利横幅位于全局布局之上并占位下推；GridLayout 根节点内联 100vh，此处以 !important 改为填满剩余高度 */}
      <div className="flex h-screen flex-col">
        <WelfareBanner hidden={hideNav} />
        <div className="min-h-0 flex-1 [&>div]:!h-full">
          <GridLayout
            container={hideNav ? 'fluid' : (route.container ?? 'fluid')}
            hideNav={hideNav}
            navStyle={{ background: 'var(--nav)' }}
            nav={(g) => <AppNav g={g} groups={groups} active={active} onGo={navigate} brand="" logo={g.navOpen ? <LogoFull size={28} /> : <LogoMark size={32} />} footer={(open, tip) => <UserAvatar open={open} tip={tip} active={active === 'profile'} />} />}
          >
            {/* 二级页面或声明 collapseNav 的模块按「深层页面」处理：进入时收起导航 */}
            <NavAuto depth={sub.length || route.collapseNav ? 1 : 0} />
            <RouteSkeletonBoundary
              routeId={active}
              hasSub={sub.length > 0}
              Page={Page}
              Skeleton={route.skeleton}
              load={route.load}
            />
            <WelfareModal />
          </GridLayout>
        </div>
      </div>
      <FeedbackHost />
    </>
  )
}
