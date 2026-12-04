import { useId } from 'react'
import { ASSET_TONE } from '@/aurora-kit'
import { childrenOf, rootOf, type Asset } from './store'

/** 文件夹预览：按层级优先取前 n 个带画面的素材（同级素材优先，其次子文件夹内） */
export function previewsOf(items: Asset[], folder: Asset, n = 2): string[] {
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
const TAB = 'M0 12 Q0 4 8 4 H52 Q57 4 60 8 L64 14 H152 Q160 14 160 22'

/**
 * 毛玻璃文件夹：后层带折角标签的主题色底板（顶边渐变描线）→ 中层内容预览（前两张素材，空文件夹为白色纸张）
 * → 前层半透明磨砂玻璃（略带透视，空文件夹为主题色玻璃，有内容时为近乎透明的白玻璃）。
 * 悬浮卡片（group/c）时前板向下翻开、内容上浮。主题色取 ASSET_TONE。
 */
export default function GlassFolder({ a, items }: { a: Asset; items: Asset[] }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const c = ASSET_TONE[a.root].color
  const pics = previewsOf(items, a)
  const empty = !pics.length
  const root = rootOf(a.root)
  const Icon = root.icon
  return (
    <div className="relative aspect-[16/11] h-[86%]" aria-hidden>
      {/* 后层底板 */}
      <svg viewBox="0 0 160 110" preserveAspectRatio="none" className="absolute top-0 left-[5%] h-[78%] w-[90%] overflow-visible">
        <defs>
          <linearGradient id={`${uid}f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: mix(c, 24) }} />
            <stop offset="1" style={{ stopColor: mix(c, 8) }} />
          </linearGradient>
          <linearGradient id={`${uid}s`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: mix(c, 25) }} />
            <stop offset="0.38" style={{ stopColor: c }} />
            <stop offset="1" style={{ stopColor: mix(c, 30) }} />
          </linearGradient>
        </defs>
        <path d={`${TAB} V110 H0 Z`} fill={`url(#${uid}f)`} />
        <path d={TAB} fill="none" stroke={`url(#${uid}s)`} strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
      </svg>

      {/* 中层：内容预览 */}
      <div className={`absolute inset-x-[15%] top-[11%] h-[58%] group-hover/c:-translate-y-[10%] ${EASE}`}>
        {empty ? (
          <>
            <span className="absolute inset-x-[7%] top-0 h-full rounded-md bg-surface/70 shadow-[var(--shadow-1)]" />
            <span className="absolute inset-x-0 top-[14%] h-full rounded-md bg-surface shadow-[var(--shadow-1)]" />
          </>
        ) : (
          pics.map((src, i) => (
            <span
              key={`${src}-${i}`}
              className={`absolute top-0 h-full w-[58%] overflow-hidden rounded-md bg-surface p-0.5 shadow-[var(--shadow-2)] ${EASE} ${
                pics.length === 1 ? 'left-[21%] -rotate-2 group-hover/c:-rotate-4' : i === 0 ? 'left-0 -rotate-6 group-hover/c:-rotate-10' : 'right-0 -top-[4%] rotate-3 group-hover/c:rotate-7'
              }`}
            >
              <img src={src} alt="" loading="lazy" draggable={false} className="size-full rounded-sm object-cover" />
            </span>
          ))
        )}
      </div>

      {/* 前层：磨砂玻璃 */}
      <div
        className={`absolute inset-x-0 top-[36%] bottom-0 origin-bottom overflow-hidden rounded-lg shadow-[var(--shadow-2)] ring-1 ring-white/50 ring-inset backdrop-blur-md [transform:perspective(640px)_rotateX(-10deg)] group-hover/c:[transform:perspective(640px)_rotateX(-24deg)] ${EASE}`}
        style={{ background: `linear-gradient(180deg, ${mix(c, empty ? 56 : 14)}, ${mix(c, empty ? 12 : 4)}), var(--glass)` }}
      >
        <span className="absolute inset-x-0 top-0 h-2/5 bg-linear-to-b from-white/45 to-transparent" />
        <span className={`absolute bottom-[12%] left-[8%] flex items-center gap-1 text-[11px] font-semibold ${empty ? 'text-white/85' : `${ASSET_TONE[a.root].text} opacity-50`}`}>
          <Icon size={16} />
          {root.name}
        </span>
      </div>
    </div>
  )
}
