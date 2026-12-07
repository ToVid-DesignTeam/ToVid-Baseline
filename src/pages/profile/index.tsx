import type { ReactNode } from 'react'
import { PageTitle, Tag, TopBar } from '@/aurora-kit'
import { setProfileSection, useCurrentSpace, useProfileSection, type ProfileSection } from '@/app/user'
import BeansSection from './Beans'
import FeedbackSection from './Feedback'
import InfoSection from './Info'
import OrdersSection from './Orders'
import QueueSection from './Queue'
import TagsSection from './Tags'
import TeamSection from './Team'
import { useQueue } from './queueStore'

const MENU: { id: ProfileSection; name: string; page: () => ReactNode }[] = [
  { id: 'info', name: '个人信息', page: () => <InfoSection /> },
  { id: 'orders', name: '我的订单', page: () => <OrdersSection /> },
  { id: 'beans', name: '影豆记录', page: () => <BeansSection /> },
  { id: 'team', name: '团队管理', page: () => <TeamSection /> },
  { id: 'queue', name: '任务队列', page: () => <QueueSection /> },
  { id: 'tags', name: '标签管理', page: () => <TagsSection /> },
  { id: 'feedback', name: '用户反馈', page: () => <FeedbackSection /> },
]

/**
 * 个人中心：顶栏右侧下划线选项卡切换栏目，下方为栏目内容。
 * 栏目切换使用共享状态（用户卡片入口可直接定位栏目），不写入子路由，避免子路径收起主导航。
 */
export default function ProfilePage() {
  const section = useProfileSection()
  const space = useCurrentSpace()
  // 仅企业空间管理员可见「团队管理」，个人空间与企业子账号均隐藏该栏目并禁止落入团队管理页
  const showTeam = space.kind === 'enterprise' && space.role === '管理员'
  const menu = showTeam ? MENU : MENU.filter((m) => m.id !== 'team')
  const idx = Math.max(0, menu.findIndex((m) => m.id === section))
  const active = menu[idx]
  const pending = useQueue().filter((t) => t.status === 'running' || t.status === 'waiting').length

  return (
    <div className="g-sec content-start pb-10">
      <TopBar left={<PageTitle name="个人中心" />} right={<ProfileTabs menu={menu} value={active.id} pending={pending} />} />
      {/* 个人信息：固定最大宽度 880px 水平居中，不随页面变宽（窄屏时随可用宽度收窄） */}
      <section aria-label={active.name} key={active.id} className={`anim-fade-up min-w-0 space-y-4 ${active.id === 'info' ? 'mx-auto w-full max-w-[880px]' : ''}`}>
        {active.page()}
      </section>
    </div>
  )
}

/**
 * 栏目选项卡：样式与 Aurora UnderlineTabs 一致（36 高、14px Semibold、选中 fg + 2px accent 下划线），
 * 额外支持在「任务队列」右侧以 accent 色块标签显示待完成任务数（UnderlineTabs 仅支持纯文本标题）。
 */
function ProfileTabs({ menu, value, pending }: { menu: typeof MENU; value: ProfileSection; pending: number }) {
  return (
    <div role="tablist" aria-label="个人中心" className="flex h-9 shrink-0 items-stretch gap-6">
      {menu.map((m) => {
        const on = m.id === value
        return (
          <button key={m.id} role="tab" aria-selected={on} onClick={() => setProfileSection(m.id)} className={`relative flex items-center gap-1.5 text-[14px] font-semibold whitespace-nowrap transition-colors duration-200 ${on ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
            {m.name}
            {m.id === 'queue' && pending > 0 && (
              <span aria-label={`${pending} 个任务待完成`} className="num">
                <Tag tone="accent">{pending}</Tag>
              </span>
            )}
            <span className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-accent transition-transform duration-300 ease-[var(--ease-ui8)] ${on ? 'scale-x-100' : 'scale-x-0'}`} />
          </button>
        )
      })}
    </div>
  )
}
