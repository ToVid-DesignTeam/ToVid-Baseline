import { ArrowLeft, Breadcrumb, Btn, LayoutDashboard, TopBar } from '@/aurora-kit'
import { navigate } from '@/app/router'

/** 返回上一页；直接打开链接（无历史）时回到我的作品 */
const goBack = () => (window.history.length > 1 ? window.history.back() : navigate('works'))

/**
 * 企业驾驶舱（#/cockpit）：二级页面，进入时隐藏左侧导航（同万象画布编辑器，见 App 的 hideNav），
 * 顶栏左侧返回 + 面包屑。内容暂为空页面占位。
 */
export default function CockpitPage() {
  return (
    <div className="g-sec flex min-h-full flex-col">
      <TopBar
        left={
          <span className="flex min-w-0 items-center gap-2">
            <Btn v="ghost" s="sm" aria-label="返回" title="返回" onClick={goBack} className="!size-8 !px-0 !text-fg-2 hover:!text-fg">
              <ArrowLeft size={16} />
            </Btn>
            <Breadcrumb path={['企业驾驶舱']} onGo={() => {}} />
          </span>
        }
      />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <LayoutDashboard size={24} />
        </span>
        <p className="t-h4 text-fg">企业驾驶舱</p>
        <p className="text-[14px] text-fg-3">内容建设中，敬请期待</p>
      </div>
    </div>
  )
}
