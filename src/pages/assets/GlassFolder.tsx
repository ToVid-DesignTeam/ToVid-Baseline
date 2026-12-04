import { useId } from 'react'
import { ASSET_TONE } from '@/aurora-kit'
import { childrenOf, rootOf, type Asset } from './store'

/** 文件夹预览：按层级优先取前 n 个带画面的素材（同级素材优先，其次子文件夹内），最多 3 张 */
export function previewsOf(items: Asset[], folder: Asset, n = 3): string[] {
  const out: string[] = []
  const walk = (id: string) => {
    const kids = childrenOf(items, folder.root, id)
    for (const c of kids) if (out.length < n && c.kind !== 'folder' && !c.base && !c.gen && c.src) out.push(c.src)
    for (const c of kids) if (out.length < n && c.kind === 'folder') walk(c.id)
  }
  walk(folder.id)
  return out
}

/** 主题色按比例与透明混合（玻璃 / 底板着色） */
const mix = (c: string, p: number) => `color-mix(in srgb, ${c} ${p}%, transparent)`
const EASE = 'transition-transform duration-300 ease-[var(--ease-ui8)]'
/** 后层底板顶边：左侧标签较高（约占 36%），以平滑 S 形折角下沉到右侧 */
const TAB = 'M0 15 Q0 4 11 4 H56 C63 4 66 6 70 10 C74 14 77 17 85 17 H149 Q160 17 160 28'
/** 前板轮廓：左侧高、斜坡下沉到右侧；左右边自上而下内收（上宽下窄），四角圆滑 */
const FRONT = 'M0 14 Q0 2 12 2 H50 Q59 2 64 9 L76 27 Q81 34 90 34 H188 Q200 34 200 46 L195 106 Q194 118 182 118 H18 Q6 118 5 106 Z'
/** 前板顶边（不含两侧与底边），用于顶部厚度边沿与高光线 */
const FRONT_TOP = 'M0 14 Q0 2 12 2 H50 Q59 2 64 9 L76 27 Q81 34 90 34 H188 Q200 34 200 46'
const FRONT_MASK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 120' preserveAspectRatio='none'><path d='${FRONT}'/></svg>`)}")`
/** 涂层：前板与图片之间的一层半透明纸页（与后层底板同宽，顶边位于标签折角下方） */
const LAYERS = ['inset-x-[5%] top-[16%]']
/** 图片叠放位置：左右两张斜放在后，中间一张在前；悬浮时向两侧展开、中间上浮 */
const SLOT = {
  left: 'left-[2%] top-[12%] h-[86%] w-[40%] -rotate-6 group-hover/c:-translate-x-[8%] group-hover/c:-rotate-10',
  right: 'right-[2%] top-[14%] h-[84%] w-[40%] rotate-6 group-hover/c:translate-x-[8%] group-hover/c:rotate-10',
  center: 'left-[24%] top-0 h-full w-[52%] -rotate-2 group-hover/c:-translate-y-[8%] group-hover/c:rotate-0',
}
const slotsOf = (n: number): (keyof typeof SLOT)[] => (n === 1 ? ['center'] : n === 2 ? ['right', 'center'] : ['left', 'right', 'center'])

/**
 * 毛玻璃文件夹：后层带折角标签的主题色底板（顶边渐变描线）→ 一层半透明涂层纸页 → 最多 3 张图片叠放预览（空文件夹为白色纸张）
 * → 前层口袋形磨砂玻璃（上宽下窄 + 透视；颗粒质感 + 边缘高光；空文件夹为主题色玻璃，有内容时为近乎透明的白玻璃）。
 * 悬浮卡片（group/c）时前板向下翻开、图片展开上浮。主题色取 ASSET_TONE。
 */
export default function GlassFolder({ a, items }: { a: Asset; items: Asset[] }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const c = ASSET_TONE[a.root].color
  const pics = previewsOf(items, a)
  const empty = !pics.length
  const slots = slotsOf(pics.length)
  const root = rootOf(a.root)
  const Icon = root.icon
  const mask = { maskImage: FRONT_MASK, WebkitMaskImage: FRONT_MASK, maskSize: '100% 100%', WebkitMaskSize: '100% 100%', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat' }
  return (
    <div className="relative aspect-[5/4] h-[94%]" aria-hidden>
      {/* 后层底板 */}
      <svg viewBox="0 0 160 110" preserveAspectRatio="none" className="absolute top-0 h-[78%] overflow-visible left-[11px] right-[11px] bottom-[44px] w-[189px]">
        <defs>
          {/* 底板：顶部近白，向下渐显主题色 */}
          <linearGradient id={`${uid}f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: mix(c, 7) }} />
            <stop offset="0.4" style={{ stopColor: mix(c, 12) }} />
            <stop offset="1" style={{ stopColor: mix(c, 16) }} />
          </linearGradient>
          {/* 顶边描线：折角处最深，向两端渐淡 */}
          <linearGradient id={`${uid}s`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: mix(c, 20) }} />
            <stop offset="0.3" style={{ stopColor: mix(c, 75) }} />
            <stop offset="0.42" style={{ stopColor: c }} />
            <stop offset="0.62" style={{ stopColor: mix(c, 80) }} />
            <stop offset="1" style={{ stopColor: mix(c, 25) }} />
          </linearGradient>
        </defs>
        <path d={`${TAB} V110 H0 Z`} fill={`url(#${uid}f)`} />
        <path d={TAB} fill="none" stroke={`url(#${uid}s)`} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>

      {/* 涂层：一层半透明纸页 */}
      {LAYERS.map((pos, i) => (
        <span
          key={pos}
          className={`absolute bottom-[24%] rounded-md backdrop-blur-sm group-hover/c:-translate-y-[4%] ${EASE} ${pos}`}
          style={{ background: `linear-gradient(180deg, ${mix(c, 20 + i * 5)}, ${mix(c, 8)}), var(--glass)` }}
        />
      ))}

      {/* 中层：内容预览（最多 3 张） */}
      <div className={`absolute inset-x-[8%] top-[18%] h-[56%] ${empty ? `group-hover/c:-translate-y-[10%] ${EASE}` : ''}`}>
        {empty ? (
          <>
            {/* 两张白色纸页：后窄前宽、错开叠放，顶部浅灰渐变 */}
            <span className="absolute inset-x-[12%] top-[6%] h-full rounded-md bg-linear-to-b from-surface-2 to-surface shadow-[var(--shadow-1)]" />
            <span className="absolute inset-x-[3%] top-[18%] h-full rounded-md bg-linear-to-b from-surface-2 to-surface shadow-[var(--shadow-1)]" />
          </>
        ) : (
          pics.map((src, i) => (
            <span key={`${src}-${i}`} className={`absolute overflow-hidden rounded-md bg-surface p-1 shadow-[var(--shadow-2)] ${EASE} ${SLOT[slots[i]]}`}>
              <img src={src} alt="" loading="lazy" draggable={false} className="size-full rounded-sm object-cover" />
            </span>
          ))
        )}
      </div>

      {/* 前层：口袋形磨砂玻璃 */}
      <div className={`absolute inset-x-0 top-[36%] bottom-0 origin-bottom [transform:perspective(640px)_rotateX(-10deg)] group-hover/c:[transform:perspective(640px)_rotateX(-22deg)] ${EASE}`} style={{ height: '108px' }}>
        {/* 底部柔和落影 */}
        <span className="absolute inset-x-[10%] -bottom-1 h-3 rounded-full bg-fg/10 blur-md" />
        <div className="absolute inset-0 backdrop-blur-md" style={{ background: `linear-gradient(180deg, ${mix(c, empty ? 56 : 14)}, ${mix(c, empty ? 12 : 4)}), var(--glass)`, ...mask }}>
          <span className="absolute inset-x-0 top-0 h-2/5 bg-linear-to-b from-white/40 to-transparent" />
          {/* 左右边缘白色透光 */}
          <span className="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-white/30 to-transparent" />
          <span className="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-white/30 to-transparent" />
          {/* 顶部厚度：主题色边沿 + 下方白色高光线 */}
          <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path d={FRONT_TOP} fill="none" strokeWidth="8" vectorEffect="non-scaling-stroke" style={{ stroke: mix(c, empty ? 40 : 22) }} />
          </svg>
          <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute inset-0 size-full translate-y-1 overflow-visible">
            <path d={FRONT_TOP} fill="none" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-white/85" />
          </svg>
          {/* 内侧淡描边：玻璃厚度 */}
          <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute top-[8%] left-[3%] h-[88%] w-[94%] overflow-visible">
            <path d={FRONT} fill="none" strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-white/25" />
          </svg>
          {/* 磨砂颗粒 */}
          <svg className="absolute inset-0 size-full opacity-[0.16] mix-blend-overlay">
            <filter id={`${uid}n`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${uid}n)`} />
          </svg>
          <span className={`absolute bottom-[12%] left-[8%] flex items-center gap-1 text-[11px] font-semibold ${empty ? 'text-white/85' : `${ASSET_TONE[a.root].text} opacity-50`}`}>
            <Icon size={16} />
            {root.name}
          </span>
        </div>
        {/* 边缘高光 */}
        <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <path d={FRONT} fill="none" strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-white/60" />
        </svg>
      </div>
    </div>
  )
}
