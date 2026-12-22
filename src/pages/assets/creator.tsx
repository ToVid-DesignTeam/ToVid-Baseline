import { useState } from 'react'
import { useSpace, useUser } from '@/app/user'
import { ME, MEMBERS, SYSTEM, type Asset } from './store'

const H = 3600_000
const pad = (n: number) => String(n).padStart(2, '0')

/** 来源动词：数字人 / AI 生图「生成」· 在线录音「录制」· 商品「新建」· 其余素材「上传」 */
export const verbOf = (a: Asset) => (a.via === 'generate' || a.root === 'human' ? '生成' : a.via === 'record' ? '录制' : a.root === 'product' ? '新建' : '上传')

/** 完整时间：YYYY-MM-DD HH:mm */
export function fullTime(t: number) {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 卡片相对时间：刚刚 / N 分钟前 / N 小时前 / N 天前（7 天内）；更早显示 MM-DD，跨年显示 YYYY-MM-DD */
export function relTime(t: number) {
  const d = Date.now() - t
  if (d < 60_000) return '刚刚'
  if (d < H) return `${Math.floor(d / 60_000)} 分钟前`
  if (d < 24 * H) return `${Math.floor(d / H)} 小时前`
  if (d < 7 * 24 * H) return `${Math.floor(d / (24 * H))} 天前`
  const x = new Date(t)
  const md = `${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
  return x.getFullYear() === new Date().getFullYear() ? md : `${x.getFullYear()}-${md}`
}

/** 创建者：系统预设 / 我（当前账号，显示账号头像）/ 企业成员名称 */
function useCreator(a: Asset) {
  const user = useUser()
  const by = a.by ?? ME
  return { system: by === SYSTEM, name: by === SYSTEM ? '系统预设' : by === ME ? '我' : (MEMBERS[by] ?? '企业成员'), avatar: by === ME ? user.avatar : undefined }
}

/** 16px 圆形头像：没有可用的头像图时，显示名称首字 */
export function CreatorAvatar({ name, src }: { name: string; src?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  return src && src !== failedSrc ? (
    <img src={src} alt="" draggable={false} onError={() => setFailedSrc(src)} className="size-4 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-accent-soft text-[10px] leading-none font-semibold text-accent">
      {name.slice(0, 1)}
    </span>
  )
}

/**
 * 资产卡片创建信息（标题下方一行的左侧，右侧为规格）：企业空间「头像 名称 · 相对时间」，个人空间只显示相对时间；系统预设只显示「系统预设」。
 * 悬浮显示完整时间，如「周晓雯上传于 2025-06-18 14:32」。
 */
export function CreatorLine({ a }: { a: Asset }) {
  const team = useSpace() === 'enterprise'
  const c = useCreator(a)
  if (c.system) return <span className="block min-w-0 truncate">系统预设</span>
  return (
    <span title={`${team ? c.name : ''}${verbOf(a)}于 ${fullTime(a.createdAt)}`} className="flex min-w-0 items-center gap-x-1 gap-y-1.5">
      {team && (
        <>
          <CreatorAvatar name={c.name} src={c.avatar} />
          <span className="min-w-0 truncate">{c.name}</span>
          <span aria-hidden className="-mx-0.5">·</span>
        </>
      )}
      <span className="num shrink-0">{relTime(a.createdAt)}</span>
    </span>
  )
}

/** 详情弹窗头部的创建者（头像 + 名称），企业空间显示 */
export function CreatorChip({ a }: { a: Asset }) {
  const c = useCreator(a)
  return (
    <span className="flex items-center gap-1.5">
      <CreatorAvatar name={c.name} src={c.avatar} />
      {c.name}
    </span>
  )
}
