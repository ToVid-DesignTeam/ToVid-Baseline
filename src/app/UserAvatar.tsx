import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Btn, Building2, ChevronRight, Copy, LogOut, MessageSquare, Moon, Receipt, Sun, Tag, TagIcon, User, Users, WxBean, WxHistory, WxQueue, WxLogoMarkDark, WxLogoMarkLight, toast } from '@/aurora-kit'
import { beansLeft, useBeans } from './beans'
import { goRecharge } from './recharge'
import { navigate } from './router'
import { setTheme, useTheme } from './theme'
import TierEmblem from './TierEmblem'
import { SPACE_NAME, daysToExpire, setProfileSection, setSpace, useSpace, useUser, type ProfileSection, type Space } from './user'
import { PLANS } from '@/pages/recharge/data'
import { GiftGlyph } from './welfare/art'
import { WELFARE_BEANS, openWelfare, useWelfare } from './welfare/store'

/** 用户头像：未上传时以万象拓影图形 LOGO（降低透明度）作为缺省头像 */
function Avatar({ size = 32 }: { size?: 32 | 48 }) {
  const USER = useUser()
  const theme = useTheme()
  const Mark = theme === 'light' ? WxLogoMarkDark : WxLogoMarkLight
  const box = size === 48 ? 'size-12' : 'size-8'
  if (USER.avatar) return <img src={USER.avatar} alt={USER.name} className={`${box} shrink-0 rounded-full bg-surface-3 object-cover`} />
  return (
    <span className={`${box} grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface-3`}>
      <Mark size={size === 48 ? 24 : 16} className="opacity-50" />
    </span>
  )
}

/** 快捷入口：与个人中心栏目菜单一一对应（顺序一致），点击直达对应栏目 */
const ENTRIES: { label: string; icon: ReactNode; section: ProfileSection }[] = [
  { label: '个人信息', icon: <User size={20} />, section: 'info' },
  { label: '我的订单', icon: <Receipt size={20} />, section: 'orders' },
  { label: '影豆记录', icon: <WxHistory size={20} />, section: 'beans' },
  { label: '团队管理', icon: <Users size={20} />, section: 'team' },
  { label: '任务队列', icon: <WxQueue size={20} />, section: 'queue' },
  { label: '标签管理', icon: <TagIcon size={20} />, section: 'tags' },
  { label: '用户反馈', icon: <MessageSquare size={20} />, section: 'feedback' },
]

/** 主题开关：浅色为太阳 + 蓝天白云，深色为月亮 + 夜空星星 */
function ThemeToggle() {
  const theme = useTheme()
  const dark = theme === 'dark'
  const stars = [
    [7, 6, 0, 2],
    [14, 14, 0.9, 1.5],
    [20, 5, 1.6, 1.5],
  ]
  return (
    <button
      role="switch"
      aria-checked={dark}
      aria-label={dark ? '切换浅色主题' : '切换深色主题'}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="relative h-6 w-11 shrink-0 overflow-hidden rounded-full shadow-[var(--shadow-1)] transition-shadow duration-200 hover:shadow-[var(--shadow-2)]"
    >
      {/* 背景：天空 / 夜空 交叉淡入 */}
      <span className="absolute inset-0 bg-[var(--blue)] transition-opacity duration-300 ease-[var(--ease-ui8)]" style={{ opacity: dark ? 0 : 1 }} />
      <span className="absolute inset-0 bg-bg transition-opacity duration-300 ease-[var(--ease-ui8)]" style={{ opacity: dark ? 1 : 0 }} />
      {/* 白云 */}
      <span className="absolute inset-0 transition-all duration-300 ease-[var(--ease-ui8)]" style={{ opacity: dark ? 0 : 1, transform: dark ? 'translateY(10px)' : 'none' }}>
        <span className="anim-cloud absolute top-[13px] left-[22px] h-1.5 w-3.5 rounded-full bg-surface opacity-90" />
        <span className="anim-cloud absolute top-[6px] left-[30px] h-1 w-2.5 rounded-full bg-surface opacity-70" style={{ animationDelay: '1.2s' }} />
      </span>
      {/* 星星 */}
      <span className="absolute inset-0 transition-all duration-300 ease-[var(--ease-ui8)]" style={{ opacity: dark ? 1 : 0, transform: dark ? 'none' : 'translateY(-10px)' }}>
        {stars.map(([x, y, d, r]) => (
          <span key={`${x}-${y}`} className="anim-star absolute rounded-full bg-warning" style={{ left: x, top: y, width: r, height: r, animationDelay: `${d}s` }} />
        ))}
      </span>
      {/* 滑块 */}
      <span className="absolute top-0.5 left-0.5 grid size-5 place-items-center rounded-full bg-surface-3 shadow-[var(--shadow-1)] transition-transform duration-300 ease-[var(--ease-ui8)]" style={{ transform: dark ? 'translateX(20px)' : 'none' }}>
        <span className="grid scale-[0.75] place-items-center">{dark ? <Moon size={16} variant="solid" className="text-warning" /> : <Sun size={16} variant="solid" className="text-warning" />}</span>
      </span>
    </button>
  )
}

/** 用户信息悬浮卡片 */
function UserPopover({ pos, onEnter, onLeave, onClose }: { pos: { left: number; bottom: number }; onEnter: () => void; onLeave: () => void; onClose: () => void }) {
  /** 影豆：剩余 = 各来源之和；total 为本周期获得的影豆总数（进度条分母） */
  const USER = useUser()
  const beans = useBeans()
  const welfare = useWelfare()
  const left = beansLeft(beans)
  const copyId = () => {
    navigator.clipboard?.writeText(USER.id).then(
      () => toast.success('用户 ID 已复制'),
      () => toast.error('复制失败'),
    )
  }
  const logout = () => {
    toast.success('已退出登录')
    navigate('login')
  }
  return createPortal(
    <div onMouseEnter={onEnter} onMouseLeave={onLeave} className="anim-fade-up fixed z-[60] w-96 rounded-lg bg-surface-3 p-3 shadow-[var(--shadow-4)]" style={pos}>
      {/* 用户 */}
      <div className="flex items-center gap-3 px-1 pt-1 pb-4">
        <Avatar size={48} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="truncate text-[16px] font-bold text-fg">{USER.name}</div>
          <button onClick={copyId} className="group flex items-center gap-1 text-[12px] text-fg-3 transition-colors hover:text-fg-2" aria-label="复制用户 ID">
            <span className="num">ID {USER.id}</span>
            <span className="grid size-3 place-items-center opacity-60 group-hover:opacity-100"><Copy size={16} className="scale-75" /></span>
          </button>
        </div>
        <SpaceSwitch />
      </div>

      {/* 会员信息 */}
      <div className="rounded-md bg-surface-2 p-4">
        <div className="flex items-center gap-2">
          <TierEmblem tier={USER.tier} size={32} className="-my-1.5 -ml-1.5" />
          {/* 版本名称与充值中心套餐卡片一致（如「团队版」） */}
          <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-fg">{PLANS.find((p) => p.tier === USER.tier)?.name ?? `${USER.tier}会员`}</span>
          {/* 胶囊按钮：品牌渐变仅用于会员场景 */}
          <button
            onClick={() => {
              onClose()
              goRecharge('vip')
            }}
            className="h-7 shrink-0 rounded-full bg-linear-135 from-accent to-blue px-3 text-[12px] font-semibold text-white transition-[box-shadow,transform] duration-200 ease-[var(--ease-ui8)] hover:shadow-[var(--shadow-glow)] active:scale-95"
          >
            {USER.tier === '免费体验' ? '开通会员' : '升级会员'}
          </button>
        </div>
        <div className="num mt-2 text-[12px] text-fg-3">
          会员有效期至 {USER.expire} · 剩余 {daysToExpire()} 天
        </div>
      </div>

      {/* 影豆信息 */}
      <div className="mt-2 rounded-md bg-surface-2 p-4">
        <div className="flex items-center gap-1.5">
          <WxBean size={20} />
          <span className="num text-[20px] leading-none font-bold text-fg">{left.toLocaleString()}</span>
          <button
            onClick={() => {
              onClose()
              goRecharge('beans')
            }}
            className="ml-auto flex items-center text-[12px] text-fg-2 transition-colors hover:text-accent"
          >
            充值
            <ChevronRight size={16} />
          </button>
        </div>
        {/* 进度：剩余 / 总影豆 */}
        <div role="progressbar" aria-label="剩余影豆" aria-valuemin={0} aria-valuemax={beans.total} aria-valuenow={left} title={`剩余 ${left.toLocaleString()} / 共 ${beans.total.toLocaleString()} 影豆`} className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full bg-linear-to-r from-accent to-blue" style={{ width: `${Math.min(100, (left / beans.total) * 100)}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-fg-3">
          {(
            [
              ['会员', beans.member],
              ['充值', beans.recharge],
              ['赠送', beans.gift],
            ] as const
          ).map(([k, n], i) => (
            <span key={k} className="flex items-center gap-2 whitespace-nowrap">
              {i > 0 && <span aria-hidden className="h-2.5 w-px bg-line-2" />}
              <span>
                {k}：<span className="num">{n.toLocaleString()}</span>影豆
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* 新人福利：未领取前常驻，关闭横幅 / 弹窗后仍可从此处唤起表单 */}
      {!welfare.claimed && (
        <Btn
          v="ghost"
          onClick={() => {
            onClose()
            openWelfare()
          }}
          className="group mt-2 h-11 w-full !justify-start gap-2.5 border border-accent/25 bg-linear-to-r from-accent/15 via-violet/10 to-transparent !px-3 hover:border-accent/50 hover:!bg-transparent"
        >
          <GiftGlyph />
          <span className="text-[13px] font-semibold text-fg">新人福利</span>
          <span className="min-w-0 flex-1 truncate text-left text-[12px] font-normal text-fg-3">完善信息领 {WELFARE_BEANS} 影豆</span>
          <ChevronRight size={16} className="text-fg-3 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
        </Btn>
      )}

      {/* 功能入口 */}
      <div className="mt-3 grid grid-cols-4 gap-1">
        {ENTRIES.map((e) => (
          <button
            key={e.label}
            onClick={() => {
              setProfileSection(e.section)
              onClose()
              navigate('profile')
            }}
            className="flex flex-col items-center gap-1.5 rounded-sm py-3 text-[12px] text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg">
            {e.icon}
            {e.label}
          </button>
        ))}
      </div>

      {/* 系统操作 */}
      <div className="mt-3 flex items-center justify-between border-t border-line px-1 pt-3">
        <ThemeToggle />
        <button onClick={logout} className="flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-[13px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-danger">
          <LogOut size={16} />
          退出登录
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** 导航底部用户卡片：折叠时仅头像，展开时为卡片；悬停弹出用户信息卡 */
export default function UserAvatar({ open, active }: { open: boolean; tip: (label: string) => object; active?: boolean }) {
  const USER = useUser()
  const space = useSpace()
  const left = beansLeft(useBeans())
  const ref = useRef<HTMLButtonElement>(null)
  const timer = useRef<number>(undefined)
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null)

  const show = () => {
    clearTimeout(timer.current)
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setPos(open ? { left: r.left, bottom: window.innerHeight - r.top + 8 } : { left: r.right + 12, bottom: window.innerHeight - r.bottom })
  }
  const hide = () => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPos(null), 160)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => setPos(null), [open])

  return (
    <>
      <button
        ref={ref}
        onMouseEnter={show}
        onMouseLeave={hide}
        onClick={() => {
          setPos(null)
          navigate('profile')
        }}
        aria-label="个人中心"
        className={`flex items-center transition-colors duration-150 ${open ? `w-full gap-2.5 rounded-md p-2 text-left hover:bg-surface-3 ${active || pos ? 'bg-surface-3' : 'bg-surface-2'}` : `size-10 justify-center rounded-full ${active || pos ? 'bg-surface-2' : ''} hover:bg-surface-2`}`}
      >
        <Avatar />
        {open && (
          <>
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-[14px] font-bold text-fg">{USER.name}</span>
                {/* 空间标识：随用户菜单中的空间切换同步 */}
                <Tag tone={space === 'enterprise' ? 'accent' : 'success'}>{space === 'enterprise' ? '企业' : '个人'}</Tag>
              </span>
              <span className="flex items-center gap-1">
                <WxBean size={16} />
                <span className="num text-[12px] text-fg-2">{left.toLocaleString()}</span>
              </span>
            </span>
          </>
        )}
      </button>
      {pos && <UserPopover pos={pos} onEnter={show} onLeave={hide} onClose={() => setPos(null)} />}
    </>
  )
}

/**
 * 空间切换（用户菜单顶部右侧，与头像信息块垂直居中）：胶囊双段式分段控制器，高 28；
 * 底座比菜单卡片（surface-3）深一级的 surface-2 + 1px 半透明描边 + 内阴影（嵌入感），激活段为主题色圆角块（个人 success 绿 / 企业 accent 主色，200ms 平滑滑动），未激活为次级灰字。
 * 点击后菜单不关闭，全局切换空间：左下角用户卡片标识同步，页面内容骨架屏过渡后刷新并提示。
 */
/** 选中态配色（设计令牌）：个人 success 绿 · 企业 accent 主色实色滑块 + 白字（高对比）；未选中为次级灰 */
const SPACES: { id: Space; short: string; icon: typeof User; on: string; block: string }[] = [
  { id: 'personal', short: '个人', icon: User, on: 'text-white', block: 'bg-success shadow-[var(--shadow-1)]' },
  { id: 'enterprise', short: '企业', icon: Building2, on: 'text-white', block: 'bg-accent shadow-[var(--shadow-1)]' },
]
function SpaceSwitch() {
  const space = useSpace()
  const idx = SPACES.findIndex((x) => x.id === space)
  const pick = (s: Space) => s !== space && setSpace(s, () => toast.success(`已切换到${SPACE_NAME[s]}`))
  return (
    <div role="radiogroup" aria-label="切换空间" className="relative grid h-7 shrink-0 grid-cols-2 rounded-full bg-surface-2 p-0.5 ring-1 ring-fg/10 inset-shadow-sm">
      <span aria-hidden className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full ${SPACES[idx].block} transition-[transform,background-color] duration-200 ease-[var(--ease-ui8)]`} style={{ transform: `translateX(${idx * 100}%)` }} />
      {SPACES.map(({ id, short, icon: I, on: onCls }) => {
        const on = id === space
        return (
          <button key={id} type="button" role="radio" aria-checked={on} onClick={() => pick(id)} className={`relative z-[1] flex items-center justify-center gap-1 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors duration-200 ${on ? onCls : 'text-fg-3 hover:text-fg-2'}`}>
            <I size={16} className="scale-[0.85]" />
            {short}
          </button>
        )
      })}
    </div>
  )
}
