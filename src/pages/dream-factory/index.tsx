import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ActionBtn, DateRangePicker, Plus, TopBar, UnderlineTabs, lastDays, toast, type DateRange } from '@/aurora-kit'
import { useGrid } from '@/aurora-kit/grid-kit'
import { useAssets } from '@/pages/assets/store'
import { retrieve } from '@/pages/knowledge/model'
import { useKnowledge } from '@/pages/knowledge/store'
import Dashboard from './Dashboard'
import Detail, { type DetailActions } from './Detail'
import { bindLibrary, createTask, launch, markTried, matchPrompt, useFactory, validate, type Ref } from './store'

const TABS = ['任务详情', '产能看板']
const DETAIL = 0
const BOARD = 1

/** 进入一键梦工厂时收起左侧导航，离开时恢复进入前的状态 */
function useCollapsedNav() {
  const g = useGrid()
  const ref = useRef(g)
  ref.current = g
  useEffect(() => {
    const was = ref.current.navOpen
    // 推迟一帧：GridLayout 自身的初始化 effect 晚于子组件执行，会覆盖同步设置
    const id = requestAnimationFrame(() => ref.current.setNavOpen(false))
    return () => {
      cancelAnimationFrame(id)
      if (was) ref.current.setNavOpen(true)
    }
  }, [])
}

export default function DreamFactoryPage() {
  useCollapsedNav()
  const { tasks } = useFactory()
  const { bases, key } = useKnowledge()
  const { items } = useAssets()
  const [tab, setTab] = useState(DETAIL)
  const [range, setRange] = useState<DateRange>(() => lastDays(7))
  const [taskId, setTaskId] = useState<string | null>(null)

  // 示例任务首次绑定商品库 / 数字人库条目（带缩略图）；绘制前完成，避免名称闪变
  useLayoutEffect(() => {
    const ref = (kind: 'product' | 'human'): Ref[] =>
      items.filter((a) => a.kind === kind && !a.deletedAt && !a.base).map((a) => ({ id: a.id, name: a.name, thumb: a.src ?? a.photos?.[0]?.src, sub: a.brand ?? a.crowd }))
    bindLibrary(ref('product'), ref('human'))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const create = () => {
    const t = createTask()
    setTaskId(t.id)
    setTab(DETAIL)
  }
  const openDetail = (id: string) => {
    setTaskId(id)
    setTab(DETAIL)
  }

  const incomplete = (id: string) => {
    const t = tasks.find((x) => x.id === id)
    if (!t || !Object.keys(validate(t)).length) return false
    markTried(id)
    toast.warning('请先完善必填配置')
    return true
  }
  const start = (id: string) => {
    const task = tasks.find(t => t.id === id)
    if (!task) return
    const scope = task.knowledge?.space === key ? task.knowledge.scope : undefined
    launch(id, { space: key, scope, references: retrieve(bases, task.product, matchPrompt(task), scope) })
  }
  const actions: DetailActions = {
    onLaunch: (id) => {
      if (incomplete(id)) return
      start(id)
      toast.success('数字员工已启动，Script Agent 开始撰写脚本')
    },
    onRetry: (id) => {
      start(id)
      toast.success('任务已重新启动')
    },
  }

  return (
    <div className={`g-sec content-start ${tab === DETAIL ? 'pb-6' : 'pb-10'}`}>
      <TopBar
        left={<UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />}
        right={
          tab === BOARD ? (
            <div className="flex items-center gap-2">
              <DateRangePicker value={range} onChange={setRange} />
              <ActionBtn primary="accent" icon={<Plus size={16} />} onClick={create}>
                新建任务
              </ActionBtn>
            </div>
          ) : undefined
        }
      />
      {tab === BOARD ? <Dashboard range={range} onDetail={openDetail} /> : <Detail sel={taskId} onSelect={setTaskId} onCreate={create} {...actions} />}
    </div>
  )
}
