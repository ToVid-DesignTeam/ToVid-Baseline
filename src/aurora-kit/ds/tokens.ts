export type Swatch = { name: string; token: string; dark: string; light: string; use: string }

export const colorGroups: { group: string; items: Swatch[] }[] = [
  {
    group: '背景 / Background',
    items: [
      { name: 'Canvas', token: '--bg', dark: '#0E0E11', light: '#F6F6F8', use: '页面底色' },
      { name: 'Surface', token: '--surface', dark: '#16161A', light: '#FFFFFF', use: '卡片、侧边栏' },
      { name: 'Surface 2', token: '--surface-2', dark: '#1D1D22', light: '#F0F0F4', use: '输入框、悬停层' },
      { name: 'Surface 3', token: '--surface-3', dark: '#26262C', light: '#E6E6EC', use: '激活、骨架屏' },
    ],
  },
  {
    group: '强调 / Accent',
    items: [
      { name: 'Violet 500', token: '--accent', dark: '#8261FF', light: '#7650FF', use: '主按钮、选中、链接' },
      { name: 'Violet 400', token: '--accent-hover', dark: '#9479FF', light: '#8664FF', use: '主按钮悬停' },
      { name: 'Violet 600', token: '--accent-press', dark: '#6C4CF0', light: '#5F3BE8', use: '主按钮按下' },
      { name: 'Blue', token: '--blue', dark: '#3D7BFF', light: '#2F6BF0', use: '渐变终点、信息' },
      { name: 'Pink', token: '--pink', dark: '#FF5FA2', light: '#F04A91', use: '促销、热门标记' },
    ],
  },
  {
    group: '文本 / Text',
    items: [
      { name: 'Primary', token: '--fg', dark: '#FFFFFF', light: '#0E0E11', use: '标题、正文' },
      { name: 'Secondary', token: '--fg-2', dark: '#A3A3AD', light: '#5B5B66', use: '描述、元信息' },
      { name: 'Tertiary', token: '--fg-3', dark: '#6C6C76', light: '#8E8E99', use: '占位符、禁用' },
    ],
  },
  {
    group: '边框 / Border',
    items: [
      { name: 'Line', token: '--line', dark: '#2A2A31', light: '#E4E4EA', use: '分割线、卡片描边' },
      { name: 'Line Strong', token: '--line-2', dark: '#393941', light: '#D2D2DA', use: '输入框、悬停描边' },
    ],
  },
  {
    group: '状态 / Status',
    items: [
      { name: 'Success', token: '--success', dark: '#2FC77E', light: '#1FAE69', use: '成功、已购买' },
      { name: 'Warning', token: '--warning', dark: '#FFB547', light: '#E8960F', use: '提醒、待处理' },
      { name: 'Danger', token: '--danger', dark: '#FF4D5E', light: '#EF3347', use: '错误、删除' },
    ],
  },
]

export const typeScale = [
  { px: 48, name: 'Display', weight: 800, lh: 1.05, ls: '-0.035em', use: '首页 Hero 标题' },
  { px: 40, name: 'H1', weight: 700, lh: 1.1, ls: '-0.03em', use: '页面主标题' },
  { px: 32, name: 'H2', weight: 700, lh: 1.15, ls: '-0.025em', use: '区块标题' },
  { px: 24, name: 'H3', weight: 700, lh: 1.25, ls: '-0.02em', use: '产品详情标题' },
  { px: 20, name: 'H4', weight: 600, lh: 1.3, ls: '-0.015em', use: '弹窗、卡片组标题' },
  { px: 16, name: 'Body L', weight: 500, lh: 1.5, ls: '-0.01em', use: '导语、强调正文' },
  { px: 14, name: 'Body', weight: 500, lh: 1.5, ls: '-0.005em', use: '默认正文、按钮' },
  { px: 13, name: 'Body S', weight: 500, lh: 1.45, ls: '0', use: '卡片标题、菜单' },
  { px: 12, name: 'Caption', weight: 500, lh: 1.4, ls: '0', use: '作者、价格元信息' },
  { px: 11, name: 'Overline', weight: 600, lh: 1.3, ls: '0.06em', use: '分组标签（大写）' },
  { px: 10, name: 'Micro', weight: 700, lh: 1.2, ls: '0.04em', use: '徽标、角标' },
]

export const spacing = [2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80]

export const radii = [
  { v: 4, name: 'xs', use: '徽标、角标、标签、小按钮、复选框' },
  { v: 8, name: 'sm', use: '按钮、输入框、搜索框' },
  { v: 12, name: 'md', use: '资源卡片' },
  { v: 16, name: 'lg', use: '弹窗、大卡片' },
  { v: 20, name: 'xl', use: 'Hero 区块、预览容器' },
  { v: 999, name: 'pill', use: '导航胶囊、头像、开关' },
]

export const shadows = [
  { name: 'Level 0', css: 'none', use: '平铺内容，仅描边' },
  { name: 'Level 1', css: 'var(--shadow-1)', use: '输入框、小按钮' },
  { name: 'Level 2', css: 'var(--shadow-2)', use: '静态卡片' },
  { name: 'Level 3', css: 'var(--shadow-3)', use: '卡片悬停、下拉菜单' },
  { name: 'Level 4', css: 'var(--shadow-4)', use: '弹窗、浮层' },
  { name: 'Glow', css: 'var(--shadow-glow)', use: '主按钮悬停光晕' },
  { name: 'Freeze L', css: 'var(--shadow-freeze-l)', use: '表格左侧冻结列（右侧有被遮挡内容时）' },
  { name: 'Freeze R', css: 'var(--shadow-freeze-r)', use: '表格右侧冻结列（左侧有被遮挡内容时）' },
]

export const gradients = [
  { name: 'Brand Aurora', css: 'linear-gradient(135deg, #8261FF 0%, #3D7BFF 100%)', stops: ['#8261FF', '#3D7BFF'], angle: '135°', use: '品牌主渐变、专业版标记' },
  { name: 'Button Violet', css: 'linear-gradient(180deg, #9479FF 0%, #7650FF 100%)', stops: ['#9479FF', '#7650FF'], angle: '180°', use: '主按钮立体填充' },
  { name: 'All-Access', css: 'linear-gradient(90deg, #FF5FA2 0%, #8261FF 50%, #3D7BFF 100%)', stops: ['#FF5FA2', '#8261FF', '#3D7BFF'], angle: '90°', use: '全站会员、文字渐变' },
  { name: 'Sunset Promo', css: 'linear-gradient(120deg, #FFB547 0%, #FF5FA2 100%)', stops: ['#FFB547', '#FF5FA2'], angle: '120°', use: '促销横幅、折扣标记' },
  { name: 'Mint Fresh', css: 'linear-gradient(135deg, #2FC77E 0%, #3D7BFF 100%)', stops: ['#2FC77E', '#3D7BFF'], angle: '135°', use: '免费资源、新品' },
  { name: 'Hero Glow', css: 'radial-gradient(60% 80% at 50% 0%, rgba(130,97,255,0.45) 0%, rgba(14,14,17,0) 70%), #0E0E11', stops: ['rgba(130,97,255,.45)', '#0E0E11'], angle: 'radial · top', use: '首页 Hero 背景光晕' },
  { name: 'Surface Fade', css: 'linear-gradient(180deg, #1D1D22 0%, #0E0E11 100%)', stops: ['#1D1D22', '#0E0E11'], angle: '180°', use: '卡片底部遮罩、区块过渡' },
  { name: 'Glass Edge', css: 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 100%)', stops: ['rgba(255,255,255,.16)', 'rgba(255,255,255,.02)'], angle: '135°', use: '玻璃拟态描边高光' },
]

export const motion = [
  { name: 'Fast', ms: 150, ease: 'cubic-bezier(0.25, 0.8, 0.25, 1)', use: '颜色、透明度、图标' },
  { name: 'Base', ms: 200, ease: 'cubic-bezier(0.25, 0.8, 0.25, 1)', use: '按钮、输入框、悬停' },
  { name: 'Moderate', ms: 300, ease: 'cubic-bezier(0.25, 0.8, 0.25, 1)', use: '卡片抬升、下拉菜单' },
  { name: 'Spring', ms: 400, ease: 'cubic-bezier(0.34, 1.56, 0.64, 1)', use: '点赞、开关、微交互' },
  { name: 'Page', ms: 320, ease: 'cubic-bezier(0.25, 0.8, 0.25, 1)', use: '页面 / 视图切换' },
]

export type SectionId =
  | 'overview'
  | 'colors'
  | 'type'
  | 'spacing'
  | 'radius'
  | 'shadow'
  | 'gradient'
  | 'motion'
  | 'buttons'
  | 'forms'
  | 'cards'
  | 'nav'
  | 'table'
  | 'tree'
  | 'steps'
  | 'loading'
  | 'modal'
  | 'canvas'
  | 'login'
  | 'grid'
  | 'scroll'
  | 'icons'
  | 'topbar'
  | 'feedback'
  | 'charts'

export const sections: { id: SectionId; label: string; en: string; desc: string; group: string }[] = [
  { id: 'overview', label: '概览', en: 'Overview', group: '基础', desc: '深色优先、内容为王的数字资源市场视觉基调，以及驱动整套规范的设计原则。' },
  { id: 'grid', label: '栅格', en: 'Grid', group: '基础', desc: '24 列 · 16px 槽宽 · 240/64 导航的 SaaS 栅格。全站页面均以此为外框，下方数值随当前视口实时计算。' },
  { id: 'colors', label: '颜色', en: 'Colors', group: '基础', desc: '中性灰阶承载内容，紫罗兰作为唯一品牌强调色。深浅两套主题一一对应，点击色块复制 Hex。' },
  { id: 'type', label: '字体', en: 'Typography', group: '基础', desc: '思源黑体（Source Han Sans）单一字族，通过字重与负字距建立层级。10–48px 共 11 级字阶。' },
  { id: 'icons', label: '图标', en: 'Icons', group: '基础', desc: '内置于规范的线性 / 面性图标库，不外链任何图标库。线宽随尺寸按规范自动取值，可实时搜索并预览尺寸、颜色与风格。' },
  { id: 'spacing', label: '间距', en: 'Spacing', group: '基础', desc: '4px 基础网格，组件内部 8/12/16，区块之间 32–80。' },
  { id: 'radius', label: '圆角', en: 'Radius', group: '基础', desc: '克制的圆角阶梯：交互控件 8px，资源卡片 12px，弹窗 16px，Hero 20px，导航使用胶囊形。' },
  { id: 'shadow', label: '阴影', en: 'Elevation', group: '基础', desc: '深色模式以描边与表面亮度分层，阴影只在悬停与浮层时出现。' },
  { id: 'gradient', label: '渐变', en: 'Gradients', group: '基础', desc: '紫→蓝为品牌主渐变，用于会员、主按钮与 Hero 光晕。点击渐变块复制 CSS。' },
  { id: 'motion', label: '动效', en: 'Motion', group: '基础', desc: '短促、克制的过渡：150–300ms，统一使用 ease-out 曲线，微交互带轻微回弹。' },
  { id: 'scroll', label: '滚动', en: 'Scrolling', group: '基础', desc: '默认隐藏滚动条但保留滚动；需要时仅在悬停时显示。滚轮、拖拽内容与滚动按钮作为滚动条以外的默认交互。' },
  { id: 'buttons', label: '按钮', en: 'Buttons', group: '组件', desc: '主 / 次 / 幽灵 / 危险四种语义，三种尺寸，完整的悬停、聚焦、激活、禁用状态。' },
  { id: 'forms', label: '表单', en: 'Forms', group: '组件', desc: '填充式输入控件，聚焦时紫色描边 + 柔光环，错误态使用红色描边与提示。' },
  { id: 'cards', label: '卡片', en: 'Cards', group: '组件', desc: '资源卡片以预览图为主角，信息卡片与任务卡片保持同样的表面与描边语言。' },
  { id: 'nav', label: '导航', en: 'Navigation', group: '组件', desc: '顶部应用栏、面包屑、选项卡、分页与搜索框。' },
  { id: 'topbar', label: '顶栏', en: 'Top bar', group: '组件', desc: '内容区页面顶栏：按层级显示页面名称、面包屑或返回 + 步骤条，右侧为页面操作。静止透明，滚动后吸顶毛玻璃。' },
  { id: 'table', label: '表格', en: 'Table', group: '组件', desc: '普通、冻结列、多行、行内编辑四种表格。表头与行以细分割线组织密集数据，右侧固定操作列。' },
  { id: 'tree', label: '目录树', en: 'Tree', group: '组件', desc: '节点由图标 + 名称构成：普通目录树、带增删改查操作的目录树、带复选框的可选中目录树。' },
  { id: 'steps', label: '步骤条', en: 'Steps', group: '组件', desc: '四个信息层级的步骤条：仅步骤数、显示具体步骤、图标 + 具体步骤、具体进度。均支持完成、进行中、待办与出错状态。' },
  { id: 'loading', label: '加载', en: 'Loading', group: '组件', desc: '按等待时长选择加载形式：局部组件 Loading、流程阻断式 Loading、带工作流程的 Loading 与骨架屏。' },
  { id: 'charts', label: '图表', en: 'Charts', group: '组件', desc: '折线、区域、柱状、饼、玫瑰、雷达、散点、K 线、盒须、热力、仪表盘、关系与地理坐标图。统一色板、坐标轴与悬浮提示。' },
  { id: 'feedback', label: '信息反馈', en: 'Feedback', group: '组件', desc: '全局提示、站内消息通知、需确认站内提醒与活动信息卡片。全站信息反馈统一由此规范与 API 实现。' },
  { id: 'modal', label: '弹窗', en: 'Modal', group: '组件', desc: '确认、表单、信息展示与媒体预览四类弹窗。遮罩模糊 + 缩放淡入，Esc / 点击遮罩关闭，打开时锁定页面滚动。' },
  { id: 'canvas', label: '画板', en: 'Canvas', group: '界面', desc: 'AI 工作流节点画布：以节点组合生成文案、图片与视频。参考 ComfyUI、React Flow 等产品的通用模式，全部使用设计系统语义化令牌。' },
  { id: 'login', label: '登录页', en: 'Sign in', group: '界面', desc: 'AI 视频生成工具登录页：品牌展示区 + 登录卡片，支持手机验证码与账号密码两种方式。布局、颜色、阴影与动效全部引用设计系统语义化令牌。' },
]
