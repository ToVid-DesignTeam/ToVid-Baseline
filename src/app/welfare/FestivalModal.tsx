import { useEffect } from 'react'
import { ActivityCard, Modal } from '@/aurora-kit'
import { FESTIVAL_PERCENT, useFestivalStatus } from '@/app/festival'
import { goRecharge } from '@/app/recharge'
import artwork from '@/pages/recharge/assets/double-festival.webp'
import { closeFestival, useWelfare } from './store'

const { quarter, year } = FESTIVAL_PERCENT

export default function FestivalModal() {
  const { festivalOpen } = useWelfare()
  const { active } = useFestivalStatus()

  useEffect(() => {
    if (!festivalOpen) return
    if (!active) return closeFestival()
    window.addEventListener('hashchange', closeFestival)
    return () => window.removeEventListener('hashchange', closeFestival)
  }, [active, festivalOpen])

  return (
    <Modal open={festivalOpen && active} onClose={closeFestival} width={448} label="双旦会员礼遇">
      <div className="min-h-0 overflow-y-auto">
        <ActivityCard
          className="festival-card"
          img={artwork}
          tag="12.24 — 01.15"
          title="双旦会员礼遇"
          desc={`季付加赠 ${quarter}% · 年付加赠 ${year}% 影豆\n新购、续费、升级同享`}
          cta="查看活动"
          onClose={closeFestival}
          onCta={() => {
            closeFestival()
            goRecharge('vip')
          }}
        />
      </div>
    </Modal>
  )
}
