import { fmtDay, todayNo } from '@/aurora-kit'

/** 灵感视频示例数据（临时数据，接入内容接口后替换） */
export type Inspo = { id: string; title: string; photo: string; img: string; video: string; ratio: number; duration: number; author: string; avatar: string; fans: number; level: number; plays: number; likes: number; days: number }

/** 按比例裁切缩略图：ratio = 宽 / 高 */
export const thumb = (id: string, ratio: number, w = 480) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${Math.round(w / ratio)}&q=75`
const face = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=faces&w=72&h=72&q=70`

const AUTHORS = [
  { name: '种草研究所', fans: 2860000, level: 5, avatar: face('photo-1534528741775-53994a69daeb') },
  { name: '鞋柜里的阿杰', fans: 428000, level: 3, avatar: face('photo-1659356576362-b5d6ace37de0') },
  { name: '护肤小白兔', fans: 1153000, level: 4, avatar: face('photo-1687298703924-0d11be697d8b') },
  { name: '穿搭日记 Lynn', fans: 86500, level: 2, avatar: face('photo-1616639943825-e0fbad20a3d3') },
  { name: '好物开箱王', fans: 3420000, level: 5, avatar: face('photo-1604904612715-47bf9d9bc670') },
  { name: '城市漫游指南', fans: 12800, level: 1, avatar: face('photo-1695757002354-8bca71d087c7') },
  { name: '精致生活家', fans: 634000, level: 3, avatar: face('photo-1645633094375-f5c829cd33d3') },
  { name: '测评老实人', fans: 247000, level: 2, avatar: face('photo-1767127209423-2ac69b95971c') },
]

const R = { tall: 9 / 16, portrait: 3 / 4, square: 1, wide: 4 / 3 }
const raw: [string, string, number, number, number, number][] = [
  // [标题, 图片, 比例, 时长(秒，占位，实际取片源时长), 播放, 点赞]
  ['油皮亲妈！这瓶玫瑰果油我回购了 5 次', 'photo-1779228900994-5b055597a0ec', R.square, 42, 1286000, 32400],
  ['跑步 3 年终于找到不累脚的跑鞋，真实上脚测评', 'photo-1560769629-975ec94e6a86', R.tall, 58, 2453000, 61200],
  ['通勤穿搭公式｜一件外套搭出一周不重样', 'photo-1590886157883-2c3fafa47223', R.tall, 36, 986000, 21800],
  ['精华液要这样涂才吸收！90% 的人都用错了', 'photo-1764694187721-a5035d777fdf', R.portrait, 64, 1732000, 45600],
  ['夜景 vlog｜城市灯光下的高级感拍法', 'photo-1679212839469-fb16a48919ce', R.wide, 95, 542000, 12300],
  ['平价复古球鞋推荐，学生党闭眼入', 'photo-1600185365483-26d7a4cc7519', R.wide, 47, 1120000, 28900],
  ['视黄醇新手入门，避开这 3 个坑', 'photo-1773567844398-debd18f215b4', R.square, 72, 865000, 19700],
  ['街头随拍｜蓝白外套的 4 种穿法', 'photo-1590886157530-87e1b5b671e9', R.tall, 28, 1564000, 40100],
  ['洗护套装开箱：氨基酸洗发水到底值不值', 'photo-1766142167641-507c80e35eb9', R.square, 53, 732000, 15400],
  ['帆布鞋也能穿出高级感？酒红色真的绝', 'photo-1525966222134-fcfa99b8ae77', R.portrait, 33, 653000, 14200],
  ['黄金时刻拍城市，手机就能出大片', 'photo-1507752533523-5186b0bc4c43', R.wide, 81, 418000, 9800],
  ['一瓶搞定洁面 + 卸妆，懒人必备', 'photo-1615900119312-2acd3a71f3aa', R.tall, 39, 2018000, 52300],
  ['停车场街拍｜黑色系男生穿搭', 'photo-1631883958724-4aebab11b6a9', R.tall, 25, 876000, 23100],
  ['香氛静物拍摄技巧，带货图点击率翻倍', 'photo-1635178792420-b90837a4e5d0', R.portrait, 66, 391000, 8600],
  ['夏天防晒怎么选？5 款热门防晒横评', 'photo-1597317628840-d3472f7aa7fc', R.portrait, 118, 1347000, 35800],
  ['涂鸦墙前的条纹衫，复古感拉满', 'photo-1760050516416-5013f983b941', R.tall, 31, 1092000, 27600],
  ['按压瓶分装好物，出差旅行超方便', 'photo-1771519902689-0a5c7be8efe6', R.wide, 44, 504000, 11200],
  ['琥珀精油的 3 种用法，助眠真的有效', 'photo-1617800553712-2db4ebd9d908', R.portrait, 57, 612000, 13900],
  ['窗边自然光人像，带货主播必学', 'photo-1632571370770-706af0e6c17e', R.tall, 49, 923000, 20500],
  ['高楼夜景延时，这样剪节奏感爆棚', 'photo-1645451365229-676df30167f0', R.wide, 76, 357000, 7900],
  ['黑色指甲油显白吗？黄皮实测', 'photo-1664198874755-e07f2695e663', R.portrait, 35, 788000, 18300],
  ['花束出街｜约会穿搭这样拍更出片', 'photo-1631884884183-84a8d1f9220b', R.tall, 27, 1438000, 38700],
  ['洗护产品平铺构图，主图这样拍', 'photo-1714761693838-e58d9b8677cc', R.wide, 52, 296000, 6400],
  ['栏杆街拍｜休闲风男生一周穿搭', 'photo-1669901165514-e30072ec8dc9', R.tall, 34, 1176000, 29800],
]

/** 悬浮自动播放用的示例视频（CC0 / 公开测试片源），时长为片源实际时长（秒）；接入内容接口后替换为真实视频地址 */
const CLIPS: [string, number][] = [
  ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 5],
  ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4', 6],
  ['https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4', 10],
  ['https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 10],
  ['https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 10],
]

/** 第二批标题：复用前一批画面，演示分批懒加载（每批 20 条） */
const MORE_TITLES = [
  '敏感肌也能用的温和洁面，实测一周', '小个子穿搭｜显高 10cm 的秘诀', '百元内跑鞋天花板，缓震真不错', '香水小样合集，通勤约会都能用',
  '城市骑行 vlog｜周末的 3 条宝藏路线', '精华水乳一套搞定，懒人护肤流程', '春季外套怎么选？这 5 件不踩雷', '白色板鞋清洁小技巧，旧鞋秒变新',
  '身体乳测评｜干皮秋冬救星', '低饱和穿搭，温柔感拉满', '夜跑装备清单，安全又好看', '护手霜这样拍，质感直接拉满',
  '微胖女生的显瘦穿搭公式', '开箱｜这双联名款到底值不值', '去闭口精华实测 28 天', '周末露营穿搭，舒适又出片',
  '香氛蜡烛开箱，治愈感满满', '男生基础款衣橱，10 件就够', '口红试色｜黄皮显白的 6 个色号', '通勤包推荐，大容量还好看',
  '防晒喷雾实测，补涂超方便', '复古风穿搭｜跟着老电影学搭配', '洗发水红黑榜，油头星人必看', '一周 vlog｜上班族的精致早晨',
]

/** 第三批标题：复用前 12 个画面，共 60 条 */
const THIRD_TITLES = [
  '平价面膜横评，补水效果一目了然', '运动鞋这样拍，主图点击率翻倍', '早八通勤妆，10 分钟搞定', '小户型收纳好物，一次买齐',
  '保温杯开箱｜颜值与保温都在线', '香薰机测评，卧室氛围感拉满', '防晒衣怎么选？面料一看就懂', '无线耳机通勤实测，降噪够用吗',
  '冬季护肤流程，干皮不再起皮', '帆布包穿搭，一包多背', '一周便当 vlog｜省钱又健康', '男士洗面奶红黑榜，控油实测',
]

/** 今天的日序号，用于日期范围筛选 */
export const TODAY = todayNo()

/** 灵感视频列表：60 条，按播放数从高到低排列（列表位置即 TOP 排名）；days 为距今天数（默认近 7 天内 53 条，其余 7 条分布在 7 – 25 天前） */
export const INSPOS: Inspo[] = [
  ...raw,
  ...raw.map((r, i) => [MORE_TITLES[i], r[1], r[2], r[3], Math.round(r[4] * (0.45 + ((i * 7) % 9) / 10)), Math.round(r[5] * (0.45 + ((i * 5) % 9) / 10))] as typeof r),
  ...raw.slice(0, 12).map((r, i) => [THIRD_TITLES[i], r[1], r[2], r[3], Math.round(r[4] * (0.3 + ((i * 3) % 7) / 10)), Math.round(r[5] * (0.3 + ((i * 4) % 7) / 10))] as typeof r),
]
  .map(([title, id, ratio, , plays, likes], i) => {
    const a = AUTHORS[(i * 3) % AUTHORS.length]
    const [video, duration] = CLIPS[i % CLIPS.length]
    const k = (i * 29) % 60
    return { id: `i${i}`, title, photo: id, img: thumb(id, ratio), video, ratio, duration, author: a.name, avatar: a.avatar, fans: a.fans, level: a.level, plays, likes, days: k < 53 ? Math.floor(k / 8) : 7 + (k - 53) * 3 }
  })
  .sort((a, b) => b.plays - a.plays)

/** 播放 / 点赞：≥ 1 万显示为「x.x万」 */
export const fmtCount = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(n >= 1000000 ? 0 : 1)}万` : n.toLocaleString())
export const fmtDays = (d: number) => (d === 0 ? '今天' : d === 1 ? '昨天' : d < 7 ? `${d} 天前` : d < 30 ? `${Math.floor(d / 7)} 周前` : `${Math.floor(d / 30)} 个月前`)
export const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
export const fmtDate = (n: number) => fmtDay(n, true)
