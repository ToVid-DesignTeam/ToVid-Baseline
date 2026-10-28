import { useSubPath } from '@/app/router'
import CanvasHome, { Empty } from './CanvasHome'
import CanvasList from './CanvasList'
import Editor from './editor/Editor'
import { useCanvasStore } from './store'

/**
 * 万象画布模块路由：
 * #/canvas                 任务列表（一级）
 * #/canvas/all             全部画布（二级）
 * #/canvas/all/<folderId>  文件夹（三级）
 * #/canvas/edit/<id>       画布编辑器（二级）
 */
export default function CanvasPage() {
  const [sub, id] = useSubPath()
  const { canvases, folders } = useCanvasStore()
  if (sub === 'edit') {
    const doc = canvases.find((c) => c.id === id)
    return <div className="g-sec">{doc ? <Editor key={doc.id} doc={doc} /> : <Missing text="画布不存在或已被删除" />}</div>
  }
  if (sub === 'all') {
    if (id && !folders.some((f) => f.id === id)) return <Missing text="文件夹不存在或已被删除" />
    return <CanvasList key={id ?? 'root'} folderId={id} />
  }
  return <CanvasHome />
}

function Missing({ text }: { text: string }) {
  return (
    <div className="g-sec pt-16">
      <Empty>
        <span>
          {text} ·{' '}
          <a href="#/canvas/all" className="text-accent hover:underline">
            返回全部画布
          </a>
        </span>
      </Empty>
    </div>
  )
}
