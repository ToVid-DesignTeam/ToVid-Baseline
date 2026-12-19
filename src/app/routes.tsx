import type { ComponentType, ReactNode } from 'react'
import { Clapperboard, Database, Flame, GraduationCap, LayoutDashboard, WxAdCompass, WxAssetLibrary, WxCanvasStudio, WxDreamFactory, WxFeaturedWorks, WxInspirationHub, WxMyWorks, WxSmartCreate, WxToolbox } from '@/aurora-kit'
import InspirationPage from '@/pages/inspiration'
import KnowledgePage from '@/pages/knowledge'
import DirectorPage from '@/pages/director'
import FeaturedPage from '@/pages/featured'
import { AcademyPage, FormulaPage } from '@/pages/community'
import AssetsPage from '@/pages/assets'
import SmartCreatePage from '@/pages/smart-create'
import CanvasPage from '@/pages/canvas'
import DreamFactoryPage from '@/pages/dream-factory'
import ToolboxPage from '@/pages/toolbox'
import WorksPage from '@/pages/works'
import AdCompassPage from '@/pages/ad-compass'
import CockpitPage from '@/pages/cockpit'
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
}

/** 导航分组：对应平台流程 找灵感 → 做内容 → 投出去，其后为社区 */
export const navGroups = [
  { id: 'discover', label: '找灵感' },
  { id: 'create', label: '做内容' },
  { id: 'deliver', label: '投出去' },
  { id: 'community', label: '社区' },
]

/** 全局路由表：新增模块只需在这里追加一项 */
export const routes: AppRoute[] = [
  { id: 'inspiration', en: 'Inspiration', group: 'discover', label: '灵感中心', icon: (p) => <WxInspirationHub {...p} />, component: InspirationPage },
  { id: 'formula', en: 'Formula', group: 'discover', label: '爆款公式', icon: (p) => <Flame {...p} />, component: FormulaPage },
  { id: 'assets', en: 'Assets', group: 'discover', label: '资产库', icon: (p) => <WxAssetLibrary {...p} />, component: AssetsPage },
  { id: 'knowledge-base', en: 'Knowledge Base', group: 'discover', label: '万象智库', icon: (p) => <Database {...p} />, component: KnowledgePage, container: 'constrained' },
  { id: 'director-workflow', en: 'Director', group: 'create', label: '编导产线', icon: (p) => <Clapperboard {...p} />, component: DirectorPage },
  { id: 'smart-create', en: 'Create', group: 'create', label: '万象智作', icon: (p) => <WxSmartCreate {...p} />, component: SmartCreatePage },
  { id: 'canvas', en: 'Canvas', group: 'create', label: '万象画布', icon: (p) => <WxCanvasStudio {...p} />, component: CanvasPage, container: 'constrained' },
  { id: 'dream-factory', en: 'Dream Factory', group: 'create', label: '一键梦工厂', icon: (p) => <WxDreamFactory {...p} />, component: DreamFactoryPage },
  { id: 'toolbox', en: 'Toolbox', group: 'create', label: '百宝箱', icon: (p) => <WxToolbox {...p} />, component: ToolboxPage },
  { id: 'works', en: 'Works', group: 'deliver', label: '我的作品', icon: (p) => <WxMyWorks {...p} />, component: WorksPage },
  { id: 'ad-compass', en: 'Ads', group: 'deliver', label: '投放罗盘', icon: (p) => <WxAdCompass {...p} />, component: AdCompassPage, collapseNav: true },
  // 企业驾驶舱：二级页面，进入时隐藏导航（见 App 的 hideNav）
  { id: 'cockpit', en: 'Cockpit', group: 'deliver', label: '企业驾驶舱', icon: (p) => <LayoutDashboard {...p} />, component: CockpitPage },
  // 社区：电商智能体学院 · 电商技能商店· 精选作品
  { id: 'academy', en: 'Academy', group: 'community', label: '电商智能体学院', icon: (p) => <GraduationCap {...p} />, component: AcademyPage, container: 'constrained' },
  { id: 'featured', en: 'Featured', group: 'community', label: '精选作品', icon: (p) => <WxFeaturedWorks {...p} />, component: FeaturedPage },
  // 不属于任何导航分组：仅通过用户卡片进入
  { id: 'profile', en: 'Profile', group: 'account', label: '个人中心', icon: () => null, component: ProfilePage, container: 'constrained', collapseNav: true },
  // 充值中心：用户卡片「开通 / 升级会员」「充值」进入
  { id: 'recharge', en: 'Recharge', group: 'account', label: '充值中心', icon: () => null, component: RechargePage },
  // 全屏页面：不显示导航（见 App 的 FULLSCREEN）
  { id: 'login', en: 'Login', group: 'account', label: '登录', icon: () => null, component: LoginPage },
  { id: 'landing', en: 'Landing', group: 'account', label: '产品官网', icon: () => null, component: LandingPage },
]

/** 系统入口：空路径（首次载入）及无效路径都回退到落地页 */
export const DEFAULT_ROUTE = 'landing'

/** 全屏独立页面：不渲染 GridLayout 与左侧导航 */
export const FULLSCREEN = ['login', 'landing']
