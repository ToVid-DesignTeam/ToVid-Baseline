import { Settings, remind } from '@/aurora-kit'
import { navigate } from '@/app/router'
import { setProfileSection } from '@/app/user'

/**
 * 「管理标签」入口（添加标签 / 筛选标签处通用）：进入个人中心 · 标签管理。
 * confirmLeave：在新建 / 上传表单中打开时，离开前确认（表单未保存的内容不会保留）。
 */
export default function ManageTagsLink({ confirmLeave = false }: { confirmLeave?: boolean }) {
  const go = async () => {
    if (confirmLeave && !(await remind({ title: '前往标签管理？', desc: '离开后当前表单中未保存的内容将不会保留。', confirm: '前往', cancel: '留在此页' }))) return
    setProfileSection('tags')
    navigate('profile')
  }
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
