/**
 * 新工程起步示例：复制为 src/App.tsx 即可运行（仅依赖 React + 本 kit）
 */
import { useEffect, useState } from 'react'
import { AppNav, Btn, FeedbackHost, FolderTree, LayoutGrid, PageTitle, Panel, SearchAction, ThemeSwitch, TopBar, Workflow, nn, toast, useCompact, type NavGroup } from '@/aurora-kit'
import { GridLayout } from '@/aurora-kit/grid-kit'

const groups: NavGroup[] = [
  {
    id: 'main',
    label: '工作台 · Workspace',
    items: [
      { id: 'home', label: '概览', en: 'Home', icon: (p) => <LayoutGrid {...p} /> },
      { id: 'assets', label: '素材库', en: 'Assets', icon: (p) => <FolderTree {...p} /> },
      { id: 'flows', label: '工作流', en: 'Flows', icon: (p) => <Workflow {...p} /> },
    ],
  },
]

function Home() {
  const compact = useCompact()
  return (
    <div className="g-sec">
      <TopBar left={<PageTitle name="概览" />} right={<SearchAction />} />
      <div className="g-row" style={nn(8, 12, compact)}>
        {['生成次数', '下载量', '存储'].map((k) => (
          <Panel key={k} title={k}>
            <div className="num text-[28px] font-bold">1,280</div>
          </Panel>
        ))}
      </div>
      <Panel title="快速开始">
        <Btn onClick={() => toast.success('已创建项目')}>新建项目</Btn>
      </Panel>
    </div>
  )
}

export default function App() {
  const [active, setActive] = useState('home')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  return (
    <>
      <GridLayout
        container="fluid"
        navStyle={{ background: 'var(--nav)' }}
        nav={(g) => <AppNav g={g} groups={groups} active={active} onGo={setActive} footer={(open, tip) => <ThemeSwitch open={open} theme={theme} setTheme={setTheme} tip={tip} />} />}
      >
        <Home />
      </GridLayout>
      <FeedbackHost />
    </>
  )
}
