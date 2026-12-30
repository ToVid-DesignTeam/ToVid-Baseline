import { SaveToLibraryModal } from '@/components/SaveToLibrary'
import { imageModelLabel, sizeOf, type Task } from './store'

export type SaveTarget = { t: Task; img: string }

/** 保存生成图片至素材库：全站共用的保存弹窗，带入名称、描述（提示词）、尺寸与模型 */
export function SaveModal({ target, onClose }: { target: SaveTarget | null; onClose: () => void }) {
  const size = target && sizeOf(target.t)
  return (
    <SaveToLibraryModal
      item={
        target && size
          ? { kind: 'image', src: target.img, w: size.w, h: size.h, format: 'JPG', name: `AI生图 · ${(target.t.prompt || '参考图生成').slice(0, 14)}`, desc: target.t.prompt, meta: [['尺寸', `${size.w} × ${size.h}`], ['模型', imageModelLabel(target.t.model)]] }
          : null
      }
      onClose={onClose}
    />
  )
}
