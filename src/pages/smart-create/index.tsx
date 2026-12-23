import { useMemo } from 'react'
import { Btn, WxBatchReplicate, WxElementLab, WxFission, WxFreeCreate, WxReverseLab, WxSliceFission, toast } from '@/aurora-kit'
import { navigate, useSubPath } from '@/app/router'
import HubHome, { type HubEntry } from '@/components/HubHome'
import { ProjectCard } from './ProjectCard'
import ProjectList from './ProjectList'
import { Empty } from '@/pages/canvas/CanvasHome'
import { useSmartStore } from './store'
import ElementWorkshop from './element'
import ReverseWorkshop from './reverse'
import BatchReplicate from './batch'
import SliceFission from './slice'
import ReverseBatchCreate from './reverse-batch'
import FreeCreate from './free'
import FreeCreateV2 from './free-v2'
import FeaturedWorks from './FeaturedWorks'
import freeArt from './artwork/free.webp'
import elementArt from './artwork/element.webp'
import reverseArt from './artwork/reverse.webp'
import batchArt from './artwork/batch.webp'
import cloneArt from './artwork/reverse-batch.webp'
import sliceArt from './artwork/slice.webp'

const MAIN: HubEntry = {
  id: 'element', title: '元素工坊', icon: WxElementLab, color: 'text-pink', artwork: elementArt,
  tag: { label: '元素替换', tone: 'pink' },
  desc: '保留爆款原片的画面和节奏，\n只换人物、商品、场景或口播。',
}

// 第一排从想法或原片创作单条视频，第二排从一条素材衍生多个版本。
const TOOLS: HubEntry[] = [
  {
    id: 'reverse', title: '逆向工坊', icon: WxReverseLab, color: 'text-warning', artwork: reverseArt,
    tag: { label: '爆款脚本复用', tone: 'warning' },
    desc: '从爆款视频反推脚本结构，\n围绕你的商品卖点重写脚本。',
  },
  {
    id: 'free', title: '自主创作', icon: WxFreeCreate, color: 'text-accent', artwork: freeArt,
    tag: { label: '从零创作', tone: 'accent' },
    desc: '输入想法或上传脚本，\n围绕商品卖点和目标人群创作。',
  },
  {
    id: 'batch', title: '批量复刻', icon: WxBatchReplicate, color: 'text-violet', artwork: batchArt,
    tag: { label: '批量生产', tone: 'violet' },
    desc: '批量替换原片中的人物、场景，\n每种组合生成一条视频。',
  },
  {
    id: 'reverse-batch', title: '批量克隆', icon: WxFission, color: 'text-success', artwork: cloneArt,
    tag: { label: '脚本批量复用', tone: 'success' },
    desc: '拆解爆款脚本，为每个元素\n绑定多张参考图并组合成片。',
  },
  {
    id: 'slice', title: '切片裂变', icon: WxSliceFission, color: 'text-info', artwork: sliceArt,
    tag: { label: '创意复用', tone: 'blue' },
    desc: '按多个场景生成新脚本，\n将新剧情拼接到爆款切片前后。',
  },
]

/**
 * 万象智作模块路由（同万象画布）：
 * #/smart-create                 一级：入口矩阵 + 最近项目
 * #/smart-create/free            自主创作（新创作，当前为 v2 四步流程；切回旧版：把下方 'free' 改为渲染 <FreeCreate />）
 * #/smart-create/free-v1         自主创作 v1 六步流程（保留备用，无页面入口）
 * #/smart-create/element         元素工坊（新创作）
 * #/smart-create/reverse         逆向工坊（新创作）
 * #/smart-create/batch           批量复刻（新创作）
 * #/smart-create/slice           切片裂变（新创作）
 * #/smart-create/all             二级：全部项目
 * #/smart-create/all/<folderId>  三级：文件夹
 */
export default function SmartCreatePage() {
  const [sub, id] = useSubPath()
  const { folders } = useSmartStore()
  if (sub === 'free') return <FreeCreateV2 />
  if (sub === 'free-v1') return <FreeCreate />
  if (sub === 'element') return <ElementWorkshop />
  if (sub === 'reverse') return <ReverseWorkshop />
  if (sub === 'batch') return <BatchReplicate />
  if (sub === 'slice') return <SliceFission />
  if (sub === 'reverse-batch') return <ReverseBatchCreate />
  if (sub !== 'all') return <SmartCreateHome />
  if (id && !folders.some((f) => f.id === id))
    return (
      <div className="g-sec pt-16">
        <Empty>
          <span className="flex items-center gap-1">
            文件夹不存在或已被删除 ·
            <Btn v="ghost" s="sm" onClick={() => navigate('smart-create/all')}>
              返回全部项目
            </Btn>
          </span>
        </Empty>
      </div>
    )
  return <ProjectList key={id ?? 'root'} folderId={id} />
}

function SmartCreateHome() {
  const { projects } = useSmartStore()
  const recent = useMemo(() => [...projects].sort((a, b) => b.updatedAt - a.updatedAt), [projects])
  return (
    <HubHome
      brand="万象智作"
      slogan="爆款视频生产线"
      main={MAIN}
      tools={TOOLS}
      layout="grid"
      onOpen={(e) => (['free', 'element', 'reverse', 'batch', 'slice', 'reverse-batch'].includes(e.id) ? navigate(`smart-create/${e.id}`) : toast.info(`${e.title} 即将上线`))}
      recentTitle="最近项目"
      recent={recent.map((p) => <ProjectCard key={p.id} p={p} />)}
      onViewAll={() => navigate('smart-create/all')}
      recentRows={1}
      empty="还没有项目，从上方入口开始创作"
      after={<FeaturedWorks />}
    />
  )
}
