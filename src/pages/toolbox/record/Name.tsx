import { useState } from 'react'
import { Btn, WxEdit } from '@/aurora-kit'
import { InlineName } from '@/pages/canvas/Cards'

/**
 * 可编辑名称：点击名称或其后的编辑图标进入行内编辑（自动全选，回车 / 失焦保存，Esc 取消）。
 * 名称为空或未变化时不触发 onRename。键盘操作通过编辑图标按钮（名称本身不重复占用 Tab 焦点）。
 */
export function EditableName({ value, onRename, className = 'text-[14px] font-semibold' }: { value: string; onRename: (v: string) => void; className?: string }) {
  const [editing, setEditing] = useState(false)
  if (editing)
    return (
      <div className="min-w-0 flex-1">
        <InlineName value={value} className={className} onDone={(v) => (setEditing(false), v && v !== value && onRename(v))} />
      </div>
    )
  return (
    <div className="group/n flex min-w-0 items-center gap-1">
      <span onClick={() => setEditing(true)} title="点击修改名称" className={`cursor-pointer truncate text-fg transition-colors duration-150 hover:text-accent ${className}`}>
        {value}
      </span>
      <Btn v="ghost" s="sm" aria-label="修改名称" title="修改名称" onClick={() => setEditing(true)} className="!size-6 shrink-0 !px-0 text-fg-3 group-hover/n:text-accent">
        <WxEdit size={14} />
      </Btn>
    </div>
  )
}
