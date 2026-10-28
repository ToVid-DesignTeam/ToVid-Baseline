import type { ReactNode } from 'react'

/**
 * 微动效矢量图标：24 视图框线性图标，鼠标移入所在按钮 ([data-glow]:hover) 时循环播放，
 * 移出后 animation 置空，所有元素回到默认姿态。
 */
export const animCss = `
[data-glow] .ai * { transform-box: fill-box; transform-origin: center; }
[data-glow]:hover .ai-float   { animation: ai-float 1.6s ease-in-out infinite; }
[data-glow]:hover .ai-float2  { animation: ai-float 1.6s ease-in-out .15s infinite; }
[data-glow]:hover .ai-l       { animation: ai-l 1.2s ease-in-out infinite; }
[data-glow]:hover .ai-r       { animation: ai-r 1.2s ease-in-out infinite; }
[data-glow]:hover .ai-blink   { animation: ai-blink 1s steps(1) infinite; }
[data-glow]:hover .ai-march   { animation: ai-march 1s linear infinite; }
[data-glow]:hover .ai-draw    { animation: ai-draw 2s ease-in-out infinite; }
[data-glow]:hover .ai-nib     { animation: ai-nib 2s ease-in-out infinite; }
[data-glow]:hover .ai-spin    { animation: ai-spin 3s linear infinite; }
[data-glow]:hover .ai-wobble  { animation: ai-wobble 1.8s ease-in-out infinite; }
[data-glow]:hover .ai-pulse   { animation: ai-pulse 1.4s ease-in-out infinite; }
[data-glow]:hover .ai-twinkle { animation: ai-twinkle 1.4s ease-in-out infinite; }
[data-glow]:hover .ai-twinkle2{ animation: ai-twinkle 1.4s ease-in-out .7s infinite; }
[data-glow]:hover .ai-scroll  { animation: ai-scroll 1.8s ease-in-out infinite; }
[data-glow]:hover .ai-flip    { animation: ai-flip 2.4s ease-in-out infinite; }
[data-glow]:hover .ai-bar1    { animation: ai-bar 1.4s ease-in-out infinite; }
[data-glow]:hover .ai-bar2    { animation: ai-bar 1.4s ease-in-out .2s infinite; }
[data-glow]:hover .ai-bar3    { animation: ai-bar 1.4s ease-in-out .4s infinite; }
[data-glow]:hover .ai-scale   { animation: ai-scale 1.6s ease-in-out infinite; }
.ai .ai-bar1, .ai .ai-bar2, .ai .ai-bar3 { transform-origin: bottom; }
@keyframes ai-float   { 50% { transform: translateY(-2.5px); } }
@keyframes ai-l       { 50% { transform: translateX(-1.5px); } }
@keyframes ai-r       { 50% { transform: translateX(1.5px); } }
@keyframes ai-blink   { 50% { opacity: 0; } }
@keyframes ai-march   { to { stroke-dashoffset: -8; } }
@keyframes ai-draw    { 0% { stroke-dashoffset: 24; } 60%, 100% { stroke-dashoffset: 0; } }
@keyframes ai-nib     { 0% { transform: translate(-9px, 3px); } 15% { transform: translate(-7px, -1px); } 30% { transform: translate(-4px, 2px); } 45% { transform: translate(-1px, -1px); } 60%, 100% { transform: translate(0, 0); } }
@keyframes ai-spin    { to { transform: rotate(360deg); } }
@keyframes ai-wobble  { 25% { transform: rotate(-10deg); } 75% { transform: rotate(10deg); } }
@keyframes ai-pulse   { 50% { transform: scale(1.15) rotate(12deg); } }
@keyframes ai-twinkle { 0%, 100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes ai-scroll  { 50% { transform: translateY(-3px); } }
@keyframes ai-flip    { 50% { transform: rotate(180deg); } }
@keyframes ai-bar     { 50% { transform: scaleY(.45); } }
@keyframes ai-scale   { 50% { transform: scale(1.12); } }
`

const icons: Record<string, ReactNode> = {
  // UI 套件：三层叠片，上层浮起
  kits: (
    <>
      <path d="M3 15.5 12 20l9-4.5" />
      <path className="ai-float2" d="M3 12 12 16.5l9-4.5" />
      <path className="ai-float" d="M12 3.5 21 8l-9 4.5L3 8z" />
    </>
  ),
  // 代码模板：窗口 + 尖括号张合 + 光标闪烁
  code: (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" />
      <path d="M2.5 8h19" />
      <path className="ai-l" d="m8.5 11.5-2.5 2.5 2.5 2.5" />
      <path className="ai-r" d="m15.5 11.5 2.5 2.5-2.5 2.5" />
      <path className="ai-blink" d="M12 11.5v5" />
    </>
  ),
  // 线框图：虚线框行进
  wire: (
    <>
      <rect className="ai-march" x="3" y="3" width="18" height="18" rx="2.5" strokeDasharray="3 1" />
      <path d="M3 9h18M9 9v12" />
    </>
  ),
  // 插画：笔尖画出波浪
  illus: (
    <>
      <path className="ai-draw" d="M3 19c3-4 5 1 8-2s4-3 6-1" strokeDasharray="24" />
      <g className="ai-nib">
        <path d="m14.5 4.5 5 5L12 17l-5 .5.5-5z" />
        <path d="m13 6 5 5" />
      </g>
    </>
  ),
  // 3D 素材：立方体摇摆
  cube: (
    <g className="ai-wobble">
      <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z" />
      <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" />
    </g>
  ),
  // 字体：字母缩放 + 光标
  font: (
    <>
      <path className="ai-scale" d="m4 19 5.5-14h1L16 19M6.5 13.5h7" />
      <path className="ai-blink" d="M19.5 5v14" />
    </>
  ),
  // 图标：星形脉动 + 闪烁星点
  icon: (
    <>
      <path className="ai-pulse" d="m11 4 2 4.6 5 .5-3.8 3.3 1.1 4.9L11 14.7l-4.3 2.6 1.1-4.9L4 9.1l5-.5z" />
      <path className="ai-twinkle" d="M19.5 15v4M17.5 17h4" />
      <path className="ai-twinkle2" d="M19 3v2.5M17.75 4.25h2.5" />
    </>
  ),
  // 样机：手机屏内容滚动
  mock: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M10.5 19h3" />
      <g className="ai-scroll">
        <path d="M9 7h6M9 10h4M9 13h6" />
      </g>
    </>
  ),
  // 主题：日 / 夜半圆翻转
  theme: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path className="ai-flip" d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </>
  ),
  // 演示模板：画板柱状图起伏
  deck: (
    <>
      <rect x="2.5" y="3.5" width="19" height="13" rx="2" />
      <path d="M12 16.5v4M8.5 20.5h7" />
      <path className="ai-bar1" d="M8 13.5v-3" />
      <path className="ai-bar2" d="M12 13.5v-6" />
      <path className="ai-bar3" d="M16 13.5v-4.5" />
    </>
  ),
}

export function AnimIcon({ name, size = 24, stroke = 2, className = '' }: { name: string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={`ai overflow-visible ${className}`} aria-hidden>
      {icons[name]}
    </svg>
  )
}
