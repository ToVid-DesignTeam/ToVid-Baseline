export type CourseCategory = 'AI 视频' | '短片创作' | '工作流'
export type CourseLevel = '零基础入门' | '进阶提升' | '实战专精'

export interface CourseLesson {
  id: string
  index: string
  title: string
  duration: string
  seconds: number
  summary: string
  keyPoints: string[]
}

export interface Course {
  id: string
  orderCode: string
  title: string
  subtitle: string
  category: CourseCategory
  level: CourseLevel
  instructor: string
  instructorRole: string
  durationText: string
  totalMinutes: number
  price: number
  originalPrice: number
  learners: number
  cover: string
  outcomes: string[]
  audience: string[]
  lessons: CourseLesson[]
}

export const ACADEMY_CATEGORIES: ('全部' | CourseCategory)[] = ['全部', 'AI 视频', '短片创作', '工作流']

export const CATEGORY_TONE: Record<CourseCategory, 'blue' | 'pink' | 'accent'> = {
  'AI 视频': 'blue',
  '短片创作': 'pink',
  '工作流': 'accent',
}

export const LEVEL_TONE: Record<CourseLevel, 'success' | 'violet' | 'warning'> = {
  '零基础入门': 'success',
  '进阶提升': 'violet',
  '实战专精': 'warning',
}

export const COURSES: Course[] = [
  {
    id: 'ai-video-from-idea',
    orderCode: 'RCVIDEO8K29XPLQ',
    title: 'AI 视频创作：从灵感到成片',
    subtitle: '从创意拆解、镜头设计到生成与剪辑，完成一条有叙事、有质感的 AI 短片。',
    category: 'AI 视频',
    level: '零基础入门',
    instructor: '万象拓影创作学院',
    instructorRole: '官方核心教研团队',
    durationText: '3 小时 20 分',
    totalMinutes: 200,
    price: 199,
    originalPrice: 199,
    learners: 3420,
    cover:
      'https://images.unsplash.com/photo-1612544409025-e1f6a56c1152?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwzfHxmaWxtJTIwcHJvZHVjdGlvbiUyMHN0dWRpbyUyMGRpcmVjdG9yJTIwY2FtZXJhJTIwbGlnaHRpbmd8ZW58MXx8fHwxNzk1MDcwODY1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    outcomes: [
      '建立从灵感拆解到成片交付的完整创作流程',
      '掌握多镜头角色与场景视觉一致性控制方法',
      '独立完成一条有叙事、有质感的商业级 AI 短片',
    ],
    audience: [
      '希望系统入门 AI 视频全流程的电商内容创作者',
      '需要从单张海报拓展到动态视频产出的视觉设计师',
      '寻求标准化出片 SOP 的品牌自播与短视频运营团队',
    ],
    lessons: [
      {
        id: 'v-01',
        index: '01',
        title: '创意拆解：确立短片核心表达与受众锚点',
        duration: '14:20',
        seconds: 860,
        summary: '从商业诉求与观众情绪切入，把模糊的脑海灵感收敛为一句话故事核。',
        keyPoints: ['提炼单条短片的核心视觉记忆点', '区分电商种草片与品牌叙事片的节奏差异', '输出可执行的创意立项单'],
      },
      {
        id: 'v-02',
        index: '02',
        title: '视觉设定：构建统一的世界观与美学基调',
        duration: '18:45',
        seconds: 1125,
        summary: '确立色彩方案、光影质感与时代氛围，避免 AI 生成画面风格跳脱。',
        keyPoints: ['制定全片统一的光比与色温参考卡', '固定摄影机焦段与胶片颗粒语言', '搭建风格锚定词库'],
      },
      {
        id: 'v-03',
        index: '03',
        title: '角色与资产：跨镜头人物及核心道具锁定',
        duration: '22:10',
        seconds: 1330,
        summary: '结合主体参考图与特征锚点，保证主角在不同景别与角度下保持高度一致。',
        keyPoints: ['三视图特征提取与服装细节固定', '商品与关键道具的高还原植入方案', '多姿态垫图工作流演练'],
      },
      {
        id: 'v-04',
        index: '04',
        title: '镜头语言：景别组合与运镜方向设计',
        duration: '19:30',
        seconds: 1170,
        summary: '规划远全中近特景别交替，让每一个推拉摇移都有明确的叙事指向。',
        keyPoints: ['开场黄金三秒的镜头抓力设计', '利用景别变化传递人物心理转变', '规避大幅度崩坏运镜'],
      },
      {
        id: 'v-05',
        index: '05',
        title: '动态生成：首尾帧衔接与高可用抽卡策略',
        duration: '24:15',
        seconds: 1455,
        summary: '高效控制动作幅度与物理规律，通过首尾帧关键帧实现丝滑转场。',
        keyPoints: ['首帧构图决定动态上限的核心原则', '微表情与手部交互动作的生成技巧', '低成本筛选高可用片段'],
      },
      {
        id: 'v-06',
        index: '06',
        title: '对白与声效：口播情绪配音及空间环境音',
        duration: '16:40',
        seconds: 1000,
        summary: '匹配角色性格选择音色，叠加空间底噪与动作拟音提升画面真实度。',
        keyPoints: ['旁白停顿与画面留白的呼吸配合', '三层声音结构：人声、拟音与氛围乐', '口型对齐细节微调'],
      },
      {
        id: 'v-07',
        index: '07',
        title: '精剪成片：节奏打磨、调色统一与导出交付',
        duration: '20:20',
        seconds: 1220,
        summary: '把生成片段串联为情绪连贯的完整作品，完成调色润色与多平台规格交付。',
        keyPoints: ['删减冗余帧让叙事紧凑有力', '统一不同批次生成素材的暗部与高光', '成片复盘与模板沉淀'],
      },
    ],
  },
  {
    id: 'ai-short-film-directing',
    orderCode: 'RCFILM7N42WQER',
    title: 'AI 短片叙事与导演表达',
    subtitle: '拆解人物动机与戏剧冲突，让 AI 生成的每个镜头都服务于故事。',
    category: '短片创作',
    level: '进阶提升',
    instructor: '野也也工作室',
    instructorRole: '2XLabs 合作导演团队',
    durationText: '2 小时 45 分',
    totalMinutes: 165,
    price: 169,
    originalPrice: 169,
    learners: 2180,
    cover:
      'https://images.unsplash.com/photo-1625690303837-654c9666d2d0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwyfHxmaWxtJTIwcHJvZHVjdGlvbiUyMHN0dWRpbyUyMGRpcmVjdG9yJTIwY2FtZXJhJTIwbGlnaHRpbmd8ZW58MXx8fHwxNzk1MDcwODY1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    outcomes: [
      '用场景推动人物关系',
      '设计连续且有张力的镜头',
      '形成可拍摄的分镜方案',
    ],
    audience: [
      '希望摆脱画面空洞拼贴、强化故事张力的 AI 创作者',
      '负责品牌故事片、微短剧与高客单种草视频的编导人员',
      '想把传统影视导演思维迁移到 AI 制作流程的内容负责人',
    ],
    lessons: [
      {
        id: 'd-01',
        index: '01',
        title: '短片主题与人物动机',
        duration: '8:22',
        seconds: 502,
        summary: '找到故事的核心命题，建立人物行动的原因。',
        keyPoints: ['用外在目标与内在渴望双重驱动人物', '在 30 秒内让观众理解主角面临的处境', '避免概念先行导致的空洞旁白'],
      },
      {
        id: 'd-02',
        index: '02',
        title: '设计冲突与情绪弧线',
        duration: '10:19',
        seconds: 619,
        summary: '通过阻碍、转折与抉择建立戏剧张力，规划全片情绪起伏节奏。',
        keyPoints: ['三段式微冲突结构在 1 分钟短片中的落地', '设计观众预期之外的合理反转', '利用光影冷暖映射情绪拐点'],
      },
      {
        id: 'd-03',
        index: '03',
        title: '场景调度与视觉叙事',
        duration: '12:28',
        seconds: 748,
        summary: '不依赖台词解释，利用空间前景、构图疏离感与视线轴线传递潜台词。',
        keyPoints: ['前景遮挡与纵深构图营造戏剧窥视感', '双人对手戏的视线匹配与轴线守则', '让环境道具参与叙事表达'],
      },
      {
        id: 'd-04',
        index: '04',
        title: '分镜顺序与节奏控制',
        duration: '11:31',
        seconds: 691,
        summary: '把控反应镜头与动作镜头的先后次序，建立极具呼吸感的视听韵律。',
        keyPoints: ['先给结果还是先给原因：悬念感与冲击力取舍', '静态凝视镜头与高频快切的对比张力', '制定精确到秒的动态分镜表'],
      },
      {
        id: 'd-05',
        index: '05',
        title: '案例拆解与创作复盘',
        duration: '9:40',
        seconds: 580,
        summary: '完整拉片高口碑 AI 叙事短片，复盘从分镜手稿到最终成片的取舍逻辑。',
        keyPoints: ['逐镜头拆解获奖级短片的叙事效率', '当 AI 生成结果偏离预期时的导演改戏思路', '沉淀个人专属分镜检验清单'],
      },
    ],
  },
  {
    id: 'canvas-and-nodes',
    orderCode: 'RCCANVASMWN5UEQN',
    title: '画布与节点：搭建你的创作流程',
    subtitle: '认识创作画布、素材节点和连接方式，把常用的 AI 工作流程组织起来。',
    category: '工作流',
    level: '零基础入门',
    instructor: '万象拓影产品团队',
    instructorRole: 'ToVid 画布架构组',
    durationText: '1 小时 35 分',
    totalMinutes: 95,
    price: 99,
    originalPrice: 99,
    learners: 2860,
    cover:
      'https://images.unsplash.com/photo-1740676176355-509de9e2654c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw1fHxtaW5pbWFsaXN0JTIwY3JlYXRpdmUlMjB3b3Jrc3BhY2UlMjBkaWdpdGFsJTIwd29ya2Zsb3clMjBhYnN0cmFjdCUyMGFyY2hpdGVjdHVyZXxlbnwxfHx8fDE3OTUwNzA4NjZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    outcomes: [
      '认识画布和常用节点',
      '连接图片与视频流程',
      '保存可复用的工作流',
    ],
    audience: [
      '初次接触万象画布与节点式 Agent 编排的新手用户',
      '需要批量生产商品展示图与带货短视频的电商运营',
      '希望将个人出片经验沉淀为团队标准工作流的负责人',
    ],
    lessons: [
      {
        id: 'c-01',
        index: '01',
        title: '认识创作画布',
        duration: '6:20',
        seconds: 380,
        summary: '熟悉无限画布视口缩放、节点库面板与数据端口的直观交互逻辑。',
        keyPoints: ['画布导航快捷键与分组对齐规范', '理解输入端口、处理节点与输出预览的关系', '三分钟跑通第一个最小工作流'],
      },
      {
        id: 'c-02',
        index: '02',
        title: '图片与文本节点',
        duration: '8:35',
        seconds: 515,
        summary: '组合商品实拍图、结构化提示词模板与图像生成节点，稳定产出多视角分镜图。',
        keyPoints: ['文本变量节点实现卖点话术批量替换', '图像重绘与主体抠图节点的串联技巧', '保持同一商品多场景光影自然融合'],
      },
      {
        id: 'c-03',
        index: '03',
        title: '连线与视频生成',
        duration: '10:27',
        seconds: 627,
        summary: '将上游定妆图片与运镜指令接入视频生成节点，实现端到端自动化动态成片。',
        keyPoints: ['多分支并发测试不同运镜方案', '首尾帧双端口连线实现平滑过渡', '异常节点局部重跑而不消耗全局算力'],
      },
      {
        id: 'c-04',
        index: '04',
        title: '保存和复用工作流',
        duration: '6:58',
        seconds: 418,
        summary: '将验证跑通的高转化节点链路封装为标准模板，支持团队一键换品复用。',
        keyPoints: ['关键参数暴露与画布整洁化封装规范', '工作流版本管理与团队空间共享', '搭建日产百条的电商短视频产线'],
      },
    ],
  },
  {
    id: 'video-models-strategy',
    orderCode: 'RCMODEL9T61KPZX',
    title: '主流视频模型与生成策略',
    subtitle: '理解不同视频模型的特点，按镜头目标选择合适的生成策略。',
    category: 'AI 视频',
    level: '进阶提升',
    instructor: '万象拓影创作学院',
    instructorRole: 'AIGC 算法评测组',
    durationText: '2 小时 10 分',
    totalMinutes: 130,
    price: 149,
    originalPrice: 149,
    learners: 1940,
    cover:
      'https://images.unsplash.com/photo-1471341971476-ae15ff5dd4ea?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaWxtJTIwcHJvZHVjdGlvbiUyMHN0dWRpbyUyMGRpcmVjdG9yJTIwY2FtZXJhJTIwbGlnaHRpbmd8ZW58MXx8fHwxNzk1MDcwODY1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    outcomes: [
      '掌握各主流视频模型的物理表现与风格优势',
      '按特写、口播、大动态等镜头目标精准选型',
      '建立高性价比的多模型组合出片策略',
    ],
    audience: [
      '经常在不同视频模型间反复试错、算力消耗较高的创作者',
      '追求高质感商品微距特写与自然人物表演的广告制作人',
      '负责制定团队模型选型手册的 AI 内容主管',
    ],
    lessons: [
      {
        id: 'm-01',
        index: '01',
        title: '主流视频模型能力全景与评测维度',
        duration: '11:15',
        seconds: 675,
        summary: '从动态幅度、语义遵循度、画质锐度与物理一致性四个维度横向对比主流模型。',
        keyPoints: ['建立客观可复现的模型评测基准', '识别不同模型的原生美学偏好', '何时选择高动态模型 vs 高稳定模型'],
      },
      {
        id: 'm-02',
        index: '02',
        title: '文生视频与图生视频的决策边界',
        duration: '14:30',
        seconds: 870,
        summary: '明确哪些空镜适合直接文生发散，哪些电商主推镜头必须先定帧再图生驱动。',
        keyPoints: ['图生视频时原图构图留白对运镜的影响', '首尾帧锁定的适用场景与局限性', '复杂交互动作的分段生成法'],
      },
      {
        id: 'm-03',
        index: '03',
        title: '电商核心镜头专项策略：材质特写与真人实演',
        duration: '16:05',
        seconds: 965,
        summary: '针对美妆流体、数码金属反光、服饰垂坠感及模特展示给出定制生成方案。',
        keyPoints: ['液体飞溅与光斑折射的高还原参数策略', '模特手持商品不穿模的垫图与遮罩技巧', '提升成片商业高级感的关键细节'],
      },
      {
        id: 'm-04',
        index: '04',
        title: '多模型协同流水线与成本优化',
        duration: '12:40',
        seconds: 760,
        summary: '在同一部短片中按分镜难度分级调度模型，兼顾旗舰画质与批量投产效率。',
        keyPoints: ['A/B 级镜头分级算力分配法', '快速低清预演 + 终版高清精渲双阶流程', '沉淀团队高频镜头生成配方表'],
      },
    ],
  },
  {
    id: 'prompt-engineering-control',
    orderCode: 'RCPROMPT4H83LMNB',
    title: '提示词工程与画面控制',
    subtitle: '建立清晰的提示词结构，让人物、场景和镜头表达更稳定。',
    category: 'AI 视频',
    level: '零基础入门',
    instructor: '万象拓影创作学院',
    instructorRole: '视觉控制教研组',
    durationText: '1 小时 50 分',
    totalMinutes: 110,
    price: 129,
    originalPrice: 129,
    learners: 2650,
    cover:
      'https://images.unsplash.com/photo-1632187981988-40f3cbaeef5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw0fHxmaWxtJTIwcHJvZHVjdGlvbiUyMHN0dWRpbyUyMGRpcmVjdG9yJTIwY2FtZXJhJTIwbGlnaHRpbmd8ZW58MXx8fHwxNzk1MDcwODY1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    outcomes: [
      '建立可复用的模块化视频提示词结构',
      '精准控制人物动作、场景光影与摄影机运动',
      '显著降低画面变形、跳闪与语义遗漏问题',
    ],
    audience: [
      '写提示词容易堆砌形容词、出片全靠运气的初学者',
      '需要向团队输出统一视觉标准词库的创意总监与编导',
      '希望精准控制镜头推拉与光影氛围的电商视觉设计师',
    ],
    lessons: [
      {
        id: 'p-01',
        index: '01',
        title: '模块化提示词公式：主体、动作、环境与光影',
        duration: '13:40',
        seconds: 820,
        summary: '告别冗长混乱的自然语言堆砌，用高权重词序让模型第一时间抓住画面重心。',
        keyPoints: ['视频提示词与静态图像提示词的本质差异', '主体描述做减法、动作过程做具象拆解', '五类高质感商业布光标准词组'],
      },
      {
        id: 'p-02',
        index: '02',
        title: '摄影机控制词典：景别、焦段与空间运镜',
        duration: '15:20',
        seconds: 920,
        summary: '用专业准确的视听术语指挥虚拟摄影机，实现环绕、推进、跟拍与焦点转移。',
        keyPoints: ['推轨、摇移、升降与手持呼吸感的精确写法', '浅景深虚化与焦点切换控制', '复合运镜不冲突的指令编排原则'],
      },
      {
        id: 'p-03',
        index: '03',
        title: '画面稳定性调优与高频问题排错',
        duration: '12:50',
        seconds: 770,
        summary: '针对多人物串戏、肢体崩坏、背景畸变等常见问题提供系统化修正清单。',
        keyPoints: ['冲突词排查与物理速度限定技巧', '借助 Agent 助手自动扩写并校验提示词', '建立企业品类专属高转化提示词库'],
      },
    ],
  },
  {
    id: 'short-film-editing-sound',
    orderCode: 'RCEDIT6V19JHYT',
    title: 'AI 短片剪辑与声音设计',
    subtitle: '从素材整理到声音设计，完成一条节奏清晰的 AI 短片。',
    category: '短片创作',
    level: '实战专精',
    instructor: '野也也工作室',
    instructorRole: '后期与声音指导团队',
    durationText: '2 小时 25 分',
    totalMinutes: 145,
    price: 139,
    originalPrice: 139,
    learners: 1680,
    cover:
      'https://images.unsplash.com/photo-1607112812619-182cb1c7bb61?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw2fHx2aWRlbyUyMGVkaXRpbmclMjB0aW1lbGluZSUyMHNvdW5kJTIwZGVzaWduJTIwc3R1ZGlvJTIwZGVza3xlbnwxfHx8fDE3OTUwNzA4NjZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    outcomes: [
      '掌握 AI 短片素材精选与动势衔接剪辑法',
      '用环境音、拟音与配乐构建沉浸式空间听感',
      '输出视听一体、节奏利落的高完播率成片',
    ],
    audience: [
      '已经能生成不错单镜头，但成片串联生硬缺乏电影感的创作者',
      '希望通过声音设计大幅提升短视频完播率与高级感的剪辑师',
      '独立完成编导、生成与后期全链路的超级个体创作者',
    ],
    lessons: [
      {
        id: 'e-01',
        index: '01',
        title: 'AI 素材整理与动势剪辑点选择',
        duration: '15:10',
        seconds: 910,
        summary: '精准截取每个 AI 片段最具生命力的黄金 2 秒，利用动作顺接隐藏生成瑕疵。',
        keyPoints: ['建立按分镜号与可用度分级的素材仓', '动接动、静接静的剪辑点微调法则', '用 J-Cut 与 L-Cut 消除镜头割裂感'],
      },
      {
        id: 'e-02',
        index: '02',
        title: '空间声音设计：人声、环境铺底与细节拟音',
        duration: '18:35',
        seconds: 1115,
        summary: '为无声 AI 画面注入真实物理触感，让脚步、风声、器皿碰撞立住空间质感。',
        keyPoints: ['Room Tone 环境底噪统一全片空间感', '关键动作 Foley 拟音增强视觉冲击力', 'AI 配音的气息处理与空间混响融合'],
      },
      {
        id: 'e-03',
        index: '03',
        title: '配乐情绪推进与全片定剪输出',
        duration: '14:15',
        seconds: 855,
        summary: '用音乐结构带动叙事高潮，把控留白静默时刻，完成商业级视听混音交付。',
        keyPoints: ['鼓点切分与情绪气口的留白艺术', '人声与背景音乐的动态闪避平衡', '上线前的响度标准与多端审片检查'],
      },
    ],
  },
]

export function getCourseById(id?: string): Course | undefined {
  return COURSES.find((c) => c.id === id)
}
