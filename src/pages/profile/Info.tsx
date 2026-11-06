import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, Copy, Field, LogOut, Panel, Pencil, Tag, WxEmail, WxEnterprise, WxLogoMarkDark, WxLogoMarkLight, WxPassword, WxPhone, WxProfile, cols, remind, toast, useCompact } from '@/aurora-kit'
import TierEmblem from '@/app/TierEmblem'
import { useTheme } from '@/app/theme'
import { updateUser, useUser, type User } from '@/app/user'
import { BeansCard, copyText } from './parts'

type EditKey = 'name' | 'email' | 'company'
const RULES: Record<EditKey, { check: (v: string) => string | null; placeholder: string; max: number }> = {
  name: { check: (v) => (v.length < 2 ? '用户名称至少 2 个字' : null), placeholder: '2–20 个字', max: 20 },
  email: { check: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : '请输入有效的邮箱地址'), placeholder: 'name@example.com', max: 60 },
  company: { check: () => null, placeholder: '选填，用于开具发票', max: 40 },
}

/** 个人信息：头像与会员影豆概览 + 账号资料（名称 / 邮箱 / 公司可行内修改） */
export default function InfoSection() {
  const compact = useCompact()
  const user = useUser()
  const theme = useTheme()
  const Mark = theme === 'light' ? WxLogoMarkDark : WxLogoMarkLight
  const file = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<EditKey | null>(null)

  const pickAvatar = (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('请选择图片文件')
    if (f.size > 5 << 20) return toast.error('头像图片不能超过 5 MB')
    updateUser({ avatar: URL.createObjectURL(f) })
    toast.success('头像已更新')
  }
  const logout = async () => {
    if (await remind({ title: '确认退出登录？', desc: '退出后需要重新登录才能继续创作。', confirm: '退出登录', danger: true })) toast.success('已退出登录')
  }
  const editable = (key: EditKey, label: string) => ({
    editing: editing === key,
    onEdit: () => setEditing(key),
    onCancel: () => setEditing(null),
    onSave: (v: string) => {
      updateUser({ [key]: v } as Partial<User>)
      setEditing(null)
      toast.success(`${label}已更新`)
    },
    rule: RULES[key],
  })

  return (
    <>
      <div style={cols(1, 1, compact)}>
        <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
          <button type="button" onClick={() => file.current?.click()} aria-label="更换头像" className="group relative size-28 shrink-0 overflow-hidden rounded-full bg-surface-3 outline-none focus-visible:ring-4 focus-visible:ring-accent/25">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="size-full object-cover" />
            ) : (
              <span className="grid size-full place-items-center">
                <Mark size={56} className="opacity-50" />
              </span>
            )}
            <span className="absolute inset-0 grid place-items-center bg-black/50 text-[13px] font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">更换头像</span>
          </button>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (pickAvatar(e.target.files?.[0]), (e.target.value = ''))} />
          <div className="flex max-w-full min-w-0 items-center justify-center gap-2">
            <span className="truncate text-[20px] font-bold tracking-[-0.01em] text-fg">{user.name}</span>
            <Tag tone="warning">
              <span className="flex items-center gap-0.5 leading-none">
                <TierEmblem tier={user.tier} size={16} className="-my-1" />
                {user.tier}
              </span>
            </Tag>
          </div>
          <button type="button" onClick={() => copyText(user.id, '用户 ID')} aria-label="复制用户 ID" className="group -mt-1.5 flex items-center gap-1 text-[12px] text-fg-3 transition-colors hover:text-fg-2">
            <span className="num">ID {user.id}</span>
            <span className="grid size-4 scale-75 place-items-center opacity-60 group-hover:opacity-100">
              <Copy size={16} />
            </span>
          </button>
        </div>
        <BeansCard member />
      </div>

      <Panel title="账号资料" pad={false}>
        <ul className="px-2 pb-2">
          <InfoRow icon={<WxProfile size={20} />} label="用户名称" value={user.name} {...editable('name', '用户名称')} />
          <InfoRow icon={<WxPhone size={20} />} label="手机号" value={user.phone} hint="用于登录与安全验证" action={<Btn v="outline" s="sm" onClick={() => toast.info('更换手机号需短信验证，即将开放')}>更换</Btn>} />
          <InfoRow icon={<WxEmail size={20} />} label="邮箱" value={user.email} hint="接收发票与工单回复" {...editable('email', '邮箱')} />
          <InfoRow icon={<WxPassword size={20} />} label="登录密码" value="已设置" hint="建议定期更换" action={<Btn v="outline" s="sm" onClick={() => toast.info('修改密码需身份验证，即将开放')}>修改</Btn>} />
          <InfoRow icon={<WxEnterprise size={20} />} label="公司名称" value={user.company || '未填写'} {...editable('company', '公司名称')} />
        </ul>
      </Panel>

      <Btn v="danger" s="lg" onClick={logout} className="w-full">
        <LogOut size={16} />
        退出登录
      </Btn>
    </>
  )
}

function InfoRow({ icon, label, value, hint, action, editing, onEdit, onCancel, onSave, rule }: { icon: ReactNode; label: string; value: string; hint?: string; action?: ReactNode; editing?: boolean; onEdit?: () => void; onCancel?: () => void; onSave?: (v: string) => void; rule?: (typeof RULES)[EditKey] }) {
  const [draft, setDraft] = useState(value)
  const [err, setErr] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!editing) return
    setDraft(value === '未填写' ? '' : value)
    setErr(null)
    requestAnimationFrame(() => input.current?.focus())
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const v = draft.trim()
    const e = rule?.check(v) ?? null
    if (e) return setErr(e)
    onSave?.(v)
  }

  return (
    <li className="flex items-center gap-3 rounded-md px-2 py-3 transition-colors duration-150 hover:bg-surface-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-surface-2 text-fg-2">{icon}</span>
      {editing ? (
        <form
          className="flex min-w-0 flex-1 items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
          onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        >
          <Field layout="inline" label={label} value={draft} onChange={(v) => (setDraft(v), setErr(null))} placeholder={rule?.placeholder} max={rule?.max} state={err ? 'error' : 'default'} error={err ?? undefined} inputRef={input} className="min-w-0 flex-1" />
          <Btn type="submit" s="md">
            保存
          </Btn>
          <Btn type="button" v="ghost" onClick={onCancel}>
            取消
          </Btn>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] text-fg-3">
              {label}
              {hint && <span className="text-fg-3/70"> · {hint}</span>}
            </div>
            <div className={`mt-0.5 truncate text-[14px] font-medium ${value === '未填写' ? 'text-fg-3' : 'text-fg'}`}>{value}</div>
          </div>
          {action ?? (
            <Btn v="outline" s="sm" onClick={onEdit} aria-label={`修改${label}`}>
              <Pencil size={16} className="scale-75" />
              修改
            </Btn>
          )}
        </>
      )}
    </li>
  )
}
