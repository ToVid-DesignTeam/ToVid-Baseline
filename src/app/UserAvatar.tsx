import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Btn, CheckIcon, ChevronDown, ChevronRight, Copy, HardDrive, LogOut, MessageSquare, Moon, Receipt, Sun, Tag, TagIcon, TriangleAlert, User, Users, WxBean, WxHistory, WxQueue, WxLogoMarkDark, WxLogoMarkLight, toast } from '@/aurora-kit'
import { beansLeft, useBeans } from './beans'
import { goRecharge } from './recharge'
import { navigate } from './router'
import { useStorage } from './storage'
import { setTheme, useTheme } from './theme'
import { daysLeft, setProfileSection, setSpace, useCurrentSpace, useSpaces, useUser, type ProfileSection, type SpaceInfo } from './user'
import VersionTag, { tierName } from './VersionTag'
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

/** 用户信息悬浮卡片：头像信息 → 当前空间（可原地展开切换）→ 影豆 / 福利 / 功能入口 / 系统操作 */
function UserPopover({ pos, onEnter, onLeave, onClose, id, panelRef }: {
  pos: { left: number; bottom: number }; onEnter: () => void; onLeave: () => void; onClose: () => void
  id: string; panelRef: RefObject<HTMLDivElement | null>
}) {
  /** 影豆：剩余 = 各来源之和；total 为本周期获得的影豆总数（进度条分母） */
  const USER = useUser()
  const cur = useCurrentSpace()
  const beans = useBeans()
  const welfare = useWelfare()
  const left = beansLeft(beans)
  /** 空间列表展开：原地展开，下半部分（影豆 / 入口 / 退出）暂时让位 */
  const [list, setList] = useState(false)
  // 展开空间列表前记录下方内容区（影豆 / 存储 / 入口等）的高度，空间列表沿用该高度，浮层高度保持一致
  const bodyRef = useRef<HTMLDivElement>(null)
  const [bodyH, setBodyH] = useState<number>()
  const toggleList = () => {
    if (!list) setBodyH(bodyRef.current?.offsetHeight)
    setList((v) => !v)
  }
  /** 企业空间里的创作者不能购买企业会员，不显示升级按钮 */
  const canBuy = cur.kind === 'personal' || cur.role === '管理员'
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
  const pick = (s: SpaceInfo) => {
    setList(false)
    if (s.id === cur.id) return
    const expired = daysLeft(s.expire) < 0
    setSpace(s.id, () => (expired ? toast.warning(`已切换到${s.name}，企业会员已过期，部分功能与影豆已冻结`) : toast.success(`已切换到${s.name}`)))
  }
  return createPortal(
    <div id={id} ref={panelRef} tabIndex={-1} role="region" aria-label="用户菜单" onMouseEnter={onEnter} onMouseLeave={onLeave} className="anim-fade-up fixed z-[60] w-96 rounded-lg bg-surface-3 p-3 shadow-[var(--shadow-4)]" style={pos}>
      {/* 用户：账号信息在所有空间一致；版本标签随当前空间变化 */}
      <div className="flex items-center gap-3 px-1 pt-1 pb-4">
        <Avatar size={48} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[16px] font-bold text-fg">{USER.name}</span>
            <VersionTag s={cur} />
          </div>
          <button onClick={copyId} className="group flex items-center gap-1 text-[12px] text-fg-3 transition-colors hover:text-fg-2" aria-label="复制用户 ID">
            <span className="num">ID {USER.id}</span>
            <span className="grid size-3 place-items-center opacity-60 group-hover:opacity-100"><Copy size={16} className="scale-75" /></span>
          </button>
        </div>
        {/* 胶囊按钮（右上角，与头像信息块垂直居中）：品牌渐变仅用于会员场景 */}
        {canBuy && (
          <button
            onClick={() => {
              onClose()
              goRecharge('vip')
            }}
            className="h-7 shrink-0 rounded-full bg-linear-135 from-accent to-blue px-3 text-[12px] font-semibold text-white transition-[box-shadow,transform] duration-200 ease-[var(--ease-ui8)] hover:shadow-[var(--shadow-glow)] active:scale-95"
          >
            {cur.tier === '免费体验' ? '开通会员' : cur.tier === '旗舰' ? '续费会员' : '升级会员'}
          </button>
        )}
      </div>

      {/* 当前空间：点击原地展开空间列表（列表高度与原内容区一致，浮层整体高度不变） */}
      <SpaceRow s={cur} open={list} onToggle={toggleList} />

      {list ? (
        <SpaceList cur={cur} onPick={pick} height={bodyH} />
      ) : (
      // flow-root：包含首个区块的上外边距，测得的高度即内容区实际占用高度
      <div ref={bodyRef} className="flow-root">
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

      {/* 存储空间：随当前空间变化，只展示用量 */}
      <StorageRow onGo={(route) => (onClose(), navigate(route))} />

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
        {(cur.kind === 'enterprise' && cur.role === '管理员' ? ENTRIES : ENTRIES.filter((e) => e.section !== 'team')).map((e) => (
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
      </div>
      )}
    </div>,
    document.body,
  )
}

/** 导航底部用户卡片：折叠时仅头像，展开时为卡片；悬停弹出用户信息卡 */
export default function UserAvatar({ open, active }: { open: boolean; tip: (label: string) => object; active?: boolean }) {
  const USER = useUser()
  const cur = useCurrentSpace()
  const left = beansLeft(useBeans())
  const ref = useRef<HTMLDivElement>(null)
  const settingsRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const timer = useRef<number>(undefined)
  const focusMenu = useRef(false)
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null)
  const [pinned, setPinned] = useState(false)

  const show = () => {
    clearTimeout(timer.current)
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setPos(open ? { left: r.left, bottom: window.innerHeight - r.top + 8 } : { left: r.right + 12, bottom: window.innerHeight - r.bottom })
  }
  const hide = () => {
    clearTimeout(timer.current)
    if (!pinned) timer.current = window.setTimeout(() => setPos(null), 160)
  }
  const close = () => {
    clearTimeout(timer.current)
    focusMenu.current = false
    setPinned(false)
    setPos(null)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    clearTimeout(timer.current)
    focusMenu.current = false
    setPinned(false)
    setPos(null)
  }, [open])
  useEffect(() => {
    if (!pinned || !pos) return
    if (focusMenu.current) {
      panelRef.current?.focus()
      focusMenu.current = false
    }
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target) && !panelRef.current?.contains(event.target)) close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      close()
      settingsRef.current?.focus()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [pinned, pos])
  const on = active || !!pos

  return (
    <>
      <div ref={ref} onMouseEnter={show} onMouseLeave={hide}
        className={open ? `flex w-full items-center rounded-md transition-colors duration-150 hover:bg-surface-3 ${on ? 'bg-surface-3' : 'bg-surface-2'}` : 'size-10'}>
      <button
        type="button"
        onClick={() => {
          close()
          navigate('profile')
        }}
        aria-label="个人中心"
        className={`flex items-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${open ? 'min-w-0 flex-1 gap-2.5 rounded-md py-2 pl-2 text-left' : `size-10 justify-center rounded-full ${on ? 'bg-surface-2' : ''} hover:bg-surface-2`}`}
      >
        <Avatar />
        {open && (
          <>
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-[14px] font-bold text-fg">{USER.name}</span>
                {/* 会员版本：随用户菜单中的空间切换同步（个人 success · 企业 accent） */}
                <VersionTag s={cur} />
              </span>
              <span className="flex items-center gap-1">
                <WxBean size={16} />
                <span className="num text-[12px] text-fg-2">{left.toLocaleString()}</span>
              </span>
            </span>
          </>
        )}
      </button>
      {open && (
        <Btn type="button" v="ghost" aria-label="用户菜单" aria-expanded={!!pos} aria-controls={pos ? panelId : undefined}
          title="用户菜单" className="!size-11 !p-0 hover:bg-transparent!"
          onClick={(event) => {
            if (pinned) return close()
            settingsRef.current = event.currentTarget
            focusMenu.current = event.detail === 0
            setPinned(true)
            show()
          }}>
          <ChevronRight size={16} aria-hidden="true" />
        </Btn>
      )}
      </div>
      {pos && <UserPopover pos={pos} onEnter={show} onLeave={hide} onClose={close} id={panelId} panelRef={panelRef} />}
    </>
  )
}

/* ================= 空间切换 ================= */

/** 空间标识块：企业取企业名首字（accent），个人取昵称首字（success），已过期置灰 */
/** 存储空间行：已用 / 总量 + 进度条 + 类型占用；即将用完（≥90%）/ 已满时改为提醒前往资产库或我的作品删除不需要的内容 */
function StorageRow({ onGo }: { onGo: (route: 'assets' | 'works') => void }) {
  const s = useStorage()
  const tone = s.level === 'full' ? 'danger' : s.level === 'warn' ? 'warning' : null
  const link = 'font-semibold text-accent hover:underline'
  return (
    <div className="mt-2 rounded-md bg-surface-2 px-4 py-3">
      <div className="flex items-center gap-1.5">
        <HardDrive size={16} className="text-fg-3" />
        <span className="text-[13px] font-semibold text-fg">存储空间</span>
        <span className="num ml-auto text-[12px] text-fg-3">
          <span className={tone === 'danger' ? 'text-danger' : tone === 'warning' ? 'text-warning' : 'text-fg'}>{s.used} GB</span> / {s.total} GB
        </span>
      </div>
      <div role="progressbar" aria-label="存储空间已用" aria-valuemin={0} aria-valuemax={s.total} aria-valuenow={s.used} className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className={`h-full rounded-full ${tone === 'danger' ? 'bg-danger' : tone === 'warning' ? 'bg-warning' : 'bg-accent'}`} style={{ width: `${Math.min(100, s.pct * 100)}%` }} />
      </div>
      {tone ? (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-4 text-fg-2">
          <TriangleAlert size={16} className={`shrink-0 ${tone === 'danger' ? 'text-danger' : 'text-warning'}`} />
          <span>
            {s.level === 'full' ? '空间已满' : '空间即将用完'}，可前往
            <button onClick={() => onGo('assets')} className={`mx-0.5 ${link}`}>资产库</button>或<button onClick={() => onGo('works')} className={`mx-0.5 ${link}`}>我的作品</button>删除不需要的内容
          </span>
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-fg-3">
          {s.parts.map((p, i) => (
            <span key={p.k} className="flex items-center gap-2 whitespace-nowrap">
              {i > 0 && <span aria-hidden className="h-2.5 w-px bg-line-2" />}
              <span>
                {p.k} <span className="num">{p.v}</span> GB
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function SpaceMark({ s, size = 36, dim }: { s: SpaceInfo; size?: 32 | 36; dim?: boolean }) {
  const USER = useUser()
  const ent = s.kind === 'enterprise'
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-sm font-bold ${size === 36 ? 'size-9 text-[14px]' : 'size-8 text-[13px]'} ${dim ? 'bg-surface-3 text-fg-3' : ent ? 'bg-accent-soft text-accent' : 'bg-success/15 text-success'}`}>
      {(ent ? s.name : USER.name).slice(0, 1)}
    </span>
  )
}

/** 到期信息（一行只放一个时间）：显示具体到期日；已过期 danger */
function ExpireText({ s }: { s: SpaceInfo }) {
  if (daysLeft(s.expire) < 0) return <span className="text-danger">已过期</span>
  return <span className="num">{s.expire} 到期</span>
}

/** 已过期标识：企业会员到期后空间仍可进入，功能使用与影豆被冻结 */
const ExpiredTag = () => <Tag tone="danger">已过期</Tag>

/** 当前空间行（会员信息位置）：空间名 + 身份 · 到期；已过期时提示部分功能与影豆已冻结；右侧「切换 / 收起」 */
function SpaceRow({ s, open, onToggle }: { s: SpaceInfo; open: boolean; onToggle: () => void }) {
  const expired = daysLeft(s.expire) < 0
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={`当前空间：${s.name}，${open ? '收起' : '切换'}空间`}
      onClick={onToggle}
      className="group/row flex w-full items-center gap-3 rounded-md bg-surface-2 p-3 text-left transition-shadow duration-200 hover:shadow-[var(--shadow-1)]"
    >
      <SpaceMark s={s} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[14px] font-semibold text-fg">{s.name}</span>
          {expired && <ExpiredTag />}
        </span>
        <span className="mt-0.5 block truncate text-[12px] text-fg-3">
          {s.kind === 'enterprise' ? s.role : '仅自己'} · {expired ? '部分功能与影豆已冻结' : <ExpireText s={s} />}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-fg-2 transition-colors group-hover/row:text-accent">
        {open ? '收起' : '切换'}
        <ChevronDown size={16} className={`transition-transform duration-200 ease-[var(--ease-ui8)] ${open ? 'rotate-180' : ''}`} />
      </span>
    </button>
  )
}

/** 空间列表（原地展开）：个人空间 / 我的企业（已过期企业同组，名称后带已过期标识）；选择即切换，不做二次确认 */
function SpaceList({ cur, onPick, height }: { cur: SpaceInfo; onPick: (s: SpaceInfo) => void; /** 与原内容区一致的高度；内容不足时留白，超出时列表内滚动 */ height?: number }) {
  const all = useSpaces()
  const personal = all.filter((s) => s.kind === 'personal')
  const orgs = all.filter((s) => s.kind === 'enterprise')
  const item = (s: SpaceInfo) => <SpaceItem key={s.id} s={s} on={s.id === cur.id} onPick={() => onPick(s)} />
  return (
    <div className="anim-fade-up flex flex-col pt-1" style={height ? { height } : undefined}>
      <div role="listbox" aria-label="切换空间" className={`scroll-hover overflow-y-auto ${height ? 'min-h-0 flex-1' : 'max-h-[400px]'}`}>
        <GroupLabel>个人空间</GroupLabel>
        {personal.map(item)}
        <GroupLabel>
          我的企业 · <span className="num">{orgs.length}</span>
        </GroupLabel>
        {orgs.map(item)}
      </div>
    </div>
  )
}

function GroupLabel({ children }: { children: ReactNode }) {
  return <div className="px-2 pt-3 pb-1.5 text-[12px] text-fg-3">{children}</div>
}

/** 空间项：当前空间 accent-soft 高亮 + 对勾；企业显示身份 · 版本 · 到期日；已过期在名称后带标识，仍可切换 */
function SpaceItem({ s, on, onPick }: { s: SpaceInfo; on: boolean; onPick: () => void }) {
  const expired = daysLeft(s.expire) < 0
  return (
    <button type="button" role="option" aria-selected={on} onClick={onPick} className={`flex w-full items-center gap-3 rounded-sm px-2 py-2 text-left transition-colors duration-150 ${on ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
      <SpaceMark s={s} size={32} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[13px] font-semibold text-fg">{s.name}</span>
          {expired && <ExpiredTag />}
        </span>
        <span className="mt-0.5 block truncate text-[12px] text-fg-3">
          {s.kind === 'enterprise' ? (
            <>
              {s.role} · {tierName(s.tier)} · <span className="num">{s.expire} {expired ? '已到期' : '到期'}</span>
            </>
          ) : (
            `${tierName(s.tier)} · 仅自己`
          )}
        </span>
      </span>
      {on && <CheckIcon size={16} className="shrink-0 text-accent" />}
    </button>
  )
}
