import type { ReactNode } from 'react'
import { Settings, TagIcon, remind } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { setProfileSection } from '@/app/user'

/** AI 打标签前置条件说明：只从已有标签中匹配，不会新建标签 */
export const AI_NEEDS_TAGS = 'AI 打标签会从你已有的标签中自动匹配，不会自己新建标签，需要先创建标签'

/** 前往个人中心 · 标签管理；confirmLeave：在新建 / 上传表单中打开时，离开前确认（表单未保存的内容不会保留） */
function useGoTagManage(confirmLeave = false) {
  return async () => {
    if (confirmLeave && !(await remind({ title: '前往标签管理？', desc: '离开后当前表单中未保存的内容将不会保留。', confirm: '前往', cancel: '留在此页' }))) return
    setProfileSection('tags')
    navigate('profile')
  }
}

/** 「管理标签」入口（添加标签 / 筛选标签处通用）：进入个人中心 · 标签管理 */
export default function ManageTagsLink({ confirmLeave = false }: { confirmLeave?: boolean }) {
  const go = useGoTagManage(confirmLeave)
  return (
    <button
      type="button"
      onClick={go}
      title="前往标签管理"
      className="flex h-8 shrink-0 items-center gap-1 rounded-sm px-2 text-[12px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-accent"
    >
      <Settings size={16} />
      管理标签
    </button>
  )
}

/**
 * 暂无标签空状态（当前空间可用标签全部被删除时，替换筛选 / 添加标签的标签列表区）：
 * 「暂无标签，去创建」——「去创建」跳转标签管理；ai 为真时附带 AI 打标签前置条件说明。
 */
export function NoTagsState({ ai = false, confirmLeave = false, className = '' }: { ai?: boolean; confirmLeave?: boolean; className?: string }) {
  const go = useGoTagManage(confirmLeave)
  return (
    <div className={`flex flex-col items-center justify-center gap-2 px-6 py-10 text-center ${className}`}>
      <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-fg-3">
        <TagIcon size={24} />
      </span>
      <p className="text-[13px] text-fg-2">
        暂无标签，
        <button type="button" onClick={go} className="font-medium text-accent hover:underline">
          去创建
        </button>
      </p>
      {ai && <p className="max-w-80 text-[12px] leading-relaxed text-fg-3">{AI_NEEDS_TAGS}</p>}
    </div>
  )
}

/** AI 打标签按钮的禁用说明：没有可用标签时，悬停按钮显示 AI_NEEDS_TAGS 提示 */
export function AiNeedsTagsTip({ on, children }: { on: boolean; children: ReactNode }) {
  if (!on) return <>{children}</>
  return (
    <span className="group/ai relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full right-0 z-30 mt-1.5 w-64 translate-y-1 rounded-xs bg-surface-3 px-2.5 py-1.5 text-left text-[12px] leading-relaxed font-normal text-fg opacity-0 shadow-[var(--shadow-md)] transition-[opacity,translate] duration-150 group-hover/ai:translate-y-0 group-hover/ai:opacity-100"
      >
        {AI_NEEDS_TAGS}
      </span>
    </span>
  )
}
