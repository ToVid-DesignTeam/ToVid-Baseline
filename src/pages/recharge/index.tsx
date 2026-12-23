import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react"
import { Btn, Eye, PageTitle, TopBar, WxBean } from "@/aurora-kit"
import TierEmblem from "@/app/TierEmblem"
import { beansLeft, useBeans } from "@/app/beans"
import {
  onRechargeFocus,
  takeRechargeFocus,
  type RechargeFocus,
} from "@/app/recharge"
import { daysToExpire, useSpace, useUser } from "@/app/user"
import BeanPacks from "./BeanPacks"
import FestivalBanner from "./FestivalBanner"
import OrderModal from "./OrderModal"
import MigrateModal from "./MigrateModal"
import VipPlans, { type PlanGroup } from "./VipPlans"
import { periodDiscount, type OrderDraft } from "./data"

/** 充值中心：会员套餐购买 / 升级 + 影豆充值，购买时弹出确认订单 */
export default function RechargePage() {
  const space = useSpace()
  const [group, setGroup] = useState<PlanGroup>(space)
  const [festival, setFestival] = useState(true)
  const [draft, setDraft] = useState<OrderDraft | null>(null)
  const [migrate, setMigrate] = useState(false)
  const vip = useRef<HTMLElement>(null)
  const beans = useRef<HTMLElement>(null)

  // 在首屏绘制前定位套餐，避免从个人空间进入企业订阅时先闪现个人套餐。
  useLayoutEffect(() => {
    const go = (f: RechargeFocus, smooth: boolean) => {
      if (f === "enterprise") setGroup("enterprise")
      else if (f !== "beans") setGroup(current => current === "custom" ? space : current)
      if (f === "festival") setFestival(true)

      const section = f === "beans" ? beans : vip
      section.current?.scrollIntoView({
        block: "start",
        behavior: smooth ? "smooth" : "auto",
      })
    }
    const first = takeRechargeFocus()
    if (first === "beans" || first === "enterprise") go(first, false)
    return onRechargeFocus((f) => {
      takeRechargeFocus()
      go(f, true)
    })
  }, [space])

  return (
    <div className="g-sec relative isolate content-start pb-16">
      <div
        aria-hidden
        className="hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-104 opacity-35"
      />
      <TopBar left={<PageTitle name="充值中心" />} right={
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Status />
          {group !== "custom" && (
            <Btn v="ghost" s="md" className="min-h-11" onClick={() => setFestival(value => !value)}>
              <Eye size={16} aria-hidden />{festival ? "切换到常规版" : "切换到双旦活动版"}
            </Btn>
          )}
        </div>
      } />

      <Block
        refEl={vip}
        id="vip-title"
        title="会员套餐购买/升级"
        banner={festival && group !== "custom" && <FestivalBanner />}
        desc={group === "custom"
          ? "企业方案按年签约，联系销售获取方案详情与报价"
          : `季付享 ${periodDiscount("quarter")}、年付享 ${periodDiscount("year")}，会员影豆按月发放`}
      >
        <VipPlans group={group} onGroupChange={setGroup} onBuy={setDraft} festival={festival} />
      </Block>

      <Block
        refEl={beans}
        id="beans-title"
        title="影豆充值"
        desc="影豆永久有效，可用于视频生成、拆解复刻、数字人等全部 AI 能力"
      >
        <BeanPacks onBuy={setDraft} />
        <p className="mt-6 text-center text-[12px] text-fg-3">
          充值影豆不可退款或转让
        </p>
      </Block>

      <OrderModal
        draft={draft}
        onClose={() => setDraft(null)}
        onMigrate={() => (setDraft(null), setMigrate(true))}
      />
      <MigrateModal open={migrate} onClose={() => setMigrate(false)} />
    </div>
  )
}

/** 区块：居中标题（标题 + 说明）+ 内容 */
function Block({
  refEl,
  id,
  title,
  banner,
  desc,
  children,
}: {
  refEl: RefObject<HTMLElement | null>
  id: string
  title: string
  banner?: ReactNode
  desc: string
  children: ReactNode
}) {
  return (
    <section ref={refEl} aria-labelledby={id} className={`scroll-mt-24 ${id === "vip-title" ? "pt-2" : "pt-10"}`}>
      {banner && <div className="mb-6">{banner}</div>}
      <div className={banner ? "sr-only" : `flex flex-col items-center text-center ${id === "vip-title" ? "mb-6" : "mb-8"}`}>
        <div
          id={id}
          role="heading"
          aria-level={2}
          className="text-5xl leading-tight font-bold tracking-tight text-fg"
        >
          {title}
        </div>
        <p className="mt-2 text-base text-fg-2">{desc}</p>
      </div>
      {children}
    </section>
  )
}

/** 顶栏右侧：当前会员与影豆余额 */
function Status() {
  const user = useUser()
  const left = beansLeft(useBeans())
  return (
    <div className="flex items-center gap-4 text-[12px] text-fg-2">
      <span className="flex items-center gap-1.5">
        <TierEmblem tier={user.tier} size={16} />
        {user.tier}会员 · 剩余{" "}
        <span className="num text-fg">{daysToExpire()}</span> 天
      </span>
      <span aria-hidden className="h-3 w-px bg-line-2" />
      <span className="flex items-center gap-1.5">
        <WxBean size={16} />
        <span className="num text-fg">{left.toLocaleString()}</span>
        影豆
      </span>
    </div>
  )
}
