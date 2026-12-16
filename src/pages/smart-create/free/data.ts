import { thumb } from '@/pages/inspiration/data'
import { MODELS } from '../element/Picker'

/** 自主创作六步流程（顶栏步骤条 / 底部操作栏共用） */
export const STEPS = ['生成脚本', '脚本编辑', '分镜清单', '资产绑定', '画板与视频', '剪辑合成'] as const
export const STEP = { script: 0, edit: 1, board: 2, assets: 3, clips: 4, compose: 5 } as const

/* ---------------- 视频风格 ---------------- */
export type Style = { id: string; name: string; desc: string; intro: string; cat: string; photo: string; video: string; example: string }
export const STYLE_TABS = ['全部', '带货视频', '商业广告']
/** 示例视频（CC0 / 公开测试片源，同灵感中心）；接入风格库后替换为各风格真实示例 */
const DEMO = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4',
]
/** 24 个视频类型：「全部」下为 4 列 × 6 行，带货视频 / 商业广告各 12 个；封面复用灵感页示例图 */
export const STYLES: Style[] = (
  [
    // 带货视频（12 个）
    [
      'pain-point',
      '痛点暴击型',
      '直击用户高频痛点，引出产品解法',
      '前 3 秒用极具真实感的生活踩坑或高频困扰画面迅速抓住目标受众注意力，制造强烈情绪共鸣与紧迫感；中段顺势切入产品核心功能演示，将抽象卖点转化为直观的解决过程；结尾配合强有力的行动号召，适合功能性个护、家居清洁、数码配件等高转化带货场景。',
      '带货视频',
      'photo-1632571370770-706af0e6c17e',
      '以水槽边堆着怎么都擦不掉的油污开场。切到清洁剂使用特写，展示喷洒、擦拭和清洁后的同角度画面，最后用字幕提示适用表面。',
    ],
    [
      'benefit-hook',
      '福利钩子型',
      '开场抛出利益点，限时机制促单',
      '黄金前 3 秒直接亮出核心优惠机制、买赠组合或超值价格对比，用高信息密度的视觉字卡与紧凑口播锁住价格敏感型用户；中段快速展示产品硬核品质与规格分量，消除“便宜没好货”顾虑；结尾强调库存紧张与限时权益，强力驱动即时下单转化。',
      '带货视频',
      'photo-1766142167641-507c80e35eb9',
      '开场用大字卡交代咖啡试饮装的活动价和截止时间，接着拆盒数清每种口味的份数，最后把领取入口和使用条件一起放上屏。',
    ],
    [
      'contrast',
      '对比反差型',
      '前后或竞品同框对比，效果一目了然',
      '采用分屏同框或使用前后的强视觉反差切入，跳过冗长铺垫，直接把产品带来的改变呈现在镜头前；中段通过微距特写、实验测试或同价位横评拆解差异来源，让卖点有据可依；结尾总结核心优势，非常适合美妆护肤、清洁家电、服饰版型等可视效果突出的品类。',
      '带货视频',
      'photo-1597317628840-d3472f7aa7fc',
      '同一面窗户左右分屏，一边用普通抹布，一边用玻璃刮。保持同样的灯光和水量，最后用逆光特写对比两侧留下的水痕。',
    ],
    [
      'immersive-seed',
      '沉浸式种草型',
      '第一视角细腻体验，原生感强种草',
      '以第一人称视角配合细腻的环境音、开箱声与温柔叙事，营造无推销感的沉浸式体验氛围；镜头聚焦产品包装肌理、质地延展与真实使用细节，让观众在放松观看中自然代入使用后的美好状态；适合香氛个护、精致家居、美食饮品等注重情绪价值的品类。',
      '带货视频',
      'photo-1779228900994-5b055597a0ec',
      '用第一视角记录雨夜点香薰：撕开包装、划亮火柴、看火苗映在杯壁上。保留雨声和纸张摩擦声，不加口播。',
    ],
    [
      'story-drama',
      '剧情故事型',
      '生活化小剧场，自然融入产品卖点',
      '围绕目标人群熟悉的职场、家庭或社交小冲突展开微剧情，通过人物对话与情节转折牢牢吸引完播；在矛盾最高潮处让产品作为关键道具自然登场化解难题，做到“看剧不反感、种草于无形”；适合食品饮料、礼盒礼品、日用百货等泛人群消费品。',
      '带货视频',
      'photo-1631884884183-84a8d1f9220b',
      '同事临时来家里做客，主角手忙脚乱地翻冰箱。朋友顺手拿出一包速冻点心，两人边聊边用空气炸锅烤好，结尾回到餐桌上的笑声。',
    ],
    [
      'unbox-review',
      '测评开箱型',
      '真实拆箱上手实测，客观建立信任',
      '从快递拆箱的第一眼反应切入，完整呈现包装配件、做工细节与初次上手的真实反馈；中段围绕用户最关心的两到三个核心指标进行实测验证，用数据或实拍表现说话；整体语气客观真诚，能够快速打消潜在买家的决策顾虑，适合数码家电、美妆新品、母婴好物。',
      '带货视频',
      'photo-1600185365483-26d7a4cc7519',
      '实拍拆开无线键盘，展示配件和键帽细节，再分别测试蓝牙配对、打字声和设备切换，最后说明哪种桌面使用场景更适合它。',
    ],
    [
      'list-collection',
      '清单合集型',
      '高密度盘点推荐，拉升收藏与完播',
      '以“年度爱用”“必入清单”或“场景好物盘点”为主题开场，用清晰的序号节奏与高信息密度连续输出；将主推商品放在最具记忆点的顺位重点拆解，兼顾干货价值与带货转化；极易激发用户收藏与转发，适合季节性换新、穿搭合集、家居好物等主题策划。',
      '带货视频',
      'photo-1525966222134-fcfa99b8ae77',
      '以「小厨房最常用的 4 件收纳好物」开头，每件展示一个用途。把主推的可伸缩置物架放在最后，实拍量尺寸和组装前后的空间变化。',
    ],
    [
      'tutorial',
      '教程教学型',
      '手把手步骤拆解，干货驱动转化',
      '用“三步学会”“新手避坑指南”等实用主题切入，将产品使用方法拆解为清晰易懂的分步演示；画面配合步骤字幕与手法特写，让观众一学就会，同时在演示中自然凸显产品“好上手、效果稳”的优势；适合彩妆工具、厨房小家电、功能性软件或健身器材。',
      '带货视频',
      'photo-1764694187721-a5035d777fdf',
      '拍一条手持奶泡器的三步教程：先倒奶、再打发、最后倒入咖啡。每一步用俯拍和字幕标明操作，结尾展示奶泡状态。',
    ],
    [
      'oral-pitch',
      '口播讲解型',
      '主播直面镜头深讲，逻辑清晰高信服',
      '主播或数字人直面镜头，以朋友聊天或行家拆解的口吻层层递进剖析产品价值；画面穿插产品多角度B-roll特写、核心成分字卡与权威背书素材，避免单调的同时强化信息接收效率；适合客单价较高、需要讲清原理与价值的保健滋补、科技数码、课程服务等品类。',
      '带货视频',
      'photo-1534528741775-53994a69daeb',
      '主播对镜头回答「出差为什么带双口充电头」，边说边展示插头折叠、接口标识和两台设备同时充电的画面，最后总结选购时要看哪些参数。',
    ],
    [
      'product-show',
      '产品展示型',
      '360°高清特写，极致呈现做工质感',
      '弱化复杂叙事，用极具视觉冲击力的棚拍光影与流畅运镜全方位展示产品外观、材质肌理与结构细节；配合卡点音乐与精炼的卖点花字，在短时间内建立高档、精致的品质认知；适合珠宝配饰、箱包鞋履、潮玩手办、高颜值小家电等视觉驱动型商品。',
      '带货视频',
      'photo-1635178792420-b90837a4e5d0',
      '让皮包在转台上缓慢旋转，侧光扫过皮纹、走线和金属扣。随后切到内袋和肩带调节特写，用简短字幕标注细节，不加旁白。',
    ],
    [
      'scene-act',
      '场景演绎型',
      '还原多元使用场景，激发代入与需求',
      '把产品放入通勤、露营、居家办公、运动健身等具体生活切面中连续演绎，直观回答“什么时候用、怎么用、有多方便”；通过多场景快速切换拓宽受众覆盖面，唤醒原本未察觉的潜在购买需求；适合便携电器、功能服饰、户外装备、随身个护等品类。',
      '带货视频',
      'photo-1590886157883-2c3fafa47223',
      '跟拍同一件轻薄外套从早晨通勤到午休散步，再到傍晚骑行。每个场景只演示一个动作：折叠收纳、拉上领口或把钥匙塞进拉链袋。',
    ],
    [
      'emotion-resonance',
      '情绪共鸣型',
      '温暖细腻叙事，以情感认同带动购买',
      '从都市生活的微小疲惫、自我犒赏或亲密关系中的温暖瞬间切入，用柔和光影与走心文案唤起深层情感共鸣；将产品定位为陪伴者与生活品质的温柔升级，而非生硬推销；适合礼品礼盒、香薰家纺、宠物用品、温和护肤等重情绪连接的品牌与商品。',
      '带货视频',
      'photo-1645633094375-f5c829cd33d3',
      '从加班回家后放下钥匙的声音切入，跟拍主角给自己倒茶、披上毯子、关掉工作消息。结尾停在沙发一角，字幕写「今天就到这里」。',
    ],
    // 商业广告（12 个）
    [
      'suspense-reveal',
      '悬念揭秘型',
      '开篇设悬层层推进，反转揭晓品牌主张',
      '开场抛出一个反常识现象或引人好奇的视觉悬念，用紧凑的镜头线索牵引观众一路看到底；在揭晓谜底的瞬间自然引出产品黑科技或品牌核心主张，形成强烈记忆点与讨论度；适合新品首发、科技功能宣发、品牌升级战役等需要高完播与高互动的商业传播。',
      '商业广告',
      'photo-1679212839469-fb16a48919ce',
      '先放一段嘈杂车站突然安静下来的画面，不解释原因。用列车、人群和主角表情推进，最后揭晓主角戴上了降噪耳机。',
    ],
    [
      'challenge-interact',
      '挑战互动型',
      '趣味任务或极限测试，引发互动参与',
      '围绕产品核心卖点设计极具观赏性的趣味挑战、街头互动或极限测试任务，节奏明快、悬念感强；在挑战成功的过程中直观印证产品性能，同时通过开放式结尾或互动话题激发评论区讨论与模仿二创；适合运动户外、快消饮品、潮流数码等年轻化品牌。',
      '商业广告',
      'photo-1560769629-975ec94e6a86',
      '邀请三位参与者在 30 秒内把相同物品装入一只日用背包，用倒计时和俯拍记录各自的分区方法，最后请观众留言分享自己的装法。',
    ],
    [
      'science-pop',
      '知识科普型',
      '硬核原理解读，构建专业权威品牌认知',
      '以行业洞察、成分机理或常见误区科普为切入点，用可视化动画、实验演示与通俗语言把复杂原理讲透；在建立起科学认知标准后，水到渠成地展现品牌在研发、配方或工艺上的领先性；适合功能护肤、营养健康、母婴科技、高端家电等注重专业背书的品牌。',
      '商业广告',
      'photo-1659356576362-b5d6ace37de0',
      '以「为什么有的咖啡滤杯萃得更快？」开场，用动画解释导流槽，再用相同的粉量和水量实拍两种结构，把结果和测试条件一并标出来。',
    ],
    [
      'vlog-record',
      'Vlog记录型',
      '真实生活切片纪实，松弛自然植入品牌',
      '采用真实松弛的日常纪实镜头，跟随主角的一天或一次出行展开叙事，保留生活质感与呼吸感；品牌与产品作为主人公生活方式的一部分自然出现，不打断叙事流却处处体现品味与实用度；适合生活方式品牌、服饰穿搭、咖啡茶饮、旅行出游相关品类。',
      '商业广告',
      'photo-1590886157530-87e1b5b671e9',
      '手持跟拍设计师的周六：早晨装杯咖啡、在公园写生、傍晚回家整理画夹。随行杯自然出现在几个片段里，不打断这一天的节奏。',
    ],
    [
      'makeover',
      '变装改造型',
      '卡点焕新视觉冲击，放大进阶价值感',
      '利用音乐鼓点或转场动作完成从朴素日常到惊艳焕新的瞬间切换，前后反差带来极强的多巴胺视觉爽感；无论是人物造型蜕变还是桌面、空间改造，都能直观传递品牌带来的美学升级；适合美妆个护、时尚服饰、家居软装、摄影数码等高颜值品类。',
      '商业广告',
      'photo-1687298703924-0d11be697d8b',
      '固定机位拍下凌乱的书桌，随音乐鼓点切到换灯、理线和铺桌垫后的画面。用同一个俯拍角度做前后对照，再给收纳结构一个近景。',
    ],
    [
      'kol-endorse',
      '达人背书型',
      '垂类行家专业推荐，借势信任快速破圈',
      '以垂类达人或行业行家的专业视角切入，结合自身严苛的选品标准与长期使用体验为品牌证言；画面兼具个人风格化表达与产品硬核实力展示，将达人长期积累的专业信任感高效转化为品牌好感度；适合新锐品牌冷启动、核心大单品打爆及跨界破圈传播。',
      '商业广告',
      'photo-1616639943825-e0fbad20a3d3',
      '请一位摄影创作者跟拍自己的外景工作，现场说明挑选相机包时如何看重取物速度和隔层布局，并演示更换镜头时的取放流程。',
    ],
    [
      'user-testimony',
      '用户证言型',
      '真实用户口碑合集，社会认同打消顾虑',
      '汇集多位不同背景真实用户的采访切片、使用反馈与生活实拍，用朴实无华的真实语言讲述产品带来的具体改变；辅以销量、回购率或好评口碑墙作为视觉锚点，借助强大的从众心理与社会认同感降低决策门槛；适合大众消费品、家庭常备品及口碑型老品追投。',
      '商业广告',
      'photo-1604904612715-47bf9d9bc670',
      '采访三位实际使用过便当盒的用户，分别记录上班带饭、周末备餐和餐后清洗的体验。每段采访搭配本人使用的实拍，不用统一台词。',
    ],
    [
      'live-clip',
      '直播切片型',
      '高能名场面快剪，还原直播间抢购热潮',
      '精选直播间里最具感染力的卖点演示、福利炸场与实时互动高光片段，保留现场紧迫感与火热氛围；配合醒目的大字报字幕、价格机制弹窗与紧凑剪辑，将直播间的即时转化力延伸至短视频信息流；适合常态化店播引流、大促爆发期追投及爆品二次放量。',
      '商业广告',
      'photo-1695757002354-8bca71d087c7',
      '把直播里的咖啡机萃取演示、主播回答弹幕和活动说明剪成三段，保留原声，用字幕补齐型号、优惠条件和活动时间。',
    ],
    [
      'comedy-skit',
      '搞笑段子型',
      '幽默反转脑洞大开，高赞高转发强记忆',
      '通过夸张表演、谐音梗或意料之外的神反转制造密集笑点，消解传统广告的防备心理；将品牌名称或核心利益点巧妙编织进包袱之中，让人会心一笑的同时牢牢记住产品；具备极强的自然传播力与完播优势，适合快消零食、App应用、日化潮品等年轻化营销。',
      '商业广告',
      'photo-1767127209423-2ac69b95971c',
      '室友神秘地说自己装了个「防盗系统」，主角蹑手蹑脚去偷吃零食。镜头切到开袋声惊动全屋，室友在门口默默伸手分了一把。',
    ],
    [
      'festival-mkt',
      '节日营销型',
      '紧扣礼遇节点氛围，借势仪式感促转化',
      '围绕情人节、新年、换季或周年庆等关键营销节点，用极具仪式感的视觉色彩与温暖叙事烘托节日氛围；切中“送礼体面”“犒赏自己”“全家共享”的节点消费心理，顺势推出限定礼盒或节日专享权益；适合美妆礼盒、珠宝腕表、滋补佳品及全品类节点大促。',
      '商业广告',
      'photo-1773567844398-debd18f215b4',
      '跟拍主角挑选、包装并送出中秋茶点礼盒，穿插拆盒和家人分茶的画面。结尾用字卡交代礼盒内容和可选提货日期。',
    ],
    [
      'vibe-blockbuster',
      '氛围大片型',
      '电影感视听语言，拉满品牌高级格调',
      '采用电影级构图、考究的色调光影与极具叙事张力的配乐，弱化直白叫卖，专注于品牌美学与精神内核的视觉化表达；每一帧都具备海报级质感，能够在几秒内迅速拉升品牌溢价能力与高阶心智；适合奢品美妆、设计师服饰、精品生活方式及品牌形象TVC。',
      '商业广告',
      'photo-1760050516416-5013f983b941',
      '取景清晨的石阶与水面，用水光和慢移镜头串联香水瓶的轮廓、喷雾与衣袖摆动。以环境声和简短品牌落版收尾，不加价格口播。',
    ],
    [
      'factory-trace',
      '工厂溯源型',
      '深入产地与生产线，硬核展示源头实力',
      '镜头直接深入原料原产地、研发实验室或现代化洁净生产线，用实拍画面展示严苛的选材标准、生产工序与质检流程；以“看得见的源头品质”与“没有中间商溢价”建立极强的信任壁垒；适合食品生鲜、功能性护肤、家纺床品、源头工厂品牌背书。',
      '商业广告',
      'photo-1615900119312-2acd3a71f3aa',
      '从茶园采摘开始，沿同一批茶叶的路线拍到摊晾、烘焙和装袋，最后特写批次标签，让观众看懂一袋茶如何从产地到货架。',
    ],
  ] as const
).map(([id, name, desc, intro, cat, photo, example], i) => ({ id, name, desc, intro, cat, photo, example, video: DEMO[i % DEMO.length] }))
export const styleCover = (s: Style, ratio = 4 / 3, w = 480) => thumb(s.photo, ratio, w)

/* ---------------- 创作参数（对话框底部设置） ---------------- */
export const MODEL_NAMES = MODELS.map((m) => m.name)
export const RATIOS = ['9:16', '16:9', '4:3', '3:4']
export const RESOLUTIONS = ['480P', '720P', '1080P']
/** 视频时长（秒）可输入范围 */
export const DURATION_RANGE = [5, 60] as const
export const GOALS = ['带货转化', '品牌宣传', '种草推荐', '知识科普']
/** 视频风格参考图：素材库选择 / 本地上传 / AI 生图 */
export type StyleRef = { name: string; src: string; from: 'library' | 'upload' | 'ai' }
/** duration 为秒数；goal 仅生成脚本模式使用 */
export type Params = { model: string; ratio: string; duration: number; resolution: string; goal: string; look: StyleRef | null }
export const DEFAULT_PARAMS: Params = { model: MODEL_NAMES[0], ratio: RATIOS[0], duration: 30, resolution: RESOLUTIONS[1], goal: GOALS[0], look: null }
/** '9:16' → 宽 / 高 */
export const ratioOf = (r: string) => {
  const [w, h] = r.split(':').map(Number)
  return w / h
}

/* ---------------- 脚本（按幕） ---------------- */
/** 一幕脚本：一段连贯的纯文本描述（画面、运镜与引号内的口播融为一段），sec 为预估时长 */
export type Shot = { id: string; text: string; sec: number }
let seq = 0
export const newShot = (text = '', sec = 5): Shot => ({ id: `shot-${Date.now().toString(36)}-${++seq}`, text, sec })
export const totalSec = (list: Shot[]) => list.reduce((s, x) => s + x.sec, 0)

const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
/** 1 → 一，12 → 十二 */
export const cnNum = (n: number) => (n <= 10 ? CN[n] : n < 20 ? `十${CN[n - 10]}` : String(n))
export const actTitle = (i: number, s: Shot) => `第${cnNum(i + 1)}幕 · 约${s.sec}秒`

/** 口播：段落中第一处引号内的内容 */
const QUOTE = /[“"]([^”"]+)[”"]/
/** 口播引导语（含前面的逗号），用于把段落切成「画面描述」与「口播」两部分 */
const LEAD = /[，,。]?\s*(配合口播|口播|旁白|台词|主播说|说)?[：:]?\s*[“"]/
const TRIM = /^[\s，,。]+|[\s，,。]+$/g
/** 拆分一幕：head 为口播之前的画面描述，tail 为口播及其后内容 */
function split(t: string) {
  const i = t.search(LEAD)
  return i < 0 ? { head: t, tail: '' } : { head: t.slice(0, i), tail: t.slice(i) }
}
/** 画面描述：口播之前的文字 */
export const sceneOf = (s: Shot) => {
  const t = s.text.replace(/\s*\n\s*/g, '')
  return split(t).head.replace(TRIM, '') || t.replace(TRIM, '')
}
/** 口播：引号内的台词；没有引号时为 ''（不显示字幕） */
export const lineOf = (s: Shot) => s.text.match(QUOTE)?.[1].trim() ?? ''
const compose = (scene: string, camera: string, line: string) => `${[scene, camera].filter(Boolean).join('，')}${line ? `，配合口播“${line}”` : ''}${/[。！？!?]$/.test(line) ? '' : '。'}`

const BEATS: [(p: string) => string, string, (p: string) => string][] = [
  [(p) => `${p}特写居中，背景虚化，画面定格弹出标题字「今日好物」`, '镜头快速推近到特写', (p) => `别划走！今天这款${p}真的值得你看完`],
  [() => '主角面对日常困扰，表情无奈，画面色调偏冷，节奏放慢', '固定机位拍摄中景', () => '你是不是也经常遇到这种情况？'],
  [(p) => `${p}多角度旋转展示，依次叠加三条核心卖点字幕`, '镜头以近景环绕产品一周', (p) => `${p}最打动我的，就是这三个细节`],
  [(p) => `真实生活场景中使用${p}，自然光，主角神情放松`, '手持跟拍中景', () => '早上出门前用一下，整天都很安心'],
  [() => '左右分屏对比使用前后，差异处高亮圈出', '固定机位拍摄近景', () => '前后对比，一眼就能看出来'],
  [() => '弹幕式好评从右向左飘过，叠加销量与回购数据', '镜头缓慢拉远至全景', () => '已经有上万人回购，好评率超过 98%'],
  [(p) => `${p}与赠品组合摆拍，价格标签从顶部弹出`, '俯拍近景', () => '现在下单还送同款小样，限时优惠'],
  [() => '主角对镜头微笑，屏幕下方出现点击购物车动画', '镜头轻推至近景', () => '点击下方链接，马上带回家'],
]
/** 按目标时长决定幕数：15 秒内 3 幕、30 秒内 5 幕，更长 8 幕 */
const countOf = (sec: number) => (sec <= 15 ? 3 : sec <= 30 ? 5 : 8)
/** 智能生成（演示）：按商品 / 风格 / 时长生成分幕脚本；所选风格写入第一幕画面 */
export function draftShots({ product, style, params }: { product?: string; style?: Style | null; params: Params }): Shot[] {
  const n = countOf(params.duration)
  const p = product ?? '这款好物'
  const sec = Math.max(2, Math.round(params.duration / n))
  const picks = n >= BEATS.length ? BEATS : [BEATS[0], ...BEATS.slice(1, n - 1), BEATS[BEATS.length - 1]]
  return picks.map(([scene, camera, line], i) => newShot(compose(`${i === 0 && style ? `【${style.name}】` : ''}${scene(p)}`, camera, line(p)), sec))
}
const FIELD = /^(画面|运镜|镜头|口播|台词|旁白)[：:]\s*/
/** 多行 / 分字段的一幕合并为一段纯文本：「画面：」「运镜：」等前缀去掉，口播统一放进引号 */
function flatten(b: string) {
  const rows = b.split('\n').map((x) => x.trim()).filter(Boolean)
  const get = (re: RegExp) => rows.find((x) => re.test(x))?.replace(FIELD, '').replace(/^[“"]|[”"]$/g, '') ?? ''
  if (rows.some((x) => FIELD.test(x))) {
    const line = get(/^(口播|台词|旁白)[：:]/)
    const rest = rows.filter((x) => FIELD.test(x) && !/^(口播|台词|旁白)[：:]/.test(x)).map((x) => x.replace(FIELD, '').replace(TRIM, ''))
    const other = rows.filter((x) => !FIELD.test(x)).map((x) => x.replace(TRIM, ''))
    return compose([...rest, ...other].join('，'), '', line)
  }
  return rows.reduce((acc, x) => (!acc ? x : /[，,。！？!?；;：:]$/.test(acc) ? acc + x : `${acc}，${x}`), '')
}
/**
 * 解析已有脚本（演示）：含空行时每段为一幕，否则每个非空行为一幕；去掉「第一幕」「镜头 1：」等序号前缀，
 * 每幕合并为一段纯文本（单行「画面｜台词」中台词放进引号），最多 12 幕
 */
export function parseShots(text: string): Shot[] {
  const head = /^\s*((第.{1,3}[幕场])|(镜头|分镜|场景)?\s*\d+)\s*[.、：:)·]?\s*/
  const blocks = /\n\s*\n/.test(text.trim()) ? text.split(/\n\s*\n/) : text.split(/\n+/)
  return blocks
    .map((b) => b.trim().replace(head, '').trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((b) => {
      if (b.includes('\n') || !/[｜|]/.test(b)) return newShot(flatten(b), 5)
      const [scene, ...rest] = b.split(/[｜|]/)
      return newShot(compose(scene.trim().replace(TRIM, ''), '', rest.join(' ').trim().replace(/^[“"]|[”"]$/g, '')), 5)
    })
}

/* ---------------- AI 脚本助手（演示：按需求关键词改写各幕） ---------------- */
export type Change = { shot: number; field: string; before: string; after: string }
const HOOKS = ['家人们注意了，', '说真的，', '你看，', '重点来了，']
const strip = (t: string) => HOOKS.reduce((s, h) => (s.startsWith(h) ? s.slice(h.length) : s), t)
export function reviseShots(prompt: string, shots: Shot[]) {
  const wantLine = /台词|口播|文案|话术|口语|语气/.test(prompt)
  const wantShort = /短|精简|简洁|压缩/.test(prompt)
  const wantCam = /镜头|运镜|景别|节奏|紧凑/.test(prompt)
  const wantDesc = /画面|描述|场景|氛围|开场|吸引|钩子|质感/.test(prompt)
  const none = !wantLine && !wantShort && !wantCam && !wantDesc
  const changes: Change[] = []
  const next = shots.map((s, i) => {
    const what: string[] = []
    let { head, tail } = split(s.text)
    // 口播：只改引号内的台词
    const line = lineOf(s)
    const to = !line ? '' : wantShort ? `${strip(line).split(/[，,]/)[0].replace(/[。！？!?]+$/, '')}！` : wantLine || (none && i === 0) ? HOOKS[i % HOOKS.length] + strip(line) : ''
    if (to && to !== line) (tail = tail.replace(line, to), what.push('台词'))
    // 画面与运镜：改写口播之前的描述
    const add = i === 0 ? '开场 1 秒内给出强视觉钩子' : '光线更通透，突出质感细节'
    if ((wantDesc || (none && i === 0)) && !head.includes(add)) (head = i === 0 ? `${add}，${head}` : `${head.replace(/[，,。]+$/, '')}，${add}`, what.push('画面'))
    if (wantCam && !head.includes('节奏更紧凑')) (head = `${head.replace(/[，,。]+$/, '')}，镜头节奏更紧凑`, what.push('运镜'))
    if (!what.length) return s
    // 没有口播时补回句末标点
    const text = tail ? head + tail : /[。！？!?]$/.test(head) ? head : `${head.replace(/[，,]+$/, '')}。`
    changes.push({ shot: i + 1, field: what.join('与'), before: s.text, after: text })
    return { ...s, text }
  })
  const focus = [wantLine && '口播', wantShort && '精简', wantCam && '镜头节奏', wantDesc && '画面描述'].filter(Boolean).join('、') || '整体表现'
  const steps = [`读取 ${shots.length} 幕脚本`, `理解需求：优化${focus}`, ...changes.map((c) => `改写第${cnNum(c.shot)}幕的${c.field}`), '检查前后幕衔接']
  return { steps, changes, shots: next }
}

/* ---------------- 分镜清单（演示：按幕拆解为约 5 秒一个的分镜） ---------------- */
/** 一句台词：说话人（@数字人 / 旁白）+ 语气 + 内容 */
export type Line = { who: string; tone: string; text: string }
/** 一个分镜：act 为所在幕序号（0 起），start / end 为在成片中的起止秒数 */
export type Frame = { id: string; act: number; start: number; end: number; plot: string; lines: Line[]; lens: string; photo: string; lock: string; negative: string; sfx: string }
export const AVATAR = '数字人小王'
const NARRATION = ['用过太多同类产品，总有些小烦恼说不出口。', '每一处细节，都是为了更安心的陪伴。', '看得见的品质，用得出的放心。', '一次体验，就能感受到不一样。']
const LENS = ['中近景，平视机位，轻微手持晃动增强真实感', '特写，缓慢推近，聚焦材质细节', '近景环绕，焦点跟随产品移动', '全景缓慢拉远，交代使用环境']
const PHOTO = ['柔光箱主光 + 环境补光，色温 5000K，浅景深虚化背景', '侧逆光勾勒轮廓，微距镜头，f/2.8 浅景深', '自然窗光为主，反光板补暗部，色温 5600K', '暖色顶光营造氛围，背景轻微虚化']
const SFX = ['轻柔钢琴 BGM 渐入', '布料摩擦细声 + 轻柔 BGM', '环境底噪 + 婴儿轻笑声', '转场“嗖”声 + BGM 节拍点']
const NEGATIVE = '画面无文字水印；人物五官与手部无畸形；产品 logo 不变形、不遮挡'
export const fmtSec = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`
export const frameNo = (i: number) => `第 ${String(i + 1).padStart(2, '0')} 镜`
/** 由脚本生成分镜：每幕按约 5 秒拆分；每幕第一镜由数字人说出本幕口播，其余镜为产品特写 + 旁白 */
/** 每个片段（幕）在基础分镜外追加的分镜数 */
const EXTRA_FRAMES = 6
/** 追加分镜的画面剧情（依次取用）：围绕商品展示、细节、使用场景与收尾展开 */
const DETAIL_PLOTS: ((p: string) => string)[] = [
  (p) => `特写聚焦${p}实物，旁白以温柔客观的语气讲述台词1，画面缓慢推近，突出材质细节。`,
  (p) => `${AVATAR}手持${p}向镜头展示，旁白讲述台词1，镜头跟随产品轻微移动。`,
  (p) => `微距镜头扫过${p}表面纹理与做工细节，旁白讲述台词1，光影随镜头缓慢流动。`,
  (p) => `真实使用场景中，${AVATAR}自然地使用${p}，旁白讲述台词1，画面温暖明亮。`,
  (p) => `${p}多角度旋转展示，核心卖点字幕依次弹出，旁白讲述台词1。`,
  (p) => `${p}与包装、配件整齐摆放的俯拍画面，旁白讲述台词1，镜头缓慢下移。`,
  (p) => `${AVATAR}面向镜头点头微笑，手指向画面中的${p}，旁白讲述台词1，节奏轻快收尾。`,
]
/**
 * 按脚本拆解分镜（演示）：每幕基础分镜数约每 5 秒 1 个，再追加 EXTRA_FRAMES 个；
 * 分镜时间以整秒计、每个分镜至少 1 秒，因此单幕分镜数不超过该幕秒数。
 */
export function draftFrames(shots: Shot[], product = '产品'): Frame[] {
  const out: Frame[] = []
  let t = 0
  shots.forEach((s, a) => {
    // 上限取整秒：保证分镜数为整数，时长若含小数，余量并入最后一镜
    const n = Math.max(1, Math.min(Math.round(s.sec / 5) + EXTRA_FRAMES, Math.floor(s.sec)))
    const base = Math.floor(s.sec / n)
    for (let k = 0; k < n; k++) {
      const sec = k < n - 1 ? base : s.sec - base * (n - 1)
      const i = out.length
      const line = lineOf(s) || sceneOf(s)
      const narrate: Line = { who: '旁白', tone: '温柔客观', text: NARRATION[i % NARRATION.length] }
      const lines: Line[] = k === 0 ? [{ who: AVATAR, tone: '温柔共情，气声耳语', text: line }, ...(a % 2 === 0 ? [narrate] : [])] : [narrate]
      const plot =
        k === 0
          ? `${sceneOf(s)}，${AVATAR}正对镜头站立，神情关切地看向观众，说出台词1的内容。`
          : DETAIL_PLOTS[(k - 1) % DETAIL_PLOTS.length](product)
      out.push({ id: `${s.id}-f${k}`, act: a, start: t, end: t + sec, plot, lines, lens: LENS[(a + k) % LENS.length], photo: PHOTO[(a + k) % PHOTO.length], lock: `[${AVATAR}]形象一致性锁定；[${product}]产品外观锁定`, negative: NEGATIVE, sfx: SFX[i % SFX.length] })
      t += sec
    }
  })
  return out
}
const lineText = (f: Frame) => f.lines.map((l, i) => `台词${String(i + 1).padStart(2, '0')} @${l.who} ${l.tone}：「${l.text}」`).join('\n')
/** AI 分镜助手（演示）：按需求关键词改写各分镜的对应字段；changes.shot 为分镜序号（1 起） */
export function reviseFrames(prompt: string, frames: Frame[]) {
  const wantLine = /台词|口播|文案|话术|口语|语气/.test(prompt)
  const wantShort = /短|精简|简洁|压缩/.test(prompt)
  const wantLens = /镜头|运镜|景别|机位|节奏|紧凑/.test(prompt)
  const wantPhoto = /光|摄影|色温|景深|质感/.test(prompt)
  const wantPlot = /画面|剧情|场景|氛围|开场|吸引|钩子/.test(prompt)
  const wantSfx = /音效|音乐|BGM|声音/i.test(prompt)
  const wantNeg = /负面|避免|禁止|不要/.test(prompt)
  const none = ![wantLine, wantShort, wantLens, wantPhoto, wantPlot, wantSfx, wantNeg].some(Boolean)
  const changes: Change[] = []
  const next = frames.map((f, i) => {
    let g = f
    const set = <K extends keyof Frame>(field: string, k: K, v: Frame[K], show: (x: Frame) => string) => {
      if (v === g[k]) return
      const before = show(g)
      g = { ...g, [k]: v }
      changes.push({ shot: i + 1, field, before, after: show(g) })
    }
    if (wantLine || wantShort || (none && i === 0))
      set(
        '台词',
        'lines',
        g.lines.map((l) => ({ ...l, text: wantShort ? `${strip(l.text).split(/[，,]/)[0].replace(/[。！？!?]+$/, '')}！` : l.who === AVATAR ? HOOKS[i % HOOKS.length] + strip(l.text) : l.text })),
        lineText,
      )
    const hook = '开场 1 秒内给出强视觉钩子，'
    if ((wantPlot || none) && i === 0 && !g.plot.startsWith(hook)) set('画面剧情', 'plot', hook + g.plot, (x) => x.plot)
    if (wantLens && !g.lens.includes('节奏更紧凑')) set('镜头语言', 'lens', `${g.lens}，切换节奏更紧凑`, (x) => x.lens)
    if (wantPhoto && !g.photo.includes('轮廓光')) set('摄影技术', 'photo', `${g.photo}，加强轮廓光提升质感`, (x) => x.photo)
    if (wantSfx && !g.sfx.includes('鼓点')) set('音效', 'sfx', `${g.sfx}，叠加轻快鼓点`, (x) => x.sfx)
    if (wantNeg && !g.negative.includes('闪烁')) set('负面约束', 'negative', `${g.negative}；避免画面闪烁与跳帧`, (x) => x.negative)
    return g
  })
  const focus = [wantLine && '台词', wantShort && '精简', wantLens && '镜头语言', wantPhoto && '摄影技术', wantPlot && '画面剧情', wantSfx && '音效', wantNeg && '负面约束'].filter(Boolean).join('、') || '整体表现'
  const steps = [`读取 ${frames.length} 个分镜`, `理解需求：优化${focus}`, ...changes.slice(0, 6).map((c) => `改写${frameNo(c.shot - 1)}的${c.field}`), ...(changes.length > 6 ? [`改写其余 ${changes.length - 6} 处`] : []), '检查前后镜头衔接']
  return { steps, changes, frames: next }
}
