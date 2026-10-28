import { useId, type CSSProperties } from 'react'

/** 4 角星芒路径（中心 0,0，半径 1） */
const SPARK = 'M0-1 .28-.28 1 0 .28.28 0 1-.28.28-1 0-.28-.28Z'

function Spark({ className = '', delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="-1 -1 2 2" aria-hidden className={`wf-twinkle absolute fill-warning ${className}`} style={{ animationDelay: `${delay}s` }}>
      <path d={SPARK} />
    </svg>
  )
}

/** 礼物 + 星芒（纯 SVG）：外圈双层呼吸脉冲光环，礼盒本体轻微呼吸并带辉光 */
export function GiftGlyph() {
  const id = useId().replace(/[^\w]/g, '')
  return (
    <span aria-hidden className="relative grid size-7 shrink-0 place-items-center">
      <span className="wf-pulse absolute inset-0.5 rounded-full bg-accent/45" />
      <span className="wf-pulse absolute inset-0.5 rounded-full bg-pink/30 [animation-delay:1.2s]" />
      <svg viewBox="0 0 24 24" className="wf-breathe wf-glow relative size-5 overflow-visible">
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" className="[stop-color:var(--accent-hover)]" />
            <stop offset="1" className="[stop-color:var(--violet)]" />
          </linearGradient>
          <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="[stop-color:var(--warning)]" />
            <stop offset="1" className="[stop-color:var(--pink)]" />
          </linearGradient>
        </defs>
        <rect x="4.5" y="11" width="15" height="9.5" rx="1.6" fill={`url(#${id}b)`} />
        <rect x="3" y="7.5" width="18" height="4" rx="1.2" className="fill-accent-hover" />
        <rect x="10.9" y="7.5" width="2.2" height="13" fill={`url(#${id}r)`} />
        <path d="M12 7.5C10.4 4.6 7 4.1 7 6.2c0 1.4 2.6 1.3 5 1.3Zm0 0c1.6-2.9 5-3.4 5-1.3 0 1.4-2.6 1.3-5 1.3Z" fill={`url(#${id}r)`} />
        <rect x="5.6" y="12.2" width="3.6" height="1" rx=".5" className="fill-white/45" />
        <path d={SPARK} transform="translate(20.5 3) scale(2.2)" className="wf-twinkle fill-warning" />
      </svg>
    </span>
  )
}

/** 微光 3D 礼盒（纯 CSS）：明暗双面箱体 + 悬浮盒盖 + 金色丝带 / 蝴蝶结 + 上升光束 + 星芒 */
export function GiftBox() {
  return (
    <div aria-hidden className="relative mx-auto size-24">
      <span className="wf-breathe absolute inset-3 rounded-full bg-accent/40 blur-2xl" />
      <span className="absolute bottom-2.5 left-1/2 h-2 w-16 -translate-x-1/2 rounded-full bg-accent/60 blur-md" />
      {[
        [-14, 0],
        [0, 0.6],
        [14, 1.2],
      ].map(([x, d]) => (
        <span key={x} className="wf-beam absolute bottom-12 left-1/2 h-9 w-px bg-linear-to-t from-transparent via-warning to-transparent" style={{ translate: `${x}px 0`, animationDelay: `${d}s` }} />
      ))}
      <div className="wf-float absolute inset-x-0 bottom-4 mx-auto h-16 w-16">
        {/* 箱体：左亮右暗两个面形成立体感 */}
        <div className="absolute inset-x-1 bottom-0 h-10 overflow-hidden rounded-sm bg-linear-to-b from-accent to-violet shadow-[var(--shadow-glow)]">
          <span className="absolute inset-y-0 left-0 w-1/2 bg-linear-to-br from-white/30 to-transparent" />
          <span className="absolute inset-y-0 right-0 w-1/2 bg-black/20" />
          <span className="absolute inset-x-0 top-0 h-1.5 bg-black/25" />
          <span className="absolute inset-y-0 left-1/2 w-2.5 -translate-x-1/2 bg-linear-to-b from-warning to-pink" />
        </div>
        {/* 盒盖：微微掀起，露出内部光芒 */}
        <div className="wf-lid absolute inset-x-0 bottom-9 h-4 rounded-xs bg-linear-to-b from-accent-hover to-accent shadow-[var(--shadow-md)]">
          <span className="absolute inset-x-1 top-0 h-px bg-white/60" />
          <span className="absolute inset-y-0 left-1/2 w-2.5 -translate-x-1/2 bg-warning" />
          <span className="absolute -top-3.5 left-1/2 size-4 -translate-x-[105%] rotate-[-28deg] rounded-full rounded-br-none border-3 border-warning" />
          <span className="absolute -top-3.5 left-1/2 size-4 translate-x-[5%] rotate-[28deg] rounded-full rounded-bl-none border-3 border-warning" />
        </div>
      </div>
      <Spark className="top-2 left-2 size-2.5" />
      <Spark className="top-5 right-1 size-3.5" delay={0.8} />
      <Spark className="right-4 bottom-8 size-2" delay={1.6} />
    </div>
  )
}

/* 撒花（纯 CSS）：确定性伪随机生成碎片的飞散方向、上抛高度、下落距离、旋转与时长 */
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const COLORS = ['bg-accent', 'bg-accent-hover', 'bg-blue', 'bg-pink', 'bg-warning', 'bg-success', 'bg-violet']
const SHAPES = ['h-2.5 w-1.5', 'size-1.5 rounded-full', 'h-3 w-1 rounded-full']
const PIECES = Array.from({ length: 56 }, (_, i) => ({
  style: {
    '--x': `${(rnd(i, 1) - 0.5) * 600}px`,
    '--up': `${-(50 + rnd(i, 2) * 120)}px`,
    '--down': `${240 + rnd(i, 3) * 260}px`,
    '--r': `${(rnd(i, 4) - 0.5) * 1080}deg`,
    '--t': `${1.3 + rnd(i, 5) * 0.6}s`,
    '--d': `${rnd(i, 6) * 0.2}s`,
  } as CSSProperties,
  cls: `${COLORS[i % COLORS.length]} ${SHAPES[Math.floor(rnd(i, 7) * SHAPES.length)]}`,
}))

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {PIECES.map((p, i) => (
        <span key={i} className={`wf-confetti absolute top-1/4 left-1/2 ${p.cls}`} style={p.style} />
      ))}
    </div>
  )
}
