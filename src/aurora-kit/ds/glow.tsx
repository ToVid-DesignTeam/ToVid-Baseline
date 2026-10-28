import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { Panel } from './ui'
import { AnimIcon, animCss } from './animIcons'
import { useCompact } from './layout'

const items = [
  { icon: 'kits', name: 'UI 套件', en: 'UI Kits', count: '6,240' },
  { icon: 'code', name: '代码模板', en: 'Coded Templates', count: '1,180' },
  { icon: 'wire', name: '线框图', en: 'Wireframe Kits', count: '420' },
  { icon: 'illus', name: '插画', en: 'Illustrations', count: '2,860' },
  { icon: 'cube', name: '3D 素材', en: '3D Assets', count: '1,530' },
  { icon: 'font', name: '字体', en: 'Fonts', count: '890' },
  { icon: 'icon', name: '图标', en: 'Icon Sets', count: '2,310' },
  { icon: 'mock', name: '样机', en: 'Mockups', count: '1,970' },
  { icon: 'theme', name: '主题', en: 'Themes', count: '760' },
  { icon: 'deck', name: '演示模板', en: 'Presentation', count: '540' },
]

/**
 * 流光按钮矩阵容器（可复用）：指针移动时把 --mx / --my 写入每个 [data-glow] 子项。
 * 子项需 relative + overflow-hidden，并在内部放 <GlowLayers />。
 */
export function GlowGrid({ children, className = '', style, radius = 260 }: { children: ReactNode; className?: string; style?: CSSProperties; radius?: number }) {
  const wrap = useRef<HTMLDivElement>(null)
  const onMove = (e: PointerEvent) => {
    wrap.current?.querySelectorAll<HTMLElement>('[data-glow]').forEach((el) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  }
  // 记录每个按钮在矩阵内的偏移与矩阵尺寸，供 <AuroraBg shared /> 拼成一整片连续渐变
  useEffect(() => {
    const el = wrap.current!
    const sync = () => {
      const g = el.getBoundingClientRect()
      el.querySelectorAll<HTMLElement>('[data-glow]').forEach((c) => {
        c.style.setProperty('--gx', `${c.offsetLeft}px`)
        c.style.setProperty('--gy', `${c.offsetTop}px`)
        c.style.setProperty('--gw', `${g.width}px`)
        c.style.setProperty('--gh', `${g.height}px`)
      })
    }
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    sync()
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={wrap} onPointerMove={onMove} className={`group/m ${className}`} style={{ ...style, ['--r' as string]: `${radius}px` } as CSSProperties}>
      {children}
    </div>
  )
}

/** 流光层：描边层（矩阵内共享光源）+ 填充层（仅当前悬停项，需父级 group/t） */
export function GlowLayers() {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1] rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/m:opacity-100"
        style={{
          padding: 1,
          background: 'radial-gradient(var(--r) circle at var(--mx) var(--my), color-mix(in srgb, var(--accent-hover) var(--spot-a, 85%), transparent), color-mix(in srgb, var(--blue) var(--spot-b, 35%), transparent) 40%, transparent 70%)',
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/t:opacity-100"
        style={{ background: 'radial-gradient(calc(var(--r) * .75) circle at var(--mx) var(--my), color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)' }}
      />
    </>
  )
}

/**
 * 背景渐变漂移（Aurora drift）：紫 / 蓝 / 粉三个模糊色团错峰漂移。
 * 放在 relative + overflow-hidden 的容器内；veil 为上层遮罩（默认按 surface 渐隐保证文字对比度）。
 * shared：在 GlowGrid 内使用时，各按钮按自身在矩阵中的位置截取同一片渐变，色团跨按钮连续漂移。
 */
export function AuroraBg({ speed = 1, shared, veil = 'linear-gradient(180deg, color-mix(in srgb, var(--surface) 55%, transparent), color-mix(in srgb, var(--surface) 15%, transparent) 60%, color-mix(in srgb, var(--surface) 55%, transparent))', className = '' }: { speed?: number; shared?: boolean; veil?: string; className?: string }) {
  const blobs = [
    { c: 'var(--accent)', size: '55%', top: '-25%', left: '0%', anim: 'aurora-a', dur: 18 },
    { c: 'var(--blue)', size: '45%', top: '15%', left: '50%', anim: 'aurora-b', dur: 22 },
    { c: 'var(--pink)', size: '30%', top: '45%', left: '20%', anim: 'aurora-c', dur: 26 },
  ]
  return (
    // 自带圆角裁切：模糊色团在 GPU 单独合成时可能逃逸父级 overflow 裁切，导致圆角处漏色；
    // 本层继承父级圆角 + overflow-hidden，并用全遮罩强制按圆角裁切合成内容
    <div aria-hidden className={`aurora-bg pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`} style={{ isolation: 'isolate', WebkitMaskImage: 'linear-gradient(#000, #000)', maskImage: 'linear-gradient(#000, #000)' }}>
      <div className="absolute" style={shared ? { left: 'calc(-1 * var(--gx, 0px))', top: 'calc(-1 * var(--gy, 0px))', width: 'var(--gw, 100%)', height: 'var(--gh, 100%)' } : { inset: 0 }}>
        {blobs.map((b) => (
          <span key={b.anim} className="aurora-blob" style={{ width: b.size, aspectRatio: '1', top: b.top, left: b.left, background: b.c, opacity: 'var(--aurora-opacity)' as unknown as number, animationName: b.anim, animationDuration: `${b.dur / speed}s` }} />
        ))}
      </div>
      <div className="absolute inset-0" style={{ background: veil }} />
    </div>
  )
}

/**
 * 流光按钮矩阵：指针在矩阵内移动时，每个按钮按自身坐标计算光斑位置。
 * - 描边层：所有按钮的描边共享同一光源，邻近按钮的边缘一同被照亮
 * - 填充层：仅悬停按钮内出现柔和光晕
 * 通过 CSS 变量直写 DOM，不触发 React 重渲染。
 */
export function GlowMatrix() {
  const compact = useCompact()
  const wrap = useRef<HTMLDivElement>(null)
  const [radius, setRadius] = useState(260)
  const [active, setActive] = useState<number | null>(null)

  const onMove = (e: PointerEvent) => {
    wrap.current?.querySelectorAll<HTMLElement>('[data-glow]').forEach((el) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  }

  return (
    <Panel title="流光按钮矩阵 · Spotlight" meta="指针跟随 · 描边共享光源">
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-fg-3">
        <span>参考导航 Browse 下拉抽屉，2 行 × 5 列分类入口</span>
        <label className="ml-auto flex items-center gap-2">
          光斑半径
          <input type="range" min={120} max={420} value={radius} onChange={(e) => setRadius(+e.target.value)} className="ui8-range w-28" style={{ ['--p' as string]: `${((radius - 120) / 300) * 100}%` }} />
          <span className="mono w-10 text-fg">{radius}</span>
        </label>
      </div>

      <style>{animCss}</style>
      {/* 模拟下拉抽屉 */}
      <div className="rounded-lg bg-[var(--bg)] p-3 shadow-[var(--shadow-4)]">
        <div
          ref={wrap}
          onPointerMove={onMove}
          className="group/m grid gap-2"
          style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))", ['--r' as string]: `${radius}px` } as CSSProperties}
        >
          {items.map((it, i) => (
            <button
              key={it.en}
              data-glow
              onClick={() => setActive(i)}
              className="group/t relative flex aspect-square flex-col items-center justify-center gap-2.5 overflow-hidden rounded-md bg-surface p-3 text-center transition-transform duration-200 ease-[var(--ease-ui8)] active:scale-[.98]"
            >
              {/* 描边流光：同一光源照亮整个矩阵的描边 */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/m:opacity-100"
                style={{
                  padding: 1,
                  background: 'radial-gradient(var(--r) circle at var(--mx) var(--my), rgba(167,139,255,.85), rgba(61,123,255,.35) 40%, transparent 70%)',
                  WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                }}
              />
              {/* 填充光晕：仅当前悬停按钮 */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/t:opacity-100"
                style={{ background: 'radial-gradient(calc(var(--r) * .75) circle at var(--mx) var(--my), rgba(130,97,255,.16), transparent 70%)' }}
              />
              {/* 右上角标签：仅悬停显示 */}
              <span className="num absolute top-2 right-2 rounded-xs bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent opacity-0 transition-all duration-200 ease-[var(--ease-ui8)] -translate-y-0.5 group-hover/t:translate-y-0 group-hover/t:opacity-100">{it.count}</span>
              <AnimIcon name={it.icon} size={52} stroke={(2 * 24) / 52} className={`relative transition-colors duration-200 ${active === i ? 'text-accent' : 'text-fg-2 group-hover/t:text-accent'}`} />
              <span className={`relative block max-w-full truncate text-[13px] font-semibold tracking-[-0.01em] ${active === i ? 'text-accent' : ''}`}>{it.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-2 text-[11.5px] text-fg-3" style={{ gridTemplateColumns: `repeat(${compact ? 1 : 3}, minmax(0, 1fr))` }}>
        <div><b className="text-fg-2">描边层</b> · 1px 遮罩环，紫→蓝径向渐变，矩阵悬停时 300ms 淡入</div>
        <div><b className="text-fg-2">填充层</b> · 0.75 倍半径，16% 紫色，仅当前按钮显示</div>
        <div><b className="text-fg-2">实现</b> · pointermove 写入 --mx / --my，零重渲染</div>
      </div>
    </Panel>
  )
}
