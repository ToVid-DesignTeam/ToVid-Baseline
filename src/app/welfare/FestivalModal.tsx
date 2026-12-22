import { useEffect } from 'react'
import { ActivityCard, Modal } from '@/aurora-kit'
import { FESTIVAL_DATES_SHORT, FESTIVAL_PERCENT } from '@/app/festival'
import { goRecharge } from '@/app/recharge'
import artwork from '@/pages/recharge/assets/double-festival.webp'
import { closeFestival, useWelfare } from './store'

const { quarter, year } = FESTIVAL_PERCENT

export default function FestivalModal() {
  const { festivalOpen } = useWelfare()

  useEffect(() => {
    if (!festivalOpen) return
    window.addEventListener('hashchange', closeFestival)
    return () => window.removeEventListener('hashchange', closeFestival)
  }, [festivalOpen])

  return (
    <Modal open={festivalOpen} onClose={closeFestival} width={448} label="双旦会员礼遇">
      <div className="min-h-0 overflow-y-auto">
        <ActivityCard
          className="festival-card"
          img={artwork}
          tag={FESTIVAL_DATES_SHORT}
          title="双旦会员礼遇"
          desc={`季付加赠 ${quarter}% · 年付加赠 ${year}% 影豆\n新购、续费、升级同享`}
          cta="查看活动"
          onClose={closeFestival}
          onCta={() => {
            closeFestival()
            goRecharge('festival')
          }}
        />
      </div>
    </Modal>
  )
}
