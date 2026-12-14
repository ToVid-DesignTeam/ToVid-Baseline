import { useEffect, useRef, useState } from 'react'
import { ActionBtn, Btn, Menu, MenuItem, Users } from '@/aurora-kit'
import InlineSearch from './InlineSearch'

export type CreatorOption = {
  id: string
  name: string
  avatar?: string
}

export default function CreatorFilterAction({
  members,
  value,
  onChange,
}: {
  members: CreatorOption[]
  value: string[]
  onChange: (ids: string[]) => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState<string[]>(value)

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    window.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', escape)
    }
  }, [open])

  const show = members.filter((member) => member.name.toLowerCase().includes(query.trim().toLowerCase()))
  const toggle = (id: string) => setDraft((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  const launch = () => {
    setDraft(value)
    setQuery('')
    setOpen((on) => !on)
  }
  const apply = () => {
    onChange(draft)
    setOpen(false)
  }

  return (
    <div ref={wrap} className="relative">
      <ActionBtn icon={<Users size={16} />} active={open || value.length > 0} onClick={launch}>
        创建人{value.length > 0 && <span className="num">· {value.length}</span>}
      </ActionBtn>
      {open && (
        <Menu className="right-0 w-64 !p-2">
          <InlineSearch value={query} onChange={setQuery} placeholder="搜索人员" className="!w-full" />
          <div className="scroll-hover mt-2 max-h-64 overflow-y-auto">
            {!query && <MenuItem on={draft.length === 0} onClick={() => setDraft([])}>全部人员</MenuItem>}
            {show.map((member) => (
              <MenuItem key={member.id} on={draft.includes(member.id)} onClick={() => toggle(member.id)}>
                {member.avatar ? (
                  <img src={member.avatar} alt="" className="size-5 shrink-0 rounded-full object-cover" />
                ) : (
                  <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-[10px] font-semibold text-accent">
                    {member.name.slice(0, 1)}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate">{member.name}</span>
              </MenuItem>
            ))}
            {show.length === 0 && <div className="px-3 py-6 text-center text-[12px] text-fg-3">未找到匹配人员</div>}
          </div>
          <div className="mt-2 flex items-center justify-end gap-2 border-t border-line pt-2">
            <Btn v="ghost" s="sm" onClick={() => setOpen(false)}>取消</Btn>
            <Btn s="sm" onClick={apply}>确定</Btn>
          </div>
        </Menu>
      )}
    </div>
  )
}
