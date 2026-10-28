/** 精选作品示例数据（演示用临时数据，接入作品接口后替换） */
export type Work = { id: string; cat: number; title: string; photo: string; img: string; video: string; ratio: number; duration: number; author: string; avatar: string }

export const CATS = ['带货视频', '商业广告', '影视作品', '短剧', '漫剧']

/** 按比例裁切缩略图：ratio = 宽 / 高 */
export const thumb = (id: string, ratio: number, w = 480) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${Math.round(w / ratio)}&q=75`
const face = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=faces&w=80&h=80&q=70`

const AUTHORS = [
  { name: '光影造梦师', avatar: face('photo-1534528741775-53994a69daeb') },
  { name: '拓影工作室', avatar: face('photo-1659356576362-b5d6ace37de0') },
  { name: '镜头诗人阿九', avatar: face('photo-1687298703924-0d11be697d8b') },
  { name: 'AI 导演 Kris', avatar: face('photo-1616639943825-e0fbad20a3d3') },
  { name: '漫想家 Mo', avatar: face('photo-1604904612715-47bf9d9bc670') },
  { name: '小野短剧社', avatar: face('photo-1695757002354-8bca71d087c7') },
  { name: '星河映画', avatar: face('photo-1645633094375-f5c829cd33d3') },
  { name: '造物实验室', avatar: face('photo-1767127209423-2ac69b95971c') },
]

const W = 16 / 9
const T = 9 / 16

/** 各分类：画面（影视风格、带文字的招牌 / 包装 / 海报）、画面比例循环规则、标题、同一作品的多个版本后缀 */
const POOLS: { photos: string[]; ratios: number[]; titles: string[]; tails: string[] }[] = [
  {
    photos: ['photo-1758110560366-5c6aec4c9afb', 'photo-1600185365483-26d7a4cc7519', 'photo-1772191399367-91ed8d95664b', 'photo-1718490953028-021d352b14fd', 'photo-1760860992203-85ca32536788', 'photo-1656230259229-aa2634e3352c', 'photo-1643123158858-eac2aabaa1ec', 'photo-1758871992965-836e1fb0f9bc', 'photo-1617659512089-6fdec6c54406', 'photo-1764694187721-a5035d777fdf', 'photo-1635868388973-c49ca747a83b'],
    ratios: [T, T, W, T, W],
    titles: ['一支香水的午夜独白', '黑金精华 3 秒质感开箱', '空军一号的街头宣言', '敏感肌的温柔急救包', '高定香氛 · 光之容器', '白色球鞋的极简美学', '油头救星洗护三件套', '男士古龙水 · 三重气场', '小白鞋清洁前后对比', '玻尿酸精华的透亮实验', '早 C 晚 A 护肤全流程', '一瓶身体乳的四季故事', '平价香氛也能拍出高级感'],
    tails: ['', ' · 达人口播版', ' · 剧情种草版', ' · 直播切片版'],
  },
  {
    photos: ['photo-1742650184160-20526612b025', 'photo-1613487957484-32c977a8bd62', 'photo-1740265638033-f10eeff7d7c2', 'photo-1739220767008-76312912fd59', 'photo-1586226975549-92f30bfd6f03', 'photo-1768025719875-48ed072f3084', 'photo-1789720267778-828e5756c605', 'photo-1520316587275-5e4f06f355e6', 'photo-1627133805065-5083466be4f7', 'photo-1742651363564-837ba7a878fb'],
    ratios: [W, T, W, W, T],
    titles: ['今夜微醺 · 鸡尾酒品牌片', '秋叶原不眠夜 · 城市形象片', '霓虹酒吧 · 夜生活品牌大片', '东方料理 · 灯笼下的味道', '复古酒馆开业 TVC', '石上之香 · 奢品香氛广告', '电玩街区 · 潮流品牌联名', '五色鞋墙 · 运动品牌新季', '老街招牌 · 城市文旅宣传', '红光之下 · 夜经济主题片', '一杯咖啡的清晨仪式', '新能源车 · 城市穿行', '国潮茶饮 · 品牌焕新'],
    tails: ['', ' · 15s 版', ' · 30s 版', ' · 竖屏投放版'],
  },
  {
    photos: ['photo-1755830806360-f0d49b40994b', 'photo-1674473191471-126ceaf72e95', 'photo-1499426666029-5c0678a1d89a', 'photo-1707008441301-bc50ee81509c', 'photo-1627133805103-ce2d34ccdd37', 'photo-1758590776495-ca8a628d1013', 'photo-1636337897543-83b55150608f', 'photo-1742924937109-1eb087fcb8c2', 'photo-1776197739075-e492fcd2cb46', 'photo-1541415109140-571dd7c83b75', 'photo-1634733049839-0292be607569'],
    ratios: [W, W, T, W, W, T],
    titles: ['最后一场电影', '霓虹之下', '中央影院的告别', '散场之后', '纽约午夜漫游', '暗室', '首映之夜', '红色信号', '无声证词', '胶片时代', '她在黑暗中歌唱', '雾港往事', '长夜将尽'],
    tails: ['', ' · 正式预告', ' · 先导预告', ' · 幕后花絮'],
  },
  {
    photos: ['photo-1513279922550-250c2129b13a', 'photo-1759273621970-79e048b38cd2', 'photo-1774915065726-b78961464f43', 'photo-1543980912-0ded4a934ffe', 'photo-1601042879364-f3947d3f9c16', 'photo-1756277623973-3717bc2d4427', 'photo-1742671170950-caa860abf566', 'photo-1504730513966-dfcd6e53fdc8', 'photo-1665712638676-ff7045551805', 'photo-1742651430060-e2f2ba96247c', 'photo-1778163898987-afd5889431e1'],
    ratios: [T, T, T, W],
    titles: ['总裁的契约恋人', '雨夜重逢', '她从霓虹中走来', '闪婚后我成了豪门继承人', '离开你的第 100 天', '女总监的逆袭', '唐人街夜话', '山顶的告白', '伞下的秘密', '重生之我在夜市摆摊', '江边那盏灯', '替身新娘', '三十岁的心动'],
    tails: [' · 第 1 集', ' · 第 2 集', ' · 第 3 集', ' · 第 4 集'],
  },
  {
    photos: ['photo-1768142206945-35402ab4dc6c', 'photo-1763315371360-96015292bbf8', 'photo-1590796583326-afd3bb20d22d', 'photo-1768142206940-dd29908ec630', 'photo-1763732397864-5b860bb298b0', 'photo-1777033751070-9ab9b76576ff', 'photo-1705831156575-a5294d295a31', 'photo-1790351398142-252c8991c754', 'photo-1635615907382-9bee0f68ba57', 'photo-1742651440406-988de678ddc0', 'photo-1635615907408-b7c194858608'],
    ratios: [T, W, T, T, W],
    titles: ['龙珠少年传', '蓝甲战记', '秋叶原的异世界入口', '剑与星河', '漫画家的第二人生', '街角便利店的妖怪', '纸上英雄', '涂鸦墙里的少女', '霓虹单车侠', '赤色符咒', '东京夜行者', '机甲学院', '猫咪侦探事务所'],
    tails: [' · 第 1 话', ' · 第 2 话', ' · 第 3 话', ' · 第 4 话'],
  },
]

/** 悬浮自动播放用的示例视频（CC0 / 公开测试片源），时长为片源实际时长（秒） */
const CLIPS: [string, number][] = [
  ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 5],
  ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4', 6],
  ['https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4', 10],
  ['https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 10],
  ['https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 10],
]

/** 精选作品：每个分类 52 个（13 部作品 × 4 个版本 / 集数），共 260 个；16:9 与 9:16 混排 */
export const WORKS: Work[] = POOLS.flatMap((p, cat) =>
  p.tails.flatMap((tail, v) =>
    p.titles.map((t, j) => {
      const i = v * p.titles.length + j
      const ratio = p.ratios[(i + v) % p.ratios.length]
      const photo = p.photos[(j + v * 3) % p.photos.length]
      const a = AUTHORS[(j * 3 + cat * 5 + v) % AUTHORS.length]
      const [video, duration] = CLIPS[(i + cat) % CLIPS.length]
      return { id: `w${cat}-${i}`, cat, title: `${t}${tail}`, photo, img: thumb(photo, ratio), video, ratio, duration, author: a.name, avatar: a.avatar }
    }),
  ),
)

export const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const fmtRatio = (r: number) => (r > 1 ? '16:9 横屏' : '9:16 竖屏')
