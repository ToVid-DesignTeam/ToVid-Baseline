import type { CSSProperties, ReactNode } from 'react'

/**
 * 转场卡片示意图（纯代码绘制，颜色只取设计令牌）：静止时为转场中间帧，一眼可辨效果；
 * 悬停卡片（父级 .group）时循环播放对应动画（关键帧见 src/index.css「转场卡片」段，类名 .tra-*）。
 * 画面 A = 冷灰镜头，画面 B = 品牌色镜头。
 */
const A = 'linear-gradient(120deg, var(--surface-3), var(--fg-3) 60%, var(--fg))'
const B = 'linear-gradient(135deg, var(--accent), var(--blue))'
const fill: CSSProperties = { position: 'absolute', inset: 0 }
const L = ({ c = '', s }: { c?: string; s: CSSProperties }) => <span aria-hidden className={`tra ${c}`} style={{ ...fill, ...s }} />

const ART: Record<string, () => ReactNode> = {
  叠化: () => (<><L s={{ background: A }} /><L c="tra-dissolve" s={{ background: B, opacity: 0.5 }} /></>),
  淡入淡出: () => (<><L s={{ background: A }} /><L c="tra-swap" s={{ background: B, opacity: 0 }} /><L c="tra-fade" s={{ background: 'linear-gradient(90deg, transparent, black 50%, transparent)' }} /></>),
  左右滑动: () => (<><L s={{ background: 'var(--warning)' }} /><L c="tra-slide-x" s={{ background: 'var(--accent)', right: '50%' }} /></>),
  上下滑动: () => (<><L s={{ background: 'var(--pink)' }} /><L c="tra-slide-y" s={{ background: 'var(--blue)', bottom: '50%' }} /></>),
  闪黑: () => (<><L s={{ background: 'linear-gradient(90deg, var(--fg-3), var(--fg) 30%, black 47%, black 53%, var(--fg) 70%, var(--fg-3))' }} /><L c="tra-flash" s={{ background: 'black', opacity: 0 }} /></>),
  擦除: () => (<><L s={{ background: A }} /><L c="tra-wipe" s={{ background: B, clipPath: 'polygon(60% 0, 100% 0, 100% 100%, 30% 100%)' }} /></>),
  推拉: () => (<><L s={{ background: A }} /><L c="tra-push" s={{ background: B, inset: '28%', borderRadius: 4, boxShadow: 'var(--shadow-2)' }} /></>),
  缩放: () => <L c="tra-zoom" s={{ background: 'radial-gradient(circle, var(--fg) 0%, var(--fg-2) 25%, var(--surface-3) 70%)' }} />,
  旋转: () => <L c="tra-rotate" s={{ inset: '-30%', background: 'conic-gradient(var(--warning), var(--pink), var(--accent), var(--blue), var(--success), var(--warning))', filter: 'blur(10px)' }} />,
  翻页: () => (<><L s={{ background: 'linear-gradient(135deg, var(--surface-3), var(--bg))' }} /><L c="tra-page" s={{ background: 'linear-gradient(135deg, var(--fg), var(--fg-3))', clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} /></>),
  模糊: () => (<><L s={{ background: 'var(--surface-3)' }} /><span aria-hidden className="tra tra-blur" style={{ ...fill, filter: 'blur(6px)' }}><L s={{ background: 'var(--accent)', inset: '15% 45% 40% 10%', borderRadius: '50%' }} /><L s={{ background: 'var(--blue)', inset: '45% 10% 10% 40%', borderRadius: '50%' }} /></span></>),
  遮挡: () => (<><L s={{ background: B }} /><L c="tra-mask" s={{ background: 'var(--bg)', right: '45%', borderRadius: '0 50% 50% 0' }} /></>),
  甩镜: () => (<><L s={{ background: 'var(--surface-3)' }} /><span aria-hidden className="tra tra-whip" style={{ ...fill, filter: 'blur(1.5px)' }}>{Array.from({ length: 12 }, (_, i) => <span key={i} style={{ position: 'absolute', top: `${i * 8 + 3}%`, left: `${(i * 37) % 40 - 10}%`, width: `${60 + ((i * 23) % 40)}%`, height: 3 + (i % 3) * 2, borderRadius: 4, background: i % 3 ? 'var(--fg-2)' : 'var(--accent)', opacity: 0.6 + (i % 4) * 0.1 }} />)}</span></>),
  故障: () => (<><L s={{ background: 'var(--bg)' }} /><L c="tra-glitch" s={{ background: 'repeating-linear-gradient(90deg, var(--danger) 0 6%, var(--bg) 6% 10%, var(--blue) 10% 15%, var(--bg) 15% 20%)' }} /></>),
}

export function TransitionArt({ type }: { type: string }) {
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden">
      {(ART[type] ?? ART['叠化'])()}
      {/* 底部压暗，保证名称可读 */}
      <span className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" />
    </span>
  )
}
