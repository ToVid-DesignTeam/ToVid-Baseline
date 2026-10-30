import type { ComponentType, ReactNode } from 'react'
import { WxAdCompass, WxAssetLibrary, WxCanvasStudio, WxDreamFactory, WxFeaturedWorks, WxInspirationHub, WxMyWorks, WxSmartCreate, WxToolbox } from '@/aurora-kit'
import { PAGE_SKELETONS } from '@/components/skeleton/PageSkeletons'
import InspirationPage from '@/pages/inspiration'
import FeaturedPage from '@/pages/featured'
import AssetsPage from '@/pages/assets'
import SmartCreatePage from '@/pages/smart-create'
import CanvasPage from '@/pages/canvas'
import DreamFactoryPage from '@/pages/dream-factory'
import ToolboxPage from '@/pages/toolbox'
import WorksPage from '@/pages/works'
import AdCompassPage from '@/pages/ad-compass'
import ProfilePage from '@/pages/profile'
import LoginPage from '@/pages/login'
import LandingPage from '@/pages/landing'
import RechargePage from '@/pages/recharge'

type IconProps = { size: number; className: string }

export type AppRoute = {
  /** 路由 id，同时作为 URL 路径：#/<id> */
  id: string
  label: string
  /** 导航英文名 */
  en: string
  /** 所属导航分组 id，见 navGroups */
  group: string
  icon: (p: IconProps) => ReactNode
  component: ComponentType
  /** 页面容器：表单 / 详情 / 列表类 constrained（限宽），看板类 fluid；默认 fluid */
  container?: 'fluid' | 'constrained'
  /** 进入时自动收起左侧导航（数据密集的看板类页面，如投放罗盘；个人中心）；离开回到一级页面时按宽屏规则自动展开 */
  collapseNav?: boolean
  /** 一级页面专属 1:1 结构骨架屏组件 */
  skeleton?: ComponentType
  /** 路由级初始加载拦截器（首次进入加载模块与初始数据；已就绪路由 < 200ms 瞬时完成） */
  load?: () => Promise<unknown>
}

/** 导航分组：对应平台流程 找灵感 → 做内容 → 投出去 */
export const navGroups = [
  { id: 'discover', label: '找灵感' },
  { id: 'create', label: '做内容' },
  { id: 'deliver', label: '投出去' },
]

const LOADERS: Record<string, () => Promise<unknown>> = {
  inspiration: () => import('@/pages/inspiration'),
  featured: () => import('@/pages/featured'),
  assets: () => import('@/pages/assets'),
  'smart-create': () => import('@/pages/smart-create'),
  canvas: () => import('@/pages/canvas'),
  'dream-factory': () => import('@/pages/dream-factory'),
  toolbox: () => import('@/pages/toolbox'),
  works: () => import('@/pages/works'),
  'ad-compass': () => import('@/pages/ad-compass'),
  profile: () => import('@/pages/profile'),
  recharge: () => import('@/pages/recharge'),
}

/** 记录已完成首次初始数据加载的一级路由：首次切换展示专属骨架屏，再次访问 < 200ms 瞬时直出不闪屏 */
const initializedRoutes = new Set<string>()

function createRouteLoader(id: string) {
  const imp = LOADERS[id]
  if (!imp) return undefined
  return async () => {
    if (initializedRoutes.has(id)) {
      await imp()
      return
    }
    await Promise.all([imp(), new Promise((resolve) => setTimeout(resolve, 420))])
    initializedRoutes.add(id)
  }
}

/** 全局路由表：新增模块只需在这里追加一项 */
const RAW_ROUTES: AppRoute[] = [
  { id: 'inspiration', en: 'Inspiration', group: 'discover', label: '灵感中心', icon: (p) => <WxInspirationHub {...p} />, component: InspirationPage },
  { id: 'featured', en: 'Featured', group: 'discover', label: '精选作品', icon: (p) => <WxFeaturedWorks {...p} />, component: FeaturedPage },
  { id: 'assets', en: 'Assets', group: 'discover', label: '资产库', icon: (p) => <WxAssetLibrary {...p} />, component: AssetsPage },
  { id: 'smart-create', en: 'Create', group: 'create', label: '万象智作', icon: (p) => <WxSmartCreate {...p} />, component: SmartCreatePage },
  { id: 'canvas', en: 'Canvas', group: 'create', label: '万象画布', icon: (p) => <WxCanvasStudio {...p} />, component: CanvasPage, container: 'constrained' },
  { id: 'dream-factory', en: 'Dream Factory', group: 'create', label: '一键梦工厂', icon: (p) => <WxDreamFactory {...p} />, component: DreamFactoryPage },
  { id: 'toolbox', en: 'Toolbox', group: 'create', label: '百宝箱', icon: (p) => <WxToolbox {...p} />, component: ToolboxPage },
  { id: 'works', en: 'Works', group: 'deliver', label: '我的作品', icon: (p) => <WxMyWorks {...p} />, component: WorksPage },
  { id: 'ad-compass', en: 'Ads', group: 'deliver', label: '投放罗盘', icon: (p) => <WxAdCompass {...p} />, component: AdCompassPage, collapseNav: true },
  // 不属于任何导航分组：仅通过用户卡片进入
  { id: 'profile', en: 'Profile', group: 'account', label: '个人中心', icon: () => null, component: ProfilePage, container: 'constrained', collapseNav: true },
  // 充值中心：用户卡片「开通 / 升级会员」「充值」进入
  { id: 'recharge', en: 'Recharge', group: 'account', label: '充值中心', icon: () => null, component: RechargePage },
  // 全屏页面：不显示导航（见 App 的 FULLSCREEN）
  { id: 'login', en: 'Login', group: 'account', label: '登录', icon: () => null, component: LoginPage },
  { id: 'landing', en: 'Landing', group: 'account', label: '产品官网', icon: () => null, component: LandingPage },
]

export const routes: AppRoute[] = RAW_ROUTES.map((r) => ({
  ...r,
  skeleton: PAGE_SKELETONS[r.id],
  load: createRouteLoader(r.id),
}))

/** 系统入口：空路径（首次载入）及无效路径都回退到落地页 */
export const DEFAULT_ROUTE = 'landing'

/** 全屏独立页面：不渲染 GridLayout 与左侧导航 */
export const FULLSCREEN = ['login', 'landing']
