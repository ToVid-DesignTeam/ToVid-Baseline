export interface NavAnchor {
  id: 'reasons' | 'scenes' | 'loop' | 'data-assets' | 'team' | 'case' | 'results'
  label: string
}

export const NAV_ANCHORS: NavAnchor[] = [
  { id: 'reasons', label: '选择理由' },
  { id: 'scenes', label: '核心场景' },
  { id: 'loop', label: '能力闭环' },
  { id: 'data-assets', label: '数据资产' },
  { id: 'team', label: '关于团队' },
  { id: 'case', label: '标杆实践' },
]

export interface PipelineNode {
  step: string
  title: string
  summary: string
  agentRole: string
  input: string
  deliverable: string
  telemetry: string
}

/** 首屏全链路控制台五个标准流转节点 */
export const HERO_PIPELINE: PipelineNode[] = [
  {
    step: '01',
    title: '洞察选题',
    summary: '爆款拆解与选题判断',
    agentRole: '选题 Agent · 编导 Agent',
    input: '抖音 / 小红书 / 快手近期高转化链接与行业榜单',
    deliverable: '结构化分镜拉片单 · 前 3 秒黄金钩子与可执行脚本方向',
    telemetry: '内置大健康 · 个护美妆爆款库 · 自动提取口播与画面骨架',
  },
  {
    step: '02',
    title: '产品卖点',
    summary: '商品资料转标准卖点卡',
    agentRole: '资产结构化引擎',
    input: '商品标题 · 详情页 · 多角度实拍图 · 音色与数字人档案',
    deliverable: '标准化商品卖点卡 · 角色 / 场景 / 道具一致性视觉锚点',
    telemetry: '五类资产自动归档 · 人物与产品跨镜头一致性锁定',
  },
  {
    step: '03',
    title: '内容创作',
    summary: '多路径批量产出成片',
    agentRole: '分镜 Agent · 生成 Agent · 剪辑 Agent',
    input: '分镜脚本 + 标准卖点卡 + 专属数字人 / 音色资产',
    deliverable: '可直接投放的高清成片 · 切片裂变矩阵 · 节点画布工作流',
    telemetry: '自主创作 · 元素工坊 · 逆向工坊 · 一键梦工厂 · 内置剪辑台',
  },
  {
    step: '04',
    title: '投放运营',
    summary: '素材关联千川与排期放量',
    agentRole: '投放协同与批量调度中心',
    input: '批量审核通过的成片矩阵与渠道投放计划',
    deliverable: '千川素材映射清单 · 团队任务排期表 · 广场优秀范例库',
    telemetry: '作品与投放计划一一绑定 · 统一任务队列跟踪全局产能',
  },
  {
    step: '05',
    title: '数据归因',
    summary: 'ROI 复盘反哺下一轮选题',
    agentRole: '校准 Agent · 经营驾驶舱',
    input: '千川曝光 · 点击率 · 完播率 · 支付 ROI 真实回传数据',
    deliverable: '高 ROI 爆款结构归因报告 · 下一轮优先复刻与迭代指令',
    telemetry: '自动定位高转化钩子与分镜 · 结论直连 01 洞察选题形成闭环',
  },
]

export interface CoreMetric {
  value: string
  unit: string
  label: string
  highlight?: boolean
}

/** 核心成果 6 项量化指标 */
export const CORE_METRICS: CoreMetric[] = [
  { value: '200', unit: '+', label: '企业客户' },
  { value: '3000', unit: '+', label: '创作账号' },
  { value: '100', unit: '+', label: '服务团队', highlight: true },
  { value: '95', unit: '%', label: '核心客户续约率', highlight: true },
  { value: '60', unit: '%', label: '单条人力成本节省' },
  { value: '200', unit: '+', label: '品类覆盖' },
]

export interface ProductModule {
  index: string
  shortTitle: string
  title: string
  positioning: string
  upstream: string
  deliverable: string
  downstream: string
  points: string[]
  metaLine: string
  route: string
  ctaLabel: string
}

/** 产品核心能力：五个模块一条链路 */
export const PRODUCT_MODULES: ProductModule[] = [
  {
    index: '01',
    shortTitle: '洞察选题',
    title: '洞察与选题',
    positioning: '在平台内直接完成“拍什么、怎么拍能爆”的科学决策',
    upstream: '行业趋势与竞品爆款链接',
    deliverable: '分镜拉片报告与带货脚本骨架',
    downstream: '直传 02 产品卖点匹配',
    points: [
      '内置抖音爆款库，覆盖大健康、个护美妆等高潜品类，近期爆款在站内直接看、直接拆',
      '支持粘贴抖音、小红书、快手等多平台链接，一键进入自动化拉片与结构拆解流程',
      '自动提取原片口播文案、节奏字幕与画面视觉元素，输出标准化分镜拆解表',
      '编导产线自动结合企业商品库与实时流量趋势，快速生成高转化带货短视频脚本',
    ],
    metaLine: '抖音爆款库 · 多平台链接直拆 · 口播字幕提取 · 编导脚本生成',
    route: 'inspiration',
    ctaLabel: '查看灵感与拆解工作台',
  },
  {
    index: '02',
    shortTitle: '产品卖点',
    title: '产品与卖点',
    positioning: '把零散的商品图文与模特资料，沉淀为可复用的标准“卖点卡”',
    upstream: '原始商品图文与品牌素材',
    deliverable: '结构化商品卖点卡与数字人资产库',
    downstream: '直传 03 多路径内容创作',
    points: [
      '资产库按电商业务语义精准分类：商品、数字人、场景、道具、参考图统一纳管',
      '单商品集中沉淀标准名称、核心介绍、差异化卖点、多角度白底/实拍图与文档资料',
      '数字人支持文生图生、真人与萌宠形象，支持绑定专属克隆音色与多套穿搭衍生形象',
      '场景与道具支持多角度画面一致性锁定，音色资产支持在线录制、上传与无缝替换',
    ],
    metaLine: '五维业务资产库 · 商品结构化卖点卡 · 数字人衍生形象 · 音色克隆绑定',
    route: 'assets',
    ctaLabel: '查看企业资产库',
  },
  {
    index: '03',
    shortTitle: '内容创作',
    title: '内容创作',
    positioning: '覆盖从单点精修到全自动流水线，多路径产出“可直接投放的成片”',
    upstream: '分镜脚本 + 商品卖点卡 + 数字人',
    deliverable: '高清带货成片与批量裂变切片',
    downstream: '直传 04 投放计划绑定',
    points: [
      '万象智作集成自主创作、元素工坊、逆向工坊、批量复刻、切片裂变与动作复刻六大路径',
      '一键梦工厂打通“脚本 → 视频 → 剪辑”全自动流水线，内置六名专职数字员工接力执勤',
      '万象画布提供节点式可视化工作流，配合百宝箱智能配乐、擦除与拆解满足进阶精修',
      '平台内置云端剪辑台，成片字幕、口播、配乐与镜头微调无需跳出拓影即可一站闭关',
    ],
    metaLine: '元素与逆向复刻 · 一键梦工厂 · 万象节点画布 · 内置云端剪辑台',
    route: 'smart-create',
    ctaLabel: '进入万象智作体验',
  },
  {
    index: '04',
    shortTitle: '投放运营',
    title: '投放运营',
    positioning: '打通内容生产与商业投流边界，把成片变成可追踪的投放计划',
    upstream: '待投放成片矩阵与排期需求',
    deliverable: '千川关联素材包与团队产能看板',
    downstream: '直传 05 真实转化数据归因',
    points: [
      '原生支持千川素材分析与账号关联，在同一界面查看成片投放消耗数据并即时盯盘调优',
      '我的作品与企业素材统一编目管理，支持按多维业务标签检索并沉淀内部优秀成片范例',
      '提供独立批量复刻调度菜单与全局统一任务队列，团队百条级并发出片进度一目了然',
      '核心创作与投流模块均内置实战教学指引，新入职运营与剪辑零基础也能快速上手达产',
    ],
    metaLine: '千川投放关联 · 作品与标签体系 · 批量并发队列 · 零门槛标准作业',
    route: 'ad-compass',
    ctaLabel: '查看投放罗盘',
  },
  {
    index: '05',
    shortTitle: '数据归因',
    title: '数据与归因',
    positioning: '精准复盘“哪条爆了、为什么爆”，让每一次投放都反哺下一轮产能',
    upstream: '千川及多渠道真实转化表现',
    deliverable: 'ROI 归因诊断与高转化复刻指令',
    downstream: '回流至 01 驱动下一轮选题',
    points: [
      '企业运营驾驶舱全景统计团队任务达成率、成员作品产出效率与渠道整体投放回报',
      '千川曝光、点击与支付 ROI 数据自动穿透关联至具体成片、复刻模板与分镜元素',
      '系统按自定义数据阈值自动为爆款与高转化素材打标，主动提醒并推荐下一步放量动作',
      '复盘沉淀的黄金前 3 秒、优势卖点与高转化分镜直接回流选题与脚本库，形成正向增长飞轮',
    ],
    metaLine: '企业经营驾驶舱 · 素材级 ROI 穿透 · 自动数据打标 · 策略闭环回流',
    route: 'cockpit',
    ctaLabel: '查看企业驾驶舱',
  },
]

export interface LoopStage {
  step: string
  char: string
  tag: string
  title: string
  desc: string
  verdict: string
}

/** 交付闭环：算 → 做 → 存 → 调 */
export const CLOSED_LOOP_STEPS: LoopStage[] = [
  {
    step: '01',
    char: '算',
    tag: '方向',
    title: '先定该做什么，再动手',
    desc: '拍什么品类、切哪个痛点、面向谁说、何时放量一次算清，直接输出团队可执行的内容排期判断。',
    verdict: '输出可执行判断 · 非静态数据看板',
  },
  {
    step: '02',
    char: '做',
    tag: '产能',
    title: '把一条内容产线跑通',
    desc: '选题、编导、分镜、生成、剪辑、校准六个数字员工自动接力，日均产能不再受限于单兵状态。',
    verdict: '工业化稳定日产 · 告别灵感抽卡',
  },
  {
    step: '03',
    char: '存',
    tag: '积累',
    title: '让每次产出变成下次原料',
    desc: '验证有效的脚本骨架、商品卖点、数字人形象与成片结构化入库，新片直接调用成熟资产组合。',
    verdict: '沉淀组织级资产 · 拒绝散落文件',
  },
  {
    step: '04',
    char: '调',
    tag: '进化',
    title: '用真实结果修正下一轮',
    desc: '投放端消耗与支付 ROI 实时回传，告诉团队该放大哪类钩子、收敛哪类无效镜头，持续校准模型。',
    verdict: '跑得越多越懂业务 · 判断持续进化',
  },
]

export interface SystemPillar {
  icon: 'arch' | 'fde' | 'compliance'
  title: string
  sub: string
  desc: string
  meta: string
}

/** 系统底座三大等高卡片 */
export const SYSTEM_PILLARS: SystemPillar[] = [
  {
    icon: 'arch',
    title: 'AI 原生三层架构',
    sub: '模型层 · Agent 层 · 工程层 100% 自研产线',
    desc: '并非在旧剪辑工具上外挂 AI 插件，而是从底层按推理与并发产线重构：模型层主流大模型全量接入并按成本与画质智能分档；Agent 层由六名数字员工沉淀可复用 Skill；工程层具备千万级并发架构经验，支撑大促峰值批量出片。',
    meta: '多模型分档调度 · 六大数字员工 Skill · 千万级并发工程底座',
  },
  {
    icon: 'fde',
    title: 'FDE 常驻前线工程师交付',
    sub: 'Forward Deployed Engineer · 驻场建线与陪跑',
    desc: '我们交付的不是账号密码，而是一条跑通的专属产线。FDE 前线工程师直接深入客户业务现场，1 对 1 梳理“拍什么、怎么写、怎么审、怎么投”，将优秀编导经验固化为 Agent 规则，并在上线后随投放数据持续陪跑迭代。',
    meta: '1 对 1 业务梳理 · 经验转化为 Agent 规则 · 持续陪跑调优',
  },
  {
    icon: 'compliance',
    title: '企业级合规与集成生态',
    sub: '资产与缓存分离管控 · 深度对接 WorkBuddy',
    desc: '严格遵循国内数据安全与隐私审核规范，区分企业永久沉淀资产与临时生成缓存，用户核心资产数据留存 ≥ 6 个月；支持多角色权限与空间隔离管控，并深度对接 WorkBuddy，无缝串联创意策划、生产进度与经营复盘全链路。',
    meta: '数据留存 ≥ 6 个月 · 企业级权限隔离 · 深度对接 WorkBuddy',
  },
]

export interface DataAssetItem {
  code: string
  icon: 'product' | 'viral' | 'roi' | 'works' | 'creator' | 'skill'
  title: string
  desc: string
  count: number
  stage: string
  ratio: number
}

/** 数据资产：6 大类电商内容燃料数据（示例占位规模合计 56,400,000 条） */
export const DATA_ASSETS: DataAssetItem[] = [
  {
    code: '01',
    icon: 'product',
    title: '商品与素材数据',
    desc: '商品标题、详情、卖点、主图与视频素材的结构化解析结果',
    count: 18_600_000,
    stage: '产品卖点',
    ratio: 76,
  },
  {
    code: '02',
    icon: 'viral',
    title: '爆款内容数据',
    desc: '内置抖音爆款库与多平台链接拆解，沉淀选题、脚本骨架、镜头结构及其播放与转化表现',
    count: 6_420_000,
    stage: '洞察选题',
    ratio: 52,
  },
  {
    code: '03',
    icon: 'roi',
    title: '投放归因数据',
    desc: '从千川等投放平台回传的曝光、点击、成交数据，支撑 ROI 归因与模型校准',
    count: 24_500_000,
    stage: '数据归因',
    ratio: 92,
  },
  {
    code: '04',
    icon: 'works',
    title: '成片与账号资产',
    desc: '平台沉淀的历史成片、数字人形象与账号运营数据，可检索可复用',
    count: 3_850_000,
    stage: '投放运营',
    ratio: 42,
  },
  {
    code: '05',
    icon: 'creator',
    title: '达人与音效数据',
    desc: '达人合作记录、内容风格与履约表现，以及可克隆的音色与音效素材',
    count: 2_180_000,
    stage: '内容创作',
    ratio: 34,
  },
  {
    code: '06',
    icon: 'skill',
    title: '经验与模板数据',
    desc: '爆款拆解结论、提示词、约束词与成功案例，以及模板 / Skill 库，供团队复用',
    count: 850_000,
    stage: '全链路复用',
    ratio: 26,
  },
]

export const DATA_ASSETS_TOTAL = DATA_ASSETS.reduce((sum, item) => sum + item.count, 0)

/** 印尼 TidakTidur 联合落地实景图（Photo by Brands&People on Unsplash） */
export const CASE_STUDY_PHOTO =
  'https://images.unsplash.com/photo-1612544409025-e1f6a56c1152?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'

export interface FooterGroup {
  title: string
  links: { label: string; anchor?: NavAnchor['id']; route?: string; action?: 'demo' }[]
}

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: '能力与架构',
    links: [
      { label: '核心场景', anchor: 'scenes' },
      { label: '能力闭环', anchor: 'loop' },
      { label: '数据资产', anchor: 'data-assets' },
      { label: '标杆实践', anchor: 'case' },
    ],
  },
  {
    title: '业务与实践',
    links: [
      { label: '万象智作', route: 'smart-create' },
      { label: '万象画布', route: 'canvas' },
      { label: '投放罗盘', route: 'ad-compass' },
      { label: '企业驾驶舱', route: 'cockpit' },
    ],
  },
  {
    title: '关于与服务',
    links: [
      { label: '关于团队', anchor: 'team' },
      { label: '预约产品演示', action: 'demo' },
    ],
  },
]
