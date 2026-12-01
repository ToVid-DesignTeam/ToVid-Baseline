import { WxModel } from '@/aurora-kit'

/**
 * 只读的当前模型标签（万象画布图片 / 数字人节点、百宝箱 AI 生图共用）：
 * 样式同万象画布模型选择按钮（chip sm），无下拉与点击交互，仅查看。
 */
export default function BaseModelLabel({ name }: { name: string }) {
  return (
    <span title={`当前模型：${name}`} aria-label={`当前模型：${name}`} className="flex h-7 max-w-[180px] shrink-0 items-center gap-1.5 px-2 text-[12px] font-medium whitespace-nowrap text-fg-2">
      <WxModel size={16} className="shrink-0 scale-[0.875] text-fg-3" />
      <span className="truncate">{name}</span>
    </span>
  )
}
