/**
 * Aurora Kit 内置图标库（纯本地，无任何外链 / npm 依赖）
 * 路径数据来自 Lucide（ISC License · https://lucide.dev），由 guidelines/scripts 生成；API 与 lucide-react 一致。
 *
 * 线宽规范（未显式传 strokeWidth 时自动套用，单位为实际像素）：
 *   尺寸 < 24 → 0.75px · 24 ≤ 尺寸 < 32 → 1px · 32 ≤ 尺寸 < 40 → 1.75px · 40 ≤ 尺寸 ≤ 60 → 2px · 尺寸 > 60 → 2px × 尺寸 / 60
 * 风格：variant="line"（线性，默认）· variant="solid"（面性：最大的封闭轮廓填实，内部细节镂空）。
 *   只有存在足够大封闭轮廓的图标才提供面性（ICONS[].solid / Icon.solid），其余图标传 solid 时仍按线性绘制。
 *
 * 分类：万象拓影（产品专属，导出名以 Wx 开头）· 通用。
 * 新增图标：从 lucide.dev 复制 SVG 子元素，按下方 ICON_DATA 格式追加一行 [导出名, kebab 名, 分类, 节点]，并在文件底部导出。
 */
import type { ReactElement, SVGProps } from 'react'
import { useId } from 'react'

type El = [string, Record<string, string>]
export type IconVariant = 'line' | 'solid'
export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number; strokeWidth?: number | string; absoluteStrokeWidth?: boolean; variant?: IconVariant }
export type LucideIcon = ((p: IconProps) => ReactElement) & { iconName: string; category: string; solid: boolean }

/** 线宽规范：返回实际像素线宽 */
export function strokeFor(size: number) {
  if (size < 24) return 0.75
  if (size < 32) return 1
  if (size < 40) return 1.75
  if (size <= 60) return 2
  return (2 * size) / 60
}

/** 绘制节点；文字节点（$t）用填充而非描边，extra / textExtra 分别覆盖图形与文字属性 */
const draw = (node: El[], extra?: Record<string, string | number>, textExtra?: Record<string, string | number>) =>
  node.map(([tag, { $t, ...a }], i) => {
    if (tag === 'text') return <text key={i} {...a} {...textExtra}>{$t}</text>
    const T = tag as 'path'
    return <T key={i} {...a} {...extra} />
  })

/** alt：独立的面性绘制（线性图形没有可填充的封闭主体时使用，如线条人形）；元素自带 fill / strokeWidth */
function make(name: string, category: string, node: El[], body = -1, alt?: El[]): LucideIcon {
  const C = ({ size = 24, strokeWidth, absoluteStrokeWidth, variant = 'line', className = '', ...rest }: IconProps) => {
    const id = useId()
    // 未指定时按线宽规范；指定 strokeWidth 时保持 lucide 语义（viewBox 单位，或 absoluteStrokeWidth 时为像素）
    const sw = strokeWidth === undefined ? (strokeFor(size) * 24) / size : absoluteStrokeWidth ? (Number(strokeWidth) * 24) / size : Number(strokeWidth)
    const b = variant === 'solid' && !alt ? body : -1
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={rest['aria-label'] ? undefined : true}
        className={`ak-icon ak-icon-${name} ${className}`}
        {...rest}
      >
        {variant === 'solid' && alt ? (
          draw(alt)
        ) : b < 0 ? (
          draw(node)
        ) : (
          <>
            <defs>
              {/* 主体减去细节 / 细节减去主体：主体实心，内部线条镂空，外部线条照常显示 */}
              <mask id={`${id}a`} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
                <rect x="-2" y="-2" width="28" height="28" fill="black" />
                {draw([node[b]], { fill: 'white', stroke: 'white' })}
                {draw(node.filter((_, i) => i !== b), { fill: 'none', stroke: 'black', strokeWidth: Math.max(sw, 1.6) }, { fill: 'black' })}
              </mask>
              <mask id={`${id}b`} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
                <rect x="-2" y="-2" width="28" height="28" fill="white" />
                {draw([node[b]], { fill: 'black', stroke: 'black' })}
              </mask>
            </defs>
            <g mask={`url(#${id}a)`}>{draw([node[b]], { fill: 'currentColor' })}</g>
            <g mask={`url(#${id}b)`}>{draw(node.filter((_, i) => i !== b), undefined, { fill: 'none' })}</g>
          </>
        )}
      </svg>
    )
  }
  return Object.assign(C, { iconName: name, category, solid: body >= 0 || !!alt })
}

export const ICON_CATEGORIES = ['万象拓影', '通用'] as const
/** 分类下的小分类 */
export const ICON_SUBCATEGORIES: Record<string, readonly string[]> = { 万象拓影: ["导航","其他"] }

export const WxInspirationHub = make('wx-lightbulb', '万象拓影', [["path",{"d":"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"}],["path",{"d":"M9 18h6"}],["path",{"d":"M10 22h4"}]], 0)
export const WxSmartCreate = make('wx-wand-sparkles', '万象拓影', [["path",{"d":"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"}],["path",{"d":"m14 7 3 3"}],["path",{"d":"M5 6v4"}],["path",{"d":"M19 14v4"}],["path",{"d":"M10 2v2"}],["path",{"d":"M7 8H3"}],["path",{"d":"M21 16h-4"}],["path",{"d":"M11 3H9"}]], 0)
export const WxDreamFactory = make('wx-dream-factory', '万象拓影', [["path", {"d": "M3 20v-8.5l4.5 2.6v-2.6l4.5 2.6V9.5A1.5 1.5 0 0 1 13.5 8h4A1.5 1.5 0 0 1 19 9.5V20Z"}], ["path", {"d": "M14.2 20v-3.2h2.6V20"}], ["path", {"d": "M6.5 3.2l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8Z"}]], 0)
export const WxCanvasStudio = make('wx-node-canvas', '万象拓影', [["rect", {"x": "2.5", "y": "3.5", "width": "19", "height": "17", "rx": "3"}], ["rect", {"x": "5.5", "y": "10", "width": "4", "height": "4", "rx": "1"}], ["rect", {"x": "14.5", "y": "6.5", "width": "4", "height": "4", "rx": "1"}], ["rect", {"x": "14.5", "y": "13.5", "width": "4", "height": "4", "rx": "1"}], ["path", {"d": "M9.5 12h2v-3.5h3M11.5 12v3.5h3"}]], 0)
export const WxToolbox = make('wx-treasure-chest', '万象拓影', [["path", {"d": "M3 9.5A4.5 4.5 0 0 1 7.5 5h9A4.5 4.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z"}], ["path", {"d": "M3 11.5h6.5M14.5 11.5H21"}], ["path", {"d": "M7.5 5.3v6.2M16.5 5.3v6.2"}], ["rect", {"x": "9.5", "y": "9.5", "width": "5", "height": "5", "rx": "1.2"}], ["path", {"d": "M12 11.6v1"}]], 0)
export const WxMyWorks = make('wx-clapperboard', '万象拓影', [["rect", {"x": "3", "y": "9", "width": "18", "height": "11.5", "rx": "2"}], ["path", {"d": "M3.4 7.6 3 5.9a1.2 1.2 0 0 1 .9-1.45L17.7 1.3a1.2 1.2 0 0 1 1.45.9l.4 1.75Z"}], ["path", {"d": "m7.6 3.7 2.3 2.6M12.3 2.6l2.3 2.6"}], ["path", {"d": "M3 12.5h18M8 9l-2 3.5M13 9l-2 3.5M18 9l-2 3.5"}], ["path", {"d": "M10.6 14.6v3.8l3.1-1.9Z"}]], 0)
export const WxFeaturedWorks = make('wx-featured-works', '万象拓影', [["circle", {"cx": "12", "cy": "9", "r": "6.5"}], ["path", {"d": "M12 6 12.705 8.029 14.853 8.073 13.141 9.371 13.763 11.427 12 10.2 10.237 11.427 10.859 9.371 9.147 8.073 11.295 8.029Z"}], ["path", {"d": "M8.75 14.6 7.5 21.5l4.5-2.4 4.5 2.4-1.25-6.9"}]], 0)
export const WxAdCompass = make('wx-ad-compass', '万象拓影', [["circle", {"cx": "12", "cy": "12", "r": "9.5"}], ["path", {"d": "M12 4.2v1.6M12 18.2v1.6M4.2 12h1.6M18.2 12h1.6"}], ["path", {"d": "m7.5 15.2 3-3 2.3 2 3.7-4.2"}], ["path", {"d": "M13.8 10h2.7v2.7"}]], 0)
export const WxSystemAdmin = make('wx-settings', '万象拓影', [["path",{"d":"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{"cx":"12","cy":"12","r":"3"}]], 0)
export const WxBeanAdmin = make('wx-coins', '万象拓影', [["path",{"d":"M13.744 17.736a6 6 0 1 1-7.48-7.48"}],["path",{"d":"M15 6h1v4"}],["path",{"d":"m6.134 14.768.866-.5 2 3.464"}],["circle",{"cx":"16","cy":"8","r":"6"}]], 3)
export const WxEnterpriseAdmin = make('wx-building-complex', '万象拓影', [["path",{"d":"M10 12h4"}],["path",{"d":"M10 8h4"}],["path",{"d":"M14 21v-3a2 2 0 0 0-4 0v3"}],["path",{"d":"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"}],["path",{"d":"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"}]], 3)
export const WxFinanceStats = make('wx-circle-dollar-sign', '万象拓影', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"}],["path",{"d":"M12 18V6"}]], 0)
export const WxAssetLibrary = make('wx-asset-folder', '万象拓影', [["path", {"d": "M3 7.5A2.5 2.5 0 0 1 5.5 5H9.2l2 2h7.3A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"}], ["path", {"d": "M11.5 10.2l.95 2.35 2.35.95-2.35.95-.95 2.35-.95-2.35-2.35-.95 2.35-.95Z"}], ["path", {"d": "M16.4 9.4l.4.75.75.4-.75.4-.4.75-.4-.75-.75-.4.75-.4Z"}]], 0)
export const WxQueue = make('wx-list-ordered', '万象拓影', [["path",{"d":"M11 5h10"}],["path",{"d":"M11 12h10"}],["path",{"d":"M11 19h10"}],["path",{"d":"M4 4h1v5"}],["path",{"d":"M4 9h2"}],["path",{"d":"M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"}]])
export const WxTip = make('wx-circle-alert', '万象拓影', [["circle",{"cx":"12","cy":"12","r":"10"}],["line",{"x1":"12","x2":"12","y1":"8","y2":"12"}],["line",{"x1":"12","x2":"12.01","y1":"16","y2":"16"}]], 0)
export const WxAiImage = make('wx-image-plus', '万象拓影', [["path",{"d":"M16 5h6"}],["path",{"d":"M19 2v6"}],["path",{"d":"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"}],["path",{"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}],["circle",{"cx":"9","cy":"9","r":"2"}]])
export const WxRecord = make('wx-mic', '万象拓影', [["path",{"d":"M12 19v3"}],["path",{"d":"M19 10v2a7 7 0 0 1-14 0v-2"}],["rect",{"x":"9","y":"2","width":"6","height":"13","rx":"3"}]], 2)
export const WxNewFolder = make('wx-folder-plus', '万象拓影', [["path",{"d":"M12 10v6"}],["path",{"d":"M9 13h6"}],["path",{"d":"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]], 2)
export const WxUploadAsset = make('wx-cloud-upload', '万象拓影', [["path",{"d":"M12 13v8"}],["path",{"d":"M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"}],["path",{"d":"m8 17 4-4 4 4"}]])
export const WxSearch = make('wx-search', '万象拓影', [["path",{"d":"m21 21-4.34-4.34"}],["circle",{"cx":"11","cy":"11","r":"8"}]], 1)
export const WxSort = make('wx-arrow-up-down', '万象拓影', [["path",{"d":"m21 16-4 4-4-4"}],["path",{"d":"M17 20V4"}],["path",{"d":"m3 8 4-4 4 4"}],["path",{"d":"M7 4v16"}]])
export const WxDelete = make('wx-trash', '万象拓影', [["path",{"d":"M10 11v6"}],["path",{"d":"M14 11v6"}],["path",{"d":"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}],["path",{"d":"M3 6h18"}],["path",{"d":"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]])
export const WxEdit = make('wx-pencil', '万象拓影', [["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{"d":"m15 5 4 4"}]], 0)
export const WxImport = make('wx-import', '万象拓影', [["path",{"d":"M12 3v12"}],["path",{"d":"m8 11 4 4 4-4"}],["path",{"d":"M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"}]])
export const WxExport = make('wx-file-output', '万象拓影', [["path",{"d":"M4.226 20.925A2 2 0 0 0 6 22h12a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v3.127"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"m5 11-3 3"}],["path",{"d":"m5 17-3-3h10"}]])
export const WxShare = make('wx-share-2', '万象拓影', [["circle",{"cx":"18","cy":"5","r":"3"}],["circle",{"cx":"6","cy":"12","r":"3"}],["circle",{"cx":"18","cy":"19","r":"3"}],["line",{"x1":"8.59","x2":"15.42","y1":"13.51","y2":"17.49"}],["line",{"x1":"15.41","x2":"8.59","y1":"6.51","y2":"10.49"}]])
export const WxProductLibrary = make('wx-store', '万象拓影', [["path",{"d":"M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"}],["path",{"d":"M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"}]], 1)
export const WxMotionRef = make('wx-motion-ref', '万象拓影', [["circle",{"cx":"12","cy":"4.5","r":"2.5"}],["path",{"d":"M12 8v6"}],["path",{"d":"m6 10 6 1 6-3"}],["path",{"d":"m8 21 4-7 4 7"}]], 0)
export const WxMotionReplicate = make('wx-motion-replicate', '万象拓影', [["path",{"d":"M3 7.5V5a2 2 0 0 1 2-2h2.5"}],["path",{"d":"M16.5 3H19a2 2 0 0 1 2 2v2.5"}],["path",{"d":"M21 16.5V19a2 2 0 0 1-2 2h-2.5"}],["path",{"d":"M7.5 21H5a2 2 0 0 1-2-2v-2.5"}],["circle",{"cx":"13.5","cy":"6.75","r":"1.75"}],["path",{"d":"m8.5 10 4.5-.75 3.5 2"}],["path",{"d":"M13 9.25 11.5 14"}],["path",{"d":"m11.5 14-2.5 3.5"}],["path",{"d":"m11.5 14 3.5 1.25.75 2.75"}],["path",{"d":"M5.5 11.5h1.5"}],["path",{"d":"M5.5 14.5h2"}]])
export const WxDigitalHuman = make('wx-digital-human', '万象拓影', [["circle",{"cx":"10.5","cy":"8","r":"4"}],["path",{"d":"M3 21a7.5 7.5 0 0 1 15 0"}],["path",{"d":"M19 2.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7Z"}]], -1, [["circle",{"cx":"10.5","cy":"8","r":"4","fill":"currentColor"}],["path",{"d":"M3 21a7.5 7.5 0 0 1 15 0Z","fill":"currentColor"}],["path",{"d":"M19 2.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7Z","fill":"currentColor"}]])
export const WxMaterialLibrary = make('wx-media-stack', '万象拓影', [["rect",{"x":"3","y":"7","width":"14","height":"14","rx":"2.5"}],["path",{"d":"M7 3.5h11A2.5 2.5 0 0 1 20.5 6v11"}],["path",{"d":"m3.5 18.5 4-4 3 3 2-2 4 4"}],["circle",{"cx":"8.5","cy":"11.5","r":"1.5"}]], 0)
export const WxOpen = make('wx-folder-open', '万象拓影', [["path",{"d":"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"}]])
export const WxCopy = make('wx-copy', '万象拓影', [["rect",{"width":"14","height":"14","x":"8","y":"8","rx":"2","ry":"2"}],["path",{"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]], 0)
export const WxPaste = make('wx-clipboard-paste', '万象拓影', [["path",{"d":"M11 14h10"}],["path",{"d":"M16 4h2a2 2 0 0 1 2 2v1.344"}],["path",{"d":"m17 18 4-4-4-4"}],["path",{"d":"M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113"}],["rect",{"x":"8","y":"2","width":"8","height":"4","rx":"1"}]])
export const WxCut = make('wx-scissors', '万象拓影', [["circle",{"cx":"6","cy":"6","r":"3"}],["path",{"d":"M8.12 8.12 12 12"}],["path",{"d":"M20 4 8.12 15.88"}],["circle",{"cx":"6","cy":"18","r":"3"}],["path",{"d":"M14.8 14.8 20 20"}]])
export const WxMove = make('wx-move', '万象拓影', [["path",{"d":"M12 2v20"}],["path",{"d":"m15 19-3 3-3-3"}],["path",{"d":"m19 9 3 3-3 3"}],["path",{"d":"M2 12h20"}],["path",{"d":"m5 9-3 3 3 3"}],["path",{"d":"m9 5 3-3 3 3"}]])
export const WxRename = make('wx-text-cursor-input', '万象拓影', [["path",{"d":"M12 20h-1a2 2 0 0 1-2-2 2 2 0 0 1-2 2H6"}],["path",{"d":"M13 8h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7"}],["path",{"d":"M5 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h1"}],["path",{"d":"M6 4h1a2 2 0 0 1 2 2 2 2 0 0 1 2-2h1"}],["path",{"d":"M9 6v12"}]])
export const WxPlay = make('wx-play', '万象拓影', [["path",{"d":"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]], 0)
export const WxDetail = make('wx-scroll-text', '万象拓影', [["path",{"d":"M15 12h-5"}],["path",{"d":"M15 8h-5"}],["path",{"d":"M19 17V5a2 2 0 0 0-2-2H4"}],["path",{"d":"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"}]])
export const WxImage = make('wx-image', '万象拓影', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2","ry":"2"}],["circle",{"cx":"9","cy":"9","r":"2"}],["path",{"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]], 0)
export const WxAudio = make('wx-audio-lines', '万象拓影', [["path",{"d":"M2 10v3"}],["path",{"d":"M6 6v11"}],["path",{"d":"M10 3v18"}],["path",{"d":"M14 8v7"}],["path",{"d":"M18 5v13"}],["path",{"d":"M22 10v3"}]])
export const WxVideo = make('wx-video', '万象拓影', [["path",{"d":"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"}],["rect",{"x":"2","y":"6","width":"14","height":"12","rx":"2"}]], 1)
export const WxReport = make('wx-file-chart-column-increasing', '万象拓影', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M8 18v-2"}],["path",{"d":"M12 18v-4"}],["path",{"d":"M16 18v-6"}]], 0)
export const WxProfile = make('wx-circle-user', '万象拓影', [["circle",{"cx":"12","cy":"12","r":"10"}],["circle",{"cx":"12","cy":"10","r":"3"}],["path",{"d":"M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"}]], 0)
export const WxMessageCenter = make('wx-message-square-more', '万象拓影', [["path",{"d":"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"}],["path",{"d":"M12 11h.01"}],["path",{"d":"M16 11h.01"}],["path",{"d":"M8 11h.01"}]], 0)
export const WxOrder = make('wx-receipt', '万象拓影', [["path",{"d":"M12 17V7"}],["path",{"d":"M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"}],["path",{"d":"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"}]], 2)
export const WxTeamAdmin = make('wx-users', '万象拓影', [["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}],["path",{"d":"M16 3.128a4 4 0 0 1 0 7.744"}],["path",{"d":"M22 21v-2a4 4 0 0 0-3-3.87"}],["circle",{"cx":"9","cy":"7","r":"4"}]], 3)
export const WxFeedback = make('wx-message-square-text', '万象拓影', [["path",{"d":"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"}],["path",{"d":"M7 11h10"}],["path",{"d":"M7 15h6"}],["path",{"d":"M7 7h8"}]], 0)
export const WxHitBreakdown = make('wx-puzzle', '万象拓影', [["path",{"d":"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"}]], 0)
export const WxHitReplicate = make('wx-copy-plus', '万象拓影', [["line",{"x1":"15","x2":"15","y1":"12","y2":"18"}],["line",{"x1":"12","x2":"18","y1":"15","y2":"15"}],["rect",{"width":"14","height":"14","x":"8","y":"8","rx":"2","ry":"2"}],["path",{"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]], 2)
export const WxFreeCreate = make('wx-pen-tool', '万象拓影', [["path",{"d":"m18 13-.654-4.736a4 4 0 00-2.756-3.266l-9.163-2.9a2 2 0 00-2.017.493l-.82.819a2 2 0 00-.492 2.017l2.9 9.163a4 4 0 003.266 2.756L13 18"}],["path",{"d":"M18.648 12.352a1.205 1.205 0 011.704 0l1.296 1.296a1.205 1.205 0 010 1.704l-6.296 6.296a1.205 1.205 0 01-1.704 0l-1.296-1.296a1.205 1.205 0 010-1.704z"}],["path",{"d":"m3 3 6.586 6.586"}],["circle",{"cx":"11","cy":"11","r":"2"}]], 1)
export const WxElementLab = make('wx-shapes', '万象拓影', [["path",{"d":"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"}],["rect",{"x":"3","y":"14","width":"7","height":"7","rx":"1"}],["circle",{"cx":"17.5","cy":"17.5","r":"3.5"}]], 0)
export const WxReverseLab = make('wx-arrow-left-right', '万象拓影', [["path",{"d":"M8 3 4 7l4 4"}],["path",{"d":"M4 7h16"}],["path",{"d":"m16 21 4-4-4-4"}],["path",{"d":"M20 17H4"}]])
export const WxBatchReplicate = make('wx-layers', '万象拓影', [["path",{"d":"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{"d":"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{"d":"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]], 0)
export const WxSliceFission = make('wx-split', '万象拓影', [["path",{"d":"M16 3h5v5"}],["path",{"d":"M8 3H3v5"}],["path",{"d":"M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"}],["path",{"d":"m15 9 6-6"}]])
export const WxVideoGen = make('wx-clapperboard', '万象拓影', [["path",{"d":"m12.296 3.464 3.02 3.956"}],["path",{"d":"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"}],["path",{"d":"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}],["path",{"d":"m6.18 5.276 3.1 3.899"}]], 1)
export const WxVideoEdit = make('wx-film', '万象拓影', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}],["path",{"d":"M7 3v18"}],["path",{"d":"M3 7.5h4"}],["path",{"d":"M3 12h18"}],["path",{"d":"M3 16.5h4"}],["path",{"d":"M17 3v18"}],["path",{"d":"M17 7.5h4"}],["path",{"d":"M17 16.5h4"}]], 0)
export const WxSubtitle = make('wx-captions', '万象拓影', [["rect",{"width":"18","height":"14","x":"3","y":"5","rx":"2","ry":"2"}],["path",{"d":"M7 15h4M15 15h2M7 11h2M13 11h4"}]], 0)
export const WxTransition = make('wx-blend', '万象拓影', [["circle",{"cx":"15","cy":"9","r":"7"}],["circle",{"cx":"9","cy":"15","r":"7"}]], 0)
export const WxSoundFx = make('wx-audio-waveform', '万象拓影', [["path",{"d":"M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2"}]])
export const WxFrame = make('wx-monitor-play', '万象拓影', [["path",{"d":"M15.033 9.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56V7.648a.645.645 0 0 1 .967-.56z"}],["path",{"d":"M12 17v4"}],["path",{"d":"M8 21h8"}],["rect",{"x":"2","y":"3","width":"20","height":"14","rx":"2"}]], 3)
export const WxBeauty = make('wx-face-slightly-smiling', '万象拓影', [["path",{"d":"M15 10V9"}],["path",{"d":"M16.472 15a6 6 0 01-8.943 0"}],["path",{"d":"M9 10V9"}],["circle",{"cx":"12","cy":"12","r":"10"}]], 3)
export const WxPause = make('wx-pause', '万象拓影', [["rect",{"x":"14","y":"3","width":"5","height":"18","rx":"1"}],["rect",{"x":"5","y":"3","width":"5","height":"18","rx":"1"}]], 0)
export const WxForward = make('wx-fast-forward', '万象拓影', [["path",{"d":"M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z"}],["path",{"d":"M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z"}]], 0)
export const WxBackward = make('wx-rewind', '万象拓影', [["path",{"d":"M12 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 12 18z"}],["path",{"d":"M22 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 22 18z"}]], 1)
export const WxSound = make('wx-volume-2', '万象拓影', [["path",{"d":"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}],["path",{"d":"M16 9a5 5 0 0 1 0 6"}],["path",{"d":"M19.364 18.364a9 9 0 0 0 0-12.728"}]], 0)
export const WxMute = make('wx-volume-x', '万象拓影', [["path",{"d":"M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z"}],["path",{"d":"m16.5 14.5 5-5"}],["path",{"d":"m16.5 9.5 5 5"}]], 0)
export const WxSplit = make('wx-clip-split', '万象拓影', [["path",{"d":"M6 4h4v16H6"}],["path",{"d":"M18 4h-4v16h4"}]])
export const WxTrimLeft = make('wx-clip-trim-left', '万象拓影', [["path",{"d":"M18 4h-4v16h4"}],["circle",{"cx":"6.5","cy":"4","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"10","cy":"4","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"10","cy":"7.2","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"10","cy":"10.4","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"10","cy":"13.6","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"10","cy":"16.8","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"10","cy":"20","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"6.5","cy":"20","r":"0.8","fill":"currentColor","stroke":"none"}]])
export const WxTrimRight = make('wx-clip-trim-right', '万象拓影', [["path",{"d":"M6 4h4v16H6"}],["circle",{"cx":"17.5","cy":"4","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"14","cy":"4","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"14","cy":"7.2","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"14","cy":"10.4","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"14","cy":"13.6","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"14","cy":"16.8","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"14","cy":"20","r":"0.8","fill":"currentColor","stroke":"none"}],["circle",{"cx":"17.5","cy":"20","r":"0.8","fill":"currentColor","stroke":"none"}]])
export const WxClipDelete = make('wx-clip-delete', '万象拓影', [["path",{"d":"M4 6h16"}],["path",{"d":"M12 3v3"}],["path",{"d":"M6.5 6v14h11V6"}]])
export const WxAlignLeft = make('wx-text-align-start', '万象拓影', [["path",{"d":"M21 5H3"}],["path",{"d":"M15 12H3"}],["path",{"d":"M17 19H3"}]])
export const WxAlignRight = make('wx-text-align-end', '万象拓影', [["path",{"d":"M21 5H3"}],["path",{"d":"M21 12H9"}],["path",{"d":"M21 19H7"}]])
export const WxAlignCenter = make('wx-text-align-center', '万象拓影', [["path",{"d":"M21 5H3"}],["path",{"d":"M17 12H7"}],["path",{"d":"M19 19H5"}]])
export const WxBold = make('wx-bold', '万象拓影', [["path",{"d":"M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"}]])
export const WxUnderline = make('wx-underline', '万象拓影', [["path",{"d":"M6 4v6a6 6 0 0 0 12 0V4"}],["line",{"x1":"4","x2":"20","y1":"20","y2":"20"}]])
export const WxStrikethrough = make('wx-strikethrough', '万象拓影', [["path",{"d":"M16 4H9a3 3 0 0 0-2.83 4"}],["path",{"d":"M14 12a4 4 0 0 1 0 8H6"}],["line",{"x1":"4","x2":"20","y1":"12","y2":"12"}]])
export const WxItalic = make('wx-italic', '万象拓影', [["line",{"x1":"19","x2":"10","y1":"4","y2":"4"}],["line",{"x1":"14","x2":"5","y1":"20","y2":"20"}],["line",{"x1":"15","x2":"9","y1":"4","y2":"20"}]])
export const WxAnalyze = make('wx-scan-search', '万象拓影', [["path",{"d":"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{"d":"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{"d":"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{"d":"M7 21H5a2 2 0 0 1-2-2v-2"}],["circle",{"cx":"12","cy":"12","r":"3"}],["path",{"d":"m16 16-1.9-1.9"}]])
export const WxFission = make('wx-git-fork', '万象拓影', [["circle",{"cx":"12","cy":"18","r":"3"}],["circle",{"cx":"6","cy":"6","r":"3"}],["circle",{"cx":"18","cy":"6","r":"3"}],["path",{"d":"M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"}],["path",{"d":"M12 12v3"}]])
export const WxInfo = make('wx-info', '万象拓影', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 16v-4"}],["path",{"d":"M12 8h.01"}]], 0)
export const WxRefresh = make('wx-refresh-cw', '万象拓影', [["path",{"d":"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{"d":"M21 3v5h-5"}],["path",{"d":"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{"d":"M8 16H3v5"}]])
export const WxRestart = make('wx-rotate-ccw', '万象拓影', [["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}]])
export const WxCancel = make('wx-x', '万象拓影', [["path",{"d":"M18 6 6 18"}],["path",{"d":"m6 6 12 12"}]])
export const WxRatio9x16 = make('wx-9x16', '万象拓影', [["rect",{"x":"6.93","y":"3","width":"10.13","height":"18","rx":"2"}]], 0)
export const WxRatio16x9 = make('wx-16x9', '万象拓影', [["rect",{"x":"3","y":"6.93","width":"18","height":"10.13","rx":"2"}]], 0)
export const WxRatio4x3 = make('wx-4x3', '万象拓影', [["rect",{"x":"3","y":"5.25","width":"18","height":"13.5","rx":"2"}]], 0)
export const WxRatio3x4 = make('wx-3x4', '万象拓影', [["rect",{"x":"5.25","y":"3","width":"13.5","height":"18","rx":"2"}]], 0)
export const WxRatio21x9 = make('wx-21x9', '万象拓影', [["rect",{"x":"2","y":"7.71","width":"20","height":"8.57","rx":"2"}]], 0)
export const WxRatio1x1 = make('wx-1x1', '万象拓影', [["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}]], 0)
export const WxRes480 = make('wx-480p', '万象拓影', [["rect",{"x":"2","y":"5","width":"20","height":"14","rx":"3"}],["text",{"x":"12","y":"12.4","textAnchor":"middle","dominantBaseline":"middle","fontSize":"6.8","fontWeight":"700","fontFamily":"Barlow, D-DIN PRO, sans-serif","fill":"currentColor","stroke":"none","$t":"480P"}]], 0)
export const WxRes720 = make('wx-720p', '万象拓影', [["rect",{"x":"2","y":"5","width":"20","height":"14","rx":"3"}],["text",{"x":"12","y":"12.4","textAnchor":"middle","dominantBaseline":"middle","fontSize":"6.8","fontWeight":"700","fontFamily":"Barlow, D-DIN PRO, sans-serif","fill":"currentColor","stroke":"none","$t":"720P"}]], 0)
export const WxRes1080 = make('wx-1080p', '万象拓影', [["rect",{"x":"2","y":"5","width":"20","height":"14","rx":"3"}],["text",{"x":"12","y":"12.4","textAnchor":"middle","dominantBaseline":"middle","fontSize":"6","fontWeight":"700","fontFamily":"Barlow, D-DIN PRO, sans-serif","fill":"currentColor","stroke":"none","$t":"1080P"}]], 0)
export const WxRes2K = make('wx-2k', '万象拓影', [["rect",{"x":"2","y":"5","width":"20","height":"14","rx":"3"}],["text",{"x":"12","y":"12.4","textAnchor":"middle","dominantBaseline":"middle","fontSize":"8.5","fontWeight":"700","fontFamily":"Barlow, D-DIN PRO, sans-serif","fill":"currentColor","stroke":"none","$t":"2K"}]], 0)
export const WxRes4K = make('wx-4k', '万象拓影', [["rect",{"x":"2","y":"5","width":"20","height":"14","rx":"3"}],["text",{"x":"12","y":"12.4","textAnchor":"middle","dominantBaseline":"middle","fontSize":"8.5","fontWeight":"700","fontFamily":"Barlow, D-DIN PRO, sans-serif","fill":"currentColor","stroke":"none","$t":"4K"}]], 0)
export const WxScript = make('wx-file-text', '万象拓影', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M10 9H8"}],["path",{"d":"M16 13H8"}],["path",{"d":"M16 17H8"}]], 0)
export const WxAiAssistant = make('wx-bot', '万象拓影', [["path",{"d":"M12 8V4H8"}],["rect",{"width":"16","height":"12","x":"4","y":"8","rx":"2"}],["path",{"d":"M2 14h2"}],["path",{"d":"M20 14h2"}],["path",{"d":"M15 13v2"}],["path",{"d":"M9 13v2"}]], 1)
export const WxStoryboard = make('wx-gallery-horizontal', '万象拓影', [["path",{"d":"M2 3v18"}],["rect",{"width":"12","height":"18","x":"6","y":"3","rx":"2"}],["path",{"d":"M22 3v18"}]], 1)
export const WxClip = make('wx-square-play', '万象拓影', [["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}],["path",{"d":"M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"}]], 0)
export const WxArtboard = make('wx-panels-top-left', '万象拓影', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}],["path",{"d":"M3 9h18"}],["path",{"d":"M9 21V9"}]], 0)
export const WxCanvas = make('wx-frame', '万象拓影', [["line",{"x1":"22","x2":"2","y1":"6","y2":"6"}],["line",{"x1":"22","x2":"2","y1":"18","y2":"18"}],["line",{"x1":"6","x2":"6","y1":"2","y2":"22"}],["line",{"x1":"18","x2":"18","y1":"2","y2":"22"}]])
export const WxHistory = make('wx-rotate-ccw-clock', '万象拓影', [["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}],["path",{"d":"M12 7v5l4 2"}]])
export const WxAiModel = make('wx-brain-circuit', '万象拓影', [["path",{"d":"M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"}],["path",{"d":"M9 13a4.5 4.5 0 0 0 3-4"}],["path",{"d":"M6.003 5.125A3 3 0 0 0 6.401 6.5"}],["path",{"d":"M3.477 10.896a4 4 0 0 1 .585-.396"}],["path",{"d":"M6 18a4 4 0 0 1-1.967-.516"}],["path",{"d":"M12 13h4"}],["path",{"d":"M12 18h6a2 2 0 0 1 2 2v1"}],["path",{"d":"M12 8h8"}],["path",{"d":"M16 8V5a2 2 0 0 1 2-2"}],["circle",{"cx":"16","cy":"13","r":".5"}],["circle",{"cx":"18","cy":"3","r":".5"}],["circle",{"cx":"20","cy":"21","r":".5"}],["circle",{"cx":"20","cy":"8","r":".5"}]], 0)
export const WxModel = make('wx-model', '万象拓影', [["path",{"d":"M12 2.75 3.25 16.5 12 21.25 20.75 16.5Z"}],["path",{"d":"M12 2.75v18.5"}],["path",{"d":"M3.25 16.5h17.5","strokeOpacity":"0.4"}],["circle",{"cx":"12","cy":"2.75","r":"1.35","fill":"currentColor"}],["circle",{"cx":"3.25","cy":"16.5","r":"1.35","fill":"currentColor"}],["circle",{"cx":"20.75","cy":"16.5","r":"1.35","fill":"currentColor"}],["circle",{"cx":"12","cy":"21.25","r":"1.35","fill":"currentColor"}]])
export const WxParams = make('wx-sliders-horizontal', '万象拓影', [["path",{"d":"M10 5H3"}],["path",{"d":"M12 19H3"}],["path",{"d":"M14 3v4"}],["path",{"d":"M16 17v4"}],["path",{"d":"M21 12h-9"}],["path",{"d":"M21 19h-5"}],["path",{"d":"M21 5h-7"}],["path",{"d":"M8 10v4"}],["path",{"d":"M8 12H3"}]])
export const WxStyle = make('wx-palette', '万象拓影', [["path",{"d":"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"}],["circle",{"cx":"13.5","cy":"6.5","r":".5","fill":"currentColor"}],["circle",{"cx":"17.5","cy":"10.5","r":".5","fill":"currentColor"}],["circle",{"cx":"6.5","cy":"12.5","r":".5","fill":"currentColor"}],["circle",{"cx":"8.5","cy":"7.5","r":".5","fill":"currentColor"}]], 0)
export const WxTarget = make('wx-target', '万象拓影', [["circle",{"cx":"12","cy":"12","r":"10"}],["circle",{"cx":"12","cy":"12","r":"6"}],["circle",{"cx":"12","cy":"12","r":"2"}]], 0)
export const WxType = make('wx-tags', '万象拓影', [["path",{"d":"M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z"}],["path",{"d":"M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193"}],["circle",{"cx":"10.5","cy":"6.5","r":".5","fill":"currentColor"}]], 0)
export const WxSend = make('wx-send', '万象拓影', [["path",{"d":"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"}],["path",{"d":"m21.854 2.147-10.94 10.939"}]], 0)
export const WxBind = make('wx-link', '万象拓影', [["path",{"d":"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"}],["path",{"d":"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"}]])
export const WxSave = make('wx-save', '万象拓影', [["path",{"d":"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{"d":"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{"d":"M7 3v4a1 1 0 0 0 1 1h7"}]], 0)
export const WxPhone = make('wx-smartphone', '万象拓影', [["rect",{"width":"14","height":"20","x":"5","y":"2","rx":"2","ry":"2"}],["path",{"d":"M12 18h.01"}]], 0)
export const WxEmail = make('wx-mail', '万象拓影', [["path",{"d":"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"}],["rect",{"x":"2","y":"4","width":"20","height":"16","rx":"2"}]], 1)
export const WxPassword = make('wx-key-round', '万象拓影', [["path",{"d":"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"}],["circle",{"cx":"16.5","cy":"7.5","r":".5","fill":"currentColor"}]], 0)
export const WxEnterprise = make('wx-building-complex', '万象拓影', [["path",{"d":"M10 12h4"}],["path",{"d":"M10 8h4"}],["path",{"d":"M14 21v-3a2 2 0 0 0-4 0v3"}],["path",{"d":"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"}],["path",{"d":"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"}]], 3)
export const Activity = make('activity', '通用', [["path",{"d":"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"}]])
export const AlertTriangle = make('triangle-alert', '通用', [["path",{"d":"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{"d":"M12 9v4"}],["path",{"d":"M12 17h.01"}]], 0)
export const AlignCenter = make('text-align-center', '通用', [["path",{"d":"M21 5H3"}],["path",{"d":"M17 12H7"}],["path",{"d":"M19 19H5"}]])
export const AlignLeft = make('text-align-start', '通用', [["path",{"d":"M21 5H3"}],["path",{"d":"M15 12H3"}],["path",{"d":"M17 19H3"}]])
export const Aperture = make('aperture', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m14.31 8 5.74 9.94"}],["path",{"d":"M9.69 8h11.48"}],["path",{"d":"m7.38 12 5.74-9.94"}],["path",{"d":"M9.69 16 3.95 6.06"}],["path",{"d":"M14.31 16H2.83"}],["path",{"d":"m16.62 12-5.74 9.94"}]], 0)
export const Archive = make('archive', '通用', [["rect",{"width":"20","height":"5","x":"2","y":"3","rx":"1"}],["path",{"d":"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{"d":"M10 12h4"}]], 0)
export const ArrowDown = make('arrow-down', '通用', [["path",{"d":"M12 5v14"}],["path",{"d":"m19 12-7 7-7-7"}]])
export const ArrowLeft = make('arrow-left', '通用', [["path",{"d":"m12 19-7-7 7-7"}],["path",{"d":"M19 12H5"}]])
export const ArrowRight = make('arrow-right', '通用', [["path",{"d":"M5 12h14"}],["path",{"d":"m12 5 7 7-7 7"}]])
export const ArrowRightLeft = make('arrow-right-left', '通用', [["path",{"d":"m16 3 4 4-4 4"}],["path",{"d":"M20 7H4"}],["path",{"d":"m8 21-4-4 4-4"}],["path",{"d":"M4 17h16"}]])
export const ArrowRightCircle = make('circle-arrow-right', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m12 16 4-4-4-4"}],["path",{"d":"M8 12h8"}]], 0)
export const ArrowUp = make('arrow-up', '通用', [["path",{"d":"m5 12 7-7 7 7"}],["path",{"d":"M12 19V5"}]])
export const ArrowUpDown = make('arrow-up-down', '通用', [["path",{"d":"m21 16-4 4-4-4"}],["path",{"d":"M17 20V4"}],["path",{"d":"m3 8 4-4 4 4"}],["path",{"d":"M7 4v16"}]])
export const AtSign = make('at-sign', '通用', [["circle",{"cx":"12","cy":"12","r":"4"}],["path",{"d":"M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"}]], 0)
export const Atom = make('atom', '通用', [["circle",{"cx":"12","cy":"12","r":"1"}],["path",{"d":"M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z"}],["path",{"d":"M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z"}]], 1)
export const AudioLines = make('audio-lines', '通用', [["path",{"d":"M2 10v3"}],["path",{"d":"M6 6v11"}],["path",{"d":"M10 3v18"}],["path",{"d":"M14 8v7"}],["path",{"d":"M18 5v13"}],["path",{"d":"M22 10v3"}]])
export const AudioWaveform = make('audio-waveform', '通用', [["path",{"d":"M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2"}]])
export const Ban = make('ban', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M4.929 4.929 19.07 19.071"}]], 0)
export const BarChart3 = make('chart-column', '通用', [["path",{"d":"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{"d":"M18 17V9"}],["path",{"d":"M13 17V5"}],["path",{"d":"M8 17v-3"}]])
export const Bell = make('bell', '通用', [["path",{"d":"M10.268 21a2 2 0 0 0 3.464 0"}],["path",{"d":"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"}]], 1)
export const BellRing = make('bell-ring', '通用', [["path",{"d":"M10.268 21a2 2 0 0 0 3.464 0"}],["path",{"d":"M22 8c0-2.3-.8-4.3-2-6"}],["path",{"d":"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"}],["path",{"d":"M4 2C2.8 3.7 2 5.7 2 8"}]], 2)
export const Bold = make('bold', '通用', [["path",{"d":"M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"}]])
export const Bookmark = make('bookmark', '通用', [["path",{"d":"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"}]], 0)
export const Bot = make('bot', '通用', [["path",{"d":"M12 8V4H8"}],["rect",{"width":"16","height":"12","x":"4","y":"8","rx":"2"}],["path",{"d":"M2 14h2"}],["path",{"d":"M20 14h2"}],["path",{"d":"M15 13v2"}],["path",{"d":"M9 13v2"}]], 1)
export const BoxSelect = make('square-dashed', '通用', [["path",{"d":"M5 3a2 2 0 0 0-2 2"}],["path",{"d":"M19 3a2 2 0 0 1 2 2"}],["path",{"d":"M21 19a2 2 0 0 1-2 2"}],["path",{"d":"M5 21a2 2 0 0 1-2-2"}],["path",{"d":"M9 3h1"}],["path",{"d":"M9 21h1"}],["path",{"d":"M14 3h1"}],["path",{"d":"M14 21h1"}],["path",{"d":"M3 9v1"}],["path",{"d":"M21 9v1"}],["path",{"d":"M3 14v1"}],["path",{"d":"M21 14v1"}]])
export const Boxes = make('boxes', '通用', [["path",{"d":"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"}],["path",{"d":"m7 16.5-4.74-2.85"}],["path",{"d":"m7 16.5 5-3"}],["path",{"d":"M7 16.5v5.17"}],["path",{"d":"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"}],["path",{"d":"m17 16.5-5-3"}],["path",{"d":"m17 16.5 4.74-2.85"}],["path",{"d":"M17 16.5v5.17"}],["path",{"d":"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"}],["path",{"d":"M12 8 7.26 5.15"}],["path",{"d":"m12 8 4.74-2.85"}],["path",{"d":"M12 13.5V8"}]], 0)
export const Brain = make('brain', '通用', [["path",{"d":"M12 18V5"}],["path",{"d":"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"}],["path",{"d":"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5"}],["path",{"d":"M17.997 5.125a4 4 0 0 1 2.526 5.77"}],["path",{"d":"M18 18a4 4 0 0 0 2-7.464"}],["path",{"d":"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517"}],["path",{"d":"M6 18a4 4 0 0 1-2-7.464"}],["path",{"d":"M6.003 5.125a4 4 0 0 0-2.526 5.77"}]], 5)
export const BrainCircuit = make('brain-circuit', '通用', [["path",{"d":"M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"}],["path",{"d":"M9 13a4.5 4.5 0 0 0 3-4"}],["path",{"d":"M6.003 5.125A3 3 0 0 0 6.401 6.5"}],["path",{"d":"M3.477 10.896a4 4 0 0 1 .585-.396"}],["path",{"d":"M6 18a4 4 0 0 1-1.967-.516"}],["path",{"d":"M12 13h4"}],["path",{"d":"M12 18h6a2 2 0 0 1 2 2v1"}],["path",{"d":"M12 8h8"}],["path",{"d":"M16 8V5a2 2 0 0 1 2-2"}],["circle",{"cx":"16","cy":"13","r":".5"}],["circle",{"cx":"18","cy":"3","r":".5"}],["circle",{"cx":"20","cy":"21","r":".5"}],["circle",{"cx":"20","cy":"8","r":".5"}]], 0)
export const Brush = make('brush', '通用', [["path",{"d":"m11 10 3 3"}],["path",{"d":"M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z"}],["path",{"d":"M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031"}]], 1)
export const Building2 = make('building-complex', '通用', [["path",{"d":"M10 12h4"}],["path",{"d":"M10 8h4"}],["path",{"d":"M14 21v-3a2 2 0 0 0-4 0v3"}],["path",{"d":"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"}],["path",{"d":"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"}]], 3)
export const Cable = make('cable', '通用', [["path",{"d":"M17 19a1 1 0 0 1-1-1v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2a1 1 0 0 1-1 1z"}],["path",{"d":"M17 21v-2"}],["path",{"d":"M19 14V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V10"}],["path",{"d":"M21 21v-2"}],["path",{"d":"M3 5V3"}],["path",{"d":"M4 10a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2z"}],["path",{"d":"M7 5V3"}]], 0)
export const CalendarDays = make('calendar-days', '通用', [["path",{"d":"M8 2v3"}],["path",{"d":"M16 2v3"}],["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}],["path",{"d":"M3 9h18"}],["path",{"d":"M8 13h.01"}],["path",{"d":"M12 13h.01"}],["path",{"d":"M16 13h.01"}],["path",{"d":"M8 17h.01"}],["path",{"d":"M12 17h.01"}],["path",{"d":"M16 17h.01"}]], 2)
export const Camera = make('camera', '通用', [["path",{"d":"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"}],["circle",{"cx":"12","cy":"13","r":"3"}]], 0)
export const Captions = make('captions', '通用', [["rect",{"width":"18","height":"14","x":"3","y":"5","rx":"2","ry":"2"}],["path",{"d":"M7 15h4M15 15h2M7 11h2M13 11h4"}]], 0)
export const Check = make('check', '通用', [["path",{"d":"M20 6 9 17l-5-5"}]])
export const CheckCircle2 = make('circle-check', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m16 9-5.5 5.5L8 12"}]], 0)
export const ChevronDown = make('chevron-down', '通用', [["path",{"d":"m6 9 6 6 6-6"}]])
export const ChevronLeft = make('chevron-left', '通用', [["path",{"d":"m15 18-6-6 6-6"}]])
export const ChevronRight = make('chevron-right', '通用', [["path",{"d":"m9 18 6-6-6-6"}]])
export const ChevronUp = make('chevron-up', '通用', [["path",{"d":"m18 15-6-6-6 6"}]])
export const ChevronsLeft = make('chevrons-left', '通用', [["path",{"d":"m11 17-5-5 5-5"}],["path",{"d":"m18 17-5-5 5-5"}]])
export const ChevronsRight = make('chevrons-right', '通用', [["path",{"d":"m6 17 5-5-5-5"}],["path",{"d":"m13 17 5-5-5-5"}]])
export const CircleAlert = make('circle-alert', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["line",{"x1":"12","x2":"12","y1":"8","y2":"12"}],["line",{"x1":"12","x2":"12.01","y1":"16","y2":"16"}]], 0)
export const CircleDashed = make('circle-dashed', '通用', [["path",{"d":"M10.1 2.182a10 10 0 0 1 3.8 0"}],["path",{"d":"M13.9 21.818a10 10 0 0 1-3.8 0"}],["path",{"d":"M17.609 3.721a10 10 0 0 1 2.69 2.7"}],["path",{"d":"M2.182 13.9a10 10 0 0 1 0-3.8"}],["path",{"d":"M20.279 17.609a10 10 0 0 1-2.7 2.69"}],["path",{"d":"M21.818 10.1a10 10 0 0 1 0 3.8"}],["path",{"d":"M3.721 6.391a10 10 0 0 1 2.7-2.69"}],["path",{"d":"M6.391 20.279a10 10 0 0 1-2.69-2.7"}]])
export const Clapperboard = make('clapperboard', '通用', [["path",{"d":"m12.296 3.464 3.02 3.956"}],["path",{"d":"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"}],["path",{"d":"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}],["path",{"d":"m6.18 5.276 3.1 3.899"}]], 1)
export const Clock = make('clock', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 6v6l4 2"}]], 0)
export const Cloud = make('cloud', '通用', [["path",{"d":"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"}]], 0)
export const CloudDownload = make('cloud-download', '通用', [["path",{"d":"M12 13v8l-4-4"}],["path",{"d":"m12 21 4-4"}],["path",{"d":"M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284"}]])
export const CloudUpload = make('cloud-upload', '通用', [["path",{"d":"M12 13v8"}],["path",{"d":"M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"}],["path",{"d":"m8 17 4-4 4 4"}]])
export const Code = make('code', '通用', [["path",{"d":"m16 18 6-6-6-6"}],["path",{"d":"m8 6-6 6 6 6"}]])
export const Coins = make('coins', '通用', [["path",{"d":"M13.744 17.736a6 6 0 1 1-7.48-7.48"}],["path",{"d":"M15 6h1v4"}],["path",{"d":"m6.134 14.768.866-.5 2 3.464"}],["circle",{"cx":"16","cy":"8","r":"6"}]], 3)
export const Compass = make('compass', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"}]], 0)
export const Contact = make('contact', '通用', [["path",{"d":"M16 2v2"}],["path",{"d":"M7 21v-2a2 2 0 012-2h6a2 2 0 012 2v2"}],["path",{"d":"M8 2v2"}],["circle",{"cx":"12","cy":"10","r":"3"}],["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}]], 4)
export const Copy = make('copy', '通用', [["rect",{"width":"14","height":"14","x":"8","y":"8","rx":"2","ry":"2"}],["path",{"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]], 0)
export const CornerDownLeft = make('corner-down-left', '通用', [["path",{"d":"M20 4v7a4 4 0 0 1-4 4H4"}],["path",{"d":"m9 10-5 5 5 5"}]])
export const Cpu = make('cpu', '通用', [["path",{"d":"M12 20v2"}],["path",{"d":"M12 2v2"}],["path",{"d":"M17 20v2"}],["path",{"d":"M17 2v2"}],["path",{"d":"M2 12h2"}],["path",{"d":"M2 17h2"}],["path",{"d":"M2 7h2"}],["path",{"d":"M20 12h2"}],["path",{"d":"M20 17h2"}],["path",{"d":"M20 7h2"}],["path",{"d":"M7 20v2"}],["path",{"d":"M7 2v2"}],["rect",{"x":"4","y":"4","width":"16","height":"16","rx":"2"}],["rect",{"x":"8","y":"8","width":"8","height":"8","rx":"1"}]], 12)
export const CreditCard = make('credit-card', '通用', [["rect",{"width":"20","height":"14","x":"2","y":"5","rx":"2"}],["line",{"x1":"2","x2":"22","y1":"10","y2":"10"}],["path",{"d":"M6 14h2"}]], 0)
export const Crop = make('crop', '通用', [["path",{"d":"M6 2v14a2 2 0 0 0 2 2h14"}],["path",{"d":"M18 22V8a2 2 0 0 0-2-2H2"}]])
export const Crown = make('crown', '通用', [["path",{"d":"M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"}],["path",{"d":"M5 21h14"}]], 0)
export const Database = make('database', '通用', [["ellipse",{"cx":"12","cy":"5","rx":"9","ry":"3"}],["path",{"d":"M3 5V19A9 3 0 0 0 21 19V5"}],["path",{"d":"M3 12A9 3 0 0 0 21 12"}]], 0)
export const Download = make('download', '通用', [["path",{"d":"M12 15V3"}],["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{"d":"m7 10 5 5 5-5"}]])
export const Eraser = make('eraser', '通用', [["path",{"d":"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21"}],["path",{"d":"m5.082 11.09 8.828 8.828"}]])
export const ExternalLink = make('external-link', '通用', [["path",{"d":"M15 3h6v6"}],["path",{"d":"M10 14 21 3"}],["path",{"d":"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}]])
export const Eye = make('eye', '通用', [["path",{"d":"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{"cx":"12","cy":"12","r":"3"}]], 0)
export const EyeOff = make('eye-off', '通用', [["path",{"d":"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"}],["path",{"d":"M14.084 14.158a3 3 0 0 1-4.242-4.242"}],["path",{"d":"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"}],["path",{"d":"m2 2 20 20"}]])
export const FastForward = make('fast-forward', '通用', [["path",{"d":"M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z"}],["path",{"d":"M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z"}]], 0)
export const File = make('file', '通用', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}]], 0)
export const FileAudio = make('file-headphone', '通用', [["path",{"d":"M4 6.835V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-.343"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M2 19a2 2 0 0 1 4 0v1a2 2 0 0 1-4 0v-4a6 6 0 0 1 12 0v4a2 2 0 0 1-4 0v-1a2 2 0 0 1 4 0"}]])
export const FileCode = make('file-code', '通用', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M10 12.5 8 15l2 2.5"}],["path",{"d":"m14 12.5 2 2.5-2 2.5"}]], 0)
export const FileImage = make('file-image', '通用', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["circle",{"cx":"10","cy":"12","r":"2"}],["path",{"d":"m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22"}]], 0)
export const FileText = make('file-text', '通用', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M10 9H8"}],["path",{"d":"M16 13H8"}],["path",{"d":"M16 17H8"}]], 0)
export const FileVideo = make('file-play', '通用', [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M15.033 13.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56v-4.704a.645.645 0 0 1 .967-.56z"}]], 2)
export const Files = make('files', '通用', [["path",{"d":"M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"}],["path",{"d":"M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z"}],["path",{"d":"M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1"}]], 1)
export const Film = make('film', '通用', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}],["path",{"d":"M7 3v18"}],["path",{"d":"M3 7.5h4"}],["path",{"d":"M3 12h18"}],["path",{"d":"M3 16.5h4"}],["path",{"d":"M17 3v18"}],["path",{"d":"M17 7.5h4"}],["path",{"d":"M17 16.5h4"}]], 0)
export const Fingerprint = make('fingerprint-pattern', '通用', [["path",{"d":"M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"}],["path",{"d":"M14 13.12c0 2.38 0 6.38-1 8.88"}],["path",{"d":"M17.29 21.02c.12-.6.43-2.3.5-3.02"}],["path",{"d":"M2 12a10 10 0 0 1 18-6"}],["path",{"d":"M2 16h.01"}],["path",{"d":"M21.8 16c.2-2 .131-5.354 0-6"}],["path",{"d":"M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"}],["path",{"d":"M8.65 22c.21-.66.45-1.32.57-2"}],["path",{"d":"M9 6.8a6 6 0 0 1 9 5.2v2"}]])
export const Focus = make('focus', '通用', [["circle",{"cx":"12","cy":"12","r":"3"}],["path",{"d":"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{"d":"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{"d":"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{"d":"M7 21H5a2 2 0 0 1-2-2v-2"}]])
export const Folder = make('folder', '通用', [["path",{"d":"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]], 0)
export const FolderOpen = make('folder-open', '通用', [["path",{"d":"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"}]])
export const FolderPlus = make('folder-plus', '通用', [["path",{"d":"M12 10v6"}],["path",{"d":"M9 13h6"}],["path",{"d":"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]], 2)
export const FolderTree = make('folder-tree', '通用', [["path",{"d":"M20 10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 3h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"}],["path",{"d":"M20 21a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1h-2.9a1 1 0 0 1-.88-.55l-.42-.85a1 1 0 0 0-.92-.6H13a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"}],["path",{"d":"M3 5a2 2 0 0 0 2 2h3"}],["path",{"d":"M3 3v13a2 2 0 0 0 2 2h3"}]], 1)
export const Frame = make('frame', '通用', [["line",{"x1":"22","x2":"2","y1":"6","y2":"6"}],["line",{"x1":"22","x2":"2","y1":"18","y2":"18"}],["line",{"x1":"6","x2":"6","y1":"2","y2":"22"}],["line",{"x1":"18","x2":"18","y1":"2","y2":"22"}]])
export const Gauge = make('gauge', '通用', [["path",{"d":"m12 14 4-4"}],["path",{"d":"M3.34 19a10 10 0 1 1 17.32 0"}]], 1)
export const Gem = make('gem', '通用', [["path",{"d":"M10.5 3 8 9l4 13 4-13-2.5-6"}],["path",{"d":"M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z"}],["path",{"d":"M2 9h20"}]], 1)
export const Gift = make('gift', '通用', [["path",{"d":"M12 7v14"}],["path",{"d":"M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"}],["path",{"d":"M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"}],["rect",{"x":"3","y":"7","width":"18","height":"4","rx":"1"}]], 3)
export const GitBranch = make('git-branch', '通用', [["path",{"d":"M15 6a9 9 0 0 0-9 9V3"}],["circle",{"cx":"18","cy":"6","r":"3"}],["circle",{"cx":"6","cy":"18","r":"3"}]])
export const GitMerge = make('git-merge', '通用', [["circle",{"cx":"18","cy":"18","r":"3"}],["circle",{"cx":"6","cy":"6","r":"3"}],["path",{"d":"M6 21V9a9 9 0 0 0 9 9"}]])
export const Globe = make('globe', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"}],["path",{"d":"M2 12h20"}]], 0)
export const Grid3x3 = make('grid-3x3', '通用', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}],["path",{"d":"M3 9h18"}],["path",{"d":"M3 15h18"}],["path",{"d":"M9 3v18"}],["path",{"d":"M15 3v18"}]], 0)
export const Group = make('group', '通用', [["path",{"d":"M3 7V5c0-1.1.9-2 2-2h2"}],["path",{"d":"M17 3h2c1.1 0 2 .9 2 2v2"}],["path",{"d":"M21 17v2c0 1.1-.9 2-2 2h-2"}],["path",{"d":"M7 21H5c-1.1 0-2-.9-2-2v-2"}],["rect",{"width":"7","height":"5","x":"7","y":"7","rx":"1"}],["rect",{"width":"7","height":"5","x":"10","y":"12","rx":"1"}]])
export const Hand = make('hand', '通用', [["path",{"d":"M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"}],["path",{"d":"M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"}],["path",{"d":"M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"}],["path",{"d":"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"}]])
export const HardDrive = make('hard-drive', '通用', [["path",{"d":"M10 16h.01"}],["path",{"d":"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"}],["path",{"d":"M21.946 12.013H2.054"}],["path",{"d":"M6 16h.01"}]], 1)
export const Headphones = make('headphones', '通用', [["path",{"d":"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"}]])
export const Heart = make('heart', '通用', [["path",{"d":"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}]], 0)
export const HelpCircle = make('circle-question-mark', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"}],["path",{"d":"M12 17h.01"}]], 0)
export const History = make('rotate-ccw-clock', '通用', [["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}],["path",{"d":"M12 7v5l4 2"}]])
export const Home = make('house', '通用', [["path",{"d":"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"}],["path",{"d":"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}]], 1)
export const Hourglass = make('hourglass', '通用', [["path",{"d":"M5 22h14"}],["path",{"d":"M5 2h14"}],["path",{"d":"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"}],["path",{"d":"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"}]])
export const Image = make('image', '通用', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2","ry":"2"}],["circle",{"cx":"9","cy":"9","r":"2"}],["path",{"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]], 0)
export const Images = make('images', '通用', [["path",{"d":"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"}],["path",{"d":"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"}],["circle",{"cx":"13","cy":"7","r":"1","fill":"currentColor"}],["rect",{"x":"8","y":"2","width":"14","height":"14","rx":"2"}]], 3)
export const Inbox = make('inbox', '通用', [["polyline",{"points":"22 12 16 12 14 15 10 15 8 12 2 12"}],["path",{"d":"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"}]], 1)
export const Info = make('info', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 16v-4"}],["path",{"d":"M12 8h.01"}]], 0)
export const Italic = make('italic', '通用', [["line",{"x1":"19","x2":"10","y1":"4","y2":"4"}],["line",{"x1":"14","x2":"5","y1":"20","y2":"20"}],["line",{"x1":"15","x2":"9","y1":"4","y2":"20"}]])
export const Key = make('key', '通用', [["path",{"d":"m2 21 9.6-9.6"}],["path",{"d":"m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19"}],["circle",{"cx":"15.5","cy":"7.5","r":"5.5"}]], 2)
export const Languages = make('languages', '通用', [["path",{"d":"m5 8 6 6"}],["path",{"d":"m4 14 6-6 2-3"}],["path",{"d":"M2 5h12"}],["path",{"d":"M7 2h1"}],["path",{"d":"m22 22-5-10-5 10"}],["path",{"d":"M14 18h6"}]])
export const Laptop = make('laptop', '通用', [["path",{"d":"M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"}],["path",{"d":"M20.054 15.987H3.946"}]], 0)
export const Layers = make('layers', '通用', [["path",{"d":"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{"d":"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{"d":"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]], 0)
export const LayoutDashboard = make('layout-dashboard', '通用', [["rect",{"width":"7","height":"9","x":"3","y":"3","rx":"1"}],["rect",{"width":"7","height":"5","x":"14","y":"3","rx":"1"}],["rect",{"width":"7","height":"9","x":"14","y":"12","rx":"1"}],["rect",{"width":"7","height":"5","x":"3","y":"16","rx":"1"}]], 0)
export const LayoutGrid = make('layout-grid', '通用', [["rect",{"width":"7","height":"7","x":"3","y":"3","rx":"1"}],["rect",{"width":"7","height":"7","x":"14","y":"3","rx":"1"}],["rect",{"width":"7","height":"7","x":"14","y":"14","rx":"1"}],["rect",{"width":"7","height":"7","x":"3","y":"14","rx":"1"}]], 0)
export const LayoutList = make('layout-list', '通用', [["rect",{"width":"7","height":"7","x":"3","y":"3","rx":"1"}],["rect",{"width":"7","height":"7","x":"3","y":"14","rx":"1"}],["path",{"d":"M14 4h7"}],["path",{"d":"M14 9h7"}],["path",{"d":"M14 15h7"}],["path",{"d":"M14 20h7"}]], 0)
export const Lightbulb = make('lightbulb', '通用', [["path",{"d":"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"}],["path",{"d":"M9 18h6"}],["path",{"d":"M10 22h4"}]], 0)
export const GraduationCap = make('graduation-cap', '通用', [["path",{"d":"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"}],["path",{"d":"M22 10v6"}],["path",{"d":"M6 12.5V16a6 3 0 0 0 12 0v-3.5"}]], 0)
export const Flame = make('flame', '通用', [["path",{"d":"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"}]], 0)
export const LineChart = make('chart-line', '通用', [["path",{"d":"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{"d":"m19 9-5 5-4-4-3 3"}]])
export const Link = make('link', '通用', [["path",{"d":"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"}],["path",{"d":"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"}]])
export const Unlink = make('unlink', '通用', [["path",{"d":"m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"}],["path",{"d":"m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"}],["line",{"x1":"8","x2":"8","y1":"2","y2":"5"}],["line",{"x1":"2","x2":"5","y1":"8","y2":"8"}],["line",{"x1":"16","x2":"16","y1":"19","y2":"22"}],["line",{"x1":"19","x2":"22","y1":"16","y2":"16"}]])
export const ListFilter = make('list-filter', '通用', [["path",{"d":"M2 5h20"}],["path",{"d":"M6 12h12"}],["path",{"d":"M9 19h6"}]])
export const ListVideo = make('list-video', '通用', [["path",{"d":"M21 5H3"}],["path",{"d":"M10 12H3"}],["path",{"d":"M10 19H3"}],["path",{"d":"M15 12.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997a1 1 0 0 1-1.517-.86z"}]], 3)
export const Loader2 = make('loader-circle', '通用', [["path",{"d":"M21 12a9 9 0 1 1-6.219-8.56"}]])
export const Lock = make('lock', '通用', [["rect",{"width":"18","height":"11","x":"3","y":"11","rx":"2","ry":"2"}],["path",{"d":"M7 11V7a5 5 0 0 1 10 0v4"}]], 0)
export const LogIn = make('log-in', '通用', [["path",{"d":"m10 17 5-5-5-5"}],["path",{"d":"M15 12H3"}],["path",{"d":"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"}]])
export const LogOut = make('log-out', '通用', [["path",{"d":"m16 17 5-5-5-5"}],["path",{"d":"M21 12H9"}],["path",{"d":"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"}]])
export const Mail = make('mail', '通用', [["path",{"d":"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"}],["rect",{"x":"2","y":"4","width":"20","height":"16","rx":"2"}]], 1)
export const Maximize = make('maximize', '通用', [["path",{"d":"M8 3H5a2 2 0 0 0-2 2v3"}],["path",{"d":"M21 8V5a2 2 0 0 0-2-2h-3"}],["path",{"d":"M3 16v3a2 2 0 0 0 2 2h3"}],["path",{"d":"M16 21h3a2 2 0 0 0 2-2v-3"}]])
export const Maximize2 = make('maximize-2', '通用', [["path",{"d":"M15 3h6v6"}],["path",{"d":"m21 3-7 7"}],["path",{"d":"m3 21 7-7"}],["path",{"d":"M9 21H3v-6"}]])
export const Megaphone = make('megaphone', '通用', [["path",{"d":"M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"}],["path",{"d":"M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"}],["path",{"d":"M8 6v8"}]], 0)
export const Menu = make('menu', '通用', [["path",{"d":"M4 5h16"}],["path",{"d":"M4 12h16"}],["path",{"d":"M4 19h16"}]])
export const MessageCircle = make('message-circle', '通用', [["path",{"d":"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"}]], 0)
export const MessageSquare = make('message-square', '通用', [["path",{"d":"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"}]], 0)
export const MessagesSquare = make('messages-square', '通用', [["path",{"d":"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"}],["path",{"d":"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"}]], 0)
export const Mic = make('mic', '通用', [["path",{"d":"M12 19v3"}],["path",{"d":"M19 10v2a7 7 0 0 1-14 0v-2"}],["rect",{"x":"9","y":"2","width":"6","height":"13","rx":"3"}]], 2)
export const MicOff = make('mic-off', '通用', [["path",{"d":"M12 19v3"}],["path",{"d":"M15 9.34V5a3 3 0 0 0-5.68-1.33"}],["path",{"d":"M16.95 16.95A7 7 0 0 1 5 12v-2"}],["path",{"d":"M18.89 13.23A7 7 0 0 0 19 12v-2"}],["path",{"d":"m2 2 20 20"}],["path",{"d":"M9 9v3a3 3 0 0 0 5.12 2.12"}]])
export const Minimize2 = make('minimize-2', '通用', [["path",{"d":"m14 10 7-7"}],["path",{"d":"M20 10h-6V4"}],["path",{"d":"m3 21 7-7"}],["path",{"d":"M4 14h6v6"}]])
export const Minus = make('minus', '通用', [["path",{"d":"M5 12h14"}]])
export const Monitor = make('monitor', '通用', [["rect",{"width":"20","height":"14","x":"2","y":"3","rx":"2"}],["line",{"x1":"8","x2":"16","y1":"21","y2":"21"}],["line",{"x1":"12","x2":"12","y1":"17","y2":"21"}]], 0)
export const MonitorPlay = make('monitor-play', '通用', [["path",{"d":"M15.033 9.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56V7.648a.645.645 0 0 1 .967-.56z"}],["path",{"d":"M12 17v4"}],["path",{"d":"M8 21h8"}],["rect",{"x":"2","y":"3","width":"20","height":"14","rx":"2"}]], 3)
export const Moon = make('moon', '通用', [["path",{"d":"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"}]], 0)
export const MoreHorizontal = make('ellipsis', '通用', [["circle",{"cx":"12","cy":"12","r":"1"}],["circle",{"cx":"19","cy":"12","r":"1"}],["circle",{"cx":"5","cy":"12","r":"1"}]])
export const MoreVertical = make('ellipsis-vertical', '通用', [["circle",{"cx":"12","cy":"12","r":"1"}],["circle",{"cx":"12","cy":"5","r":"1"}],["circle",{"cx":"12","cy":"19","r":"1"}]])
export const MousePointer2 = make('mouse-pointer-2', '通用', [["path",{"d":"M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z"}]], 0)
export const MousePointerClick = make('mouse-pointer-click', '通用', [["path",{"d":"M14 4.1 12 6"}],["path",{"d":"m5.1 8-2.9-.8"}],["path",{"d":"m6 12-1.9 2"}],["path",{"d":"M7.2 2.2 8 5.1"}],["path",{"d":"M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z"}]], 4)
export const Move = make('move', '通用', [["path",{"d":"M12 2v20"}],["path",{"d":"m15 19-3 3-3-3"}],["path",{"d":"m19 9 3 3-3 3"}],["path",{"d":"M2 12h20"}],["path",{"d":"m5 9-3 3 3 3"}],["path",{"d":"m9 5 3-3 3 3"}]])
export const Music = make('music', '通用', [["path",{"d":"M9 18V5l12-2v13"}],["circle",{"cx":"6","cy":"18","r":"3"}],["circle",{"cx":"18","cy":"16","r":"3"}]])
export const Music2 = make('music-2', '通用', [["circle",{"cx":"8","cy":"18","r":"4"}],["path",{"d":"M12 18V2l7 4"}]], 0)
export const Network = make('network', '通用', [["rect",{"x":"16","y":"16","width":"6","height":"6","rx":"1"}],["rect",{"x":"2","y":"16","width":"6","height":"6","rx":"1"}],["rect",{"x":"9","y":"2","width":"6","height":"6","rx":"1"}],["path",{"d":"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"}],["path",{"d":"M12 12V8"}]])
export const Orbit = make('orbit', '通用', [["path",{"d":"M20.341 6.484A10 10 0 0 1 10.266 21.85"}],["path",{"d":"M3.659 17.516A10 10 0 0 1 13.74 2.152"}],["circle",{"cx":"12","cy":"12","r":"3"}],["circle",{"cx":"19","cy":"5","r":"2"}],["circle",{"cx":"5","cy":"19","r":"2"}]])
export const Package = make('package', '通用', [["path",{"d":"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"}],["path",{"d":"M12 22V12"}],["polyline",{"points":"3.29 7 12 12 20.71 7"}],["path",{"d":"m7.5 4.27 9 5.15"}]], 0)
export const Palette = make('palette', '通用', [["path",{"d":"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"}],["circle",{"cx":"13.5","cy":"6.5","r":".5","fill":"currentColor"}],["circle",{"cx":"17.5","cy":"10.5","r":".5","fill":"currentColor"}],["circle",{"cx":"6.5","cy":"12.5","r":".5","fill":"currentColor"}],["circle",{"cx":"8.5","cy":"7.5","r":".5","fill":"currentColor"}]], 0)
export const PanelLeft = make('panel-left', '通用', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}],["path",{"d":"M9 3v18"}]], 0)
export const Paperclip = make('paperclip', '通用', [["path",{"d":"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"}]])
export const Pause = make('pause', '通用', [["rect",{"x":"14","y":"3","width":"5","height":"18","rx":"1"}],["rect",{"x":"5","y":"3","width":"5","height":"18","rx":"1"}]], 0)
export const PenTool = make('pen-tool', '通用', [["path",{"d":"m18 13-.654-4.736a4 4 0 00-2.756-3.266l-9.163-2.9a2 2 0 00-2.017.493l-.82.819a2 2 0 00-.492 2.017l2.9 9.163a4 4 0 003.266 2.756L13 18"}],["path",{"d":"M18.648 12.352a1.205 1.205 0 011.704 0l1.296 1.296a1.205 1.205 0 010 1.704l-6.296 6.296a1.205 1.205 0 01-1.704 0l-1.296-1.296a1.205 1.205 0 010-1.704z"}],["path",{"d":"m3 3 6.586 6.586"}],["circle",{"cx":"11","cy":"11","r":"2"}]], 1)
export const Pencil = make('pencil', '通用', [["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{"d":"m15 5 4 4"}]], 0)
export const PencilLine = make('pencil-line', '通用', [["path",{"d":"M13 21h8"}],["path",{"d":"m15 5 4 4"}],["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}]], 2)
export const Phone = make('phone', '通用', [["path",{"d":"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"}]], 0)
export const PieChart = make('chart-pie', '通用', [["path",{"d":"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"}],["path",{"d":"M21.21 15.89A10 10 0 1 1 8 2.83"}]], 0)
export const Pin = make('pin', '通用', [["path",{"d":"M12 17v5"}],["path",{"d":"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"}]], 1)
export const Pipette = make('pipette', '通用', [["path",{"d":"m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12"}],["path",{"d":"m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z"}],["path",{"d":"m2 22 .414-.414"}]], 1)
export const Play = make('play', '通用', [["path",{"d":"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]], 0)
export const Plug = make('plug', '通用', [["path",{"d":"M12 22v-5"}],["path",{"d":"M15 8V2"}],["path",{"d":"M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"}],["path",{"d":"M9 8V2"}]], 2)
export const Plus = make('plus', '通用', [["path",{"d":"M5 12h14"}],["path",{"d":"M12 5v14"}]])
export const Power = make('power', '通用', [["path",{"d":"M12 2v10"}],["path",{"d":"M18.4 6.6a9 9 0 1 1-12.77.04"}]])
export const Projector = make('projector', '通用', [["path",{"d":"M5 7 3 5"}],["path",{"d":"M9 6V3"}],["path",{"d":"m13 7 2-2"}],["circle",{"cx":"9","cy":"13","r":"3"}],["path",{"d":"M11.83 12H20a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h2.17"}],["path",{"d":"M16 16h2"}]])
export const Radio = make('radio', '通用', [["path",{"d":"M16.247 7.761a6 6 0 0 1 0 8.478"}],["path",{"d":"M19.075 4.933a10 10 0 0 1 0 14.134"}],["path",{"d":"M4.925 19.067a10 10 0 0 1 0-14.134"}],["path",{"d":"M7.753 16.239a6 6 0 0 1 0-8.478"}],["circle",{"cx":"12","cy":"12","r":"2"}]])
export const Receipt = make('receipt', '通用', [["path",{"d":"M12 17V7"}],["path",{"d":"M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"}],["path",{"d":"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"}]], 2)
export const RectangleHorizontal = make('rectangle-horizontal', '通用', [["rect",{"width":"20","height":"12","x":"2","y":"6","rx":"2"}]], 0)
export const RectangleVertical = make('rectangle-vertical', '通用', [["rect",{"width":"12","height":"20","x":"6","y":"2","rx":"2"}]], 0)
export const Redo2 = make('redo-2', '通用', [["path",{"d":"m15 14 5-5-5-5"}],["path",{"d":"M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"}]])
export const RefreshCw = make('refresh-cw', '通用', [["path",{"d":"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{"d":"M21 3v5h-5"}],["path",{"d":"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{"d":"M8 16H3v5"}]])
export const Repeat = make('repeat', '通用', [["path",{"d":"m17 2 4 4-4 4"}],["path",{"d":"M3 11v-1a4 4 0 0 1 4-4h14"}],["path",{"d":"m7 22-4-4 4-4"}],["path",{"d":"M21 13v1a4 4 0 0 1-4 4H3"}]])
export const Rewind = make('rewind', '通用', [["path",{"d":"M12 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 12 18z"}],["path",{"d":"M22 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 22 18z"}]], 1)
export const RotateCcw = make('rotate-ccw', '通用', [["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}]])
export const Ruler = make('ruler', '通用', [["path",{"d":"M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"}],["path",{"d":"m14.5 12.5 2-2"}],["path",{"d":"m11.5 9.5 2-2"}],["path",{"d":"m8.5 6.5 2-2"}],["path",{"d":"m17.5 15.5 2-2"}]], 0)
export const Save = make('save', '通用', [["path",{"d":"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{"d":"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{"d":"M7 3v4a1 1 0 0 0 1 1h7"}]], 0)
export const ScanFace = make('scan-face', '通用', [["path",{"d":"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{"d":"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{"d":"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{"d":"M7 21H5a2 2 0 0 1-2-2v-2"}],["path",{"d":"M8 14s1.5 2 4 2 4-2 4-2"}],["path",{"d":"M9 9h.01"}],["path",{"d":"M15 9h.01"}]])
export const Scissors = make('scissors', '通用', [["circle",{"cx":"6","cy":"6","r":"3"}],["path",{"d":"M8.12 8.12 12 12"}],["path",{"d":"M20 4 8.12 15.88"}],["circle",{"cx":"6","cy":"18","r":"3"}],["path",{"d":"M14.8 14.8 20 20"}]])
export const Search = make('search', '通用', [["path",{"d":"m21 21-4.34-4.34"}],["circle",{"cx":"11","cy":"11","r":"8"}]], 1)
export const Send = make('send', '通用', [["path",{"d":"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"}],["path",{"d":"m21.854 2.147-10.94 10.939"}]], 0)
export const Server = make('server', '通用', [["rect",{"width":"20","height":"8","x":"2","y":"2","rx":"2","ry":"2"}],["rect",{"width":"20","height":"8","x":"2","y":"14","rx":"2","ry":"2"}],["line",{"x1":"6","x2":"6.01","y1":"6","y2":"6"}],["line",{"x1":"6","x2":"6.01","y1":"18","y2":"18"}]], 0)
export const Settings = make('settings', '通用', [["path",{"d":"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{"cx":"12","cy":"12","r":"3"}]], 0)
export const Shapes = make('shapes', '通用', [["path",{"d":"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"}],["rect",{"x":"3","y":"14","width":"7","height":"7","rx":"1"}],["circle",{"cx":"17.5","cy":"17.5","r":"3.5"}]], 0)
export const Share2 = make('share-2', '通用', [["circle",{"cx":"18","cy":"5","r":"3"}],["circle",{"cx":"6","cy":"12","r":"3"}],["circle",{"cx":"18","cy":"19","r":"3"}],["line",{"x1":"8.59","x2":"15.42","y1":"13.51","y2":"17.49"}],["line",{"x1":"15.41","x2":"8.59","y1":"6.51","y2":"10.49"}]])
export const Shield = make('shield', '通用', [["path",{"d":"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}]], 0)
export const ShieldCheck = make('shield-check', '通用', [["path",{"d":"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}],["path",{"d":"m9 12 2 2 4-4"}]], 0)
export const ShoppingCart = make('shopping-cart', '通用', [["path",{"d":"m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"}],["path",{"d":"M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"}],["circle",{"cx":"18","cy":"20","r":"2"}],["circle",{"cx":"8","cy":"20","r":"2"}]], 0)
export const Shuffle = make('shuffle', '通用', [["path",{"d":"m18 14 4 4-4 4"}],["path",{"d":"m18 2 4 4-4 4"}],["path",{"d":"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"}],["path",{"d":"M2 6h1.972a4 4 0 0 1 3.6 2.2"}],["path",{"d":"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"}]])
export const SkipBack = make('skip-back', '通用', [["path",{"d":"M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z"}],["path",{"d":"M3 20V4"}]], 0)
export const SkipForward = make('skip-forward', '通用', [["path",{"d":"M21 4v16"}],["path",{"d":"M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"}]], 1)
export const SlidersHorizontal = make('sliders-horizontal', '通用', [["path",{"d":"M10 5H3"}],["path",{"d":"M12 19H3"}],["path",{"d":"M14 3v4"}],["path",{"d":"M16 17v4"}],["path",{"d":"M21 12h-9"}],["path",{"d":"M21 19h-5"}],["path",{"d":"M21 5h-7"}],["path",{"d":"M8 10v4"}],["path",{"d":"M8 12H3"}]])
export const Smartphone = make('smartphone', '通用', [["rect",{"width":"14","height":"20","x":"5","y":"2","rx":"2","ry":"2"}],["path",{"d":"M12 18h.01"}]], 0)
export const Sparkle = make('sparkle', '通用', [["path",{"d":"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}]], 0)
export const Sparkles = make('sparkles', '通用', [["path",{"d":"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}],["path",{"d":"M20 2v4"}],["path",{"d":"M22 4h-4"}],["circle",{"cx":"4","cy":"20","r":"2"}]], 0)
export const Spline = make('spline', '通用', [["circle",{"cx":"19","cy":"5","r":"2"}],["circle",{"cx":"5","cy":"19","r":"2"}],["path",{"d":"M5 17A12 12 0 0 1 17 5"}]])
export const Square = make('square', '通用', [["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}]], 0)
export const SquarePlay = make('square-play', '通用', [["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}],["path",{"d":"M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"}]], 0)
export const Star = make('star', '通用', [["path",{"d":"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"}]], 0)
export const Subtitles = make('captions', '通用', [["rect",{"width":"18","height":"14","x":"3","y":"5","rx":"2","ry":"2"}],["path",{"d":"M7 15h4M15 15h2M7 11h2M13 11h4"}]], 0)
export const Sun = make('sun', '通用', [["circle",{"cx":"12","cy":"12","r":"4"}],["path",{"d":"M12 2v2"}],["path",{"d":"M12 20v2"}],["path",{"d":"m4.93 4.93 1.41 1.41"}],["path",{"d":"m17.66 17.66 1.41 1.41"}],["path",{"d":"M2 12h2"}],["path",{"d":"M20 12h2"}],["path",{"d":"m6.34 17.66-1.41 1.41"}],["path",{"d":"m19.07 4.93-1.41 1.41"}]], 0)
export const Table2 = make('table-2', '通用', [["path",{"d":"M3 9h18"}],["path",{"d":"M9 3v18"}],["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}]], 2)
export const Tablet = make('tablet', '通用', [["rect",{"width":"16","height":"20","x":"4","y":"2","rx":"2","ry":"2"}],["line",{"x1":"12","x2":"12.01","y1":"18","y2":"18"}]], 0)
export const Tag = make('tag', '通用', [["path",{"d":"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"}],["circle",{"cx":"7.5","cy":"7.5","r":".5","fill":"currentColor"}]], 0)
export const TextCursorInput = make('text-cursor-input', '通用', [["path",{"d":"M12 20h-1a2 2 0 0 1-2-2 2 2 0 0 1-2 2H6"}],["path",{"d":"M13 8h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7"}],["path",{"d":"M5 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h1"}],["path",{"d":"M6 4h1a2 2 0 0 1 2 2 2 2 0 0 1 2-2h1"}],["path",{"d":"M9 6v12"}]])
export const Timer = make('timer', '通用', [["line",{"x1":"10","x2":"14","y1":"2","y2":"2"}],["line",{"x1":"12","x2":"15","y1":"14","y2":"11"}],["circle",{"cx":"12","cy":"14","r":"8"}]], 2)
export const Trash2 = make('trash', '通用', [["path",{"d":"M10 11v6"}],["path",{"d":"M14 11v6"}],["path",{"d":"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}],["path",{"d":"M3 6h18"}],["path",{"d":"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]])
export const TrendingDown = make('trending-down', '通用', [["path",{"d":"M16 17h6v-6"}],["path",{"d":"m22 17-8.5-8.5-5 5L2 7"}]])
export const TrendingUp = make('trending-up', '通用', [["path",{"d":"M16 7h6v6"}],["path",{"d":"m22 7-8.5 8.5-5-5L2 17"}]])
export const TriangleAlert = make('triangle-alert', '通用', [["path",{"d":"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{"d":"M12 9v4"}],["path",{"d":"M12 17h.01"}]], 0)
export const Tv = make('tv', '通用', [["path",{"d":"m17 2-5 5-5-5"}],["rect",{"width":"20","height":"15","x":"2","y":"7","rx":"2"}]], 1)
export const Type = make('type', '通用', [["path",{"d":"M12 4v16"}],["path",{"d":"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"}],["path",{"d":"M9 20h6"}]])
export const Underline = make('underline', '通用', [["path",{"d":"M6 4v6a6 6 0 0 0 12 0V4"}],["line",{"x1":"4","x2":"20","y1":"20","y2":"20"}]])
export const Undo2 = make('undo-2', '通用', [["path",{"d":"M9 14 4 9l5-5"}],["path",{"d":"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"}]])
export const Ungroup = make('ungroup', '通用', [["rect",{"x":"11","y":"14","width":"10","height":"7","rx":"2"}],["rect",{"x":"3","y":"3","width":"10","height":"7","rx":"2"}]], 0)
export const Unlock = make('lock-open', '通用', [["rect",{"width":"18","height":"11","x":"3","y":"11","rx":"2","ry":"2"}],["path",{"d":"M7 11V7a5 5 0 0 1 9.9-1"}]], 0)
export const Upload = make('upload', '通用', [["path",{"d":"M12 3v12"}],["path",{"d":"m17 8-5-5-5 5"}],["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]])
export const User = make('user', '通用', [["path",{"d":"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}],["circle",{"cx":"12","cy":"7","r":"4"}]], 1)
export const UserCheck = make('user-check', '通用', [["path",{"d":"m16 11 2 2 4-4"}],["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}],["circle",{"cx":"9","cy":"7","r":"4"}]], 2)
export const UserCog = make('user-cog', '通用', [["path",{"d":"M10 15H6a4 4 0 0 0-4 4v2"}],["path",{"d":"m14.305 16.53.923-.382"}],["path",{"d":"m15.228 13.852-.923-.383"}],["path",{"d":"m16.852 12.228-.383-.923"}],["path",{"d":"m16.852 17.772-.383.924"}],["path",{"d":"m19.148 12.228.383-.923"}],["path",{"d":"m19.53 18.696-.382-.924"}],["path",{"d":"m20.772 13.852.924-.383"}],["path",{"d":"m20.772 16.148.924.383"}],["circle",{"cx":"18","cy":"15","r":"3"}],["circle",{"cx":"9","cy":"7","r":"4"}]], 10)
export const UserPlus = make('user-plus', '通用', [["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}],["circle",{"cx":"9","cy":"7","r":"4"}],["line",{"x1":"19","x2":"19","y1":"8","y2":"14"}],["line",{"x1":"22","x2":"16","y1":"11","y2":"11"}]], 1)
export const Users = make('users', '通用', [["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}],["path",{"d":"M16 3.128a4 4 0 0 1 0 7.744"}],["path",{"d":"M22 21v-2a4 4 0 0 0-3-3.87"}],["circle",{"cx":"9","cy":"7","r":"4"}]], 3)
export const Video = make('video', '通用', [["path",{"d":"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"}],["rect",{"x":"2","y":"6","width":"14","height":"12","rx":"2"}]], 1)
export const VideoOff = make('video-off', '通用', [["path",{"d":"M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196"}],["path",{"d":"M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2"}],["path",{"d":"m2 2 20 20"}]])
export const Volume2 = make('volume-2', '通用', [["path",{"d":"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}],["path",{"d":"M16 9a5 5 0 0 1 0 6"}],["path",{"d":"M19.364 18.364a9 9 0 0 0 0-12.728"}]], 0)
export const VolumeX = make('volume-x', '通用', [["path",{"d":"M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z"}],["path",{"d":"m16.5 14.5 5-5"}],["path",{"d":"m16.5 9.5 5 5"}]], 0)
export const Wallet = make('wallet', '通用', [["path",{"d":"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"}],["path",{"d":"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"}]], 0)
export const Wand2 = make('wand-sparkles', '通用', [["path",{"d":"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"}],["path",{"d":"m14 7 3 3"}],["path",{"d":"M5 6v4"}],["path",{"d":"M19 14v4"}],["path",{"d":"M10 2v2"}],["path",{"d":"M7 8H3"}],["path",{"d":"M21 16h-4"}],["path",{"d":"M11 3H9"}]])
export const WandSparkles = make('wand-sparkles', '通用', [["path",{"d":"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"}],["path",{"d":"m14 7 3 3"}],["path",{"d":"M5 6v4"}],["path",{"d":"M19 14v4"}],["path",{"d":"M10 2v2"}],["path",{"d":"M7 8H3"}],["path",{"d":"M21 16h-4"}],["path",{"d":"M11 3H9"}]], 0)
export const Workflow = make('workflow', '通用', [["rect",{"width":"8","height":"8","x":"3","y":"3","rx":"2"}],["path",{"d":"M7 11v4a2 2 0 0 0 2 2h4"}],["rect",{"width":"8","height":"8","x":"13","y":"13","rx":"2"}]], 0)
export const X = make('x', '通用', [["path",{"d":"M18 6 6 18"}],["path",{"d":"m6 6 12 12"}]])
export const XCircle = make('circle-x', '通用', [["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m15 9-6 6"}],["path",{"d":"m9 9 6 6"}]], 0)
export const Zap = make('zap', '通用', [["path",{"d":"M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"}]], 0)
export const ZoomIn = make('zoom-in', '通用', [["circle",{"cx":"11","cy":"11","r":"8"}],["line",{"x1":"21","x2":"16.65","y1":"21","y2":"16.65"}],["line",{"x1":"11","x2":"11","y1":"8","y2":"14"}],["line",{"x1":"8","x2":"14","y1":"11","y2":"11"}]], 0)
export const ZoomOut = make('zoom-out', '通用', [["circle",{"cx":"11","cy":"11","r":"8"}],["line",{"x1":"21","x2":"16.65","y1":"21","y2":"16.65"}],["line",{"x1":"8","x2":"14","y1":"11","y2":"11"}]], 0)

/* 与 kit 组件重名的图标别名 */
export const CheckIcon = Check
export const UploadIcon = Upload
export const TagIcon = Tag
export const MenuIcon = Menu
export const LineChartIcon = LineChart
export const PieChartIcon = PieChart
export const SquareIcon = Square
export const FrameIcon = Frame
export const ImageIcon = Image
export const TypeIcon = Type

/** 图标注册表：图标页与检索使用 */
export const ScrollText = make('scroll-text', '通用', [["path",{"d":"M15 12h-5"}],["path",{"d":"M15 8h-5"}],["path",{"d":"M19 17V5a2 2 0 0 0-2-2H4"}],["path",{"d":"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"}]])
export const CopyPlus = make('copy-plus', '通用', [["line",{"x1":"15","x2":"15","y1":"12","y2":"18"}],["line",{"x1":"12","x2":"18","y1":"15","y2":"15"}],["rect",{"width":"14","height":"14","x":"8","y":"8","rx":"2","ry":"2"}],["path",{"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]])
export const ClipboardPaste = make('clipboard-paste', '通用', [["path",{"d":"M11 14h10"}],["path",{"d":"M16 4h2a2 2 0 0 1 2 2v1.344"}],["path",{"d":"m17 18 4-4-4-4"}],["path",{"d":"M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113"}],["rect",{"x":"8","y":"2","width":"8","height":"4","rx":"1"}]])
export const FolderInput = make('folder-input', '通用', [["path",{"d":"M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"}],["path",{"d":"M2 13h10"}],["path",{"d":"m9 16 3-3-3-3"}]])
/** 与全局 Map 重名，导出为 MapIcon */
export const MapIcon = make('map', '通用', [["path",{"d":"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"}],["path",{"d":"M15 5.764v15"}],["path",{"d":"M9 3.236v15"}]])

export const ICONS: { name: string; zh: string; id: string; category: string; sub?: string; solid: boolean; C: LucideIcon }[] = [
  { name: 'WxInspirationHub', zh: '灵感库', id: 'wx-lightbulb', category: '万象拓影', sub: '导航', solid: true, C: WxInspirationHub },
  { name: 'WxAssetLibrary', zh: '资产库', id: 'wx-asset-folder', category: '万象拓影', sub: '导航', solid: true, C: WxAssetLibrary },
  { name: 'WxSmartCreate', zh: '万象智作', id: 'wx-wand-sparkles', category: '万象拓影', sub: '导航', solid: true, C: WxSmartCreate },
  { name: 'WxDreamFactory', zh: '一键梦工厂', id: 'wx-dream-factory', category: '万象拓影', sub: '导航', solid: true, C: WxDreamFactory },
  { name: 'WxCanvasStudio', zh: '万象画布', id: 'wx-node-canvas', category: '万象拓影', sub: '导航', solid: true, C: WxCanvasStudio },
  { name: 'WxToolbox', zh: '百宝箱', id: 'wx-treasure-chest', category: '万象拓影', sub: '导航', solid: true, C: WxToolbox },
  { name: 'WxMyWorks', zh: '我的作品', id: 'wx-clapperboard', category: '万象拓影', sub: '导航', solid: true, C: WxMyWorks },
  { name: 'WxFeaturedWorks', zh: '精选作品', id: 'wx-featured-works', category: '万象拓影', sub: '导航', solid: true, C: WxFeaturedWorks },
  { name: 'WxAdCompass', zh: '投放罗盘', id: 'wx-ad-compass', category: '万象拓影', sub: '导航', solid: true, C: WxAdCompass },
  { name: 'WxSystemAdmin', zh: '系统管理', id: 'wx-settings', category: '万象拓影', sub: '导航', solid: true, C: WxSystemAdmin },
  { name: 'WxBeanAdmin', zh: '影豆管理', id: 'wx-coins', category: '万象拓影', sub: '导航', solid: true, C: WxBeanAdmin },
  { name: 'WxEnterpriseAdmin', zh: '企业管理', id: 'wx-building-complex', category: '万象拓影', sub: '导航', solid: true, C: WxEnterpriseAdmin },
  { name: 'WxFinanceStats', zh: '财务统计', id: 'wx-circle-dollar-sign', category: '万象拓影', sub: '导航', solid: true, C: WxFinanceStats },
  { name: 'WxQueue', zh: '队列管理', id: 'wx-list-ordered', category: '万象拓影', sub: '其他', solid: false, C: WxQueue },
  { name: 'WxTip', zh: '提示', id: 'wx-circle-alert', category: '万象拓影', sub: '其他', solid: true, C: WxTip },
  { name: 'WxAiImage', zh: 'AI生图', id: 'wx-image-plus', category: '万象拓影', sub: '其他', solid: false, C: WxAiImage },
  { name: 'WxRecord', zh: '在线录音', id: 'wx-mic', category: '万象拓影', sub: '其他', solid: true, C: WxRecord },
  { name: 'WxNewFolder', zh: '新建文件夹', id: 'wx-folder-plus', category: '万象拓影', sub: '其他', solid: true, C: WxNewFolder },
  { name: 'WxUploadAsset', zh: '上传素材', id: 'wx-cloud-upload', category: '万象拓影', sub: '其他', solid: false, C: WxUploadAsset },
  { name: 'WxSearch', zh: '搜索', id: 'wx-search', category: '万象拓影', sub: '其他', solid: true, C: WxSearch },
  { name: 'WxSort', zh: '排序', id: 'wx-arrow-up-down', category: '万象拓影', sub: '其他', solid: false, C: WxSort },
  { name: 'WxDelete', zh: '删除', id: 'wx-trash', category: '万象拓影', sub: '其他', solid: false, C: WxDelete },
  { name: 'WxEdit', zh: '编辑', id: 'wx-pencil', category: '万象拓影', sub: '其他', solid: true, C: WxEdit },
  { name: 'WxImport', zh: '导入', id: 'wx-import', category: '万象拓影', sub: '其他', solid: false, C: WxImport },
  { name: 'WxExport', zh: '导出', id: 'wx-file-output', category: '万象拓影', sub: '其他', solid: false, C: WxExport },
  { name: 'WxShare', zh: '分享', id: 'wx-share-2', category: '万象拓影', sub: '其他', solid: false, C: WxShare },
  { name: 'WxProductLibrary', zh: '商品库', id: 'wx-store', category: '万象拓影', sub: '其他', solid: true, C: WxProductLibrary },
  { name: 'WxMotionRef', zh: '动作参考', id: 'wx-motion-ref', category: '万象拓影', sub: '其他', solid: true, C: WxMotionRef },
  { name: 'WxMotionReplicate', zh: '动作复刻', id: 'wx-motion-replicate', category: '万象拓影', sub: '其他', solid: false, C: WxMotionReplicate },
  { name: 'WxDigitalHuman', zh: '数字人', id: 'wx-digital-human', category: '万象拓影', sub: '其他', solid: true, C: WxDigitalHuman },
  { name: 'WxMaterialLibrary', zh: '素材库', id: 'wx-media-stack', category: '万象拓影', sub: '其他', solid: true, C: WxMaterialLibrary },
  { name: 'WxOpen', zh: '打开', id: 'wx-folder-open', category: '万象拓影', sub: '其他', solid: false, C: WxOpen },
  { name: 'WxCopy', zh: '复制', id: 'wx-copy', category: '万象拓影', sub: '其他', solid: true, C: WxCopy },
  { name: 'WxPaste', zh: '粘贴', id: 'wx-clipboard-paste', category: '万象拓影', sub: '其他', solid: false, C: WxPaste },
  { name: 'WxCut', zh: '剪切', id: 'wx-scissors', category: '万象拓影', sub: '其他', solid: false, C: WxCut },
  { name: 'WxMove', zh: '移动', id: 'wx-move', category: '万象拓影', sub: '其他', solid: false, C: WxMove },
  { name: 'WxRename', zh: '重命名', id: 'wx-text-cursor-input', category: '万象拓影', sub: '其他', solid: false, C: WxRename },
  { name: 'WxPlay', zh: '播放', id: 'wx-play', category: '万象拓影', sub: '其他', solid: true, C: WxPlay },
  { name: 'WxDetail', zh: '详情', id: 'wx-scroll-text', category: '万象拓影', sub: '其他', solid: false, C: WxDetail },
  { name: 'WxImage', zh: '图片', id: 'wx-image', category: '万象拓影', sub: '其他', solid: true, C: WxImage },
  { name: 'WxAudio', zh: '音频', id: 'wx-audio-lines', category: '万象拓影', sub: '其他', solid: false, C: WxAudio },
  { name: 'WxVideo', zh: '视频', id: 'wx-video', category: '万象拓影', sub: '其他', solid: true, C: WxVideo },
  { name: 'WxReport', zh: '报告', id: 'wx-file-chart-column-increasing', category: '万象拓影', sub: '其他', solid: true, C: WxReport },
  { name: 'WxProfile', zh: '个人信息', id: 'wx-circle-user', category: '万象拓影', sub: '其他', solid: true, C: WxProfile },
  { name: 'WxMessageCenter', zh: '消息中心', id: 'wx-message-square-more', category: '万象拓影', sub: '其他', solid: true, C: WxMessageCenter },
  { name: 'WxOrder', zh: '订单', id: 'wx-receipt', category: '万象拓影', sub: '其他', solid: true, C: WxOrder },
  { name: 'WxTeamAdmin', zh: '团队管理', id: 'wx-users', category: '万象拓影', sub: '其他', solid: true, C: WxTeamAdmin },
  { name: 'WxFeedback', zh: '用户反馈', id: 'wx-message-square-text', category: '万象拓影', sub: '其他', solid: true, C: WxFeedback },
  { name: 'WxHitBreakdown', zh: '爆款拆解', id: 'wx-puzzle', category: '万象拓影', sub: '其他', solid: true, C: WxHitBreakdown },
  { name: 'WxHitReplicate', zh: '爆款复刻', id: 'wx-copy-plus', category: '万象拓影', sub: '其他', solid: true, C: WxHitReplicate },
  { name: 'WxFreeCreate', zh: '自主创作', id: 'wx-pen-tool', category: '万象拓影', sub: '其他', solid: true, C: WxFreeCreate },
  { name: 'WxElementLab', zh: '元素工坊', id: 'wx-shapes', category: '万象拓影', sub: '其他', solid: true, C: WxElementLab },
  { name: 'WxReverseLab', zh: '逆向工坊', id: 'wx-arrow-left-right', category: '万象拓影', sub: '其他', solid: false, C: WxReverseLab },
  { name: 'WxBatchReplicate', zh: '批量复刻', id: 'wx-layers', category: '万象拓影', sub: '其他', solid: true, C: WxBatchReplicate },
  { name: 'WxSliceFission', zh: '切片裂变', id: 'wx-split', category: '万象拓影', sub: '其他', solid: false, C: WxSliceFission },
  { name: 'WxVideoGen', zh: '视频生成', id: 'wx-clapperboard', category: '万象拓影', sub: '其他', solid: true, C: WxVideoGen },
  { name: 'WxVideoEdit', zh: '视频剪辑', id: 'wx-film', category: '万象拓影', sub: '其他', solid: true, C: WxVideoEdit },
  { name: 'WxSubtitle', zh: '字幕', id: 'wx-captions', category: '万象拓影', sub: '其他', solid: true, C: WxSubtitle },
  { name: 'WxTransition', zh: '转场', id: 'wx-blend', category: '万象拓影', sub: '其他', solid: true, C: WxTransition },
  { name: 'WxSoundFx', zh: '音效', id: 'wx-audio-waveform', category: '万象拓影', sub: '其他', solid: false, C: WxSoundFx },
  { name: 'WxFrame', zh: '画面', id: 'wx-monitor-play', category: '万象拓影', sub: '其他', solid: true, C: WxFrame },
  { name: 'WxBeauty', zh: '美颜', id: 'wx-face-slightly-smiling', category: '万象拓影', sub: '其他', solid: true, C: WxBeauty },
  { name: 'WxPause', zh: '暂停', id: 'wx-pause', category: '万象拓影', sub: '其他', solid: true, C: WxPause },
  { name: 'WxForward', zh: '前进', id: 'wx-fast-forward', category: '万象拓影', sub: '其他', solid: true, C: WxForward },
  { name: 'WxBackward', zh: '后退', id: 'wx-rewind', category: '万象拓影', sub: '其他', solid: true, C: WxBackward },
  { name: 'WxSound', zh: '声音', id: 'wx-volume-2', category: '万象拓影', sub: '其他', solid: true, C: WxSound },
  { name: 'WxMute', zh: '静音', id: 'wx-volume-x', category: '万象拓影', sub: '其他', solid: true, C: WxMute },
  { name: 'WxSplit', zh: '分割', id: 'wx-clip-split', category: '万象拓影', sub: '其他', solid: false, C: WxSplit },
  { name: 'WxTrimLeft', zh: '向左裁剪', id: 'wx-clip-trim-left', category: '万象拓影', sub: '其他', solid: false, C: WxTrimLeft },
  { name: 'WxTrimRight', zh: '向右裁剪', id: 'wx-clip-trim-right', category: '万象拓影', sub: '其他', solid: false, C: WxTrimRight },
  { name: 'WxClipDelete', zh: '删除片段', id: 'wx-clip-delete', category: '万象拓影', sub: '其他', solid: false, C: WxClipDelete },
  { name: 'WxAlignLeft', zh: '左对齐', id: 'wx-text-align-start', category: '万象拓影', sub: '其他', solid: false, C: WxAlignLeft },
  { name: 'WxAlignRight', zh: '右对齐', id: 'wx-text-align-end', category: '万象拓影', sub: '其他', solid: false, C: WxAlignRight },
  { name: 'WxAlignCenter', zh: '居中对齐', id: 'wx-text-align-center', category: '万象拓影', sub: '其他', solid: false, C: WxAlignCenter },
  { name: 'WxBold', zh: '加粗', id: 'wx-bold', category: '万象拓影', sub: '其他', solid: false, C: WxBold },
  { name: 'WxUnderline', zh: '下划线', id: 'wx-underline', category: '万象拓影', sub: '其他', solid: false, C: WxUnderline },
  { name: 'WxStrikethrough', zh: '删除线', id: 'wx-strikethrough', category: '万象拓影', sub: '其他', solid: false, C: WxStrikethrough },
  { name: 'WxItalic', zh: '斜体', id: 'wx-italic', category: '万象拓影', sub: '其他', solid: false, C: WxItalic },
  { name: 'WxAnalyze', zh: '解析', id: 'wx-scan-search', category: '万象拓影', sub: '其他', solid: false, C: WxAnalyze },
  { name: 'WxFission', zh: '裂变', id: 'wx-git-fork', category: '万象拓影', sub: '其他', solid: false, C: WxFission },
  { name: 'WxInfo', zh: '信息', id: 'wx-info', category: '万象拓影', sub: '其他', solid: true, C: WxInfo },
  { name: 'WxRefresh', zh: '刷新', id: 'wx-refresh-cw', category: '万象拓影', sub: '其他', solid: false, C: WxRefresh },
  { name: 'WxRestart', zh: '重新开始', id: 'wx-rotate-ccw', category: '万象拓影', sub: '其他', solid: false, C: WxRestart },
  { name: 'WxCancel', zh: '取消', id: 'wx-x', category: '万象拓影', sub: '其他', solid: false, C: WxCancel },
  { name: 'WxRatio9x16', zh: '9:16', id: 'wx-9x16', category: '万象拓影', sub: '其他', solid: true, C: WxRatio9x16 },
  { name: 'WxRatio16x9', zh: '16:9', id: 'wx-16x9', category: '万象拓影', sub: '其他', solid: true, C: WxRatio16x9 },
  { name: 'WxRatio4x3', zh: '4:3', id: 'wx-4x3', category: '万象拓影', sub: '其他', solid: true, C: WxRatio4x3 },
  { name: 'WxRatio3x4', zh: '3:4', id: 'wx-3x4', category: '万象拓影', sub: '其他', solid: true, C: WxRatio3x4 },
  { name: 'WxRatio21x9', zh: '21:9', id: 'wx-21x9', category: '万象拓影', sub: '其他', solid: true, C: WxRatio21x9 },
  { name: 'WxRatio1x1', zh: '1:1', id: 'wx-1x1', category: '万象拓影', sub: '其他', solid: true, C: WxRatio1x1 },
  { name: 'WxRes480', zh: '480P', id: 'wx-480p', category: '万象拓影', sub: '其他', solid: true, C: WxRes480 },
  { name: 'WxRes720', zh: '720P', id: 'wx-720p', category: '万象拓影', sub: '其他', solid: true, C: WxRes720 },
  { name: 'WxRes1080', zh: '1080P', id: 'wx-1080p', category: '万象拓影', sub: '其他', solid: true, C: WxRes1080 },
  { name: 'WxRes2K', zh: '2K', id: 'wx-2k', category: '万象拓影', sub: '其他', solid: true, C: WxRes2K },
  { name: 'WxRes4K', zh: '4K', id: 'wx-4k', category: '万象拓影', sub: '其他', solid: true, C: WxRes4K },
  { name: 'WxScript', zh: '脚本', id: 'wx-file-text', category: '万象拓影', sub: '其他', solid: true, C: WxScript },
  { name: 'WxAiAssistant', zh: 'AI助手', id: 'wx-bot', category: '万象拓影', sub: '其他', solid: true, C: WxAiAssistant },
  { name: 'WxStoryboard', zh: '分镜', id: 'wx-gallery-horizontal', category: '万象拓影', sub: '其他', solid: true, C: WxStoryboard },
  { name: 'WxClip', zh: '片段', id: 'wx-square-play', category: '万象拓影', sub: '其他', solid: true, C: WxClip },
  { name: 'WxArtboard', zh: '画板', id: 'wx-panels-top-left', category: '万象拓影', sub: '其他', solid: true, C: WxArtboard },
  { name: 'WxCanvas', zh: '画布', id: 'wx-frame', category: '万象拓影', sub: '其他', solid: false, C: WxCanvas },
  { name: 'WxHistory', zh: '历史', id: 'wx-rotate-ccw-clock', category: '万象拓影', sub: '其他', solid: false, C: WxHistory },
  { name: 'WxAiModel', zh: 'AI模型', id: 'wx-brain-circuit', category: '万象拓影', sub: '其他', solid: true, C: WxAiModel },
  { name: 'WxModel', zh: '模型', id: 'wx-model', category: '万象拓影', sub: '其他', solid: false, C: WxModel },
  { name: 'WxParams', zh: '参数', id: 'wx-sliders-horizontal', category: '万象拓影', sub: '其他', solid: false, C: WxParams },
  { name: 'WxStyle', zh: '风格', id: 'wx-palette', category: '万象拓影', sub: '其他', solid: true, C: WxStyle },
  { name: 'WxTarget', zh: '目标', id: 'wx-target', category: '万象拓影', sub: '其他', solid: true, C: WxTarget },
  { name: 'WxType', zh: '类型', id: 'wx-tags', category: '万象拓影', sub: '其他', solid: true, C: WxType },
  { name: 'WxSend', zh: '发送', id: 'wx-send', category: '万象拓影', sub: '其他', solid: true, C: WxSend },
  { name: 'WxBind', zh: '绑定', id: 'wx-link', category: '万象拓影', sub: '其他', solid: false, C: WxBind },
  { name: 'WxSave', zh: '保存', id: 'wx-save', category: '万象拓影', sub: '其他', solid: true, C: WxSave },
  { name: 'WxPhone', zh: '手机', id: 'wx-smartphone', category: '万象拓影', sub: '其他', solid: true, C: WxPhone },
  { name: 'WxEmail', zh: '邮箱', id: 'wx-mail', category: '万象拓影', sub: '其他', solid: true, C: WxEmail },
  { name: 'WxPassword', zh: '密码', id: 'wx-key-round', category: '万象拓影', sub: '其他', solid: true, C: WxPassword },
  { name: 'WxEnterprise', zh: '企业', id: 'wx-building-complex', category: '万象拓影', sub: '其他', solid: true, C: WxEnterprise },
  { name: 'Activity', zh: '活动脉搏', id: 'activity', category: '通用', solid: false, C: Activity },
  { name: 'AlertTriangle', zh: '警告', id: 'triangle-alert', category: '通用', solid: true, C: AlertTriangle },
  { name: 'AlignCenter', zh: '居中对齐', id: 'text-align-center', category: '通用', solid: false, C: AlignCenter },
  { name: 'AlignLeft', zh: '左对齐', id: 'text-align-start', category: '通用', solid: false, C: AlignLeft },
  { name: 'Aperture', zh: '光圈', id: 'aperture', category: '通用', solid: true, C: Aperture },
  { name: 'Archive', zh: '归档', id: 'archive', category: '通用', solid: true, C: Archive },
  { name: 'ArrowDown', zh: '向下箭头', id: 'arrow-down', category: '通用', solid: false, C: ArrowDown },
  { name: 'ArrowLeft', zh: '向左箭头', id: 'arrow-left', category: '通用', solid: false, C: ArrowLeft },
  { name: 'ArrowRight', zh: '向右箭头', id: 'arrow-right', category: '通用', solid: false, C: ArrowRight },
  { name: 'ArrowRightLeft', zh: '切换', id: 'arrow-right-left', category: '通用', solid: false, C: ArrowRightLeft },
  { name: 'ArrowRightCircle', zh: '圆形右箭头', id: 'circle-arrow-right', category: '通用', solid: true, C: ArrowRightCircle },
  { name: 'ArrowUp', zh: '向上箭头', id: 'arrow-up', category: '通用', solid: false, C: ArrowUp },
  { name: 'ArrowUpDown', zh: '排序', id: 'arrow-up-down', category: '通用', solid: false, C: ArrowUpDown },
  { name: 'AtSign', zh: '提及 @', id: 'at-sign', category: '通用', solid: true, C: AtSign },
  { name: 'Atom', zh: '原子', id: 'atom', category: '通用', solid: true, C: Atom },
  { name: 'AudioLines', zh: '音频线', id: 'audio-lines', category: '通用', solid: false, C: AudioLines },
  { name: 'AudioWaveform', zh: '音频波形', id: 'audio-waveform', category: '通用', solid: false, C: AudioWaveform },
  { name: 'Ban', zh: '禁止', id: 'ban', category: '通用', solid: true, C: Ban },
  { name: 'BarChart3', zh: '柱状图', id: 'chart-column', category: '通用', solid: false, C: BarChart3 },
  { name: 'Bell', zh: '通知', id: 'bell', category: '通用', solid: true, C: Bell },
  { name: 'BellRing', zh: '通知响铃', id: 'bell-ring', category: '通用', solid: true, C: BellRing },
  { name: 'Bold', zh: '加粗', id: 'bold', category: '通用', solid: false, C: Bold },
  { name: 'Bookmark', zh: '书签', id: 'bookmark', category: '通用', solid: true, C: Bookmark },
  { name: 'Bot', zh: '机器人', id: 'bot', category: '通用', solid: true, C: Bot },
  { name: 'BoxSelect', zh: '框选', id: 'square-dashed', category: '通用', solid: false, C: BoxSelect },
  { name: 'Boxes', zh: '模块组', id: 'boxes', category: '通用', solid: true, C: Boxes },
  { name: 'Brain', zh: '大脑', id: 'brain', category: '通用', solid: true, C: Brain },
  { name: 'BrainCircuit', zh: 'AI 大脑', id: 'brain-circuit', category: '通用', solid: true, C: BrainCircuit },
  { name: 'Brush', zh: '画笔', id: 'brush', category: '通用', solid: true, C: Brush },
  { name: 'Building2', zh: '企业', id: 'building-complex', category: '通用', solid: true, C: Building2 },
  { name: 'Cable', zh: '连线', id: 'cable', category: '通用', solid: true, C: Cable },
  { name: 'CalendarDays', zh: '日历', id: 'calendar-days', category: '通用', solid: true, C: CalendarDays },
  { name: 'Camera', zh: '相机', id: 'camera', category: '通用', solid: true, C: Camera },
  { name: 'Captions', zh: '字幕 CC', id: 'captions', category: '通用', solid: true, C: Captions },
  { name: 'Check', zh: '勾选', id: 'check', category: '通用', solid: false, C: Check },
  { name: 'CheckCircle2', zh: '成功', id: 'circle-check', category: '通用', solid: true, C: CheckCircle2 },
  { name: 'ChevronDown', zh: '向下', id: 'chevron-down', category: '通用', solid: false, C: ChevronDown },
  { name: 'ChevronLeft', zh: '向左', id: 'chevron-left', category: '通用', solid: false, C: ChevronLeft },
  { name: 'ChevronRight', zh: '向右', id: 'chevron-right', category: '通用', solid: false, C: ChevronRight },
  { name: 'ChevronUp', zh: '向上', id: 'chevron-up', category: '通用', solid: false, C: ChevronUp },
  { name: 'ChevronsLeft', zh: '双左', id: 'chevrons-left', category: '通用', solid: false, C: ChevronsLeft },
  { name: 'ChevronsRight', zh: '双右', id: 'chevrons-right', category: '通用', solid: false, C: ChevronsRight },
  { name: 'CircleAlert', zh: '提示', id: 'circle-alert', category: '通用', solid: true, C: CircleAlert },
  { name: 'CircleDashed', zh: '虚线圆', id: 'circle-dashed', category: '通用', solid: false, C: CircleDashed },
  { name: 'Clapperboard', zh: '场记板', id: 'clapperboard', category: '通用', solid: true, C: Clapperboard },
  { name: 'Clock', zh: '时钟', id: 'clock', category: '通用', solid: true, C: Clock },
  { name: 'Cloud', zh: '云', id: 'cloud', category: '通用', solid: true, C: Cloud },
  { name: 'CloudDownload', zh: '云下载', id: 'cloud-download', category: '通用', solid: false, C: CloudDownload },
  { name: 'CloudUpload', zh: '云上传', id: 'cloud-upload', category: '通用', solid: false, C: CloudUpload },
  { name: 'Code', zh: '代码', id: 'code', category: '通用', solid: false, C: Code },
  { name: 'Coins', zh: '积分', id: 'coins', category: '通用', solid: true, C: Coins },
  { name: 'Compass', zh: '探索', id: 'compass', category: '通用', solid: true, C: Compass },
  { name: 'Contact', zh: '联系人', id: 'contact', category: '通用', solid: true, C: Contact },
  { name: 'Copy', zh: '复制', id: 'copy', category: '通用', solid: true, C: Copy },
  { name: 'CornerDownLeft', zh: '回车', id: 'corner-down-left', category: '通用', solid: false, C: CornerDownLeft },
  { name: 'Cpu', zh: '算力芯片', id: 'cpu', category: '通用', solid: true, C: Cpu },
  { name: 'CreditCard', zh: '银行卡', id: 'credit-card', category: '通用', solid: true, C: CreditCard },
  { name: 'Crop', zh: '裁剪', id: 'crop', category: '通用', solid: false, C: Crop },
  { name: 'Crown', zh: '会员', id: 'crown', category: '通用', solid: true, C: Crown },
  { name: 'Database', zh: '数据库', id: 'database', category: '通用', solid: true, C: Database },
  { name: 'Download', zh: '下载', id: 'download', category: '通用', solid: false, C: Download },
  { name: 'Eraser', zh: '橡皮擦', id: 'eraser', category: '通用', solid: false, C: Eraser },
  { name: 'ExternalLink', zh: '外部链接', id: 'external-link', category: '通用', solid: false, C: ExternalLink },
  { name: 'Eye', zh: '显示', id: 'eye', category: '通用', solid: true, C: Eye },
  { name: 'EyeOff', zh: '隐藏', id: 'eye-off', category: '通用', solid: false, C: EyeOff },
  { name: 'FastForward', zh: '快进', id: 'fast-forward', category: '通用', solid: true, C: FastForward },
  { name: 'File', zh: '文件', id: 'file', category: '通用', solid: true, C: File },
  { name: 'FileAudio', zh: '音频文件', id: 'file-headphone', category: '通用', solid: false, C: FileAudio },
  { name: 'FileCode', zh: '代码文件', id: 'file-code', category: '通用', solid: true, C: FileCode },
  { name: 'FileImage', zh: '图片文件', id: 'file-image', category: '通用', solid: true, C: FileImage },
  { name: 'FileText', zh: '文档', id: 'file-text', category: '通用', solid: true, C: FileText },
  { name: 'FileVideo', zh: '视频文件', id: 'file-play', category: '通用', solid: true, C: FileVideo },
  { name: 'Files', zh: '多文件', id: 'files', category: '通用', solid: true, C: Files },
  { name: 'Film', zh: '胶片', id: 'film', category: '通用', solid: true, C: Film },
  { name: 'Fingerprint', zh: '指纹', id: 'fingerprint-pattern', category: '通用', solid: false, C: Fingerprint },
  { name: 'Focus', zh: '对焦', id: 'focus', category: '通用', solid: false, C: Focus },
  { name: 'Folder', zh: '文件夹', id: 'folder', category: '通用', solid: true, C: Folder },
  { name: 'FolderOpen', zh: '打开文件夹', id: 'folder-open', category: '通用', solid: false, C: FolderOpen },
  { name: 'FolderPlus', zh: '新建文件夹', id: 'folder-plus', category: '通用', solid: true, C: FolderPlus },
  { name: 'FolderTree', zh: '目录树', id: 'folder-tree', category: '通用', solid: true, C: FolderTree },
  { name: 'Frame', zh: '画框', id: 'frame', category: '通用', solid: false, C: Frame },
  { name: 'Gauge', zh: '仪表', id: 'gauge', category: '通用', solid: true, C: Gauge },
  { name: 'Gem', zh: '钻石', id: 'gem', category: '通用', solid: true, C: Gem },
  { name: 'Gift', zh: '礼物', id: 'gift', category: '通用', solid: true, C: Gift },
  { name: 'GitBranch', zh: '分支', id: 'git-branch', category: '通用', solid: false, C: GitBranch },
  { name: 'GitMerge', zh: '合并', id: 'git-merge', category: '通用', solid: false, C: GitMerge },
  { name: 'Globe', zh: '全球', id: 'globe', category: '通用', solid: true, C: Globe },
  { name: 'Grid3x3', zh: '网格', id: 'grid-3x3', category: '通用', solid: true, C: Grid3x3 },
  { name: 'Group', zh: '编组', id: 'group', category: '通用', solid: false, C: Group },
  { name: 'Hand', zh: '抓手', id: 'hand', category: '通用', solid: false, C: Hand },
  { name: 'HardDrive', zh: '硬盘存储', id: 'hard-drive', category: '通用', solid: true, C: HardDrive },
  { name: 'Headphones', zh: '耳机', id: 'headphones', category: '通用', solid: false, C: Headphones },
  { name: 'Heart', zh: '喜欢', id: 'heart', category: '通用', solid: true, C: Heart },
  { name: 'HelpCircle', zh: '帮助', id: 'circle-question-mark', category: '通用', solid: true, C: HelpCircle },
  { name: 'History', zh: '历史记录', id: 'rotate-ccw-clock', category: '通用', solid: false, C: History },
  { name: 'Home', zh: '首页', id: 'house', category: '通用', solid: true, C: Home },
  { name: 'Hourglass', zh: '沙漏', id: 'hourglass', category: '通用', solid: false, C: Hourglass },
  { name: 'Image', zh: '图片', id: 'image', category: '通用', solid: true, C: Image },
  { name: 'Images', zh: '图集', id: 'images', category: '通用', solid: true, C: Images },
  { name: 'Inbox', zh: '收件箱', id: 'inbox', category: '通用', solid: true, C: Inbox },
  { name: 'Info', zh: '信息', id: 'info', category: '通用', solid: true, C: Info },
  { name: 'Italic', zh: '斜体', id: 'italic', category: '通用', solid: false, C: Italic },
  { name: 'Key', zh: '密钥', id: 'key', category: '通用', solid: true, C: Key },
  { name: 'Languages', zh: '多语言', id: 'languages', category: '通用', solid: false, C: Languages },
  { name: 'Laptop', zh: '笔记本', id: 'laptop', category: '通用', solid: true, C: Laptop },
  { name: 'Layers', zh: '图层', id: 'layers', category: '通用', solid: true, C: Layers },
  { name: 'LayoutDashboard', zh: '仪表盘', id: 'layout-dashboard', category: '通用', solid: true, C: LayoutDashboard },
  { name: 'LayoutGrid', zh: '宫格布局', id: 'layout-grid', category: '通用', solid: true, C: LayoutGrid },
  { name: 'LayoutList', zh: '列表布局', id: 'layout-list', category: '通用', solid: true, C: LayoutList },
  { name: 'Lightbulb', zh: '灵感', id: 'lightbulb', category: '通用', solid: true, C: Lightbulb },
  { name: 'GraduationCap', zh: '学院', id: 'graduation-cap', category: '通用', solid: true, C: GraduationCap },
  { name: 'Flame', zh: '爆款', id: 'flame', category: '通用', solid: true, C: Flame },
  { name: 'LineChart', zh: '折线图', id: 'chart-line', category: '通用', solid: false, C: LineChart },
  { name: 'Link', zh: '链接', id: 'link', category: '通用', solid: false, C: Link },
  { name: 'Unlink', zh: '解除链接', id: 'unlink', category: '通用', solid: false, C: Unlink },
  { name: 'ListFilter', zh: '筛选', id: 'list-filter', category: '通用', solid: false, C: ListFilter },
  { name: 'ListVideo', zh: '视频列表', id: 'list-video', category: '通用', solid: true, C: ListVideo },
  { name: 'Loader2', zh: '加载中', id: 'loader-circle', category: '通用', solid: false, C: Loader2 },
  { name: 'Lock', zh: '锁定', id: 'lock', category: '通用', solid: true, C: Lock },
  { name: 'LogIn', zh: '登录', id: 'log-in', category: '通用', solid: false, C: LogIn },
  { name: 'LogOut', zh: '退出', id: 'log-out', category: '通用', solid: false, C: LogOut },
  { name: 'Mail', zh: '邮件', id: 'mail', category: '通用', solid: true, C: Mail },
  { name: 'Maximize', zh: '全屏', id: 'maximize', category: '通用', solid: false, C: Maximize },
  { name: 'Maximize2', zh: '放大窗口', id: 'maximize-2', category: '通用', solid: false, C: Maximize2 },
  { name: 'Megaphone', zh: '公告', id: 'megaphone', category: '通用', solid: true, C: Megaphone },
  { name: 'Menu', zh: '菜单', id: 'menu', category: '通用', solid: false, C: Menu },
  { name: 'MessageCircle', zh: '聊天', id: 'message-circle', category: '通用', solid: true, C: MessageCircle },
  { name: 'MessageSquare', zh: '消息', id: 'message-square', category: '通用', solid: true, C: MessageSquare },
  { name: 'MessagesSquare', zh: '会话', id: 'messages-square', category: '通用', solid: true, C: MessagesSquare },
  { name: 'Mic', zh: '麦克风', id: 'mic', category: '通用', solid: true, C: Mic },
  { name: 'MicOff', zh: '静音麦克风', id: 'mic-off', category: '通用', solid: false, C: MicOff },
  { name: 'Minimize2', zh: '缩小窗口', id: 'minimize-2', category: '通用', solid: false, C: Minimize2 },
  { name: 'Minus', zh: '减', id: 'minus', category: '通用', solid: false, C: Minus },
  { name: 'Monitor', zh: '显示器', id: 'monitor', category: '通用', solid: true, C: Monitor },
  { name: 'MonitorPlay', zh: '屏幕播放', id: 'monitor-play', category: '通用', solid: true, C: MonitorPlay },
  { name: 'Moon', zh: '深色', id: 'moon', category: '通用', solid: true, C: Moon },
  { name: 'MoreHorizontal', zh: '更多', id: 'ellipsis', category: '通用', solid: false, C: MoreHorizontal },
  { name: 'MoreVertical', zh: '更多竖向', id: 'ellipsis-vertical', category: '通用', solid: false, C: MoreVertical },
  { name: 'MousePointer2', zh: '指针', id: 'mouse-pointer-2', category: '通用', solid: true, C: MousePointer2 },
  { name: 'MousePointerClick', zh: '点击', id: 'mouse-pointer-click', category: '通用', solid: true, C: MousePointerClick },
  { name: 'Move', zh: '移动', id: 'move', category: '通用', solid: false, C: Move },
  { name: 'Music', zh: '音乐', id: 'music', category: '通用', solid: false, C: Music },
  { name: 'Music2', zh: '音符', id: 'music-2', category: '通用', solid: true, C: Music2 },
  { name: 'Network', zh: '网络', id: 'network', category: '通用', solid: false, C: Network },
  { name: 'Orbit', zh: '轨道', id: 'orbit', category: '通用', solid: false, C: Orbit },
  { name: 'Package', zh: '包裹', id: 'package', category: '通用', solid: true, C: Package },
  { name: 'Palette', zh: '调色板', id: 'palette', category: '通用', solid: true, C: Palette },
  { name: 'PanelLeft', zh: '侧边栏', id: 'panel-left', category: '通用', solid: true, C: PanelLeft },
  { name: 'Paperclip', zh: '附件', id: 'paperclip', category: '通用', solid: false, C: Paperclip },
  { name: 'Pause', zh: '暂停', id: 'pause', category: '通用', solid: true, C: Pause },
  { name: 'PenTool', zh: '钢笔', id: 'pen-tool', category: '通用', solid: true, C: PenTool },
  { name: 'Pencil', zh: '编辑', id: 'pencil', category: '通用', solid: true, C: Pencil },
  { name: 'PencilLine', zh: '书写', id: 'pencil-line', category: '通用', solid: true, C: PencilLine },
  { name: 'Phone', zh: '电话', id: 'phone', category: '通用', solid: true, C: Phone },
  { name: 'PieChart', zh: '饼图', id: 'chart-pie', category: '通用', solid: true, C: PieChart },
  { name: 'Pin', zh: '置顶', id: 'pin', category: '通用', solid: true, C: Pin },
  { name: 'Pipette', zh: '取色器', id: 'pipette', category: '通用', solid: true, C: Pipette },
  { name: 'Play', zh: '播放', id: 'play', category: '通用', solid: true, C: Play },
  { name: 'Plug', zh: '插件', id: 'plug', category: '通用', solid: true, C: Plug },
  { name: 'Plus', zh: '添加', id: 'plus', category: '通用', solid: false, C: Plus },
  { name: 'Power', zh: '电源', id: 'power', category: '通用', solid: false, C: Power },
  { name: 'Projector', zh: '投影', id: 'projector', category: '通用', solid: false, C: Projector },
  { name: 'Radio', zh: '广播', id: 'radio', category: '通用', solid: false, C: Radio },
  { name: 'Receipt', zh: '账单', id: 'receipt', category: '通用', solid: true, C: Receipt },
  { name: 'RectangleHorizontal', zh: '横屏', id: 'rectangle-horizontal', category: '通用', solid: true, C: RectangleHorizontal },
  { name: 'RectangleVertical', zh: '竖屏', id: 'rectangle-vertical', category: '通用', solid: true, C: RectangleVertical },
  { name: 'Redo2', zh: '重做', id: 'redo-2', category: '通用', solid: false, C: Redo2 },
  { name: 'RefreshCw', zh: '刷新', id: 'refresh-cw', category: '通用', solid: false, C: RefreshCw },
  { name: 'Repeat', zh: '循环', id: 'repeat', category: '通用', solid: false, C: Repeat },
  { name: 'Rewind', zh: '快退', id: 'rewind', category: '通用', solid: true, C: Rewind },
  { name: 'RotateCcw', zh: '重置', id: 'rotate-ccw', category: '通用', solid: false, C: RotateCcw },
  { name: 'Ruler', zh: '标尺', id: 'ruler', category: '通用', solid: true, C: Ruler },
  { name: 'Save', zh: '保存', id: 'save', category: '通用', solid: true, C: Save },
  { name: 'ScanFace', zh: '人脸识别', id: 'scan-face', category: '通用', solid: false, C: ScanFace },
  { name: 'Scissors', zh: '剪辑', id: 'scissors', category: '通用', solid: false, C: Scissors },
  { name: 'Search', zh: '搜索', id: 'search', category: '通用', solid: true, C: Search },
  { name: 'Send', zh: '发送', id: 'send', category: '通用', solid: true, C: Send },
  { name: 'Server', zh: '服务器', id: 'server', category: '通用', solid: true, C: Server },
  { name: 'Settings', zh: '设置', id: 'settings', category: '通用', solid: true, C: Settings },
  { name: 'Shapes', zh: '形状', id: 'shapes', category: '通用', solid: true, C: Shapes },
  { name: 'Share2', zh: '分享', id: 'share-2', category: '通用', solid: false, C: Share2 },
  { name: 'Shield', zh: '安全', id: 'shield', category: '通用', solid: true, C: Shield },
  { name: 'ShieldCheck', zh: '安全认证', id: 'shield-check', category: '通用', solid: true, C: ShieldCheck },
  { name: 'ShoppingCart', zh: '购物车', id: 'shopping-cart', category: '通用', solid: true, C: ShoppingCart },
  { name: 'Shuffle', zh: '随机', id: 'shuffle', category: '通用', solid: false, C: Shuffle },
  { name: 'SkipBack', zh: '上一个', id: 'skip-back', category: '通用', solid: true, C: SkipBack },
  { name: 'SkipForward', zh: '下一个', id: 'skip-forward', category: '通用', solid: true, C: SkipForward },
  { name: 'SlidersHorizontal', zh: '调节', id: 'sliders-horizontal', category: '通用', solid: false, C: SlidersHorizontal },
  { name: 'Smartphone', zh: '手机', id: 'smartphone', category: '通用', solid: true, C: Smartphone },
  { name: 'Sparkle', zh: '闪光', id: 'sparkle', category: '通用', solid: true, C: Sparkle },
  { name: 'Sparkles', zh: 'AI 生成', id: 'sparkles', category: '通用', solid: true, C: Sparkles },
  { name: 'Spline', zh: '曲线', id: 'spline', category: '通用', solid: false, C: Spline },
  { name: 'Square', zh: '方形', id: 'square', category: '通用', solid: true, C: Square },
  { name: 'SquarePlay', zh: '播放框', id: 'square-play', category: '通用', solid: true, C: SquarePlay },
  { name: 'Star', zh: '收藏', id: 'star', category: '通用', solid: true, C: Star },
  { name: 'Subtitles', zh: '字幕', id: 'captions', category: '通用', solid: true, C: Subtitles },
  { name: 'Sun', zh: '浅色', id: 'sun', category: '通用', solid: true, C: Sun },
  { name: 'Table2', zh: '表格', id: 'table-2', category: '通用', solid: true, C: Table2 },
  { name: 'Tablet', zh: '平板', id: 'tablet', category: '通用', solid: true, C: Tablet },
  { name: 'Tag', zh: '标签', id: 'tag', category: '通用', solid: true, C: Tag },
  { name: 'TextCursorInput', zh: '输入框', id: 'text-cursor-input', category: '通用', solid: false, C: TextCursorInput },
  { name: 'Timer', zh: '计时器', id: 'timer', category: '通用', solid: true, C: Timer },
  { name: 'Trash2', zh: '删除', id: 'trash', category: '通用', solid: false, C: Trash2 },
  { name: 'TrendingDown', zh: '下降趋势', id: 'trending-down', category: '通用', solid: false, C: TrendingDown },
  { name: 'TrendingUp', zh: '上升趋势', id: 'trending-up', category: '通用', solid: false, C: TrendingUp },
  { name: 'TriangleAlert', zh: '三角警告', id: 'triangle-alert', category: '通用', solid: true, C: TriangleAlert },
  { name: 'Tv', zh: '电视', id: 'tv', category: '通用', solid: true, C: Tv },
  { name: 'Type', zh: '文字', id: 'type', category: '通用', solid: false, C: Type },
  { name: 'Underline', zh: '下划线', id: 'underline', category: '通用', solid: false, C: Underline },
  { name: 'Undo2', zh: '撤销', id: 'undo-2', category: '通用', solid: false, C: Undo2 },
  { name: 'Ungroup', zh: '取消编组', id: 'ungroup', category: '通用', solid: true, C: Ungroup },
  { name: 'Unlock', zh: '解锁', id: 'lock-open', category: '通用', solid: true, C: Unlock },
  { name: 'Upload', zh: '上传', id: 'upload', category: '通用', solid: false, C: Upload },
  { name: 'User', zh: '用户', id: 'user', category: '通用', solid: true, C: User },
  { name: 'UserCheck', zh: '已认证用户', id: 'user-check', category: '通用', solid: true, C: UserCheck },
  { name: 'UserCog', zh: '用户管理', id: 'user-cog', category: '通用', solid: true, C: UserCog },
  { name: 'UserPlus', zh: '添加用户', id: 'user-plus', category: '通用', solid: true, C: UserPlus },
  { name: 'Users', zh: '团队', id: 'users', category: '通用', solid: true, C: Users },
  { name: 'Video', zh: '视频', id: 'video', category: '通用', solid: true, C: Video },
  { name: 'VideoOff', zh: '关闭视频', id: 'video-off', category: '通用', solid: false, C: VideoOff },
  { name: 'Volume2', zh: '音量', id: 'volume-2', category: '通用', solid: true, C: Volume2 },
  { name: 'VolumeX', zh: '静音', id: 'volume-x', category: '通用', solid: true, C: VolumeX },
  { name: 'Wallet', zh: '钱包', id: 'wallet', category: '通用', solid: true, C: Wallet },
  { name: 'Wand2', zh: '魔法棒', id: 'wand-sparkles', category: '通用', solid: false, C: Wand2 },
  { name: 'WandSparkles', zh: '智能魔法', id: 'wand-sparkles', category: '通用', solid: true, C: WandSparkles },
  { name: 'Workflow', zh: '工作流', id: 'workflow', category: '通用', solid: true, C: Workflow },
  { name: 'X', zh: '关闭', id: 'x', category: '通用', solid: false, C: X },
  { name: 'XCircle', zh: '错误', id: 'circle-x', category: '通用', solid: true, C: XCircle },
  { name: 'Zap', zh: '闪电', id: 'zap', category: '通用', solid: true, C: Zap },
  { name: 'ZoomIn', zh: '放大', id: 'zoom-in', category: '通用', solid: true, C: ZoomIn },
  { name: 'ZoomOut', zh: '缩小', id: 'zoom-out', category: '通用', solid: true, C: ZoomOut },
  { name: 'ScrollText', zh: '脚本', id: 'scroll-text', category: '通用', solid: false, C: ScrollText },
  { name: 'CopyPlus', zh: '创建副本', id: 'copy-plus', category: '通用', solid: false, C: CopyPlus },
  { name: 'ClipboardPaste', zh: '粘贴', id: 'clipboard-paste', category: '通用', solid: false, C: ClipboardPaste },
  { name: 'FolderInput', zh: '移动至文件夹', id: 'folder-input', category: '通用', solid: false, C: FolderInput },
  { name: 'MapIcon', zh: '小地图', id: 'map', category: '通用', solid: false, C: MapIcon },
]
