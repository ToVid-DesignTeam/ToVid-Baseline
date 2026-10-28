/**
 * 手工维护的图标（不由 gen-icons.mjs 生成，重新生成图标库时不会被覆盖）
 * 彩色品牌图形保留原始配色，不跟随 currentColor；只提供面性。
 */
import { useId, useMemo } from 'react'
import tbSvg from './logos/tb.svg?raw'
import tySvg from './logos/ty.svg?raw'
import qbSvg from './logos/qb.svg?raw'
import qySvg from './logos/qy.svg?raw'
import type { IconProps, LucideIcon } from './icons'

/** 影豆：品牌虚拟币（彩色面性图形，原稿 160×134.9，居中放入正方形画板） */
export const WxBean = Object.assign(
  ({ size = 24, className = '', variant: _v, strokeWidth: _s, absoluteStrokeWidth: _a, ...rest }: IconProps) => {
    const u = useId().replace(/:/g, '')
    const g = (n: number) => `wxbean-${u}-${n}`
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 -12.542 160 160" aria-hidden={rest['aria-label'] ? undefined : true} className={`ak-icon ak-icon-wx-bean ${className}`} {...rest}>
        <defs>
          <linearGradient id={g(1)} x1="0.371" x2="0.679" y2="1" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="#bf92ff" />
            <stop offset="0.502" stopColor="#ad70ff" />
            <stop offset="1" stopColor="#9141ff" />
          </linearGradient>
          <linearGradient id={g(2)} x1="0.965" y1="0.045" x2="0" y2="0.722" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="#fff" stopOpacity="0.071" />
            <stop offset="0.231" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="0.512" stopColor="#fff" stopOpacity="0.302" />
            <stop offset="0.783" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={g(3)} x1="0.965" y1="0.045" x2="0" y2="0.722" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="0.512" stopColor="#fff" stopOpacity="0.502" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={g(4)} x1="0.965" y1="0.045" x2="0" y2="0.722" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.512" stopColor="#fff" stopOpacity="0.502" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform="translate(-20 -32.542)">
          <path d="M116.524.009C146.346-.57,161.81,26.174,159.831,53.4c-2.444,33.621-26.717,64.452-58.024,76.051-26.985,10-62,6.536-84.259-12.55C-11.413,92.065-3.619,46.489,34.235,36.8,45.637,33.876,58.541,35,68.913,28.9,75.67,24.928,79.758,17.96,85.462,12.771A48.442,48.442,0,0,1,116.524.009m-1.243,7.075A41.325,41.325,0,0,0,91.916,16.4C85.49,21.651,81.279,28.863,74.391,33.673,61.237,42.859,46.738,39.913,32.51,44.61,6.283,53.269-1.005,84.9,16.4,105.685c18.963,22.645,56.086,27.1,82.711,17.36,29.936-10.95,53.544-41.754,53.825-74.067.2-22.393-12.969-43.462-37.654-41.895" transform="translate(20 32.542)" fill="#8036e7" />
          <path d="M115.281,7.084A41.325,41.325,0,0,0,91.916,16.4C85.49,21.651,81.279,28.863,74.391,33.673,61.237,42.859,46.738,39.913,32.51,44.61,6.283,53.269-1.005,84.9,16.4,105.685c18.963,22.645,56.086,27.1,82.711,17.36,29.936-10.95,53.544-41.754,53.825-74.067.2-22.393-12.969-43.462-37.654-41.895" transform="translate(20 32.542)" fill={`url(#${g(1)})`} />
          <path d="M16.739,108.316c-.4-.117-2.443-1.744-4.658-4.907-1.271-1.814-2.665-4.02-3.95-6C3.486,79.051,12.468,59.017,32.511,52.4c14.227-4.7,28.726-1.751,41.881-10.937,6.888-4.81,11.1-12.022,17.525-17.275a41.32,41.32,0,0,1,23.365-9.314A38.3,38.3,0,0,1,121.8,15c2.161,2.007,6.261,3.654,5.66,7.178a7.438,7.438,0,0,1-5.5,4.783A27.281,27.281,0,0,0,108.52,32.28c-6.3,4.6-11.288,13.745-22.54,19.166C70.52,58.892,51.713,59.557,41.144,67.725,15.425,87.6,20.853,106.333,20.853,106.333a4.158,4.158,0,0,1-3.22,2.113A3.224,3.224,0,0,1,16.739,108.316Z" transform="translate(20 24.752)" fill={`url(#${g(2)})`} />
          <ellipse cx="5" cy="12" rx="5" ry="12" transform="matrix(0.616, 0.788, -0.788, 0.616, 56.186, 77.066)" fill="rgba(255,255,255,0.6)" />
          <ellipse cx="2.098" cy="2.534" rx="2.098" ry="2.534" transform="matrix(0.438, 0.899, -0.899, 0.438, 66.898, 77.066)" fill="rgba(255,255,255,0.4)" />
          <path d="M13.012,102.5c-1.247-1.217-2.439-2.5-3.542-3.821a41.24,41.24,0,0,1-5.514-8.51A39.768,39.768,0,0,1,.831,81.015,38.835,38.835,0,0,1,1.458,62.5a37.13,37.13,0,0,1,3.32-7.992,36.115,36.115,0,0,1,5.168-7.052,37.124,37.124,0,0,1,15.635-9.846c5.468-1.805,11.042-2.49,16.433-3.152,8.922-1.1,17.349-2.13,25.448-7.785,3.779-2.639,6.8-6.059,9.729-9.367a68.825,68.825,0,0,1,7.8-7.908A42.1,42.1,0,0,1,95.932,2.923,40.059,40.059,0,0,1,108.352.082c.86-.055,1.722-.082,2.563-.082a33.573,33.573,0,0,1,13.356,2.64A31.4,31.4,0,0,1,134.53,9.8,32.026,32.026,0,0,0,111.917,1c-.841,0-1.7.028-2.565.082A41.455,41.455,0,0,0,85.987,10.4a68.832,68.832,0,0,0-7.8,7.908c-2.925,3.308-5.949,6.728-9.729,9.367a38.123,38.123,0,0,1-12.483,5.611,100.175,100.175,0,0,1-12.964,2.174c-5.391.662-10.965,1.346-16.433,3.152A36.5,36.5,0,0,0,2.458,63.5,39.544,39.544,0,0,0,10.47,99.683c.8.961,1.661,1.91,2.544,2.82Z" transform="translate(26.93 39.544)" fill={`url(#${g(3)})`} />
          <path d="M66.609,125.906a83.434,83.434,0,0,1-29.958-5.4,65.1,65.1,0,0,1-13.221-6.925,54.43,54.43,0,0,1-10.96-9.892,41.341,41.341,0,0,1-5.19-7.855c.678.968,1.415,1.929,2.191,2.855C21.295,112.8,41.028,120.9,63.61,120.9a84.076,84.076,0,0,0,28.57-4.861c30.913-11.307,53.55-42.456,53.825-74.066a50.388,50.388,0,0,0-5.1-23.084c5.317,7.519,8.193,17.493,8.1,28.085a72.029,72.029,0,0,1-4.319,23.665,83.247,83.247,0,0,1-11.473,21.379c-9.857,13.349-23.364,23.656-38.033,29.022A84.078,84.078,0,0,1,66.61,125.9h0Z" transform="translate(23.93 34.544)" opacity="0.5" fill={`url(#${g(4)})`} />
          <path d="M79.722,76.036s4.052-1.671,9.729-3.363c3.129-.932,7.173-1.427,10.755-3.023,3.36-1.5,6.121-4.962,8.971-6.741a26.458,26.458,0,0,1,7.568-3.374s-6.54,8.617-15.8,12.742S79.722,76.036,79.722,76.036Z" fill="#8036e7" />
          <path d="M.766,16.51C.286,16.51.012,16.5,0,16.5a.158.158,0,0,1,.037-.017c1.024-.413,4.749-1.873,9.692-3.347,1.089-.324,2.28-.593,3.541-.879a38.189,38.189,0,0,0,7.215-2.144A22.776,22.776,0,0,0,25.91,6.193a28.578,28.578,0,0,1,3.545-2.819A26.738,26.738,0,0,1,37.023,0,.264.264,0,0,1,37,.038c-.306.39-.657.815-1.044,1.263a29.56,29.56,0,0,0-6.5,3.073A28.58,28.58,0,0,0,25.91,7.193a22.777,22.777,0,0,1-5.426,3.922,38.189,38.189,0,0,1-7.211,2.144c-1.262.286-2.455.555-3.545.88C6.771,15.02,4.263,15.9,2.68,16.475,2.008,16.5,1.365,16.51.766,16.51Z" transform="translate(79.722 59.535)" fill="#5211ad" />
        </g>
      </svg>
    )
  },
  { iconName: 'wx-bean', category: '万象拓影', solid: true },
) as LucideIcon

/**
 * 原样内联设计稿导出的 SVG（含 <style> 与渐变）。每个实例给 class 与 id 加唯一前缀，
 * 避免多个 LOGO 同页时 .cls-* / 渐变 id 互相覆盖。size 为高度，宽度按原图比例。
 */
function rawLogo(raw: string, iconName: string) {
  const vb = /viewBox="([^"]+)"/.exec(raw)![1]
  const [, , w, h] = vb.split(/\s+/).map(Number)
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  const ids = [...inner.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  return Object.assign(
    ({ size = 24, className = '', style, variant: _v, strokeWidth: _s, absoluteStrokeWidth: _a, ...rest }: IconProps) => {
      const p = 'l' + useId().replace(/[^a-zA-Z0-9]/g, '')
      const html = useMemo(() => {
        let out = inner.replace(/cls-(\d+)/g, `${p}-c$1`)
        for (const id of ids) out = out.split(`"${id}"`).join(`"${p}-${id}"`).split(`#${id})`).join(`#${p}-${id})`).split(`"#${id}"`).join(`"#${p}-${id}"`)
        return out
      }, [p])
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox={vb} width={(size * w) / h} height={size} aria-hidden={rest['aria-label'] ? undefined : true} className={`ak-icon ak-icon-${iconName} ${className}`} style={{ maxWidth: '100%', height: 'auto', ...style }} {...rest} dangerouslySetInnerHTML={{ __html: html }} />
      )
    },
    { iconName, category: '万象拓影', solid: true },
  ) as LucideIcon
}

/** LOGO · 浅色图形（仅图形标） */
export const WxLogoMarkLight = rawLogo(tbSvg, 'wx-logo-tb')
/** LOGO · 深色图形（仅图形标） */
export const WxLogoMarkDark = rawLogo(tySvg, 'wx-logo-ty')
/** LOGO · 浅色完整（图形 + 字标） */
export const WxLogoFullLight = rawLogo(qbSvg, 'wx-logo-qb')
/** LOGO · 深色完整（图形 + 字标） */
export const WxLogoFullDark = rawLogo(qySvg, 'wx-logo-qy')

/** 手工图标注册项：line=false 表示只有面性；color=true 表示彩色图形，不跟随所选颜色 */
export const CUSTOM_ICONS = [{ name: 'WxBean', zh: '影豆', id: 'wx-bean', category: '万象拓影', sub: '其他', solid: true, line: false, color: true, C: WxBean },
  ...([['WxLogoMarkLight', '浅色图形', 'wx-logo-tb', WxLogoMarkLight], ['WxLogoMarkDark', '深色图形', 'wx-logo-ty', WxLogoMarkDark], ['WxLogoFullLight', '浅色完整', 'wx-logo-qb', WxLogoFullLight], ['WxLogoFullDark', '深色完整', 'wx-logo-qy', WxLogoFullDark]] as const).map(([name, zh, id, C]) => ({ name, zh, id, category: '万象拓影', sub: 'LOGO', solid: true, line: false, color: true, C })),
]
/** 手工图标新增的子分类（追加在生成分类之后） */
export const CUSTOM_SUBCATEGORIES: Record<string, readonly string[]> = { 万象拓影: ['LOGO'] }
