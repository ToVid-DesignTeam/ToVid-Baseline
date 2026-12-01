/**
 * 会员等级徽章源稿（仅供生成 SVG 文件，不在应用中直接引用）：
 * 运行 `node scripts/tier-emblems/build.mjs` 输出到 src/assets/tier-emblems/，应用通过 src/app/TierEmblem.tsx 以 <img> 引用这些文件。
 *
 * 会员等级徽章 · 星体 / 天体演变（深空、极简、微光）：
 * 0 免费体验 灰岩星体 → 1 个人 科技行星（细星环）→ 2 创作者 星芒核心（品牌紫，最聚焦）
 * → 3 团队 双星系统（流线光轨）→ 4 旗舰 耀金超新星（多层星芒 + 极光星环 + 克制流光）。
 * 企业年度方案（与会员徽章同材质同系列）：5 启航 星座群（三星连线）· 6 领航 北极星（星芒 + 导航轨道 + 卫星）· 7 定制 星冠（星体 + 三芒星冠 + 极光星环）。
 * 统一材质：2.5D 玻璃球体 = 低饱和径向渐变 + 边缘内阴影 + 底部透亮回光 + 顶部高光 + 极细边缘反光。
 * size：16 剪影版（仅轮廓 + 颜色：圆 / 带环圆 / 四芒星 / 双圆 / 八芒星）· 32 展示版 · 48+ 大卡版（完整光影层次）。
 */
export type EmblemSize = 16 | 32 | 48 | 64
export const SLUGS = ['free', 'personal', 'creator', 'team', 'flagship', 'launch', 'navigator', 'custom'] as const
export const SIZES: EmblemSize[] = [16, 32, 48, 64]

type Pal = { hi: string; mid: string; deep: string; glow: string }
const PAL: Pal[] = [
  { hi: '#D5DAE3', mid: '#8B92A1', deep: '#353B48', glow: '#9AA3B5' }, // 灰岩
  { hi: '#A9C3F2', mid: '#4566B5', deep: '#141F4A', glow: '#6F98EE' }, // 科技蓝
  { hi: '#DCD2FF', mid: '#7B66DB', deep: '#26195E', glow: '#9B87F7' }, // 品牌紫
  { hi: '#B5EDE4', mid: '#3D9E93', deep: '#0C3B38', glow: '#6FD8C9' }, // 青绿
  { hi: '#F7EBCB', mid: '#C2A061', deep: '#4F3812', glow: '#E9CD8C' }, // 香槟金
  { hi: '#D4E1FF', mid: '#6079E0', deep: '#16205A', glow: '#8EA6FF' }, // 晨星蓝紫（启航）
  { hi: '#CFF4FF', mid: '#3FA6D1', deep: '#0B3350', glow: '#7FD3F2' }, // 冰川青（领航）
  { hi: '#FFD9F2', mid: '#C45BB0', deep: '#3D0F3F', glow: '#EE93D8' }, // 玫瑰紫（定制）
]

export function TierEmblemArt({ level, size }: { level: number; size: EmblemSize }) {
  const uid = `${SLUGS[level]}${size}`
  const lv = Math.max(0, Math.min(SLUGS.length - 1, level))
  const lod = size >= 48 ? 2 : size >= 32 ? 1 : 0
  const ctx: Ctx = { lod, id: (k) => `te${uid}${k}`, url: (k) => `url(#te${uid}${k})`, p: PAL[lv] }
  const Body = [Rock, Planet, Core, Binary, Nova, Cluster, Polaris, Crown][lv]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={['6 6 52 52', '4 4 56 56', '2 2 60 60'][lod]} width={size} height={size}>
      <defs>
        {/* 极细边缘反光：顶部最亮，向下迅速衰减 */}
        <linearGradient id={ctx.id('rim')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.85" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.18" />
        </linearGradient>
        {/* 顶部高光：柔和的椭圆渐隐 */}
        <radialGradient id={ctx.id('spec')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {[2, 3.5, 5].map((d) => (
          <filter key={d} id={ctx.id(`b${d * 10}`)} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation={d} />
          </filter>
        ))}
      </defs>
      {lv === 4 && lod > 0 && (
        <style>{`
          @keyframes te-breathe { 0%, 100% { opacity: .55 } 50% { opacity: 1 } }
          @keyframes te-sweep { 0% { transform: translateX(0) } 60%, 100% { transform: translateX(44px) } }
          .te-breathe { animation: te-breathe 4s ease-in-out infinite }
          .te-sweep { animation: te-sweep 5s cubic-bezier(.4, 0, .2, 1) infinite }
          @media (prefers-reduced-motion: reduce) { .te-breathe, .te-sweep { animation: none } }
        `}</style>
      )}
      <Body {...ctx} />
    </svg>
  )
}

type Ctx = { lod: number; id: (k: string) => string; url: (k: string) => string; p: Pal }

/** 玻璃球体：所有等级共用的材质 */
function Orb({ cx, cy, r, k, lod, id, url, p, glow = 0.45 }: Ctx & { cx: number; cy: number; r: number; k: string; glow?: number }) {
  return (
    <g>
      <defs>
        <radialGradient id={id(`${k}b`)} cx="0.38" cy="0.3" r="0.78">
          <stop offset="0" stopColor={p.hi} />
          <stop offset="0.48" stopColor={p.mid} />
          <stop offset="1" stopColor={p.deep} />
        </radialGradient>
        {/* 边缘内阴影 */}
        <radialGradient id={id(`${k}i`)} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0.7" stopColor={p.deep} stopOpacity="0" />
          <stop offset="1" stopColor={p.deep} stopOpacity="0.55" />
        </radialGradient>
        {/* 底部透亮回光：玻璃内部的微光 */}
        <radialGradient id={id(`${k}g`)} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={p.glow} stopOpacity="0.55" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      {lod > 0 && glow > 0 && <circle cx={cx} cy={cy} r={r} fill={p.glow} opacity={glow} filter={url(lod === 2 ? 'b50' : 'b35')} />}
      <circle cx={cx} cy={cy} r={r} fill={url(`${k}b`)} />
      {lod > 0 && (
        <>
          <ellipse cx={cx + r * 0.08} cy={cy + r * 0.5} rx={r * 0.62} ry={r * 0.36} fill={url(`${k}g`)} />
          <circle cx={cx} cy={cy} r={r} fill={url(`${k}i`)} />
          <ellipse cx={cx - r * 0.12} cy={cy - r * 0.52} rx={r * 0.55} ry={r * 0.3} fill={url('spec')} />
          <circle cx={cx} cy={cy} r={r - 0.4} fill="none" stroke={url('rim')} strokeWidth={lod === 2 ? 0.8 : 1} />
        </>
      )}
    </g>
  )
}

/** 四芒星芒形：r 为芒长，w 为腰部收窄比例 */
const star = (x: number, y: number, r: number, w = 0.16) => {
  const q = r * w
  return `M${x} ${y - r}Q${x + q} ${y - q} ${x + r} ${y}Q${x + q} ${y + q} ${x} ${y + r}Q${x - q} ${y + q} ${x - r} ${y}Q${x - q} ${y - q} ${x} ${y - r}Z`
}

/* ---------- 0 免费体验 · 灰岩星体：冷灰实心球 + 微弱陨石坑 ---------- */
function Rock(c: Ctx) {
  const crater = (x: number, y: number, rx: number, ry: number) => (
    <g key={x}>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={c.p.deep} opacity="0.32" />
      <path d={`M${x - rx * 0.9} ${y + ry * 0.2}A${rx} ${ry} 0 0 0 ${x + rx * 0.9} ${y + ry * 0.2}`} fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="0.7" />
    </g>
  )
  return (
    <g>
      <Orb {...c} cx={32} cy={32} r={17} k="o" glow={0} />
      {c.lod > 0 && [crater(26, 35, 3.6, 2.6), crater(37.5, 39.5, 2.4, 1.7), ...(c.lod === 2 ? [crater(38, 27.5, 1.8, 1.3)] : [])]}
    </g>
  )
}

/* ---------- 1 个人 · 科技行星：深蓝球体 + 极细倾斜星环 ---------- */
function Planet(c: Ctx) {
  const ring = { cx: 32, cy: 32, rx: 25, ry: 6.2 }
  const w = [3.2, 1.5, 1.1][c.lod]
  return (
    <g>
      <defs>
        <linearGradient id={c.id('ring')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c.p.glow} stopOpacity="0.35" />
          <stop offset="0.5" stopColor={c.p.hi} stopOpacity="1" />
          <stop offset="1" stopColor={c.p.glow} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <g transform="rotate(-20 32 32)">
        {/* 星环后半圈 */}
        <path d={`M${ring.cx - ring.rx} ${ring.cy}A${ring.rx} ${ring.ry} 0 0 1 ${ring.cx + ring.rx} ${ring.cy}`} fill="none" stroke={c.lod ? c.url('ring') : c.p.mid} strokeOpacity={c.lod ? 0.55 : 1} strokeWidth={w} />
      </g>
      <Orb {...c} cx={32} cy={32} r={14.5} k="o" glow={0.4} />
      <g transform="rotate(-20 32 32)">
        {/* 星环前半圈压在球体之上 */}
        <path d={`M${ring.cx - ring.rx} ${ring.cy}A${ring.rx} ${ring.ry} 0 0 0 ${ring.cx + ring.rx} ${ring.cy}`} fill="none" stroke={c.lod ? c.url('ring') : c.p.hi} strokeWidth={w} strokeLinecap="round" />
      </g>
    </g>
  )
}

/* ---------- 2 创作者 · 星芒核心：品牌紫球体，中心汇聚高亮十字星芒（系列最聚焦） ---------- */
function Core(c: Ctx) {
  if (!c.lod)
    return (
      <g>
        <defs>
          <radialGradient id={c.id('s')} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={c.p.hi} />
            <stop offset="1" stopColor={c.p.mid} />
          </radialGradient>
        </defs>
        <path d={star(32, 32, 24, 0.3)} fill={c.url('s')} />
        <circle cx="32" cy="32" r="5.5" fill="#fff" />
      </g>
    )
  return (
    <g>
      <defs>
        <radialGradient id={c.id('flare')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor={c.p.hi} stopOpacity="0.9" />
          <stop offset="1" stopColor={c.p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <Orb {...c} cx={32} cy={32} r={15.5} k="o" glow={0.6} />
      {/* 星芒：长芒溢出球体，与内核光晕 + 亮芯三层汇聚 */}
      <path d={star(32, 32, c.lod === 2 ? 26 : 24, 0.07)} fill={c.url('flare')} />
      {c.lod === 2 && <path d={star(32, 32, 12, 0.12)} fill="#fff" opacity="0.5" transform="rotate(45 32 32)" />}
      <circle cx="32" cy="32" r="5" fill={c.p.hi} opacity="0.85" filter={c.url('b20')} />
      <circle cx="32" cy="32" r="2.2" fill="#fff" />
    </g>
  )
}

/* ---------- 3 团队 · 双星系统：两颗青绿星体相互环绕，流线光轨穿过其间 ---------- */
function Binary(c: Ctx) {
  const a = { x: 23.5, y: 36 }
  const b = { x: 40.5, y: 28 }
  if (!c.lod)
    return (
      <g>
        <circle cx={a.x} cy={a.y} r="11" fill={c.p.mid} />
        <circle cx={b.x} cy={b.y} r="11" fill={c.p.hi} />
      </g>
    )
  // 流线光轨：自左下绕过 A 下方、穿过两星之间、再绕过 B 上方，两端渐隐
  const trail = 'M9 47C15 49 27 46 32 32S48 15 55 17'
  return (
    <g>
      <defs>
        <linearGradient id={c.id('trail')} x1="9" y1="47" x2="55" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={c.p.glow} stopOpacity="0" />
          <stop offset="0.5" stopColor="#E6FFFA" stopOpacity="1" />
          <stop offset="1" stopColor={c.p.glow} stopOpacity="0" />
        </linearGradient>
      </defs>
      {c.lod === 2 && <ellipse cx="32" cy="32" rx="22" ry="12" transform="rotate(-25 32 32)" fill="none" stroke={c.p.glow} strokeOpacity="0.22" strokeWidth="0.8" />}
      <Orb {...c} cx={a.x} cy={a.y} r={10} k="a" glow={0.5} />
      <Orb {...c} cx={b.x} cy={b.y} r={8.5} k="b" glow={0.5} />
      <path d={trail} fill="none" stroke={c.p.glow} strokeOpacity="0.6" strokeWidth="3" filter={c.url('b20')} />
      <path d={trail} fill="none" stroke={c.url('trail')} strokeWidth={c.lod === 2 ? 1.2 : 1.6} strokeLinecap="round" />
    </g>
  )
}

/* ---------- 4 旗舰 · 耀金超新星：多层星芒叠加的星核 + 环绕极光星环 + 克制流光 ---------- */
function Nova(c: Ctx) {
  if (!c.lod)
    return (
      <g>
        <path d={star(32, 32, 25, 0.26)} fill={c.p.mid} />
        <path d={star(32, 32, 18, 0.3)} fill={c.p.mid} transform="rotate(45 32 32)" />
        <circle cx="32" cy="32" r="8" fill={c.p.hi} />
      </g>
    )
  return (
    <g>
      <defs>
        <radialGradient id={c.id('ray')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF8E6" />
          <stop offset="0.4" stopColor={c.p.hi} stopOpacity="0.85" />
          <stop offset="1" stopColor={c.p.glow} stopOpacity="0" />
        </radialGradient>
        {/* 极光星环：香槟金 → 微青 → 微紫，低饱和流转 */}
        <linearGradient id={c.id('aur')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9B87F7" stopOpacity="0.1" />
          <stop offset="0.3" stopColor="#6FD8C9" stopOpacity="0.55" />
          <stop offset="0.6" stopColor={c.p.hi} stopOpacity="0.95" />
          <stop offset="1" stopColor={c.p.glow} stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={c.id('sw')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={c.id('clip')}>
          <circle cx="32" cy="32" r="11.5" />
        </clipPath>
      </defs>
      {/* 星环后半圈 */}
      <g transform="rotate(-24 32 32)">
        <path d="M8 32A24 7 0 0 1 56 32" fill="none" stroke={c.url('aur')} strokeOpacity="0.5" strokeWidth={c.lod === 2 ? 0.9 : 1.2} />
      </g>
      {/* 多层星芒（呼吸） */}
      <g className="te-breathe">
        <path d={star(32, 32, c.lod === 2 ? 28 : 26, 0.06)} fill={c.url('ray')} />
        <path d={star(32, 32, c.lod === 2 ? 19 : 17, 0.08)} fill={c.url('ray')} transform="rotate(45 32 32)" />
        {c.lod === 2 && <path d={star(32, 32, 14, 0.1)} fill={c.url('ray')} opacity="0.6" transform="rotate(22.5 32 32)" />}
      </g>
      <Orb {...c} cx={32} cy={32} r={11.5} k="o" glow={0.7} />
      {/* 流光：高光带周期性扫过星核 */}
      <g clipPath={c.url('clip')}>
        <path className="te-sweep" d="M14 16h6l-6 32h-6Z" fill={c.url('sw')} />
      </g>
      <circle cx="32" cy="32" r="3.2" fill="#FFF8E6" opacity="0.9" filter={c.url('b20')} />
      {/* 星环前半圈 */}
      <g transform="rotate(-24 32 32)">
        <path d="M8 32A24 7 0 0 0 56 32" fill="none" stroke={c.url('aur')} strokeWidth={c.lod === 2 ? 1.1 : 1.4} strokeLinecap="round" />
      </g>
    </g>
  )
}

/* ---------- 5 企业启航 · 星座群：三颗星体以星线相连（团队起步） ---------- */
function Cluster(c: Ctx) {
  const pts = [
    { x: 32, y: 21, r: 8.5, k: 'a' },
    { x: 20.5, y: 39, r: 7.5, k: 'b' },
    { x: 43.5, y: 39, r: 7.5, k: 'c' },
  ]
  if (!c.lod)
    return (
      <g>
        {pts.map((p) => (
          <circle key={p.k} cx={p.x} cy={p.y} r={p.r + 1.5} fill={p.k === 'a' ? c.p.hi : c.p.mid} />
        ))}
      </g>
    )
  const line = `M${pts[0].x} ${pts[0].y}L${pts[1].x} ${pts[1].y}L${pts[2].x} ${pts[2].y}Z`
  return (
    <g>
      <path d={line} fill="none" stroke={c.p.glow} strokeOpacity="0.5" strokeWidth="2.4" filter={c.url('b20')} />
      <path d={line} fill="none" stroke={c.p.hi} strokeOpacity="0.85" strokeWidth={c.lod === 2 ? 0.8 : 1.1} strokeLinejoin="round" />
      {pts.map((p) => (
        <Orb key={p.k} {...c} cx={p.x} cy={p.y} r={p.r} k={p.k} glow={0.5} />
      ))}
      {c.lod === 2 && <path d={star(51, 19, 3.2, 0.2)} fill="#fff" opacity="0.8" />}
    </g>
  )
}

/* ---------- 6 企业领航 · 北极星：十字长芒星核 + 虚线导航轨道与卫星 ---------- */
function Polaris(c: Ctx) {
  if (!c.lod)
    return (
      <g>
        <path d={star(32, 32, 25, 0.2)} fill={c.p.mid} />
        <circle cx="32" cy="32" r="10" fill={c.p.hi} />
      </g>
    )
  return (
    <g>
      <defs>
        <radialGradient id={c.id('ray')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.4" stopColor={c.p.hi} stopOpacity="0.85" />
          <stop offset="1" stopColor={c.p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="22" fill="none" stroke={c.p.glow} strokeOpacity="0.45" strokeWidth={c.lod === 2 ? 0.8 : 1} strokeDasharray="2 3" />
      <path d={star(32, 32, c.lod === 2 ? 28 : 26, 0.05)} fill={c.url('ray')} />
      <path d={star(32, 32, 14, 0.1)} fill={c.url('ray')} opacity="0.7" transform="rotate(45 32 32)" />
      <Orb {...c} cx={32} cy={32} r={11} k="o" glow={0.6} />
      <circle cx="32" cy="32" r="4.5" fill={c.p.hi} opacity="0.8" filter={c.url('b20')} />
      <circle cx="32" cy="32" r="2.2" fill="#fff" />
      {/* 卫星：位于轨道右上 45° */}
      <circle cx="47.6" cy="16.4" r="3.2" fill={c.p.glow} opacity="0.5" filter={c.url('b20')} />
      <circle cx="47.6" cy="16.4" r={c.lod === 2 ? 2 : 2.4} fill={c.p.hi} />
    </g>
  )
}

/* ---------- 7 企业定制 · 星冠：星体托起三芒星冠，极光星环环绕 ---------- */
function Crown(c: Ctx) {
  if (!c.lod)
    return (
      <g>
        <circle cx="32" cy="38" r="13" fill={c.p.mid} />
        <path d={star(32, 15, 7.5, 0.25)} fill={c.p.hi} />
        <path d={star(19.5, 21, 5, 0.25)} fill={c.p.hi} />
        <path d={star(44.5, 21, 5, 0.25)} fill={c.p.hi} />
      </g>
    )
  const w = c.lod === 2 ? 1 : 1.3
  return (
    <g>
      <defs>
        <linearGradient id={c.id('aur')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6FD8C9" stopOpacity="0.15" />
          <stop offset="0.5" stopColor={c.p.hi} stopOpacity="0.95" />
          <stop offset="1" stopColor="#E9CD8C" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      {/* 极光星环后半圈 */}
      <g transform="rotate(-14 32 38)">
        <path d="M10 38A22 6 0 0 1 54 38" fill="none" stroke={c.url('aur')} strokeOpacity="0.5" strokeWidth={w} />
      </g>
      <Orb {...c} cx={32} cy={38} r={12.5} k="o" glow={0.6} />
      <g transform="rotate(-14 32 38)">
        <path d="M10 38A22 6 0 0 0 54 38" fill="none" stroke={c.url('aur')} strokeWidth={w} strokeLinecap="round" />
      </g>
      {/* 星冠：中间主星最亮，两侧副星成弧 */}
      <circle cx="32" cy="15" r="4" fill={c.p.glow} opacity="0.7" filter={c.url('b20')} />
      <path d={star(32, 15, c.lod === 2 ? 7.5 : 7, 0.14)} fill="#fff" />
      <path d={star(20, 21, 4.2, 0.16)} fill={c.p.hi} />
      <path d={star(44, 21, 4.2, 0.16)} fill={c.p.hi} />
    </g>
  )
}
