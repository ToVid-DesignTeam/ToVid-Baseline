import { useState } from 'react'
import {
  BarChart3,
  Building2,
  Cpu,
  GlowGrid,
  Layers,
  ShieldCheck,
  Users,
  type LucideIcon,
} from '@/aurora-kit'
import AuroraCard, { type AuroraCardVariant } from './AuroraCard'
import type { Viewport } from './hooks'

interface SubStep {
  title: string
  desc: string
}

interface ReasonItem {
  no: string
  tag: string
  line1: string
  line2?: string
  desc: string
  subSteps?: SubStep[]
  callout?: string
}

interface ReasonCategory {
  id: string
  label: string
  range: string
  tagline: string
  icon: LucideIcon
  layout: 'grid-3' | 'delivery-bento' | 'grid-2'
  reasons: ReasonItem[]
}

const CATEGORIES: ReasonCategory[] = [
  {
    id: 'tech',
    label: '技术能力',
    range: '01 – 06',
    tagline: '技术撑底座 · 产线跑全链 · 五维一体 效果为证',
    icon: Cpu,
    layout: 'grid-3',
    reasons: [
      {
        no: '01',
        tag: 'AI 原生架构',
        line1: '不是给旧流程贴 AI 标签',
        line2: '是从零按 AI 逻辑打造',
        desc: '传统视频生产是先有流程再接 AI。万象拓影从第一天就按大模型的推理逻辑设计——AI 不是外挂插件，而是系统的大脑：理解、判断、执行，一气呵成。',
      },
      {
        no: '02',
        tag: '多模型分档调度',
        line1: '不是一个模型打天下',
        line2: '是按场景调度模型组合',
        desc: '主流模型全量接入，不同业务场景推荐不同模型组合，也能交叉使用，新模型持续接入。',
      },
      {
        no: '03',
        tag: '多模态可控生成',
        line1: '文生视频、图生视频、首尾帧续写',
        line2: '参考图约束、局部精修',
        desc: '对镜头语言、光影色调、产品形态、人物形象做精细化控制，降低生成随机性，保障系列素材视觉统一，减少反复调试成本。',
      },
      {
        no: '04',
        tag: '画质与一致性底座',
        line1: '商业实拍质感',
        line2: '动作与文字都要稳',
        desc: '针对商业实拍质感、物体运动一致性、文字渲染持续优化，弱化 AI 常见的扭曲与闪烁问题。',
      },
      {
        no: '05',
        tag: '三层能力架构',
        line1: '让几百人同时用的时候不崩',
        desc: '18 年架构经验，做过千万级并发的 AI 商用服务，主导过性能十倍提升的重构。配套会员分层算力体系，按量级匹配生成优先级、分辨率与时长权益。',
      },
      {
        no: '06',
        tag: '电商大模型定向训练',
        line1: '不是通用大模型',
        line2: '是懂电商的大模型',
        desc: '覆盖选品、投放、转化与经营结果，让模型输出的是能卖货的内容，而不是好看的内容。',
      },
    ],
  },
  {
    id: 'product',
    label: '产品能力',
    range: '07 – 12',
    tagline: '产品跑全链 · 场景全覆盖 · 五维一体 效果为证',
    icon: Layers,
    layout: 'grid-3',
    reasons: [
      {
        no: '07',
        tag: '平台内洞察选题',
        line1: '不用跳出系统',
        line2: '就能决定拍什么',
        desc: '内置抖音爆款库，覆盖大健康、个护美妆等品类近期爆款带货视频；支持抖音、小红书、快手等平台链接直接进入拆解流程，选中即可一键拆解复刻。',
      },
      {
        no: '08',
        tag: '爆款拆解结构化',
        line1: '把一条爆款',
        line2: '拆成能复刻的零件',
        desc: '自动提取口播、字幕与画面元素生成分镜拆解表，可挑选具体分镜单独复刻，并按复刻难度推荐「元素工坊 / 逆向工坊」路径。',
      },
      {
        no: '09',
        tag: '卖点卡与数字人体系',
        line1: '商品资料变成卖点卡',
        line2: '数字人和音色可绑定',
        desc: '资产库按电商业务分类（角色 / 商品 / 道具 / 场景 / 参考图），商品沉淀卖点与多角度素材；数字人支持文生图生、可绑音色、衍生形象互相关联。',
      },
      {
        no: '10',
        tag: '多路径创作与合成',
        line1: '复刻、原创、画布、梦工厂',
        line2: '四条路都能出片',
        desc: '自主创作、元素工坊、逆向工坊、批量复刻切片裂变、动作复刻、一键梦工厂、万象画布、百宝箱多路径并行；产品中自有剪辑台，无需跳出拓影就可生成成片。',
      },
      {
        no: '11',
        tag: '面向投放的产品设计',
        line1: '成片直接进投放',
        line2: '不只当创意素材',
        desc: '围绕商品种草、产品展示、剧情短素材优化；支持批量生成变体做多版本测款，与千川素材分析关联，形成可追踪转化的流量资产。',
      },
      {
        no: '12',
        tag: '企业级资产管理',
        line1: '资产属于企业',
        line2: '不属于某一个人',
        desc: '角色、商品、卖点、素材、爆款模板与成功经验全部沉淀在企业资产库里，与人员权限绑定。人走了资产留下，换人接手也不用从零再来一遍。',
      },
    ],
  },
  {
    id: 'delivery',
    label: '交付与服务',
    range: '13 – 15',
    tagline: '服务交付保落地 · 五维一体 效果为证',
    icon: Users,
    layout: 'delivery-bento',
    reasons: [
      {
        no: '13',
        tag: 'FDE 深度交付体系',
        line1: 'FDE 团队 1 对 1 全程跟进',
        line2: '交付的是效果不是账号',
        desc: 'FDE 不是客服也不是售前，是常驻客户现场的前线工程师。团队梳理业务流程与 SOP、建模 Workflow、代跑上线优化，把业务经验沉淀成可复用的 Skill 与 Agent 策略。',
        subSteps: [
          { title: '业务流程梳理', desc: '把投放节奏与转人工边界摸清' },
          { title: 'SOP 建模', desc: '把客服与内容标准转成规则' },
          { title: 'Workflow 落地', desc: '沉淀成 Agent 可执行的流程' },
          { title: '上线优化', desc: '现场或远程陪跑，真实业务直接调优' },
        ],
        callout: 'AI 准确率不到 70% 时你掌控，到了 70–80% 逐步放权，不想放的场景随时收回',
      },
      {
        no: '14',
        tag: '出片模式多样',
        line1: '爆款复刻、自主创作、万象画布',
        line2: '任你选择',
        desc: '想复刻一个跑通的爆款，想从零做一条原创，还是想在万象画布上搭自己的产线——出片模式随你选，不用迁就工具。',
        subSteps: [
          { title: '爆款复刻', desc: '拆成可替换的骨架，换人换品换场景裂变' },
          { title: '自主创作', desc: '给一个商品和一句想法，数字员工接力写完拍完剪完' },
          { title: '万象画布', desc: '脚本素材数字人摊在一张画布上，连几条线就搭出流水线' },
          { title: '编导产线', desc: '像跟编导聊天，几个来回聊成能直接开拍的脚本' },
        ],
        callout: 'AI 准确率不到 70% 时你掌控，到了 70–80% 逐步放权，不想放的场景随时收回',
      },
      {
        no: '15',
        tag: '数据飞轮持续进化',
        line1: '产线越用越像',
        line2: '你的老员工',
        desc: '真实业务持续反哺，产线越用越懂业务。高 ROI 视频主动提醒并推荐下一步动作，复盘结论回流到选题、元素提取与脚本环节。',
      },
    ],
  },
  {
    id: 'market',
    label: '市场验证',
    range: '16 – 18',
    tagline: '市场验规模 · 五维一体 效果为证',
    icon: BarChart3,
    layout: 'grid-3',
    reasons: [
      {
        no: '16',
        tag: '企业验证',
        line1: '200+ 企业客户',
        line2: '短时间跑出的真增量',
        desc: '覆盖行业 20+、品类 200+，真实场景里跑出来的数据。',
      },
      {
        no: '17',
        tag: '市场口碑',
        line1: '不是签了就结束',
        line2: '是持续用下去',
        desc: '核心客户续约率 95%，用得下去才说明效果。',
      },
      {
        no: '18',
        tag: '效果数据',
        line1: '单条人力成本',
        line2: '降了 60%',
        desc: '单条视频制作人力大幅下降，月均节省与年化金额可测算。',
      },
    ],
  },
  {
    id: 'team',
    label: '团队与背景',
    range: '19 – 20',
    tagline: '团队铸壁垒 · 五维一体 效果为证',
    icon: Building2,
    layout: 'grid-2',
    reasons: [
      {
        no: '19',
        tag: '团队基因',
        line1: '中科院 + 西北工业大学',
        line2: '叠加电商实战基因',
        desc: '核心成员来自中科院、西北工业大学等科研院所，团队硕博占比超 64%（博士 20%、硕士 44%），核心算法岗 100% 硕士以上；科研院所的学术深度、大厂 AI 与特种行业的工程纪律打底，再叠加电商实战基因，才既跑得稳，也卖得动。',
      },
      {
        no: '20',
        tag: '产线全栈自研',
        line1: '不是拼装现成工具',
        line2: '是自研一整条产线',
        desc: '从选题筛选算法、素材引擎到批量渲染与质检体系，全链路自研、自主可控。目前已支撑单日峰值出片 10000+、200+ 企业客户与 3000+ 创作账号的稳定运行 —— 产线怎么跑、迭代多快，由我们自己说了算。',
      },
    ],
  },
]

const CARD_VARIANTS: AuroraCardVariant[] = ['pink-violet', 'blue-violet', 'violet-blue', 'blue-violet', 'violet-blue', 'pink-violet']

export default function TwentyReasonsSection({ vp }: { vp: Viewport }) {
  const [activeCat, setActiveCat] = useState(0)
  const current = CATEGORIES[activeCat]

  return (
    <section
      id="reasons"
      aria-labelledby="reasons-heading"
      className={`scroll-mt-16 bg-transparent ${vp.mobile ? 'px-5 py-16' : 'px-10 py-24'}`}
    >
      <div className="mx-auto max-w-7xl">
        {/* 顶部标题与五大维度单行切换器 */}
        <div className={`flex justify-between gap-6 ${vp.mobile || !vp.wide ? 'flex-col items-start' : 'items-end'}`}>
          <div>
            <div className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.06em] text-accent">
              <span aria-hidden className="h-px w-4 bg-accent" />
              <span>WHY TOVID</span>
            </div>
            <h2
              id="reasons-heading"
              className={`mt-3 font-black tracking-[-0.03em] ${
                vp.mobile ? 'text-[26px] leading-[1.26]' : 'text-[38px] leading-[1.22]'
              }`}
            >
              <span className="block text-fg">选择万象拓影 ToVid</span>
              <span className="text-brand mt-1.5 block w-fit">的 20 个理由</span>
            </h2>
            <p className="mt-3 text-[14px] text-fg-2">{current.tagline}</p>
          </div>

          {/* 五大维度胶囊分段切换器（消除原型繁琐的双层 20 次点击，点击任一维度即平铺该组完整理由） */}
          <div
            role="tablist"
            aria-label="选择理由维度"
            className={`flex gap-1.5 rounded-full bg-surface/80 p-1.5 shadow-[var(--shadow-2)] ring-1 ring-line backdrop-blur-md ${
              vp.mobile ? 'w-full overflow-x-auto' : 'shrink-0'
            }`}
          >
            {CATEGORIES.map((cat, idx) => {
              const on = idx === activeCat
              const Icon = cat.icon
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActiveCat(idx)}
                  className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-all duration-200 ${
                    on
                      ? 'bg-accent text-white shadow-[var(--shadow-glow)]'
                      : 'text-fg-2 hover:bg-surface-2/80 hover:text-fg'
                  }`}
                >
                  <Icon size={16} />
                  <span>{cat.label}</span>
                  <span
                    className={`num rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                      on ? 'bg-white/20 text-white' : 'bg-surface-2 text-fg-3'
                    }`}
                  >
                    {cat.reasons.length}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 当前维度的理由卡片矩阵（按组内数量自动采用 3×2、交付双大卡+通栏飞轮、3列或2列满格排布） */}
        {current.layout === 'delivery-bento' ? (
          <GlowGrid
            key={current.id}
            className={`${vp.mobile ? 'mt-5 grid-cols-1' : 'mt-10 grid-cols-12'} grid gap-5`}
          >
            {current.reasons.map((item, idx) => {
              const isFullRow = idx === 2
              return (
                <AuroraCard
                  key={item.no}
                  glow
                  variant={CARD_VARIANTS[idx % CARD_VARIANTS.length]}
                  radius="xl"
                  className={`flex flex-col justify-between p-6 ${
                    vp.mobile ? '' : isFullRow ? 'col-span-12 p-7' : 'col-span-6 p-7'
                  }`}
                >
                  <ReasonCardContent item={item} horizontal={isFullRow && !vp.mobile} mobile={vp.mobile} />
                </AuroraCard>
              )
            })}
          </GlowGrid>
        ) : (
          <GlowGrid
            key={current.id}
            className={`${vp.mobile ? 'mt-5' : 'mt-10'} grid gap-5 ${
              vp.mobile ? 'grid-cols-1' : current.layout === 'grid-2' ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {current.reasons.map((item, idx) => (
              <AuroraCard
                key={item.no}
                glow
                variant={CARD_VARIANTS[idx % CARD_VARIANTS.length]}
                radius="xl"
                className={`flex flex-col justify-between ${current.layout === 'grid-2' && !vp.mobile ? 'p-8' : 'p-6'}`}
              >
                <ReasonCardContent item={item} horizontal={false} mobile={vp.mobile} />
              </AuroraCard>
            ))}
          </GlowGrid>
        )}
      </div>
    </section>
  )
}

function ReasonCardContent({
  item,
  horizontal,
  mobile,
}: {
  item: ReasonItem
  horizontal: boolean
  mobile: boolean
}) {
  if (horizontal) {
    return (
      <div className="flex flex-col">
        <ReasonBadge no={item.no} tag={item.tag} />
        <div className="mt-4 grid grid-cols-12 items-center gap-8">
          <h3 className="col-span-5 text-[22px] leading-[1.28] font-bold tracking-tight text-fg">
            <span className="block">{item.line1}</span>
            {item.line2 && <span className="mt-0.5 block text-accent-hover">{item.line2}</span>}
          </h3>
          <p className="col-span-7 text-[14px] leading-relaxed text-fg-2">{item.desc}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <ReasonBadge no={item.no} tag={item.tag} />

        <h3 className={`mt-4 leading-[1.3] font-bold tracking-tight text-fg ${item.subSteps ? 'text-[20px]' : 'text-[18px]'}`}>
          <span className="block">{item.line1}</span>
          {item.line2 && <span className="mt-0.5 block">{item.line2}</span>}
        </h3>

        <p className="mt-3 text-[13px] leading-relaxed text-fg-2">{item.desc}</p>

        {item.subSteps && (
          <div className={`mt-5 grid gap-2.5 ${mobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {item.subSteps.map((sub) => (
              <div key={sub.title} className="rounded-md bg-surface-2/70 p-3.5">
                <div className="text-[13px] font-bold text-fg">{sub.title}</div>
                <div className="mt-1 text-[12px] leading-snug text-fg-3">{sub.desc}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {item.callout && (
        <div className="mt-5 flex items-start gap-2 rounded-md bg-accent-soft px-3.5 py-2.5 text-[12px] font-medium leading-relaxed text-accent">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" />
          <span>{item.callout}</span>
        </div>
      )}
    </div>
  )
}

function ReasonBadge({ no, tag }: { no: string; tag: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-[12px] font-semibold text-accent">
        <span className="num font-bold">理由 {Number(no)}</span>
        <span aria-hidden>·</span>
        <span>{tag}</span>
      </span>
      <span className="num text-[11px] font-medium text-fg-3">{no} / 20</span>
    </div>
  )
}
