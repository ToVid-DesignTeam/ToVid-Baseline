import { useId, type ReactNode } from 'react'

/**
 * 会员等级徽章 · 几何星体 / 科技徽章演变体系（2.5D 玻璃质感，顶部极细边缘高光）：
 * 0 免费体验 灰色单线圆环 → 1 个人 科技蓝发光菱形 → 2 创作者 品牌紫多面体 + 星芒（最醒目）
 * → 3 团队 青绿双星环绕 / 多节点 → 4 旗舰 金色皇冠 + 超新星光芒，流光扫过与克制的呼吸微光。
 * size：16 微缩版（仅剪影、无发光无动效）/ 32 UI 展示版（层次 + 发光）/ 64 详情大图版（完整材质与装饰）。
 * 等级越高，发光与内阴影层次越丰富；动效遵循 prefers-reduced-motion。
 */
export type EmblemSize = 16 | 32 | 64

export function TierEmblem({ level, size = 32, className = '' }: { level: number; size?: EmblemSize; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const lod = size >= 64 ? 2 : size >= 32 ? 1 : 0
  const id = (k: string) => `te${uid}${k}`
  const url = (k: string) => `url(#${id(k)})`
  // 小尺寸收紧视框放大剪影占比；发光溢出由 overflow-visible 承接，详情版保留完整超新星光芒
  const viewBox = ['6 6 52 52', '4 4 56 56', '0 0 64 64'][lod]
  const rimW = lod === 2 ? 1 : 1.4
  const Lv = [Ring, Diamond, Polyhedron, Binary, Crown][Math.max(0, Math.min(4, level))]
  return (
    <svg viewBox={viewBox} width={size} height={size} aria-hidden className={`shrink-0 overflow-visible ${level <= 0 ? 'text-fg-3' : ''} ${className}`}>
      <defs>
        {/* 顶部边缘高光：白色自上而下快速衰减的描边 */}
        <linearGradient id={id('rim')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.38" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {[3, 4.5, 6].map((d) => (
          <filter key={d} id={id(`blur${String(d).replace('.', '')}`)} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation={d} />
          </filter>
        ))}
      </defs>
      {level >= 4 && lod > 0 && (
        <style>{`
          @keyframes te-breathe { 0%, 100% { opacity: .42 } 50% { opacity: .9 } }
          @keyframes te-sweep { 0% { transform: translateX(0) } 55%, 100% { transform: translateX(80px) } }
          .te-breathe { opacity: .7; animation: te-breathe 3.6s ease-in-out infinite }
          .te-sweep { animation: te-sweep 4.2s cubic-bezier(.4, 0, .2, 1) infinite }
          @media (prefers-reduced-motion: reduce) { .te-breathe, .te-sweep { animation: none } }
        `}</style>
      )}
      <Lv lod={lod} id={id} url={url} rimW={rimW} />
    </svg>
  )
}

type P = { lod: number; id: (k: string) => string; url: (k: string) => string; rimW: number }

const Grad = ({ id, stops, x2 = 0, y2 = 1 }: { id: string; stops: [number, string, number?][]; x2?: number; y2?: number }) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, c, a = 1]) => (
      <stop key={o} offset={o} stopColor={c} stopOpacity={a} />
    ))}
  </linearGradient>
)
/** 内阴影：中心透明、边缘压暗的径向层，叠加在主体上形成玻璃厚度 */
const Inner = ({ id, color, a = 0.45 }: { id: string; color: string; a?: number }) => (
  <radialGradient id={id} cx="0.5" cy="0.42" r="0.62">
    <stop offset="0.55" stopColor={color} stopOpacity="0" />
    <stop offset="1" stopColor={color} stopOpacity={a} />
  </radialGradient>
)
const Defs = ({ children }: { children: ReactNode }) => <defs>{children}</defs>

/* ---------- 0 免费体验：极简灰色单线圆环 ---------- */
function Ring({ lod, rimW }: P) {
  if (!lod) return <circle cx="32" cy="32" r="19" fill="none" stroke="currentColor" strokeWidth="6.5" />
  return (
    <g>
      {lod === 2 && <circle cx="32" cy="32" r="16" fill="currentColor" fillOpacity="0.06" />}
      <circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" strokeWidth={lod === 2 ? 3 : 3.6} />
      {lod === 2 && <path d="M16.27 20.98A19.2 19.2 0 0 1 47.73 20.98" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth={rimW} strokeLinecap="round" />}
    </g>
  )
}

/* ---------- 1 个人：科技蓝单层发光菱形 ---------- */
const DIAMOND = 'M32 10 52.5 32 32 54 11.5 32Z'
function Diamond({ lod, id, url, rimW }: P) {
  return (
    <g>
      <Defs>
        <Grad id={id('d')} stops={[[0, '#9FD0FF'], [0.5, '#4A8BFF'], [1, '#1D4FD8']]} />
        <Inner id={id('di')} color="#0B2A8A" a={0.5} />
      </Defs>
      {lod > 0 && <path d={DIAMOND} fill="#3D7BFF" opacity="0.5" filter={url('blur3')} />}
      <path d={DIAMOND} fill={url('d')} fillOpacity={lod ? 0.92 : 1} strokeLinejoin="round" />
      <path d="M32 10 52.5 32H11.5Z" fill="#fff" fillOpacity={lod ? 0.18 : 0.22} />
      {lod > 0 && <path d={DIAMOND} fill={url('di')} />}
      {lod === 2 && <path d="M32 19 44 32 32 45 20 32Z" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1" strokeLinejoin="round" />}
      {lod > 0 && <path d={DIAMOND} fill="none" stroke={url('rim')} strokeWidth={rimW} strokeLinejoin="round" />}
    </g>
  )
}

/* ---------- 2 创作者：品牌紫多面体 + 微弱星芒（最醒目） ---------- */
const HEX = 'M32 12 50.2 22.5V43.5L32 54 13.8 43.5V22.5Z'
const sparkle = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z`
function Polyhedron({ lod, id, url, rimW }: P) {
  return (
    <g>
      <Defs>
        <Grad id={id('pt')} stops={[[0, '#F1E8FF'], [1, '#BFA2FF']]} />
        <Grad id={id('pl')} stops={[[0, '#A385FF'], [1, '#7048F5']]} />
        <Grad id={id('pr')} stops={[[0, '#6E45E8'], [1, '#4521B5']]} />
        <Inner id={id('pi')} color="#2A0F7A" a={0.5} />
        <radialGradient id={id('ray')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#E9DDFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#8261FF" stopOpacity="0" />
        </radialGradient>
      </Defs>
      {/* 星芒：详情版为背后的十字长芒 */}
      {lod === 2 && <path d={sparkle(32, 33, 31)} fill={url('ray')} opacity="0.55" />}
      {lod > 0 && <path d={HEX} fill="#8261FF" opacity="0.72" filter={url('blur45')} />}
      <path d="M32 12 50.2 22.5 32 33 13.8 22.5Z" fill={url('pt')} />
      <path d="M13.8 22.5 32 33V54L13.8 43.5Z" fill={url('pl')} />
      <path d="M50.2 22.5V43.5L32 54V33Z" fill={url('pr')} />
      {lod > 0 && <path d={HEX} fill={url('pi')} />}
      {lod > 0 && <path d="M13.8 22.5 32 33 50.2 22.5M32 33V54" fill="none" stroke="#fff" strokeOpacity={lod === 2 ? 0.4 : 0.32} strokeWidth={rimW * 0.8} strokeLinejoin="round" />}
      {lod > 0 && <path d={HEX} fill="none" stroke={url('rim')} strokeWidth={rimW} strokeLinejoin="round" />}
      {lod > 0 && (
        <>
          <path d={sparkle(49.5, 13.5, lod === 2 ? 7.5 : 8)} fill="#C9B4FF" filter={url('blur3')} opacity="0.9" />
          <path d={sparkle(49.5, 13.5, lod === 2 ? 7 : 7.5)} fill="#fff" />
        </>
      )}
      {lod === 2 && <path d={sparkle(14.5, 50, 3.6)} fill="#fff" opacity="0.75" />}
    </g>
  )
}

/* ---------- 3 团队：青绿双星相互环绕 / 多节点连接 ---------- */
function Binary({ lod, id, url, rimW }: P) {
  const orb = (cx: number, cy: number, r: number, k: string) => (
    <g>
      {lod > 0 && <circle cx={cx} cy={cy} r={r} fill="#14B8A6" opacity="0.6" filter={url('blur3')} />}
      <circle cx={cx} cy={cy} r={r} fill={url(k)} />
      {lod > 0 && <circle cx={cx} cy={cy} r={r} fill={url('bi')} />}
      {lod > 0 && <circle cx={cx} cy={cy} r={r - rimW / 2} fill="none" stroke={url('rim')} strokeWidth={rimW} />}
    </g>
  )
  const orbGrad = (k: string) => (
    <radialGradient id={id(k)} cx="0.36" cy="0.3" r="0.8">
      <stop offset="0" stopColor="#D5FFF6" />
      <stop offset="0.45" stopColor="#2DD4BF" />
      <stop offset="1" stopColor="#0B6E66" />
    </radialGradient>
  )
  if (!lod)
    return (
      <g>
        <Defs>{orbGrad('ba')}</Defs>
        <circle cx="23" cy="37" r="11.5" fill={url('ba')} />
        <circle cx="42" cy="27" r="9.5" fill={url('ba')} />
      </g>
    )
  return (
    <g>
      <Defs>
        {orbGrad('ba')}
        {orbGrad('bb')}
        <Inner id={id('bi')} color="#053F3A" a={0.45} />
      </Defs>
      {/* 外层青色晕：比个人 / 创作者多一层氛围光 */}
      <ellipse cx="32" cy="32" rx="24" ry="16" transform="rotate(-28 32 32)" fill="#2DD4BF" opacity="0.22" filter={url('blur6')} />
      {/* 轨道后半圈（在星体之后） */}
      <ellipse cx="32" cy="32" rx="25" ry="8.5" transform="rotate(-28 32 32)" fill="none" stroke="#2DD4BF" strokeOpacity="0.5" strokeWidth={lod === 2 ? 1.2 : 1.8} />
      {lod === 2 && <path d="M23 37 42 27" stroke="#99F6E4" strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="2 2.4" />}
      {orb(23, 37, 9.5, 'ba')}
      {orb(42, 27, 7.5, 'bb')}
      {/* 轨道前半圈（压在星体之上，形成环绕） */}
      <g transform="rotate(-28 32 32)">
        <path d="M7 32A25 8.5 0 0 0 57 32" fill="none" stroke="#2DD4BF" strokeOpacity="1" strokeWidth={lod === 2 ? 1.4 : 2} strokeLinecap="round" />
        {/* 轨道上的卫星节点 */}
        <circle cx="7" cy="32" r={lod === 2 ? 2.4 : 2.8} fill="#CCFBF1" />
        {lod === 2 && <circle cx="44" cy="39.6" r="2" fill="#CCFBF1" />}
      </g>
    </g>
  )
}

/* ---------- 4 旗舰：金色尊贵皇冠 + 超新星，流光扫过与呼吸微光 ---------- */
const CROWN = 'M12 23 22 33.5 32 15 42 33.5 52 23 48.5 45H15.5Z'
function Crown({ lod, id, url, rimW }: P) {
  const tips: [number, number][] = [
    [12, 23],
    [32, 15],
    [52, 23],
  ]
  if (!lod)
    return (
      <g>
        <Defs>
          <Grad id={id('c')} stops={[[0, '#FFE9A0'], [0.55, '#F5B82E'], [1, '#B97207']]} />
        </Defs>
        <path d={CROWN} fill={url('c')} strokeLinejoin="round" />
        <rect x="15.5" y="44" width="33" height="7.5" rx="2" fill="#C98510" />
      </g>
    )
  return (
    <g>
      <Defs>
        <Grad id={id('c')} stops={[[0, '#FFF6CF'], [0.45, '#F8C84A'], [1, '#C17A08']]} />
        <Grad id={id('cb')} stops={[[0, '#EDB232'], [1, '#93560A']]} />
        <Inner id={id('ci')} color="#6B3A00" a={0.5} />
        <Grad id={id('sw')} x2={1} y2={0} stops={[[0, '#fff', 0], [0.5, '#fff', 0.85], [1, '#fff', 0]]} />
        <radialGradient id={id('nova')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE7A3" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#F5B82E" stopOpacity="0.4" />
          <stop offset="1" stopColor="#F5B82E" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('clip')}>
          <path d={CROWN} />
          <rect x="15.5" y="44" width="33" height="7.5" rx="2" />
          {tips.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3.2" />
          ))}
        </clipPath>
      </Defs>
      {/* 超新星：呼吸的金色核心光 + 详情版放射光芒 */}
      <circle className="te-breathe" cx="32" cy="32" r={lod === 2 ? 30 : 27} fill={url('nova')} />
      {lod === 2 && (
        <g className="te-breathe" stroke="#FFE7A3" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4 - Math.PI / 2
            const [r0, r1] = i % 2 ? [24, 29] : [25, 32]
            return <line key={i} x1={32 + Math.cos(a) * r0} y1={32 + Math.sin(a) * r0} x2={32 + Math.cos(a) * r1} y2={32 + Math.sin(a) * r1} strokeWidth={i % 2 ? 1 : 1.4} strokeOpacity={i % 2 ? 0.5 : 0.8} />
          })}
        </g>
      )}
      <path d={CROWN} fill="#F5B82E" opacity="0.55" filter={url('blur45')} />
      <path d={CROWN} fill={url('c')} strokeLinejoin="round" />
      <path d={CROWN} fill={url('ci')} />
      <rect x="15.5" y="44" width="33" height="7.5" rx="2" fill={url('cb')} />
      {/* 冠带宝石 */}
      <path d="M32 44.6 35 47.75 32 50.9 29 47.75Z" fill="#FFF3C4" />
      {lod === 2 && (
        <>
          <circle cx="22" cy="47.75" r="1.3" fill="#FFF3C4" opacity="0.85" />
          <circle cx="42" cy="47.75" r="1.3" fill="#FFF3C4" opacity="0.85" />
        </>
      )}
      {tips.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.2" fill="#FFE9A0" stroke="#B97207" strokeWidth={rimW * 0.7} />
      ))}
      <path d={CROWN} fill="none" stroke={url('rim')} strokeWidth={rimW} strokeLinejoin="round" />
      {/* 流光：斜向高光带周期性扫过冠体 */}
      <g clipPath={url('clip')}>
        <path className="te-sweep" d="M-6 8h10L-8 58h-10Z" fill={url('sw')} />
      </g>
    </g>
  )
}
