import { TagIcon } from '@/aurora-kit'

/** 标签管理：个人中心栏目（入口已就位，管理功能待补充） */
export default function TagsSection() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg bg-surface py-20 text-fg-3 shadow-[var(--shadow-card)]">
      <TagIcon size={28} />
      <div className="text-[13px]">标签管理功能即将上线</div>
    </div>
  )
}
