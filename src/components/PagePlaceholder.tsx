import { PageTitle, TopBar } from '@/aurora-kit'

/** 模块空页面占位：只显示页面名称，后续由各模块替换 */
export default function PagePlaceholder({ name }: { name: string }) {
  return (
    <div className="g-sec">
      <TopBar left={<PageTitle name={name} />} />
    </div>
  )
}
