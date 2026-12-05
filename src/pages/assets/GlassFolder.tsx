import { useId } from 'react'
import { ASSET_TONE, AssetGlyph, AssetWave, AudioWaveform } from '@/aurora-kit'
import { childrenOf, type Asset } from './store'

/**
 * 文件夹预览：按层级优先取前 n 个带画面的素材（同级素材优先，其次子文件夹内），最多 3 张；
 * 没有任何带画面的素材、只有音频 / 音色时，改取前 n 个音频类素材，封面显示其音频图标（与资产卡片一致）。
 */
export function previewsOf(items: Asset[], folder: Asset, n = 3): Asset[] {
  const pics: Asset[] = []
  const sounds: Asset[] = []
  const walk = (id: string) => {
    const kids = childrenOf(items, folder.root, id)
    for (const c of kids) {
      if (c.kind === 'folder' || c.base || c.gen) continue
      if (c.src) {
        if (pics.length < n) pics.push(c)
      } else if ((c.kind === 'audio' || c.kind === 'voice') && sounds.length < n) sounds.push(c)
    }
    for (const c of kids) if (pics.length < n && c.kind === 'folder') walk(c.id)
  }
  walk(folder.id)
  return pics.length ? pics : sounds
}

/** 主题色按比例与透明混合（玻璃 / 底板着色） */
const mix = (c: string, p: number) => `color-mix(in srgb, ${c} ${p}%, transparent)`
const EASE = 'transition-transform duration-300 ease-[var(--ease-ui8)]'
/** 后层底板顶边：左侧标签较高（约占 36%），以平滑 S 形折角下沉到右侧 */
const TAB = 'M0 15 Q0 4 11 4 H56 C63 4 66 6 70 10 C74 14 77 17 85 17 H149 Q160 17 160 28'
/** 顶边描线：在 TAB 基础上沿左右两侧各向下延伸一段，配合竖向渐隐遮罩，让描线绕过两个上角后柔和淡出 */
const TAB_EDGE = `M0 40 L${TAB.slice(1)} V48`
/** 前板轮廓：左侧高（约 22%），以平滑 S 形弯下沉到右侧（口袋较深，约 40%）；右上大圆角；左右边自上而下内收（上宽下窄） */
const FRONT = 'M0 16 Q0 2 14 2 H44 C60 2 58 50 74 50 H176 Q200 50 200 74 L197 104 Q196 118 182 118 H18 Q4 118 3 104 Z'
/** 前板左上边缘：左侧边 → 左上圆角 → 高起段 → S 形弯，用于白色描边高光 */
const FRONT_EDGE = 'M3 104 L0 16 Q0 2 14 2 H44 C60 2 58 50 74 50'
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
 * → 前层单层口袋形磨砂玻璃（上宽下窄 + 透视 + 颗粒质感；空文件夹为主题色玻璃，有内容时为近乎透明的白玻璃）。
 * 悬浮卡片（group/c）时前板向下翻开、图片展开上浮。主题色取 ASSET_TONE。
 */
export default function GlassFolder({ a, items }: { a: Asset; items: Asset[] }) {
  return <GlassFolderArt color={ASSET_TONE[a.root].color} pics={previewsOf(items, a)} />
}

/** 文件夹预览项：有 src 显示图片，否则按 kind 显示音频 / 音色图标 */
export type FolderPreview = { id: string; src?: string; kind?: string; wave?: number[] }

/** 毛玻璃文件夹绘制（资产库文件夹与我的作品任务文件夹共用）：color 为主题色 CSS 变量，pics 为最多 3 个预览项 */
export function GlassFolderArt({ color, pics }: { color: string; pics: FolderPreview[] }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const c = color
  const empty = !pics.length
  const slots = slotsOf(pics.length)
  const mask = { maskImage: FRONT_MASK, WebkitMaskImage: FRONT_MASK, maskSize: '100% 100%', WebkitMaskSize: '100% 100%', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat' }
  return (
    <div className="relative aspect-[5/4] h-[94%]" aria-hidden>
      {/* 后层底板：位置与宽度按文件夹尺寸等比（240 宽卡片下等同于 左 11px · 宽 189px），卡片变宽时随之缩放 */}
      <svg viewBox="0 0 160 110" preserveAspectRatio="none" className="absolute top-0 left-[5.2%] h-[78%] w-[89.8%] overflow-visible">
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
          {/* 描线两端渐隐：顶边以上完全显示，向下逐渐淡出（左右两侧共用） */}
          <linearGradient id={`${uid}m`} gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="44">
            <stop offset="0" stopColor="white" />
            <stop offset="0.45" stopColor="white" stopOpacity="0.4" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id={`${uid}k`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="180" height="130">
            <rect x="-10" y="-10" width="180" height="130" fill={`url(#${uid}m)`} />
          </mask>
        </defs>
        <path d={`${TAB} V110 H0 Z`} fill={`url(#${uid}f)`} />
        <path d={TAB_EDGE} fill="none" stroke={`url(#${uid}s)`} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" mask={`url(#${uid}k)`} />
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
          pics.map((p, i) => (
            // 白色描边由外层底框内边距形成：2px 细边
            <span key={`${p.id}-${i}`} className={`absolute overflow-hidden rounded-md bg-surface p-0.5 shadow-[var(--shadow-2)] ${EASE} ${SLOT[slots[i]]}`}>
              {p.src ? (
                <img src={p.src} alt="" loading="lazy" draggable={false} className="size-full rounded-sm object-cover" />
              ) : (
                // 音频类素材：白色卡片上居中显示音频图标（音频为波形方块，音色为圆形声波，与资产卡片一致）
                <span className="grid size-full place-items-center rounded-sm bg-surface">
                  {p.kind === 'voice' ? (
                    <AssetGlyph tone="violet" shape="circle">
                      <AudioWaveform size={24} />
                    </AssetGlyph>
                  ) : (
                    <AssetGlyph tone="accent">
                      <AssetWave values={p.wave ?? []} />
                    </AssetGlyph>
                  )}
                </span>
              )}
            </span>
          ))
        )}
      </div>

      {/* 前层：单层口袋形磨砂玻璃 */}
      {/* 前板高度为文件夹高度的 64%（240 宽卡片下约 108px），随文件夹等比缩放 */}
      <div className={`absolute inset-x-0 top-[36%] bottom-0 origin-bottom [transform:perspective(640px)_rotateX(-10deg)] group-hover/c:[transform:perspective(640px)_rotateX(-22deg)] ${EASE}`}>
        {/* 底部柔和落影 */}
        <span className="absolute inset-x-[10%] -bottom-1 h-3 rounded-full bg-fg/10 blur-md" />
        <div className="absolute inset-0 backdrop-blur-md" style={{ background: `linear-gradient(180deg, ${mix(c, empty ? 56 : 14)}, ${mix(c, empty ? 12 : 4)}), var(--glass)`, ...mask }}>
          {/* 磨砂颗粒：细密灰点直接叠在玻璃上（不用混合模式，浅色玻璃上也清晰可见） */}
          <svg className="absolute inset-0 size-full opacity-[0.18]">
            <filter id={`${uid}n`}>
              <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${uid}n)`} />
          </svg>
          {/* 左上角高光描边：以左上圆角为中心椭圆向外渐隐（纵向拉长 1.25 倍），沿左侧边向下、沿 S 形弯向右，两端都平滑淡至全透明；浅色模式白色，深色模式降为柔和浅灰（fg-2 + 70% 不透明度），避免刺眼 */}
          <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible [--fe:white] [[data-theme=dark]_&]:opacity-70 [[data-theme=dark]_&]:[--fe:var(--fg-2)]">
            <defs>
              <radialGradient id={`${uid}e`} gradientUnits="userSpaceOnUse" cx="6" cy="6" r="80" gradientTransform="translate(6 6) scale(1 1.25) translate(-6 -6)">
                <stop offset="0" style={{ stopColor: 'var(--fe)', stopOpacity: 0.95 }} />
                <stop offset="0.35" style={{ stopColor: 'var(--fe)', stopOpacity: 0.65 }} />
                <stop offset="0.7" style={{ stopColor: 'var(--fe)', stopOpacity: 0.22 }} />
                <stop offset="0.95" style={{ stopColor: 'var(--fe)', stopOpacity: 0 }} />
              </radialGradient>
            </defs>
            <path d={FRONT_EDGE} fill="none" stroke={`url(#${uid}e)`} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
    </div>
  )
}
