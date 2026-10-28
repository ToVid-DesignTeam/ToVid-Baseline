/*
 * 落地页静态 Mock 数据：页面不发起任何接口请求，媒体均为可替换的示例素材。
 */

/** 首屏轮播项 */
export interface CarouselItem {
  id: number
  title: string
  desc: string
  /** 示例视频（公共示例素材，上线前替换为正式宣传片） */
  videoSrc: string
}

/** 核心功能图文行（左文右图 / 左图右文交替） */
export interface Feature {
  id: "breakdown" | "replication"
  mainTitle: string
  subTitle: string
  desc: string
  btnText: string
  /** 按钮跳转的站内路由 */
  route: string
}

/** 页脚链接：有 route 走站内跳转，否则为暂未上线的资源页（点击给出提示） */
export interface FooterLink {
  label: string
  route?: string
}

const SAMPLE =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample"

export const CAROUSEL_ITEMS: CarouselItem[] = [
  {
    id: 1,
    title: "移花接木，爆款重生",
    desc: "保留原片结构，仅替换画面中商品、背景、人物等元素。",
    videoSrc: `${SAMPLE}/BigBuckBunny.mp4`,
  },
  {
    id: 2,
    title: "庖丁解牛，批量造爆款",
    desc: "基于反向提示词，自由创作同款。",
    videoSrc: `${SAMPLE}/ForBiggerEscapes.mp4`,
  },
  {
    id: 3,
    title: "告别抽卡，帧帧可控。",
    desc: "保持人物、产品、场景一致性，减少抽卡频率。",
    videoSrc: `${SAMPLE}/ForBiggerFun.mp4`,
  },
  {
    id: 4,
    title: "零门槛全流程产出",
    desc: "仅需提供商品素材，AI 自动匹配高转化分镜脚本，全自动生成符合流量逻辑的带货短视频，无需专业剪辑技能。",
    videoSrc: `${SAMPLE}/ForBiggerJoyrides.mp4`,
  },
  {
    id: 5,
    title: "180s 长视频输出",
    desc: "原生支持三分钟完整叙事视频，长时序画面连贯无断层，适配种草、测评、剧情类完整带货内容。",
    videoSrc: `${SAMPLE}/ForBiggerMeltdowns.mp4`,
  },
]

/** Unsplash 示例图：服务端按需裁切，用于产品界面示意图中的视频帧（上线前替换为真实素材） */
export const still = (photo: string, w: number, h: number) =>
  `https://images.unsplash.com/${photo}?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=${w}&h=${h}`

/** 示意图素材：Photo by Sou Jest / pmv chamara / Rezli on Unsplash */
export const PHOTOS = {
  a: "photo-1789922129938-f02af2785d19",
  b: "photo-1633793566189-8e9fe6f817fc",
  c: "photo-1610716632424-4d45990bcd48",
} as const

export const FEATURES: Feature[] = [
  {
    id: "breakdown",
    mainTitle: "爆款拆解 · 解码流量密码",
    subTitle: "AI 拆解爆款底层逻辑，让成功可复制",
    desc: "AI 自动分析爆款视频的成功要素，输出专业拉片报告；一键生成视频大模型专属提示词，直接用于复刻创作，并沉淀爆款结构模板，批量复制成功经验。",
    btnText: "去拆解",
    route: "toolbox/breakdown",
  },
  {
    id: "replication",
    mainTitle: "智能复刻 · 一键生成成片",
    subTitle: "复用爆款骨架，批量产出高转化成片",
    desc: "基于拆解结果，元素工坊保留原片质感、快速替换商品与场景，逆向工坊沿用爆款结构、由 AI 全新生成。把一条爆款，变成一整个内容工厂。",
    btnText: "去复刻",
    route: "smart-create/element",
  },
]

export const FOOTER_PRODUCT: FooterLink[] = [
  { label: "万象智作", route: "smart-create" },
  { label: "爆款拆解", route: "toolbox/breakdown" },
  { label: "元素工坊", route: "smart-create/element" },
  { label: "逆向工坊", route: "smart-create/reverse" },
  { label: "万象画布", route: "canvas" },
]

export const FOOTER_RESOURCES: FooterLink[] = [
  { label: "新手教程" },
  { label: "帮助中心" },
  { label: "更新日志" },
  { label: "服务协议" },
  { label: "隐私政策" },
]
